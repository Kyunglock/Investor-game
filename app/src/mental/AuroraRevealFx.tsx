import { type CSSProperties, useId } from 'react'
import './aurora-reveal.css'

const STARS = Array.from({ length: 12 }, (_, i) => i)

/** SS 카드가 공개될 때만 마운트한다. 효과는 클릭을 가로채지 않고 한 번만 재생한다. */
export function AuroraRevealFx() {
  return (
    <div className="aurora-reveal-fx" aria-hidden="true" data-testid="aurora-reveal-fx">
      <div className="aurora-reveal-halo" />
      <div className="aurora-reveal-burst" />
      <div className="aurora-reveal-wing" />
      <div className="aurora-reveal-wing is-left" />
      {STARS.map((i) => (
        <i
          key={i}
          className="aurora-reveal-star"
          style={
            {
              '--x': `${Math.cos((i * Math.PI) / 6) * (155 + (i % 3) * 15)}px`,
              '--y': `${Math.sin((i * Math.PI) / 6) * (195 + (i % 3) * 15)}px`,
            } as CSSProperties
          }
        >
          {i % 2 ? '✦' : '✧'}
        </i>
      ))}
      <div className="aurora-screen-wash" />
      <div className="aurora-screen-ribbon" />
      <div className="aurora-screen-ribbon is-echo" />
    </div>
  )
}

/** 카드 외곽을 한 바퀴 도는 빛. SVG id는 여러 카드가 함께 있어도 충돌하지 않는다. */
export function AuroraCardEdge() {
  const gradient = useId()
  return (
    <svg
      className="aurora-card-edge"
      aria-hidden="true"
      viewBox="0 0 236 310"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff1b8" />
          <stop offset=".4" stopColor="#8effda" />
          <stop offset=".75" stopColor="#c2a5ff" />
          <stop offset="1" stopColor="#fff1b8" />
        </linearGradient>
      </defs>
      <rect
        className="aurora-card-rail"
        x="2"
        y="2"
        width="232"
        height="306"
        rx="22"
        stroke={`url(#${gradient})`}
      />
      <rect
        className="aurora-card-trace"
        x="2"
        y="2"
        width="232"
        height="306"
        rx="22"
        pathLength="100"
      />
    </svg>
  )
}
