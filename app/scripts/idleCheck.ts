import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, expect } from '@playwright/test'
import { company as fixture } from './fixture.ts'

/** 영구 강화 한 단계의 효과 (736번). 서버 MentalEngine.fishStep과 같다. */
const FISH_STEPS = { damage: 0.25, fire: 0.1, hp: 1, gold: 0.5 }

const extraCats = JSON.parse(
  readFileSync(
    new URL('../../docs/mockups/2026-11-15-cat-roster-40/manifest.json', import.meta.url),
    'utf8',
  ),
) as { code: string; name: string }[]
const faceRects = JSON.parse(
  readFileSync(new URL('../src/idle/assets/cat-face-rects.json', import.meta.url), 'utf8'),
) as { faces: Record<string, { x: number; y: number; w: number; h: number }> }

// The shop tab carries a dot ("무료 상품 있음") while a free item is left (decisions.md 541).
const SHOP_MENU = /^상점( 무료 상품 있음)?$/
// Cats and weapons share one tab (560); it carries a dot while weapons can be merged.
const CAT_MENU = /^출전( 합칠 수 있는 무기 있음)?$/

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
try {
  for (const width of process.env.UI_WIDTH ? [Number(process.env.UI_WIDTH)] : [320, 390, 1024]) {
    const company = {
      ...structuredClone(fixture),
      armory: { mergeCount: 2, lastDraw: null, lastDraws: [] },
      battleUpgrades: [
        {
          kind: 'damage',
          level: 0,
          price: 1000000,
          priceGrowthPercent: 10,
          bonusPercent: 0,
          nextBonusPercent: 10,
          maxLevel: 0,
        },
        {
          kind: 'fire',
          level: 2000,
          price: 1000000,
          priceGrowthPercent: 10,
          bonusPercent: 200,
          nextBonusPercent: 200,
          maxLevel: 2000,
        },
        {
          kind: 'hp',
          level: 0,
          price: 1000000,
          priceGrowthPercent: 10,
          bonusPercent: 0,
          nextBonusPercent: 10,
          maxLevel: 0,
        },
      ],
      idle: {
        wall: 1,
        hp: 1200,
        maxHp: 1200,
        dps: 12,
        earned: 0,
        boss: false,
        circuitSeconds: 0,
        sequence: 0,
        upcoming: [] as { wall: number; hp: number; maxHp: number }[],
        skills: [
          { code: 'water', name: '물 스킬', owned: false, level: 0 },
          { code: 'meteor', name: '메테오 스킬', owned: false, level: 0 },
          { code: 'bolt', name: '번개 스킬', owned: false, level: 0 },
          { code: 'ram', name: '충차 스킬', owned: false, level: 0 },
        ],
        fieldSlots: 4,
        rebirth: {
          count: 0,
          fish: 0,
          gain: 0,
          fromWall: 51,
          adGain: 0,
          // 영구 강화 (600번).
          // 736번: 공격력 0.25%, 공격 속도 0.1%(2,000단계까지), 매수벽 체력 1%, 골드 획득량 0.5%(737번).
          upgrades: Object.entries(FISH_STEPS).map(([kind, step]) => ({
            kind,
            level: 0,
            cost: 1,
            bonus: 0,
            nextBonus: step,
            maxLevel: kind === 'fire' ? 2000 : 0,
          })),
        },
        // 광고 스킬 셋(588번). 사장냥의 고유 스킬은 자동 전투에서 없앴다 (667번). 시간은 실제 초다.
        actives: [
          ['boostFire', '공격속도 2배', 180, 180, true],
          ['boostDamage', '공격력 2배', 180, 180, true],
          ['boostBuy', '매수공격 2배', 180, 180, true],
        ].map(([code, name, cooldown, seconds, ad]) => ({
          code,
          name,
          cooldown,
          seconds,
          readyIn: 0,
          left: 0,
          ad,
        })) as {
          code: string
          name: string
          cooldown: number
          seconds: number
          readyIn: number
          left: number
          ad: boolean
        }[],
        wallDps: 0,
        power: 1038,
        // Real-time income (#803): the HUD shows it under the capital. No offline payout yet.
        income: { perSecond: 48_500, staffPerSecond: 12_500, bonusPercent: 0 },
        offline: null as { at: number; seconds: number; earned: number; capped: boolean } | null,
        cats: [
          // A cat's skills are its own (decisions.md 501). This fixture gives each of the first
          // cats one so the skill screens can be checked; the lilac cat has none and the snow cat
          // two, as C/B grade and S grade cats do on the server (561).
          ['sky', '하늘냥', 125, 100, 'meteor', '메테오 스킬'],
          ['mint', '민트냥', 100, 100, 'water', '물 스킬'],
          ['lilac', '라일락냥', 100, 150, '', ''],
          ['sunset', '노을냥', 110, 100, 'ram', '충차 스킬'],
          ['night', '밤냥', 100, 125, 'meteor', '메테오 스킬'],
          ['snow', '눈꽃냥', 140, 100, 'ice', '얼음 스킬'],
          ...extraCats.map((cat) => [cat.code, cat.name, 125, 100, 'meteor', '메테오 스킬']),
        ].map(([code, name, firePercent, criticalPercent, skill, skillName]) => ({
          code,
          name,
          level: 0,
          damagePercent: 50,
          firePercent,
          criticalPercent,
          fielded: false,
          skills: [
            ...(skill ? [{ code: skill, name: skillName }] : []),
            ...(code === 'snow' ? [{ code: 'wind', name: '바람 스킬' }] : []),
          ],
          // A skill gains a level at cat level 10, 20, 30, 40 (decisions.md 534).
          skillLevel: 1,
          skillNextLevel: 10,
          // 등급은 종마다 정해져 있다 (539번).
          grade: code === 'night' || code === 'snow' ? 'A' : 'C',
          weapon: null as { kind: string; grade: string } | null,
        })),
      },
    }
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: width === 390 ? 'no-preference' : 'reduce',
    })
    const errors: string[] = []
    const loadingErrors: string[] = []
    const actions: string[] = []
    const reportedHits: { wall: number; kind: string; count: number; damage: number }[] = []
    // Calls to the retired retreat address (584): a fallen buy wall no longer moves the fight.
    const moves: string[] = []
    const rebirths: { ad?: boolean }[] = []
    const usedActives: { code: string; ad?: boolean }[] = []
    let catDraws = 0
    const hires: number[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (message) => {
      if (message.type() === 'error') loadingErrors.push(message.text())
    })
    page.on('requestfailed', (request) =>
      loadingErrors.push(`${request.method()} ${request.url()}: ${request.failure()?.errorText}`),
    )
    await page.route(/\/api\/(company|sessions)(\/|$|\?)/, async (route) => {
      if (route.request().url().endsWith('/idle')) {
        const body = route.request().postDataJSON()
        actions.push(body.action)
        if (body.collapsedBoss?.wall === company.idle.wall && company.idle.boss) {
          Object.assign(company.idle, {
            wall: company.idle.wall - 10,
            lastDefeatedBoss: company.idle.wall,
            boss: false,
            epoch: body.collapsedBoss.epoch + 1,
          })
        }
        reportedHits.push(...(body.hits ?? []))
        // The screen breaks walls ahead of the server (decisions.md 532); idleHitCheck covers that.
        // Here the server keeps the wall where the check puts it: it handles every heartbeat (the
        // screen forgets those hits) and credits none of them, so the screen never gets further
        // ahead than one heartbeat's hits, and those are far too few to break a wall this size.
        company.idle.sequence = body.sequence
      }
      // Cat gacha, fielding and equipment (decisions.md 488): the mock keeps the server's shape.
      const path = new URL(route.request().url()).pathname
      const sent = route.request().postDataJSON()
      if (path.endsWith('/idle/retreat')) moves.push('retreat')
      // Active skills (503, 587, 588): a use starts the cooldown, and an ad skill's effect too.
      if (path.endsWith('/idle/active')) {
        usedActives.push(sent)
        const active = company.idle.actives.find((a) => a.code === sent.code)
        if (active) {
          active.readyIn = active.cooldown
          if (active.ad) active.left = active.seconds
        }
      }
      // Rebirth (571, 586): the fish it paid, three times as many after an ad.
      if (path.endsWith('/company/rebirth')) {
        const rebirth = company.idle.rebirth
        rebirths.push(sent)
        rebirth.fish += sent?.ad ? rebirth.adGain : rebirth.gain
        rebirth.count++
        rebirth.gain = rebirth.adGain = 0
      }
      // 영구 강화 (600번): 생선을 쓰고 한 단계 오른다.
      if (path.endsWith('/rebirth/upgrade')) {
        const rebirth = company.idle.rebirth
        const u = rebirth.upgrades.find((u) => u.kind === sent.kind)
        if (u) {
          rebirth.fish -= u.cost
          u.level++
          u.cost = u.level + 1
          u.bonus = u.nextBonus
          u.nextBonus += FISH_STEPS[u.kind as keyof typeof FISH_STEPS]
        }
      }
      const cat = company.idle.cats.find((c) => c.code === sent?.code)
      if (path.endsWith('/draws')) hires.push(sent.count)
      if (path.endsWith('/cat/draw')) {
        const drawn = company.idle.cats[catDraws++ % 6]
        company.diamonds.amount -= company.diamonds.draw
        drawn.level++
        drawn.damagePercent = 50 + (drawn.level - 1) * 10
        if (drawn.level === 1 && company.idle.cats.filter((c) => c.fielded).length < 4)
          drawn.fielded = true
      } else if (path.endsWith('/pass/missions/claim')) {
        for (const mission of company.pass.missions) {
          if (sent?.code && mission.code !== sent.code) continue
          company.pass.points += mission.ready
          // 받으면 이번 주기에는 완료다 (643번).
          if (mission.ready > 0) mission.done = true
          mission.ready = 0
        }
        company.pass.missionsReady = 0
      } else if (path.includes('/shop/')) {
        const item = company.shop.items.find((i) => path.endsWith(`/shop/${i.code}`))
        if (item) {
          item.left--
          company.diamonds.amount += item.giveDiamonds - item.priceDiamonds
          company.shop.lastReceipt = {
            code: item.code,
            diamonds: item.giveDiamonds,
            money: item.giveMoney ?? 0,
          } as never
        }
      } else if (path.endsWith('/cat/field') && cat) {
        cat.fielded = sent.fielded
      } else if (path.endsWith('/cat/weapon') && cat) {
        cat.weapon = sent.kind ? { kind: sent.kind, grade: sent.grade } : null
      }
      for (const skill of company.idle.skills) {
        skill.owned = company.idle.cats.some(
          (c) => c.fielded && c.skills.some((own) => own.code === skill.code),
        )
        skill.level = skill.owned ? 1 : 0
      }
      await route.fulfill({ json: company })
    })
    await page.goto(process.env.APP_URL ?? 'http://localhost:5173/app/')
    // CI 러너의 네트워크가 바뀌는 순간(앞 단계의 도커 네트워크가 내려갈 때) 크롬은 진행 중인 요청을 모두
    // net::ERR_NETWORK_CHANGED로 끊는다. 그러면 전투 모듈을 받지 못해 화면이 "다시 시도"에 멈춘다. 앱의 잘못이 아니므로
    // 그 오류로 전투가 뜨지 않았을 때만 화면을 새로 받아 다시 본다. 다른 까닭으로 뜨지 않으면 아래 검사가 그대로 잡는다.
    for (let reload = 0; reload < 3; reload++) {
      const opened = await page
        .locator('[data-testid=idle-canvas] canvas')
        .waitFor({ timeout: 15000 })
        .then(() => true)
        .catch(() => false)
      if (opened || !loadingErrors.some((line) => line.includes('ERR_NETWORK_CHANGED'))) break
      console.log(`network changed while loading (width ${width}): reloading, try ${reload + 1}`)
      loadingErrors.length = 0
      await page.reload()
    }
    // A cold Vite server may still be compiling modules after its HTML responds.
    await expect(page.getByTestId('idle-battle'))
      .toBeVisible({ timeout: 30000 })
      .catch(async (e) => {
        console.log({
          width,
          errors,
          loadingErrors,
          body: await page.locator('body').textContent(),
        })
        await page.screenshot({ path: `/tmp/idle-failure-${width}.png` }).catch(() => {})
        throw e
      })
    // No status line (decisions.md 493): the HUD shows only the wall number while fighting.
    await expect(page.getByTestId('idle-wall-number')).toHaveAttribute('data-state', 'auto')
    await expect(page.locator('.idle-stage')).toHaveCount(0)
    await expect(page.locator('[data-testid=idle-canvas] canvas'))
      .toBeVisible({ timeout: 30000 })
      .catch(async (e) => {
        // Why the battle did not open: the page logs the cause to the console (#836).
        console.log({ width, errors, loadingErrors })
        await page.screenshot({ path: `/tmp/idle-failure-${width}.png` }).catch(() => {})
        throw e
      })
    await page.evaluate(() => {
      ;(window as unknown as { idleCanvas: Element | null }).idleCanvas = document.querySelector(
        '[data-testid=idle-canvas] canvas',
      )
    })
    await expect.poll(() => actions.filter((a) => a === 'tick').length).toBeGreaterThan(0)
    await page.evaluate(() =>
      window.dispatchEvent(
        new CustomEvent('idle-wall-hit', {
          detail: { wall: 1, kind: 'bullet', depth: 0, damage: 1 },
        }),
      ),
    )
    await expect
      .poll(() =>
        reportedHits.some(
          (hit) => hit.wall === 1 && hit.kind === 'bullet' && hit.count > 0 && hit.damage > 0,
        ),
      )
      .toBe(true)
    assert.equal(await page.locator('.idle-skills, .idle-upgrades').count(), 0)
    // A안: 하단 탭은 캔버스 밖에 두고, 상단은 첫 매도벽보다 위에 유지한다. 전투 공간과 탭 사이의 단추 줄은 없다 (567번).
    const arenaBounds = await page.getByTestId('idle-canvas').boundingBox()
    const navBounds = await page.getByRole('navigation', { name: '게임 메뉴' }).boundingBox()
    const hudBounds = await page.locator('.idle-hud').boundingBox()
    assert(arenaBounds && navBounds && hudBounds)
    assert(arenaBounds.height > 0 && arenaBounds.y + arenaBounds.height <= navBounds.y + 1)
    assert(hudBounds.y + hudBounds.height <= 55)
    await expect(page.getByRole('toolbar')).toHaveCount(0)
    // 시즌패스와 설정은 위 줄 안에 있고 (567번), 출석 단추는 없다 (566번).
    for (const id of ['idle-pass', 'idle-options']) {
      const box = await page.getByTestId(id).boundingBox()
      assert(box, `${id} is shown`)
      assert(box.y >= hudBounds.y && box.y + box.height <= hudBounds.y + hudBounds.height, id)
      assert(box.x + box.width <= hudBounds.x + hudBounds.width, `${id} stays inside the HUD`)
    }
    await expect(page.getByTestId('idle-attendance')).toHaveCount(0)
    await page.getByTestId('idle-options').click()
    await expect(page.getByTestId('sound-toggle')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('sound-toggle')).toHaveCount(0)
    // 시즌패스 (570·643번): 일일·주간 퀘스트와 진행도가 보이고 보상에 돈이 없다.
    await page.getByTestId('idle-pass').click()
    // 일일·주간 퀘스트는 탭으로 나뉜다 (707번): 받을 것이 있는 탭에 그 수가 뜨고, 그 탭이 먼저 열린다.
    await expect(page.getByTestId('pass-tab-day')).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByTestId('pass-tab-day').getByTestId('pass-tab-count')).toHaveText('1')
    await expect(page.getByTestId('pass-tab-week').getByTestId('pass-tab-count')).toHaveCount(0)
    await expect(page.getByTestId('pass-mission')).toHaveCount(3)
    await expect(page.getByTestId('pass-quests-day').getByTestId('pass-mission')).toHaveCount(3)
    await expect(page.getByTestId('pass-quests-day')).toContainText('일일 퀘스트')
    await expect(page.getByTestId('pass-quests-day')).toContainText('5시간 20분 뒤 초기화')
    await expect(page.getByTestId('pass-quests-week')).toHaveCount(0)
    await expect(page.locator('[data-testid=pass-mission][data-code=upgrade]')).toContainText(
      '완료',
    )
    await page.getByTestId('pass-tab-week').click()
    const weekly = page.getByTestId('pass-quests-week')
    await expect(page.getByTestId('pass-mission')).toHaveCount(2)
    await expect(weekly).toContainText('주간 퀘스트')
    await expect(weekly).toContainText('3일 5시간 뒤 초기화')
    const wall = weekly.locator('[data-testid=pass-mission][data-code=wall]')
    await expect(wall).toContainText('매도벽 최고 기록 30개 돌파')
    await expect(wall).toContainText('12/30')
    await expect(wall).toContainText('250P')
    await page.getByTestId('pass-tab-day').click()
    await expect(page.getByTestId('pass-exp')).toHaveText('120 / 300P')
    // 포인트는 눌러서 받는다 (572번): 받을 것이 있는 퀘스트에만 받기 단추가 서고, 받으면 이번 주기에는 완료다.
    await expect(page.getByTestId('pass-mission-claim')).toHaveCount(1)
    const attend = page.locator('[data-testid=pass-mission][data-code=attend]')
    await expect(attend.getByTestId('pass-mission-claim')).toHaveText('받기 +50P')
    // 664번: 받을 것이 있는 묶음에는 일괄 받기 단추가 서고, 받을 포인트의 합을 적는다.
    await expect(page.getByTestId('pass-missions-claim-all')).toHaveCount(1)
    await expect(page.getByTestId('pass-missions-claim-all')).toContainText('일괄 받기 +50P')
    await expect(attend).toContainText('출석하기')
    await expect(attend).toContainText('1/1')
    await attend.getByTestId('pass-mission-claim').click()
    await expect(page.getByTestId('pass-got')).toContainText('포인트 +50P')
    await expect(attend).toContainText('완료')
    await expect(attend).toHaveAttribute('data-state', 'done')
    await expect(page.getByTestId('pass-mission-claim')).toHaveCount(0)
    await expect(page.getByTestId('pass-missions-claim-all')).toHaveCount(0)
    await expect(page.getByTestId('pass-tab-count')).toHaveCount(0)
    await expect(page.getByTestId('pass-exp')).toHaveText('170 / 300P')
    await expect(page.getByTestId('pass-badge')).toHaveCount(0)
    await expect(page.getByTestId('pass').locator('.idle-coin')).toHaveCount(0)
    await page.getByRole('button', { name: '닫기 ✕' }).click()
    await expect(page.getByTestId('pass')).toHaveCount(0)
    // 전투 통계 (645번): 서버에 실린 명중을 쏜 고양이마다 모아 10분 창으로 보인다.
    await page.evaluate(() =>
      window.dispatchEvent(
        new CustomEvent('idle-wall-hit', {
          detail: { wall: 1, kind: 'bullet', depth: 0, damage: 3, owner: 'boss', crit: true },
        }),
      ),
    )
    const statsKey = await page.getByTestId('idle-stats').boundingBox()
    assert(statsKey, 'the stats key is shown')
    assert(statsKey.y >= hudBounds.y + hudBounds.height, 'the stats key sits below the HUD')
    assert(statsKey.x + statsKey.width <= width, 'the stats key stays on screen')
    assert(statsKey.width >= 38, 'the stats key is large enough to press')
    await page.getByTestId('idle-stats').click()
    await expect(page.getByTestId('stats')).toBeVisible()
    await expect(page.getByTestId('stats-reset')).toContainText('뒤 초기화')
    // 실제 전장이 돌며 쏘는 총알도 쏜 고양이마다 쌓인다: 값은 움직이므로 사장냥의 줄과 치명타가 잡히는지만 본다.
    const bossRow = page.locator('[data-testid=stats-row][data-code=boss]')
    await expect(bossRow).toContainText('사장냥')
    await expect(bossRow).toContainText(/[\d,.]+[만억조]?주/)
    // 662번: 총 피해 같은 여덟 칸은 없고, 최고 기록과 보스 보상만 순위 위에 있다.
    await expect(page.getByTestId('stats-grid')).toHaveCount(0)
    await expect(page.getByTestId('stats-best-wall')).toBeVisible()
    await expect(page.getByTestId('stats-boss-paid')).toBeVisible()
    const statsBox = await page.getByTestId('stats').boundingBox()
    assert(
      statsBox && statsBox.x >= 0 && statsBox.x + statsBox.width <= width + 1,
      'stats sheet fits',
    )
    await page.getByRole('button', { name: '닫기 ✕' }).click()
    await expect(page.getByTestId('stats')).toHaveCount(0)
    await page.getByRole('button', { name: '성장' }).click()
    await expect(page.getByTestId('idle-menu')).toBeVisible()
    // 전투력 하나만 보인다 (538번): 화력과 실제 벽 피해는 뺐다.
    await expect(page.getByTestId('idle-power')).toContainText('전투력')
    await expect(page.getByTestId('idle-power')).toContainText('1,038')
    await expect(page.getByText('실제 벽 피해')).toHaveCount(0)
    // Four stats (decisions.md 487): fire speed stops at its cap, the others can be bought.
    // 매수벽 공격 강화는 없앴다 (710번): 강화는 공격력·공격 속도·매수벽 체력 셋이다.
    await expect(page.getByTestId('idle-stat')).toHaveCount(3)
    const stat = (kind: string) => page.locator(`[data-testid=idle-stat][data-kind=${kind}]`)
    await expect(stat('fire')).toContainText('공격 속도')
    await expect(stat('fire')).toContainText('+200% · 최대')
    await expect(stat('fire').getByRole('button')).toBeDisabled()
    await expect(stat('fire').getByRole('button')).toHaveText('MAX')
    await expect(stat('hp')).toContainText('매수벽 체력')
    await expect(stat('buy')).toHaveCount(0)
    await expect(stat('crit')).toHaveCount(0)
    // 성장 탭은 강화와 영구 강화로 나뉜다 (600번). 환생 (571번)은 영구 강화 아래에 있고, 첫 보스를 깨기 전에는 언제부터 되는지만 알린다.
    await expect(page.getByRole('tab')).toHaveText(['강화', /^영구 강화/])
    await expect(page.getByTestId('rebirth')).toHaveCount(0)
    await page.getByTestId('growth-tab-forever').click()
    await expect(page.locator('[data-testid=idle-stat]')).toHaveCount(0)
    const forever = (kind: string) => page.locator(`[data-testid=fish-upgrade][data-kind=${kind}]`)
    await expect(page.getByTestId('fish-upgrade')).toHaveCount(4)
    // 골드 획득량 (706·737번): 한 단계에 0.5%.
    await expect(forever('gold')).toContainText('골드 획득량 Lv.0')
    await expect(forever('gold')).toContainText('+0% → +0.5%')
    // 663번: 성장과 같은 강화 횟수(×1·×10·최대 100)로 묶어 올린다.
    await expect(page.getByTestId('fish-count').getByRole('button')).toHaveCount(3)
    await expect(forever('damage')).toContainText('공격력 Lv.0')
    await expect(forever('damage')).toContainText('+0% → +0.25%')
    // 공격 속도 (736번): 영구 강화에도 있다.
    await expect(forever('fire')).toContainText('공격 속도 Lv.0')
    await expect(forever('fire')).toContainText('+0% → +0.1%')
    await expect(forever('buy')).toHaveCount(0)
    await expect(forever('damage').getByRole('button')).toBeDisabled()
    await expect(page.getByTestId('rebirth')).toBeVisible()
    await expect(page.getByTestId('rebirth-open')).toBeDisabled()
    await expect(page.getByTestId('rebirth-open')).toHaveText('매도벽 51부터 환생할 수 있어요')
    // 광고 보고 3배 받기 (586번): 환생을 물을 때 고른다. 아직 광고가 없어 누르면 바로 3배로 환생한다.
    Object.assign(company.idle.rebirth, { gain: 20, adGain: 60 })
    await expect(page.getByTestId('rebirth-open')).toContainText('20마리 받기')
    await page.getByTestId('rebirth-open').click()
    await expect(page.getByTestId('rebirth-confirm')).toContainText('그냥 환생')
    await expect(page.getByTestId('rebirth-confirm')).toContainText('20')
    await expect(page.getByTestId('rebirth-ad')).toContainText('광고 보고 3배 받기')
    await expect(page.getByTestId('rebirth-ad')).toContainText('60')
    await expect(page.getByTestId('rebirth-ad')).toBeEnabled()
    await page.screenshot({ path: `/tmp/idle-rebirth-ad-${width}.png` })
    await page.getByTestId('rebirth-ad').click()
    await expect(page.getByTestId('rebirth-got')).toContainText('생선 60마리를 받았어요')
    assert.deepEqual(rebirths, [{ ad: true }])
    await expect(page.getByTestId('rebirth-fish')).toContainText('60')
    await expect(page.getByTestId('rebirth-open')).toBeDisabled()
    // 받은 생선으로 영구 강화를 올린다 (600번).
    await forever('damage').getByRole('button').click()
    await expect(forever('damage')).toContainText('공격력 Lv.1')
    await expect(forever('damage')).toContainText('+0.25% → +0.5%')
    await expect(page.getByTestId('rebirth-fish')).toContainText('59')
    await expect(page.getByTestId('growth-tab-forever')).toContainText('59')
    await page.screenshot({ path: `/tmp/idle-growth-${width}.png`, fullPage: true })
    // Growth holds the stats only (decisions.md 530): no inventory, no skill list. Its two tabs are 강화 and 영구 강화 (600).
    await expect(page.getByRole('tab')).toHaveCount(2)
    await expect(page.getByTestId('weapon-picker')).toHaveCount(0)
    await page.getByRole('button', { name: '닫기 ✕' }).click()
    // Cats are drawn with diamonds (decisions.md 526), fielded in four slots, and shown in a scrolling six-column roster (488, 493, 495).
    await page.getByRole('button', { name: CAT_MENU }).click()
    await expect(page.getByRole('searchbox')).toHaveCount(0)
    await expect(page.locator('.idle-cat-grid > li')).toHaveCount(42)
    assert.equal(
      await page
        .locator('.idle-cat-grid')
        .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
      6,
    )
    await expect(page.getByTestId('cat')).toHaveCount(39)
    await expect(page.getByTestId('cat-slot')).toHaveCount(4)
    await expect(page.getByTestId('cat-field')).toHaveCount(0)
    // Every cat wears its grade (decisions.md 539), owned or not.
    await expect(page.locator('[data-testid=cat][data-code=night]')).toHaveAttribute(
      'data-grade',
      'A',
    )
    // The draws moved to the shop tab (541); the cats tab keeps the roster only.
    await expect(page.getByTestId('cat-gacha')).toHaveCount(0)
    const toShop = () => page.getByRole('button', { name: SHOP_MENU }).last().click()
    const toCats = () => page.getByRole('button', { name: CAT_MENU }).last().click()
    const pickCat = (code: string) => page.locator(`[data-testid=cat][data-code=${code}]`).click()
    await toShop()
    const diamonds = company.diamonds.amount
    // The draw buttons carry their diamond prices: one, the ten-pull (639) and the ad draw.
    await expect(page.getByTestId('cat-draw')).toContainText('다이아 100개')
    await expect(page.getByTestId('cat-draw-ten')).toContainText('10회 뽑기')
    await expect(page.getByTestId('cat-draw-ten')).toContainText('다이아 1,000개')
    await expect(page.getByTestId('cat-draw-ad')).toContainText('광고로 1회 뽑기')
    // The draw explanation and odds line is gone (700).
    await expect(page.getByTestId('draw-note')).toHaveCount(0)
    // The draw opens the same reveal as the weapon draw (decisions.md 508).
    const drawCat = async () => {
      await page.getByTestId('cat-draw').click()
      await expect(page.getByTestId('cat-drawn')).toBeVisible()
      await page.getByTestId('cat-reveal-close').click()
      await expect(page.getByTestId('cat-reveal')).toHaveCount(0)
    }
    await page.getByTestId('cat-draw').click()
    await expect(page.getByTestId('cat-drawn')).toHaveAttribute('data-code', 'sky')
    await expect(page.getByTestId('cat-drawn')).toHaveAttribute('data-new', 'true')
    await expect(page.getByTestId('cat-drawn')).toContainText('NEW! 새 고양이')
    await expect(page.getByTestId('cat-drawn-grade')).toContainText('C 등급')
    await expect(page.getByTestId('cat-drawn').getByTestId('skill-badge')).toHaveAttribute(
      'data-skill',
      'meteor',
    )
    await page.getByTestId('cat-reveal-close').click()
    await expect(page.getByTestId('cat-gacha')).toContainText(
      'C 등급 하늘냥 합류! 고유 스킬 메테오 스킬',
    )
    assert.equal(company.diamonds.amount, diamonds - company.diamonds.draw)
    // Today's goods (541): one free item; the free one is taken once and the tab's dot goes out.
    await expect(page.getByTestId('shop-item')).toHaveCount(1)
    const free = page.locator('[data-testid=shop-item][data-code=free]')
    await expect(free).toContainText('다이아 20개')
    await expect(free.getByTestId('shop-buy')).toContainText('무료')
    await expect(page.getByTestId('shop-dot').last()).toBeVisible()
    await free.getByTestId('shop-buy').click()
    await expect(page.getByTestId('shop-got')).toHaveText(
      '오늘의 무료 다이아: 다이아 20개 받았어요',
    )
    await expect(free.getByTestId('shop-buy')).toBeDisabled()
    await expect(free).toContainText('오늘 0 / 1번 남음')
    await expect(page.getByTestId('shop-dot')).toHaveCount(0)
    assert.equal(company.diamonds.amount, diamonds - company.diamonds.draw + 20)
    await expect(page.locator('[data-testid=shop-item]:not([data-code=free])')).toHaveCount(0)
    await expect(page.locator('.idle-shop-item .shop-art-icon')).toHaveCount(1)
    await page.screenshot({ path: `/tmp/idle-shop-${width}.png`, fullPage: true })
    await toCats()
    await pickCat('sky')
    const detail = page.getByTestId('cat-detail')
    await expect(detail).toHaveAttribute('data-code', 'sky')
    await detail.getByRole('button', { name: '하늘냥 정보·스킬 보기' }).click()
    const skills = page.getByTestId('skills')
    // The cat's own skill starts at level 1 and says when it levels up (decisions.md 515).
    // Picking a cat explains its skill (decisions.md 530): what it does, how it grows, the next level.
    // 고양이 정보는 스킬 탭에 있다 (658번): 등급·레벨과 공격 특성.
    await expect(skills.locator('.companion-skills > header')).toContainText('무기 공격력의')
    // 고양이 상세 보기 (668번): 목록을 가리고 그 고양이만 보이며, 스킬 목록 단추로 돌아간다.
    const catDetail = skills.getByTestId('skill-cat-detail')
    await expect(catDetail).toHaveAttribute('data-code', 'sky')
    await expect(catDetail.getByTestId('skill-back')).toBeVisible()
    await expect(skills.getByTestId('unique-skill')).toHaveCount(0)
    await expect(skills.locator('[data-testid=cat]')).toHaveCount(0)
    await page.screenshot({ path: `/tmp/idle-skill-cat-${width}.png` })
    await catDetail.getByTestId('skill-back').click()
    await expect(catDetail).toHaveCount(0)
    await expect(skills.getByTestId('unique-skill')).toHaveCount(0)
    await skills.locator('[data-testid=cat][data-code=sky]').click()
    await expect(catDetail).toHaveAttribute('data-code', 'sky')
    await expect(skills.getByTestId('cat-skill')).toContainText('고유 스킬 메테오 스킬 Lv.1')
    await expect(skills.getByTestId('cat-skill')).toContainText('운석 → 대운석 → 유성우')
    // The skill wears its badge (decisions.md 531): large here, small on the slot and the grid cell.
    const badge = skills.getByTestId('cat-skill').getByTestId('skill-badge').first()
    await expect(badge).toHaveAttribute('data-skill', 'meteor')
    await expect(badge).toHaveAttribute('data-level', '1')
    // The glint twinkles gently, and stays still when motion is reduced.
    assert.equal(
      await badge
        .locator('.skill-badge-glints path')
        .first()
        .evaluate((el) => getComputedStyle(el).animationName),
      width === 390 ? 'skill-badge-glint' : 'none',
    )
    await expect(skills.getByTestId('cat-skill-next')).toHaveText(
      '고양이 +9에 스킬 Lv.2 · 앞으로 9번 더 뽑기',
    )
    await toCats()
    await expect(
      page.locator('[data-testid=cat-slot][data-code=sky]').getByTestId('skill-badge'),
    ).toHaveAttribute('data-skill', 'meteor')
    // A cat not drawn yet shows its skill locked.
    await expect(
      page.locator('[data-testid=cat][data-code=mint]').getByTestId('skill-badge'),
    ).toHaveAttribute('data-level', '0')
    // Skills start at A grade (561): a cat without one wears no badge, a cat with two wears both.
    await expect(
      page.locator('[data-testid=cat][data-code=lilac]').getByTestId('skill-badge'),
    ).toHaveCount(0)
    const twin = page.locator('[data-testid=cat][data-code=snow]').getByTestId('skill-badge')
    await expect(twin).toHaveCount(2)
    await expect(twin.first()).toHaveAttribute('data-skill', 'ice')
    await expect(twin.last()).toHaveAttribute('data-skill', 'wind')
    await expect(detail.getByTestId('cat-field')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-testid=cat-slot][data-code=sky]')).toBeVisible()
    const mates = () =>
      page.evaluate(
        () => (window as unknown as { __mentalDamage?: { mates: number } }).__mentalDamage?.mates,
      )
    await expect.poll(mates).toBe(1)
    // The fielded cat wears its own skill's picture overhead, not the old magic star (557).
    const skillMarks = () =>
      page.evaluate(
        () =>
          (window as unknown as { __mentalDamage?: { skillMarks: string[][] } }).__mentalDamage
            ?.skillMarks,
      )
    await expect.poll(skillMarks).toEqual([['meteor']])
    await detail.getByTestId('cat-field').click()
    await expect(detail.getByTestId('cat-field')).toHaveAttribute('aria-pressed', 'false')
    await expect.poll(mates).toBe(0)
    await detail.getByTestId('cat-field').click()
    // Four field slots: the fifth cat waits until one rests.
    await toShop()
    for (let i = 0; i < 4; i++) await drawCat()
    await toCats()
    await pickCat('night')
    await expect(detail).toHaveAttribute('data-code', 'night')
    // 고양이 정보(등급·레벨·공격 특성)는 스킬 탭에서만 본다 (658번): 여기는 이름과 편성 단추만 있다.
    await expect(detail.getByTestId('cat-grade')).toHaveCount(0)
    await expect(detail).not.toContainText('무기 공격력의')
    // With the team full its button offers a swap instead of a dead "칸 없음" (#910).
    await expect(detail.getByTestId('cat-field')).toHaveCount(0)
    await expect(detail.getByTestId('cat-swap')).toHaveText('교체')
    await expect(detail.getByTestId('cat-swap')).toBeEnabled()
    await expect.poll(mates).toBe(4)
    // The last approved companion is visible below the fold and uses its own portrait/texture.
    const finalCat = company.idle.cats.at(-1)
    assert(finalCat)
    finalCat.level = 1
    await page.locator('[data-testid=cat][data-code=sky]').click()
    await detail.getByTestId('cat-field').click()
    const lastCat = page.locator('[data-testid=cat][data-code=oat]')
    await expect(lastCat).toBeEnabled()
    await lastCat.click()
    await expect(detail).toHaveAttribute('data-code', 'oat')
    await expect(detail.locator('.idle-cat-face image')).toHaveAttribute('href', /cat-faces/)
    const oat = faceRects.faces.oat
    await expect(detail.locator('.idle-cat-face')).toHaveAttribute(
      'viewBox',
      `${oat.x} ${oat.y} ${oat.w} ${oat.h}`,
    )
    await detail.getByTestId('cat-field').click()
    await expect.poll(mates).toBe(4)
    await expect(page.locator('[data-testid=cat-slot][data-code=oat]')).toBeVisible()
    await page.screenshot({ path: `/tmp/idle-roster-40-${width}.png`, fullPage: true })
    if (process.env.ROSTER_ONLY === '1') {
      assert.deepEqual(errors, [])
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
      )
      console.log(`PASS: 39 companion cards, last companion portrait and fielding at ${width}px`)
      await page.close()
      continue
    }
    await detail.getByTestId('cat-field').click()
    await page.locator('[data-testid=cat][data-code=sky]').click()
    await detail.getByTestId('cat-field').click()
    await page.screenshot({ path: `/tmp/idle-cats-${width}.png`, fullPage: true })
    // Equipment opens inside the cat tray (560: there is no separate weapons tab) and keeps the
    // wearer; picking the boss cat there keeps the equipment list open.
    await detail.getByTestId('cat-gun').click()
    await expect(detail).toHaveAttribute('data-code', 'sky')
    await expect(page.getByTestId('cat-gear')).toBeVisible()
    await expect(page.getByTestId('cat-weapon').first()).toBeVisible()
    await page.getByTestId('cat-boss').click()
    await expect(detail).toHaveAttribute('data-code', 'boss')
    await expect(page.getByTestId('cat-boss')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('cat-gear')).toBeVisible()
    await page.screenshot({ path: `/tmp/idle-weapons-${width}.png`, fullPage: true })
    // The weapons tab no longer links to the shop's weapon draw (639).
    await expect(page.getByTestId('weapon-to-shop')).toHaveCount(0)
    await page.getByRole('button', { name: '닫기 ✕' }).click()
    assert.equal(
      await page.evaluate(
        () =>
          (window as unknown as { idleCanvas: Element }).idleCanvas ===
          document.querySelector('[data-testid=idle-canvas] canvas'),
      ),
      true,
    )
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    )
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent('idle-app-active', { detail: false })),
    )
    await expect.poll(() => actions.at(-1)).toBe('stop')
    const stopped = actions.length
    await page.waitForTimeout(2200)
    assert.equal(actions.length, stopped)
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent('idle-app-active', { detail: true })),
    )
    await expect.poll(() => actions.slice(stopped).includes('start')).toBe(true)
    company.idle.wall = 6
    // The walls behind come from the server untouched, so the check does not hang on the health
    // curve: at 646's curve walls 7 and 8 hold only about 22, and pierced bullets wear them down
    // before the intact look is read.
    company.idle.upcoming = [
      { wall: 7, hp: 264, maxHp: 264 },
      { wall: 8, hp: 288, maxHp: 288 },
    ]
    await expect(page.getByTestId('idle-wall-number')).toHaveText('매도벽 6')
    await expect
      .poll(
        async () =>
          page.evaluate(
            () => (window as unknown as { __mentalWalls: () => unknown[] }).__mentalWalls().length,
          ),
        { timeout: 10000 },
      )
      .toBe(1)
    const walls = await page.evaluate(() =>
      (window as unknown as { __mentalWalls: () => { hp: number }[] }).__mentalWalls(),
    )
    assert.equal(walls.length, 1)
    assert(walls[0].hp > 0)
    await expect
      .poll(
        async () =>
          page.evaluate(
            () =>
              (
                window as unknown as { __mentalWalls: () => { arrived: boolean }[] }
              ).__mentalWalls()[0]?.arrived,
          ),
        { timeout: 15000 },
      )
      .toBe(true)
    const market = () =>
      page.evaluate(() =>
        (
          window as unknown as {
            __mentalMarket: () => {
              battleSeconds: number
              simSpeed: number
              physicsPaused: boolean
              running: boolean
              arena: { front: string }
              circuit: object | null
              boss: { name: string } | null
              catTextures: string[]
            }
          }
        ).__mentalMarket(),
      )
    // The fight runs at 1.5x (decisions.md 580): simScale(1.5) = 0.75.
    assert.equal((await market()).simSpeed, 0.75)
    // 서킷브레이커는 꺼 두었다(IdleEngine.CIRCUIT_ENABLED): 여기서는 켜서 보지 않는다.
    // 앱이 뒤로 가면 서버에 멈춤을 알리고 전투 시계가 선다. 돌아오면 다시 흐른다.
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent('idle-app-active', { detail: false })),
    )
    await expect.poll(() => actions.at(-1)).toBe('stop')
    await expect.poll(async () => (await market()).physicsPaused).toBe(true)
    const stoppedClock = (await market()).battleSeconds
    await page.waitForTimeout(800)
    assert.equal((await market()).battleSeconds, stoppedClock)
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent('idle-app-active', { detail: true })),
    )
    await expect.poll(async () => (await market()).physicsPaused).toBe(false)
    await expect.poll(async () => (await market()).battleSeconds).toBeGreaterThan(stoppedClock)
    // Cats stand still while they shoot a wall; they walk only after breaking it (decisions.md 493).
    // 달리기 그림은 고양이마다 발걸음 여덟 장이다(`mate-0-run-3`): 발걸음마다 다시 올리지 않는다.
    const running = async () =>
      (await market()).catTextures.some((key: string) => /-run-\d$/.test(key))
    await expect.poll(running, { timeout: 10000 }).toBe(false)
    const queuedWalls = () =>
      page.evaluate(
        () =>
          (
            window as unknown as {
              __mentalWalls: () => {
                upcoming: {
                  wall: number
                  hp: number
                  label: string
                  crack: string
                  top: number
                  bottom: number
                  visible: boolean
                  boss: boolean
                }[]
              }[]
            }
          ).__mentalWalls()[0]?.upcoming ?? [],
      )
    await expect.poll(async () => (await queuedWalls()).map((wall) => wall.wall)).toEqual([7, 8])
    // Wait for a settled queue and retain that exact snapshot. Combat keeps running during
    // screenshots and DOM checks, so a later read can find the next wall falling or an empty queue.
    const rearWalls = async () => {
      let walls: Awaited<ReturnType<typeof queuedWalls>> = []
      await expect
        .poll(async () => {
          walls = await queuedWalls()
          return (
            walls.length === 2 &&
            walls.every((wall) => wall.visible && wall.top >= 55) &&
            walls[1].bottom < walls[0].top
          )
        })
        .toBe(true)
      return walls
    }
    const intact = (await rearWalls())[0].crack
    company.idle.upcoming = [
      { wall: 7, hp: 30, maxHp: 264 },
      { wall: 8, hp: 100, maxHp: 288 },
    ]
    // The server's 30, less the pierced hits it has not handled yet (decisions.md 520, 532).
    await expect
      .poll(async () => (await queuedWalls())[0]?.hp ?? Number.POSITIVE_INFINITY)
      .toBeLessThanOrEqual(30)
    const rear = await rearWalls()
    assert(rear[0].hp >= 1)
    assert.notEqual(rear[0].crack, intact)
    // The walls behind show their remaining shares only (decisions.md 542): 30 of 264 health is
    // at most 4,500 of 39,600 shares, and the untouched one further back still reads more.
    const labels = rear.map((wall) => wall.label)
    assert(
      labels.every((label) => /^[\d,]+주$/.test(label)),
      `rear wall labels: ${labels}`,
    )
    const sharesOn = (label: string) => Number(label.replace(/[^\d]/g, ''))
    assert(sharesOn(labels[0]) >= 100 && sharesOn(labels[0]) <= 4500, labels[0])
    assert(sharesOn(labels[1]) > sharesOn(labels[0]), labels.join(' / '))
    await page.screenshot({
      path: `/tmp/idle-rear-${width}.png`,
      clip: { x: 0, y: 40, width, height: 260 },
    })
    const cash = await page.locator('.idle-cash').first().boundingBox()
    const number = await page.getByTestId('idle-wall-number').boundingBox()
    assert(cash && number && cash.x + cash.width <= number.x)
    // Income per second sits under the capital, inside the chip (#803).
    await expect(page.getByTestId('idle-income')).toHaveText('+48.5a/초')
    const income = await page.getByTestId('idle-income').boundingBox()
    assert(income && income.y >= cash.y && income.y + income.height <= cash.y + cash.height + 0.5)
    assert(income.x + income.width <= cash.x + cash.width + 0.5, 'income fits the capital chip')
    // The company tab is off (decisions.md 540), so its meeting dot is not shown either.
    await expect(page.getByTestId('meeting-dot')).toHaveCount(0)
    await expect(page.getByTestId('offline-income')).toHaveCount(0)
    const queue = rear
    assert(queue.every((wall) => wall.visible && wall.top >= 55))
    assert(queue[1].bottom < queue[0].top)
    await page.screenshot({ path: `/tmp/idle-${width}.png`, fullPage: true })
    await page.getByRole('button', { name: '성장' }).click()
    await page.screenshot({ path: `/tmp/idle-growth-${width}.png`, fullPage: true })
    await page.getByRole('button', { name: '닫기 ✕' }).click()
    if (width === 390) {
      // Twenty times the hits in a heartbeat: the wall must be too big for those as well.
      company.idle.hp = company.idle.maxHp = 1e9
      await page.waitForTimeout(1200)
      await page.evaluate(() =>
        (window as unknown as { __mentalSpeed: (n: number) => void }).__mentalSpeed(20),
      )
      await expect
        .poll(
          async () =>
            page.evaluate(
              () =>
                (
                  window as unknown as { __mentalMarket: () => { battleSeconds: number } }
                ).__mentalMarket().battleSeconds,
            ),
          { timeout: 30000 },
        )
        .toBeGreaterThan(185)
      assert.equal(await page.getByTestId('mental-result').count(), 0)
      await page.evaluate(() =>
        (window as unknown as { __mentalSpeed: (n: number) => void }).__mentalSpeed(1),
      )
      // The last fast hits are handled before the wall goes back to its size.
      await page.waitForTimeout(1500)
      company.idle.hp = company.idle.maxHp = 1200
      company.idle.wall = 8
      if (width === 390) {
        // The wall broke: every cat walks to the next one, then stops again.
        await expect.poll(running).toBe(true)
        await expect.poll(running, { timeout: 10000 }).toBe(false)
      }
      await expect.poll(async () => (await queuedWalls()).map((wall) => wall.wall)).toEqual([9, 10])
      // The tenth wall is an ordinary wall now (550): no big wall, no halt.
      assert.equal((await queuedWalls())[1].boss, false)
      company.idle.wall = 10
      await expect(page.getByTestId('idle-wall-number')).toHaveText('매도벽 10')
      await expect(page.getByTestId('idle-wall-number')).toHaveAttribute('data-state', 'auto')
      await expect
        .poll(async () => (await queuedWalls()).map((wall) => wall.wall))
        .toEqual([11, 12])
      // The boss wall stands at every 50th wall only: it shows behind wall 48 and 49.
      company.idle.wall = 48
      await expect
        .poll(async () => (await queuedWalls()).map((wall) => wall.boss))
        .toEqual([false, true])
      // 처음 쉰 벽은 예전의 기본 블록 벽이다 (732번): 쉰한 번째부터 전장의 벽이 선다.
      assert.match((await queuedWalls())[1].crack, /^sell-wall-classic-fort-/)
      company.idle.wall = 49
      await expect
        .poll(async () => (await queuedWalls()).map((wall) => wall.crack))
        .toEqual([
          expect.stringMatching(/^sell-wall-classic-fort-/),
          expect.stringMatching(/^sell-wall-neon-street-wall-/),
        ])
      const field = await page.locator('[data-testid=idle-canvas] canvas').elementHandle()
      const arena = (await market()).arena.front
      // The same battlefield and walls carry through the circuit breaker, boss and retreat.
      company.idle.wall = 50
      company.idle.boss = true
      company.idle.circuitSeconds = 4
      await expect(page.getByTestId('idle-wall-number')).toHaveText('거래 정지')
      await expect.poll(async () => (await market()).circuit).toBeTruthy()
      assert.equal((await market()).boss, null)
      company.idle.circuitSeconds = 0
      await expect(page.getByTestId('idle-wall-number')).toHaveText('보스 50', { timeout: 10000 })
      await expect(page.getByTestId('idle-wall-number')).toHaveAttribute('data-state', 'boss')
      await expect.poll(async () => (await market()).boss?.name, { timeout: 12000 }).toBeTruthy()
      await expect
        .poll(async () => (await queuedWalls()).map((wall) => wall.wall))
        .toEqual([51, 52])
      assert.equal((await market()).arena.front, arena)
      assert.equal(await field?.evaluate((canvas) => canvas.isConnected), true)
      await expect(page.getByTestId('boss-rule')).toHaveCount(0)
      await page.screenshot({ path: '/tmp/idle-boss.png' })
      // Clearing the boss pays its own reward, told once (549).
      Object.assign(company.idle, { bossReward: { wall: 50, diamonds: 100, money: 123_000_000 } })
      await expect(page.getByTestId('boss-reward')).toContainText('보스 50 클리어!')
      await expect(page.getByTestId('boss-reward')).toContainText('+100')
      await page.screenshot({ path: '/tmp/idle-boss-reward.png' })
      // A boss fight ends when the buy wall breaks. An ordinary fight rebuilds it.
      await page.evaluate(() =>
        (window as unknown as { __mentalBuyWallHit: (n: number) => void }).__mentalBuyWallHit(1e12),
      )
      await expect(page.getByTestId('idle-wall-number')).toHaveText('매도벽 40')
      assert.equal(await field?.evaluate((canvas) => canvas.isConnected), true)
      await page.locator('[data-testid=idle-canvas-loading]').waitFor({ state: 'hidden' })
      await page.waitForTimeout(1500)
      // A just-rebuilt wall may still be protected. Only inspect cleanup after a hit actually
      // breaks it, in the same browser task so the next frame cannot spawn another enemy.
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const dev = window as unknown as {
                __mentalBuyWallHit: (n: number) => void
                __mentalMarket: () => { flows: number; buyWall: { breaks: number } }
              }
              const before = dev.__mentalMarket().buyWall.breaks
              dev.__mentalBuyWallHit(1e12)
              const after = dev.__mentalMarket()
              return after.buyWall.breaks > before ? after.flows : null
            }),
          { timeout: 10000, intervals: [100] },
        )
        .toBe(0)
      await expect(page.getByTestId('idle-raid')).toContainText('매수벽 붕괴! 다시 세우는 중')
      await expect(page.getByTestId('idle-wall-number')).toHaveText('매도벽 40')
      assert.deepEqual(moves, [])
      await page.screenshot({ path: '/tmp/idle-buy-wall-broken.png' })
      company.idle.wall = 11
      company.idle.boss = false
      await expect(page.getByTestId('idle-wall-number')).toHaveText('매도벽 11')
      await expect
        .poll(
          async () =>
            page.evaluate(
              () =>
                (window as unknown as { __mentalWalls: () => unknown[] }).__mentalWalls().length,
            ),
          { timeout: 10000 },
        )
        .toBe(1)
    }
    await expect
      .poll(async () => (await queuedWalls()).map((wall) => wall.wall))
      .toEqual([company.idle.wall + 1, company.idle.wall + 2])
    await expect
      .poll(async () => (await queuedWalls()).map((wall) => wall.visible))
      .toEqual([true, true])
    // 보스전에서 돌아오면 새 일반 전장이다. 이후 메뉴·화면 크기를 바꿔도 이 캔버스를 유지한다.
    const fieldAfterBoss = await page.locator('[data-testid=idle-canvas] canvas').elementHandle()
    // The company tab is switched off (decisions.md 540): no tab, no ☰ button, no office screen.
    await expect(page.getByRole('button', { name: /^회사/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: '회사 메뉴' })).toHaveCount(0)
    const nav = page.getByRole('navigation', { name: '게임 메뉴' }).last()
    // 다섯 칸 (587번): 돌파·성장·고양이·무기·스킬·상점. 좁은 화면에서도 글자가 칸을 넘지 않는다.
    await expect(nav.getByRole('button')).toHaveCount(5)
    assert.deepEqual(
      await nav
        .getByRole('button')
        .evaluateAll((buttons) =>
          buttons.filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent),
        ),
      [],
      'menu labels fit their tabs',
    )
    // 글자가 두 줄로 꺾이지 않는다: 다섯 칸의 글자 높이가 모두 같다.
    assert.equal(
      new Set(
        await nav
          .locator('button > span')
          .evaluateAll((labels) => labels.map((l) => Math.round(l.getBoundingClientRect().height))),
      ).size,
      1,
      'menu labels stay on one line',
    )
    // 환생 아이콘은 안내창만 열며 실제 환생 확인을 건너뛰지 않는다.
    const rebirthShortcut = page.getByTestId('rebirth-shortcut')
    await expect(rebirthShortcut).toBeVisible()
    await expect(rebirthShortcut.locator('img')).toHaveJSProperty('complete', true)
    await rebirthShortcut.click()
    await expect(page.getByTestId('rebirth')).toBeVisible()
    await expect(page.getByTestId('rebirth-confirm')).toHaveCount(0)
    await page.getByTestId('idle-menu').getByRole('button', { name: '닫기 ✕' }).click()
    await expect(rebirthShortcut).toBeFocused()
    // 사장냥의 고유 스킬은 자동 전투에 없다 (667번): 오른쪽에는 매도벽 돌파 스테이지의 입구가 선다. 광고 스킬 (588번)은 왼쪽에 늘 셋이다.
    await expect(page.getByTestId('idle-active')).toHaveCount(0)
    await expect(page.getByTestId('idle-level')).toHaveCount(0)
    await expect(page.getByTestId('idle-ad-active')).toHaveCount(3)
    const levelButton = page.getByTestId('stage-shortcut')
    await expect(levelButton).toHaveAccessibleName('매도벽 돌파 스테이지')
    await expect(levelButton).toContainText('1-1')
    {
      const left = await page.getByTestId('idle-ad-actives').boundingBox()
      const right = await levelButton.boundingBox()
      assert(
        left && right && left.x + left.width < right.x,
        'ad skills left, the stage button right',
      )
      assert(left.x >= 0 && right.x + right.width <= width, 'skill buttons stay on screen')
      // 환생 단추는 광고 스킬 바로 위에 선다 (605번): 같은 줄에 맞추고 겹치지 않는다.
      const rebirth = await rebirthShortcut.boundingBox()
      assert(rebirth, 'rebirth shortcut is on screen')
      assert(Math.abs(rebirth.x - left.x) < 2, 'rebirth sits in the ad skill column')
      const gap = left.y - (rebirth.y + rebirth.height)
      assert(gap >= 0 && gap <= 12, `rebirth is right above the ad skills: ${gap}`)
    }
    // 광고 스킬은 설명을 먼저 확인하고 별도 버튼으로 실행한다. 브라우저는 기존 광고 완료 대체 동작을 쓴다.
    const boost = page.locator('[data-testid=idle-ad-active][data-code=boostDamage]')
    await expect(boost).toBeEnabled()
    await expect(boost).toHaveAccessibleName(/공격력 2배.*광고 효과 자세히 보기/)
    await expect(boost).toContainText('×2')
    await expect(boost.locator('.active-badge')).toBeVisible()
    await boost.click()
    await page.getByTestId('ad-skill-confirm').click()
    // The banner is not checked here: a monster raid's notice uses the same strip and may replace it.
    await expect.poll(() => usedActives).toEqual([{ code: 'boostDamage', ad: true }])
    await expect(boost).toHaveAccessibleName('공격력 2배 · 180초 남았어요')
    await expect(boost).not.toContainText('180s')
    await expect(boost.locator('.idle-active-shade')).toBeVisible()
    await expect(boost).toHaveCSS('border-radius', '50%')
    const boostSize = await boost.boundingBox()
    assert(boostSize && boostSize.width === 48 && boostSize.height === 48, 'compact round skill')
    await expect(boost).toBeEnabled()
    // 하나가 도는 동안에도 나머지 둘을 쓸 수 있다 (728번).
    await expect(page.locator('[data-testid=idle-ad-active][data-code=boostFire]')).toHaveAttribute(
      'aria-label',
      /공격속도 2배.*광고 효과 자세히 보기/,
    )
    await expect(page.locator('[data-testid=idle-ad-active][data-code=boostBuy]')).toHaveAttribute(
      'aria-label',
      /매수공격 2배.*광고 효과 자세히 보기/,
    )
    await page.screenshot({ path: `/tmp/idle-actives-${width}.png` })
    // 매도벽 돌파 스테이지 (667번): 단추를 누르면 스테이지 고르기가 열린다. 1-1만 열려 있다.
    await levelButton.click()
    const stageSelect = page.getByTestId('stage-select')
    await expect(stageSelect).toBeVisible()
    await expect(stageSelect.getByTestId('assault-lead')).toHaveCount(0)
    await expect(stageSelect.locator('[aria-current="step"]')).toHaveAttribute('data-stage', '1')
    // 출전 고양이는 출전 탭에서 고른다 (669번): 스테이지 고르기에는 따로 고르는 칸이 없다.
    await expect(stageSelect.getByTestId('stage-team')).toHaveCount(0)
    await expect(stageSelect.getByTestId('assault-stage')).toHaveCount(10)
    await expect(stageSelect.locator('[data-testid=assault-stage][data-stage="1"]')).toBeEnabled()
    await expect(stageSelect.locator('[data-testid=assault-stage][data-stage="2"]')).toBeDisabled()
    await page.screenshot({ path: `/tmp/idle-stage-select-${width}.png` })
    await page.getByRole('button', { name: '닫기 ✕' }).click()
    await expect(page.getByTestId('idle-menu')).toHaveCount(0)
    // 스킬 탭 (674번): 스테이지 카드의 설명과 목록은 없고, 고양이 고유 스킬 목록만 있다. 장착 칸도 없다.
    await nav.getByRole('button', { name: '스킬', exact: true }).click()
    await expect(page.getByTestId('skills')).toBeVisible()
    await expect(page.getByTestId('skill-level')).toHaveCount(0)
    await expect(page.getByTestId('unique-skill')).toHaveCount(0)
    await expect(page.getByTestId('skill-slot')).toHaveCount(0)
    await expect(page.getByTestId('skill-equip')).toHaveCount(0)
    await expect(page.getByTestId('skills')).toContainText('고양이 고유 스킬')
    await expect(page.getByTestId('skills').getByText('광고 스킬', { exact: true })).toHaveCount(0)
    await page.screenshot({ path: `/tmp/idle-skills-${width}.png` })
    await page.getByRole('button', { name: '닫기 ✕' }).click()
    await expect(page.getByTestId('idle-menu')).toHaveCount(0)
    await expect(nav.getByRole('button', { name: /^무기/ })).toHaveCount(0)
    await expect(nav.getByRole('button', { name: '돌파', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    for (const name of [/^성장/, CAT_MENU, '스킬', SHOP_MENU]) {
      const tab = page
        .getByRole('navigation', { name: '게임 메뉴' })
        .last()
        .getByRole('button', typeof name === 'string' ? { name, exact: true } : { name })
      await tab.click()
      await expect(page.getByTestId('idle-menu')).toBeVisible()
      await expect(
        page
          .getByRole('navigation', { name: '게임 메뉴' })
          .last()
          .getByRole('button', typeof name === 'string' ? { name, exact: true } : { name }),
      ).toHaveAttribute('aria-current', 'page')
      await page.getByRole('button', { name: '닫기 ✕' }).click()
      await expect(page.getByTestId('idle-menu')).toHaveCount(0)
    }
    await expect(page.getByTestId('office-scene')).toHaveCount(0)
    // A short viewport keeps the fixed navigation on screen.
    await page.setViewportSize({ width, height: 640 })
    await nav.getByRole('button', { name: '돌파', exact: true }).click()
    await expect(page.getByTestId('office-scene')).toHaveCount(0)
    await expect(page.getByTestId('idle-wall-number')).toBeVisible()
    await expect
      .poll(async () => {
        const queue = await queuedWalls()
        return queue.length === 2 && queue.every((wall) => wall.top >= 55)
      })
      .toBe(true)
    await page.screenshot({ path: `/tmp/idle-stack-short-${width}.png`, fullPage: true })
    assert.equal(await fieldAfterBoss?.evaluate((canvas) => canvas.isConnected), true)
    await expect(page.getByTestId('idle-battle')).toBeVisible()
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log(
    'PASS: main view, heartbeat, background stop/resume, skill gating, five tabs, 320/390/1024px',
  )
} finally {
  await browser.close()
}
