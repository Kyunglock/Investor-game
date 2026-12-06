import type Phaser from 'phaser'
import { bake, DPR } from './art'

/** 전투에서 고양이 밑에 적는 이름표 (decisions.md 605번): 등급과 이름. code는 꾹 눌렀을 때 정보를 띄울 고양이다('boss'는 사장냥). */
export interface CatTag {
  code: string
  name: string
  /** 고양이의 등급. 사장냥은 등급이 없다. */
  grade?: 'C' | 'B' | 'A' | 'S' | 'SS'
}

/** 크림색 이름판과 등급별 파스텔 배지. 글자 외곽선 대신 판의 대비로 읽힌다. */
const TAG_STYLES = {
  C: { fill: 0xe4d4bb, edge: 0x9b8061 },
  B: { fill: 0xa8dcc3, edge: 0x4c9277 },
  A: { fill: 0xbccbf3, edge: 0x7287bd },
  S: { fill: 0xffd680, edge: 0xb98535 },
  SS: { fill: 0xb8fff6, edge: 0x875ac9 },
  boss: { fill: 0xffbda5, edge: 0xb97659 },
} as const

/** 검증과 정보 조회에 쓰는 이름. 화면에서는 등급을 별도 배지로 그린다. */
export function tagText(tag: CatTag): string {
  return tag.grade ? `${tag.grade} · ${tag.name}` : tag.name
}

export type CatNameplate = ReturnType<typeof makeTag>

const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`

/** 판 그림의 둘레 여백(px): 테두리와 그림자가 잘리지 않게. */
const PLATE_PAD = 2
const PLATE_H = 22

/**
 * 이름판을 한 번 구워 그림으로 쓴다: 둥근 판을 도형(Graphics)으로 두면 WebGL이 프레임마다 다시 삼각형으로 쪼개,
 * 가만히 있는 이름표 다섯이 전투 스크립트 시간의 절반을 넘게 썼다. 같은 너비·등급의 판은 한 장을 나눠 쓴다.
 */
function bakePlate(scene: Phaser.Scene, width: number, kind: keyof typeof TAG_STYLES): string {
  const key = `cat-tag-${kind}-${width}`
  const style = TAG_STYLES[kind]
  bake(scene, key, width + PLATE_PAD * 2, PLATE_H + PLATE_PAD * 2, (c) => {
    c.translate(PLATE_PAD + width / 2, PLATE_PAD)
    const left = -width / 2
    const badgeX = left + 10
    const pill = (y: number) => {
      c.beginPath()
      c.roundRect(left, y, width, 20, 10)
    }
    const dot = (x: number, y: number, r: number) => {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
    }
    pill(2)
    c.fillStyle = 'rgba(96, 67, 44, 0.18)'
    c.fill()
    pill(0)
    c.fillStyle = '#fff7e8'
    c.fill()
    c.lineWidth = 1.5
    c.strokeStyle = hex(style.edge)
    c.stroke()
    dot(badgeX, 9, 8)
    c.fillStyle = hex(style.fill)
    c.fill()
    c.lineWidth = 1
    c.stroke()
    c.beginPath()
    c.moveTo(left + 21, 3)
    c.lineTo(width / 2 - 10, 3)
    c.strokeStyle = 'rgba(255, 255, 255, 0.75)'
    c.stroke()
    if (kind === 'boss') {
      // 사장냥의 작은 발바닥: 글꼴에 따라 달라지는 이모지 대신 직접 그린다.
      c.fillStyle = '#83543e'
      c.beginPath()
      c.ellipse(badgeX, 11, 3.5, 2.5, 0, 0, Math.PI * 2)
      c.fill()
      for (const [x, y, r] of [
        [badgeX - 4, 7, 1.5],
        [badgeX, 5.5, 1.6],
        [badgeX + 4, 7, 1.5],
      ]) {
        dot(x, y, r)
        c.fill()
      }
    }
  })
  return key
}

export function makeTag(scene: Phaser.Scene) {
  const plate = scene.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 0)
  const label = scene.add
    .text(0, 0, '', {
      fontFamily: '"Jua", "Noto Sans KR", sans-serif',
      fontSize: '11px',
      color: '#594638',
      resolution: DPR,
      padding: { x: 1, y: 2 },
    })
    .setOrigin(0.5)
  const badge = scene.add
    .text(0, 0, '', {
      fontFamily: '"Jua", sans-serif',
      fontSize: '10px',
      color: '#594638',
      resolution: DPR,
      padding: { x: 1, y: 2 },
    })
    .setOrigin(0.5)
  return Object.assign(
    scene.add.container(0, 0, [plate, label, badge]).setDepth(7).setVisible(false),
    { plate, label, badge, text: '' },
  )
}

/** 긴 이름도 배지와 판을 포함해 이웃 이름표 사이에 들어가게 한다. */
export function dressTag(view: CatNameplate, tag: CatTag | undefined, room = 999) {
  if (!tag) {
    view.setVisible(false)
    return
  }
  view.text = tagText(tag)
  view.label.setText(tag.name).setFontSize(11)
  for (let size = 11; view.label.width + 25 > room && size > 9; size--)
    view.label.setFontSize(size - 1)
  const width = Math.ceil(Math.max(51, view.label.width + 25))
  const left = -width / 2
  const badgeX = left + 10
  view.label.setPosition(10, 10)
  view.badge.setText(tag.grade ?? '').setPosition(badgeX, 9)
  view.plate
    .setTexture(bakePlate(view.scene, width, tag.grade ?? 'boss'))
    .setScale(1 / DPR)
    .setPosition(0, -PLATE_PAD)
  view
    .setSize(width, 22)
    .setScale(Math.min(1, room / width))
    .setVisible(true)
}

/** 꾹 누른 자리에서 가장 가까운 고양이의 차례(0은 사장냥). reach 안에 없으면 -1. */
export function catAt(
  spots: readonly { x: number; y: number }[],
  x: number,
  y: number,
  reach = 44,
): number {
  let best = -1
  let nearest = reach * reach
  for (const [i, spot] of spots.entries()) {
    const d = (spot.x - x) ** 2 + (spot.y - y) ** 2
    if (d <= nearest) {
      nearest = d
      best = i
    }
  }
  return best
}

/** 이만큼(ms) 누르고 있으면 꾹 누른 것이다. 그 사이에 이만큼(px) 넘게 움직이면 아니다. */
export const HOLD_MS = 450
export const HOLD_SLOP = 14
