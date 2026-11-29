import { buyOrderX } from './buyWall'

/**
 * 매수 주문(매수 티켓)이 날아가는 패턴 (decisions.md 712번): 어디에서 떠서 어떻게 날아가는지만 다르고 수량·장수는 같다.
 * 출전 탭에서 고르던 것은 없앴다 (723번): 전투는 양옆(BUY_PATTERN)만 쓴다.
 */
export const BUY_PATTERNS = [
  { code: 'sides', name: '양옆', note: '양쪽 끝에서 많이, 가운데는 조금' },
  { code: 'line', name: '일자', note: '다섯 장이 가로 한 줄로' },
  { code: 'stairs', name: '계단', note: '왼쪽부터 한 칸씩 올라가는 계단' },
  { code: 'pillars', name: '양쪽 기둥', note: '양쪽 두 줄로 곧게' },
  { code: 'wedge', name: '쐐기', note: '가운데가 앞서는 V자' },
  { code: 'center', name: '가운데', note: '가운데로 모아서' },
  { code: 'even', name: '고르게', note: '벽 전체에서 고르게' },
  { code: 'sweep', name: '훑기', note: '왼쪽에서 오른쪽으로 차례로' },
  { code: 'wave', name: '물결', note: '좌우로 흔들리며' },
] as const
export type BuyPattern = (typeof BUY_PATTERNS)[number]['code']

/** 전투가 쓰는 패턴 (723번): 고르는 탭을 없애 전부터 쓰던 양옆으로 고정한다. */
export const BUY_PATTERN: BuyPattern = 'sides'

/** 훑기 한 번(왼쪽 끝 → 오른쪽 끝 → 왼쪽 끝)에 드는 장수. */
const SWEEP_SHOTS = 16
/** 물결의 좌우 폭(레인 폭에 대한 비율)과 빠르기(전투 초당 라디안). */
export const WAVE_SWAY = 0.09
export const WAVE_SPEED = 7

/** 계단·쐐기에서 한 칸 뒤의 주문이 처지는 거리(px): 그 거리를 날아갈 시간만큼 늦게 출발한다 (713번). */
export const STEP_BEHIND = 14

/** 계단의 칸 수, 일자의 칸 수와 채우는 차례(한 번에 뜨는 다섯 장이 가로 한 줄을 꽉 채운다, 714번), 쐐기의 자리. */
const COLUMNS = 6
const LINE_ORDER = [0, 2, 4, 1, 3]
const WEDGE = [
  { at: 0.5, rank: 2 },
  { at: 0.3, rank: 1 },
  { at: 0.7, rank: 1 },
  { at: 0.1, rank: 0 },
  { at: 0.9, rank: 0 },
]

export interface BuyLaunch {
  x: number
  /** 물결: 날아가는 동안 이 폭(px)으로 좌우로 흔들린다. 0이면 곧게 간다. */
  sway: number
  phase: number
  /** 계단·쐐기: 맨 앞 주문보다 이만큼(px) 처진다. 앞에서 출발하지 않고 그 거리만큼 늦게 뜬다 (713번). */
  behind: number
}

/**
 * index번째 매수 주문이 뜨는 자리와 모양. 레인의 양 끝 8%는 비워 둔다: 주문서가 벽 밖으로 나가지 않는다.
 */
export function buyLaunch(
  pattern: BuyPattern,
  left: number,
  width: number,
  index: number,
  random: () => number = Math.random,
): BuyLaunch {
  const at = (ratio: number) => left + width * (0.08 + 0.84 * Math.min(1, Math.max(0, ratio)))
  const straight = (x: number, behind = 0): BuyLaunch => ({ x, sway: 0, phase: 0, behind })
  const turn = (n: number) => ((index % n) + n) % n
  switch (pattern) {
    case 'line':
      return straight(at((LINE_ORDER[turn(LINE_ORDER.length)] + 0.5) / LINE_ORDER.length))
    case 'stairs': {
      const col = turn(COLUMNS)
      // 오른쪽 끝이 맨 앞이다: 왼쪽으로 갈수록 한 칸씩 늦게 뜬다.
      return straight(at((col + 0.5) / COLUMNS), (COLUMNS - 1 - col) * STEP_BEHIND)
    }
    case 'pillars':
      return straight(at(turn(2) === 0 ? 0.12 : 0.88))
    case 'wedge': {
      const spot = WEDGE[turn(WEDGE.length)]
      // 가운데(rank 2)가 맨 앞이고 바깥으로 갈수록 늦게 뜬다.
      return straight(at(spot.at), (2 - spot.rank) * STEP_BEHIND * 1.5)
    }
    case 'even':
      return straight(at(random()))
    case 'center':
      // 두 난수의 평균이라 가운데에 몰린다. 폭은 레인의 가운데 40%.
      return straight(at(0.3 + 0.4 * ((random() + random()) / 2)))
    case 'sweep': {
      const step = turn(SWEEP_SHOTS)
      const half = SWEEP_SHOTS / 2
      return straight(at(step <= half ? step / half : (SWEEP_SHOTS - step) / half))
    }
    case 'wave':
      // 흔들려도 레인 안에 머물도록 가운데 쪽에서 띄운다. 번갈아 반대쪽으로 흔들린다.
      return {
        x: at(0.14 + 0.72 * random()),
        sway: width * WAVE_SWAY,
        phase: turn(2) === 0 ? 0 : Math.PI,
        behind: 0,
      }
    default:
      return straight(buyOrderX(left, width, random))
  }
}

/** 손을 댄 자리로 쏘는 주문이 날아가는 빠르기의 배율 (719번). */
export const AIM_SPEED = 1.6

/**
 * 손을 댄 자리로 쏘기 (718~720번): 화면을 누르고 있는 동안에는 양옆 패턴 대신 누른 자리(touchX)에서 주문이 한 장씩 이어서 나간다.
 * 레인(양 끝 8% 안쪽) 밖으로는 나가지 않는다.
 */
export function buyAim(touchX: number, left: number, width: number): BuyLaunch {
  const x = Math.min(left + width * 0.92, Math.max(left + width * 0.08, touchX))
  return { x, sway: 0, phase: 0, behind: 0 }
}

/**
 * 손을 댄 자리로 쏠 때 주문 한 장 사이의 간격(전투 초, 720번): 다섯 장을 한꺼번에 쏘고 쉬는 대신, 한 번 쏠 몫(volley장)을 다음 발사까지의
 * 시간(period)에 고르게 펴서 끊기지 않게 내보낸다. 밀린 주문(queued)이 많으면 그만큼 촘촘해져 쌓이지 않는다.
 */
export function aimEvery(period: number, queued: number, volley: number): number {
  return Math.min(1, Math.max(0.04, period / Math.max(1, volley, queued)))
}
