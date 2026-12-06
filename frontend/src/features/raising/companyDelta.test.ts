import { describe, expect, it } from 'vitest'
import type { components } from '../../api/schema'
import { applyDelta, type IdleAnswer, nextKnown } from './companyDelta'

type Company = components['schemas']['Company']

const answer = (fields: Record<string, unknown>) => fields as unknown as IdleAnswer
type Shown = { capital: number; pass: unknown; idle: { sequence: number; cats: unknown } | null }
const read = (c: Company) => c as unknown as Shown

describe('applyDelta (741번)', () => {
  it('지문을 비워 보낸 답은 그것만으로 회사를 짓고 지문 칸은 버린다', () => {
    const company = applyDelta(
      null,
      answer({
        capital: 100,
        idle: { cats: [{ code: 'sky' }], sequence: 1 },
        hashes: { capital: 'a', 'idle.cats': 'b', 'idle.sequence': 'c' },
        gone: [],
      }),
    )
    expect(company).toEqual({ capital: 100, idle: { cats: [{ code: 'sky' }], sequence: 1 } })
  })

  it('달라진 칸만 덮고 idle은 가진 것에 덧입히며 나머지는 같은 객체를 둔다', () => {
    const cats = [{ code: 'sky' }]
    const pass = { points: 3 }
    const base = { capital: 100, pass, idle: { cats, sequence: 1 } } as unknown as Company
    const next = read(
      applyDelta(
        base,
        answer({ capital: 156, idle: { sequence: 2 }, hashes: { capital: 'x' }, gone: [] }),
      ),
    )
    expect(next.capital).toBe(156)
    expect(next.idle?.sequence).toBe(2)
    expect(next.idle?.cats).toBe(cats)
    expect(next.pass).toBe(pass)
    // 가진 회사는 건드리지 않는다.
    expect(read(base).idle?.sequence).toBe(1)
  })

  it('없어진 조각을 지우고 idle이 null이 되면 null로 둔다', () => {
    const base = { idle: { cats: [], sequence: 1 } } as unknown as Company
    const next = applyDelta(
      base,
      answer({ idle: null, hashes: { idle: 'n' }, gone: ['idle.cats', 'idle.sequence'] }),
    )
    expect(read(next).idle).toBeNull()
  })

  it('회사 전체(옛 서버·가짜 서버)도 그대로 덮어 읽는다', () => {
    const base = { capital: 1, idle: { sequence: 1, cats: [] } } as unknown as Company
    const full = { capital: 2, idle: { sequence: 2, cats: [{ code: 'sky' }] } }
    expect(applyDelta(base, answer(full))).toEqual(full)
  })
})

describe('nextKnown', () => {
  it('지문은 덮고 없어진 조각은 뺀다', () => {
    expect(
      nextKnown({ a: '1', b: '2', c: '3' }, answer({ hashes: { b: '9' }, gone: ['c'] })),
    ).toEqual({ a: '1', b: '9' })
  })

  it('지문이 없는 답(회사 전체)이면 비운다', () => {
    expect(nextKnown({ a: '1' }, answer({ capital: 1 }))).toEqual({})
  })
})
