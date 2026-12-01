import type { Company } from '@web/api/client'
import type { CatCode } from '@web/features/raising/store'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useModalBack } from '../app/useModalBack'
import { haptic } from '../fx/haptics'
import { sfx } from '../fx/sound'
import { BOSS_NAME } from '../mental/armory'
import { CatFilters, DEFAULT_CAT_FILTER, filterCats } from './CatFilters'
import { CatPortrait } from './CatPortrait'
import { CatRosterGrid } from './CatRosterGrid'
import { plusLabel } from './catPlus'
import { FieldCatPortrait } from './FieldCatPortrait'
import { useLoadoutDrag } from './useLoadoutDrag'
import './mission-party-picker.css'

export function MissionPartyPicker({
  company,
  title,
  party,
  capacity,
  onChange,
  onClose,
  starter,
  onStarter,
  power,
  children,
  comparison,
  initialPick,
}: {
  company: Company
  title: string
  party: string[]
  capacity: number
  onChange: (party: string[]) => void
  onClose: () => void
  starter?: string | null
  onStarter?: (code: string | null) => void
  power: (code: string) => number
  children?: ReactNode
  comparison?: (code: string, index: number) => string
  initialPick?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [picked, pick] = useState(initialPick ?? party[0] ?? starter ?? '')
  const [filter, setFilter] = useState({ ...DEFAULT_CAT_FILTER, sort: 'grade' })
  const [swapping, setSwapping] = useState(false)
  useModalBack(onClose)
  useEffect(() => {
    const el = dialog.current
    el?.showModal()
    return () => el?.close()
  }, [])
  const cats = (company.idle?.cats ?? []).filter((c) => c.level > 0)
  const byCode = new Map(cats.map((c) => [String(c.code), c]))
  const cat = byCode.get(picked)
  const seats = Array.from({ length: capacity }, (_, i) => party[i] ?? '')
  const firstCompanion = onStarter ? 1 : 0
  const lineup = onStarter ? [starter ?? 'boss', ...seats] : seats
  const fielded = cats.map((c) => ({ ...c, fielded: lineup.includes(c.code) }))
  const powers = useMemo(
    () =>
      new Map(
        (company.idle?.cats ?? [])
          .filter((c) => c.level > 0)
          .map((c) => [String(c.code), power(c.code)]),
      ),
    [company.idle?.cats, power],
  )
  const visible = filterCats(fielded, filter, lineup, (code) => powers.get(code) ?? 0)
  const select = (code: string) => {
    pick(code)
    setSwapping(false)
    sfx.tap()
  }
  const place = (code: string, index: number) => {
    if (!byCode.has(code)) return
    if (onStarter && index === 0) onStarter(code)
    else {
      if (onStarter && code === starter) return
      const at = Math.min(index - firstCompanion, party.length)
      if (at < 0 || at >= capacity) return
      const next = [...party]
      const from = next.indexOf(code)
      if (from >= 0) {
        if (at === from) return
        if (at < next.length) next[from] = next[at]
        else next.splice(from, 1)
      }
      next[Math.min(at, next.length)] = code
      onChange(next)
    }
    select(code)
    haptic.light()
  }
  const { drag, down, consumeClick } = useLoadoutDrag<string>(
    (code, target) => target.startsWith('party:') && code !== starter,
    (code, target) => place(code, Number(target.slice(6))),
  )
  const inParty = party.includes(picked)
  const full = party.length >= capacity
  const chooseSeat = (i: number) => {
    if (cat && !lineup.includes(picked)) place(picked, i)
    else if (lineup[i]) select(lineup[i])
  }
  return createPortal(
    <dialog
      ref={dialog}
      className="mission-picker loadout-sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" className="idle-cat-field" onClick={onClose}>
          편성 완료
        </button>
      </header>
      <div className="loadout-team">
        <ul
          className="idle-cat-field-row"
          aria-label="출전 칸"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, lineup.length)}, minmax(0, 1fr))` }}
        >
          {lineup.map((code, i) => {
            const member = byCode.get(code)
            const label = onStarter && i === 0 ? '선발' : `출전 ${i + (onStarter ? 0 : 1)}번`
            const target = `party:${i}`
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: 출전 자리 번호다.
              <li key={i}>
                <button
                  type="button"
                  data-loadout-target={target}
                  data-code={code}
                  aria-label={`${label} · ${member?.name ?? (code === 'boss' ? BOSS_NAME : '빈 칸')}`}
                  className={`${code ? 'idle-cat-slot' : 'idle-cat-empty'} ${code && code === picked ? 'is-picked' : ''} ${drag || swapping ? 'is-drop-ready' : ''} ${drag?.over === target ? 'is-drop-over' : ''}`}
                  onPointerDown={member && code !== starter ? down(code) : undefined}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => {
                    if (!consumeClick(e.detail)) chooseSeat(i)
                  }}
                >
                  {member ? (
                    <FieldCatPortrait cat={member} />
                  ) : code === 'boss' ? (
                    <CatPortrait />
                  ) : (
                    '＋'
                  )}
                </button>
                <small>{onStarter && i === 0 ? '선발' : member?.name}</small>
                {comparison && cat && !inParty && full && <small>{comparison(picked, i)}</small>}
              </li>
            )
          })}
        </ul>
        {children}
        {cat && (
          <article className="idle-cat owned">
            <CatPortrait code={cat.code} grade={cat.grade} />
            <div className="idle-cat-info">
              <b>{cat.name}</b>
              <small>
                {cat.grade} · {plusLabel(cat.level)}
              </small>
            </div>
            {onStarter && cat.code !== starter && (
              <button type="button" className="idle-cat-field" onClick={() => place(cat.code, 0)}>
                선발로
              </button>
            )}
            {cat.code === starter && byCode.has('boss') ? null : cat.code === starter ? (
              <button type="button" className="idle-cat-field" onClick={() => onStarter?.(null)}>
                사장냥 선발
              </button>
            ) : (
              <button
                type="button"
                className="idle-cat-field"
                disabled={!capacity}
                onClick={() => {
                  if (inParty) {
                    onChange(party.filter((c) => c !== picked))
                    setSwapping(false)
                    sfx.tap()
                  } else if (full) setSwapping(!swapping)
                  else place(picked, party.length + firstCompanion)
                }}
              >
                {inParty ? '빼기' : full ? (swapping ? '취소' : '교체') : '출전'}
              </button>
            )}
          </article>
        )}
        <p className="loadout-hint" role="status">
          {swapping
            ? '교체할 출전 칸을 누르세요.'
            : '고양이를 선택하거나 출전 칸으로 끌어 놓으세요.'}
        </p>
      </div>
      <div className="mission-inventory">
        <CatFilters value={filter} onChange={setFilter} count={visible.length} />
        {visible.length ? (
          <CatRosterGrid
            cats={visible}
            picked={cat?.code ?? null}
            onPick={select}
            down={down}
            consumeClick={consumeClick}
          />
        ) : (
          <p>조건에 맞는 고양이가 없어요.</p>
        )}
      </div>
      {drag && (
        <div
          className="idle-gear-ghost"
          aria-hidden="true"
          style={{ transform: `translate(${drag.x}px, ${drag.y}px)` }}
        >
          <CatPortrait code={drag.item as CatCode} grade={byCode.get(drag.item)?.grade} />
        </div>
      )}
    </dialog>,
    document.body,
  )
}
