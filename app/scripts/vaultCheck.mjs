import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { company as fixture } from './fixture.ts'

/**
 * 금고 도전 (decisions.md 641번): 보스전은 피해량을 알려 금괴를 받고, 던전은 카드를 고른 뒤 들어가 깨면 금괴를 받고, 금괴로 금고 상점에서
 * 산다. 서버는 흉내 낸다. VAULT_TUNE=1이면 팀과 층마다 걸린 시간을 적는다(vaultBattle.ts FLOOR_HP를 맞출 때 쓴다).
 */
const cat = (code, name, grade, over = {}) => ({
  code,
  name,
  level: 1,
  damagePercent: 50,
  firePercent: 100,
  criticalPercent: 100,
  fielded: false,
  slot: null,
  skills: [],
  skillLevel: 1,
  skillNextLevel: 10,
  grade,
  weapon: null,
  ...over,
})
const card = (code, name, effect, over = {}) => ({
  code,
  name,
  effect,
  damagePercent: 100,
  firePercent: 100,
  skillPercent: 100,
  mentalPercent: 100,
  enemyHpPercent: 100,
  enemySpeedPercent: 100,
  wallHpPercent: 100,
  bossHpPercent: 100,
  ...over,
})
const OFFERS = [
  card('rate-cut', '금리 인하', '공격력 +25%', { damagePercent: 125 }),
  card('safe-haven', '안전 자산', '최대 멘탈 +60%', { mentalPercent: 160 }),
  card('thin-book', '얇은 호가', '매도벽 체력 -20%', { wallHpPercent: 80 }),
]
const TIER_BASE = 10
const tierOf = (score) =>
  score < TIER_BASE ? 0 : 1 + Math.floor(Math.log(score / TIER_BASE) / Math.log(1.5) + 1e-9)

/** 팀: 처음(권총뿐), 고양이 넷(스킬 둘). */
const TEAMS = {
  fresh: { weapons: [], cats: [cat('sky', '하늘냥', 'C')] },
  team: {
    weapons: [
      {
        kind: 'rifle',
        name: '소총',
        grade: 'S',
        gradeName: 'S',
        damagePercent: 450,
        fireMs: 160,
        power: 1,
        bulletSpeed: 900,
        equipped: true,
        count: 1,
      },
    ],
    cats: [
      cat('sky', '하늘냥', 'C', { fielded: true, slot: 0, level: 30, damagePercent: 270 }),
      cat('mocha', '모카냥', 'B', { fielded: true, slot: 1, level: 20, damagePercent: 390 }),
      cat('night', '밤냥', 'A', {
        fielded: true,
        slot: 2,
        level: 20,
        damagePercent: 490,
        skills: [{ code: 'meteor', name: '메테오 스킬' }],
        skillLevel: 3,
      }),
      cat('silver', '은빛냥', 'S', {
        fielded: true,
        slot: 3,
        level: 10,
        damagePercent: 470,
        skills: [
          { code: 'bolt', name: '번개 스킬' },
          { code: 'lightArrow', name: '빛화살' },
        ],
        skillLevel: 2,
      }),
    ],
  },
}

function companyOf(team) {
  return {
    ...structuredClone(fixture),
    weapons: structuredClone(team.weapons),
    idle: {
      wall: 51,
      hp: 1000000,
      maxHp: 1000000,
      dps: 0,
      earned: 0,
      boss: false,
      circuitSeconds: 0,
      sequence: 0,
      upcoming: [],
      skills: [],
      cats: structuredClone(team.cats),
      fieldSlots: 4,
      wallDps: 0,
      power: 1,
      income: { perSecond: 0, staffPerSecond: 0, bonusPercent: 0 },
      offline: null,
    },
    vault: {
      gold: 0,
      week: 2970,
      resetsAt: Date.now() + 3 * 86_400_000 + 4 * 3_600_000 + 30_000,
      trainingPercent: 0,
      lastNote: null,
      boss: {
        seconds: 60,
        weakSkills: [
          { code: 'bolt', name: '번개' },
          { code: 'fire', name: '불' },
          { code: 'ice', name: '얼음' },
          { code: 'wind', name: '바람' },
        ],
        resistSkills: [
          { code: 'meteor', name: '메테오' },
          { code: 'water', name: '물' },
          { code: 'dark', name: '어둠' },
          { code: 'sand', name: '모래' },
        ],
        weakPercent: 200,
        resistPercent: 50,
        rivals: [],
        rivalPercent: 100,
        best: 0,
        record: 0,
        tier: 0,
        tierName: '등급 없음',
        nextScore: TIER_BASE,
        nextTierName: '브론즈 1',
        tierGold: 3,
      },
      dungeon: {
        floors: 3,
        cleared: 0,
        cards: [],
        offers: structuredClone(OFFERS),
        floorGold: [30, 50, 80],
      },
      shop: [
        {
          code: 'diamonds',
          name: '다이아 300개',
          description: '뽑기에 쓰는 다이아',
          price: 30,
          weeklyLimit: 5,
          left: 5,
          level: null,
        },
        {
          code: 'training',
          name: '금고 훈련',
          description: '금고 전투의 공격력 +3%',
          price: 40,
          weeklyLimit: 0,
          left: 1,
          level: 0,
        },
      ],
    },
  }
}

/** 서버 흉내: 금고의 네 요청을 받아 회사를 고친다. */
function serve(company, calls) {
  return (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    const vault = company.vault
    if (request.method() === 'POST' && path.includes('/vault/')) {
      const body = request.postData() ? request.postDataJSON() : {}
      calls.push({ path, body })
      if (path.endsWith('/vault/boss')) {
        vault.boss.best = Math.max(vault.boss.best, body.damage)
        vault.boss.record = Math.max(vault.boss.record, body.damage)
        const tier = tierOf(vault.boss.best)
        vault.gold += Math.max(0, tier - vault.boss.tier) * vault.boss.tierGold
        vault.boss.tier = Math.max(vault.boss.tier, tier)
        vault.boss.tierName = `브론즈 ${vault.boss.tier}`
        vault.boss.nextScore = TIER_BASE * 1.5 ** vault.boss.tier
      } else if (path.endsWith('/vault/card')) {
        vault.dungeon.cards.push(vault.dungeon.offers.find((c) => c.code === body.code))
        vault.dungeon.offers = []
      } else if (path.endsWith('/vault/floor')) {
        vault.dungeon.cleared = body.floor
        vault.gold += vault.dungeon.floorGold[body.floor - 1]
        vault.dungeon.offers = body.floor < 3 ? structuredClone(OFFERS) : []
      } else {
        const item = vault.shop.find((i) => path.endsWith(`/vault/shop/${i.code}`))
        vault.gold -= item.price
        item.left--
        vault.lastNote = '다이아 +300'
      }
    }
    return route.fulfill({ json: company })
  }
}

/** 전장이 열리면 빨리 돌리고(6배속까지: 더 빠르면 전투 결과가 달라진다), 끝나 시트로 돌아올 때까지 기다린다. 남은 시간(초)의 마지막 값을 돌려준다. */
async function fight(page, speed = 6) {
  const field = page.getByTestId('vault-field')
  await expect(field).toBeVisible()
  await expect(field.locator('.vault-health')).toBeVisible({ timeout: 60000 })
  await page.evaluate((k) => window.__mentalSpeed(k), speed)
  let left = 0
  while (await field.isVisible()) {
    const text = await field
      .locator('header small')
      .textContent({ timeout: 1000 })
      .catch(() => null)
    const seconds = text?.match(/(\d+)초/)
    if (seconds) left = Number(seconds[1])
    await page.waitForTimeout(100)
  }
  return left
}

async function openVault(browser, company, calls) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route(/\/api\/(company|sessions)(\/|$|\?)/, serve(company, calls))
  await page.goto(process.env.APP_URL ?? 'http://localhost:5182/app/', { timeout: 90000 })
  await expect(page.getByTestId('idle-canvas-loading')).toHaveCount(0, { timeout: 30000 })
  // 금고 도전은 스테이지 단추 바로 밑의 동그란 단추다 (667번): 같은 열, 같은 크기, 겹치지 않는다.
  const entry = page.getByTestId('vault-entry')
  await expect(entry).toHaveAccessibleName('금고 도전')
  await expect(entry).toHaveCSS('border-radius', '50%')
  await expect(page.getByTestId('stage-shortcut')).toHaveCSS('border-radius', '50%')
  const stage = await page.getByTestId('stage-shortcut').boundingBox()
  const vault = await entry.boundingBox()
  assert.ok(stage && vault, 'stage and vault buttons are on screen')
  assert.ok(Math.abs(stage.x - vault.x) < 1 && stage.width === vault.width, 'same column and size')
  const gap = vault.y - (stage.y + stage.height)
  assert.ok(gap >= 0 && gap <= 12, `the vault button is right under the stage button: ${gap}`)
  await page.screenshot({ path: '/tmp/vault-entry.png' })
  await entry.click()
  await expect(page.getByTestId('vault-sheet')).toBeVisible()
  return { page, errors }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
try {
  if (process.env.VAULT_PARTY_ONLY) {
    for (const width of [320, 390, 768]) {
      const company = companyOf(TEAMS.team)
      company.idle.cats.unshift(cat('mint', '민트냥', 'C'))
      company.vault.dungeon.offers = []
      const { page, errors } = await openVault(browser, company, [])
      await page.setViewportSize({ width, height: 844 })
      for (const mode of ['boss', 'dungeon']) {
        await page
          .getByRole('button', { name: mode === 'boss' ? '보스전' : '주간 던전', exact: true })
          .click()
        const party = page.getByTestId(`vault-party-${mode}`)
        await party.getByTestId('vault-party-edit').click()
        const picker = page.locator('dialog.mission-picker')
        const pick = picker.locator('.idle-cat-grid')
        await expect(pick.getByRole('button')).toHaveCount(5)
        await picker.getByRole('searchbox').fill('민트')
        await expect(pick.getByRole('button')).toHaveCount(1)
        if (mode === 'dungeon') {
          await pick.locator('[data-code="mint"]').dragTo(picker.locator('.idle-cat-slot').first())
        } else {
          await pick.locator('[data-code="mint"]').click()
          await picker.getByRole('button', { name: '교체', exact: true }).click()
          await picker.locator('.idle-cat-slot').first().click()
        }
        await expect(picker.locator('.idle-cat-slot').first()).toHaveAttribute('data-code', 'mint')
        await picker.getByRole('searchbox').fill('찾을수없는이름')
        await expect(picker.getByText('조건에 맞는 고양이가 없어요.')).toBeVisible()
        await picker.getByRole('searchbox').fill('')
        await picker.getByRole('combobox').selectOption('level')
        await picker.getByRole('button', { name: '대기', exact: true }).click()
        await expect(pick.getByRole('button')).toHaveCount(1)
        const overflow = await picker.evaluate((el) => el.scrollWidth - el.clientWidth)
        assert(overflow <= 1, `party overflow ${width}: ${overflow}`)
        await page.screenshot({ path: `/tmp/selection-${mode}-${width}.png` })
        await picker.getByRole('button', { name: '편성 완료' }).click()
        await expect(party.locator('.party-slot').first()).toContainText('민트냥')
        await party.getByRole('button', { name: '이전 편성으로 되돌리기' }).click()
        await expect(party.locator('.party-slot').first()).not.toContainText('민트냥')
        await party.scrollIntoViewIfNeeded()
        await page.screenshot({ path: `/tmp/party-${mode}-${width}.png` })
      }
      assert.deepEqual(errors, [])
      await page.close()
    }
    console.log(
      'party UX ok: boss/dungeon, grids, search, filters, sort, full-party replacement, undo, 320/390/768px',
    )
  } else if (process.env.VAULT_TUNE) {
    // 팀마다: 보스전의 피해량, 카드 없이 층마다 걸린 시간(실제 초, 240초가 끝).
    for (const [name, team] of Object.entries(TEAMS)) {
      const company = companyOf(team)
      company.vault.dungeon.offers = []
      const calls = []
      const { page } = await openVault(browser, company, calls)
      await page.getByRole('button', { name: '보스 도전' }).click()
      await fight(page)
      console.log(
        name,
        'boss',
        calls.at(-1)?.body,
        await page.getByTestId('vault-note').textContent(),
      )
      await page
        .getByTestId('vault-result-ok')
        .click({ timeout: 5000 })
        .catch(() => {})
      await page.getByRole('button', { name: '주간 던전' }).click()
      for (const floor of [1, 2, 3]) {
        company.vault.dungeon.cleared = floor - 1
        company.vault.dungeon.offers = []
        await page.getByRole('button', { name: '보스전', exact: true }).click()
        await page.getByRole('button', { name: '주간 던전' }).click()
        await page.getByRole('button', { name: `${floor}층 입장` }).click()
        const left = await fight(page)
        console.log(
          name,
          'floor',
          floor,
          'left',
          left,
          await page.getByTestId('vault-note').textContent(),
        )
        await page
          .getByTestId('vault-result-ok')
          .click({ timeout: 5000 })
          .catch(() => {})
      }
      await page.close()
    }
  } else {
    const company = companyOf(TEAMS.team)
    company.idle.rebirth = { fish: 0, upgrades: [{ kind: 'hp', bonus: 100, level: 10, cost: 11 }] }
    company.idle.cats.unshift(
      cat('mint', '민트냥', 'C', { skills: [{ code: 'bolt', name: '번개' }] }),
    )
    const calls = []
    const { page, errors } = await openVault(browser, company, calls)
    await expect(page.getByTestId('vault-sheet')).toContainText('새 금고까지 3일 4시간')
    const party = page.getByTestId('vault-party-boss')
    await expect(party.locator('.vault-party-row li:not(.is-empty)')).toHaveCount(4)
    await expect(party.locator('.vault-mark.is-rival')).toHaveCount(0)
    await expect(party.locator('.vault-mark.is-weak')).toHaveCount(0)
    await expect(party.locator('.vault-mark.is-resist')).toHaveCount(0)
    await expect(page.getByTestId('vault-party-estimate')).toContainText('예상 피해량')
    // 보스전도 화력 기준으로 자동 편성한다.
    await expect(party.getByTestId('vault-party-recommend')).toHaveCount(1)
    // 편성을 펴서 한 마리를 빼면 그 파티가 저장되고, 추천 편성으로 되돌릴 수 있다.
    await page.getByTestId('vault-party-edit').click()
    const picker = page.locator('dialog.mission-picker')
    await picker.locator('.idle-cat-slot[data-code="night"]').click()
    await picker.getByRole('button', { name: '빼기', exact: true }).click()
    await picker.getByRole('button', { name: '편성 완료' }).click()
    await expect(party.locator('.vault-party-row li.is-empty')).toHaveCount(1)
    await page.reload()
    await expect(page.getByTestId('idle-canvas-loading')).toHaveCount(0, { timeout: 30000 })
    await page.getByTestId('vault-entry').click()
    await expect(party.locator('.vault-party-row li.is-empty')).toHaveCount(1)
    await page.getByTestId('vault-party-edit').click()
    await picker.locator('.idle-cat-grid [data-code="night"]').click()
    await picker.locator('article').getByRole('button', { name: '출전', exact: true }).click()
    await picker.getByRole('button', { name: '편성 완료' }).click()
    await expect(party.locator('.vault-party-row li.is-empty')).toHaveCount(0)
    await page.getByRole('button', { name: '보스 도전' }).click()
    // 입장 장면 (691번): 금고 도전 창의 수호냥 그림이 화면 가득 뜨고, 그동안 전투는 멈춰 있다가 걷힌다.
    await expect(page.getByTestId('vault-intro')).toBeVisible()
    await expect(page.getByTestId('vault-intro')).toContainText('흑금 수호룡')
    await expect(page.getByTestId('vault-intro')).toHaveCount(0, { timeout: 60000 })
    await expect(page.getByTestId('vault-score')).toContainText('60초')
    assert.deepEqual(await page.evaluate(() => window.__mentalWalls()), [])
    const market = await page.evaluate(() => window.__mentalMarket())
    assert.ok(market.boss)
    assert.equal(market.flows, 0)
    await expect
      .poll(() => page.evaluate(() => window.__mentalMarket().buyWall.hp), { timeout: 15000 })
      .toBeLessThan(market.buyWall.maxHp)
    await page.screenshot({ path: '/tmp/vault-solo-guardian.png' })
    // 직격 피해 뒤에는 다음 브레스 전에 한 번씩 구분되는 다섯 번의 화상이 들어온다.
    const maxHp = market.buyWall.maxHp
    assert.equal(maxHp, 100) // 기본 매수벽 50에 영구 강화 +100%
    const impactHp = maxHp - 17
    for (let tick = 1; tick <= 5; tick++) {
      await page.waitForFunction(
        ({ hp, firing }) => {
          const state = window.__mentalMarket()
          return state.buyWall.hp === hp && state.guardianJetVisible === firing
        },
        { hp: impactHp - tick, firing: tick < 5 },
        { timeout: 15000 },
      )
    }
    await expect(page.locator('.vault-health')).toContainText('매수벽')
    // 다음 직격이 벽을 무너뜨리면 남은 시간이 있어도 피해량을 정산한다.
    await page.evaluate(() => window.__mentalBuyWallHit(window.__mentalMarket().buyWall.hp - 1))
    await expect(page.locator('.vault-collapse')).toBeVisible({ timeout: 15000 })
    const finalScore = await page.getByTestId('vault-score').textContent()
    await page.keyboard.press('Escape')
    await page.waitForTimeout(350)
    await expect(page.getByTestId('vault-score')).toHaveText(finalScore)
    await expect(page.getByTestId('vault-result')).toBeVisible({ timeout: 15000 })
    await expect(page.getByTestId('vault-result')).toContainText('매수벽 붕괴')
    const rows = page.locator('.vault-contributions li')
    for (const name of ['하늘냥', '모카냥', '밤냥', '은빛냥', '사장냥']) {
      await expect(rows.filter({ hasText: name }).locator('strong')).toHaveText(/[1-9]/)
    }
    const boss = calls.find((call) => call.path.endsWith('/vault/boss'))
    const amounts = (await rows.locator('strong').allTextContents()).map((s) =>
      Number(s.replaceAll(',', '')),
    )
    assert.deepEqual(
      amounts,
      [...amounts].sort((a, b) => b - a),
    )
    assert.ok(
      Math.abs(amounts.reduce((a, b) => a + b, 0) / 10 - boss.body.damage) <=
        1 + amounts.length / 20,
    )
    assert.ok(boss.body.damage > 0, `피해량 ${boss.body.damage}`)
    // 데려간 파티를 함께 보내 서버가 그 파티로 상한을 잰다 (654번).
    assert.deepEqual([...boss.body.cats].sort(), ['mocha', 'night', 'silver', 'sky'])
    await expect(page.getByTestId('vault-note')).toContainText('금괴 +')
    // 결과 화면 (654번): 피해량과 받은 금괴를 보여 주고 확인을 누르면 닫힌다.
    const result = page.getByTestId('vault-result')
    await expect(result).toBeVisible()
    await expect(result).toHaveAttribute('data-kind', 'boss')
    await expect(page.getByTestId('vault-result-reward')).toContainText('금괴 +')
    await page.screenshot({ path: '/tmp/vault-result-boss.png' })
    await page.getByTestId('vault-result-ok').click()
    await expect(result).toHaveCount(0)
    assert.ok(company.vault.gold > 0)
    const afterBoss = company.vault.gold
    await expect(page.getByTestId('vault-gold')).toContainText(String(afterBoss))
    // 던전: 카드를 골라야 들어갈 수 있다.
    await page.getByRole('button', { name: '주간 던전' }).click()
    await expect(page.getByRole('button', { name: /층 입장/ })).toHaveCount(0)
    await expect(page.getByTestId('vault-offers').getByRole('button')).toHaveCount(3)
    // 1층은 꼭 깨야 다음을 본다: CI의 느린 화면에서는 전장이 느려 시간 안에 못 깨는 판이 있었다(결과 요청이 오지 않아 실패). 금고
    // 훈련을 넉넉히 줘 전투 결과에 기대지 않게 한다. 카드를 고르면 받는 회사 상태에 실린다.
    // 400%로도 CI의 느린 화면에서 1층을 못 깨 결과 요청이 오지 않은 판이 있었다(#1065): 훨씬 넉넉히 준다.
    company.vault.trainingPercent = 5000
    await page.getByRole('button', { name: /금리 인하/ }).click()
    await expect(page.getByTestId('vault-picked')).toContainText('공격력 +25%')
    await expect
      .poll(() => calls.at(-1))
      .toEqual({ path: '/api/company/vault/card', body: { code: 'rate-cut' } })
    await page.getByRole('button', { name: '1층 입장 · 금괴 +30' }).click()
    await fight(page)
    // 전장이 닫힌 뒤에 결과를 보낸다: 보낸 요청이 잡힐 때까지 기다린다(바로 견주면 아직 카드 요청이 마지막이라 실패했다).
    await expect
      .poll(() => calls.at(-1))
      .toEqual({ path: '/api/company/vault/floor', body: { floor: 1 } })
    await expect(page.getByTestId('vault-note')).toContainText('1층 돌파 · 금괴 +30')
    await expect(result).toHaveAttribute('data-kind', 'floor')
    await expect(result).toContainText('1층 클리어!')
    await expect(page.getByTestId('vault-result-reward')).toContainText('금괴 +30')
    await page.screenshot({ path: '/tmp/vault-result-floor.png' })
    await page.getByTestId('vault-result-ok').click()
    await expect(result).toHaveCount(0)
    await expect(page.getByTestId('vault-sheet')).toContainText('2층에 들고 갈 카드를 고르세요')
    // 금고 상점: 금괴로 산다. 모자라면 누를 수 없다.
    await page.getByRole('button', { name: '금고 상점' }).click()
    const items = page.getByTestId('vault-shop').locator('li')
    await expect(items).toHaveCount(2)
    await items.nth(0).getByRole('button').click()
    await expect(page.getByTestId('vault-note')).toContainText('다이아 +300')
    await expect(page.getByTestId('vault-gold')).toContainText(String(afterBoss))
    await expect(items.nth(0)).toContainText('이번 주 4/5')
    company.vault.gold = 0
    // 금괴가 바닥나면 누를 수 없다. 화면은 누른 뒤의 응답으로도, 접속 신호로 먼저 받은 새 상태로도 단추를 끈다: 언제 꺼질지 모르므로
    // 누르기는 짧게만 기다린다(켜져 있는지 본 뒤 누르는 사이에 꺼져 30초를 기다리다 실패했다).
    const buy = items.nth(0).getByRole('button')
    await buy.click({ timeout: 2000 }).catch(() => {})
    await expect(buy).toBeDisabled()
    // 좁은 화면에서도 시트가 가로로 넘치지 않는다.
    await page.setViewportSize({ width: 320, height: 568 })
    await page.getByRole('button', { name: '보스전', exact: true }).click()
    const overflow = await page.evaluate(() => {
      const room = document.querySelector('.vault-room')
      return room.scrollWidth - room.clientWidth
    })
    assert.ok(overflow <= 1, `가로 넘침 ${overflow}px`)
    assert.deepEqual(errors, [])
    await page.close()
    // 움직임 줄이기를 켠 화면에서도 시트가 제자리에 또렷이 남는다 (전에는 왼쪽으로 반쯤 밀리며 흐려져 사라졌다).
    const still = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    })
    await still.route(/\/api\/(company|sessions)(\/|$|\?)/, serve(companyOf(TEAMS.team), []))
    await still.goto(process.env.APP_URL ?? 'http://localhost:5182/app/', { timeout: 90000 })
    await expect(still.getByTestId('idle-canvas-loading')).toHaveCount(0, { timeout: 30000 })
    await still.getByTestId('vault-entry').click()
    await expect(still.getByTestId('vault-sheet')).toBeVisible()
    await still.waitForTimeout(1300)
    const sheet = await still.evaluate(() => {
      const el = document.querySelector('[data-testid="vault-sheet"]')
      const rect = el.getBoundingClientRect()
      return { left: rect.left, right: rect.right, opacity: getComputedStyle(el).opacity }
    })
    assert.deepEqual(sheet, { left: 0, right: 390, opacity: '1' })
    await still.getByRole('button', { name: '금고 상점' }).click()
    await expect(still.getByTestId('vault-shop')).toBeVisible()
    await still.close()
  }
} finally {
  await browser.close()
}
console.log('vault check passed')
