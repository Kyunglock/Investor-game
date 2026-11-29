import { GUN_GRADE_COLOR, GUN_GRADES, type GunGrade } from '@web/features/game/cat/draw'
import { FIRE_STYLES, type FireStyle } from './weaponEffects'

export const WEAPON_GRADES = GUN_GRADES

/** 표시만 키운다. 충돌 원은 이 배율을 나눠 기존 크기를 유지한다. */
export const BULLET_VISUAL_SCALE = 1.65

/** 등급은 무기 실루엣뿐 아니라 탄·총구·꼬리·명중 모양까지 결정한다. */
export const GRADE_FIRE: Record<GunGrade, FireStyle> = {
  F: { ...FIRE_STYLES.pistol, length: 0.8, width: 0.8, flash: 0.7, trailMs: 70 },
  E: { ...FIRE_STYLES.pistol, length: 1.2, width: 1, flash: 1.1, trailMs: 40 },
  D: { ...FIRE_STYLES.revolver, length: 1.5, width: 1.35, sparks: 3 },
  C: { ...FIRE_STYLES.smg, length: 1.1, width: 0.9, flash: 0.9 },
  B: { ...FIRE_STYLES.smg, length: 1.5, width: 1.3, flash: 1.3, sparks: 3, trailMs: 28 },
  A: { ...FIRE_STYLES.shotgun, length: 1.35, width: 1.4, flash: 1.2 },
  S: { ...FIRE_STYLES.rifle, length: 1.6, width: 1.3, flash: 1.3, sparks: 3, trailMs: 12 },
  SS: FIRE_STYLES.crescent,
  SSS: FIRE_STYLES.coil,
  SR: FIRE_STYLES.hammer,
  UR: FIRE_STYLES.lens,
  LR: FIRE_STYLES.harpoon,
}

export function gradeTint(grade: GunGrade) {
  if (grade === 'F') return 0xffdf81
  return WEAPON_GRADES.indexOf(grade) > WEAPON_GRADES.indexOf('S')
    ? GRADE_FIRE[grade].tint
    : Number.parseInt(GUN_GRADE_COLOR[grade].slice(1), 16)
}

/** 탄 그림의 크기: 가로는 충돌 계산의 BULLET_W(32)와 같고, 세로는 등급마다 다른 모양이 들어가게 16이다 (512번). */
export const BULLET_ART = { w: 32, h: 16 }

/** S 등급부터는 탄이 반짝이 가루를 흘린다 (512번). */
export const sparkles = (grade: GunGrade) => GUN_GRADES.indexOf(grade) >= GUN_GRADES.indexOf('S')

/**
 * 등급마다 탄의 생김새가 다르다 (512번). 머리는 오른쪽(+x) (26, 8) 언저리, 꼬리는 왼쪽이다. frame은 두 장을 번갈아 보여 살아 움직이게 한다.
 */
export function drawWeaponBullet(c: CanvasRenderingContext2D, grade: GunGrade, frame: number) {
  const color = '#' + gradeTint(grade).toString(16).padStart(6, '0')
  const y = BULLET_ART.h / 2
  const bar = (x: number, top: number, w: number, h: number, fill: string | CanvasGradient) => {
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(x, top, w, h, h / 2)
    c.fill()
  }
  const fade = (from: number, to: number, alpha = 'cc') => {
    const g = c.createLinearGradient(from, 0, to, 0)
    g.addColorStop(0, `${color}00`)
    g.addColorStop(1, `${color}${alpha}`)
    return g
  }
  const orb = (x: number, r: number, edge = color) => {
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.2, x, y, r)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.35, color)
    g.addColorStop(1, edge)
    c.fillStyle = g
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  const outline = (width = 0.8, stroke = '#ffffffdd') => {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
  switch (grade) {
    case 'F': {
      const halo = c.createRadialGradient(22, y, 1, 22, y, 8)
      halo.addColorStop(0, '#ffdb6fa6')
      halo.addColorStop(1, '#ffd36300')
      c.fillStyle = halo
      c.fillRect(14, 0, 16, 16)
      bar(2 + frame, y - 1.7, 22, 3.4, fade(2, 22))
      bar(17, y - 2.6, 11, 5.2, '#eeb951')
      bar(18, y - 1.6, 9, 3.2, '#fff5cd')
      break
    }
    case 'E': {
      // 바늘: 가늘고 길며 끝이 뾰족하다.
      bar(4 + frame * 2, y - 1.6, 20, 3.2, fade(4, 22))
      c.fillStyle = color
      c.beginPath()
      c.moveTo(30, y)
      c.lineTo(19, y - 2.2)
      c.lineTo(21, y)
      c.lineTo(19, y + 2.2)
      c.closePath()
      c.fill()
      outline(0.6)
      break
    }
    case 'D': {
      // 물방울 구슬: 둥근 핵에 흰 반사광.
      bar(frame ? 4 : 2, y - 1.5, 22, 3, fade(2, 24, 'bb'))
      orb(26, 5, '#265c9a')
      c.beginPath()
      c.arc(26, y, 5, 0, Math.PI * 2)
      outline()
      bar(10, y - 0.5, 12, 1, '#ffffffbb')
      break
    }
    case 'C': {
      // 쌍둥이 볼트: 위아래로 나란한 두 줄.
      for (const dy of [-3.2, 3.2]) {
        const shift = (dy < 0 ? frame : 1 - frame) * 2
        bar(6 + shift, y + dy - 1.1, 18, 2.2, fade(6, 24))
        bar(22 + shift, y + dy - 1.3, 7, 2.6, '#ffffff')
      }
      bar(14, y - 0.4, 8, 0.8, `${color}aa`)
      break
    }
    case 'B': {
      // 화살촉: 뒤가 갈라진 꺾쇠가 겹쳐 난다.
      for (const [x, alpha] of [
        [10 - frame * 2, '55'],
        [17 - frame, '99'],
        [24, 'ff'],
      ] as const) {
        c.fillStyle = `${color}${alpha}`
        c.beginPath()
        c.moveTo(x + 6, y)
        c.lineTo(x - 3, y - 5.5)
        c.lineTo(x, y)
        c.lineTo(x - 3, y + 5.5)
        c.closePath()
        c.fill()
      }
      outline(0.7)
      break
    }
    case 'A': {
      // 불덩이: 뒤로 일렁이는 불꼬리와 노란 심.
      const flame = c.createLinearGradient(2, 0, 30, 0)
      flame.addColorStop(0, '#ff3d1a00')
      flame.addColorStop(0.5, '#ff5a1fcc')
      flame.addColorStop(1, color)
      c.fillStyle = flame
      c.beginPath()
      c.moveTo(30, y)
      c.quadraticCurveTo(27, y - 6.5, 18, y - (frame ? 5.5 : 4))
      c.lineTo(11, y - (frame ? 2 : 4.5))
      c.lineTo(15, y - 1)
      c.lineTo(3, y + (frame ? 1.5 : -1))
      c.lineTo(14, y + 1.5)
      c.lineTo(10, y + (frame ? 5 : 3))
      c.quadraticCurveTo(26, y + 7, 30, y)
      c.closePath()
      c.fill()
      c.fillStyle = '#fff3b0'
      c.beginPath()
      c.ellipse(24.5, y, 3.6, 2.6, 0, 0, Math.PI * 2)
      c.fill()
      break
    }
    case 'S': {
      // 레이저: 길고 곧은 빛줄기에 흰 심.
      bar(0, y - 2.6, 32, 5.2, fade(0, 14, '66'))
      bar(4 + frame * 2, y - 1.7, 27 - frame * 2, 3.4, color)
      bar(8, y - 0.7, 23, 1.4, '#ffffff')
      break
    }
    case 'SS': {
      // A pair of blades carried by a single shot and collision body.
      for (const side of [-1, 1]) {
        c.save()
        c.translate(0, y + side * (frame ? 4.3 : 3.2))
        c.scale(1, side)
        c.fillStyle = color
        c.fill(new Path2D('M4 0 Q18 -8 29 0 Q20 6 12 2 Q21 3 23 0 Q18 -3 4 0Z'))
        c.restore()
      }
      break
    }
    case 'SSS': {
      c.strokeStyle = color
      c.lineWidth = 1.7
      c.stroke(new Path2D(frame ? 'M1 9L6 5 10 11 15 6 22 8' : 'M1 7L6 11 11 5 16 10 22 8'))
      c.fillStyle = '#f4fcff'
      c.fill(new Path2D('M19 5L31 8 19 12 21 8Z'))
      break
    }
    case 'SR': {
      bar(frame ? 1 : 4, 6, 21, 4, fade(0, 20))
      bar(18, 1, 11, 14, '#673e34')
      bar(19, 3, 9, 10, color)
      bar(18, 1, 11, 2.5, '#ffe8af')
      bar(18, 12, 11, 2.5, '#ddcbc8')
      break
    }
    case 'UR': {
      bar(0, 5.5, 32, 5, fade(0, 30, 'b0'))
      bar(frame ? 1 : 0, 7, 31, 2, '#fffbe7')
      break
    }
    case 'LR': {
      c.strokeStyle = color
      c.lineWidth = 1.1
      c.stroke(new Path2D('M0 12Q8 15 11 8Q5 8 3 2Q9 2 12 6Q15 1 20 1Q19 7 14 8Q10 13 21 9'))
      bar(17, 7.1, 10, 1.8, color)
      c.fillStyle = '#ffedaf'
      c.fill(new Path2D('M22 4L32 8 21 12 24 8Z'))
      break
    }
  }
}

const impactMarks: Partial<Record<GunGrade, string>> = {
  SS: 'M-20 -21Q0 4 23 17 M-20 20Q4 -1 20 -19',
  SSS: 'M-22 6L-12 -3 -8 3 0 -6 5 0 13 -6 23 -3 M-8 3L-7 10 -13 14',
  SR: 'M-5 -14L2 -5 -3 0 7 8 4 17 M-3 0L-13 5 -19 2 M10 -11L16 -20 19 -14Z M13 9L23 11 18 15Z',
  UR: 'M-30 -4L22 -4 M-18 4L30 4',
  LR: 'M-10 -17Q6 0 -10 17 M0 -24Q23 0 0 24',
}

export function drawWeaponImpact(c: CanvasRenderingContext2D, grade: GunGrade) {
  const rank = WEAPON_GRADES.indexOf(grade)
  const color = '#' + gradeTint(grade).toString(16).padStart(6, '0')
  c.translate(40, 40)
  c.strokeStyle = color
  const mark = impactMarks[grade]
  if (mark) {
    const path = new Path2D(mark)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.lineWidth = 4
    c.stroke(path)
    c.lineWidth = 1.3
    c.strokeStyle = '#fffbea'
    c.stroke(path)
    return
  }
  // 총탄이 들어온 쪽으로 비스듬히 흩어지는 얇은 파편.
  for (const [angle, length] of [
    [-2.65, 17],
    [2.25, 14],
    [-1.28, 11],
    [0.65, 9],
  ]) {
    c.save()
    c.rotate(angle)
    c.fillStyle = color
    c.beginPath()
    c.moveTo(3, 0)
    c.lineTo(8, -1.7)
    c.lineTo(length + rank * 1.6, 0)
    c.lineTo(8, 1.1)
    c.fill()
    c.restore()
  }
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, 10 + rank)
  glow.addColorStop(0, '#fffbe9')
  glow.addColorStop(0.32, color)
  glow.addColorStop(1, `${color}00`)
  c.fillStyle = glow
  c.fillRect(-18, -18, 36, 36)
}
