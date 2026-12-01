import { describe, expect, it } from 'vitest'
import { IDLE_PIERCE, idleBossWall, idlePierceReach } from './idlePierce'

describe('극광의 밤의 매도벽 범위', () => {
  it('뒤 두 벽에 절반과 4분의 1 피해를 준다', () => {
    expect(IDLE_PIERCE).toEqual([1, 0.5, 0.25])
  })

  it('대량 매도벽(보스, 50번째 벽마다)은 뚫리지 않는다: 맨 앞이면 멈추고, 뒤에 있으면 그 앞까지만 간다', () => {
    expect(idleBossWall(50)).toBe(true)
    expect(idleBossWall(51)).toBe(false)
    // 열 번째 벽은 이제 보통 벽이다 (550번).
    expect(idleBossWall(10)).toBe(false)
    expect(idlePierceReach(8)).toBe(2)
    expect(idlePierceReach(47)).toBe(2)
    expect(idlePierceReach(48)).toBe(1)
    expect(idlePierceReach(49)).toBe(0)
    expect(idlePierceReach(50)).toBe(0)
  })
})
