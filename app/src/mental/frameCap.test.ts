import { describe, expect, it } from 'vitest'
import { cappedFps, FRAME_CAP, frameGap } from './frameCap'

describe('프레임 상한', () => {
  it('60Hz 화면은 그대로 매 프레임 그린다', () => {
    expect(cappedFps(60, FRAME_CAP)).toBe(60)
    expect(cappedFps(75, FRAME_CAP)).toBe(75)
  })

  it('고주사율 화면은 한 프레임 걸러 그린다', () => {
    expect(cappedFps(90, FRAME_CAP)).toBe(45)
    expect(cappedFps(120, FRAME_CAP)).toBe(60)
    expect(cappedFps(144, FRAME_CAP)).toBe(72)
  })

  it('틈은 화면 프레임의 배수에서 1ms 가까이 떨어져 있다: 떨림에 프레임을 건너뛰지 않는다', () => {
    for (const hz of [60, 75, 90, 120, 144]) {
      const frame = 1000 / hz
      const steps = frameGap(FRAME_CAP) / frame
      expect(Math.abs(steps - Math.round(steps)) * frame).toBeGreaterThan(0.8)
    }
  })

  it('절전 모드의 20번은 60·120Hz 화면에서 딱 20번이다', () => {
    expect(cappedFps(60, 20)).toBe(20)
    expect(cappedFps(120, 20)).toBe(20)
  })
})
