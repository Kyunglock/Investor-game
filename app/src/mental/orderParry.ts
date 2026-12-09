import { quantityOrder, type UnitKind } from './enemies'

/** 체결선의 보이는 폭과 터치 판정은 같은 논리 화면 픽셀을 쓴다. */
export const PARRY_HALF_HEIGHT = 24
const TOUCH_RADIUS = 30
const CHAIN_GOAL = 3
export const PARRY_HEAL_RATIO = 0.1

interface SellTicket {
  x: number
  y: number
  kind: UnitKind
  active: boolean
  dying: boolean
  boss: boolean
  cell: unknown
}

export class OrderParry {
  chain = 0
  readyAt = 0

  /** 선 밖을 누르면 조준만 한다. 선 안에서 빗맞히면 연속 체결이 끊긴다. */
  tap<T extends SellTicket>(
    tickets: readonly T[],
    x: number,
    y: number,
    lineY: number,
    now: number,
  ) {
    if (Math.abs(y - lineY) > PARRY_HALF_HEIGHT || now < this.readyAt) return null
    this.readyAt = now + 0.35
    let ticket: T | null = null
    let nearest = TOUCH_RADIUS ** 2
    for (const t of tickets) {
      if (!t.active || t.dying || t.boss || t.cell || !quantityOrder(t.kind)) continue
      if (Math.abs(t.y - lineY) > PARRY_HALF_HEIGHT) continue
      const distance = (t.x - x) ** 2 + (t.y - y) ** 2
      if (distance <= nearest) {
        nearest = distance
        ticket = t
      }
    }
    this.chain = ticket ? this.chain + 1 : 0
    const heal = this.chain === CHAIN_GOAL
    if (heal) this.chain = 0
    return { ticket, heal }
  }
}
