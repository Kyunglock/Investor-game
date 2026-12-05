// 연구소의 1회 발동 시연용 수치. 운영 전투·저장·재화와 연결하지 않는다.
export const TRIAL_POWER = 100
export const TRIAL_WALL_HP = 1000
export type TrialTarget = { hp: number; maxHp: number; boss: boolean }
export type TrialInput = {
  power: number
  targets: TrialTarget[]
  wallHp: number
  storedDamage: number
  allyHits: string[]
  cooldowns: { id: string; seconds: number; timeSkill: boolean }[]
}
export type TrialResult = {
  damage: number[]
  healing: number
  shield: number
  control: 'none' | 'slow' | 'sleep' | 'weaken'
  support: string
  cooldowns: TrialInput['cooldowns']
}
export const SKILL_RULES: Record<string, string> = {
  '01-eclipse': '6회 명중 충전 · 누적 타격 40% · 공격력 400% 상한 · 처치 시 남은 표식 이전',
  '02-solar': '12초마다 4초 강화 · 불씨 초당 20% × 3초 · 최대 3중첩',
  '03-nebula': '10초마다 집속 · 3초간 원본 탄환 30% 저장 · 총 360%를 최대 3명에게 분배',
  '04-comet': '8회 사격마다 · 첫 대상 300% · 뒤로 갈수록 70% · 최대 4명 관통',
  '05-chrono': '16초마다 · 가장 긴 아군 대기시간 3초 단축 · 시간 스킬 제외 · 0초 미만 불가',
  '06-thunder': '6회 명중마다 · 240%에서 75%씩 감소 · 최대 4명 · 대상 재방문 없음',
  '07-lotus': '14초마다 · 방어선 최대 체력 8% 회복 · 12% 보호막 4초 · 중첩 불가',
  '08-obsidian': '동일 대상 5회 명중 · 5초간 받는 피해 +20% · 중첩 없이 갱신',
  '09-crystal': '10초마다 · 원본 200% + 다른 적 최대 3명에게 70% · 파편 재분열 불가',
  '10-white-night': '14초마다 5초 · 치명타 확률 +20%p (최대 100%) · 넘친 만큼 치명타 피해 전환',
  '11-dragon': '12초마다 · 최대 3명 220% · 일반 적 2초간 30% 둔화 · 면역 보스 추가 100%',
  '12-phoenix': '방어선 30% 이하 · 재사용 30초 · 보호막 20% 3초 · 강화탄 150% × 3',
  '13-guardian': '15초마다 · 3회 또는 4초간 피해 30% 감소 · 막은 피해 50% 반격, 최대 300%',
  '14-deer': '처치 5회 또는 20초 충전 · 팀 공격속도 +20% 5초 · 중첩 불가',
  '15-mer-cat': '12초마다 · 3명 공격속도 -25% 3초 · 면역 보스는 다음 원본 명중 +150%',
  '16-gold': '14초마다 · 최강 동료 다음 원본 한 발 +200% · 5초 내 소모 · 추가탄 전파 불가',
  '17-count': '12초마다 · 잃은 체력 8% · 일반 적 최대 400%, 보스 최대 250% · 즉사 없음',
  '18-dream': '15초마다 · 최대 3명 2초 수면, 피격 시 해제 · 면역 보스 공격력 -20% 3초',
  '19-prism': '서로 다른 동료 3명 명중 · 300% 합주 · 발동 후 8초 대기 · 색 초기화',
  '20-star-warden': '14초마다 · 방어선 15% 보호막 4초 · 흡수량 50% + 잔량 25% 반격, 최대 300%',
}

/** 한 번의 발동을 보여 주는 결정적 계산. 대상별 피해는 남은 체력을 넘지 않는다. */
export function trialSkill(id: string, input: TrialInput): TrialResult {
  const { power: p, targets } = input
  const result: TrialResult = {
    damage: targets.map(() => 0),
    healing: 0,
    shield: 0,
    control: 'none',
    support: '',
    cooldowns: input.cooldowns.map((c) => ({ ...c })),
  }
  const hit = (i: number, amount: number) => {
    if (targets[i]) result.damage[i] = Math.min(targets[i].hp, Math.max(0, amount))
  }
  switch (id) {
    case '01-eclipse':
      hit(0, Math.min(input.storedDamage * 0.4, p * 4))
      break
    case '02-solar':
      hit(0, p * 0.2 * 3 * 3)
      result.support = '불씨 3중첩 · 3초'
      break
    case '03-nebula': {
      const count = Math.min(3, targets.length)
      for (let i = 0; i < count; i++) hit(i, Math.min(input.storedDamage * 0.3, p * 3.6) / count)
      break
    }
    case '04-comet':
      targets.slice(0, 4).forEach((_, i) => {
        hit(i, p * 3 * 0.7 ** i)
      })
      break
    case '05-chrono': {
      const ally = result.cooldowns
        .filter((c) => !c.timeSkill && c.seconds > 0)
        .sort((a, b) => b.seconds - a.seconds)[0]
      if (ally) {
        ally.seconds = Math.max(0, ally.seconds - 3)
        result.support = `${ally.id} 대기 ${ally.seconds}초`
      } else result.support = '단축할 스킬 없음'
      break
    }
    case '06-thunder':
      targets.slice(0, 4).forEach((_, i) => {
        hit(i, p * 2.4 * 0.75 ** i)
      })
      break
    case '07-lotus':
      result.healing = Math.min(TRIAL_WALL_HP - input.wallHp, TRIAL_WALL_HP * 0.08)
      result.shield = TRIAL_WALL_HP * 0.12
      break
    case '08-obsidian':
      result.support = '받는 피해 +20% · 5초'
      break
    case '09-crystal':
      hit(0, p * 2)
      targets.slice(1, 4).forEach((_, i) => {
        hit(i + 1, p * 0.7)
      })
      break
    case '10-white-night':
      result.support = '치명타 +20%p · 5초'
      break
    case '11-dragon':
      targets.slice(0, 3).forEach((target, i) => {
        hit(i, p * (target.boss ? 3.2 : 2.2))
      })
      result.control = targets[0]?.boss ? 'none' : 'slow'
      break
    case '12-phoenix':
      if (input.wallHp <= TRIAL_WALL_HP * 0.3) {
        result.shield = TRIAL_WALL_HP * 0.2
        hit(0, p * 1.5 * 3)
      } else result.support = '위기 조건 대기'
      break
    case '13-guardian':
      hit(0, Math.min(input.storedDamage * 0.3 * 0.5, p * 3))
      result.support = '3회 피해 30% 감소'
      break
    case '14-deer':
      result.support = '공격속도 +20% · 5초'
      break
    case '15-mer-cat':
      if (targets[0]?.boss) {
        hit(0, p * 1.5)
        result.support = '진주 표식 소모'
      } else {
        result.control = 'slow'
        result.support = '적 공격속도 -25% · 3초'
      }
      break
    case '16-gold':
      hit(0, p * 2)
      result.support = '강화 원본 1발 소모'
      break
    case '17-count':
      if (targets[0])
        hit(0, Math.min((targets[0].maxHp - targets[0].hp) * 0.08, p * (targets[0].boss ? 2.5 : 4)))
      break
    case '18-dream':
      result.control = targets[0]?.boss ? 'weaken' : 'sleep'
      result.support = targets[0]?.boss ? '보스 공격력 -20% · 3초' : '2초 수면 · 피격 시 해제'
      break
    case '19-prism':
      if (new Set(input.allyHits).size >= 3) hit(0, p * 3)
      else result.support = '서로 다른 동료의 색 대기'
      break
    case '20-star-warden': {
      result.shield = TRIAL_WALL_HP * 0.15
      const absorbed = Math.min(result.shield, input.storedDamage)
      hit(0, Math.min(absorbed * 0.5 + (result.shield - absorbed) * 0.25, p * 3))
      break
    }
  }
  return result
}

export function demoTrial(id: string, boss: boolean) {
  return trialSkill(id, {
    power: TRIAL_POWER,
    targets: Array.from({ length: boss ? 1 : 4 }, () => ({
      hp: boss ? 1800 : 600,
      maxHp: boss ? 6000 : 1000,
      boss,
    })),
    wallHp: 280,
    storedDamage: 1200,
    allyHits: ['동료 A', '동료 B', '동료 C'],
    cooldowns: [
      { id: '동료 A', seconds: 9, timeSkill: false },
      { id: '시간냥', seconds: 16, timeSkill: true },
    ],
  })
}
