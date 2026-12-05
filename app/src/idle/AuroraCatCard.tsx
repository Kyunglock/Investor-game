import type { Company } from '@web/api/client'
import { AuroraCardEdge } from '../mental/AuroraRevealFx'
import { CatPortrait } from './CatPortrait'
import { plusLabel } from './catPlus'
import { SkillBadge } from './SkillBadge'

/** 한 번 뽑기도 연속 뽑기와 같은 SS 카드 구도로 공개한다. */
export function AuroraCatCard({
  cat,
  isNew,
  settled = false,
  showSkills = false,
}: {
  cat: NonNullable<Company['idle']>['cats'][number]
  isNew: boolean
  settled?: boolean
  showSkills?: boolean
}) {
  return (
    <div
      className="ten-single aurora-cat-card"
      data-open="true"
      data-shiny="true"
      data-aurora="true"
      data-settled={settled || undefined}
    >
      <div className="ten-flip">
        <div className="ten-face ten-back" aria-hidden="true">
          <b className="ten-back-mark">🐾</b>
        </div>
        <div className="ten-face ten-front">
          <span className="ten-single-wow">✦ 대박! ✦</span>
          <span className="ten-single-badge">SS 등급 · {plusLabel(cat.level)}</span>
          <span className="ten-single-art">
            <CatPortrait code={cat.code} grade={cat.grade} />
          </span>
          <b className="ten-single-name">{cat.name}</b>
          <small className="ten-single-note">{isNew ? 'NEW!' : '+1'}</small>
          {showSkills && cat.skills.length > 0 && (
            <span className="aurora-card-skills">
              {cat.skills.map((skill) => (
                <SkillBadge key={skill.code} skill={skill.code} level={cat.skillLevel} size={46} />
              ))}
            </span>
          )}
        </div>
      </div>
      <AuroraCardEdge />
    </div>
  )
}
