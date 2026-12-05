import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { company as fixture } from './fixture.ts'

// SS는 별도 초상화 창 없이 해당 카드에서 공개된다. 순서·3초 잠금·오로라 수명·작은 화면을 검증한다.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const company = structuredClone(fixture)
    company.diamonds.amount = 5000
    const cat = (code, name, grade, level) => ({
      code,
      name,
      grade,
      level,
      damagePercent: 300,
      firePercent: 100,
      criticalPercent: 100,
      fielded: code === 'sky',
      skills: [],
      skillLevel: 1,
      skillNextLevel: 10,
      weapon: null,
    })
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
      cats: [cat('sky', '하늘냥', 'C', 1), cat('aurora', '극광냥', 'SS', 0)],
    }
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route(/\/api\/(company|sessions)(\/|$|\?)/, (route) => {
      if (route.request().url().endsWith('/cat/draw')) {
        const { count } = route.request().postDataJSON()
        const draw = (code) => {
          const target = company.idle.cats.find((c) => c.code === code)
          target.level++
          return { code, grade: target.grade, level: target.level, isNew: target.level === 1 }
        }
        company.idle.lastDraws =
          count === 1
            ? [draw('aurora')]
            : Array.from({ length: count }, (_, i) => draw(i === 3 || i === 6 ? 'aurora' : 'sky'))
      }
      return route.fulfill({ json: company })
    })
    await page.goto(process.env.APP_URL ?? 'http://127.0.0.1:5185/app/')
    await page.locator('[data-testid=idle-canvas] canvas').waitFor()
    await page.locator('.idle-nav button', { hasText: '상점' }).last().click()
    await page.getByTestId('draw-kind-cat').click()
    await page.getByTestId('cat-draw').click()
    const wow = page.getByTestId('cat-reveal-wow')
    await expect(wow).toContainText('SS 등급 새 고양이!')
    await expect(wow.locator('.aurora-cat-card')).toBeVisible()
    await expect(page.locator('.sovereign-arrival')).toHaveCount(0)
    const fx = page.getByTestId('aurora-reveal-fx')
    await expect(fx).toHaveCount(1)
    assert.equal(await fx.evaluate((el) => getComputedStyle(el).pointerEvents), 'none')
    if (reducedMotion === 'reduce') await expect(fx).toBeHidden()
    else {
      await expect(fx).toBeVisible()
      await page.waitForTimeout(750)
      if (process.env.SHOTS)
        await page.screenshot({ path: `${process.env.SHOTS}/aurora-single.png` })
    }
    await page.keyboard.press('Escape')
    await expect(wow).toBeVisible()
    await expect(page.getByTestId('cat-drawn')).toBeVisible()
    // 결과 전환 시 카드가 다시 뒤집히지 않는다.
    await expect(page.locator('.aurora-cat-card')).toHaveAttribute('data-settled', 'true')
    await page.getByTestId('cat-reveal-close').click()
    await expect(fx).toHaveCount(0)
    // 연속 뽑기의 첫 SS를 새 획득으로 만들어 잠금도 확인한다.
    company.idle.cats[1].level = 0
    await page.getByTestId('cat-draw-ten').click()
    if (reducedMotion !== 'reduce') await page.getByTestId('cat-ten-skip').click()
    await expect(page.getByTestId('cat-ten-count')).toContainText('1 /')
    await expect(fx).toHaveCount(0)
    await page.getByTestId('cat-ten-all').click()
    await expect(page.getByTestId('cat-ten-count')).toContainText('4 /')
    const card = page.getByTestId('cat-ten-single')
    await expect(card).toHaveAttribute('data-open', 'true')
    await expect(card).toHaveAttribute('data-aurora', 'true')
    await expect(fx).toHaveCount(1)
    await expect(page.getByTestId('cat-ten-all')).toBeDisabled()
    await card.click()
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('cat-ten-count')).toContainText('4 /')
    await page.setViewportSize({ width: 320, height: 568 })
    if (reducedMotion !== 'reduce') {
      await page.waitForTimeout(700)
      if (process.env.SHOTS)
        await page.screenshot({ path: `${process.env.SHOTS}/aurora-ten-small.png` })
    }
    const geometry = await page.getByTestId('cat-ten').evaluate((el) => {
      const fx = el.querySelector('.aurora-reveal-fx').getBoundingClientRect()
      const box = el.getBoundingClientRect()
      return {
        width: el.clientWidth,
        scroll: el.scrollWidth,
        covers: fx.width >= box.width - 2 && fx.height >= box.height - 2,
      }
    })
    assert.ok(geometry.scroll <= geometry.width + 1, JSON.stringify(geometry))
    if (reducedMotion !== 'reduce') assert.ok(geometry.covers, JSON.stringify(geometry))
    await expect(page.getByTestId('cat-ten-all')).toBeEnabled()
    await card.click()
    await expect(page.getByTestId('cat-ten-count')).toContainText('5 /')
    await expect(fx).toHaveCount(0)
    // 7번째의 중복 SS도 연출은 있지만 새 획득 잠금은 없다.
    await expect(card).toHaveAttribute('data-open', 'true')
    await card.click()
    await expect(card).toHaveAttribute('data-open', 'true')
    await card.click()
    await expect(page.getByTestId('cat-ten-count')).toContainText('7 /')
    await expect(card).toHaveAttribute('data-aurora', 'true')
    await expect(page.getByTestId('cat-ten-all')).toBeEnabled()
    await expect(fx).toHaveCount(1)
    await page.getByTestId('cat-ten-all').click()
    await expect(fx).toHaveCount(0)
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log('auroraRevealCheck 통과: SS 단일/연속/중복·잠금·작은 화면·동작 줄이기')
} finally {
  await browser.close()
}
