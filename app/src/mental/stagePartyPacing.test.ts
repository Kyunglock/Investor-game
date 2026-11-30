import { expect, it } from 'vitest'
import { DEFENSE_SKILL_CODES, type SkillCode } from './actives'
import { autoPickIndex } from './cardReveal'
import {
  applyCard,
  BASE_LOADOUT,
  isSkillCard,
  type Loadout,
  pickCards,
  type StageCat,
} from './cards'

const party: StageCat[] = (['night', 'sky', 'snow', 'mint'] as const).map((code) => ({
  code,
  grade: 'A',
  name: code,
  skills: [],
}))

// stageCheck.ts와 같은 mulberry32 난수로 카드 선택을 재현한다.
function randomFrom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

it('첫 여섯 번의 자동 카드 선택으로 대부분의 판에서 편성한 네 마리가 모인다', () => {
  const runs = 10_000
  let first = 0
  let full = 0
  for (let seed = 1; seed <= runs; seed++) {
    const random = randomFrom(seed)
    let state: Loadout = { ...BASE_LOADOUT, stageCats: party }
    // 첫 여섯 선택 동안 이미 켜진 1분 스킬은 계속 활성 상태로 가정한다.
    const active = new Set<SkillCode>()
    for (let hand = 1; hand <= 6; hand++) {
      const skills = DEFENSE_SKILL_CODES.filter((code) => !active.has(code))
      const cards = pickCards(state, random, true, skills, true, hand === 1)
      const card = cards[autoPickIndex(cards, true)]
      if (isSkillCard(card.code)) active.add(card.code)
      state = applyCard(state, card)
      if (hand === 1 && state.mates === 1) first++
    }
    if (state.mates === party.length) full++
  }
  expect(first).toBe(runs)
  expect(full / runs).toBeGreaterThan(0.75)
})
