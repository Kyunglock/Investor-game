import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { company as fixture } from './fixture.ts'

const base = process.env.APP_URL ?? 'http://localhost:5182/app/'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
const shots = new URL('./shots/ss-lab/', import.meta.url)
await mkdir(shots, { recursive: true })
const company = (sandbox, id = 'ss-test-company') => ({
  ...structuredClone(fixture),
  companyId: id,
  sandbox,
  idle: {
    wall: 3,
    hp: 100,
    maxHp: 100,
    dps: 0,
    earned: 0,
    boss: false,
    circuitSeconds: 0,
    sequence: 0,
    upcoming: [],
    skills: [],
    cats: [],
    fieldSlots: 4,
    wallDps: 0,
    power: 1,
    income: { perSecond: 0, staffPerSecond: 0, bonusPercent: 0 },
    offline: null,
  },
})
try {
  // 주소 플래그로 입구만 열려도 신규 목록/모델/스타일을 요청하지 않는다.
  for (const suffix of ['', '?test=1']) {
    const page = await browser.newPage()
    const requests = []
    page.on('request', (r) => requests.push(r.url()))
    await page.route(/\/api\/(company|sessions|sandbox)(\/|$|\?)/, (route) =>
      route.fulfill({ json: company(false) }),
    )
    await page.goto(`${base}${suffix}`)
    await expect(page.getByTestId('idle-canvas')).toBeVisible({ timeout: 30000 })
    await expect(page.getByTestId('ss-lab-entry')).toHaveCount(0)
    assert.ok(
      !requests.some((url) => /ssLab\/|reserve\/ss-20\/|ss-lab\.css/.test(url)),
      '일반 회사가 SS 자산을 요청했다',
    )
    await page.close()
  }
  for (const [width, height, reduced] of [
    [1280, 1000, false],
    [390, 844, true],
    [320, 568, false],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    })
    await page.clock.install()
    let current = company(true)
    let failModel = width === 1280
    await page.route('**/reserve/ss-20/01-eclipse-poses.png', (route) =>
      failModel ? route.abort('failed') : route.continue(),
    )
    const errors = [],
      writes = [],
      assets = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (/reserve\/ss-20/.test(r.url())) assets.push(r.url())
    })
    await page.route(/\/api\/(company|sessions|sandbox)(\/|$|\?)/, (route) => {
      const path = new URL(route.request().url()).pathname
      // 배경의 기존 방치 전투 동기화는 계속된다. 연구소는 별도 지급/뽑기 요청을 보내지 않는다.
      if (route.request().method() !== 'GET' && path !== '/api/company/idle') writes.push(path)
      return route.fulfill({ json: current })
    })
    await page.goto(base)
    await page.getByTestId('idle-sandbox').click({ timeout: 30000 })
    assert.equal(assets.length, 0, '입장 전 신규 자산 요청')
    await page.getByTestId('ss-lab-entry').click()
    const lab = page.getByRole('dialog', { name: 'SS 연구소', exact: true })
    await expect(lab).toBeVisible({ timeout: 30000 })
    await expect(lab.locator('.ss-collection-item')).toHaveCount(20)
    if (failModel) {
      await expect(lab.locator('.ss-preview [role=alert]')).toBeVisible()
      failModel = false
      await lab.getByRole('button', { name: '모델 다시 불러오기' }).click()
      await expect(lab.locator('.ss-preview canvas')).toHaveAttribute('aria-busy', 'false')
      await expect(lab.locator('.ss-preview [role=alert]')).toHaveCount(0)
    }
    await lab.evaluate((el) => {
      el.scrollTop = 0
    })
    await page.screenshot({ path: fileURLToPath(new URL(`entry-${width}.png`, shots)) })
    // 1.6초 자동 종료와 Playwright의 스크롤/클릭 대기가 경쟁하지 않게 시간을 멈춘다.
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000))
    const beforeDraw = [...writes]
    const drawTen = lab.getByRole('button', { name: /10회 시험 뽑기/ })
    await expect(drawTen).toBeEnabled()
    // 중복 검사용 난수는 동기 클릭 안에서만 바꾼다. 배경 게임의 텍스처 ID에는 영향이 없다.
    await drawTen.evaluate((button) => {
      const random = Math.random
      try {
        Math.random = () => 0
        button.click()
      } finally {
        Math.random = random
      }
    })
    if (!reduced) {
      await expect(drawTen).toBeDisabled()
      // 실제 시간이 연출 길이를 넘어도 수동 건너뛰기 경로를 검증할 수 있어야 한다.
      if (width === 1280) await page.waitForTimeout(1800)
      await expect(lab.locator('.ss-result')).toHaveCount(0)
      await lab.getByRole('button', { name: '연출 건너뛰기' }).click()
    } else {
      await expect(lab.getByRole('button', { name: '연출 건너뛰기' })).toHaveCount(0)
    }
    await expect(lab.locator('.ss-result')).toHaveCount(10)
    await expect(lab.locator('.ss-new')).toHaveCount(1)
    await expect(lab.locator('.ss-copy')).toHaveCount(9)
    if (width === 1280) {
      await lab.evaluate((el) =>
        Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
      )
      await page.screenshot({ path: fileURLToPath(new URL('draw-ten.png', shots)) })
    }
    await expect(lab.locator('.ss-result img').first()).toBeVisible()
    await lab.getByRole('button', { name: /1회 시험 뽑기/ }).click()
    if (!reduced) {
      await expect(lab.getByRole('button', { name: '연출 건너뛰기' })).toBeVisible()
      await page.clock.runFor(1599)
      await expect(lab.locator('.ss-result')).toHaveCount(0)
      await expect(drawTen).toBeDisabled()
      await page.clock.runFor(1)
    }
    await expect(lab.locator('.ss-result')).toHaveCount(1, { timeout: 5000 })
    await expect(drawTen).toBeEnabled()
    await page.clock.resume()
    assert.deepEqual(writes, beforeDraw, '시험 뽑기가 API에 상태를 썼다')
    await lab.getByRole('button', { name: '결과 접기' }).click()
    await lab.getByLabel('SS 고양이 검색').fill('없을이름')
    await expect(lab.getByText('검색 결과가 없어요.', { exact: false })).toBeVisible()
    await lab.getByLabel('SS 고양이 검색').fill('')
    const names = await lab.locator('.ss-collection-item .ss-card-caption h3').allTextContents()
    // 20개 실제 이미지를 모두 디코드하고 보스/일반 적 시연을 전환한다.
    for (const name of width === 1280 ? names : ['월식냥']) {
      await lab.getByRole('button', { name: `${name} 선택`, exact: true }).click()
      await expect(lab.locator('.ss-detail .ss-card h3')).toHaveText(name)
      await lab.getByRole('button', { name: '일반 적', exact: true }).click()
      await lab.getByRole('button', { name: '보스', exact: true }).click()
      await expect(lab.locator('.ss-preview canvas')).toHaveAttribute('aria-busy', 'false')
      await expect(lab.locator('.ss-preview [role=alert]')).toHaveCount(0)
    }
    await lab.getByRole('button', { name: '월식냥 선택', exact: true }).click()
    await lab.locator('.ss-preview canvas').scrollIntoViewIfNeeded()
    await page.waitForTimeout(reduced ? 250 : 3000)
    await page.screenshot({
      path: fileURLToPath(new URL(`preview-${width}.png`, shots)),
    })
    const overflow = await lab.evaluate((el) => el.scrollWidth > el.clientWidth + 1)
    assert.equal(overflow, false, `${width}px 연구소 가로 넘침`)
    await lab.evaluate(async (el) => {
      const images = [...el.querySelectorAll('img')]
      for (const img of images) {
        img.loading = 'eager'
        await img.decode()
      }
    })
    await page.keyboard.press('Escape')
    await expect(lab).toHaveCount(0)
    await expect(page.getByTestId('ss-lab-entry')).toBeFocused()
    await page.getByTestId('ss-lab-entry').click()
    await expect(lab.getByText('0/20 시험 획득')).toBeVisible()
    // Android도 같은 modalBack 핸들러로 닫힌다. native dialog 내부에서 Tab이 순환한다.
    await lab.getByRole('button', { name: 'SS 연구소 닫기' }).focus()
    await page.keyboard.press('Shift+Tab')
    assert.equal(await lab.evaluate((el) => el.contains(document.activeElement)), true)
    await page.evaluate(async (url) => {
      const { useAppUi } = await import(url)
      useAppUi.getState().back()
    }, new URL('src/app/ui.ts', base).href)
    await expect(lab).toHaveCount(0)
    await page.getByTestId('ss-lab-entry').click()
    await expect(lab).toBeVisible()
    // React 상태에서 회사 변경/권한 해제를 재현: 렌더와 같은 턴에 연구소가 제거되어야 한다.
    current = company(true, 'another-company')
    await expect(lab).toHaveCount(0, { timeout: 10000 })
    await page.getByTestId('idle-sandbox').click()
    await page.getByTestId('ss-lab-entry').click()
    await expect(lab.getByText('0/20 시험 획득')).toBeVisible()
    current = company(false)
    await expect(lab).toHaveCount(0, { timeout: 10000 })
    await expect(page.getByTestId('ss-lab-entry')).toHaveCount(0)
    assert.deepEqual(errors, [])
    await page.close()
    console.log(`SS 연구소 ${width}px / reduced=${reduced}: 완료`)
  }
} finally {
  await browser.close()
}
