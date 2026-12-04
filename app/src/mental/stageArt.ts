type Rect = { x: number; y: number; w: number; h: number }
const bounds = new WeakMap<HTMLImageElement, Map<string, Rect>>()

/** 투명한 스프라이트 셀의 실제 그림 영역. 같은 원본·셀은 한 번만 스캔한다. */
export function spriteBounds(image: HTMLImageElement, cell: Rect): Rect {
  let cache = bounds.get(image)
  if (!cache) {
    cache = new Map()
    bounds.set(image, cache)
  }
  const key = `${cell.x},${cell.y},${cell.w},${cell.h}`
  let crop = cache.get(key)
  if (!crop) {
    const cv = document.createElement('canvas')
    cv.width = Math.ceil(cell.w)
    cv.height = Math.ceil(cell.h)
    const ctx = cv.getContext('2d', { willReadFrequently: true })
    if (!ctx) return cell
    ctx.drawImage(image, cell.x, cell.y, cell.w, cell.h, 0, 0, cv.width, cv.height)
    const rgba = ctx.getImageData(0, 0, cv.width, cv.height).data
    let left = cell.w,
      right = 0,
      top = cell.h,
      bottom = 0
    for (let y = 0; y < cv.height; y++)
      for (let x = 0; x < cv.width; x++) {
        if (rgba[(y * cv.width + x) * 4 + 3] > 24) {
          left = Math.min(left, x)
          right = Math.max(right, x)
          top = Math.min(top, y)
          bottom = Math.max(bottom, y)
        }
      }
    crop =
      right >= left && bottom >= top
        ? {
            x: cell.x + (left * cell.w) / cv.width,
            y: cell.y + (top * cell.h) / cv.height,
            w: ((right - left + 1) * cell.w) / cv.width,
            h: ((bottom - top + 1) * cell.h) / cv.height,
          }
        : cell
    cache.set(key, crop)
  }
  return crop
}

/** B안 뒷모습의 오른쪽 어깨. 전투와 준비 화면이 같은 몸·총 결합점을 쓴다. */
export const STAGE_HERO = { fur: '#ffe2ae', gunX: 78, gunY: 65, gunScale: 1.4 }

/** 원본의 투명 여백만 제외해 기존 충돌 원 안에 맞춘다. 파일은 원본 그대로 보관한다. */
export function drawSprite(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement,
  cell: Rect,
  target: Rect,
  fit: 'contain' | 'height' = 'contain',
) {
  const crop = spriteBounds(image, cell)
  // 고양이는 풍성한 꼬리 때문에 몸이 작아지지 않도록 높이를 기준으로 맞춘다.
  const scale =
    fit === 'height' ? target.h / crop.h : Math.min(target.w / crop.w, target.h / crop.h)
  const w = crop.w * scale,
    h = crop.h * scale
  c.drawImage(
    image,
    crop.x,
    crop.y,
    crop.w,
    crop.h,
    target.x + (target.w - w) / 2,
    target.y + (target.h - h) / 2,
    w,
    h,
  )
}

/** 화면이 작아져도 사장냥과 아래 조작 안내가 겹치지 않는 방어선. */
export const wallOffset = (height: number) => Math.max(150, Math.min(230, height * 0.26))

/** 매도벽 돌파의 붉은 장난감 매수벽 (#662): 매수 블록 여섯 개. 멘탈 보호 스테이지의 멘탈벽(drawMentalWall)과 따로 쓴다. */
export function drawBuyWall(
  c: CanvasRenderingContext2D,
  source: HTMLImageElement,
  cracked: boolean,
) {
  c.save()
  c.scale(512 / 360, 96 / 60)
  const w = source.width / 2
  const h = source.height / 2
  for (let i = 0; i < 6; i++) {
    const x = cracked && (i === 2 || i === 4) ? w : 0
    drawSprite(c, source, { x, y: h, w, h }, { x: i * 60, y: 0, w: 60, h: 60 })
  }
  c.restore()
}

/** 대량 매도벽으로 선 기본 블록의 색상(hue): 명암과 채도는 보통 블록 그대로 두고 색만 보라로 바꾼다(빨강은 매수벽 색이라 피한다). */
const CLASSIC_BOSS_HUE = '#a020f0'

/**
 * 예전의 기본 매도벽 (732번): 장난감 블록 여섯 개를 파랗게 물들여 한 줄로 세운다. 금 간 블록은 crack만큼 는다. boss면 같은 블록을 보라로
 * 물들인다. 360×60으로 그린 것을 width에 맞춰 늘인다.
 */
export function drawClassicSellWall(
  c: CanvasRenderingContext2D,
  source: HTMLImageElement,
  boss: boolean,
  crack: number,
  width: number,
) {
  const plain = document.createElement('canvas')
  plain.width = Math.max(1, Math.ceil(width))
  plain.height = 60
  const p = plain.getContext('2d')
  if (!p) return
  const w = source.width / 2
  const h = source.height / 2
  const cracked = [2, 4, 1].slice(0, crack)
  p.scale(plain.width / 360, 1)
  // 아래쪽 원본은 산호색이다: 같은 모양을 매도는 파랑으로 그린다.
  p.filter = 'hue-rotate(200deg)'
  for (let i = 0; i < 6; i++) {
    drawSprite(
      p,
      source,
      { x: cracked.includes(i) ? w : 0, y: h, w, h },
      { x: i * 60, y: 0, w: 60, h: 60 },
    )
  }
  c.save()
  c.drawImage(plain, 0, 0, width, 60)
  if (boss) {
    c.globalCompositeOperation = 'hue'
    c.fillStyle = CLASSIC_BOSS_HUE
    c.fillRect(0, 0, width, 60)
    // 한 번에 덮어야 한다: destination-in은 그리는 모양 밖을 모두 지운다.
    c.globalCompositeOperation = 'destination-in'
    c.drawImage(plain, 0, 0, width, 60)
  }
  c.restore()
}

/**
 * 전투용 반투명 멘탈벽 (멘탈 보호 스테이지 전용). 앞쪽 방어선이 기존 충돌 영역(전체 폭 × 48px)에 맞고, 뒤쪽 유리 면은 장식이다. #662에서 장난감
 * 블록으로 바꿨던 것을 예전 그림으로 되돌렸다. 매도벽 돌파의 장난감 매수벽과 따로 쓴다.
 */
export function drawMentalWall(c: CanvasRenderingContext2D, cracked: boolean) {
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(20, 18)
  c.quadraticCurveTo(256, -7, 492, 18)
  c.lineTo(492, 82)
  c.quadraticCurveTo(256, 57, 20, 82)
  c.closePath()
  c.fillStyle = cracked ? '#81d9d277' : '#69ded599'
  c.fill()
  c.lineWidth = 5
  c.strokeStyle = '#79eaf0'
  c.stroke()
  c.lineWidth = 2
  c.strokeStyle = '#f1ffff'
  c.stroke()
  for (const x of [4, 484]) {
    c.fillStyle = '#638ead'
    c.fillRect(x, 83, 24, 9)
    c.fillStyle = '#fff0d6'
    c.strokeStyle = '#aa9479'
    c.lineWidth = 2
    c.beginPath()
    c.roundRect(x, 15, 24, 70, 5)
    c.fill()
    c.stroke()
    c.beginPath()
    c.arc(x + 12, 10, 9, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.fillStyle = '#719bb5'
    c.fillRect(x + 6, 39, 12, 22)
  }
  c.strokeStyle = '#f3ffff'
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(256, 23)
  c.lineTo(272, 29)
  c.lineTo(270, 44)
  c.quadraticCurveTo(266, 54, 256, 60)
  c.quadraticCurveTo(246, 54, 242, 44)
  c.lineTo(240, 29)
  c.closePath()
  c.stroke()
  c.fillStyle = '#f3ffff'
  c.beginPath()
  c.moveTo(256, 48)
  c.bezierCurveTo(235, 35, 251, 29, 256, 36)
  c.bezierCurveTo(261, 29, 277, 35, 256, 48)
  c.fill()
  if (cracked) {
    c.strokeStyle = '#fff8e4'
    c.lineWidth = 4
    for (const x of [118, 378]) {
      c.beginPath()
      c.moveTo(x, 12)
      c.lineTo(x - 6, 29)
      c.lineTo(x + 5, 42)
      c.lineTo(x - 8, 66)
      c.moveTo(x + 5, 42)
      c.lineTo(x + 21, 52)
      c.stroke()
      c.strokeStyle = '#559aa5'
      c.lineWidth = 1.5
      c.stroke()
    }
  }
}

/** 원화는 맵마다 한 줄, 일반 벽과 성채가 좌우 한 쌍이다. 균열은 벽의 실루엣 안에만 남긴다. */
export function drawArenaSellWall(
  c: CanvasRenderingContext2D,
  source: HTMLImageElement,
  row: number,
  boss: boolean,
  crack: number,
  width: number,
) {
  const w = source.width / 2
  const h = source.height / 9
  const normal = spriteBounds(source, { x: 0, y: row * h, w, h })
  const gate = boss ? spriteBounds(source, { x: w, y: row * h, w, h }) : undefined
  const gateScale = gate ? Math.min(width / gate.w, 60 / gate.h) : 0
  const gateWidth = gate ? gate.w * gateScale : 0

  // Keep both end posts. Extend the course by repeating the inner panels at their native aspect.
  const scale = Math.min(width / normal.w, (boss ? 39 : 52) / normal.h)
  const panelHeight = normal.h * scale
  const cap = Math.floor(normal.w / 6)
  const capWidth = cap * scale
  const strip = (sx: number, sw: number, dx: number) =>
    c.drawImage(
      source,
      normal.x + sx,
      normal.y,
      sw,
      normal.h,
      dx,
      60 - panelHeight,
      sw * scale,
      panelHeight,
    )

  c.save()
  if (gate) {
    const wing = (width - gateWidth) / 2
    c.beginPath()
    c.rect(0, 0, wing + 1, 60)
    c.rect(width - wing - 1, 0, wing + 1, 60)
    c.clip()
  }
  strip(0, cap, 0)
  const middle = normal.w - 2 * cap
  for (let x = capWidth; x < width - capWidth; x += middle * scale) {
    strip(cap, Math.min(middle, (width - capWidth - x) / scale), x)
  }
  strip(normal.w - cap, cap, width - capWidth)
  c.restore()
  if (gate) {
    const height = gate.h * gateScale
    c.drawImage(
      source,
      gate.x,
      gate.y,
      gate.w,
      gate.h,
      (width - gateWidth) / 2,
      60 - height,
      gateWidth,
      height,
    )
  }
  c.save()
  c.globalCompositeOperation = 'source-atop'
  c.lineJoin = 'round'
  for (const [i, x] of [95, 269, 147].slice(0, crack).entries()) {
    c.save()
    c.translate((x / 360) * width, i % 2 ? 60 : 0)
    if (i % 2) c.scale(-1, -1)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(4, 12)
    c.lineTo(-3, 22)
    c.lineTo(4, 27)
    c.lineTo(-2, 43)
    c.moveTo(-3, 22)
    c.lineTo(-12, 24)
    c.lineTo(-15, 32)
    c.strokeStyle = '#fff5d8bb'
    c.lineWidth = 4
    c.stroke()
    c.strokeStyle = '#392f48'
    c.lineWidth = 2
    c.stroke()
    c.restore()
  }
  c.restore()
}
