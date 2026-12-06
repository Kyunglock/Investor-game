// 광고를 본 뒤 부재 보상 창이 뜨고 닫혀도 화면이 눌린다 (decisions.md 756번).
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { company as fixture } from './fixture.ts'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
try {
  for (const width of [390]) {
    const company = structuredClone(fixture)
    company.diamonds.amount = 0
    company.armory = { mergeCount: 2, lastDraw: null, lastDraws: [] }
    company.weapons = [
      {
        kind: 'pistol',
        name: '권총',
        grade: 'F',
        gradeName: 'F',
        damagePercent: 100,
        fireMs: 260,
        power: 0,
        bulletSpeed: 720,
        equipped: true,
        count: 1,
      },
    ]
    company.idle = {
      wall: 1,
      hp: 1200,
      maxHp: 1200,
      dps: 0,
      earned: 0,
      boss: false,
      circuitSeconds: 0,
      sequence: 0,
      upcoming: [],
      skills: [],
      fieldSlots: 4,
      wallDps: 0,
      power: 1,
      income: { perSecond: 0, staffPerSecond: 0, bonusPercent: 0 },
      offline: null,
      lastDraws: [],
      cats: [
        {
          code: 'sky',
          name: '하늘냥',
          level: 1,
          damagePercent: 50,
          firePercent: 100,
          criticalPercent: 100,
          fielded: true,
          skills: [],
          skillLevel: 1,
          skillNextLevel: 10,
          grade: 'C',
          weapon: null,
        },
      ],
    }
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 844 },
      reducedMotion: 'reduce',
    })
    const errors = []
    const calls = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/src/app/ads.ts*', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: `export const AD_UNAVAILABLE = '광고를 불러오지 못했어요.'; export const preloadRewardedAd = () => {}; export async function watchRewardedAd() { await new Promise(r => setTimeout(r, 250)); return window.adResult || 'rewarded'; }`,
      }),
    )
    await page.route(/\/api\/(company|sessions)(\/|$|\?)/, (route) => {
      const url = route.request().url()
      if (url.endsWith('/idle/active')) {
        const body = route.request().postDataJSON()
        calls.push(body)
        company.idle.actives.find((active) => active.code === body.code).left = 180
        // 광고가 길어 서버가 그동안을 '자리를 비운 시간'으로 쳤다: 이 응답부터 부재 보상이 실려 온다.
        company.idle.offline = { at: 1765000000000, seconds: 75, earned: 1234, capped: false }
      }
      if (url.endsWith('/cat/draw') || url.endsWith('/weapon/draw')) {
        const body = route.request().postDataJSON()
        assert.equal(body.count, 1)
        const cat = url.endsWith('/cat/draw')
        const key = cat ? 'catLeft' : 'weaponLeft'
        if (body.ad) {
          assert.ok(company.adDraws[key] > 0)
          company.adDraws[key]--
        } else company.diamonds.amount -= company.diamonds.draw
        calls.push({ cat, ...body })
        if (cat) company.idle.cats[0].level++
        else {
          company.weapons[0].count++
          company.armory.lastDraw = { kind: 'pistol', grade: 'F', isNew: false }
          company.armory.lastDraws = [company.armory.lastDraw]
        }
      }
      return route.fulfill({ json: company })
    })

    company.idle.actives = [
      ['boostFire', '공격속도 2배'],
      ['boostDamage', '공격력 2배'],
      ['boostBuy', '매수공격 2배'],
    ].map(([code, name]) => ({
      code,
      name,
      ad: true,
      cooldown: 180,
      seconds: 180,
      readyIn: 0,
      left: 0,
    }))
    await page.goto(process.env.APP_URL ?? 'http://localhost:5182/app/')
    await page.locator('[data-testid=idle-canvas] canvas').waitFor()
    // 광고 스킬 창을 열고 광고를 끝까지 본다. 창이 닫히기 전에 부재 보상 창이 그 위에 뜬다.
    await page.locator('[data-testid=idle-ad-active][data-code=boostDamage]').click()
    await page.getByTestId('ad-skill-confirm').click()
    await expect(page.getByTestId('offline-income')).toBeVisible()
    await expect(page.getByTestId('ad-skill-details')).toHaveCount(0)
    assert.equal(calls.length, 1)
    await page.getByTestId('offline-confirm').click()
    await expect(page.getByTestId('offline-income')).toHaveCount(0)
    // 두 창이 다 닫혔으면 화면이 다시 눌린다: 전에는 닫힌 광고 창의 뒤로 가기가 되살아나 내내 inert였다 (756번).
    await expect(page.getByTestId('shell')).not.toHaveAttribute('inert')
    assert.equal(
      await page.evaluate(
        async () => (await import('/app/src/app/ui.ts')).useAppUi.getState().modalBack,
      ),
      null,
    )
    await page.getByTestId('idle-options').click()
    await expect(page.getByTestId('power-save-on')).toBeVisible()
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log('ad then away notice ok: screen stays clickable')
} finally {
  await browser.close()
}
