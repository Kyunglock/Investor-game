import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { company } from './fixture.ts'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  let wall = 50
  await page.route(/\/api\/(company|sessions)(\/|$|\?)/, (route) =>
    route.fulfill({
      json: {
        ...company,
        idle: {
          ...company.idle,
          wall,
          hp: 1200,
          maxHp: 1200,
          boss: true,
          cats: [],
          skills: [],
          upcoming: [],
          circuitSeconds: 0,
          sequence: 0,
          fieldSlots: 4,
          income: { perSecond: 0, staffPerSecond: 0, bonusPercent: 0 },
        },
      },
    }),
  )
  const keys = new Set()
  for (; wall <= 550; wall += 50) {
    await page.goto(process.env.APP_URL ?? 'http://localhost:5184/app/')
    await page.locator('[data-testid=idle-canvas] canvas').waitFor()
    await page.locator('[data-testid=idle-canvas-loading]').waitFor({ state: 'hidden' })
    assert.equal(await page.evaluate(() => window.__mentalWalls().length), 1)
    await page.waitForFunction(() => window.__mentalMarket().boss?.name)
    await page.evaluate(() => window.__mentalSpeed(3))
    await page.waitForFunction(() => window.__mentalMarket().monsters.length > 0)
    assert.ok(
      await page.evaluate(() => window.__mentalMarket().boss.y < window.__mentalWalls()[0].bottom),
    )
    const volley = await page.waitForFunction(() => {
      const { boss, bossShots } = window.__mentalMarket()
      const xs = bossShots.map((shot) => shot.x)
      return (
        bossShots.length >= 2 &&
        Math.max(...xs) - Math.min(...xs) > 2 && { name: boss.name, shots: bossShots }
      )
    })
    const { name, shots } = await volley.jsonValue()
    assert.ok(shots.every((shot) => shot.texture === `wall-boss-attack-${name}`))
    keys.add(shots[0].texture)
    console.log(wall, name)
  }
  assert.equal(keys.size, 11)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
