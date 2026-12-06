// 매도벽이 부서져 다음 벽이 내려올 때 몬스터는 함께 끌려오지 않는다 (decisions.md 731번): 자동 전투에서 습격 온 몬스터가 내려오는 빠르기는
// 벽이 서 있을 때와 벽이 바뀌는 동안이 같다. 고치기 전에는 벽이 내려오는 빠르기만큼 더해져 확 당겨져 왔다. 개발 서버에서만 돈다.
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
  // 크고 느린 투기 세력을 부른다: 벽이 바뀌는 동안에도 화면에 남아 있다.
  await page.evaluate(() =>
    window.dispatchEvent(new CustomEvent('idle-test-raid', { detail: 'spec' })),
  )
  await page.waitForFunction(() => window.__mentalMarket().monsters.some((m) => m.y > 40))
  const fastest = { standing: 0, changing: 0 }
  // 날아가던 매도 물량도 같다 (754번).
  const orders = { standing: 0, changing: 0, samples: 0 }
  let changes = 0
  let samples = 0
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
    for (const monster of sample.monsters) {
      const key = sample.arrived ? 'standing' : 'changing'
      fastest[key] = Math.max(fastest[key], monster.velocityY)
      if (!sample.arrived) samples++
    }
    await page.waitForTimeout(25)
  }
  assert.ok(changes >= 3, `walls changed: ${changes}`)
  assert.ok(samples > 10, `monsters were seen while the wall changed: ${samples}`)
  assert.ok(fastest.standing > 0, 'monsters come down while the wall stands')
  // 다음 벽은 초당 150px 넘게 내려온다: 끌려오면 그만큼 빨라진다.
  assert.ok(
    fastest.changing <= fastest.standing * 1.2 + 5,
    `monsters are not pulled with the wall: ${fastest.changing} px/s vs ${fastest.standing} px/s`,
  )
  assert.ok(orders.samples > 10, `sell orders were seen while the wall changed: ${orders.samples}`)
  assert.ok(orders.standing > 0, 'sell orders come down while the wall stands')
  assert.ok(
    orders.changing <= orders.standing * 1.2 + 5,
    `sell orders are not pulled with the wall: ${orders.changing} px/s vs ${orders.standing} px/s`,
  )
  assert.deepEqual(errors, [])
  await page.close()
  console.log(
    `orders ${Math.round(orders.standing)}/${Math.round(orders.changing)} n=${orders.samples} · monster pull ok: ${changes} walls, ${Math.round(fastest.standing)} px/s standing, ${Math.round(fastest.changing)} px/s changing`,
  )
} finally {
  await browser.close()
}
