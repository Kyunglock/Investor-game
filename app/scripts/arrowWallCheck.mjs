// 화살은 매도벽을 뚫지 못한다 (decisions.md 730번): 자동 전투에서 서리냥의 서리화살이 매도벽의 칸에 맞으면 거기서 끝난다.
// 벽을 지나 위로 날아가는 화살이 없어야 하고, 명중은 서버로 실려 간다. 개발 서버에서만 돈다.
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { company as fixture } from './fixture.ts'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
try {
  const company = structuredClone(fixture)
  company.idle = {
    wall: 1,
    hp: 1e9,
    maxHp: 1e9,
    dps: 0,
    earned: 0,
    boss: false,
    circuitSeconds: 0,
    sequence: 0,
    upcoming: [],
    skills: [],
    fieldSlots: 4,
    bossFielded: true,
    wallDps: 0,
    power: 1,
    income: { perSecond: 0, staffPerSecond: 0, bonusPercent: 0 },
    offline: null,
    lastDraws: [],
    actives: [],
    cats: [
      {
        code: 'frost',
        name: '서리냥',
        level: 1,
        damagePercent: 100,
        firePercent: 100,
        criticalPercent: 100,
        fielded: true,
        slot: 0,
        skills: [{ code: 'iceArrow', name: '서리화살' }],
        skillLevel: 1,
        skillNextLevel: 10,
        grade: 'S',
        weapon: null,
      },
    ],
  }
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    window.__arrowHits = 0
    window.addEventListener('idle-hit-counted', (event) => {
      if (event.detail.kind === 'iceArrow') window.__arrowHits++
    })
  })
  await page.route(/\/api\/(company|sessions)(\/|$|\?)/, (route) =>
    route.fulfill({ json: company }),
  )
  await page.goto(process.env.APP_URL ?? 'http://localhost:5182/app/')
  await page.locator('[data-testid=idle-canvas] canvas').waitFor()
  await page.waitForFunction(() => window.__mentalWalls?.().some((wall) => wall.arrived))
  let seen = 0
  let highest = Number.POSITIVE_INFINITY
  const until = Date.now() + 12000
  while (Date.now() < until) {
    const sample = await page.evaluate(() => ({
      wall: window.__mentalWalls()[0],
      flows: window.__mentalMarket().skillShots.filter((flow) => flow.spell === 'iceArrow'),
    }))
    for (const flow of sample.flows) {
      // 매도 물량을 뚫고 벽 옆으로 비껴 나간 화살은 벽과 상관없다: 벽의 폭 안에 있는 화살만 본다.
      if (!sample.wall || flow.x < sample.wall.left || flow.x > sample.wall.right) continue
      seen++
      highest = Math.min(highest, flow.y - sample.wall.bottom)
      // 벽의 아래 끝보다 한 걸음(한 틀에 나아가는 거리) 넘게 올라간 화살은 없다.
      assert.ok(
        flow.y > sample.wall.bottom - 40,
        `arrow inside the wall: ${flow.x}, ${flow.y} above ${sample.wall.bottom}`,
      )
    }
    await page.waitForTimeout(30)
  }
  assert.ok(seen > 5, `arrows were seen in flight: ${seen}`)
  await expect.poll(() => page.evaluate(() => window.__arrowHits)).toBeGreaterThan(2)
  assert.deepEqual(errors, [])
  await page.close()
  console.log(`arrow wall ok: ${seen} samples, closest ${Math.round(highest)}px to the wall bottom`)
} finally {
  await browser.close()
}
