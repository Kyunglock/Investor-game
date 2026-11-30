/** 극광의 밤이 앞 벽과 뒤 두 벽에 주는 피해 비율. */
export const IDLE_PIERCE: readonly number[] = [1, 0.5, 0.25]

/** 보스(대량 매도벽)가 서는 간격: 50번째 벽마다 (547·550번, 서버 IdleEngine.BOSS_EVERY). */
export const IDLE_BOSS_EVERY = 50

/** 보스 벽: 대량 매도벽(큰손 벽, 서버 IdleEngine.maxHp의 BOSS_HP). 열 번째 벽마다 서던 것은 없앴다 (550번). */
export function idleBossWall(wall: number): boolean {
  return Math.floor(wall) % IDLE_BOSS_EVERY === 0
}

/**
 * 극광의 밤이 맨 앞 벽(front) 뒤로 몇 벽까지 뚫고 가나: 대량 매도벽은 뚫리지 않는다. 맨 앞이 대량 매도벽이면 0이고, 뒤에 대량 매도벽이 있으면 그 앞까지다
 * (대량 매도벽 자신도 관통 피해를 받지 않는다). 서버 IdleEngine.pierceBlocked와 같은 규칙이다.
 */
export function idlePierceReach(front: number): number {
  if (idleBossWall(front)) return 0
  for (let behind = 1; behind < IDLE_PIERCE.length; behind++) {
    if (idleBossWall(front + behind)) return behind - 1
  }
  return IDLE_PIERCE.length - 1
}

/** 뒤 벽이 남기는 체력: 맨 앞 벽보다 먼저 깨지지 않게 서버가 여기까지만 깎는다. */
export const IDLE_PIERCE_FLOOR = 1
