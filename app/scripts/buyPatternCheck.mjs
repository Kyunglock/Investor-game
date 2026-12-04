// 매수 주문 (decisions.md 718~723번): 출전 탭에 패턴 고르기는 없고, 전장을 누르고 있으면 누른 자리로 이어 쏜다.
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { company as fixture } from './fixture.ts'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
try {
  const width = 390
  const company = structuredClone(fixture)
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route(/\/api\/(company|sessions)(\/|$|\?)/, (route) =>
    route.fulfill({ json: company }),
  )
  await page.goto(process.env.APP_URL ?? 'http://localhost:5182/app/')
  await page.locator('[data-testid=idle-canvas] canvas').waitFor()
  // 출전 탭은 고양이·무기 둘뿐이다 (723번): 매수 티켓 탭과 패턴 고르기는 없앴다.
  await page.locator('[data-tutorial-menu=cats]').click()
  await expect(page.getByRole('tab')).toHaveCount(2)
  await expect(page.getByRole('tab', { name: '매수 티켓', exact: true })).toHaveCount(0)
  await expect(page.getByTestId('buy-pattern')).toHaveCount(0)
  await expect(page.getByRole('list', { name: '출전 칸' })).toBeVisible()
  await page.getByRole('button', { name: '닫기 ✕' }).click()
  // 전에 고른 패턴이 이 기기에 남아 있어도 따르지 않는다: 늘 양옆이다.
  await page.evaluate(() => localStorage.setItem('buy-pattern', 'center'))
  const orders = () =>
    page.evaluate(
      () => window.__mentalMarket?.().buyWall?.feedback?.orders?.map((o) => o.x) ?? null,
    )
  const seen = []
  await expect
    .poll(
      async () => {
        for (const x of (await orders()) ?? []) seen.push(x)
        return seen.filter((x) => x < width * 0.3 || x > width * 0.7).length
      },
      { timeout: 60000 },
    )
    .toBeGreaterThan(3)
  // 손을 댄 자리로 쏘기 (718·719번): 화면 가운데를 누르고 있으면 주문이 그 자리의 세로 한 줄로 뜬다.
  await page.mouse.move(195, 330)
  await page.mouse.down()
  // 주문은 금세 사라지고 한 묶음이 뜨는 간격도 길어졌다(727번). 한순간에 셋이 보이기를 기다리지 않고, 본 것을 모아 센다.
  let held = 0
  await expect
    .poll(
      async () => {
        held += ((await orders()) ?? []).filter((x) => Math.abs(x - 195) < 1).length
        return held
      },
      { timeout: 120000, intervals: [100] },
    )
    .toBeGreaterThan(2)
  await page.mouse.up()
  assert.deepEqual(errors, [])
  console.log('buy pattern ok')
} finally {
  await browser.close()
}
