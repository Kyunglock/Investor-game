import type Phaser from 'phaser'
import { bake } from './art'
import type { wallBoss } from './wallBoss'

type BossName = NonNullable<ReturnType<typeof wallBoss>>['name']

// 각 문양은 기존 투사체와 같은 64px 좌표계에서 가운데에 그린다.
const attacks = {
  매도고래: {
    name: '꼬리 해일',
    color: '#63ceff',
    shape: 'M6 40 Q14 17 32 15 Q49 13 52 28 Q42 21 37 28 Q32 40 58 41 Q35 55 6 40Z',
    detail: 'M14 40 Q23 24 32 23 M37 43 Q45 46 51 42',
  },
  호가집게: {
    name: '양날 집게',
    color: '#ff875d',
    shape: 'M19 51 Q5 32 18 10 L25 29 L34 8 Q48 26 34 41 L29 54Z',
    detail: 'M18 39 Q22 44 29 40',
  },
  허매수여우: {
    name: '도깨비불',
    color: '#bc93ff',
    shape: 'M32 55 Q5 44 19 24 Q22 35 26 30 Q24 19 38 6 Q36 22 46 27 Q57 45 32 55Z',
    detail: 'M31 46 Q23 40 32 31 Q32 38 37 37',
  },
  금고거북: {
    name: '황금 등딱지',
    color: '#eac568',
    shape: 'M8 29 L18 13 L42 10 L56 28 L49 48 L25 54 L10 44Z',
    detail: 'M20 30 L30 20 L43 26 L42 39 L29 44Z M20 30 L10 30 M42 39 L49 47 M30 20 L28 12',
  },
  투매복어: {
    name: '가시 부채',
    color: '#f1ad62',
    shape: 'M27 53 L17 23 L25 27 L24 9 L43 25 L41 34 L48 30Z',
    detail: 'M29 42 L33 26',
  },
  속보까마귀: {
    name: '깃털 급강하',
    color: '#a8b7f3',
    shape: 'M19 54 Q17 43 21 33 L14 36 Q13 14 48 7 L45 23 L37 26 L42 27 Q35 42 23 46Z',
    detail: 'M20 51 Q27 32 40 18',
  },
  체결문어: {
    name: '휘감는 촉수',
    color: '#df9dda',
    shape:
      'M8 15 Q24 10 32 36 Q41 53 48 34 Q51 26 44 26 Q50 18 56 29 Q61 49 44 54 Q26 60 19 35 Q16 23 8 24Z',
    detail: 'M25 32 L27 35 M31 43 L34 45 M41 48 L44 47',
  },
  반대매매천산갑: {
    name: '구르는 비늘',
    color: '#d69f76',
    shape: 'M8 29 L17 13 L31 15 L40 8 L52 20 L51 28 L58 35 L46 51 L27 55 L13 45Z',
    detail: 'M16 34 L26 21 L41 21 L48 33 L37 45 L24 42 L22 33 L33 26 L39 34 L33 38',
  },
  동시호가코브라: {
    name: '쌍독니',
    color: '#88df83',
    shape: 'M12 14 Q20 8 33 14 Q39 10 50 13 Q51 37 39 51 Q42 30 33 25 Q29 41 19 54 Q23 32 12 14Z',
    detail: 'M18 18 L25 18 M38 17 L45 17',
  },
  하한가불곰: {
    name: '세 갈래 발톱',
    color: '#ff977a',
    shape: 'M9 50 Q13 29 24 15 L19 38Z M23 54 Q28 26 39 11 L34 38Z M39 50 Q45 26 56 18 L49 39Z',
    detail: 'M29 39 L33 27',
  },
  마감종코뿔소: {
    name: '마감종 돌진',
    color: '#ffdc78',
    shape: 'M14 20 Q31 16 50 8 Q49 34 29 54 Q29 36 14 29Z',
    detail: 'M25 23 L44 16 M30 30 L40 26',
  },
} satisfies Record<BossName, { name: string; color: string; shape: string; detail: string }>

export function bossAttackArt(scene: Phaser.Scene, boss: BossName) {
  const key = `wall-boss-attack-${boss}`
  const attack = attacks[boss]
  bake(scene, key, 64, 64, (ctx) => {
    ctx.lineJoin = ctx.lineCap = 'round'
    const shape = new Path2D(attack.shape)
    ctx.strokeStyle = '#302236'
    ctx.lineWidth = 5
    ctx.stroke(shape)
    ctx.fillStyle = attack.color
    ctx.fill(shape)
    ctx.strokeStyle = '#fff3cf'
    ctx.lineWidth = 2.5
    ctx.stroke(new Path2D(attack.detail))
  })
  return { key, name: attack.name, color: attack.color }
}

export interface BossShot {
  boss: BossName
  spread: number
  originX: number
  originY: number
  distance: number
}

/** 궤적은 이동한 거리를 기준으로 한다. 감속·기절 중에도 앞서 진행되지 않는다. */
export function bossShotMotion(boss: BossName, side: number, progress: number) {
  const t = Math.min(1, Math.max(0, progress))
  const arc = Math.sin(Math.PI * t)
  switch (boss) {
    case '매도고래':
      return { offset: side * (0.15 + 0.7 * t), speed: 0.85 + t * 0.55, angle: side * 14 }
    case '호가집게':
      return { offset: side * (0.2 + arc * 0.8), speed: 1, angle: side * (45 - 90 * t) }
    case '허매수여우':
      return { offset: side * Math.sin(t * Math.PI * 3) * 0.7, speed: 1.05, angle: side * arc * 22 }
    case '금고거북':
      return { offset: side * 0.35, speed: 0.65 + t * 0.4, angle: side * t * 180 }
    case '투매복어':
      return { offset: side * t, speed: 1.2, angle: -side * 35 }
    case '속보까마귀':
      return { offset: side * arc * 0.7, speed: 0.55 + t * 1.7, angle: side * (40 - 60 * t) }
    case '체결문어':
      return {
        offset: side * Math.sin(t * Math.PI * 2) * 0.85,
        speed: 0.85,
        angle: side * arc * 50,
      }
    case '반대매매천산갑':
      return { offset: side * arc * 0.4, speed: 0.8 + t, angle: (side < 0 ? -1 : 1) * t * 480 }
    case '동시호가코브라':
      return {
        offset: side * (0.2 + 0.65 * Math.sin(t * Math.PI * 2.5)),
        speed: 1.2,
        angle: side * Math.cos(t * Math.PI * 2.5) * 24,
      }
    case '하한가불곰':
      return { offset: side * 0.35 + (t - 0.5) * 0.6, speed: 1.3, angle: -20 }
    case '마감종코뿔소':
      return { offset: side * 0.12, speed: 0.55 + Math.min(1, t * 3) * 1.2, angle: 0 }
  }
}
