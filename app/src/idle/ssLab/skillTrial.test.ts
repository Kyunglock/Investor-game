import { describe, expect, it } from 'vitest'
import { canUseSSLab, drawSS, SS_CATS } from './catalog'
import { demoTrial, SKILL_RULES, type TrialInput, trialSkill } from './skillTrial'

const input = (): TrialInput => ({
  power: 100,
  targets: [{ hp: 1800, maxHp: 6000, boss: true }],
  wallHp: 950,
  storedDamage: 100000,
  allyHits: ['A', 'A', 'A'],
  cooldowns: [
    { id: '시간냥', seconds: 99, timeSkill: true },
    { id: 'A', seconds: 2, timeSkill: false },
  ],
})

describe('테스트 SS 연구소', () => {
  it('서버가 명시한 테스트 회사만 허용한다', () => {
    expect(canUseSSLab({ sandbox: true })).toBe(true)
    for (const company of [null, undefined, {}, { sandbox: false }])
      expect(canUseSSLab(company)).toBe(false)
  })
  it('균등 뽑기는 양끝과 모든 20종을 포함하고 중복을 허용한다', () => {
    expect(drawSS(1, () => 0)[0]).toBe(SS_CATS[0])
    expect(drawSS(1, () => 0.999999)[0]).toBe(SS_CATS[19])
    const selected = Array.from({ length: 20 }, (_, i) => drawSS(1, () => (i + 0.5) / 20)[0].id)
    expect(new Set(selected).size).toBe(20)
    expect(drawSS(10, () => 0)).toEqual(Array(10).fill(SS_CATS[0]))
  })
  it('20종 시연은 양쪽 전투에서 유한한 피해를 내고 공격/지원 효과가 있다', () => {
    expect(new Set(SS_CATS.map((c) => c.id)).size).toBe(20)
    for (const cat of SS_CATS)
      for (const boss of [true, false]) {
        expect(SKILL_RULES[cat.id]).toBeTruthy()
        const result = demoTrial(cat.id, boss)
        for (const damage of result.damage) {
          expect(Number.isFinite(damage)).toBe(true)
          expect(damage).toBeGreaterThanOrEqual(0)
          expect(damage).toBeLessThanOrEqual(boss ? 1800 : 600)
        }
        expect(
          result.damage.some((n) => n > 0) ||
            result.healing > 0 ||
            result.shield > 0 ||
            result.support !== '',
        ).toBe(true)
      }
  })
  it('월식과 백작의 큰 누적 피해는 상한에 묶인다', () => {
    expect(trialSkill('01-eclipse', input()).damage).toEqual([400])
    const sample = input()
    sample.targets[0].maxHp = 1e10
    expect(trialSkill('17-count', sample).damage).toEqual([250])
    sample.targets[0].boss = false
    expect(trialSkill('17-count', sample).damage).toEqual([400])
    sample.targets[0].hp = 10
    expect(trialSkill('17-count', sample).damage).toEqual([10])
  })
  it('시간 단축은 시간 스킬을 제외하고 0초에서 멈추며 입력을 바꾸지 않는다', () => {
    const sample = input(),
      before = structuredClone(sample)
    expect(trialSkill('05-chrono', sample).cooldowns).toEqual([
      { id: '시간냥', seconds: 99, timeSkill: true },
      { id: 'A', seconds: 0, timeSkill: false },
    ])
    expect(sample).toEqual(before)
  })
  it('단일 보스는 연쇄/분열로 반복 타격하지 않고 제어 면역을 지킨다', () => {
    expect(trialSkill('06-thunder', input()).damage).toEqual([240])
    expect(trialSkill('09-crystal', input()).damage).toEqual([200])
    expect(trialSkill('11-dragon', input()).control).toBe('none')
    expect(trialSkill('15-mer-cat', input()).control).toBe('none')
    expect(trialSkill('18-dream', input()).control).toBe('weaken')
    const sample = input()
    sample.targets[0].boss = false
    expect(trialSkill('18-dream', sample).control).toBe('sleep')
  })
  it('여럿에게 퍼지는 피해는 대상 수/총량에 제한이 있다', () => {
    const sample = input()
    sample.targets = Array.from({ length: 6 }, () => ({ hp: 1000, maxHp: 1000, boss: false }))
    expect(trialSkill('03-nebula', sample).damage.reduce((a, b) => a + b, 0)).toBe(360)
    for (const id of ['04-comet', '06-thunder', '09-crystal'])
      expect(trialSkill(id, sample).damage.filter((n) => n > 0)).toHaveLength(4)
  })
  it('방어 회복/위기 발동/동료 다양성 조건을 지킨다', () => {
    expect(trialSkill('07-lotus', input()).healing).toBe(50)
    expect(trialSkill('12-phoenix', input()).shield).toBe(0)
    const sample = input()
    sample.wallHp = 300
    expect(trialSkill('12-phoenix', sample).shield).toBe(200)
    expect(trialSkill('19-prism', sample).damage).toEqual([0])
    sample.allyHits = ['A', 'B', 'C']
    expect(trialSkill('19-prism', sample).damage).toEqual([300])
    expect(trialSkill('20-star-warden', sample).damage[0]).toBeLessThanOrEqual(300)
  })
})
