// 발열 점검: 매도벽 돌파 화면을 그냥 켜 둔 동안 기기가 하는 일을 잰다. 화면에 그린 프레임 수, 전장 캔버스의 픽셀 수,
// 메인 스레드가 쓴 시간(스크립트·스타일·배치), WebGL 그리기 호출 수, 늘 도는 CSS 애니메이션 수.
import { chromium } from '@playwright/test'
import { company as fixture } from './fixture.ts'

const SECONDS = Number(process.env.SECONDS ?? 15)
const DSF = Number(process.env.DSF ?? 3)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
try {
  const seats = { sky: 4, mint: 1, lilac: 3, sunset: 2 }
  const names = ['하늘냥', '민트냥', '라일락냥', '노을냥', '밤냥']
  const codes = ['sky', 'mint', 'lilac', 'sunset', 'night']
  const cats = codes.map((code, i) => ({
    code,
    name: names[i],
    level: 1,
    damagePercent: 50,
    firePercent: 100,
    criticalPercent: 100,
    fielded: code in seats,
    slot: seats[code] ?? null,
    skills:
      code === 'sky'
        ? [
            { code: 'ice', name: '얼음 스킬' },
            { code: 'water', name: '물 스킬' },
          ]
        : [],
    skillLevel: 1,
    skillNextLevel: 20,
    grade: ['S', 'A', 'B', 'C', 'C'][i],
    weapon: null,
  }))
  const company = {
    ...structuredClone(fixture),
    idle: {
      wall: 7,
      hp: 1000000,
      maxHp: 1000000,
      dps: 0,
      earned: 0,
      boss: false,
      circuitSeconds: 0,
      sequence: 0,
      upcoming: [],
      skills: [],
      cats,
      fieldSlots: 4,
      bossFielded: true,
      bossSlot: 0,
      wallDps: 0,
      power: 1,
      income: { perSecond: 0, staffPerSecond: 0, bonusPercent: 0 },
      offline: null,
    },
  }
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: DSF,
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  let requests = 0
  // 매도벽이 이 간격(ms)마다 뚫린다: 고양이가 달리고 다음 벽이 서는, 실제로 켜 둔 화면에 가깝게 잰다.
  const advance = Number(process.env.ADVANCE ?? 2500)
  let brokenAt = Date.now()
  await page.route(/\/api\/(company|sessions)(\/|$|\?)/, async (route) => {
    requests++
    if (new URL(route.request().url()).pathname.endsWith('/idle')) {
      company.idle.sequence = route.request().postDataJSON().sequence
      if (advance > 0 && Date.now() - brokenAt >= advance) {
        brokenAt = Date.now()
        company.idle.wall++
        company.idle.hp = company.idle.maxHp
      }
    }
    await route.fulfill({ json: company })
  })
  await page.addInitScript(() => {
    const count = { draws: 0, frames: 0, uploads: 0, uploadedPixels: 0 }
    window.__heat = count
    for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
      for (const name of ['drawArrays', 'drawElements']) {
        const original = proto[name]
        proto[name] = function (...args) {
          count.draws++
          return original.apply(this, args)
        }
      }
    }
    // 그림을 GPU로 다시 올린 횟수와 픽셀 수: 프레임마다 다시 칠하는 그림(달리기·글자)이 여기에 잡힌다.
    for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
      for (const name of ['texImage2D', 'texSubImage2D']) {
        const original = proto[name]
        proto[name] = function (...args) {
          const source = args[args.length - 1]
          count.uploads++
          count.uploadedPixels += (source?.width ?? 0) * (source?.height ?? 0)
          return original.apply(this, args)
        }
      }
    }
    const tick = () => {
      count.frames++
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  const cdp = await page.context().newCDPSession(page)
  if (process.env.THROTTLE) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.THROTTLE) })
  }
  await cdp.send('Performance.enable')
  await page.goto(process.env.APP_URL ?? 'http://localhost:5182/app/')
  await page.waitForFunction(() => window.__mentalWalls?.().length > 0)
  if (process.env.SETUP) await page.evaluate(process.env.SETUP)
  await page.waitForTimeout(4000)
  const metrics = async () =>
    Object.fromEntries(
      (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
    )
  const read = () => page.evaluate(() => ({ ...window.__heat }))
  const [m0, c0, r0] = [await metrics(), await read(), requests]
  if (process.env.CPUPROFILE) {
    await cdp.send('Profiler.enable')
    await cdp.send('Profiler.setSamplingInterval', { interval: 200 })
    await cdp.send('Profiler.start')
  }
  await page.waitForTimeout(SECONDS * 1000)
  if (process.env.CPUPROFILE) {
    const { profile } = await cdp.send('Profiler.stop')
    const { writeFileSync } = await import('node:fs')
    writeFileSync(process.env.CPUPROFILE, JSON.stringify(profile))
  }
  const [m1, c1, r1] = [await metrics(), await read(), requests]
  const info = await page.evaluate(() => {
    const canvas = document.querySelector('.idle-canvas canvas')
    return {
      canvas: canvas ? `${canvas.width}x${canvas.height}` : null,
      megapixels: canvas ? (canvas.width * canvas.height) / 1e6 : 0,
      webgl: Boolean(canvas?.getContext('webgl2') || canvas?.getContext('webgl')),
      animations: document.getAnimations().filter((a) => a.playState === 'running').length,
      animated: [
        ...new Set(
          document
            .getAnimations()
            .filter((a) => a.playState === 'running')
            .map(
              (a) => `${a.animationName ?? a.transitionProperty}@${a.effect?.target?.className}`,
            ),
        ),
      ],
      dom: document.querySelectorAll('*').length,
    }
  })
  const per = (key) => (((m1[key] - m0[key]) / SECONDS) * 1000).toFixed(1)
  const frames = c1.frames - c0.frames
  console.log(
    JSON.stringify(
      {
        fps: +(frames / SECONDS).toFixed(1),
        drawsPerFrame: +((c1.draws - c0.draws) / frames).toFixed(1),
        drawsPerSecond: +((c1.draws - c0.draws) / SECONDS).toFixed(0),
        megapixelsPerSecond: +((info.megapixels * frames) / SECONDS).toFixed(0),
        scriptMsPerFrame: +(((m1.ScriptDuration - m0.ScriptDuration) * 1000) / frames).toFixed(2),
        uploadsPerSecond: +((c1.uploads - c0.uploads) / SECONDS).toFixed(1),
        uploadedMegapixelsPerSecond: +(
          (c1.uploadedPixels - c0.uploadedPixels) /
          1e6 /
          SECONDS
        ).toFixed(2),
        fpsLimit: await page.evaluate(() => window.__mentalMarket?.().fpsLimit),
        scriptMsPerSecond: per('ScriptDuration'),
        styleMsPerSecond: per('RecalcStyleDuration'),
        layoutMsPerSecond: per('LayoutDuration'),
        taskMsPerSecond: per('TaskDuration'),
        requestsPerSecond: +((r1 - r0) / SECONDS).toFixed(2),
        ...info,
        errors,
      },
      null,
      1,
    ),
  )
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT })
} finally {
  await browser.close()
}
