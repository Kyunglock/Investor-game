/**
 * 프레임 상한 (decisions.md 753번): 전장은 초당 60번까지만 그린다. 요즘 폰의 화면은 90·120Hz라, 두지 않으면 화면이 도는 만큼
 * (초당 120번) 계산하고 그려 기기가 뜨거워진다. 절전 모드(607번)는 같은 장치로 20번까지 낮춘다.
 */
export const FRAME_CAP = 60

/**
 * 상한이 fps일 때, 지난 그리기에서 이만큼(ms) 지나야 다시 그린다. 주기(1000/fps)를 그대로 쓰면 60Hz 화면의 16.6ms와 16.7ms
 * 사이에서 한 프레임씩 건너뛰어 끊긴다. 그래서 화면 주사율의 배수와 겹치지 않게 조금 짧게 잡는다.
 * 60이면 12ms: 60·75Hz 화면은 매 프레임(60·75), 90·120·144Hz는 한 프레임 걸러(45·60·72) 그린다.
 * 그보다 낮으면 주기의 0.9배: 20이면 45ms라 60·120Hz 화면에서 딱 20번이다.
 */
export function frameGap(fps: number): number {
  return fps >= FRAME_CAP ? 12 : (1000 / fps) * 0.9
}

/** 주사율이 hz인 화면에서 상한 fps로 실제 그리는 횟수(초당). Phaser의 제한과 같은 셈이다: 틈이 찰 때까지 화면 프레임을 건너뛴다. */
export function cappedFps(hz: number, fps: number): number {
  const frame = 1000 / hz
  return hz / Math.ceil(frameGap(fps) / frame - 1e-9)
}
