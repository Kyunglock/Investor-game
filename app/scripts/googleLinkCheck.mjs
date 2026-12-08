// 설정의 "구글 계정" 단추 (decisions.md 751번): 앱에서만 보이고, 연결·불러오기·취소·실패를 가른다.
// 안드로이드 다리(androidBridge)와 플러그인을 흉내 낸다: 진짜 계정 선택 창은 기기에서만 뜬다.
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { company } from './fixture.ts'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  for (const width of [390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 568 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    let account = { googleClientId: 'client-1', linked: false }
    let answer = { status: 200, json: { linked: true, switched: false } }
    const tokens = []
    await page.route(/\/api\/(company|sessions)(\/|$|\?)/, (route) =>
      route.fulfill({ json: company }),
    )
    await page.route(/\/api\/account$/, (route) => route.fulfill({ json: account }))
    await page.route(/\/api\/account\/google$/, (route) => {
      tokens.push(route.request().postDataJSON().idToken)
      return route.fulfill(answer)
    })
    await page.addInitScript(() => {
      localStorage.setItem('investor-game.tutorial', 'done')
      window.googleSignIn = { mode: 'ok', calls: [] }
      window.androidBridge = { postMessage() {} }
      window.Capacitor = {
        PluginHeaders: [
          {
            name: 'GoogleAccount',
            methods: [
              { name: 'signIn', rtype: 'promise' },
              { name: 'appSignature', rtype: 'promise' },
            ],
          },
          // 앱이 켤 때 부르는 것들: 아무 일도 하지 않는 자리만 둔다.
          { name: 'App', methods: [{ name: 'addListener', rtype: 'callback' }] },
        ],
        nativePromise: async (plugin, method, options) => {
          if (plugin !== 'GoogleAccount') return {}
          if (method === 'appSignature')
            return {
              packageName: 'com.kwaklabs.maedobyeok',
              sha1: 'AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01',
            }
          window.googleSignIn.calls.push(options.clientId)
          if (window.googleSignIn.mode === 'cancel')
            throw Object.assign(new Error('closed'), { code: 'CANCELED' })
          if (window.googleSignIn.mode === 'fail')
            throw Object.assign(
              // 플러그인이 구글의 두 길에서 받은 말을 이어 보낸다 (762번).
              new Error(
                'GetCredentialCancellationException: [16] Account reauth failed. / GetCredentialCustomException: [28444] Developer console is not set up correctly.',
              ),
              { code: 'FAILED' },
            )
          return { idToken: 'token-1' }
        },
        nativeCallback() {},
      }
    })
    const open = async () => {
      await page.goto(process.env.APP_URL ?? 'http://localhost:5182/app/')
      await page.getByTestId('idle-options').click()
    }
    const button = page.getByTestId('google-link')

    // 창을 닫으면 아무 일도 없다.
    await open()
    await expect(button).toContainText('연결')
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-off-${width}.png` })
    await page.evaluate(() => (window.googleSignIn.mode = 'cancel'))
    await button.click()
    await expect(button).toBeEnabled()
    await expect(page.locator('.idle-options-note')).toContainText('기기를 바꿔도')
    assert.equal(tokens.length, 0)
    // 실패하면 알린다.
    await page.evaluate(() => (window.googleSignIn.mode = 'fail'))
    await button.click()
    const note = page.locator('.idle-options-note')
    await expect(note).toContainText('연결하지 못했어요')
    // 두 번째 길이 낸 말도 잘리지 않고 보인다 (762번).
    await expect(note).toContainText('[28444] Developer console is not set up correctly.')
    // 까닭 끝에 이 앱의 패키지와 서명 지문을 적는다 (761번): 구글 Cloud에 등록할 값이다. 긴 글도 창 안에서 꺾인다.
    await expect(note).toContainText('이 앱: com.kwaklabs.maedobyeok · SHA-1 AB:CD:EF:01')
    assert.ok(
      await note.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      '실패한 까닭이 설정 창 밖으로 넘치지 않는다',
    )
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-fail-${width}.png` })
    // 서버가 토큰을 받지 않아도 실패다.
    answer = { status: 400, json: { code: 'INVALID_REQUEST', message: 'x' } }
    await page.evaluate(() => (window.googleSignIn.mode = 'ok'))
    await button.click()
    await expect(page.locator('.idle-options-note')).toContainText('연결하지 못했어요')
    assert.deepEqual(tokens, ['token-1'])
    // 처음 연결: 지금 회사가 묶이고 단추가 잠긴다.
    answer = { status: 200, json: { linked: true, switched: false } }
    await button.click()
    await expect(button).toContainText('연결됨')
    await expect(button).toBeDisabled()
    await expect(page.locator('.idle-options-note')).toHaveCount(0)
    assert.deepEqual(await page.evaluate(() => window.googleSignIn.calls), [
      'client-1',
      'client-1',
      'client-1',
      'client-1',
    ])
    const fits = await page
      .locator('.idle-options-panel')
      .evaluate(
        (el) =>
          el.getBoundingClientRect().right <= innerWidth && el.getBoundingClientRect().left >= 0,
      )
    assert.ok(fits, '설정 창이 화면 안에 있다')
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${width}.png` })

    // 이미 회사가 묶인 계정: 계정의 회사를 불러오려고 화면을 처음부터 다시 연다.
    answer = { status: 200, json: { linked: true, switched: true } }
    await open()
    const reloaded = page.waitForEvent('load')
    await button.click()
    await reloaded
    // 서버에 연결이 꺼져 있으면 단추가 없다.
    account = { googleClientId: null, linked: false }
    await open()
    await expect(page.getByTestId('sound-toggle')).toBeVisible()
    await expect(button).toHaveCount(0)
    assert.deepEqual(errors, [])
    await page.close()
  }
  // 브라우저(앱이 아님)에서는 단추가 없다.
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.route(/\/api\/(company|sessions)(\/|$|\?)/, (route) =>
    route.fulfill({ json: company }),
  )
  await page.route(/\/api\/account$/, (route) =>
    route.fulfill({ json: { googleClientId: 'client-1', linked: false } }),
  )
  await page.addInitScript(() => localStorage.setItem('investor-game.tutorial', 'done'))
  await page.goto(process.env.APP_URL ?? 'http://localhost:5182/app/')
  await page.getByTestId('idle-options').click()
  await expect(page.getByTestId('sound-toggle')).toBeVisible()
  await expect(page.getByTestId('google-link')).toHaveCount(0)
  console.log('google link ok: cancel, fail, link, switch(reload), off, browser')
} finally {
  await browser.close()
}
