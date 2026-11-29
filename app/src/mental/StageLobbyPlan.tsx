import type { Company } from '@web/api/client'
import type { CatCode } from '@web/features/raising/store'
import { useState } from 'react'
import { CatPortrait } from '../idle/CatPortrait'
import { MissionPartyPicker } from '../idle/MissionPartyPicker'
import { catDps } from '../idle/party'
import { SkillBadge } from '../idle/SkillBadge'
import { replaceStarter, type StageTeam } from '../idle/stageTeam'
import { BOSS_NAME } from './armory'
import { STAGE_TEAM_MAX } from './cards'

type Cat = NonNullable<Company['idle']>['cats'][number]

/**
 * 출전 화면의 출전 고양이 줄 (decisions.md 681번): 고양이 카드를 고를 때마다 나올 고양이를 출전 칸의 차례대로 보인다(669번).
 * 사장냥이 쉬면(672번) 맨 앞 고양이는 처음부터 나온다.
 */
export function StageLobbyTeam({
  company,
  team,
  onChange,
}: {
  company: Company
  team: StageTeam
  onChange: (team: StageTeam) => void
}) {
  const [editing, setEditing] = useState(false)
  const [initialPick, setInitialPick] = useState<string>()
  const capacity = Math.min(company.idle?.fieldSlots ?? 0, STAGE_TEAM_MAX)
  const owned = company.idle?.cats ?? []
  const codes = team.companions
  const starter = owned.find((cat) => cat.code === team.starter)
  const companions = codes.flatMap((code) => owned.filter((c) => c.code === code))
  return (
    <section className="stage-lobby-team" data-testid="stage-lobby-team" aria-label="출전 고양이">
      <header>
        <b>출전 고양이</b>
        <span>선발 1 · 동료 {companions.length}</span>
      </header>
      <div className="stage-starter">
        <CatPortrait code={starter?.code} grade={starter?.grade} />
        <button
          type="button"
          onClick={() => {
            setInitialPick(team.starter ?? undefined)
            setEditing(true)
          }}
        >
          선발 · {starter?.name ?? BOSS_NAME}
        </button>
        {starter?.skills.map((s) => (
          <SkillBadge key={s.code} skill={s.code} size={20} label={s.name} />
        ))}
      </div>
      {companions.length > 0 && (
        <ol>
          {companions.map((cat: Cat, i) => (
            <li key={cat.code} data-testid="stage-lobby-cat" data-code={cat.code}>
              <em className="stage-lobby-team-order">{i + 1}</em>
              <CatPortrait code={cat.code as CatCode} grade={cat.grade} />
              <b>{cat.name}</b>
              {/* 고유 스킬은 그림으로만 (스테이지에서는 Lv.1부터 쓴다, 669번). C·B등급은 스킬이 없어 비운다. */}
              <span className="stage-lobby-team-skills">
                {cat.skills.map((s) => (
                  <SkillBadge key={s.code} skill={s.code} size={20} label={s.name} />
                ))}
              </span>
            </li>
          ))}
        </ol>
      )}
      {capacity > 0 && owned.some((cat) => cat.level > 0) && (
        <button
          type="button"
          className="stage-edit-team"
          aria-expanded={editing}
          onClick={() => {
            setInitialPick(undefined)
            setEditing(true)
          }}
        >
          {editing ? '편성 완료' : '스테이지 출전 편성'}
        </button>
      )}
      {editing && (
        <MissionPartyPicker
          title="스테이지 출전 편성"
          company={company}
          party={codes}
          capacity={capacity}
          starter={team.starter}
          initialPick={initialPick}
          onStarter={(code) => onChange(replaceStarter(team, code))}
          onChange={(companions) => onChange({ ...team, companions })}
          power={(code) => catDps(company, code)}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  )
}
