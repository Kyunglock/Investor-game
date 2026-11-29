import type { Company } from '@web/api/client'
import { CatPortrait } from './CatPortrait'
import { plusLabel } from './catPlus'
import { SkillBadge } from './SkillBadge'

type Cat = NonNullable<Company['idle']>['cats'][number]

export function FieldCatPortrait({ cat }: { cat: Cat }) {
  return (
    <>
      <CatPortrait grade={cat.grade} code={cat.code} />
      {cat.skills.length > 0 && (
        <span className="idle-cat-badge">
          {cat.skills.map((skill) => (
            <SkillBadge
              key={skill.code}
              skill={skill.code}
              level={cat.skillLevel}
              size={cat.skills.length > 1 ? 18 : 22}
            />
          ))}
        </span>
      )}
      <em className={`idle-cat-grade idle-cat-grade-tag is-${cat.grade}`}>{cat.grade}</em>
      <i className="idle-cat-slot-lv" data-testid="cat-slot-level">
        {plusLabel(cat.level)}
      </i>
    </>
  )
}
