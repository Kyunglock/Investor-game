import type { StageRoster } from './arenaMaps'
import { ENEMIES } from './enemies'

/** 15초마다 패닉셀 → 투매 → 공매도. 투기 몹은 일반 생성으로 계속 등장한다. */
export const WAVE_ORDER = ['panic', 'dump', 'short'] as const
export function waveKind(index: number) {
  return WAVE_ORDER[Math.max(0, Math.floor(index)) % WAVE_ORDER.length]
}

/**
 * 웨이브 판 (decisions.md 690번): 메인 화면의 스테이지는 시간을 버티지 않고 몬스터 웨이브를 차례로 물리친다. 웨이브 하나는 떼(패닉셀 → 투매 →
 * 공매도 순)와 그 뒤를 잇는 몬스터 줄기다. 화면의 몬스터를 다 잡으면(또는 멘탈벽에 닿아 터지면) 잠깐 쉬고 다음 웨이브가 온다.
 */
export const STAGE_WAVE = {
  /** 판이 시작되고 첫 웨이브까지(초). */
  first: 1,
  /** 웨이브를 다 물리친 뒤 다음 웨이브까지 쉬는 시간(초). */
  rest: 1.5,
  /** 기본 줄기 시간(초). 첫 두 스테이지에서는 첫 클리어까지 더 빨리 닿게 줄인다. */
  pour: 10,
  /** 웨이브 하나를 다 물리치면 오르는 레벨 수 (694번): 한 번에서 한 번 반 사이. */
  levels: 1.25,
  /** 첫 세 웨이브에 나오는 몬스터 수의 배율 (695번): 카드가 쌓이기 전이라 덜 나온다. 넷째 웨이브부터는 그대로다. */
  early: [0.6, 0.7, 0.8],
} as const

/** at번째 웨이브에 나오는 몬스터 수의 배율: 첫 세 웨이브는 STAGE_WAVE.early, 그 뒤는 1. */
export function waveCrowd(at: number): number {
  return STAGE_WAVE.early[Math.floor(at) - 1] ?? 1
}

/** 줄기의 비율은 떼 60%, 줄 25%, 대열 15%. 같은 편성으로 실제 경험치도 계산한다. */
const STREAM_WEIGHTS = [0.6, 0.25, 0.15] as const

export function waveStreamKind(rand: number, roster: StageRoster) {
  if (rand < STREAM_WEIGHTS[0]) return roster[0]
  if (rand < STREAM_WEIGHTS[0] + STREAM_WEIGHTS[1]) return roster[1]
  return roster[2]
}

export function waveStreamReward(roster: StageRoster) {
  return roster.reduce((sum, kind, i) => sum + ENEMIES[kind].reward * STREAM_WEIGHTS[i], 0)
}

/**
 * 웨이브 판의 경험치 (694번): 몬스터의 값을 그대로 주지 않고, 그 웨이브의 몬스터를 다 잡으면 STAGE_WAVE.levels번 레벨이 오르게 나눠 준다.
 * reward는 잡은 몬스터의 값, waveReward는 그 웨이브에 나오는 몬스터의 값을 다 더한 것, xpNeeded는 지금 레벨에서 다음 레벨까지 드는 경험치다.
 * 전에는 값을 그대로 줘서 첫 웨이브에 세 번, 그 뒤로도 웨이브마다 두 번쯤 올랐다.
 */
export function waveXp(reward: number, waveReward: number, xpNeeded: number): number {
  return waveReward > 0 ? (reward / waveReward) * STAGE_WAVE.levels * xpNeeded : 0
}

/** 웨이브가 판의 어디쯤인가(0~1): 첫 웨이브가 0, 마지막이 1. */
export function waveProgress(at: number, total: number): number {
  return total <= 1 ? 1 : Math.min(1, Math.max(0, (at - 1) / (total - 1)))
}

/** 웨이브 판에서 난이도 곡선의 시각(초, 예전 4분 판 기준): 마지막 웨이브에 곡선의 끝(240초)에 닿는다. */
export function waveCurve(at: number, total: number): number {
  return waveProgress(at, total) * 240
}

/**
 * 첫 스테이지부터 줄기를 6초, 8초, 10초로 늘린다. 한꺼번에 몰리는 떼 뒤에 이어질 몬스터 수와
 * 생성 간격은 같은 시간으로 계산해, 짧은 줄기에 몬스터를 몰아넣지 않는다.
 */
export function waveStream(stage: number, at: number, total: number, countScale: number) {
  const seconds = stage === 1 ? 6 : stage === 2 ? 8 : STAGE_WAVE.pour
  const everyMs = Math.max(200, 700 - waveCurve(at, total) * 2.6) / Math.max(0.1, countScale)
  const count = Math.max(1, Math.round((seconds * 1000) / everyMs))
  return { count, interval: seconds / count }
}

/** 패닉셀 러시: 정해진 파도와 따로, 판 중간중간 갑자기 패닉셀이 몰려온다. 다음 러시까지 22~34초. */
export const PANIC_RUSH = {
  minGap: 22,
  maxGap: 34,
  /** 첫 러시는 판 시작 후 이 시각(초) 뒤에야 온다. */
  first: 20,
  /** 러시 한 번이 이어지는 시간(초)과 이 동안 쏟아지는 패닉셀 수(공격 판은 60%). */
  seconds: 2.4,
  count: 30,
  /** 정해진 파도와 이 초 안으로 겹치면 미룬다. */
  waveGuard: 3,
} as const

/** 다음 패닉셀 러시까지 기다릴 시간(초). rand는 0~1. */
export function panicRushGap(rand: number) {
  const r = Math.min(1, Math.max(0, rand))
  return PANIC_RUSH.minGap + r * (PANIC_RUSH.maxGap - PANIC_RUSH.minGap)
}

/**
 * 자동 전투의 몬스터 습격 (decisions.md 500번): 패닉셀·투매·공매도·투기 같은 몬스터는 평소 매도벽의 물량에 섞여 나오지 않고, 이따금 알림과 함께
 * 한 떼씩 몰려온다. 다음 습격까지 45~70초이고 종류는 차례대로 돈다.
 */
export const IDLE_RAID = { first: 30, minGap: 45, maxGap: 70 } as const
export const IDLE_RAID_ORDER = ['panic', 'dump', 'short', 'spec'] as const
export type IdleRaidKind = (typeof IDLE_RAID_ORDER)[number]
/** 습격 알림: 글과 띠 색. */
export const IDLE_RAID_BANNERS: Record<IdleRaidKind, [string, string]> = {
  panic: ['패닉셀이 몰려온다!!', '#e8434f'],
  dump: ['투매가 쏟아진다!!', '#8a6fd6'],
  short: ['공매도 세력이 밀려온다!!', '#44558c'],
  spec: ['투기 세력이 몰려온다!!', '#ea4d6a'],
}

export function idleRaidKind(index: number): IdleRaidKind {
  return IDLE_RAID_ORDER[Math.max(0, Math.floor(index)) % IDLE_RAID_ORDER.length]
}

/** 다음 습격까지 기다릴 시간(초). rand는 0~1. */
export function idleRaidGap(rand: number) {
  const r = Math.min(1, Math.max(0, rand))
  return IDLE_RAID.minGap + r * (IDLE_RAID.maxGap - IDLE_RAID.minGap)
}
