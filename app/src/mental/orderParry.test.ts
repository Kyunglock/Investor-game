import { describe, expect, it } from 'vitest'
import { OrderParry } from './orderParry'

const ticket = {
  x: 100,
  y: 210,
  active: true,
  dying: false,
  boss: false,
  cell: null,
  kind: 'order' as const,
}

describe('직접 체결', () => {
  it('체결선 안에서 손끝과 가장 가까운 실제 매도표 한 장만 고른다', () => {
    const parry = new OrderParry()
    const near = { ...ticket, x: 101 }
    const excluded = [
      { ...near, kind: 'fake' as const },
      { ...near, boss: true },
      { ...near, dying: true },
      { ...near, active: false },
      { ...near, cell: {} },
    ]
    expect(parry.tap([ticket, near, ...excluded], 102, 210, 200, 0)?.ticket).toBe(near)
    expect(parry.tap([{ ...ticket, y: 225 }], 100, 224, 200, 1)?.ticket).toBeNull()
    expect(parry.tap([ticket], 131, 210, 200, 2)?.ticket).toBeNull()
  })

  it('선 밖 조준과 빠른 연타는 무시하고 빗나간 탭은 연속 체결을 끊는다', () => {
    const parry = new OrderParry()
    const tap = (x: number, y: number, t: number) => parry.tap([ticket], x, y, 200, t)
    expect(tap(100, 210, 0)?.heal).toBe(false)
    expect(tap(100, 210, 0.1)).toBeNull()
    expect(tap(100, 150, 1)).toBeNull()
    expect(parry.chain).toBe(1)
    expect(tap(200, 210, 2)?.ticket).toBeNull()
    expect(parry.chain).toBe(0)
    expect([3, 4, 5, 6].map((t) => tap(100, 210, t)?.heal)).toEqual([false, false, true, false])
  })
})
