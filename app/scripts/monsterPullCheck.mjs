// 일반 매도벽은 티켓만 내보낸다. 벽이 교체돼도 내려오던 티켓의 속도는 유지한다.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { company as fixture } from './fixture.ts'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
try {
  let wall = 1
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route(/\/api\/(company|sessions)(\/|$|\?)/, (route) =>
    route.fulfill({
      json: {
        ...fixture,
        idle: {
          wall,
          hp: 1e9,
          maxHp: 1e9,
          dps: 0,
          earned: 0,
          boss: false,
          circuitSeconds: 0,
          sequence: route.request().postDataJSON()?.sequence ?? 0,
          upcoming: [],
          skills: [],
          cats: [],
          fieldSlots: 4,
          bossFielded: true,
          wallDps: 0,
          power: 1,
          income: { perSecond: 0, staffPerSecond: 0, bonusPercent: 0 },
          offline: null,
          lastDraws: [],
          actives: [],
        },
      },
    }),
  )
  await page.goto(process.env.APP_URL ?? 'http://localhost:5182/app/')
  await page.locator('[data-testid=idle-canvas] canvas').waitFor()
  const standing = () => page.evaluate(() => window.__mentalWalls?.().some((w) => w.arrived))
  await page.waitForFunction(() => window.__mentalWalls?.().some((w) => w.arrived))
  const orders = { standing: 0, changing: 0, samples: 0 }
  let changes = 0
  const until = Date.now() + 9000
  let nextBreak = Date.now() + 1200
  while (Date.now() < until) {
    if (Date.now() >= nextBreak && (await standing())) {
      // 서버의 벽 번호가 넘어가면 화면의 벽이 부서지고 다음 벽이 내려온다.
      wall++
      changes++
      nextBreak = Date.now() + 1500
    }
    const sample = await page.evaluate(() => ({
      arrived: window.__mentalWalls().some((w) => w.arrived),
      monsters: window.__mentalMarket().monsters.filter((m) => m.y > 0),
      orders: window.__mentalMarket().orders.filter((m) => m.y > 0),
    }))
    for (const order of sample.orders) {
      const key = sample.arrived ? 'standing' : 'changing'
      orders[key] = Math.max(orders[key], order.velocityY)
      if (!sample.arrived) orders.samples++
    }
    assert.equal(sample.monsters.length, 0, 'only sell tickets spawn on ordinary stages')
    await page.waitForTimeout(25)
  }
  assert.ok(changes >= 3, `walls changed: ${changes}`)
  assert.ok(orders.samples > 10, `sell orders were seen while the wall changed: ${orders.samples}`)
  assert.ok(orders.standing > 0, 'sell orders come down while the wall stands')
  assert.ok(
    orders.changing <= orders.standing * 1.2 + 5,
    `sell orders are not pulled with the wall: ${orders.changing} px/s vs ${orders.standing} px/s`,
  )
  assert.deepEqual(errors, [])
  await page.close()
  console.log(`sell tickets only · ${changes} wall transitions`)
} finally {
  await browser.close()
}
