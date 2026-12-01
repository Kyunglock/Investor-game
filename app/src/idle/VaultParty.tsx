import type { Company } from '@web/api/client'
import type { CatCode } from '@web/features/raising/store'
import { useState } from 'react'
import { haptic } from '../fx/haptics'
import { sfx } from '../fx/sound'
import { CatPortrait } from './CatPortrait'
import { plusLabel } from './catPlus'
import { MissionPartyPicker } from './MissionPartyPicker'
import { catDps, type Matchup, type PartyMode, partyDps, recommendParty } from './party'
import { scoreText, VAULT_SIM, type Vault } from './vaultBattle'
import './party-editor.css'

export function VaultParty({
  company,
  vault,
  mode,
  party,
  onChange,
}: {
  company: Company
  vault: Vault
  mode: PartyMode
  party: string[]
  onChange: (codes: string[]) => void
}) {
  const [editing, setEditing] = useState(false)
  const [initialPick, setInitialPick] = useState<string>()
  const [previous, setPrevious] = useState<string[] | null>(null)
  const [notice, setNotice] = useState('')
  const slots = company.idle?.fieldSlots ?? 0
  const boss = mode === 'boss'
  const vs: Matchup = { vault, boss }
  const owned = (company.idle?.cats ?? []).filter((c) => c.level > 0)
  const byCode = new Map(owned.map((c) => [c.code as string, c]))
  const total = (codes: string[]) =>
    partyDps(company, codes, vs) * (boss ? vault.boss.seconds * VAULT_SIM : 1)
  const estimate = total(party)
  const recommended = recommendParty(company, vs)
  const same = recommended.length === party.length && recommended.every((c) => party.includes(c))
  const shares = new Map(owned.map((c) => [c.code as string, catDps(company, c.code, vs)]))
  const commit = (next: string[], message: string) => {
    setPrevious([...party])
    onChange(next)
    setNotice(message)
    sfx.tap()
    haptic.light()
  }
  return (
    <section className="vault-party" data-testid={`vault-party-${mode}`} aria-label="데려갈 파티">
      <header className="party-overview">
        <div>
          <small>{boss ? '보스전' : '주간던전'} 출전 팀</small>
          <b>
            파티 {party.length}
            <em> / {slots}</em>
          </b>
        </div>
        <span data-testid="vault-party-estimate">
          <small>{boss ? '예상 피해량' : '팀 화력'}</small>
          <strong>
            {scoreText(estimate)}
            {!boss && <small>/초</small>}
          </strong>
        </span>
      </header>
      <ul
        className="vault-party-row"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, slots)}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: slots }, (_, index) => {
          const cat = byCode.get(party[index])
          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: 고정된 출전 자리 번호가 슬롯의 식별자다.
              key={`slot-${index}`}
              className={cat ? '' : 'is-empty'}
            >
              <button
                type="button"
                className="party-slot"
                aria-label={cat ? `${cat.name} 자리 선택` : `${index + 1}번 빈 칸 채우기`}
                onClick={() => {
                  setInitialPick(cat?.code)
                  setEditing(true)
                }}
              >
                <span className="party-slot-number">{index + 1}</span>
                {cat ? (
                  <>
                    <CatPortrait code={cat.code as CatCode} grade={cat.grade} />
                    <b>{cat.name}</b>
                    <small>
                      {cat.grade} · {plusLabel(cat.level)}
                    </small>
                  </>
                ) : (
                  <>
                    <strong>＋</strong>
                    <small>고양이 추가</small>
                  </>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <div className="vault-party-actions">
        <button
          type="button"
          data-testid="vault-party-edit"
          aria-expanded={editing}
          onClick={() => {
            setInitialPick(undefined)
            setEditing(true)
          }}
        >
          {editing ? '편성 완료' : '파티 편성'}
        </button>
        <button
          type="button"
          data-testid="vault-party-recommend"
          disabled={same || !slots || !owned.length}
          onClick={() => commit(recommended, '화력이 높은 고양이로 편성했어요')}
        >
          {same ? '추천 편성 중' : '추천 자동 편성'}
        </button>
        {previous && (
          <button
            type="button"
            className="party-undo"
            aria-label="이전 편성으로 되돌리기"
            onClick={() => {
              onChange(previous)
              setPrevious(null)
              setNotice('이전 편성으로 되돌렸어요')
            }}
          >
            ↶ 되돌리기
          </button>
        )}
      </div>
      <p className="vault-party-note" role="status">
        {notice || '영구 강화 적용 · 일반 강화 제외 · 치명타·범위 피해는 예상에서 제외'}
      </p>
      {editing && (
        <MissionPartyPicker
          company={company}
          title={boss ? '보스전 출전 편성' : '주간 던전 출전 편성'}
          initialPick={initialPick}
          comparison={(code, index) => {
            const delta =
              total(party.map((current, i) => (i === index ? code : current))) - estimate
            return `${delta >= 0 ? '+' : '−'}${scoreText(Math.abs(delta))}`
          }}
          party={party}
          capacity={slots}
          onChange={(codes) => commit(codes, '출전 팀을 변경했어요')}
          power={(code) => shares.get(code) ?? 0}
          onClose={() => setEditing(false)}
        >
          <small>
            {boss ? '예상 피해량' : '팀 화력'} {scoreText(estimate)}
          </small>
        </MissionPartyPicker>
      )}
    </section>
  )
}
