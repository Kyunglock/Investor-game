import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useModalBack } from '../../app/useModalBack'
import { canUseSSLab, drawSS, SS_CATS, type SSConcept } from './catalog'
import { SSBattlePreview } from './SSBattlePreview'
import './ss-lab.css'

const art = import.meta.glob('../../mental/assets/reserve/ss-20/cards/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>
const theme = (cat: SSConcept) => ({ '--ss-color': cat.color }) as CSSProperties
type DrawResult = { cat: SSConcept; copy: number }

function Card({ cat, small = false }: { cat: SSConcept; small?: boolean }) {
  const [failed, setFailed] = useState(false)
  return (
    <article className={`ss-card ${small ? 'is-small' : ''}`} style={theme(cat)}>
      <div className="ss-card-top">
        <b>SS</b>
        <span>{cat.role}</span>
        <i aria-hidden="true">{cat.symbol}</i>
      </div>
      <div className="ss-portrait">
        {failed ? (
          <span className="ss-art-error">
            그림을 불러오지 못했어요
            <button type="button" onClick={() => setFailed(false)}>
              그림 재시도
            </button>
          </span>
        ) : (
          <img
            loading="lazy"
            src={art[`../../mental/assets/reserve/ss-20/cards/${cat.id}.png`]}
            alt={`${cat.name} 두 발 전투 모델`}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <div className="ss-card-caption">
        <small>{cat.title}</small>
        <h3>{cat.name}</h3>
        <p>
          {cat.symbol} {cat.skill}
        </p>
      </div>
      <span className="ss-card-number" aria-hidden="true">
        COLLECTION / {cat.id.slice(0, 2)}
      </span>
    </article>
  )
}

export default function SSLab({ sandbox, onClose }: { sandbox: boolean; onClose: () => void }) {
  if (!canUseSSLab({ sandbox })) return null
  return <Lab onClose={onClose} />
}

function Lab({ onClose }: { onClose: () => void }) {
  useModalBack(onClose)
  const dialog = useRef<HTMLDialogElement>(null)
  const detail = useRef<HTMLElement>(null)
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const [selected, setSelected] = useState(SS_CATS[0])
  const [results, setResults] = useState<DrawResult[]>([])
  const [phase, setPhase] = useState<'idle' | 'charge' | 'result'>('idle')
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [replay, setReplay] = useState(0)
  const [query, setQuery] = useState('')
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const drawing = useRef(false)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const el = dialog.current
    el?.showModal()
    return () => {
      el?.close()
      previous?.focus()
    }
  }, [])
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    if (phase !== 'charge') return
    const timer = setTimeout(() => setPhase('result'), reduced ? 0 : 1600)
    return () => clearTimeout(timer)
  }, [phase, reduced])
  useEffect(() => {
    drawing.current = phase === 'charge'
    if (phase === 'result') resultHeading.current?.focus()
  }, [phase])
  const draw = (count: 1 | 10) => {
    if (drawing.current) return
    drawing.current = true
    const updated = { ...counts }
    const next = drawSS(count).map((cat) => {
      updated[cat.id] = (updated[cat.id] ?? 0) + 1
      return { cat, copy: updated[cat.id] }
    })
    setResults(next)
    setCounts(updated)
    setSelected(next[0].cat)
    setReplay((r) => r + 1)
    setPhase(reduced ? 'result' : 'charge')
    // 연출 생략 상태에서도 같은 결과 화면에서 연속 뽑기를 허용한다.
    if (reduced) drawing.current = false
  }
  const select = (cat: SSConcept) => {
    setSelected(cat)
    setReplay((r) => r + 1)
    detail.current?.scrollIntoView({ behavior: 'instant', block: 'start' })
    detail.current?.focus({ preventScroll: true })
  }
  const visible = SS_CATS.filter((c) => `${c.name} ${c.role} ${c.skill}`.includes(query.trim()))
  return createPortal(
    <dialog
      className="ss-lab"
      ref={dialog}
      aria-label="SS 연구소"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <header className="ss-lab-header">
        <div>
          <small>THE CELESTIAL COLLECTION</small>
          <h2>
            <span aria-hidden="true">✦</span> SS 연구소
          </h2>
        </div>
        <button type="button" onClick={onClose} aria-label="SS 연구소 닫기">
          닫기 ×
        </button>
      </header>
      <div className="ss-lab-content">
        <section className="ss-intro">
          <div>
            <span className="ss-eyebrow">TEST EDITION / 20 COMPANIONS</span>
            <h2>
              작은 발끝에,
              <br />
              스무 가지 특별한 힘.
            </h2>
            <p>카드를 만나고, 총을 든 모습과 고유 스킬을 살펴보세요.</p>
          </div>
          <div className="ss-seal" aria-hidden="true">
            <span>✧</span>
            <b>SS</b>
            <small>CAT ARCHIVE</small>
          </div>
        </section>
        <p className="ss-lab-note">
          테스트 전용 · 무료 시험 뽑기입니다. 실제 재화와 보유 목록에 반영되지 않으며, 닫으면 시험
          기록이 초기화됩니다.
        </p>
        <div className="ss-draw-actions">
          <button type="button" disabled={phase === 'charge'} onClick={() => draw(1)}>
            <span>✧</span> 1회 시험 뽑기 <small>무료</small>
          </button>
          <button
            type="button"
            className="ss-primary"
            disabled={phase === 'charge'}
            onClick={() => draw(10)}
          >
            <span>✦</span> 10회 시험 뽑기 <small>무료</small>
          </button>
        </div>
        <p className="ss-odds">각 고양이 5% · 20종 균등 확률 · 중복 가능</p>
        {phase === 'charge' && (
          <div className="ss-summon" role="status">
            <div className="ss-summon-orbit" aria-hidden="true">
              <span>✦</span>
            </div>
            <b>별빛 속에서 동료를 찾고 있어요</b>
            <button type="button" onClick={() => setPhase('result')}>
              연출 건너뛰기
            </button>
          </div>
        )}
        {phase === 'result' && (
          <section className="ss-results" aria-label="시험 뽑기 결과">
            <div className="ss-section-heading">
              <h3 ref={resultHeading} tabIndex={-1} aria-live="polite">
                SS 고양이 {results.length}마리를 만났어요
              </h3>
              <button type="button" onClick={() => setPhase('idle')}>
                결과 접기
              </button>
            </div>
            <div className="ss-result-grid">
              {results.map(({ cat, copy }, i) => (
                <div
                  className="ss-result"
                  key={`${cat.id}-${copy}`}
                  style={{ animationDelay: `${i * 0.06}s` }}
                >
                  <span className={copy === 1 ? 'ss-new' : 'ss-copy'}>
                    {copy === 1 ? '첫 만남' : `중복 · ${copy}번째`}
                  </span>
                  <Card cat={cat} small />
                  <button type="button" onClick={() => select(cat)}>
                    {cat.name} 상세 보기
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
        <section
          className="ss-detail"
          ref={detail}
          tabIndex={-1}
          aria-label="선택한 고양이"
          style={theme(selected)}
        >
          <Card key={selected.id} cat={selected} />
          <div className="ss-skill">
            <span className="ss-eyebrow">{selected.role} / SIGNATURE SKILL</span>
            <h2>
              {selected.symbol} {selected.skill}
            </h2>
            <p className="ss-trigger">{selected.trigger}</p>
            <p>{selected.effect}</p>
            <dl>
              <dt>함께하면 좋은 조합</dt>
              <dd>{selected.synergy}</dd>
            </dl>
            <SSBattlePreview cat={selected} replay={replay} reduced={reduced} />
            <button className="ss-replay" type="button" onClick={() => setReplay((r) => r + 1)}>
              ↻ 스킬 시연 다시 보기
            </button>
          </div>
        </section>
        <div className="ss-roster-heading">
          <div>
            <span className="ss-eyebrow">MEET YOUR COMPANIONS</span>
            <h3>
              SS 컬렉션 <small>{Object.keys(counts).length}/20 시험 획득</small>
            </h3>
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="이름 · 역할 · 스킬 검색"
            aria-label="SS 고양이 검색"
          />
        </div>
        <div className="ss-collection">
          {visible.map((cat) => (
            <div
              className={`ss-collection-item ${selected.id === cat.id ? 'is-selected' : ''}`}
              key={cat.id}
            >
              <Card cat={cat} small />
              <button
                type="button"
                aria-pressed={selected.id === cat.id}
                aria-label={`${cat.name} 선택`}
                onClick={() => select(cat)}
              >
                {counts[cat.id] ? `시험 획득 ${counts[cat.id]}회` : '상세 보기'}{' '}
                <span aria-hidden="true">↗</span>
              </button>
            </div>
          ))}
        </div>
        {visible.length === 0 && (
          <p className="ss-empty" role="status">
            검색 결과가 없어요. 다른 이름이나 역할로 찾아보세요.
          </p>
        )}
        <footer className="ss-footer">
          ✦ SS CAT ARCHIVE <span>테스트 컬렉션 · 실제 전투에는 적용되지 않습니다.</span>
        </footer>
      </div>
    </dialog>,
    document.body,
  )
}
