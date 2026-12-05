import type { SSConcept } from './catalog'

/** 표적 위/아군 발밑에만 그려 전장을 가리지 않는 20종의 고유 연출. */
export function drawSkill(
  c: CanvasRenderingContext2D,
  cat: SSConcept,
  time: number,
  boss: boolean,
) {
  const charge = Math.max(0, Math.min(1, (time - 0.8) / 1.8))
  const active = time >= 2.6
  const burst = Math.min(1, Math.max(0, (time - 2.6) / 0.7))
  const tail = Math.max(0.35, 1 - Math.max(0, time - 4) / 3)
  const ring = (x: number, y: number, r: number, color = cat.color) => {
    c.strokeStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.stroke()
  }
  const line = (points: number[][], color = cat.color, width = 3) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    points.forEach(([x, y], i) => {
      if (i === 0) c.moveTo(x, y)
      else c.lineTo(x, y)
    })
    c.stroke()
    c.lineWidth = 3
  }
  const glyph = (text: string, x: number, y: number, size = 24, color = cat.color) => {
    c.fillStyle = color
    c.font = `bold ${size}px sans-serif`
    c.textAlign = 'center'
    c.fillText(text, x, y)
  }
  const particles = (symbol: string, x: number, y: number, radius: number, count = 8) => {
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count + time * 0.3
      glyph(symbol, x + Math.cos(a) * radius, y + Math.sin(a) * radius * 0.65, 16)
    }
  }
  const cloud = (x: number, y: number, color = cat.color) => {
    c.fillStyle = color
    c.globalAlpha = 0.3 * tail
    for (let i = 0; i < 5; i++) {
      c.beginPath()
      c.ellipse(x - 40 + i * 20, y + Math.sin(i * 2) * 9, 26, 18, 0, 0, Math.PI * 2)
      c.fill()
    }
    c.globalAlpha = tail
  }
  const shield = (x: number, y: number, symbol: string) => {
    c.fillStyle = `${cat.color}44`
    c.strokeStyle = cat.color
    c.beginPath()
    c.moveTo(x - 48, y - 24)
    c.quadraticCurveTo(x, y - 50, x + 48, y - 24)
    c.lineTo(x + 35, y + 16)
    c.quadraticCurveTo(x, y + 55, x - 35, y + 16)
    c.closePath()
    c.fill()
    c.stroke()
    glyph(symbol, x, y + 8, 28)
  }
  c.save()
  c.globalAlpha = tail
  c.lineWidth = 3
  switch (cat.id) {
    case '01-eclipse':
      c.fillStyle = active ? '#30253b' : '#ffe6a0'
      c.beginPath()
      c.arc(300, 60, 10 + charge * 13, 0, Math.PI * 2)
      c.fill()
      if (!active && charge < 0.95) {
        c.fillStyle = '#eee5d6'
        c.beginPath()
        c.arc(310 + charge * 21, 54, 22, 0, Math.PI * 2)
        c.fill()
      }
      ring(300, 60, 25, '#e6b95c')
      if (active) {
        ring(300, 110, 30 + burst * 45, '#e6b95c')
        particles('✦', 300, 110, 50 + burst * 25)
        line(
          [
            [300, 84],
            [300, 103],
          ],
          '#ffe7a1',
          6,
        )
      }
      glyph('✧', 282, 290, 20 + charge * 8)
      break
    case '02-solar':
      glyph('☀', 300, 60, 24 + charge * 15)
      for (const x of [140, 300, 460]) {
        ring(x, 260, 20 + charge * 8)
        if (active) {
          line(
            [
              [x, 245],
              [300, 138],
            ],
            '#ffc15b',
            4,
          )
          glyph('♨', 282 + (x - 140) / 10, 110, 26)
        }
      }
      break
    case '03-nebula':
      cloud(300, 90)
      particles('✧', 300, 90, 40 * (1 - charge * 0.5))
      if (active)
        for (const x of boss ? [300] : [190, 300, 410]) {
          line(
            [
              [300, 75],
              [x, 118],
            ],
            '#d6b0ff',
            4,
          )
          particles('✧', x, 118, 26 + burst * 12, 4)
        }
      break
    case '04-comet':
      c.setLineDash([5, 7])
      line(
        [
          [300, 240],
          [300, 45],
        ],
        '#7cbdba',
        1,
      )
      c.setLineDash([])
      if (active) {
        line(
          [
            [300, 240],
            [300, 50],
          ],
          '#9de3dd',
          12,
        )
        line(
          [
            [300, 240],
            [300, 50],
          ],
          '#fff8de',
          3,
        )
        glyph('✦', 300, 80, 36)
        particles('·', 300, 125, 40)
      } else glyph('✧', 300, 215, 18 + charge * 16)
      break
    case '05-chrono':
      ring(300, 90, 36)
      glyph('⌛', 300, 104, 32)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6 - time
        glyph('·', 300 + Math.cos(a) * 35, 96 + Math.sin(a) * 35, 18)
      }
      if (active) {
        ring(140, 260, 35 + burst * 8)
        glyph('−3s', 140, 217, 23)
        line(
          [
            [270, 120],
            [155, 232],
          ],
          '#d9b783',
          2,
        )
      }
      break
    case '06-thunder':
      glyph('ϟ', 300, 58, 26 + charge * 15)
      if (active) {
        line(
          [
            [320, 234],
            [280, 185],
            [320, 160],
            [300, 120],
          ],
          '#dfb515',
          5,
        )
        if (!boss)
          line(
            [
              [300, 120],
              [240, 91],
              [255, 134],
              [190, 120],
              [330, 77],
              [355, 116],
              [410, 120],
            ],
            '#efc93f',
            4,
          )
        particles('ϟ', 300, 115, 35, 4)
      }
      break
    case '07-lotus':
      glyph('❀', 300, 224, 24 + charge * 20)
      if (active) {
        shield(300, 272, '❀')
        for (const x of [220, 380]) {
          glyph('+', x, 260 - burst * 30, 24)
          particles('❀', x, 260, 22, 4)
        }
      }
      break
    case '08-obsidian':
      glyph('◆', 300, 62, 18 + charge * 12)
      if (active) {
        line(
          [
            [295, 85],
            [280, 105],
            [304, 114],
            [287, 148],
          ],
          '#79479a',
          4,
        )
        line(
          [
            [304, 114],
            [327, 100],
            [316, 133],
          ],
          '#b375d4',
          3,
        )
        particles('◆', 300, 115, 45 + burst * 12, 5)
      }
      break
    case '09-crystal':
      glyph('◇', 300, 188, 30 + charge * 20)
      if (active) {
        line(
          [
            [320, 234],
            [300, 160],
            [300, 120],
          ],
          '#5eaaa9',
          4,
        )
        if (!boss)
          for (const x of [190, 410, 480]) {
            line(
              [
                [300, 120],
                [x, 110],
              ],
              '#87d8d5',
              3,
            )
            glyph('◇', x, 110, 22)
          }
      }
      break
    case '10-white-night':
      glyph('✦', 300, 188, 22 + charge * 22)
      if (active)
        for (const x of [140, 300, 460]) {
          ring(x, 260, 28, '#9ba9df')
          glyph('✦', x, 225, 25)
          line(
            [
              [300, 185],
              [x, 238],
            ],
            '#d0d5ff',
            2,
          )
        }
      break
    case '11-dragon':
      glyph('◉', 300, 200, 22 + charge * 12)
      if (active) {
        for (let i = 0; i < 3; i++) {
          c.strokeStyle = ['#579d83', '#8bcfb6', '#d8ecd4'][i]
          c.lineWidth = 7 - i * 2
          c.beginPath()
          c.ellipse(300, 200 - burst * 75 + i * 15, 120 + i * 15, 24, 0, Math.PI, Math.PI * 2)
          c.stroke()
        }
        particles('·', 300, 115, 105, 12)
      }
      break
    case '12-phoenix':
      particles('♨', 300, 255, 30 + charge * 12, 4)
      if (active) {
        for (const side of [-1, 1]) {
          c.fillStyle = '#ff956577'
          c.beginPath()
          c.moveTo(300, 270)
          c.quadraticCurveTo(300 + side * 70, 175, 300 + side * 110, 197)
          c.lineTo(300 + side * 60, 270)
          c.closePath()
          c.fill()
        }
        shield(300, 272, '♨')
        for (const x of [285, 300, 315])
          line(
            [
              [x, 235],
              [x, 135],
            ],
            '#ed884f',
            3,
          )
      }
      break
    case '13-guardian':
      glyph('◉', 300, 215, 26 + charge * 10)
      if (active) {
        shield(300, 272, '◉')
        for (let i = 0; i < 3; i++) ring(300, 160, 20 + i * 18 + burst * 12, '#bda176')
        glyph('−30%', 450, 260, 18)
      }
      break
    case '14-deer':
      particles('♧', 300, 225, 50 * (1 - charge * 0.6), 5)
      if (active)
        for (const x of [140, 300, 460]) {
          ring(x, 267, 32, '#9ab76d')
          particles('♧', x, 265, 33, 4)
          glyph('↑', x, 215, 24)
        }
      break
    case '15-mer-cat':
      glyph('♫', 300, 200, 24 + charge * 13)
      if (active) {
        for (let i = 0; i < 3; i++) {
          c.strokeStyle = '#9995ce'
          c.beginPath()
          c.ellipse(300, 205 - burst * 60 - i * 25, 45 + i * 25, 20, 0, Math.PI, Math.PI * 2)
          c.stroke()
        }
        particles(boss ? '◉' : '♪', 300, 110, 55, 5)
      }
      break
    case '16-gold':
      glyph('♛', 140, 218, 24 + charge * 14)
      if (active) {
        line(
          [
            [140, 245],
            [300, 115],
          ],
          '#d5a440',
          8,
        )
        line(
          [
            [140, 245],
            [300, 115],
          ],
          '#fff0bc',
          2,
        )
        ring(300, 115, 25 + burst * 24, '#d5a440')
        glyph('♛', 300, 63, 25)
      }
      break
    case '17-count':
      glyph('♜', 300, 62, 24 + charge * 12)
      ring(300, 110, 22 + charge * 12, '#b85879')
      if (active) {
        line(
          [
            [140, 90],
            [450, 150],
          ],
          '#bb526e',
          3,
        )
        line(
          [
            [280, 70],
            [330, 155],
          ],
          '#dd83a0',
          5,
        )
        particles('✧', 300, 110, 30 + burst * 30, 6)
      }
      break
    case '18-dream':
      cloud(300, 66)
      if (active) {
        particles('✧', 300, 90, 40, 5)
        glyph(boss ? '↓' : 'Z z', 300, 69, 24)
        if (!boss) {
          cloud(190, 70)
          cloud(410, 70)
          glyph('z', 190, 65)
          glyph('z', 410, 65)
        }
      }
      break
    case '19-prism': {
      const colors = ['#df8c9d', '#e0b347', '#80af88', '#87b6dc', '#a086c9']
      colors.forEach((color, i) => {
        const a = (i * Math.PI * 2) / 5 + time
        glyph(
          '◆',
          300 + Math.cos(a) * (active ? 35 : 40 - charge * 25),
          190 + Math.sin(a) * 20,
          14,
          color,
        )
        if (active)
          line(
            [
              [300 + (i - 2) * 5, 225],
              [300 + (i - 2) * 28, 100],
            ],
            color,
            4,
          )
      })
      break
    }
    case '20-star-warden':
      shield(300, 265, '★')
      if (active) {
        line(
          [
            [280, 240],
            [307, 257],
            [292, 279],
          ],
          '#f1ce7a',
          2,
        )
        for (const x of [270, 300, 330]) {
          line(
            [
              [x, 225],
              [300, 125],
            ],
            '#87bfdc',
            2,
          )
          glyph('★', x + (300 - x) * burst, 220 - burst * 90, 20)
        }
      }
      break
  }
  if (!active) {
    c.strokeStyle = cat.color
    c.lineWidth = 3
    c.beginPath()
    c.arc(300, 305, 9, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2)
    c.stroke()
  }
  c.restore()
}
