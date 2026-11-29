/**
 * 고양이의 +n (decisions.md 725번): 같은 고양이를 또 뽑은 횟수다. 처음 얻으면 +0, 또 뽑을 때마다 하나씩 오른다.
 * 레벨과는 다른 숫자다: 서버가 주는 `level`은 아직 가진 장수(1부터)라 여기서 하나를 뺀다. 총의 화력과 고유 스킬 레벨은 +n으로 오른다.
 */
export function catPlus(level: number): number {
  return Math.max(0, level - 1)
}

/** 화면에 적는 꼴: "+3". */
export function plusLabel(level: number): string {
  return `+${catPlus(level)}`
}
