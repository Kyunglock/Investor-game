import type { Company } from '@web/api/client'
import { money } from '@web/features/game/labels'
import { useRaisingStore } from '@web/features/raising/store'
import { useTutorial } from '@web/features/raising/tutorial'
import { type CSSProperties, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { saveFirstPlay } from '../app/firstPlay'
import { type BattleEntry, useAppUi } from '../app/ui'
import { useFx } from '../fx/fx'
import { haptic } from '../fx/haptics'
import { sfx } from '../fx/sound'
import { CatPortrait } from '../idle/CatPortrait'
import { hasStarterCat } from '../idle/seats'
import { type StageTeam, stageLoadout, stageOrder, stageTeamOf } from '../idle/stageTeam'
import { DEFENSE_SKILL_CODES, SKILL_CODES } from './actives'

import {
  type BattleMode,
  crowdStageSpec,
  DEFENSE_BOSS_SECONDS,
  type StageSpec,
  stageLabel,
  stageSpec,
} from './advance'
import { GRADE_BADGE } from './armory'
import {
  type AssaultSpec,
  assaultSpec,
  assaultTimeoutText,
  IDLE_GAME_SPEED,
  wallBrief,
} from './assault'
import { STAGE_ASSETS } from './assets'
import type { BattleHandle, Hud, Outcome } from './battle'
import { ASSAULT_AD_BONUS, assaultBonusPercent } from './buyWall'
import {
  AUTO_PICK_MS,
  autoPickIndex,
  READY_GAP_MS,
  REVEAL_TIMING,
  revealPlan,
  topGrade,
} from './cardReveal'
import {
  applyCard,
  type Card,
  GRADE_NAMES,
  isSkillCard,
  type Loadout,
  loadoutOf,
  mateMagicUpCard,
  pickCards,
  skillCard,
  stageCatCard,
  stageSkillCard,
  stageSkillTargets,
  starText,
} from './cards'
import { COMMON_ENEMIES } from './enemies'
import { FirstClear } from './FirstClear'
import { GunSprite } from './GunSprite'
import { type GameSpeed, loadGameSpeed, nextGameSpeed, saveGameSpeed } from './gameSpeed'
import { BATTLE_SECONDS, type Genre } from './genres'
import { StageLobbyTeam } from './StageLobbyPlan'
import { StagePortrait } from './StagePortrait'
import { StageScenery } from './StageScenery'
import { StageSkillIcon } from './StageSkillIcon'
import { FIRE_STYLE_NAMES, WEAPON_EFFECTS, WEAPON_TRAITS } from './weaponEffects'
import './stage.css'
import { DEFAULT_WEAPON, type Hero, heroOf, type Weapon } from './hero'
import { WallGainFlight } from './WallGainFlight'
import { priceRise, queueWallGain, shownPrice, type WallGain } from './wallGain'

/**
 * 멘탈 전투 창 (decisions.md 328·330·339·345·346·369번): 스테이지 선택에서 고른 판(번호 스테이지 = 전진 모드, EX = 디펜스)의 출전 화면, 무기 고르기,
 * 출전 버튼 → 한 판(Phaser, 늦게 불러온다. 레벨이 오를 때마다 멈추고 카드를 고른다) → 결과를 서버에 보내고 받은 보상을 보인다 → onDone(돌아가기).
 * 돌아가거나 싸우다 나가면(345번) 보고 없이 바로 onDone이다. 화면 전체를 쓴다.
 */
export function MentalWindow({
  entry,
  company,
  onDone,
  onChangeWeapon,
}: {
  entry: BattleEntry
  company: Company
  onDone: () => void
  /** 출전 화면의 "무기 바꾸기": 전투 창을 닫고 메인 고양이 탭의 사장냥 장비를 연다(Windows가 맡는다, 530번). */
  onChangeWeapon: () => void
}) {
  // 싸우는 사람과 든 무기는 출전을 누르는 순간 굳힌다: 회사가 다시 그려져도 한 판이 다시 시작되지 않게.
  const tutorial = entry.kind === 'assault' && entry.tutorial === true
  const [hero, setHero] = useState<Hero | null>(() => (tutorial ? heroOf(company) : null))
  const [celebrated, setCelebrated] = useState(false)
  const started = hero !== null
  // 매도벽 돌파 스테이지 (669번): 출전 탭에서 출전시킨 고양이를 데려간다. 출전을 누르는 순간 굳힌다.
  const [stageTeam, setStageTeam] = useState<StageTeam | null>(null)
  const team = stageTeam ?? stageTeamOf(company)
  const rosterTeam = hasStarterCat(company.idle)
  const starter = company.idle?.cats.find((cat) => cat.code === team.starter)
  const lobbyWeapon = starter
    ? (company.weapons?.find(
        (weapon) => weapon.kind === starter.weapon?.kind && weapon.grade === starter.weapon.grade,
      ) ?? DEFAULT_WEAPON)
    : heroOf(company).weapon
  const [start, setStart] = useState<Loadout | undefined>(() =>
    tutorial && rosterTeam ? stageLoadout(company, team.companions, team.starter) : undefined,
  )
  const [picked, setPicked] = useState<Card[]>([])
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [sending, setSending] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)
  const [pauseRequest, setPauseRequest] = useState(0)
  const busy = useRaisingStore((s) => s.busy)
  const apiError = useRaisingStore((s) => s.error)
  const modal = useRef<HTMLDivElement>(null)
  // 디펜스가 주 콘텐츠다 (509번): 번호 스테이지도 EX도 멘탈벽을 지키는 디펜스다. 전진 모드(364번)는 지금 쓰지 않는다.
  // 종목 회의 뒤 전투(414번): 맞힌 쪽에 걸었으면 공격 판(매도벽 돌파, 413번), 틀렸으면 디펜스.
  // 매도벽 돌파 스테이지(주 게임, #698)는 스테이지 번호가 곧 세기다(459번처럼 하나마다 +1). 종목 이름 없이 싸운다.
  // 메인 화면의 스테이지는 디펜스다 (676번): 몰려오는 적을 잡은 경험치로 카드를 고른다. 첫 출근 안내의 한 판만 전처럼 매도벽을 돌파한다.
  const crowd = entry.kind === 'assault' && !tutorial
  const assaultLevel = crowd
    ? null
    : entry.kind === 'assault'
      ? entry.stage
      : entry.kind === 'invest' && entry.mode === 'ASSAULT'
        ? entry.level
        : null
  const mode: BattleMode = assaultLevel !== null ? 'assault' : 'defense'
  const stockName = entry.kind === 'invest' ? company.invest?.stockName : undefined
  const assault = useMemo(
    () => (assaultLevel === null ? undefined : assaultSpec(assaultLevel, { name: stockName })),
    [assaultLevel, stockName],
  )
  const perChapter = company.stages?.perChapter
  const assaultPerChapter = company.assaults?.perChapter ?? perChapter
  // 한 번만 만든다: 새 객체면 전투(Battle)의 effect가 다시 돌아 판이 처음부터 다시 시작됐다.
  // 종목 회의 뒤 디펜스 (414번)는 세기(level)만큼의 번호 스테이지 판을 빌려 쓴다. 보스 판(챕터 끝)은 피한다.
  const stageNumber =
    entry.kind === 'stage'
      ? entry.stage
      : entry.kind === 'invest'
        ? investStage(entry.level, perChapter)
        : null
  const spec: StageSpec | undefined = useMemo(
    () =>
      crowd
        ? crowdStageSpec(entry.stage, assaultPerChapter)
        : stageNumber === null
          ? undefined
          : stageSpec(stageNumber, perChapter),
    [crowd, entry, assaultPerChapter, stageNumber, perChapter],
  )
  // 분기마다 서버가 정하던 장르는 없어졌다 (#803): 늘 디펜스 바닥이다.
  const genre: Genre = 'DEFENSE'
  const [saved, setSaved] = useState(false)

  const back = useEffectEvent(() => {
    if (hero && !outcome) setPauseRequest((n) => n + 1)
    else if (!hero) onDone()
  })
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    modal.current?.focus()
    const previous = useAppUi.getState().modalBack
    const handler = () => back()
    useAppUi.getState().setModalBack(handler)
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest('dialog[open]')) return
      if (e.key === 'Tab') {
        const root = modal.current
        const active =
          root?.querySelector('.stage-pause-overlay') ??
          root?.querySelector('.stage-card-overlay') ??
          root
        const controls = active
          ? Array.from(active.querySelectorAll<HTMLElement>('button:not(:disabled)'))
          : []
        const first = controls[0],
          last = controls.at(-1)
        if (
          first &&
          (!active?.contains(document.activeElement) ||
            document.activeElement === root ||
            (!e.shiftKey && document.activeElement === last))
        ) {
          e.preventDefault()
          first.focus()
        } else if (last && e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        handler()
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      useAppUi.getState().setModalBack(previous)
      document.removeEventListener('keydown', key)
      previousFocus?.focus()
    }
  }, [])

  // 결과가 나오면 바로 서버에 보내고(369번) 받은 보상을 결과 카드에 보인다.
  const save = useEffectEvent(async () => {
    if (!outcome || sending || saved) {
      return
    }
    setSending(true)
    setReportError(null)
    const store = useRaisingStore.getState()
    if (entry.kind === 'assault') {
      await store.reportAssault(entry.stage, outcome.win, outcome.stars)
    } else if (entry.kind === 'stage') {
      await store.reportStage(entry.stage, outcome.win, outcome.stars)
    } else if (entry.kind === 'invest') {
      await store.reportInvestBattle(entry.mode, outcome.stars)
    } else {
      await store.reportEx(outcome.kills)
    }
    const state = useRaisingStore.getState()
    if (state.error) {
      setReportError(state.error)
    } else {
      setSaved(true)
    }
    setSending(false)
  })
  useEffect(() => {
    if (outcome) void save()
  }, [outcome])
  const returnToOffice = useEffectEvent(() => {
    saveFirstPlay(company, 'done')
    onDone()
  })
  useEffect(() => {
    if (tutorial && outcome?.win && saved && celebrated) returnToOffice()
  }, [tutorial, outcome, saved, celebrated])
  const reward =
    saved && entry.kind === 'assault'
      ? (company.assaults?.lastResult ?? null)
      : saved && entry.kind !== 'invest'
        ? (company.stages?.lastResult ?? null)
        : null
  const investBattle = saved && entry.kind === 'invest' ? company.invest?.outcome?.battle : null

  return createPortal(
    <div
      ref={modal}
      tabIndex={-1}
      className="stage-layer"
      role="dialog"
      aria-modal="true"
      aria-label="멘탈 전투"
    >
      <div className="stage-frame" style={{ backgroundImage: `url(${STAGE_ASSETS.street})` }}>
        {hero && !outcome && (
          <Battle
            mode={mode}
            mapStage={entry.kind === 'stage' || entry.kind === 'assault' ? entry.stage : undefined}
            stage={mode === 'assault' ? undefined : spec}
            assault={assault}
            genre={genre}
            hero={hero}
            start={start}
            cards={picked}
            pauseRequest={pauseRequest}
            stageCards={entry.kind === 'assault' || rosterTeam}
            onPick={(card) => setPicked((p) => [...p, card])}
            onDone={setOutcome}
            onQuit={onDone}
          />
        )}
        {!started && (
          <div className={`stage-lobby${crowd ? ' is-crowd' : ''}`} data-testid="mental-lobby">
            <header className="stage-heading">
              {crowd && <StageScenery stage={entry.stage} />}
              <span className="stage-eyebrow">
                {crowd
                  ? '매도벽 돌파'
                  : entry.kind === 'assault'
                    ? `매도벽 돌파 스테이지 · 세기 ${entry.stage}`
                    : entry.kind === 'stage'
                      ? '멘탈 보호 스테이지'
                      : entry.kind === 'invest'
                        ? `종목 회의 뒤 전투 · 세기 ${entry.level}`
                        : 'EX 도전 · 하루에 한 번'}
              </span>
              <h2>
                {crowd
                  ? `스테이지 ${stageLabel(entry.stage, assaultPerChapter)}`
                  : entry.kind === 'assault'
                    ? `매도벽 돌파 ${stageLabel(entry.stage, assaultPerChapter)}`
                    : entry.kind === 'stage'
                      ? `수련 ${stageLabel(entry.stage, perChapter)}`
                      : entry.kind === 'invest'
                        ? mode === 'assault'
                          ? '매도벽 돌파!'
                          : '멘탈을 지켜라'
                        : 'EX 디펜스'}
              </h2>
              {/* 매도벽 돌파는 설명 글(어느 쪽에 걸었나·별 배율)을 뺐다 (439번). */}
              {entry.kind === 'invest' && mode !== 'assault' && (
                <p data-testid="invest-battle-rule" className="stage-invest-rule">
                  반대로 걸었다. 버틸수록 회의 손실이 줄어든다 · 별 1·2·3개 → 손실 30% · 60% 막기 ·
                  다 막고 판돈 10% 더
                </p>
              )}
              {entry.kind !== 'invest' && entry.kind !== 'assault' && <p>흔들리지 않는 마음으로</p>}
            </header>
            <div className="stage-hero-card">
              {mode !== 'assault' && (
                <span className="stage-mode" data-testid="stage-mode">
                  {spec?.waves
                    ? spec.boss
                      ? `디펜스 · 몬스터 ${spec.waves}웨이브 · 마지막 웨이브에 보스`
                      : `디펜스 · 몬스터 ${spec.waves}웨이브`
                    : spec?.boss
                      ? `디펜스 · ${minutes(DEFENSE_BOSS_SECONDS)}에 보스 · 제한 시간 ${minutes(BATTLE_SECONDS)} 안에 격파`
                      : `디펜스 · ${minutes(BATTLE_SECONDS)} 버티기`}
                </span>
              )}
              {entry.kind === 'invest' && (
                // 회의 뒤 전투의 세기와 오른 이유 (#594).
                <span className="stage-level" data-testid="stage-level">
                  세기 {entry.level}
                  {levelWhy(company.invest?.outcome?.battle?.levelParts)}
                </span>
              )}
              {/* 메인 스테이지의 출전 화면에는 사장냥 뒷모습과 무기 칸을 두지 않는다 (681번). */}
              {!crowd &&
                (starter ? (
                  <CatPortrait code={starter.code} grade={starter.grade} />
                ) : (
                  <StagePortrait weapon={lobbyWeapon} />
                ))}
              {mode === 'assault' && <small>패닉셀·투매를 뚫고 전진!</small>}
              {!crowd && mode !== 'assault' && (
                <>
                  <div className="stage-mini-wall">
                    <span>♡</span> 멘탈벽
                  </div>
                  <p>
                    {spec?.boss
                      ? '불안을 막고 패닉셀 대장을 쓰러뜨리세요'
                      : '몰려오는 불안을 막아 멘탈벽을 지키세요'}
                  </p>
                  <small>
                    {spec
                      ? '누른 방향으로 발사 · 멘탈벽이 많이 남을수록 별이 많다'
                      : '누른 방향으로 발사 · 하루 한 번 다이아를 받는다'}
                  </small>
                </>
              )}
            </div>
            {!crowd && (
              <EquippedWeapon
                weapon={lobbyWeapon}
                onChange={() => {
                  sfx.tap()
                  onChangeWeapon()
                }}
              />
            )}
            {apiError && (
              <p role="alert" className="stage-error">
                {apiError}
              </p>
            )}
            {crowd && <StageLobbyTeam company={company} team={team} onChange={setStageTeam} />}
            {/* 메인 스테이지의 출전 화면에는 적 범례를 두지 않는다 (681번). */}
            {!crowd && (
              <div className="stage-enemies">
                {(mode === 'assault'
                  ? [
                      { label: '시장가 매도', fill: '#5b8def' },
                      { label: '대량 매도', fill: '#2f5fbf' },
                      { label: '허매도', fill: '#a9c1f0' },
                    ]
                  : Object.values(COMMON_ENEMIES)
                ).map((e) => (
                  <span key={e.label}>
                    <i style={{ background: e.fill }} />
                    {e.label}
                  </span>
                ))}
              </div>
            )}
            <button
              type="button"
              disabled={busy}
              className="stage-primary"
              data-testid="mental-start"
              onClick={() => {
                sfx.stamp()
                haptic.medium()
                if (entry.kind === 'assault' || rosterTeam) {
                  // 고양이가 나오는 차례는 판마다 섞는다 (695번). 개발 서버의 확인 스크립트는 출전 칸의 차례로 고정할 수 있다.
                  const fixed =
                    import.meta.env.DEV &&
                    (window as { __mentalCatOrder?: boolean }).__mentalCatOrder
                  setStart(
                    stageLoadout(
                      company,
                      fixed ? team.companions : stageOrder(team.companions),
                      team.starter,
                    ),
                  )
                }
                setHero(heroOf(company))
              }}
            >
              {mode === 'assault' ? '돌파하러 가기' : spec ? '출발' : '멘탈 지키러 가기'}{' '}
              <span aria-hidden="true">▶</span>
            </button>
            <button
              type="button"
              className="stage-skip"
              data-testid="mental-skip"
              onClick={() => {
                sfx.tap()
                onDone()
              }}
            >
              돌아가기
            </button>
          </div>
        )}
        {outcome && (
          <div className="stage-summary">
            {tutorial && outcome.win ? (
              <FirstClear onComplete={() => setCelebrated(true)} />
            ) : mode === 'assault' ? (
              <AssaultResult
                outcome={outcome}
                battle={investBattle}
                sending={sending}
                stage={entry.kind === 'assault'}
                reward={reward}
              />
            ) : (
              <div className="stage-result-card" data-testid="mental-result">
                <span
                  className={`inline-block rounded-lg px-3 py-0.5 text-[13px] font-bold text-white ${outcome.win ? 'bg-teal' : 'bg-[#ff4f6d]'}`}
                >
                  {outcome.win
                    ? '멘탈 지켜냈다'
                    : outcome.reason === 'time'
                      ? '시간 초과'
                      : '멘탈 붕괴'}
                </span>
                <h2 className="mt-2 font-game text-[28px]">
                  {outcome.win
                    ? '멘탈 지켜냈다!'
                    : outcome.reason === 'time'
                      ? '보스를 못 쓰러뜨렸다…'
                      : '멘탈이 무너졌다…'}
                </h2>
                {outcome.wave && (
                  <p className="mt-1 text-[14px]" data-testid="mental-wave">
                    {outcome.win
                      ? `${outcome.wave.total}웨이브를 모두 물리쳤다`
                      : `웨이브 ${outcome.wave.at}/${outcome.wave.total}에서 무너졌다`}
                  </p>
                )}
                {spec && (
                  <p
                    className="mt-1 text-[30px] tracking-[4px]"
                    role="img"
                    aria-label={`별 ${outcome.stars}개`}
                    data-testid="mental-stars"
                    data-stars={outcome.stars}
                  >
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className={i < outcome.stars ? 'text-[#ffc83d]' : 'text-ink/20'}
                      >
                        ★
                      </span>
                    ))}
                  </p>
                )}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Stat label="레벨" value={picked.length} />
                  <Stat label="물리친 적" value={outcome.kills} />
                  <Stat label="남은 멘탈" value={outcome.mentalLeft} />
                </div>
                <p className="mt-3 text-[14px]" data-testid="mental-reward">
                  {sending
                    ? '보상을 받는 중…'
                    : investBattle && investBattle.after != null
                      ? `회의 손익 ${signedMoney(investBattle.before)} → ${signedMoney(investBattle.after)}`
                      : !reward
                        ? ''
                        : reward.capital > 0 || reward.diamonds > 0
                          ? rewardText(reward)
                          : spec && !outcome.win
                            ? '깨면 자본을, 별을 처음 얻으면 다이아를 받는다.'
                            : '이번에 더 받을 보상은 없다.'}
                </p>
              </div>
            )}
            {(!tutorial || !outcome.win || reportError) && (
              <button
                type="button"
                disabled={sending || busy || (!saved && !reportError)}
                onClick={() => {
                  sfx.stamp()
                  haptic.medium()
                  if (reportError) void save()
                  else if (tutorial && !outcome.win) {
                    setPicked([])
                    setSaved(false)
                    setCelebrated(false)
                    setOutcome(null)
                  } else onDone()
                }}
                className="stage-primary"
                data-testid="mental-done"
              >
                {sending
                  ? '저장 중…'
                  : reportError
                    ? '다시 저장하기'
                    : tutorial
                      ? '다시 도전 ▶'
                      : '돌아가기 ▶'}
              </button>
            )}
            {tutorial && outcome.win && sending && <p role="status">기록을 저장하는 중…</p>}
            {reportError && (
              <p className="stage-error" role="alert">
                {reportError}
              </p>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

const LEVEL_NAMES: Record<string, string> = {
  news: '기사',
  big: '크게',
  stage: '수련',
  building: '건물',
  year: '연차',
  quarter: '분기',
  upgrade: '강화',
}

/** 세기가 오른 이유 한 줄: " · 기사 +2 · 건물 +1". 없으면 빈칸. */
function levelWhy(parts: { code: string; plus: number }[] | undefined): string {
  if (!parts?.length) return ''
  return parts.map((p) => ` · ${LEVEL_NAMES[p.code] ?? p.code} +${p.plus}`).join('')
}

/** 스테이지·EX 한 판에서 받은 보상 (company.stages.lastResult, company.assaults.lastResult). */
type StageReward = { firstClear: boolean; capital: number; diamonds: number }

/** 받은 보상 한 줄: 자본과 다이아 가운데 받은 것만 적는다 (526번). */
function rewardText(reward: StageReward): string {
  const parts = [
    reward.capital > 0 ? `자본 +${money(reward.capital)}` : '',
    reward.diamonds > 0 ? `다이아 +${reward.diamonds.toLocaleString()}개` : '',
  ].filter(Boolean)
  return `${reward.firstClear ? '처음 깼다! ' : ''}${parts.join(' · ')}`
}

/**
 * 매도벽 돌파 결과 (#591, decisions.md 428번): 공격 판이 끝나면 돌파 결과만 크게 보인다. 배지·제목은 공격 판 문구, 별 셋을 크게, 숫자 칸은 부순
 * 매도벽·걸린 시간·주가, 가장 크게 회의 수익 배율과 회의 손익 전→후. 디펜스용 레벨·물리친 적·남은 멘탈은 보이지 않는다.
 */
function AssaultResult({
  outcome,
  battle,
  sending,
  stage,
  reward,
}: {
  outcome: Outcome
  battle: { before: number; after?: number | null } | null | undefined
  sending: boolean
  /** 매도벽 돌파 스테이지(주 게임, #698): 회의 손익 대신 스테이지 보상(다이아, 697번)을 보인다. */
  stage: boolean
  reward: StageReward | null
}) {
  const priceUp =
    outcome.priceStart > 0
      ? Math.round(((outcome.priceEnd - outcome.priceStart) / outcome.priceStart) * 1000) / 10
      : 0
  const mm = Math.floor(outcome.seconds / 60)
  const ss = String(Math.floor(outcome.seconds % 60)).padStart(2, '0')
  const bonusPercent = assaultBonusPercent(outcome.stars)
  return (
    <div className="stage-result-card" data-testid="mental-result" data-mode="assault">
      <span
        className={`inline-block rounded-lg px-3 py-0.5 text-[13px] font-bold text-white ${outcome.win ? 'bg-[#e8434f]' : 'bg-[#6b7a99]'}`}
      >
        {outcome.win ? '매도벽 돌파!' : outcome.reason === 'time' ? '시간 초과' : '멘탈 붕괴'}
      </span>
      <h2 className="mt-2 font-game text-[28px]">
        {outcome.win
          ? '매도벽 돌파!'
          : outcome.reason === 'time'
            ? assaultTimeoutText(outcome.wallsBroken, outcome.wallsTotal)
            : '멘탈이 무너졌다…'}
      </h2>
      <p
        className="mt-1 text-[44px] leading-none tracking-[6px]"
        role="img"
        aria-label={`별 ${outcome.stars}개`}
        data-testid="mental-stars"
        data-stars={outcome.stars}
      >
        {[0, 1, 2].map((i) => (
          <span key={i} className={i < outcome.stars ? 'text-[#ffc83d]' : 'text-ink/20'}>
            ★
          </span>
        ))}
      </p>
      {stage ? (
        <p className="mt-2 text-[15px]" data-testid="mental-reward">
          {sending
            ? '보상을 받는 중…'
            : !reward
              ? ''
              : reward.capital > 0 || reward.diamonds > 0
                ? rewardText(reward)
                : outcome.win
                  ? '이번에 더 받을 보상은 없다.'
                  : '깨면 별에 따라 다이아 100~200개를 받는다.'}
        </p>
      ) : (
        <p
          className="mt-2 font-game text-[34px] leading-none text-[#e8434f]"
          data-testid="assault-mult"
        >
          추가 수익 +{bonusPercent}%
        </p>
      )}
      {outcome.win && !stage ? (
        <button
          type="button"
          className="mt-2 rounded-xl bg-[#ffc83d] px-4 py-2 font-game text-[16px] text-ink shadow"
          data-testid="assault-ad-bonus"
        >
          ▶ 광고 보고 추가 수익 +{ASSAULT_AD_BONUS}%
        </button>
      ) : null}
      <p className="mt-2" data-testid={stage ? undefined : 'mental-reward'} hidden={stage}>
        {sending ? (
          <span className="text-[14px]">회의 손익을 바꾸는 중…</span>
        ) : battle && battle.after != null ? (
          <span className="block">
            <span className="block text-[13px] text-muted">회의 손익</span>
            <span className="font-game text-[22px]">
              {signedMoney(battle.before)} →{' '}
              <b className={battle.after >= 0 ? 'text-[#e8434f]' : 'text-[#3a86ff]'}>
                {signedMoney(battle.after)}
              </b>
            </span>
          </span>
        ) : null}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2" data-testid="assault-stats">
        <Stat label="부순 매도벽" value={`${outcome.wallsBroken}/${outcome.wallsTotal}`} />
        <Stat label="걸린 시간" value={`${mm}:${ss}`} />
        <Stat
          label={stage ? '주가 상승' : '추가 수익률'}
          value={`${priceUp >= 0 ? '+' : ''}${priceUp}%`}
        />
      </div>
    </div>
  )
}

/**
 * 출전 화면의 든 무기 (#564): 무기 고르기·뽑기·합치기는 메인의 고양이 탭(CatGear·IdleGacha, 530번)에서 한다. 여기서는 든 무기만 작게
 * 보이고, 바꾸려면 출전 화면을 닫고 고양이 탭의 사장냥 장비를 연다.
 */
function EquippedWeapon({ weapon, onChange }: { weapon: Weapon; onChange: () => void }) {
  return (
    <div className="stage-equipped" data-testid="stage-weapon" data-kind={weapon.kind}>
      <GunSprite kind={weapon.kind} grade={weapon.grade} width={64} />
      <span className="min-w-0 flex-1 text-left">
        <b className="block font-game text-[15px] font-normal">
          {weapon.name}{' '}
          <span
            className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${GRADE_BADGE[weapon.grade]}`}
          >
            {weapon.gradeName}
          </span>
        </b>
        <span className="block text-[11px] text-muted">
          {FIRE_STYLE_NAMES[weapon.kind]} · {WEAPON_EFFECTS[weapon.kind].name} · 강점{' '}
          {WEAPON_TRAITS[weapon.kind].strength}
        </span>
      </span>
      <button
        type="button"
        className="stage-weapon-change"
        data-testid="stage-weapon-change"
        onClick={onChange}
      >
        무기 바꾸기
      </button>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="stage-stat">
      <span className="block text-[12px] text-muted">{label}</span>
      <b className="block font-game text-[26px] font-normal">{value}</b>
    </div>
  )
}

const CARD_ROLES: Record<Card['code'], string> = {
  atk: '공격',
  spd: '연사',
  cat: '동료',
  'cat-magic': '동료 마법',
  'cat-up': '동료 마법',
  'cat-skill': '고양이 강화',
  barrage: '사장냥 스킬',
  rally: '사장냥 스킬',
  fortify: '사장냥 스킬',
  limitUp: '사장냥 스킬',
  stopLoss: '사장냥 스킬',
  averaging: '사장냥 스킬',
  water: '물 마법',
  meteor: '메테오',
  lightning: '번개 마법',
  earth: '충차',
}

const cardGroup = (card: Card) => (card.cat ? `${card.code}:${card.cat.code}` : card.code)

const GRADE_ORDER: Record<Card['grade'], number> = { N: 0, R: 1, SR: 2, UR: 3 }

/** 카드 한 장의 앞뒤 (393번): 뒷면 → 떨리며 빛이 샘 → 옆으로 누움 → 앞면. */
type Face = 'back' | 'tease' | 'turn' | 'front'

/** 반짝이 수: 희귀 8, 영웅 10, 전설 14. 일반은 없다. */
const SPARKLES: Record<Card['grade'], number> = { N: 0, R: 8, SR: 10, UR: 14 }

/**
 * 카드 석 장 고르기 (330·393·420번): 석 장이 뒷면으로 쿵 깔리고(화면 흔들림은 408번에서 뺐다), 왼쪽부터 한 장씩 떨리며 빛이 새다가 뒤집힌다. 펼치는 빠르기는 모든
 * 등급이 같고(420번), 펼친 순간의 연출만 등급이 높을수록 세다: 일반은 가볍게 탁, 희귀는 파란 빛과 반짝이, 영웅은 보라 빛기둥·화면 번쩍·진동, 전설은
 * 화면이 잠깐 어두워졌다가 금빛 폭발·빛줄기·큰 소리. 뒷면 테두리가 등급을 살짝 흘린다(높을수록 미리 빛난다). 다 펼친 뒤에만 고르고, 그 전에 누르면 남은 카드를 한 번에 펼친다. 움직임 줄이기면
 * 처음부터 앞면이다. 고르면 그 카드가 번쩍 커지며 날아가고 나머지는 가라앉은 뒤 onPick. 순서와 시각은 cardReveal.ts.
 * 다 펼친 뒤 AUTO_PICK_MS(5초) 안에 고르지 않으면 autoPickIndex의 카드를 저절로 고른다(#566). 그 카드는 미리 빛나고 남은 시간이 막대로 줄어든다.
 * 일시정지(paused)나 앱이 뒤로 간 동안은 세지 않는다.
 */
function CardPick({
  title,
  sub,
  levels,
  skills,
  skillCodes,
  catMagic,
  opening,
  paused,
  onPick,
}: {
  title: string
  sub: string
  levels: Parameters<typeof pickCards>[0]
  /** 스테이지 (667번): 사장냥의 스킬 카드와 고양이 카드가 섞여 나온다. */
  skills: boolean
  /** 나올 수 있는 사장냥 스킬 카드 (676번). 없으면 여섯 모두. */
  skillCodes?: Parameters<typeof pickCards>[3]
  /** 디펜스 스테이지 (678번): 마법은 출전한 고양이의 것이라 사장냥의 마법 카드가 나오지 않는다. */
  catMagic: boolean
  opening: boolean
  paused: boolean
  onPick: (card: Card) => void
}) {
  const manual = useTutorial((s) => s.active)
  const [cards] = useState(() => {
    // 확인 스크립트(개발 서버)가 스테이지의 카드를 정해 둘 수 있다 (667번, scripts/stageCardCheck.mjs).
    const forced = import.meta.env.DEV
      ? (window as { __mentalCards?: string[] }).__mentalCards
      : undefined
    if (forced && skills) {
      return forced.flatMap((code) => {
        if (code === 'cat') return stageCatCard(levels) ?? []
        if (code === 'cat-skill') {
          const [target] = stageSkillTargets(levels)
          return target === undefined ? [] : stageSkillCard(levels, target)
        }
        if (code === 'cat-up') return mateMagicUpCard()
        return skillCard(code as Parameters<typeof skillCard>[0])
      })
    }
    return pickCards(levels, Math.random, skills, skillCodes, catMagic, opening)
  })
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const plan = useMemo(() => revealPlan(cards.map((c) => c.grade)), [cards])
  const [faces, setFaces] = useState<Face[]>(() => cards.map(() => (reduced ? 'front' : 'back')))
  const facesNow = useRef(faces)
  const [ready, setReady] = useState(reduced)
  const readyNow = useRef(reduced)
  const [dim, setDim] = useState(false)
  const [chosen, setChosen] = useState<Card | null>(null)
  const auto = useMemo(() => autoPickIndex(cards, catMagic), [cards, catMagic])
  const [autoLeft, setAutoLeft] = useState(AUTO_PICK_MS)
  const root = useRef<HTMLDivElement>(null)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const later = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms))
  }
  const clearTimers = () => {
    for (const t of timers.current) clearTimeout(t)
    timers.current = []
  }
  const setFace = (i: number, face: Face) => {
    facesNow.current = facesNow.current.map((f, j) => (j === i ? face : f))
    setFaces(facesNow.current)
  }
  const makeReady = () => {
    readyNow.current = true
    setReady(true)
  }

  /** 앞면이 보이는 순간의 소리·진동·화면 연출. 카드 둘레의 빛·반짝이·빛기둥·빛줄기는 CSS(stage.css)가 그린다. */
  const revealFx = (grade: Card['grade'], el: Element | null | undefined) => {
    const fx = useFx.getState()
    if (grade === 'N') {
      sfx.cardFlip()
      haptic.light()
    } else if (grade === 'R') {
      sfx.cardRare()
      haptic.light()
    } else if (grade === 'SR') {
      sfx.cardEpic()
      haptic.heavy()
      fx.flashScreen('rgba(190,140,255,0.42)')
    } else {
      sfx.cardLegend()
      haptic.burst()
      fx.flashScreen('rgba(255,216,110,0.6)')
      fx.burstAt(el, 'coins')
      fx.burstAt(el, 'sparks')
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: 카드는 처음 한 번 정해지고 펼치는 순서도 한 번만 돈다.
  useEffect(() => {
    if (reduced) {
      sfx.levelUp()
      haptic.medium()
      return
    }
    sfx.cardDeal()
    haptic.medium()
    plan.steps.forEach((step, i) => {
      const grade = cards[i].grade
      later(step.tease, () => {
        setFace(i, 'tease')
        sfx.cardTease(REVEAL_TIMING[grade].tease)
      })
      later(step.turn, () => setFace(i, 'turn'))
      later(step.face, () => {
        setFace(i, 'front')
        revealFx(grade, buttons.current[i])
        // 전설은 앞면이 보인 뒤에 화면이 잠깐 어두워진다 (420번): 뜸에서 미리 알리지 않는다. 다음 카드를 늦추지 않는다.
        if (grade === 'UR') setDim(true)
      })
      if (grade === 'UR') later(step.face + 350, () => setDim(false))
    })
    later(plan.ready, makeReady)
    return clearTimers
  }, [])

  /** 다 펼치기 전에 누르면 남은 카드를 한 번에 펼친다. 연출은 남은 것 가운데 가장 높은 등급 것을 한 번만. */
  const skip = () => {
    if (readyNow.current || facesNow.current.every((f) => f === 'front')) return
    clearTimers()
    const pending = cards.filter((_, i) => facesNow.current[i] !== 'front')
    const top = topGrade(pending.map((c) => c.grade))
    const at = cards.findIndex((c, i) => facesNow.current[i] !== 'front' && c.grade === top)
    facesNow.current = cards.map(() => 'front')
    setFaces(facesNow.current)
    setDim(false)
    revealFx(top, buttons.current[at])
    later(READY_GAP_MS, makeReady)
  }

  const pick = (c: Card, el: HTMLElement) => {
    if (chosen) return
    if (!readyNow.current) {
      skip()
      return
    }
    setChosen(c)
    sfx.cardPick()
    haptic.heavy()
    const fx = useFx.getState()
    fx.burstAt(el, 'sparks')
    if (!reduced) {
      fx.flashScreen('rgba(255,240,190,0.4)')
    }
    later(reduced ? 0 : 380, () => onPick(c))
  }

  const autoPick = useEffectEvent(() => {
    const el = buttons.current[auto]
    if (el) pick(cards[auto], el)
  })
  // 자동 선택 시계: 고를 수 있는 동안만 0.1초씩 센다. 멈춤·앱이 뒤로 간 동안(document.hidden)은 그대로 둔다.
  useEffect(() => {
    if (!ready || chosen || paused || manual) return
    const id = setInterval(() => {
      if (document.hidden) return
      setAutoLeft((left) => Math.max(0, left - 100))
    }, 100)
    return () => clearInterval(id)
  }, [ready, chosen, paused, manual])
  useEffect(() => {
    if (!manual && ready && !chosen && autoLeft <= 0) autoPick()
  }, [ready, chosen, autoLeft, manual])

  return (
    <>
      {!ready && (
        <div
          className="stage-card-catcher"
          data-dim={dim}
          aria-hidden="true"
          onPointerDown={skip}
        />
      )}
      <div
        ref={root}
        className="stage-cards"
        data-testid="mental-cards"
        data-revealed={ready}
        onPointerDown={() => {
          if (!readyNow.current) skip()
        }}
      >
        <header className="stage-card-heading">
          <span className="stage-card-crown" aria-hidden="true">
            ✦
          </span>
          <p className="stage-card-eyebrow">MENTAL UPGRADE</p>
          <h3 className="stage-card-title">{title}</h3>
          <p className="stage-card-subtitle" aria-live="polite">
            {ready ? sub : '카드를 펼치는 중 · 누르면 바로 펼쳐요'}
          </p>
          <span className="stage-card-count">세 가지 가능성 · 단 한 장의 선택</span>
        </header>
        <div className="stage-card-options">
          {cards.map((c, i) => {
            const face = faces[i]
            const shown = face === 'front'
            return (
              <div
                key={`${c.code}-${c.grade}`}
                className="stage-card-slot"
                data-grade={c.grade}
                data-face={face}
                data-chosen={chosen === c}
                data-auto={ready && !chosen && i === auto}
                style={
                  {
                    '--card-accent': c.color,
                    '--deal-delay': `${i * 70}ms`,
                    '--tease-ms': `${REVEAL_TIMING[c.grade].tease}ms`,
                    '--turn-ms': `${REVEAL_TIMING[c.grade].turn}ms`,
                  } as CSSProperties
                }
              >
                {shown && !reduced && c.grade !== 'N' && (
                  <>
                    <span className="stage-card-fx" aria-hidden="true">
                      <span className="stage-card-glow" />
                      {c.grade === 'SR' && <span className="stage-card-pillar" />}
                      {c.grade === 'UR' && <span className="stage-card-rays" />}
                    </span>
                    <span className="stage-card-fx is-front" aria-hidden="true">
                      {c.grade === 'UR' && <span className="stage-card-ring" />}
                      {Array.from({ length: SPARKLES[c.grade] }, (_, k) => (
                        <i
                          // biome-ignore lint/suspicious/noArrayIndexKey: 반짝이는 자리만 다르고 늘 같은 수다.
                          key={k}
                          style={
                            {
                              '--a': `${(360 / SPARKLES[c.grade]) * k + (k % 2) * 14}deg`,
                              '--d': `${54 + (k % 3) * 18}px`,
                              animationDelay: `${(k % 4) * 40}ms`,
                            } as CSSProperties
                          }
                        />
                      ))}
                    </span>
                  </>
                )}
                {chosen === c && !reduced && (
                  <span className="stage-card-fx is-front" aria-hidden="true">
                    <span className="stage-card-ring is-pick" />
                  </span>
                )}
                <button
                  ref={(el) => {
                    buttons.current[i] = el
                  }}
                  type="button"
                  disabled={chosen !== null}
                  aria-disabled={!ready}
                  aria-label={shown ? undefined : `${i + 1}번째 카드 · 아직 뒤집혀 있음`}
                  data-card={c.code}
                  data-grade={c.grade}
                  data-face={face}
                  data-chosen={chosen === c}
                  aria-pressed={chosen === c}
                  onClick={(ev) => pick(c, ev.currentTarget)}
                  className={`stage-card-option ${
                    chosen === c ? 'animate-mental-card-pick' : chosen ? 'is-passed' : ''
                  }`}
                >
                  <span className="stage-card-back" aria-hidden="true">
                    <span className="stage-card-back-emblem">✦</span>
                  </span>
                  <span className="stage-card-icon" aria-hidden="true">
                    <StageSkillIcon card={c} />
                  </span>
                  <span className="stage-card-copy">
                    <span className="stage-card-meta">
                      <span>
                        {GRADE_NAMES[c.grade]} · {CARD_ROLES[c.code]}
                      </span>
                      <span aria-hidden="true">✦ {String(i + 1).padStart(2, '0')}</span>
                    </span>
                    <span className="stage-card-name">{c.name}</span>
                    {c.level && (
                      <span className="stage-card-level" data-testid="card-level">
                        {c.code === 'cat-skill'
                          ? // 고양이 강화 (717번)는 레벨 숫자 대신 별로 적는다.
                            `${starText(c.level.from)} → ${starText(c.level.to)}`
                          : c.level.from === 0
                            ? `새 마법 · Lv.${c.level.to}`
                            : `Lv.${c.level.from} → Lv.${c.level.to}`}
                      </span>
                    )}
                    {c.awakening && (
                      <span className="stage-card-level" data-testid="card-awakening">
                        마법 고양이 +{c.awakening.to - c.awakening.from}
                      </span>
                    )}
                    {c.mates && (
                      <span className="stage-card-level" data-testid="card-mates">
                        고양이 +{c.mates.to - c.mates.from}
                      </span>
                    )}
                  </span>
                  <span className="stage-card-effect">
                    <span aria-hidden="true">＋</span>
                    {c.effect}
                  </span>
                  <span className="stage-card-select" aria-hidden="true">
                    {chosen === c ? '✓ 선택 완료' : '선택 ›'}
                  </span>
                </button>
              </div>
            )
          })}
        </div>
        {ready && !chosen && manual ? (
          <p className="stage-card-manual" data-testid="card-manual">
            카드를 직접 고를 때까지 전투는 멈춰 있어요
          </p>
        ) : ready && !chosen ? (
          <div className="stage-card-auto" data-testid="card-auto">
            <span
              className="stage-card-auto-bar"
              style={{ transform: `scaleX(${autoLeft / AUTO_PICK_MS})` }}
              aria-hidden="true"
            />
            <p className="stage-card-footnote">
              {Math.ceil(autoLeft / 1000)}초 뒤 「{cards[auto].name}」 자동 선택
            </p>
          </div>
        ) : (
          <p className="stage-card-footnote">선택 즉시 적용 · 이번 전투 동안 유지</p>
        )}
      </div>
    </>
  )
}

/**
 * 한 판: Phaser를 늦게 불러 컨테이너에 띄우고, 그 위에 멘탈(화면 하단)·레벨(왼쪽 세로)·시간(오른쪽 위)과 큰 알림을 그린다. 레벨이 오르면 전투 위에 카드 고르기가 뜬다. 오른쪽 위 Ⅱ로 언제든
 * 나갈 수 있다(345번): 전투를 멈추고 물은 뒤 나가면 보상 없이 돌아간다.
 */
function Battle({
  mode,
  mapStage,
  stage,
  assault,
  genre,
  hero,
  start,
  stageCards,
  cards,
  pauseRequest,
  onPick,
  onDone,
  onQuit,
}: {
  mode: BattleMode
  mapStage?: number
  stage?: StageSpec
  /** 공격 판(mode 'assault', decisions.md 413번)의 판: assaultSpec(level)을 useMemo로 한 번만 만들어 넘긴다(새 객체면 판이 다시 시작된다). */
  assault?: AssaultSpec
  genre: Genre
  hero: Hero
  /** 처음 수치. 매도벽 돌파 스테이지는 데려온 고양이를 실어 둔다 (669번, idle/stageTeam.ts). 없으면 사장냥의 총만. */
  start?: Loadout
  /** 스테이지의 카드 (667·676번): 사장냥의 스킬 카드와 데려온 고양이의 카드가 나온다. */
  stageCards: boolean
  cards: Card[]
  pauseRequest: number
  onPick: (card: Card) => void
  onDone: (outcome: Outcome) => void
  /** 싸우다 나간다 (345번): 보상 없이 돌아간다. */
  onQuit: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const handle = useRef<BattleHandle | null>(null)
  const loadout = useRef(start ?? loadoutOf(hero.weapon, hero.upgrades))
  const deployedCats = start?.stageCats?.slice(0, loadout.current.mates) ?? []
  const upgrades = cards.filter((card) => !(card.code === 'cat' && card.cat))
  const [hud, setHud] = useState<Hud | null>(null)
  const [gains, setGains] = useState<WallGain[]>([])
  const gainId = useRef(0)
  const priceTarget = useRef<HTMLElement>(null)
  const displayPrice = hud?.assault ? shownPrice(hud.assault.price, gains) : 0
  const [banner, setBanner] = useState<{ text: string; color: string; id: number } | null>(null)
  const [hurt, setHurt] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [levelUp, setLevelUp] = useState<number | null>(null)
  /** 벽마다 카드를 고르는 스테이지 (671번)에서 다음에 설 벽. */
  const nextWall = hud?.assault ? assault?.walls[hud.assault.wallsBroken] : undefined
  const [asking, setAsking] = useState(false)
  const [speed, setSpeed] = useState<GameSpeed>(loadGameSpeed)

  const togglePause = useEffectEvent(() => {
    handle.current?.setPaused(!asking)
    setAsking(!asking)
  })
  useEffect(() => {
    if (pauseRequest > 0) togglePause()
  }, [pauseRequest])

  // biome-ignore lint/correctness/useExhaustiveDependencies: 재시도 횟수가 바뀌면 실패한 전장 로더를 새로 만든다.
  useEffect(() => {
    setLoading(true)
    setLoadError(null)
    setGains([])
    const el = host.current
    if (!el) {
      return
    }
    let cancelled = false
    let bannerId = 0
    void import('./battle')
      .then(({ startBattle }) => {
        if (cancelled) {
          return
        }
        handle.current = startBattle(el, {
          mapStage,
          speed: loadGameSpeed(),
          // 스테이지의 1배는 메인 화면의 자동 전투와 같은 빠르기다 (683번). 그 위에 1.5배·2배를 건다.
          speedBase: IDLE_GAME_SPEED,
          mode,
          stage,
          assault,
          genre,
          hero,
          loadout: loadout.current,
          onReady: () => setLoading(false),
          onError: (message) => {
            setLoading(false)
            setLoadError(message)
          },
          onHud: setHud,
          onWallGain: (amount, start) => {
            const gain = { id: ++gainId.current, amount, start }
            setGains((queue) => queueWallGain(queue, gain))
          },
          onBanner: (text, color) => setBanner({ text, color, id: ++bannerId }),
          onHurt: () => {
            setHurt(true)
            haptic.light()
            setTimeout(() => setHurt(false), 80)
          },
          onLevelUp: setLevelUp,
          onDone,
        })
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false)
          setLoadError('전장을 불러오지 못했어요. 다시 시도해주세요.')
        }
      })
    return () => {
      cancelled = true
      handle.current?.stop()
      handle.current = null
    }
  }, [mode, mapStage, stage, assault, genre, hero, onDone, attempt])

  return (
    <>
      <div ref={host} className="absolute inset-0" data-testid="battle-canvas" />
      {loadError && (
        <div className="stage-overlay">
          <div className="stage-result-card">
            <p role="alert">{loadError}</p>
            <button
              type="button"
              className="stage-primary"
              onClick={() => setAttempt((n) => n + 1)}
            >
              다시 불러오기
            </button>
            <button type="button" className="stage-skip" onClick={onQuit}>
              이번에는 쉬어가기
            </button>
          </div>
        </div>
      )}
      {loading && (
        <p className="absolute inset-0 grid place-items-center font-game text-[18px] text-ink">
          전장을 여는 중…
        </p>
      )}
      <div
        className="pointer-events-none absolute inset-0 transition-shadow"
        style={{ boxShadow: hurt ? 'inset 0 0 120px 40px rgba(255,79,109,0.55)' : 'none' }}
      />
      {hud && !loadError && (
        <>
          {/* 공격 판은 주가와 조작을 상단 한 줄에, 멘탈과 레벨은 하단에 모아 전장을 비운다. */}
          <div
            className={`battle-hud${hud.assault ? ' battle-hud-assault' : ''}`}
            data-testid="battle-hud"
          >
            <div className="battle-corner">
              {hud.segment && !hud.assault && (
                <b className="battle-segment" data-testid="battle-segment">
                  {hud.boss ? '보스' : `구간 ${hud.segment.at}/${hud.segment.total}`}
                </b>
              )}
              {hud.assault && (
                <div className="battle-price" data-testid="battle-price">
                  <span className="battle-price-name" title={hud.assault.name}>
                    {hud.assault.name}
                  </span>
                  <em
                    key={displayPrice}
                    ref={priceTarget}
                    className="battle-price-up"
                    data-testid="battle-price-up"
                    role="status"
                    aria-label={`${hud.assault.name} 주가 상승률 ${priceRise(displayPrice, hud.assault.start)}`}
                  >
                    {displayPrice > hud.assault.start ? '▲' : ''}
                    {priceRise(displayPrice, hud.assault.start)}
                  </em>
                </div>
              )}
              {hud.wave ? (
                // 웨이브 판 (690번): 남은 시간 대신 지금 웨이브를 보인다.
                <b className="battle-segment" data-testid="battle-wave">
                  {hud.boss ? '보스 · ' : ''}웨이브 {hud.wave.at}/{hud.wave.total}
                </b>
              ) : (
                <time data-testid="battle-timer">
                  {Math.floor(hud.secondsLeft / 60)}:{String(hud.secondsLeft % 60).padStart(2, '0')}
                </time>
              )}
              <button
                type="button"
                aria-label={`전투 배속 ${speed}배, 눌러서 바꾸기`}
                className="battle-pause battle-speed"
                data-testid="battle-speed"
                data-speed={speed}
                onClick={() => {
                  sfx.tap()
                  const next = nextGameSpeed(speed)
                  setSpeed(next)
                  saveGameSpeed(next)
                  handle.current?.setSpeed(next)
                }}
              >
                {speed}x
              </button>
              <button
                type="button"
                aria-label="전투 일시정지"
                className="battle-pause"
                data-testid="mental-quit"
                onClick={() => {
                  sfx.tap()
                  handle.current?.setPaused(true)
                  setAsking(true)
                }}
              >
                Ⅱ
              </button>
            </div>
            {hud.boss && (
              <div
                // 공격 판은 체력 막대를 큰손 바로 아래에 그린다(457번, battle.ts drawBossBar). 위 HUD에는 읽어 주는 막대만 남긴다.
                className={hud.assault ? 'sr-only' : 'battle-boss'}
                data-testid="battle-boss"
              >
                <b>{hud.boss.name}</b>
                <div
                  className="battle-boss-health"
                  role="progressbar"
                  aria-label={`${hud.boss.name} 체력`}
                  aria-valuenow={Math.round(hud.boss.hp * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <i style={{ width: `${hud.boss.hp * 100}%` }} />
                </div>
              </div>
            )}
            {!hud.assault && (
              <div className="battle-level" data-testid="battle-level">
                <b>
                  <small>Lv.</small>
                  {hud.level}
                </b>
                <div
                  className="battle-xp"
                  role="progressbar"
                  aria-label="다음 레벨 경험치"
                  aria-valuenow={Math.round(hud.xp * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <i style={{ height: `${hud.xp * 100}%` }} />
                </div>
                <span>
                  <small>처치</small>
                  <b>{hud.kills}</b>
                </span>
              </div>
            )}
          </div>
          {gains[0] && (
            <WallGainFlight
              key={gains[0].id}
              gain={gains[0]}
              target={priceTarget}
              paused={asking || levelUp !== null}
              onDone={() => setGains((queue) => queue.slice(1))}
            />
          )}
          <div
            className={`battle-footer${hud.wallTop !== undefined ? ' battle-wall-overlay' : hud.assault ? ' battle-footer-assault' : ''}`}
            style={hud.wallTop !== undefined ? { top: hud.wallTop + 6 } : undefined}
            data-testid="battle-footer"
          >
            {hud.wallTop !== undefined ? (
              <div className="battle-wall-value" data-testid="battle-wall">
                <meter
                  className="sr-only"
                  aria-label="멘탈벽 내구도"
                  min={0}
                  max={hud.maxMental}
                  value={hud.mental}
                />
                <strong aria-hidden="true">
                  {hud.mental} / {hud.maxMental}
                </strong>
              </div>
            ) : (
              <div className="battle-wall" data-testid="battle-wall">
                {hud.assault && (
                  <span className="battle-level-inline" title={`레벨 ${hud.level}`}>
                    Lv.{hud.level}
                  </span>
                )}
                <span className="battle-wall-label">
                  <span aria-hidden="true">♥</span> {hud.assault ? '멘탈' : '멘탈벽'}
                </span>
                <div
                  className="battle-health"
                  role="progressbar"
                  aria-label={hud.assault ? '멘탈' : '멘탈벽 내구도'}
                  aria-valuenow={hud.mental}
                  aria-valuemin={0}
                  aria-valuemax={hud.maxMental}
                >
                  <i style={{ width: `${(hud.mental / hud.maxMental) * 100}%` }} />
                  <strong>
                    {hud.mental} / {hud.maxMental}
                  </strong>
                </div>
              </div>
            )}
            {!hud.assault && (
              <div className="battle-cards">
                {deployedCats.map((cat) => (
                  <span key={cat.code} role="img" aria-label={`${cat.name} 출전`} title={cat.name}>
                    <CatPortrait code={cat.code} grade={cat.grade} />
                  </span>
                ))}
                {[...new Set(upgrades.map(cardGroup))].map((key) => {
                  const same = upgrades.filter((c) => cardGroup(c) === key)
                  const top = same.reduce((a, b) =>
                    GRADE_ORDER[b.grade] >= GRADE_ORDER[a.grade] ? b : a,
                  )
                  // 마법은 고른 수가 곧 레벨이다(392번). 고양이 카드는 함께 싸우는 고양이 수(393번).
                  const label =
                    top.code === 'cat'
                      ? `함께 싸우는 고양이 ${same.length}마리`
                      : top.code === 'cat-magic'
                        ? `마법을 쓰는 고양이 ${same.length}마리`
                        : top.code === 'cat-skill' && top.level
                          ? `${top.name} ${starText(top.level.to)}`
                          : top.level
                            ? `${top.name} Lv.${top.level.to}`
                            : `${top.name} ${same.length}장`
                  return (
                    <span
                      key={key}
                      data-grade={top.grade}
                      title={label}
                      role="img"
                      aria-label={label}
                    >
                      <StageSkillIcon card={top} />
                      <small>
                        {top.code === 'cat-skill' && top.level
                          ? `★${top.level.to}`
                          : (top.level?.to ?? same.length)}
                      </small>
                    </span>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}
      {banner && (
        <p
          key={banner.id}
          className="stage-banner animate-mental-banner"
          style={{ background: banner.color }}
          aria-live="polite"
        >
          {banner.text}
        </p>
      )}
      {asking && (
        <div
          className="stage-overlay stage-pause-overlay"
          role="alertdialog"
          aria-modal="true"
          aria-label="전투 나가기"
          data-testid="mental-quit-ask"
        >
          <div className="stage-result-card">
            <h3 className="font-game text-[24px]">잠깐 쉬어가요</h3>
            <p className="mt-1 text-[14px] text-muted">
              나가면 이번 판은 기록되지 않습니다. 물리친 적과 고른 카드도 남지 않습니다.
            </p>
            <div className="mt-4 grid gap-2">
              <button
                type="button"
                onClick={() => {
                  sfx.stamp()
                  haptic.medium()
                  setAsking(false)
                  handle.current?.setPaused(false)
                }}
                className="stage-primary"
                data-testid="mental-quit-no"
              >
                {mode === 'assault' ? '계속 오르기 ▶' : '계속 지키기 ▶'}
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.tap()
                  onQuit()
                }}
                className="stage-skip"
                data-testid="mental-quit-yes"
              >
                전투 마치기 · 강화 없음
              </button>
            </div>
          </div>
        </div>
      )}
      {levelUp !== null && hud && (
        <div className="stage-overlay stage-card-overlay" data-testid="mental-levelup">
          <CardPick
            key={levelUp}
            title={
              levelUp === 1
                ? '오늘의 마음가짐'
                : nextWall && hud.assault
                  ? `매도벽 ${hud.assault.wallsBroken}개 돌파! 카드 한 장`
                  : `한층 더 단단하게 · Lv. ${levelUp}`
            }
            sub={
              // 벽마다 끊는 스테이지 (671번): 다음 벽이 어떤 벽인지 알리고 그에 맞춰 고르게 한다.
              nextWall
                ? `다음 벽: ${wallBrief(nextWall)}${levelUp === 1 ? ' · 벽을 부술 때마다 또 고릅니다' : ''}`
                : levelUp === 1
                  ? '한 장을 고르세요. 레벨이 오를 때마다 또 고릅니다'
                  : '카드 한 장을 더 쌓으세요'
            }
            levels={loadout.current}
            skills={stageCards}
            // 이미 도는 스킬은 다시 내지 않는다 (683번): 켜진 불장 위에 불장 카드가 또 뜨지 않는다.
            skillCodes={(mode === 'assault' ? SKILL_CODES : DEFENSE_SKILL_CODES).filter(
              (code) => !loadout.current.heroBenched && !hud.skills.includes(code),
            )}
            catMagic={stageCards && mode !== 'assault'}
            opening={levelUp === 1}
            paused={asking}
            onPick={(card) => {
              loadout.current = applyCard(loadout.current, card)
              onPick(card)
              setLevelUp(null)
              handle.current?.applyLoadout(loadout.current)
              // 사장냥의 스킬 카드 (667번): 고르면 그 스킬이 1분 동안 켜진다.
              if (isSkillCard(card.code)) handle.current?.castActive(card.code)
            }}
          />
        </div>
      )}
    </>
  )
}

/** 종목 회의 뒤 디펜스의 판 (414번): 세기 1이면 1스테이지, 세기마다 두 스테이지씩 단단해진다. 챕터 끝(보스) 판은 한 칸 앞으로. */
function investStage(level: number, perChapter = 10): number {
  const n = Math.max(1, level * 2 - 1)
  return n % perChapter === 0 ? n - 1 : n
}

/** 초를 "3분", "1분 30초"로. */
function minutes(seconds: number): string {
  const rest = seconds % 60
  return rest ? `${Math.floor(seconds / 60)}분 ${rest}초` : `${seconds / 60}분`
}

function signedMoney(amount: number): string {
  return `${amount >= 0 ? '+' : '−'}${money(Math.abs(amount))}`
}
