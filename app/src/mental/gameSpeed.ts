/**
 * 전투 배속: 예전 빠르기가 너무 빨라 그 절반을 1배로 삼는다. 2배가 예전 빠르기다. 플레이어가 고르는 단추는 없다 (755번): 전투는 1배로 돌고, 확인
 * 스크립트만 다른 빠르기를 쓴다.
 */
export const GAME_SPEEDS = [1, 1.5, 2] as const
export type GameSpeed = (typeof GAME_SPEEDS)[number]

/** 1배일 때 실제로 돌리는 빠르기(예전 빠르기 대비). */
export const BASE_SIM_SCALE = 0.5

/** 배속 → 전투에 넣는 실제 빠르기 배율. */
export function simScale(speed: GameSpeed): number {
  return speed * BASE_SIM_SCALE
}
