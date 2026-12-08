import type { IdleAttackKind } from '@web/features/raising/idleContacts'
import Phaser from 'phaser'
import { haptic } from '../fx/haptics'
import { sfx } from '../fx/sound'
import {
  ACTIVE_BANNERS,
  ACTIVES,
  type ActiveCode,
  averagingMult,
  BOOST,
  type BoostCode,
  CARD_SECONDS,
  type SkillCode,
  stopLossDamage,
} from './actives'
import {
  type BattleMode,
  BOSS,
  bossSummonSeconds,
  DEFENSE_BOSS_SECONDS,
  defenseStars,
  formation,
  numberedStageScale,
  PER_CHAPTER,
  SCROLL_SECONDS,
  SEGMENTS,
  STAGE_RAMP,
  type StageSpec,
  stageSpec,
  stars,
  TRICKLE_SECONDS,
} from './advance'
import {
  ARENA_FRAME,
  ARENA_MAPS,
  ARENA_SHEETS,
  arenaMap,
  classicWall,
  type StageRoster,
  stageArenaMap,
} from './arenaMaps'
import {
  auroraEdge,
  auroraFold,
  bakeCatBody,
  bakeCatGun,
  bakeEnemies,
  bakeHero,
  bakeMagic,
  bakeMates,
  bakeOrders,
  bakeSkillMarks,
  bakeStage,
  bakeWallBoss,
  CELL_CRACKS,
  CELL_TEX,
  DPR,
  enemyKey,
  HERO_SIZE,
  hasStageMonster,
  mateKey,
  RAM_ART,
  SKILL_MARK,
  SKILL_MARK_COLORS,
  SKILL_MARK_RISE,
  sellWallTexture,
  skillMarkKey,
  spellKey,
  WALL_H,
  WALL_LABEL_STYLE,
  wallBossKey,
} from './art'
import {
  ASSAULT_BOSS,
  ASSAULT_MOTION,
  ASSAULT_SECONDS,
  type AssaultSpec,
  type AssaultWall,
  assaultPrice,
  assaultSpec,
  assaultStars,
  assaultTarget,
  assaultTimeoutText,
  cellShares,
  climbSpeed,
  IDLE_GAME_SPEED,
  IDLE_MOMENTUM_FADE,
  IDLE_MOMENTUM_RUN,
  IDLE_MOMENTUM_SCROLL,
  IDLE_ORDER_SPEED,
  IDLE_SELL_POWER,
  idleAssaultSpec,
  idleBreakPace,
  idleMomentum,
  MID_BOSS_NAME,
  pickFlow,
  rowHps,
  rushSpawnSeconds,
  spawnSeconds,
  swarmSize,
  wallBreakXp,
  wallCols,
  whaleSummonSeconds,
} from './assault'
import { STAGE_ASSETS } from './assets'
import wallBossSheet from './assets/wall-bosses.webp'
import { AIM_SPEED, aimEvery, BUY_PATTERN, buyAim, buyLaunch } from './buyPattern'
import {
  BUY_WALL,
  BuyLossNote,
  BuyWall,
  buyOrderX,
  idleBuyOrderDamage,
  noteX,
  pushedByCollapse,
} from './buyWall'
import { BuyWallFx } from './buyWallFx'
import {
  awakenedMateCount,
  BASE_LOADOUT,
  bulletStats,
  type Loadout,
  MAGICS,
  type MagicLevels,
  type MateGun,
  SPELLS,
  type Spell,
  xpToNext,
} from './cards'
import { CAT_GUN, catGunAim, catGunPose, catShotAngle, catShoulder } from './catGun'
import { CAT_SCALE, mateModel } from './catModels'
import { catRunFrame } from './catRun'
import {
  type CatNameplate,
  type CatTag,
  catAt,
  dressTag,
  HOLD_MS,
  HOLD_SLOP,
  makeTag,
  tagText,
} from './catTag'
import { CIRCUIT_BREAKER, CircuitBreaker } from './circuitBreaker'
import { CircuitBreakerFx } from './circuitBreakerFx'
import {
  CRIT_POOL,
  DAMAGE_FONT_PX,
  DAMAGE_POOL,
  DAMAGE_STYLE,
  type DamageKind,
  DamagePool,
  damageLabel,
  scatterOffset,
  wallNumberSpot,
} from './damageNumbers'
import {
  crossOrders,
  ENEMIES,
  type EnemyKind,
  isOrder,
  orderHp,
  orderShares,
  quantityOrder,
  UNITS,
  type UnitKind,
} from './enemies'
import { WALK_FRAMES, walkFrame } from './enemyWalk'
import { FRAME_CAP, frameGap } from './frameCap'
import { type GameSpeed, simScale } from './gameSpeed'
import { BATTLE_SECONDS, GENRES, type Genre, PACE, WAVE_SECONDS } from './genres'
import { drawGuardianBreath } from './guardianBreath'
import { BREATH_SECONDS, GuardianFlames } from './guardianFlames'
import { createGuardianJaw, poseGuardianJaw } from './guardianJaw'
import { DEFAULT_WEAPON, type Hero, type Weapon } from './hero'
import { BULLET_W, bulletHitbox } from './hitbox'
import { IDLE_PIERCE, IDLE_PIERCE_FLOOR, idlePierceHits, idlePierceReach } from './idlePierce'
import { IDLE_WALL_TOP, IdleWallQueueFx, idleWallLayout } from './idleWallQueue'
import {
  auroraNightStats,
  type EarthStats,
  earthStats,
  type Fall,
  type Flow,
  fallStats,
  fallTargets,
  flowStats,
  isFall,
  isFlow,
  type LightningStats,
  lightningPlan,
  lightningStats,
  MagicClock,
  magicTier,
  meteorFalloff,
  nearestTo,
  ramSpeed,
  siegeTarget,
  sweepHits,
  type WaterStats,
} from './magic'
import { inSight, MATE_LOOKS, mateFormation, spreadTargets } from './mates'
import { OrderBarrierQueue } from './orderBarrier'
import { OrderParry, PARRY_HALF_HEIGHT, PARRY_HEAL_RATIO } from './orderParry'
import { shareLabel } from './shares'
import {
  AURORA_CAST_SPEED,
  EXTRA_SPELLS,
  type ExtraSpell,
  isArrowSpell,
  isExtraSpell,
  SPELLBOOK,
} from './spellbook'
import { wallOffset } from './stageArt'
import { wallBoss } from './wallBoss'
import { type BossShot, bossAttackArt, bossShotMotion } from './wallBossAttack'
import { WallFlight } from './wallFlight'
import {
  IDLE_RAID,
  IDLE_RAID_BANNERS,
  type IdleRaidKind,
  idleRaidGap,
  idleRaidKind,
  PANIC_RUSH,
  panicRushGap,
  STAGE_WAVE,
  waveCrowd,
  waveCurve,
  waveKind,
  waveProgress,
  waveStream,
  waveStreamKind,
  waveStreamReward,
  waveXp,
} from './waves'
import {
  aimWithJitter,
  pierceOf,
  SHOT_WEIGHT,
  SLOW_FACTOR,
  SLOW_SECONDS,
  WEAPON_TRAITS,
  type WeaponKind,
  weaponDamage,
} from './weaponEffects'
import { BULLET_ART, BULLET_VISUAL_SCALE, GRADE_FIRE, gradeTint, sparkles } from './weaponVisuals'

/**
 * 멘탈 전투 한 판 (decisions.md 328번). Phaser 3 Arcade로 돈다: 탄·적은 풀에서 재사용하고, 도트 그림(art.ts)은 캔버스에 한 번 구워 둔다. 규칙은 화면
 * 규칙일 뿐이고(얼마나 세지는지는 서버가 정한다), 손맛(번쩍임·밀림·숫자·파편·흔들림·멈칫)이 이 파일의 절반이다. 이 모듈은 Phaser를 담고 있어 import()로 늦게
 * 부른다.
 */

export interface Hud {
  buyWall?: { hp: number; maxHp: number }
  /** 멘탈벽 그림의 윗변. 실제 벽이 있는 전장에만 보낸다. */
  wallTop?: number
  mental: number
  maxMental: number
  /** 남은 시간(초). 웨이브 판(690번)은 제한 시간이 없어 0이다. */
  secondsLeft: number
  /** 웨이브 판 (690번): 지금 몇 번째 웨이브(1부터)인지와 전체 수. 시간을 버티는 판은 null. */
  wave: { at: number; total: number } | null
  kills: number
  score: number
  level: number
  /** 다음 레벨까지 찬 비율(0~1). */
  xp: number
  /** 전진 모드의 구간: 지금 몇 번째(1부터)를 싸우는지와 전체 수. 디펜스는 null. */
  segment: { at: number; total: number } | null
  /** 보스가 나와 있으면 이름과 남은 체력 비율(0~1). */
  boss: { name: string; hp: number } | null
  /** 공격 판(413번)의 가격 눈금과 벽: 지금 가격·시작가·목표가, 부순 벽과 전체, 벽 앞에 막혀 있나. 다른 모드는 null. */
  assault: AssaultHud | null
  /** 금고 보스전 (641번)에서 지금까지 넣은 피해량. 다른 판은 0. */
  damage: number
  /** 카드로 켠 사장냥 스킬 가운데 아직 도는 것 (683번): 도는 동안에는 같은 카드를 다시 내지 않는다. */
  skills: SkillCode[]
}

export interface AssaultHud {
  name: string
  price: number
  start: number
  target: number
  wallsBroken: number
  wallsTotal: number
  /** 지금 벽 앞에 멈춰 쏘는 중. */
  stuck: boolean
}

export interface VaultDamageRow {
  code: string
  name: string
  damage: number
}

export interface Outcome {
  damageRows?: VaultDamageRow[]
  kills: number
  mentalLeft: number
  /** 이 판의 최대 멘탈(자본 체력 강화 410번·카드 포함). */
  maxMental: number
  win: boolean
  /** 왜 끝났나: 깼다(디펜스는 시간을 버텼다), 시간이 다 됐다, 멘탈 또는 금고 보스전의 매수벽이 무너졌다. */
  reason: 'clear' | 'time' | 'mental' | 'wall'
  /** 전진 모드에서 넘긴 구간 수(공격 판은 부순 벽 수). 디펜스는 0. */
  segments: number
  /** 별(0~3): 전진·공격 판은 364번(깨면 1, 절반 시간 안 +1, 멘탈 반 넘게 +1), 디펜스 번호 스테이지는 375번. */
  stars: number
  /** 싸운 시간(초, 소수 한 자리). 카드를 고르거나 멈춘 동안은 빼고 잰다. */
  seconds: number
  /** 웨이브 판 (690번)에서 닿은 웨이브와 전체 수. 시간 판은 null. */
  wave: { at: number; total: number } | null
  /** 공격 판(413번)에서 부순 매도벽 수와 전체 벽 수. 다른 모드는 0. */
  wallsBroken: number
  wallsTotal: number
  /** 공격 판의 시작 가격과 끝난 때의 가격(벽·잡은 물량으로 오른 만큼, #591·#593). 다른 모드는 0. */
  priceStart: number
  priceEnd: number
  /** 금고 보스전 (641번)에서 수호냥에게 넣은 피해량. 다른 판은 0. */
  damage: number
}

/** 자동 전투가 그리는 벽: 서버의 값에 서버가 아직 처리하지 않은 명중을 얹은 것이다 (532번, idlePredict.ts). */
export interface IdleSnapshot {
  circuitSeconds?: number
  upcoming?: { wall: number; hp: number; maxHp: number }[]
  wall: number
  hp: number
  maxHp: number
  /** 앞에 선 벽이 바뀔 때마다 바뀐다 (546번). */
  serial?: number
}

export interface BattleOptions {
  /**
   * 금고 도전 (641번): 전장 그림과 수호냥 그림. scale은 공격 종류마다의 피해 배율(이번 주의 약점·내성)이고, score가 있으면 피해량을
   * 겨루는 보스전이다: 수호냥은 체력이 줄지 않고, seconds(전투 초)가 지나면 넣은 피해량(Outcome.damage)으로 끝난다.
   */
  vault?: {
    mapWall: number
    guardianArt: string
    scale?: (kind: DamageKind) => number
    /** tier를 주면 등급이 오를 때마다 그 이름을 띄운다 (692번). */
    score?: {
      seconds: number
      tier?: (damage: number) => { tier: number; name: string; fill: number }
    }
  }
  /** Foreground idle mode: the wall and its health come from this snapshot, never from the renderer's own count. */
  idle?: () => IdleSnapshot
  /** depth: 총알이 이미 뚫고 온 벽의 수 (520·532번). 0은 지금 치는 벽을 바로 맞힌 것이다. */
  onIdleHit?: (
    wall: number,
    kind: IdleAttackKind,
    damage: number,
    depth: number,
    /** 전투 통계 (645번): 쏜 고양이('boss'는 사장냥, 그 밖은 고양이 코드)와 치명타. 서버에는 보내지 않는다. */
    source?: { owner: string | null; crit: boolean },
  ) => void
  /**
   * 전투 통계 (647번): 자동 전투에서 매도벽이 아닌 것(길 위의 매도 물량·큰손·몬스터)을 맞힌 피해. 남은 체력을 넘친 몫은 뺀다.
   * 통계에만 쓰고 서버에는 보내지 않는다.
   */
  onIdleStatsHit?: (
    kind: IdleAttackKind,
    damage: number,
    source: { owner: string | null; crit: boolean },
  ) => void
  /** 자동 전투의 몬스터 습격 알림 (500번). */
  onIdleRaid?: (text: string, color: string) => void
  /** 자동 전투에서 고양이를 눌렀다: 그 고양이의 정보를 띄운다. code는 고양이의 코드, 사장냥은 'boss'. */
  onCatSelect?: (code: string) => void
  /** 자동 전투의 매수벽이 무너졌다: 알림을 띄운다. 벽은 그대로다 (584번, 전에는 열 벽 앞으로 돌아갔다). */
  onBuyWallBreak?: () => void

  /** 처음 배속(gameSpeed.ts). 없으면 1배. */
  speed?: GameSpeed
  /**
   * 배속의 바탕 (683번): 배속 1배의 빠르기에 곱하는 값. 스테이지는 메인 화면의 자동 전투와 같은 빠르기(IDLE_GAME_SPEED)를 1배로 삼고 그 위에
   * 1.5배·2배를 건다. 없으면 1.
   */
  speedBase?: number
  /** 전진 모드 또는 디펜스(EX·번호 스테이지) (364번), 공격 판 (413번). */
  mode: BattleMode
  /** 전진 모드의 스테이지 판 (369번). 없으면 다섯 구간 + 보스. */
  stage?: StageSpec
  mapStage?: number
  /** 공격 판의 판 (413번, assault.ts assaultSpec). 없으면 assaultSpec(1). */
  assault?: AssaultSpec
  genre: Genre
  hero: Hero
  loadout: Loadout
  /** 전장을 다 차렸다(create 끝). */
  onReady?: () => void
  /** 그림을 받는 진행(0~1). 받는 쪽이 멈췄는지 가리는 데 쓴다 (#836). */
  onProgress?: (value: number) => void
  onError?: (message: string) => void
  onHud: (hud: Hud) => void
  onBanner: (text: string, color: string) => void
  onWallGain?: (amount: number, start: number) => void
  onHurt: () => void
  /** 레벨이 올랐다(맨 처음엔 Lv.1, 339번): 전투는 멈춰 있고, 카드를 고른 뒤 applyLoadout으로 이어 간다 (330번). */
  onLevelUp: (level: number) => void
  onDone: (outcome: Outcome) => void
}

/** 돌고 있는 한 판을 바깥(카드 고르기)에서 다루는 손잡이. */
export interface BattleHandle {
  /** 고른 카드를 쌓은 새 수치를 넣고 전투를 이어 간다. heal이 있으면 그만큼 회복한다. */
  applyLoadout: (loadout: Loadout) => void
  /** 나가기 물음 동안 멈춘다/이어 간다 (345번). 카드 고르기·끝난 뒤에는 아무것도 안 한다. */
  setPaused: (paused: boolean) => void
  /** 전투 배속(gameSpeed.ts): 1배가 예전 빠르기의 절반. */
  setSpeed: (speed: GameSpeed) => void
  /** 테스트판: 그 종류의 몬스터 습격을 바로 부른다. */
  callIdleRaid: (kind: IdleRaidKind) => void
  /** 자동 전투: 액티브 스킬의 연출과 효과를 낸다 (503번). */
  /** left(전투 초)를 주면 이미 돌고 있던 효과를 남은 시간만큼 이어 받는다 (588번). */
  castActive: (code: ActiveCode, left?: number) => void
  /** 절전 모드 (607번): 켜면 전장을 그리지 않고 초당 fps번만 돈다. 전투와 명중은 그대로 이어진다. 끄면 돌아온다. */
  setPowerSave: (on: boolean, fps: number) => void
  stop: () => void
}

const INK = '#2b2340'
const BULLET_LIFE = 900
/** 총과 앞발에만 적용하는 반동의 초당 감쇠. 몸통·발·충돌 위치는 변형하지 않는다. */
const RECOIL = { decay: 22 }
const recoilDecay = (kick: number, dt: number) =>
  kick < 0.01 ? 0 : kick * Math.exp(-RECOIL.decay * dt)
/** 자동 전투에서 벽 앞에 막힌 시간으로 셈하는 상한(초): 물량 간격이 바탕의 절반까지만 줄어든다 (assault.ts spawnSeconds, 494번). */
const IDLE_STUCK_MAX = 25

// 전투 시계 기준 120단계/초. 겹치는 동안에는 정확히 15단계마다 피해를 준다.
const AURORA_STEPS_PER_SECOND = 120
const AURORA_TICK_STEPS = AURORA_STEPS_PER_SECOND / 8
const AURORA_CHARGE_SECONDS = 0.38 / AURORA_CAST_SPEED
const AURORA_CONTACT_SPEED = 0.16

type Enemy = Phaser.Physics.Arcade.Image & {
  kind: UnitKind
  hp: number
  /** 처음 체력: 매도벽 칸의 금과 물량 숫자에 쓴다. */
  maxHp: number
  /** 공격 판의 매도벽 칸(413번): 움직이지 않고 벽(wall)과 함께 내려온다. */
  cell: AssaultCell | null
  kbx: number
  kby: number
  born: number
  approachX: number
  drift: number
  bossShot?: BossShot
  wallBoss: ReturnType<typeof wallBoss>
  stageVariant: boolean
  walkOffset: number
  look: number
  /** 죽는 연출 중: 몸은 이미 꺼졌고 그림만 부풀며 사라진다. */
  dying: boolean
  /** 전진 모드에서 길을 막는 적: 다 잡아야 다음 구간이 열린다. 아래로 지나가면 다시 위에서 내려온다. */
  blocker: boolean
  /** 전진 모드의 마지막 보스(364번). */
  boss: boolean
  /** 새 매수벽이 몹을 밀어내는 종료 시각(초). */
  wallPushUntil: number
  /** 기관단총에 맞아 이 전투 시각(초)까지 느리다 (376번). */
  slowUntil: number
  /** 느린 동안의 빠르기 배율(기관단총·물 마법, 376·392번). */
  slowFactor: number
  /** 메테오에 맞아 멈추는 종료 시각(초). */
  stunUntil: number
  /** 지금 칠해 둔 빛: 없음·파랑(느림)·주황(기절). */
  chilled: boolean
  tintKind: 0 | 1 | 2
  /** 제 크기(배율): 맞아 들썩인 뒤 늘 여기로 돌아온다. 들썩임이 겹쳐 가로세로가 따로 불어 찌그러지던 것을 막는다. */
  baseK: number
}
type Bullet = Phaser.Physics.Arcade.Image & {
  life: number
  /** 쏜 총 (488번): 고양이가 따로 든 총이면 사장냥 것과 다르다. */
  kind: WeaponKind
  grade: Weapon['grade']
  /** 쏜 총의 치명타 배율에 곱하는 값 (492번, 고양이 특성). */
  critical: number
  /** 쏜 고양이 (645번, 전투 통계): 사장냥은 'boss', 동료는 그 고양이의 코드. 모르면 null. */
  owner: string | null
  look: 0 | 1
  damage: number
  power: number
  /** 2단계부터 맞은 자리에서 터져 휘말리게 하는 반지름(px)과 피해. 0이면 없다. */
  splashRadius: number
  splashDamage: number
  /** 자동 전투에서 사장냥이 매도벽을 겨눠 쏜 탄 (504번): 길 위의 물량을 맞히고 뚫고 지나가 벽까지 간다 (516번). */
  wallShot: boolean
  /** 앞으로 더 맞힐 수 있는 적의 수(소총 관통, 376번)와 이미 맞힌 적. */
  pierce: number
  hitList: Enemy[]
  /** 꼬리를 남기는 간격(ms): 무기마다 다르다 (#563). 마지막으로 남긴 때. */
  trailMs: number
  trailAt?: number
  /** 쏜 자리와 날아갈 수 있는 거리(px, #587). 끝없으면 Infinity. */
  fromX: number
  fromY: number
  range: number
}
/** 데미지 숫자 한 칸: 합칠 때 다시 튀게 하는 크기 트윈. */
type DamageText = Phaser.GameObjects.Text & { punch: Phaser.Tweens.Tween | null }

/** 마법을 쏘는 주체 (392번): 자리와 마법 시계. 사장냥과 각성한 동료가 각자의 시계를 가진다. */
interface MagicCaster {
  mate?: number
  at: () => { x: number; y: number }
  clock: MagicClock
}
/**
 * 함께 싸우는 고양이 (393번): 그림·총. 사장냥과 같은 수치로 쏜다. 각성 카드를 고르면 마법도 쓴다. 몸(충돌)은 없다: 멘탈벽
 * 뒤에 서서 쏘기만 하고 적에게 맞지 않는다.
 */
interface Mate {
  /** 밑에 적는 이름표 (605번): 등급과 이름. */
  tag: CatNameplate
  magicMark: Phaser.GameObjects.Text
  /** 자동 전투 (557번): 이 고양이의 스킬 그림. 마법 표식(✦) 대신 머리 위에 뜬다. */
  skillMarks: Phaser.GameObjects.Image[]
  skillCount: number
  body: Phaser.GameObjects.Image
  gun: Phaser.GameObjects.Image
  aim: number
  lastFire: number
  /** 재장전 전까지 쏜 탄 수 (#587, 리볼버). */
  shots: number
  /** 합류할 때 위에서 떨어지는 높이(px). 트윈이 0으로 줄인다. */
  drop: number
  /** 쏜 직후의 반동(0이면 가만히, 513번). 쏠 때 채우고 금세 줄어든다. */
  kick: number
}
/** 공격 판(413번)의 매도벽 하나: 칸들(적 풀의 'cell')과 뒤 판, 가격 이름표. y는 맨 아랫줄의 아래 끝(화면 y)이고 오를 때 함께 내려온다. */
interface WallState {
  map: (typeof ARENA_MAPS)[number]
  /** 자동 전투의 처음 쉰 벽 (732번): 예전의 기본 블록 벽으로 그린다. */
  classic: boolean
  spec: AssaultWall
  index: number
  y: number
  cols: number
  cells: Enemy[]
  left: number
  band: Phaser.GameObjects.Image
  price: Phaser.GameObjects.Text
  /** 멈춤 줄에 닿아 사장냥이 멈춰 쏘는 중. */
  arrived: boolean
  bossStarted?: boolean
  broken: boolean
  /** 맨 아래 자리(wall.y에 닿는 층)의 row. 층은 row - base 번째 자리에 서고, 아래층이 부서져도 내려앉지 않는다. */
  base: number
}
/** 매도벽 칸 하나: 자리(줄·칸), 얹힌 물량 글자, 지금 보이는 물량·금 간 정도, 약한 칸인가. */
interface AssaultCell {
  wall: WallState
  row: number
  col: number
  label: Phaser.GameObjects.Text
  shares: number
  crack: number
  weak: boolean
}
/** 매도벽 층 사이 틈(px). 층 높이는 layerHeight, 폭은 길 폭을 칸 수로 나눈다. */
const CELL_GAP = 3
/** 한 덩어리 매도벽(416번)의 체력 = 줄·칸 체력의 합 × 이 비율. stageCheck로 맞췄다. */
const CHUNK_HP = 0.65
/** 매수벽·매도벽·서킷브레이커 조립 벽은 같은 폭을 유지하고 화면 중앙에 맞춘다. */
const LANE_LEFT = 33
const LANE_RIGHT = 33
/** 같은 소리를 이 간격(ms) 안에 또 내지 않는다(체결·금 가는 소리, 마법 소리). */
type SoundKey = 'splash' | 'whoosh' | 'boom' | 'zap' | 'rumble' | 'ram' | 'coin' | 'thud' | 'squish'

/** 여러 시전자가 같은 마법을 한꺼번에 겹쳐 쏘지 않게 시전자마다 늦추는 초. */
const CAST_STAGGER = 0.18
/** 같은 마법 소리를 이 간격(ms) 안에 또 내지 않는다: 고양이 넷이 함께 쏘면 소리가 뭉개지고 폰에서 오디오 노드가 쌓였다. */
const SOUND_GAP_MS = 90
const GUARDIAN_BASE_WALL_HP = BASE_LOADOUT.maxMental * BUY_WALL.hpRatio
const ARROW_DRAW_SECONDS = 0.48

/** 비행 마법 투사체 풀. half·depth는 지금 맞는 폭(sweepHits). */
interface WaterShot {
  owner?: string
  drawRemaining: number
  color: number
  img: Phaser.GameObjects.Image
  active: boolean
  level: number
  x: number
  y: number
  dx: number
  dy: number
  half: number
  depth: number
  travelled: number
  hitList: Enemy[]
  /** 물처럼 날아가는 마법 (561·563번): 물, 얼음 창, 돌풍과 spellbook의 flow 마법들. 수치와 그림, 맞은 적에게 하는 일이 다르다. */
  spell: Flow
}
/** 미리 만든 운석·경고 원·크레이터를 돌려 쓴다. */
interface MeteorShot {
  owner?: string
  img: Phaser.GameObjects.Image
  warning: Phaser.GameObjects.Image
  crater: Phaser.GameObjects.Image
  active: boolean
  level: number
  tx: number
  ty: number
  t: number
  delay: number
  /** 떨어지는 마법 (563번): 메테오와 spellbook의 fall 마법들. */
  spell: Fall
}
/** 공격 판 클리어 연출(clearShow)을 보이는 시간(ms): 끝나면 결과 화면으로 넘어간다. */
const CLEAR_SHOW_MS = 2300
/** '#rrggbb' → Phaser의 색 숫자. */
const hexColor = (hex: string) => Number.parseInt(hex.slice(1), 16)
/** 돌진하는 바위 충차 (433번): 물처럼 곧게 가며 보통 적은 밀쳐 꿰뚫고, 벽 칸·큰손에 닿으면 들이받고 멈춘다. t는 출발한 뒤 시간(초). */
interface RamShot {
  owner?: string
  img: Phaser.GameObjects.Image
  active: boolean
  level: number
  x: number
  y: number
  dx: number
  dy: number
  half: number
  depth: number
  t: number
  travelled: number
  /** 다음 돌기둥이 솟을 거리(대지 충차). */
  nextSpike: number
  hitList: Enemy[]
}
/** 충차가 박차고 나가기 전 뒤로 당기는 시간(초). */
const RAM_WINDUP = 0.16
/** 충차가 달릴 수 있는 거리(px). */
const RAM_RANGE = 1500
/** 대지 충차(3단계)가 지나간 길에 돌기둥이 솟는 간격(px). */
const SPIKE_GAP = 48
/** 물이 날아갈 수 있는 거리(px)와, 끝에서 이만큼 남으면 옅어지기 시작한다. */
const WATER_RANGE = 820
/** spellbook 마법마다 0 (563번): 피해 숫자와 시전 횟수의 처음 값. */
const EXTRA_COUNTS = Object.fromEntries(EXTRA_SPELLS.map((spell) => [spell, 0])) as Record<
  ExtraSpell,
  number
>
/** 돌풍이 적을 밀어내는 빠르기(px/초): 수치의 pushSeconds만큼 밀린다. */
const WIND_PUSH = 420
const WATER_FADE = 140

/** 개발 서버의 확인 스크립트(app/scripts/stageCheck.ts)가 읽는 데미지 숫자 집계. 운영 빌드에는 내보내지 않는다. */
export interface DamageStats {
  /** 새로 띄운 숫자 수(종류별)와 합친 횟수, 죽이는 마지막 한 방에 띄운 숫자 수, 한꺼번에 떠 있던 최대 수. */
  shown: Record<DamageKind, number>
  merged: number
  killing: number
  peak: number
  /** 마법이 나간 횟수 (392번)와 땅 충차가 벽·큰손을 들이받은 횟수 (433번). */
  rams: number
  casts: Record<Spell, number>
  /** 함께 싸우는 고양이가 쏜 총알 수와 지금 고양이 수 (393번). */
  mateCasts: number[]
  awakenedMates: number
  /** 자동 전투 (557·561번): 고양이마다 머리 위에 뜬 스킬 그림들(없으면 빈 배열). 스킬 표식이 없는 판에서는 비어 있다. */
  skillMarks: Spell[][]
  /** 고양이마다 제 스킬의 레벨 (515·669번). 제 스킬을 쓰지 않는 판에서는 비어 있다. */
  mateSkillLevels: number[]
  mateShots: number
  mates: number
}

/** 적 그림(64×64)의 충돌 원: 가운데에 반지름 r. */
function enemyBody(e: Enemy, r: number) {
  // 충돌 원은 텍스처 px 단위(배율만큼 큼).
  e.body?.setCircle(r * DPR, (32 - r) * DPR, (32 - r) * DPR)
}

const HURT_MS = 450
/**
 * 적 그림 크기(333·344번): 64px 그림을 이만큼 줄여 보인다(CSS px 기준). 충돌 원도 같이 줄어든다. 사장냥보다 확실히 작다. 텍스처는 화면 배율만큼 크게
 * 구워져 있어(art.ts) 화면에 놓을 때는 배율로 나눈다: 전에는 안 나눠 폰에서 적이 두세 배로 컸다.
 */
const ENEMY_SCALE = 0.62
const ENEMY_K = ENEMY_SCALE / DPR
/** 종류마다 그림 배율: 매도 물량(413번)은 주문서 숫자가 읽히게 고양이 적보다 크다. */
const unitK = (kind: UnitKind) => ENEMY_K * (UNITS[kind].scale ?? 1)
/** 구워 둔 텍스처(배율만큼 큼)를 CSS px 크기로 놓는 배율. 파티클·화염에 쓴다. */
const TEX = 1 / DPR

/** 공격 판에서 손절·투기·공매도가 처음 나올 때의 배너. */
const ASSAULT_MOB_BANNERS: Record<'stop' | 'spec' | 'short', [string, string]> = {
  stop: ['손절매 출현! 단단하게 들이받는다', '#9ba2ad'],
  spec: ['투기 몬스터 출현! 부풀면 터진다', '#ea4d6a'],
  short: ['공매도 출현! 방패로 버틴다', '#9eb7ff'],
}

/** 고양이 이름표 (605번)가 몸통 가운데에서 내려오는 거리(px): 발 바로 밑. */
const TAG_DROP = HERO_SIZE.h / 2 - 6

class BattleScene extends Phaser.Scene {
  private readonly opts: BattleOptions
  private readonly genre
  private readonly mode: BattleMode
  private readonly spec: StageSpec
  /** 이 판 보스의 최대 체력: 스테이지가 키운다. */
  private bossMax = BOSS.hp
  /** 지금 수치. 개발 서버의 확인 스크립트가 마법 레벨만 바꿔 넣을 때 읽는다(startBattle). */
  loadout: Loadout
  private bg!: Phaser.GameObjects.Image
  /** 전진 모드: 위에 이어 붙인 둘째 배경. 둘이 함께 내려가며 길이 올라가는 것처럼 보인다. */
  private bg2: Phaser.GameObjects.Image | null = null
  /** 전진 모드의 구간 (364번): 지금 구간 번호(0부터), 남은 길막 적, 화면이 올라가는 중이면 남은 초. */
  private segment = 0
  private blockersLeft = 0
  private scrolling = 0
  private lastTrickle = 0
  /** 마지막 보스와 마지막으로 졸개를 부른 때(초). */
  private bossEnemy: Enemy | null = null
  private guardianFlames?: GuardianFlames
  private wallBurn?: { ticks: number; breaks: number; impact: number; bottom: number }
  private guardianJaw?: Phaser.GameObjects.Image
  private guardianFire?: Phaser.GameObjects.Graphics
  private breathTarget?: { x: number; y: number }
  private lastSummon = 0
  /** 디펜스 번호 스테이지(509번): 적 체력 배율과, 보스를 이미 불렀나. EX(스테이지 없음)는 배율 1이고 보스가 없다. */
  private hpScale: number

  /** 매도 물량의 수량 배율 (562번): 자동 전투에서는 판의 물량 배율에 매도 물량 세기를 곱한다. */
  private sellScale(): number {
    return this.hpScale * (this.opts.idle ? IDLE_SELL_POWER : 1)
  }
  /** 디펜스 번호 스테이지의 적 수·빠르기·멘탈 피해 배율 (#565). EX 디펜스는 1. */
  private countScale: number
  private speedScale: number
  private dmgScale: number
  private readonly defenseBoss: boolean
  private bossCalled = false
  /** 공격 판 (413번): 판, 화면에 있는 벽(지금 벽과 다음 벽), 부순 벽 수, 벽을 뚫은 뒤 지난 초, 지금 벽 앞에 막힌 초, 마지막으로 물량이 나온 때. */
  private readonly assault: AssaultSpec | null
  private walls: WallState[] = []
  private idleQueue?: IdleWallQueueFx
  /** 뒤 벽으로 뚫고 가는 총알의 그림(520번)과, 뒤 벽마다 피해 숫자를 합치는 열쇠. */
  private pierceShots: Phaser.GameObjects.Image[] = []
  private pierceIndex = 0
  private pierceOwners = [{}, {}]
  private idleWall = 0
  private idleSerial: number | undefined
  /** 앞의 벽이 부서진 것이 아니라 매수벽 붕괴로 물러났다 (546번). */
  private idleMoved = false
  /** 지금 벽에 방금 맞힌 피해(실제 ms와 양). 서버 값이 따라올 때까지 화면의 벽 체력에서 먼저 뺀다 (493번). */
  /** 먼저 빼 둔 명중. sequence는 실려 나간 접속 신호의 순번이고, 아직 안 나갔으면 없다 (496번). */
  private idleTransition = false
  /** 자동 전투에서 다음 벽으로 넘어가는 빠르기 (606번): 앞의 벽을 빨리 부술수록 작다(idleBreakPace). 그리고 지금 벽이 벽 앞에 선 전투 초. */
  private idlePace = 1
  /** 질주의 기세 (608번, 0~1): 벽을 빨리 부술수록 차고 금세 빠진다. 그리고 달리는 그림의 시계. */
  private readonly wallFlight = new WallFlight()
  private rollingMap: (typeof ARENA_MAPS)[number] | null = null
  private momentum = 0
  /** 지금 배경이 흐르는 빠르기(px/초): 확인 스크립트가 본다. */
  private groundV = 0
  private runClock = 0
  private wallStoodAt = 0
  private runRush = 0
  private wallsBroken = 0
  /** 금고 보스전 (641번)에서 수호냥에게 넣은 피해량. */
  private vaultContributions = new Map<string, number>()
  private vaultDamage = 0
  /** 보스전에서 이번 판에 닿은 등급 (692번). -1은 아직 재지 않음. */
  private vaultTier = -1
  private sinceBreak = 0
  private stuck = 0
  private lastFlow = 0
  /** 벽 사이 잡몹 구간(#593)의 남은 초. 0이면 아니다. 끝나면 다음 벽이 내려온다. */
  private circuitSellQueue = new OrderBarrierQueue()
  private circuitSellClock = 0
  private circuitBuyClock = 0
  private circuit: CircuitBreaker | null = null
  private circuitFx: CircuitBreakerFx | null = null
  private circuitIndex = 0
  private circuitWall: WallState | null = null
  /**
   * 거래 정지를 끝까지 보여 준 자동 전투의 벽(번호:serial) (757번). 같은 벽에서는 다시 걸지 않는다: 화면이 서버보다 먼저 벽을 부숴 정지를
   * 한 번 보여 준 뒤, 서버가 뒤늦게 그 벽에 이르러 정지를 알리면 보스 앞에서 정지가 두 번 걸렸다.
   */
  private circuitShownAt = ''
  private marketStats = {
    panic: 0,
    dump: 0,
    circuits: 0,
    recovered: 0,
    formedWalls: 0,
    formedPieces: 0,
    wallHpBefore: 0,
    wallHpAfter: 0,
  }
  private rushLeft = 0
  private nextWallIn = 0
  /** 지금 나와 있는 큰손이 중간 큰손인가(#593): 잡아도 판이 끝나지 않고 다음 구간이 열린다. */
  private bossMid = false
  /** 중간 매도벽을 부쉈는데 중간 큰손이 아직 살아 있다: 잡으면 잡몹 구간이 시작된다. */
  private buyWall: BuyWall | null = null
  private buyWallFx: BuyWallFx | null = null
  /** 지금 오르는 빠르기(px/s)와 지금까지 오른 거리(px): 배경·호가 줄·가격 눈금이 이만큼 내려간다. */
  private climbV = 0
  private climbed = 0
  private book: Phaser.GameObjects.Graphics | null = null
  /** 공격 판의 큰손 체력 막대 (457번): 위 HUD가 아니라 보스 바로 아래에 붙어 따라다닌다. */
  private wallBossLabel?: Phaser.GameObjects.Text
  private bossBar: Phaser.GameObjects.Graphics | null = null
  private ladder: Phaser.GameObjects.Graphics | null = null
  private speedLines: Phaser.GameObjects.Image[] = []
  private chips: Phaser.GameObjects.Particles.ParticleEmitter | null = null
  private fills: Phaser.GameObjects.Text[] = []
  private fillIndex = 0
  /** 개발 서버의 확인 스크립트가 켜는 자동 조종: 약한 벽 칸 밑으로 가고 바로 위 물량은 비킨다. */
  autopilot = false
  private simSpeed = 1
  /** 플레이어가 고른 배속의 실제 빠르기(gameSpeed.ts simScale)와, 확인 스크립트가 덮어쓴 빠르기(개발 서버). */
  private playerScale = simScale(1)
  private devSpeed: number | null = null
  private player!: Phaser.Physics.Arcade.Image
  /** 겨누는 각도(라디안). 누르면 그쪽, 아니면 가장 가까운 적. */
  private aim = -Math.PI / 2
  /** 디펜스의 멘탈벽: 그림(반투명 보호막)과 닿음 판정. 적이 닿으면 멘탈이 깎인다. */
  private wall: Phaser.GameObjects.Image | null = null
  private ripples: Phaser.GameObjects.Image[] = []
  private rippleIndex = 0
  private wallZone: Phaser.GameObjects.Zone | null = null
  private bullets!: Phaser.Physics.Arcade.Group
  private enemies!: Phaser.Physics.Arcade.Group
  private boom!: Record<UnitKind, Phaser.GameObjects.Particles.ParticleEmitter>
  /** 총 손맛: 탄 꼬리, 맞는 자리의 불꽃, 총구 화염 풀. */
  private shotLines!: Phaser.GameObjects.Graphics
  private trail!: Phaser.GameObjects.Particles.ParticleEmitter
  private twinkle!: Phaser.GameObjects.Particles.ParticleEmitter
  private hitSpark!: Phaser.GameObjects.Particles.ParticleEmitter
  private flashes: Phaser.GameObjects.Image[] = []
  private flashIndex = 0
  private impacts: Phaser.GameObjects.Image[] = []
  private impactIndex = 0
  private pops: Phaser.GameObjects.Text[] = []
  /** 매수벽이 깎인 양 (#915): 따로 둔 글자 하나에 합쳐 적는다. */
  private buyLossText: Phaser.GameObjects.Text | null = null
  private buyLoss = new BuyLossNote()
  private popIndex = 0
  /** 데미지 숫자 풀(391번): 보통 숫자(종류마다 글자 색, 잉크 윤곽)와 치명타(금빛 글자·빨간 윤곽). */
  private damage!: DamagePool<DamageText>
  private crits!: DamagePool<DamageText>
  readonly damageStats: DamageStats = {
    shown: {
      bullet: 0,
      crit: 0,
      water: 0,
      meteor: 0,
      lightning: 0,
      earth: 0,
      siege: 0,
      chain: 0,
      ice: 0,
      wind: 0,
      ...EXTRA_COUNTS,
    },
    rams: 0,
    merged: 0,
    killing: 0,
    peak: 0,
    casts: { water: 0, meteor: 0, lightning: 0, earth: 0, ice: 0, wind: 0, ...EXTRA_COUNTS },
    mateCasts: [0, 0, 0],
    awakenedMates: 0,
    skillMarks: [],
    mateSkillLevels: [],
    mateShots: 0,
    mates: 0,
  }
  /** 마법 (392번): 쏘는 주체들과 풀에서 돌려 쓰는 탄·운석·번개 줄기·빛, 마법마다 파티클 하나. */
  private casters: MagicCaster[] = []
  /** 함께 싸우는 고양이 (393번): 들어온 차례대로. */
  private mates: Mate[] = []
  /** 지금 쏠 곳과 그것을 찾은 때(update). */
  private targets: ({ x: number; y: number } | null)[] = []
  private targetAt = 0
  private lastSound: Partial<Record<SoundKey, number>> = {}
  private waters: WaterShot[] = []
  private meteors: MeteorShot[] = []
  /** 최근에 떨어질 자리 (709번): 다음 운석은 이 자리를 피해 다른 곳을 친다. 떨어진 뒤 잠시 지나면 지운다. */
  private recentFalls: { x: number; y: number; until: number }[] = []
  private bolts: Phaser.GameObjects.Graphics[] = []
  private boltIndex = 0
  private rings: Phaser.GameObjects.Image[] = []
  private ringIndex = 0
  private glows: Phaser.GameObjects.Image[] = []
  private glowIndex = 0
  private rams: RamShot[] = []
  /** 충차의 "쿵!" 글자(넷을 돌려 쓴다). */
  private thumps: Phaser.GameObjects.Text[] = []
  private thumpIndex = 0
  private spikes: Phaser.GameObjects.Image[] = []
  private spikeIndex = 0
  private trailColor = 0x83d5ff
  private waterFx!: Phaser.GameObjects.Particles.ParticleEmitter
  private fireFx!: Phaser.GameObjects.Particles.ParticleEmitter
  private boltFx!: Phaser.GameObjects.Particles.ParticleEmitter
  /** 땅 (433번): 흙먼지와 튀는 돌 조각. */
  private dustFx!: Phaser.GameObjects.Particles.ParticleEmitter
  private rockFx!: Phaser.GameObjects.Particles.ParticleEmitter
  /** 마법이 노릴 화면 안의 적(magicTargets)과 번개 줄기의 꺾인 점: 매번 새로 만들지 않는다. */
  private targetBuf: Enemy[] = []
  private readonly boltXs = new Float32Array(48)
  private readonly boltYs = new Float32Array(48)

  private mental = 100
  private score = 0
  private kills = 0
  private auroraSweep: {
    owner: string
    released: boolean
    stamped: boolean
    started: number
    origin: { x: number; y: number }
    ribbon: Phaser.GameObjects.Image
    damage: number
    step: number
    distance: number
    nextHit: Map<object, { step: number; born: number }>
  } | null = null
  private arrowElapsed = 0
  private elapsed = 0
  private lastFire = 0
  /** 사장냥이 쏜 탄 수(재장전, #587). */
  private heroShots = 0
  private lastSpawn = 0
  private invulnUntil = 0
  private lastHud = 0
  private over = false
  private stopped = false
  private hurtUntil = 0
  private reducedMotion = false
  private level = 1
  private xp = 0
  /** 레벨이 올라(또는 맨 처음) 카드를 고르는 동안 멈춰 있다. */
  private choosing = false
  /** 나가기 물음으로 멈춤 (345번). */
  private paused = false
  /** 첫 카드를 골라 싸움이 시작됐다 (339번). */
  private begun = false
  private nextWave = WAVE_SECONDS
  private readonly stageRoster: StageRoster
  /** 웨이브 판 (690번): 전체 웨이브 수(시간 판은 0)와 지금 웨이브(시작 전 0). */
  private waveTotal = 0
  private waveAt = 0
  /** 다음 웨이브까지 남은 쉬는 시간(초): 화면의 몬스터를 다 물리친 동안에만 준다. */
  private waveRest: number = STAGE_WAVE.first
  /** 이번 웨이브에 나오는 몬스터의 값을 다 더한 것: 경험치를 웨이브마다 같은 레벨 수로 나눠 준다 (694번). */
  private waveReward = 0
  /** 이 웨이브의 줄기에서 아직 나올 몬스터 수와 그 간격(초)·시계. */
  private waveStream = 0
  private waveStreamEvery = 0
  private waveStreamClock = 0
  /** 공격 판에서 이미 출현 배너를 띄운 몹(손절·투기·공매도). */
  private assaultSeen = new Set<string>()
  /** 다음 패닉셀 러시 시각(초)과, 러시 중이면 아직 나올 패닉셀 수·다음 한 마리까지 남은 시간. */
  private nextPanicRush: number = PANIC_RUSH.first + panicRushGap(Math.random()) / 2
  private panicRushLeft = 0
  /** 자동 전투의 다음 몬스터 습격 시각(전투 초)과 지금까지의 습격 수 (500번). */
  private nextIdleRaid: number = IDLE_RAID.first
  private idleRaids = 0
  /** 사장냥이 쏜 발 수: 자동 전투에서 혼자일 때 세 발에 한 발은 벽을 노린다 (504번). */
  private leadShots = 0
  /** 액티브 스킬 (503번): 매수세례의 남은 주문 수와 시계, 불장이 끝나는 전투 초, 지금 알리는 명중의 종류. */
  private barrageLeft = 0
  private barrageClock = 0
  private rallyUntil = 0
  private fortifyUntil = 0
  /** 광고 스킬 (588번): 배수가 끝나는 전투 초. */
  private boostUntil: Record<BoostCode, number> = { boostFire: 0, boostDamage: 0, boostBuy: 0 }
  /** 상한가·물타기 (591번)가 끝나는 전투 초, 그리고 눌러 놓고 아직 치지 못한 손절. */
  private limitUpUntil = 0
  private averagingUntil = 0
  private stopLossPending = false
  /** 손절로 떼어 던진 매수벽 반쪽이 닿으면 줄 피해. 날아가는 것이 없으면 null이다. */
  private stopLossToss: number | null = null
  private reportAs: IdleAttackKind | null = null
  /** 전투 통계 (645번): 지금 맞히는 총알을 쏜 고양이와 치명타인가. 총알이 맞는 동안만 채운다. */
  private hitOwner: string | null = null
  private hitCrit = false
  private calledRaid: IdleRaidKind | null = null
  private panicRushClock = 0
  private panicRushEvery = 0
  /** 한 화면에 함께 있는 적의 최대 수(334·340번): 더 있으면 새로 만들지 않는다. */
  /** 동시에 살아 있는 적의 최대: 파도(투매 최대 36, 패닉 최대 44)가 잘리지 않게 넉넉히. */
  private static readonly MAX_ALIVE = 100

  constructor(opts: BattleOptions) {
    super('battle')
    this.opts = opts
    this.genre = GENRES[opts.genre]
    this.mode = opts.mode
    this.spec = opts.stage ?? stageSpec(PER_CHAPTER)
    this.assault = opts.mode === 'assault' ? (opts.assault ?? assaultSpec(1)) : null
    this.hpScale = this.assault?.enemyHp ?? opts.stage?.hpScale ?? 1
    const scaled = opts.mode === 'defense' ? opts.stage : undefined
    this.countScale = this.assault?.enemyCount ?? scaled?.countScale ?? 1
    this.speedScale = this.assault?.enemySpeed ?? scaled?.speedScale ?? 1
    this.dmgScale = this.assault?.enemyDmg ?? scaled?.dmgScale ?? 1
    this.defenseBoss = opts.mode === 'defense' && Boolean(opts.stage?.boss)
    this.stageRoster = stageArenaMap(opts.mapStage ?? opts.stage?.stage ?? 1).roster
    this.waveTotal = opts.mode === 'defense' ? Math.max(0, Math.floor(opts.stage?.waves ?? 0)) : 0
    this.loadout = opts.loadout
  }

  /** 카드를 고른 뒤: 새 수치를 받고(회복 포함) 전투를 이어 간다. */
  setPaused(paused: boolean) {
    if (this.paused === paused || this.over) {
      return
    }
    this.paused = paused
    if (this.choosing) {
      return
    }
    if (paused) {
      this.physics.pause()
    } else if (!this.circuit && !this.stopped) {
      this.physics.resume()
    }
    this.pushHud(true)
  }

  /** 자동 전투의 매수벽은 물량과 같은 배율로 두꺼워진다 (498번): 매수 대 매도의 균형은 그대로이고, 물량을 지우는 데 드는 화력만 는다. */
  private buyWallMental() {
    return this.loadout.maxMental * (this.opts.idle ? this.hpScale : 1)
  }

  applyLoadout(loadout: Loadout) {
    for (const m of MAGICS) {
      // 마법을 새로 배우거나 레벨이 올랐다: 새 연출이 곧바로 한 번 나간다. 고양이가 여럿이면 차례로 조금씩 늦게.
      if (loadout[m] > this.loadout[m]) {
        for (const [i, c] of this.casters.entries())
          c.clock.ready(m, this.elapsed + i * CAST_STAGGER)
      }
    }
    this.loadout = { ...loadout, heal: 0 }
    this.buyWall?.resize(this.buyWallMental())
    this.bakeMateGuns()
    this.syncMates()
    this.syncHero()
    if (loadout.heal > 0) {
      this.mental = Math.min(loadout.maxMental, this.mental + loadout.heal)
      this.pop(this.player.x, this.player.y - 40, `멘탈 +${loadout.heal}`, '#7be0c3', 24)
    }
    if (!this.choosing) {
      return
    }
    this.choosing = false
    if (this.rushAfterPick) {
      this.rushAfterPick = false
      this.startRush()
    }
    if (!this.begun) {
      this.begun = true
      this.opts.onBanner(
        this.mode === 'assault'
          ? '매도벽을 부수고 다음 벽으로!'
          : this.mode === 'advance'
            ? '전진! 길을 막는 불안을 치워라'
            : '시작! 멘탈 꽉 잡아',
        this.mode === 'assault' ? '#e8434f' : '#3a86ff',
      )
      // 공격 판은 첫 카드를 고르면 한 번 쭉 치고 오르며 시작한다.
      this.sinceBreak = 0
    }
    if (!this.over && !this.paused && !this.circuit && !this.stopped) {
      this.physics.resume()
    }
    this.pushHud(true)
  }

  preload() {
    if (this.opts.idle) this.load.image('wall-boss-sheet', wallBossSheet)
    if (this.opts.vault) this.load.image('vault-guard', this.opts.vault.guardianArt)
    this.load.on('progress', (value: number) => this.opts.onProgress?.(value))
    for (const [key, url] of Object.entries(STAGE_ASSETS)) this.load.image(`art-${key}`, url)
  }

  create() {
    this.applySpeed()
    if (
      (this.opts.idle && !this.textures.exists('wall-boss-sheet')) ||
      Object.keys(STAGE_ASSETS).some((key) => !this.textures.exists(`art-${key}`))
    ) {
      this.over = true
      this.opts.onError?.('전장 그림을 불러오지 못했어요. 다시 시도해주세요.')
      return
    }
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const map of ARENA_MAPS) {
      const mapTexture = this.textures.get(`art-${map.sheet}`)
      if (!mapTexture.has(map.key)) {
        mapTexture.add(
          map.key,
          0,
          map.x,
          ARENA_SHEETS[map.sheet].y,
          ARENA_FRAME.width,
          ARENA_FRAME.height,
        )
      }
    }
    bakeStage(this, this.opts.genre)
    bakeHero(this, this.opts.hero.weapon.grade)
    this.bakeMateGuns()
    bakeEnemies(this, this.waveTotal > 0)
    bakeMagic(this, Boolean(this.opts.idle))
    if (this.assault) bakeOrders(this, this.sellScale())

    // 선명하게(344번): 캔버스는 화면 배율만큼 크고(startBattle), 카메라를 그만큼 당겨 논리 좌표(view)는 CSS px 그대로다.
    let previousHeight = this.view().h
    let previousWidth = this.view().w
    const fitView = () => {
      const { w, h } = this.view()
      this.cameras.main.setZoom(DPR).centerOn(w / 2, h / 2)
      if (this.bg && this.bg2 && previousHeight > 0 && previousHeight !== h) {
        this.bg.y *= h / previousHeight
        this.bg2.y *= h / previousHeight
      }
      previousHeight = h
      this.bg?.setDisplaySize(w, h)
      this.bg2?.setDisplaySize(w, h)
      if (previousWidth !== w) {
        for (const group of [this.enemies, this.bullets]) {
          for (const object of group?.getChildren() ?? []) {
            const sprite = object as Phaser.Physics.Arcade.Image
            sprite.setX((sprite.x * w) / previousWidth)
          }
        }
      }
      previousWidth = w
      if (this.mode === 'advance') {
        if (this.player) this.moveHero()
      } else if (this.mode === 'assault') {
        if (this.player) this.moveHero()
        for (const wall of this.walls) {
          if (this.opts.idle) {
            wall.y = wall.arrived ? this.stopY() : Math.min(wall.y, this.stopY())
          }
          this.layoutWall(wall)
          this.placeWall(wall)
        }
      } else if (this.player) {
        this.player.setPosition(this.standX(0), this.playerY())
      }
      if (this.player && this.heroGun) this.poseGun(this.player, this.aim, this.heroKick)
      if (this.player) this.drawBuyWall()
      if (this.opts.vault?.score && this.bossEnemy) this.placeGuardian(this.bossEnemy)
      for (const [i, m] of this.mates.entries()) {
        m.body.setX(this.standX(i + 1))
        this.poseGun(m.body, m.aim, m.kick, m)
      }
      this.wall?.setPosition(0, this.wallY() - WALL_H).setDisplaySize(w, WALL_H * 3)
      if (this.wallZone) {
        this.wallZone.setPosition(w / 2, this.wallY()).setSize(w, WALL_H * 2)
        ;(this.wallZone.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject()
      }
    }
    fitView()
    const { w, h } = this.view()
    this.bg = this.add.image(0, 0, 'art-street').setOrigin(0).setDisplaySize(w, h)
    if (this.mode === 'assault') {
      this.createAssault(w, h)
    }
    if (this.mode === 'advance') {
      // 같은 그림을 위에 하나 더 이어 붙여 함께 내린다: 그림 하나로 끝없이 올라가는 길. 뒤집어 붙이면 이음매는 맞지만 집이 거꾸로 보였다.
      this.bg2 = this.add.image(0, -h, 'art-street').setOrigin(0).setDisplaySize(w, h)
    }
    if (this.opts.idle) this.setArenaMap(arenaMap(this.opts.idle().wall))
    if (this.opts.vault) this.setArenaMap(arenaMap(this.opts.vault.mapWall))
    if (this.opts.mapStage !== undefined) this.setArenaMap(stageArenaMap(this.opts.mapStage))
    this.scale.on('resize', fitView)
    this.events.once('shutdown', () => this.scale.off('resize', fitView))

    this.mental = this.loadout.maxMental
    // 아군은 사장냥(341번): 상자 100×110의 0.72배. 몸통 가운데에 충돌 원을 둔다. 둘 다 아래에 붙박이.
    this.player = this.physics.add.image(w / 2, this.playerY(), 'hero-idle')
    this.heroGun = this.add
      .image(0, 0, bakeCatGun(this, this.opts.hero.weapon.grade, 'hero'))
      .setDepth(4.8)
    this.poseGun(this.player, this.aim, 0)
    this.player.setDisplaySize(HERO_SIZE.w, HERO_SIZE.h).setDepth(5)
    const pr = 22
    const tex = this.textures.get('hero-idle').getSourceImage() as { width: number; height: number }
    const k = tex.width / HERO_SIZE.w
    this.player.body?.setCircle(pr * k, (HERO_SIZE.w / 2 - pr) * k, (HERO_SIZE.h / 2 - pr + 4) * k)
    if (this.mode === 'defense' && this.genre.target === 'wall') {
      this.wall = this.add
        .image(0, this.wallY() - WALL_H, 'wall')
        .setDisplaySize(w, WALL_H * 3)
        .setOrigin(0)
        .setDepth(2)
      this.wallZone = this.add.zone(w / 2, this.wallY(), w, WALL_H * 2)
      this.physics.add.existing(this.wallZone, true)
    }

    // 풀: 탄과 적을 미리 만들어 두고 다시 쓴다.
    this.bullets = this.physics.add.group({ maxSize: 400 })
    this.enemies = this.physics.add.group({ maxSize: 700 })

    this.physics.add.overlap(this.bullets, this.enemies, (b, e) => {
      const bullet = b as Bullet
      const enemy = e as Enemy
      if (!bullet.active || !enemy.active || enemy.dying || !bullet.body) {
        return
      }
      if (bullet.hitList.includes(enemy) || this.beyondWall(enemy)) {
        return
      }
      // 벽을 겨눈 탄은 길 위의 물량을 맞히고 뚫고 지나간다 (516번). 전에는 맞히지 않고 그냥 지나쳐(504번) 탄이 물량을 통과하는 것처럼 보였다.
      const through = bullet.wallShot && !enemy.cell && !enemy.boss
      // 탄을 끄면 속도가 0이 된다: 뒤 벽으로 뚫고 가는 방향(520번)에 쓰려고 먼저 적어 둔다.
      const [vx, vy] = [bullet.body.velocity.x, bullet.body.velocity.y]
      const angle = Math.atan2(vy, vx)
      const [bx, by] = [bullet.x, bullet.y]
      if (!this.isVaultGuardian(enemy)) this.impact(bx, by, bullet.power, bullet.grade, angle)
      // 무기마다 다른 효과 (376번): 소총은 뚫고 지나가고, 리볼버는 치명타, 기관단총은 맞은 적을 느리게 한다.
      bullet.hitList.push(enemy)
      // 매도벽은 뚫고 지나가지 못한다 (457번): 소총도 벽 칸에서 멈춘다.
      if (!through && (--bullet.pierce <= 0 || enemy.cell)) {
        bullet.disableBody(true, true)
      }
      const kind = bullet.kind
      // 상한가 (591번): 도는 동안에는 모든 총알이 치명타다.
      const roll = this.elapsed < this.limitUpUntil ? 0 : Math.random()
      const shot = weaponDamage(kind, bullet.damage, roll, bullet.critical - 1)
      if (kind === 'smg') {
        this.slow(enemy, SLOW_FACTOR, SLOW_SECONDS)
      }
      this.hitOwner = bullet.owner
      this.hitCrit = shot.crit
      this.hit(enemy, shot.damage, angle, shot.crit ? 'crit' : 'bullet')
      // 매도벽 돌파: 벽을 맞힌 총알은 뒤의 두 벽까지 뚫고 간다 (520번). 폭발(아래 splash)은 맨 앞 벽만 맞는다.
      if (enemy.cell) this.pierceIdleWalls(bullet, bx, by, vx, vy, shot.damage, shot.crit)
      this.hitCrit = false
      // 산탄총은 맞은 적을 밀어낸다 (#587). 보스·매도벽은 밀리지 않는다.
      const push = WEAPON_TRAITS[kind].knockback
      if (push > 0 && !enemy.boss && !enemy.cell && !enemy.dying) {
        enemy.kbx += Math.cos(angle) * push
        enemy.kby += Math.sin(angle) * push
      }
      if (bullet.splashRadius > 0) {
        this.splash(bx, by, bullet.splashRadius, bullet.splashDamage, enemy)
      }
      this.hitOwner = null
    })
    this.physics.add.overlap(this.player, this.enemies, (_p, e) => {
      const enemy = e as Enemy
      if (!enemy.active || enemy.dying || enemy.cell || enemy.wallPushUntil > this.elapsed) return
      const base = enemy.boss && !this.assault ? BOSS.dmg : UNITS[enemy.kind].dmg
      const damage = Math.round(base * this.staged(this.dmgScale))
      if (this.buyWall?.active && !enemy.boss) this.hitBuyWall(this.sellAttack(enemy), enemy.x)
      else this.hurt(damage, enemy)
      // 공격 판: 매도 물량은 사장냥에 닿으면 멘탈을 깎고 사라진다(되튀어 계속 닿지 않게). 보스는 남는다.
      if (this.assault && !enemy.boss && enemy.wallPushUntil <= this.elapsed)
        this.kill(enemy, false)
    })
    if (this.wallZone) {
      // 디펜스: 적이 멘탈벽에 닿으면 멘탈이 깎이고 적은 터진다.
      this.physics.add.overlap(this.wallZone, this.enemies, (_z, e) => {
        const enemy = e as Enemy
        if (enemy.active && !enemy.dying) {
          this.hurt(
            Math.round(UNITS[enemy.kind].dmg * this.staged(this.dmgScale)),
            undefined,
            enemy.x,
          )
          this.kill(enemy, false)
        }
      })
    }

    const boom = {} as Record<UnitKind, Phaser.GameObjects.Particles.ParticleEmitter>
    for (const [kind, v] of Object.entries(this.assault ? UNITS : ENEMIES)) {
      boom[kind as UnitKind] = this.add
        .particles(0, 0, 'spark', {
          speed: { min: 90, max: 320 },
          lifespan: { min: 200, max: 380 },
          scale: { start: 1.6 * TEX, end: 0 },
          tint: Phaser.Display.Color.HexStringToColor(v.fill).color,
          emitting: false,
        })
        .setDepth(6)
    }
    this.boom = boom
    this.shotLines = this.add.graphics().setDepth(6.4)
    this.trail = this.add
      .particles(0, 0, 'trail', {
        lifespan: 150,
        scale: { start: 2 * TEX, end: 0.4 * TEX },
        alpha: { start: 0.85, end: 0 },
        tint: gradeTint(this.opts.hero.weapon.grade),
        emitting: false,
        // 고양이 넷이 쏘면 탄이 넷 배라 꼬리 수를 묶는다 (393번).
        maxAliveParticles: 160,
      })
      .setDepth(5.5)
    // S 등급부터 탄이 흘리는 반짝이 (512번): 작은 별이 흩어지며 사라진다.
    this.twinkle = this.add
      .particles(0, 0, 'twinkle', {
        lifespan: { min: 220, max: 420 },
        speed: { min: 8, max: 46 },
        scale: { start: 1.1 * TEX, end: 0 },
        rotate: { min: 0, max: 180 },
        alpha: { start: 1, end: 0 },
        emitting: false,
        maxAliveParticles: 70,
      })
      .setDepth(5.6)
    this.hitSpark = this.add
      .particles(0, 0, 'spark', {
        speed: { min: 120, max: 260 },
        lifespan: { min: 120, max: 220 },
        scale: { start: 1.6 * TEX, end: 0 },
        tint: [0xffffff, 0xffe08a],
        emitting: false,
        maxAliveParticles: 120,
      })
      .setDepth(7)
    this.createMagic()
    // 총구 화염은 고양이 넷이 함께 쏘아도 모자라지 않게 (393번).
    for (let i = 0; i < 12; i++) {
      this.flashes.push(
        this.add
          .image(0, 0, 'flash')
          .setOrigin(2 / 32, 0.5)
          .setDepth(6)
          .setVisible(false),
      )
    }
    for (let i = 0; i < 20; i++) {
      this.impacts.push(
        this.add.image(0, 0, `impact-${this.opts.hero.weapon.grade}`).setDepth(7).setVisible(false),
      )
    }
    // 알림 글자(멘탈 ±·투기 진압! 같은 말)는 데미지 숫자보다 위에 둔다.
    const popText = () =>
      this.add
        .text(0, 0, '', {
          fontFamily: '"Gowun Dodum", sans-serif',
          fontSize: '20px',
          color: '#ffffff',
          stroke: INK,
          strokeThickness: 5,
          resolution: DPR,
        })
        .setOrigin(0.5)
        .setDepth(9)
        .setVisible(false)
    for (let i = 0; i < 16; i++) this.pops.push(popText())
    this.buyLossText = popText()
    const damageText = (fill: string, stroke: string, thickness: number) =>
      Object.assign(
        this.add
          .text(0, 0, '', {
            fontFamily: '"Jua", "Gowun Dodum", sans-serif',
            fontSize: `${DAMAGE_FONT_PX}px`,
            color: fill,
            stroke,
            strokeThickness: thickness,
            resolution: DPR,
          })
          .setOrigin(0.5)
          .setDepth(8)
          .setVisible(false),
        { punch: null },
      ) as DamageText
    this.damage = new DamagePool(
      Array.from({ length: DAMAGE_POOL }, () => damageText('#ffffff', INK, 5)),
    )
    this.crits = new DamagePool(
      Array.from({ length: CRIT_POOL }, () => damageText('#ffd84d', '#c4123f', 7)),
    )

    for (let i = 0; i < 6; i++)
      this.ripples.push(this.add.image(0, 0, 'wall-ripple').setDepth(7).setVisible(false))

    if (this.mode === 'advance') {
      this.startSegment()
    }
    if (this.assault) {
      this.createAssaultPools()
      this.buyWall = new BuyWall(
        this.buyWallMental(),
        Math.random,
        this.opts.idle ? BUY_WALL.idleRebuildSeconds : undefined,
      )
      this.buyWallFx = new BuyWallFx(this, unitK('order'), this.opts.idle ? IDLE_ORDER_SPEED : 1)
      this.drawBuyWall()
      // 고양이 밑의 이름표와 꾹 눌러 정보 보기 (605번).
      this.dressTags()
      this.watchCatInfo()
      // 자동 전투는 쌓인 벽 앞에서 시작하고, 기존 스테이지는 첫 카드 선택 뒤 벽까지 전진한다.
      if (this.opts.idle) {
        this.createParryLine()
        this.idleWall = this.opts.idle().wall
        this.idleSerial = this.opts.idle().serial
        this.idleQueue = new IdleWallQueueFx(this)
        this.pierceShots = Array.from({ length: 16 }, () =>
          this.add
            .image(0, 0, `bullet-${this.opts.hero.weapon.grade}-0`)
            .setDepth(6.4)
            .setVisible(false),
        )
      }
      if (this.opts.vault?.score) {
        this.startWhale()
      } else {
        this.addWall(
          0,
          this.opts.idle ? this.stopY() : Math.min(this.holdY(), this.stopY() - h * 0.5),
        )
      }
    }

    this.syncHero()
    // 첫 카드는 전장이 열린 뒤 고른다 (339번): 멈춘 채로 Lv.1 카드 고르기를 띄운다.
    this.choosing = true
    this.physics.pause()
    this.pushHud(true)
    // 여기까지 왔으면 전장이 그려진다. 중간에 멈추면 부른 쪽이 기다리다 다시 띄운다 (#836).
    this.opts.onReady?.()
    this.opts.onLevelUp(this.level)
  }

  /** 장르별 소품 (341번): 공격은 위쪽 가장자리의 나무들, 디펜스는 멘탈벽 양 끝의 풀숲. 장식일 뿐 부딪히지 않는다. */
  /** 논리 화면 크기(CSS px). 캔버스 크기(scale)는 배율만큼 크다. */
  private view() {
    return { w: this.scale.width / DPR, h: this.scale.height / DPR }
  }

  /** 멘탈벽의 세로 자리: 화면 아래쪽. */
  private wallY() {
    return this.view().h - wallOffset(this.view().h)
  }

  /** 플레이어의 세로 자리(붙박이, 332·340번): 디펜스는 멘탈벽 뒤(아래)에 숨어 벽 너머로 쏜다. 전진 모드는 처음 자리(아래쪽)다. */
  private playerY() {
    // 방치 화면은 메뉴·편의 단추를 캔버스 밖에 배치하므로 예전 하단 메뉴 여백을 다시 빼지 않는다.
    if (this.opts.idle)
      return this.view().h - 70 - this.wallFlight.strength * (24 + 3 * Math.sin(this.elapsed * 4))
    return this.mode === 'defense' && this.genre.target === 'wall'
      ? this.wallY() + (this.opts.vault ? 78 : 100)
      : this.view().h - (this.assault ? 175 : 140)
  }

  /**
   * 한 줄로 늘어선 자리의 x (393번, mates.ts): 0은 사장냥, 1부터 함께 싸우는 고양이. 디펜스는 멘탈벽 뒤 가운데에 줄 전체를 두고, 전진 모드는 사장냥을
   * 따라다닌다(화면 밖으로 나가지 않게).
   */
  private standX(i: number) {
    const { w } = this.view()
    // 사장냥이 쉬면 (672번) 줄은 고양이들만으로 선다. 보이지 않는 사장냥의 자리(마법이 나가는 곳)는 맨 앞 고양이와 같다.
    const benched = this.benched()
    const line = mateFormation(this.mates.length + (benched ? 0 : 1), w, Boolean(this.opts.idle))
    const off = line[benched ? Math.max(0, i - 1) : i] ?? 0
    if (this.assault) {
      // 공격 판 (413번): 사장냥도 붙박이라, 사장냥을 화면 가운데에 두고 줄을 붙이면 넷일 때 줄이 반 칸 오른쪽으로 밀리고 끝 고양이가 가장자리에
      // 막혀 간격이 좁아졌다. 줄 전체를 레인 가운데에 둔다.
      const { left, width } = this.lane()
      return left + width / 2 + off
    }
    if (this.mode === 'defense' || !this.player) return w / 2 + off
    return Phaser.Math.Clamp(this.player.x + off - line[0], 28, w - 28)
  }

  /** 사장냥이 쉰다 (672번): 전장에 서지 않고 쏘지 않는다. 고양이가 한 마리도 없으면 쉬지 못한다. */
  private benched() {
    return Boolean(this.loadout.heroBenched) && this.loadout.mates > 0
  }

  /** 쉬는 사장냥은 그리지 않는다: 총은 몸을 따라 숨는다(poseGun). */
  private syncHero() {
    if (!this.player) return
    this.player.setVisible(!this.benched())
    this.tagsDressed = ''
  }

  /** 고양이 수를 수치에 맞춘다. 실제 판에서는 늘기만 하고, 개발 서버의 확인 스크립트가 줄이면 뒤에서부터 뺀다. */
  private syncMates() {
    if (!this.player) return
    const want = Phaser.Math.Clamp(Math.floor(this.loadout.mates), 0, MATE_LOOKS.length)
    while (this.mates.length > want) {
      const m = this.mates.pop()
      if (!m) break
      this.tweens.killTweensOf(m)
      m.body.destroy()
      m.gun.destroy()
      m.magicMark.destroy()
      this.tweens.killTweensOf(m.tag)
      m.tag.destroy()
      for (const mark of m.skillMarks) mark.destroy()
    }
    while (this.mates.length < want) this.addMate()
    this.dressTags()
    this.damageStats.mates = this.mates.length
    // 자동 전투에서는 출전한 고양이가 모두 제 스킬을 쓴다 (501번).
    const own = this.loadout.mateMagic
    const awake = own ? this.mates.length : awakenedMateCount(this.loadout)
    this.casters.length = Math.min(this.casters.length, 1 + awake)
    while (this.casters.length < 1 + awake) {
      const index = this.casters.length - 1
      const mate = this.mates[index]
      const clock = new MagicClock()
      for (const magic of SPELLS) {
        const now = isArrowSpell(magic) ? this.arrowElapsed : this.elapsed
        clock.ready(magic, now + (index + 1) * CAST_STAGGER)
      }
      this.casters.push({ mate: index, at: () => ({ x: mate.body.x, y: mate.body.y - 24 }), clock })
      if (own) continue
      this.ring(mate.body.x, mate.body.y, 0xc7a4ff, 64, 500)
      this.glow(mate.body.x, mate.body.y - 24, 0xc7a4ff, 80, 500, 0.8)
      this.pop(
        mate.body.x,
        mate.body.y - 60,
        `${MATE_LOOKS[this.mateLook(index)].name} 마법 각성!`,
        '#e3caff',
        20,
      )
    }
    // 자동 전투 (557번): 마법 표식(✦) 대신 그 고양이가 쓰는 스킬의 그림을 띄운다.
    this.mates.forEach((mate, index) => {
      const skills = own?.[index] ?? []
      mate.magicMark.setVisible(!own && index < awake)
      // C·B등급은 스킬이 없어 아무것도 뜨지 않고, S등급은 두 개가 나란히 뜬다 (561번).
      mate.skillMarks.forEach((mark, i) => {
        mark.setVisible(i < skills.length)
        if (i < skills.length) mark.setTexture(skillMarkKey(skills[i]))
      })
      mate.skillCount = skills.length
    })
    this.damageStats.awakenedMates = awake
    this.damageStats.skillMarks = own ? this.mates.map((_, index) => own[index] ?? []) : []
    this.damageStats.mateSkillLevels = own
      ? this.mates.map((_, index) => this.loadout.mateMagicLevels?.[index] ?? 1)
      : []
  }

  /** 고양이 한 마리가 제자리 위에서 떨어져 내려와 합류한다: 쿵, 고리, 이름. */
  private addMate() {
    const i = this.mates.length
    bakeSkillMarks(this)
    const y = this.mode === 'defense' ? this.playerY() : this.player.y
    const body = this.add
      .image(this.player.x, y, mateKey(this.mateLook(i)))
      .setDisplaySize(HERO_SIZE.w, HERO_SIZE.h)
      .setDepth(5)
    const mate: Mate = {
      tag: makeTag(this),
      magicMark: this.add
        .text(body.x, body.y - 58, '✦', {
          fontSize: '24px',
          color: '#e3caff',
          stroke: '#533b89',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(7)
        .setVisible(false),
      skillMarks: [0, 1, 2].map(() =>
        this.add
          .image(body.x, body.y - SKILL_MARK_RISE, skillMarkKey('water'))
          .setDisplaySize(SKILL_MARK, SKILL_MARK)
          .setDepth(7)
          .setVisible(false),
      ),
      skillCount: 0,
      body,
      gun: this.add
        .image(
          body.x,
          body.y,
          bakeCatGun(
            this,
            this.mateGun(i)?.grade ?? this.opts.hero.weapon.grade,
            mateModel(this.mateLook(i)),
            this.mateLook(i),
          ),
        )
        .setDepth(4.8),
      aim: this.aim,
      // 사장냥과 번갈아 쏘게 연사 간격 안에서 조금씩 어긋나게 시작한다.
      lastFire:
        this.lastFire + (this.attackInterval * (i + 1)) / (Math.max(1, this.loadout.mates) + 1),
      shots: 0,
      drop: this.reducedMotion ? 0 : -150,
      kick: 0,
    }
    this.mates.push(mate)
    // 늘어선 자리가 바뀌었다: 새 고양이는 제자리에서 내려오고 나머지는 옆으로 비켜선다(update가 미끄러지게 옮긴다).
    body.setPosition(this.standX(i + 1), y + mate.drop)
    this.poseGun(body, mate.aim, 0, mate)
    const land = () => {
      const fx = body.x
      const fy = body.y + 30
      this.ring(fx, fy, 0xffffff, 56, 320)
      this.glow(fx, fy - 20, 0xffe7a8, 60, 360, 0.7)
      this.hitSpark.explode(this.fx(14), fx, fy)
      this.pop(fx, body.y - 56, `${MATE_LOOKS[this.mateLook(i)].name} 합류!`, '#ffe08a', 22)
      sfx.mateJoin()
    }
    if (this.reducedMotion) {
      land()
      return
    }
    this.tweens.add({
      targets: mate,
      drop: 0,
      duration: 460,
      ease: 'Bounce.easeOut',
      onComplete: () => {
        // 튀는 끝값이 부동소수 오차로 0이 아닐 수 있어 딱 맞춘다(내려앉아야 쏜다).
        mate.drop = 0
        land()
      },
    })
  }

  // ── 전진 모드의 구간 (364번)

  /** 구간을 연다: 길막 적이 줄지어 위에서 들어온다. */
  private startSegment() {
    const { w } = this.view()
    const spots = formation(SEGMENTS[this.segment], w)
    this.blockersLeft = 0
    for (const spot of spots) {
      const e = this.spawn(spot.kind, [spot.x, spot.y], true)
      if (e) {
        e.blocker = true
        // 스테이지가 뒤로 갈수록 길막 적이 단단하다 (369번).
        e.hp = ENEMIES[spot.kind].hp * this.spec.hpScale
        this.blockersLeft++
      }
    }
  }

  /** 길막 적을 다 잡았다: 다음 구간으로 화면이 올라가거나, 마지막이면 깼다. */
  private segmentCleared() {
    this.segment++
    const last = this.segment >= this.spec.segments
    if (last && !this.spec.boss) {
      // 보스가 없는 스테이지는 마지막 구간을 넘으면 바로 깬다 (369번).
      this.opts.onBanner('돌파!! 멘탈 전진 성공', '#ffd84d')
      this.finish(true, 'clear')
      return
    }
    sfx.levelUp()
    this.opts.onBanner(
      last ? `${BOSS.name} 등장!!` : `구간 돌파! ${this.segment}/${this.spec.segments}`,
      last ? '#ff4f6d' : '#7be0c3',
    )
    this.scrolling = SCROLL_SECONDS
    this.pushHud(true)
  }

  /** 디펜스 보스 스테이지 (509번): 한 판의 한가운데에 보스가 나와 위에서 졸개를 부른다. 보스를 쓰러뜨리면 깬다. */
  private defenseBossStep() {
    if (!this.bossCalled) {
      // 웨이브 판 (690번)의 보스는 마지막 웨이브가 부른다(startWave).
      if (!this.waveTotal && this.elapsed >= DEFENSE_BOSS_SECONDS) {
        this.bossCalled = true
        sfx.levelUp()
        this.opts.onBanner(`${BOSS.name} 등장!!`, '#ff4f6d')
        this.startBoss()
      }
      return
    }
    const boss = this.bossEnemy
    if (
      boss?.active &&
      !boss.dying &&
      this.elapsed - this.lastSummon > bossSummonSeconds(boss.hp, this.bossMax)
    ) {
      this.lastSummon = this.elapsed
      this.summon(boss)
    }
  }

  /** 마지막 보스를 부른다: 화면 위 가운데에서 크게 내려온다. 보통 적 수 제한과 상관없이 나온다. */
  private startBoss() {
    const { w } = this.view()
    const e = this.spawn(BOSS.kind, [w / 2, -90], true)
    if (!e) {
      // 풀이 꽉 차 보스를 못 꺼내면 판이 끝나지 않으니 그대로 깬 것으로 친다.
      this.finish(true, 'clear')
      return
    }
    this.tweens.killTweensOf(e)
    e.boss = true
    this.bossMax = BOSS.hp * this.spec.hpScale
    e.hp = this.bossMax
    e.setScale(ENEMY_K * BOSS.scale)
    e.baseK = ENEMY_K * BOSS.scale
    this.bossEnemy = e
    this.lastSummon = this.elapsed
    this.pushHud(true)
  }

  /** 보스가 졸개를 부른다: 보스 발밑에서 사장냥 쪽으로 부채꼴로 내려간다. */
  private summon(boss: Enemy) {
    const { w } = this.view()
    const count = Math.round(BOSS.summonCount * this.countScale)
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 46
      const x = Phaser.Math.Clamp(boss.x + spread, w * 0.1, w * 0.9)
      this.spawn(this.waveTotal ? this.stageRoster[0] : 'panic', [x, boss.y + 40])
    }
    this.pop(boss.x, boss.y - 70, '다 팔아!!', '#3a86ff', 26)
  }

  // ── 공격 판: 매도벽을 부수고 올라간다 (413번, #573)

  private setArenaMap(map: (typeof ARENA_MAPS)[number]) {
    if (this.bg?.frame.name === map.key && (!this.bg2 || this.bg2.frame.name === map.key)) return
    const { w, h } = this.view()
    for (const bg of [this.bg, this.bg2]) {
      bg?.setTexture(`art-${map.sheet}`, map.key).setDisplaySize(w, h)
    }
  }

  /** 이어지는 배경과 호가 줄·가격 눈금·속도선을 만든다. 고양이는 제자리에 고정한다. */
  private createAssault(w: number, h: number) {
    this.bg2 = this.add.image(0, -h, 'art-street').setOrigin(0).setDisplaySize(w, h)
    // 장난감 보드의 크림색을 유지하면서 전장에 아주 옅은 따뜻한 톤만 더한다.
    this.add.rectangle(0, 0, 4000, 4000, 0xe8b877, 0.04).setOrigin(0).setDepth(0.5)
    this.book = this.add.graphics().setDepth(1)
    this.bossBar = this.add.graphics().setDepth(8.6)
    if (this.opts.idle) {
      this.wallBossLabel = this.add
        .text(0, 0, '', {
          fontFamily: 'Jua, sans-serif',
          fontSize: '12px',
          color: '#fff4ce',
          stroke: '#302643',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 0)
        .setDepth(8.7)
        .setVisible(false)
    }
    this.ladder = this.add.graphics().setDepth(8)
    if (!this.reducedMotion) {
      for (let i = 0; i < 9; i++) {
        this.speedLines.push(
          this.add
            .image(Phaser.Math.Between(20, w - 20), Phaser.Math.Between(-90, h), 'speedline')
            .setDisplaySize(3, Phaser.Math.Between(60, 120))
            .setAlpha(0)
            .setDepth(1.5),
        )
      }
    }
  }

  /** 체결 숫자(물량이 깎이다 "체결!")와 벽 파편. */
  private createAssaultPools() {
    for (let i = 0; i < 14; i++) {
      this.fills.push(
        this.add
          .text(0, 0, '', {
            fontFamily: '"Jua", "Gowun Dodum", sans-serif',
            fontSize: '17px',
            color: '#dff0ff',
            stroke: '#0d2466',
            strokeThickness: 4,
            resolution: DPR,
          })
          .setOrigin(0.5)
          .setDepth(8.5)
          .setVisible(false),
      )
    }
    this.chips = this.add
      .particles(0, 0, 'chip', {
        speed: { min: 60, max: 220 },
        angle: { min: 200, max: 340 },
        lifespan: { min: 380, max: 700 },
        gravityY: 520,
        rotate: { min: 0, max: 360 },
        scale: { start: 1.4 * TEX, end: 0.6 * TEX },
        alpha: { start: 1, end: 0.2 },
        emitting: false,
        maxAliveParticles: 220,
      })
      .setDepth(7)
  }

  /** 벽이 멈춰 서는 줄(맨 아랫줄의 아래 끝): 화면 높이의 34%, 190~320px. 사장냥과 사이에 물량이 내려올 거리를 남긴다. */
  private stopY() {
    if (this.opts.idle) return idleWallLayout(this.lane().width, this.view().h).bottom
    // 벽은 사장냥에게서 멀찍이(위로) 선다: 벽에서 나온 물량이 내려올 거리가 넉넉하다.
    return Phaser.Math.Clamp(this.view().h * 0.24, 150, 240)
  }

  /** 잡몹 구간 동안 다음 벽의 아래 끝. 뒤판의 여백까지 화면 밖에 숨긴다. */
  private holdY() {
    return -16
  }

  private lane() {
    const { w } = this.view()
    return { left: LANE_LEFT, right: w - LANE_RIGHT, width: w - LANE_LEFT - LANE_RIGHT }
  }

  /** 화면 크기가 바뀌어도 고양이는 아래 중앙에 고정한다. 공격 판은 함께 싸우는 고양이까지 한 줄로 가운데에 선다. */
  private moveHero() {
    this.player.setPosition(this.assault ? this.standX(0) : this.view().w / 2, this.playerY())
  }

  /** 벽 하나를 세운다: 줄마다 칸을 꺼내 체력(약한 칸 하나)·물량 글자를 붙인다. 아직 화면 위에 있어도 된다. */
  private addWall(index: number, y: number) {
    const spec = this.assault
    if (!spec || index >= spec.walls.length) return
    const ws = spec.walls[index]
    const cols = wallCols(this.view().w)
    const band = this.add.image(0, 0, 'wall-band').setOrigin(0, 1).setDepth(2.4)
    const price = this.add
      .text(0, 0, '', {
        fontFamily: '"Jua", "Gowun Dodum", sans-serif',
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: '#1d4aa8',
        padding: { x: 3, y: 2 },
        resolution: DPR,
      })
      .setOrigin(1, 0.5)
      .setDepth(8.2)
    const target = assaultPrice(spec, index + 1)
    price.setText(`${target.toLocaleString()}`)
    const wall: WallState = {
      map: this.opts.idle
        ? arenaMap(this.idleWall)
        : this.opts.vault
          ? arenaMap(this.opts.vault.mapWall)
          : stageArenaMap(this.opts.mapStage ?? 1),
      classic: Boolean(this.opts.idle) && classicWall(this.idleWall),
      spec: ws,
      index,
      y,
      cols: 1,
      cells: [],
      left: 0,
      band,
      price,
      arrived: false,
      broken: false,
      base: 0,
    }
    // 매도벽은 칸으로 나누지 않은 덩어리다 (416번). 줄이 여럿이면 길게 늘이지 않고 같은 크기의 벽을 한 층씩 위로 쌓는다. 층마다 그 줄의 체력을 갖고,
    // 맨 아래 층부터 맞아 부서져도 위층은 제자리에 남는다.
    for (let row = 0; row < Math.max(1, ws.rows); row++) {
      const hp = rowHps(ws.cellHp * (1 + row * 0.15), cols).reduce((a, b) => a + b, 0)
      // 칸이 여럿이던 때는 퍼지는 마법·불길이 칸 여러 개를 한꺼번에 맞혔다. 덩어리라 그만큼 덜 단단하게 둔다.
      const e = this.spawnCell(wall, row, 0, hp * CHUNK_HP, false)
      if (e) {
        wall.cells.push(e)
        wall.left++
      }
    }
    this.layoutWall(wall)
    this.placeWall(wall)
    this.walls.push(wall)
  }

  private spawnCell(wall: WallState, row: number, col: number, hp: number, weak: boolean) {
    const texture = this.wallTexture(wall, 0)
    const e = this.enemies.get(0, 0, texture) as Enemy | null
    if (!e) return null
    e.setTexture(texture).enableBody(true, 0, 0, true, true).setAlpha(1).setAngle(0).setDepth(2.5)
    e.bossShot = undefined
    e.kind = 'cell'
    e.blocker = false
    e.boss = false
    e.dying = false
    e.wallPushUntil = 0
    e.slowUntil = 0
    e.slowFactor = 1
    e.stunUntil = 0
    e.chilled = false
    e.tintKind = 0
    e.kbx = 0
    e.kby = 0
    e.look = 0
    e.walkOffset = 0
    e.born = this.elapsed
    e.hp = hp
    e.maxHp = hp
    ;(e.body as Phaser.Physics.Arcade.Body).setImmovable(true)
    // 자동 전투의 남은 물량은 뒤 벽의 글자처럼 피해 숫자(깊이 8)보다 위에 둔다 (#914).
    const label = this.add
      .text(0, 0, '', { ...WALL_LABEL_STYLE })
      .setOrigin(0.5)
      .setDepth(this.opts.idle ? 8.5 : 2.6)
    const shares = cellShares(hp, hp)
    label.setText(this.cellLabel(shares))
    e.cell = { wall, row, col, label, shares, crack: 0, weak }
    this.paint(e)
    return e
  }

  /** 매도벽 한 층의 높이: 정사각형 블록 한 줄. 층이 여럿이어도 늘이지 않고 이 높이로 쌓는다. */
  private layerHeight() {
    if (this.opts.idle) return idleWallLayout(this.lane().width, this.view().h).height
    return (this.lane().width - CELL_GAP) / 6 + CELL_GAP
  }

  /** 남은 층(아래부터). */
  private wallLayers(wall: WallState) {
    return wall.cells
      .filter((e) => e.active && !e.dying && e.cell)
      .sort((a, b) => (a.cell?.row ?? 0) - (b.cell?.row ?? 0))
  }

  /** 층이 서는 자리(아래부터 0): 아래층이 부서져도 바뀌지 않는다. */
  private layerSlot(wall: WallState, e: Enemy) {
    return Math.max(0, (e.cell?.row ?? wall.base) - wall.base)
  }

  /** 지금 벽 전체 높이: wall.y에서 남은 맨 위층의 위 끝까지. */
  private wallHeight(wall: WallState) {
    const top = this.wallLayers(wall).reduce((m, e) => Math.max(m, this.layerSlot(wall, e)), 0)
    return (top + 1) * this.layerHeight()
  }

  /** 지금 맞는 층(남은 맨 아래 층)의 아래 끝 y. 물량은 여기서 나온다. */
  private frontY(wall: WallState) {
    const front = this.frontLayer(wall)
    return front ? wall.y - this.layerSlot(wall, front) * this.layerHeight() : wall.y
  }

  private wallTexture(wall: WallState, crack: number) {
    const aspect = (this.lane().width / wall.cols - CELL_GAP) / (this.layerHeight() - CELL_GAP)
    return sellWallTexture(this, wall.map, wall.spec.boss, crack, aspect, wall.classic)
  }

  /** 칸 크기를 화면 폭에 맞춘다(만들 때와 화면 크기가 바뀔 때, 층이 부서졌을 때). */
  private layoutWall(wall: WallState) {
    const lane = this.lane()
    const cellW = lane.width / wall.cols
    for (const e of this.wallLayers(wall)) {
      e.setTexture(this.wallTexture(wall, e.cell?.crack ?? 0)).setDisplaySize(
        cellW - CELL_GAP,
        this.layerHeight() - CELL_GAP,
      )
      ;(e.body as Phaser.Physics.Arcade.Body).setSize(e.width, e.height, true)
    }
    wall.band.setDisplaySize(lane.width + 8, this.wallHeight(wall) + 8)
  }

  /** 벽과 층·글자를 지금 y에 놓는다(오를 때 매 프레임). 층마다 제자리(layerSlot)에 선다: 아래층이 부서진 자리는 비워 둔다. */
  private placeWall(wall: WallState) {
    const lane = this.lane()
    const cellW = lane.width / wall.cols
    const layer = this.layerHeight()
    for (const e of this.wallLayers(wall)) {
      const c = e.cell
      if (!c) continue
      const x = lane.left + (c.col + 0.5) * cellW
      const y = wall.y - (this.layerSlot(wall, e) + 0.5) * layer
      e.setPosition(x, y)
      c.label.setPosition(x, y + 1)
    }
    wall.band.setPosition(lane.left - 4, wall.y + 4)
    // 벽 옆의 가격 표는 뺐다(416번): 가격은 위 HUD에만 보인다.
    wall.price.setVisible(false)
    if (this.opts.idle && !wall.broken) {
      // 명중이 벽을 부순 프레임에는 스냅샷의 벽 번호가 먼저 넘어가 있다: 그때 화면의 다음 벽은 스냅샷의 맨 앞 벽이라 그 체력도 함께 넘긴다.
      const snapshot = this.opts.idle()
      this.idleQueue?.draw(this.idleWall, wall.y, lane.left, lane.width, layer, [
        { wall: snapshot.wall, hp: snapshot.hp, maxHp: snapshot.maxHp },
        ...(snapshot.upcoming ?? []),
      ])
    }
  }

  /** 벽 칸에 적는 물량. 자동 전투는 "매도" 없이 몇 주인지만 적는다 (507번). */
  private cellLabel(shares: number) {
    const text = `${shares.toLocaleString()}주`
    return this.opts.idle ? text : `매도 ${text}`
  }

  /** 서킷브레이커 (#593): 벽의 남은 체력은 그대로 두고 rows층으로 다시 쌓는다(층마다 같은 몫). */
  private restackWall(wall: WallState, rows: number) {
    const layers = this.wallLayers(wall)
    const total = layers.reduce((sum, e) => sum + e.hp, 0)
    // 층 순서(row)가 겹치지 않게 남은 층의 맨 위 다음 번호부터 쌓는다: 같은 번호면 둘 다 맨 아래 층으로 보여 범위 공격을 함께 맞는다.
    let row = layers.reduce((top, e) => Math.max(top, e.cell?.row ?? 0), -1) + 1
    // 다시 쌓은 벽은 남은 맨 아래 층부터 wall.y에 붙여 세운다.
    wall.base = layers.length > 0 ? Math.min(...layers.map((e) => e.cell?.row ?? 0)) : row
    for (let n = layers.length; n < rows; n++) {
      const e = this.spawnCell(wall, row++, 0, 1, false)
      if (e) wall.cells.push(e)
    }
    wall.left = wall.cells.length
    const all = this.wallLayers(wall)
    for (const e of all) {
      e.hp = total / all.length
      e.maxHp = e.hp
      if (e.cell) {
        e.cell.crack = 0
        e.cell.shares = cellShares(e.hp, e.hp)
        e.cell.label.setText(this.cellLabel(e.cell.shares))
      }
      e.setTexture(this.wallTexture(wall, 0))
    }
  }

  /** 칸이 맞았다: 금이 가고(4단계 그림) 조각이 튀고, 남은 물량이 깎여 보인다. */
  private crackCell(e: Enemy) {
    const c = e.cell
    if (!c) return
    const crack = Math.min(CELL_CRACKS - 1, Math.floor((1 - e.hp / e.maxHp) * CELL_CRACKS))
    if (crack > c.crack) {
      c.crack = crack
      e.setTexture(this.wallTexture(c.wall, crack))
      this.chips?.explode(this.fx(4 + crack * 2), e.x, e.y + 6)
      this.ring(e.x, e.y + e.displayHeight * 0.35, 0xffd58a, 30 + crack * 10, 180)
      this.playSound('thud')
    } else if (Math.random() < 0.35) {
      this.chips?.explode(1, e.x, e.y + 8)
    }
    const shares = cellShares(e.maxHp, e.hp)
    if (shares !== c.shares && e.hp > 0) {
      c.shares = shares
      c.label.setText(this.cellLabel(shares))
    }
  }

  /** 칸 하나가 부서졌다: 처음 물량이 깎이며 "체결!", 조각이 쏟아진다. 벽의 마지막 칸이면 벽이 무너진다. */
  private cellBroken(e: Enemy) {
    const c = e.cell
    if (!c) return
    e.cell = null
    c.label.destroy()
    this.shatterWallLayer(e)
    this.chips?.explode(this.fx(28), e.x, e.y)
    this.ring(e.x, e.y, 0xffdf9e, Math.min(150, e.displayWidth * 0.6), 300)
    this.glow(e.x, e.y, 0xffefc4, 65, 160, 0.65)
    // 자동 전투에서는 벽 아래에 띄운다: 벽 자리에는 곧 다음 벽의 남은 물량이 선다 (#914).
    const fillY = this.opts.idle ? e.y + this.layerHeight() / 2 + 36 : e.y
    this.fill(e.x, fillY, cellShares(e.maxHp, e.maxHp), '#bfe0ff')
    // 적 풀은 돌려 쓰니 부서진 칸은 벽에서 바로 뺀다(같은 객체가 물량으로 다시 나올 수 있다).
    c.wall.cells = c.wall.cells.filter((o) => o !== e)
    c.wall.left = c.wall.cells.length
    // 위층은 내려앉지 않고 제자리에 남는다. 뒤 판 높이만 남은 맨 위층에 맞춘다.
    if (c.wall.left > 0) {
      this.layoutWall(c.wall)
      this.placeWall(c.wall)
    }
    this.playSound('thud')
    if (c.wall.left <= 0 && !c.wall.broken) this.wallCollapse(c.wall)
  }

  /** 풀의 적과 분리한 벽 조각: 블록 무늬를 유지한 채 양옆으로 튄다. */
  private shatterWallLayer(e: Enemy) {
    if (this.reducedMotion) return
    for (let i = 0; i < 6; i++) {
      const direction = (i - 2.5) / 2.5
      const piece = this.add
        .image(e.x, e.y, e.texture.key)
        .setName('wall-fragment')
        .setDepth(7)
        .setScale(e.scaleX, e.scaleY)
        .setCrop((i * e.width) / 6, 0, e.width / 6, e.height)
      this.tweens.add({
        targets: piece,
        x: e.x + direction * 75,
        y: e.y - 30 - (1 - Math.abs(direction)) * 25,
        angle: direction * 16,
        duration: 150,
        ease: 'Quad.easeOut',
        onComplete: () =>
          this.tweens.add({
            targets: piece,
            x: piece.x + direction * 45,
            y: piece.y + 100,
            angle: direction * 40,
            alpha: 0,
            duration: 320,
            ease: 'Quad.easeIn',
            onComplete: () => piece.destroy(),
          }),
      })
    }
  }

  /** 벽이 무너진다: 판이 내려앉으며 파편과 먼지, 가격이 한 칸 뛰고, 사장냥이 쭉 치고 오른다. 다음 벽이 위에서 내려온다. */
  private wallCollapse(wall: WallState) {
    const spec = this.assault
    if (!spec) return
    wall.broken = true
    this.wallsBroken++
    // 벽 하나를 통째로 무너뜨리면 경험치를 한 번에 더 준다 (#700).
    const moved = this.idleMoved
    this.idleMoved = false
    // 전장 가운데의 "매도벽 격파!"·"EXP +n" 글자는 띄우지 않는다 (701번). 메인 화면의 자동 전투는 경험치를 쓰지 않는다(gainXp가 무시): 글자만 떠 있었다.
    if (!moved && !this.wallCards()) this.gainXp(wallBreakXp(xpToNext(this.level)))
    this.sinceBreak = 0
    this.stuck = 0
    // 치고 오르는 동안 화면이 쭉 내려가 남아 있던 물량이 사장냥에게 쏟아져 맞았다: 남은 물량은 벽과 함께 체결되고, 치고 오르는 동안은 맞지 않는다.
    // 자동 전투에서는 체결시키지 않는다 (720번): 벽이 부서져도 날아오던 매도 물량은 그대로 내려와 매수벽·매수 주문과 부딪힌다.
    if (!this.opts.idle) this.sweepFlows(wall.y)
    this.invulnUntil = Math.max(
      this.invulnUntil,
      this.elapsed + ASSAULT_MOTION.breakSeconds + ASSAULT_MOTION.dashSeconds + 0.5,
    )
    const lane = this.lane()
    const burstY = wall.y - 12
    const centerX = this.view().w / 2
    this.ring(centerX, burstY, 0xffe5a3, lane.width * 0.75, 380)
    const bursts = this.wallFlight.strength > 0.35 ? 1 : 7
    for (let i = 0; i < bursts; i++) {
      const x = lane.left + ((i + 0.5) * lane.width) / bursts
      // 중앙부터 바깥으로 짧게 연쇄 폭발. 벽이 교체되어도 좌표는 고정한다.
      this.time.delayedCall(this.reducedMotion ? 0 : Math.abs(i - (bursts - 1) / 2) * 35, () => {
        this.chips?.explode(this.fx(18), x, burstY)
        this.boom.cell.explode(this.fx(10), x, burstY)
        this.glow(x, burstY, 0xffd58a, 34, 180, 0.55)
      })
    }
    this.glow(this.view().w / 2, wall.y - 20, 0xbfe0ff, lane.width * 0.45, 380, 0.5)
    this.tweens.add({
      targets: wall.band,
      alpha: 0,
      scaleY: wall.band.scaleY * 0.3,
      duration: 360,
      ease: 'Quad.easeIn',
      onComplete: () => wall.band.destroy(),
    })
    wall.price.setBackgroundColor('#e8434f').setText(`▲ ${wall.price.text}`)
    sfx.crumble()
    sfx.crash()
    haptic.medium()
    if (this.opts.idle) {
      this.idleTransition = true
      // 빨리 부순 벽일수록 다음 벽이 빨리 나온다 (606번): 부서지는 족족 이어진다. 물러난 벽(부순 것이 아니다)은 전과 같다.
      // 벽 앞에 서기도 전에 부쉈으면 가장 빠르다.
      this.idlePace = moved ? 1 : idleBreakPace(wall.arrived ? this.elapsed - this.wallStoodAt : 0)
      const pace = this.idlePace
      // 빨리 부술수록 고양이들이 더 빨리 달려 나간다 (608번).
      if (!moved) this.momentum = idleMomentum(pace, this.momentum)
      this.time.delayedCall((this.reducedMotion ? 450 : 160) * pace, () => {
        for (const old of this.walls) {
          old.price.destroy()
          if (old.band.active) old.band.destroy()
        }
        this.walls = []
        this.wallsBroken = 0
        const snapshot = this.opts.idle?.()
        this.idleWall = snapshot?.wall ?? this.idleWall
        this.idleSerial = snapshot?.serial
        const map = arenaMap(this.idleWall)
        if (this.wallFlight.strength > 0.05) this.rollingMap = map
        else {
          this.rollingMap = null
          this.setArenaMap(map)
        }
        // 벽이 깊어질수록 미션처럼 물량이 잦고 무거워진다 (493번).
        Object.assign(spec, idleAssaultSpec(this.idleWall, snapshot?.maxHp))
        this.countScale = spec.enemyCount
        this.speedScale = spec.enemySpeed
        this.dmgScale = spec.enemyDmg
        if (spec.enemyHp !== this.hpScale) {
          // 열 벽마다 물량의 수량이 는다 (498번): 주문서에 적힌 주식 수도 새로 칠한다.
          this.hpScale = spec.enemyHp
          bakeOrders(this, this.sellScale(), true)
          this.buyWall?.resize(this.buyWallMental())
        }
        // The next wall takes the exact position of the first queued wall.
        const spacing = idleWallLayout(this.lane().width, this.view().h).spacing
        this.addWall(0, Math.min(wall.y, this.stopY()) - spacing)
        this.idleTransition = false
        this.runRush = 0.95 * pace
      })
      return
    }
    const total = spec.walls.length
    this.pushHud(true)
    this.opts.onWallGain?.(spec.tick, spec.startPrice)
    if (this.wallsBroken >= total) {
      if (this.bossEnemy?.active && !this.bossEnemy.dying) {
        this.opts.onBanner(`대량 매도벽 돌파! ${ASSAULT_BOSS.name}을 잡아라`, '#ff4f6d')
      }
      this.assaultCheckClear()
    } else {
      // 주가 상승 연출(onWallGain)만 표시해 같은 돌파 알림이 전장을 겹쳐 가리지 않게 한다.
      this.nextWallIn = ASSAULT_MOTION.breakSeconds
    }
    this.pushHud(true)
  }

  /** 보스 벽이 화면에 들어오면 큰손도 등장한다. 이동 중 벽을 깨도 보스를 건너뛸 수 없다. */
  private startWhale(wall?: WallState) {
    const spec = this.assault
    if (!spec || (this.bossEnemy?.active && !this.bossEnemy.dying)) return
    const mid = Boolean(wall?.spec.mid)
    const e = this.spawn('whale', [this.view().w / 2, (wall?.y ?? 0) - 40], true)
    if (!e) return
    if (wall) wall.bossStarted = true
    this.tweens.killTweensOf(e)
    e.boss = true
    this.bossMid = mid
    this.bossMax = mid ? spec.midBossHp : spec.bossHp
    e.hp = this.bossMax
    e.maxHp = this.bossMax
    if (wall) {
      e.setScale(unitK('whale') * (mid ? 0.8 : 1))
      e.wallBoss = this.opts.idle ? wallBoss(this.idleWall) : null
      const tile = e.wallBoss?.tile
      if (tile != null) {
        bakeWallBoss(this, tile)
        e.setTexture(wallBossKey(tile, 0))
      }
    } else {
      e.setTexture('vault-guard')
      this.guardianFlames = new GuardianFlames(this)
      this.guardianJaw = createGuardianJaw(this)
      this.placeGuardian(e)
      e.body?.setSize(e.width * 0.92, e.height * 0.72, true)
    }
    e.baseK = e.scaleX
    e.setDepth(3.5)
    this.bossEnemy = e
    this.lastSummon = this.elapsed
    sfx.levelUp()
    this.opts.onBanner(
      wall
        ? mid
          ? `${MID_BOSS_NAME} 등장! 중간 매도벽`
          : `${e.wallBoss?.name ?? ASSAULT_BOSS.name} 등장!! 대량 매도벽`
        : spec.name,
      '#ff4f6d',
    )
    this.pushHud(true)
  }

  private placeGuardian(boss: Enemy) {
    const { w, h } = this.view()
    const top = 76
    const scale = Math.min((w * 1.24) / boss.width, Math.max(1, h * 0.58 - top) / boss.height)
    boss.setScale(scale).setPosition(w / 2, top + boss.displayHeight / 2)
  }

  /** 매수벽이 불붙은 뒤 금고 시계로 1초마다 다섯 번 피해를 준다. 재건된 벽으로 불이 옮겨 붙지는 않는다. */
  private updateWallBurn(seconds: number) {
    const burn = this.wallBurn
    if (!burn) return
    const wall = this.buyWall
    const lane = this.lane()
    const x = lane.left + burn.impact * lane.width
    while (
      wall?.active &&
      wall.breaks === burn.breaks &&
      burn.ticks < Math.min(BREATH_SECONDS, Math.floor(seconds))
    ) {
      burn.ticks++
      this.hitBuyWall(Math.ceil(GUARDIAN_BASE_WALL_HP * 0.01), x, true)
    }
    if (seconds >= BREATH_SECONDS) {
      this.wallBurn = undefined
      this.guardianFlames?.clearWall()
      return
    }
    const bottom = burn.bottom
    this.guardianFlames?.drawWall(
      lane.left,
      lane.width,
      bottom - (lane.width * CELL_TEX.h) / CELL_TEX.w,
      bottom,
      x,
      seconds,
    )
  }

  /** 타격 직전 몸을 당겼다가 불길과 함께 내민다. 매수벽에 명중하면 그 자리에서 불이 번진다. */
  private guardianBreath(boss: Enemy) {
    const interval = 4.5
    let age = this.elapsed - this.lastSummon
    const wall = this.buyWall
    const x = this.player.x
    const lane = this.lane()
    const y = wall?.active
      ? this.buyWallY() + 36 - (lane.width * CELL_TEX.h) / CELL_TEX.w
      : this.player.y
    if (age >= interval) {
      this.lastSummon = this.elapsed
      age = 0
      sfx.guardianBreath()
      this.breathTarget = { x, y }
      this.ring(x, y, 0xffc354, 38, 420)
      if (wall?.active) {
        this.wallBurn = {
          ticks: 0,
          breaks: wall.breaks,
          impact: (x - lane.left) / lane.width,
          bottom: this.buyWallY() + 32,
        }
        this.hitBuyWall(Math.ceil(GUARDIAN_BASE_WALL_HP / 3), x)
      }
    }

    const charge = Phaser.Math.Clamp((age - interval + 0.52) / 0.52, 0, 1)
    const seconds = age / simScale(IDLE_GAME_SPEED)
    this.updateWallBurn(seconds)
    const firing = this.breathTarget !== undefined && seconds < BREATH_SECONDS
    const recovery = this.breathTarget !== undefined && !firing && seconds < BREATH_SECONDS + 0.2
    if (!charge && !firing && !recovery) {
      this.breathTarget = undefined
      if (this.guardianFire) {
        this.guardianFlames?.hideJet()
        this.guardianJaw?.setVisible(false)
        this.guardianFire.destroy()
        this.guardianFire = undefined
        this.placeGuardian(boss)
      }
      return
    }
    this.guardianFire ??= this.add.graphics().setDepth(8.35)
    const jet = firing ? seconds : 0
    const reach = firing ? 1 : Phaser.Math.Clamp((charge - 0.83) / 0.17, 0, 1)
    const strength = firing ? 1 : charge
    this.placeGuardian(boss)
    const settle = Phaser.Math.Clamp((seconds - BREATH_SECONDS) / 0.2, 0, 1)
    const thrust = firing
      ? 0.35 + 0.65 * Math.exp(-seconds * 6)
      : recovery
        ? 0.35 * (1 - settle)
        : -charge * charge + 2 * reach
    boss.y += boss.displayHeight * 0.085 * thrust
    const target = this.breathTarget ?? { x, y }
    const open = firing
      ? 1
      : recovery
        ? 1 - Phaser.Math.SmoothStep(settle, 0, 1)
        : Phaser.Math.SmoothStep(charge, 0, 0.72)
    const mouthY = this.guardianJaw
      ? poseGuardianJaw(this.guardianJaw, boss, open)
      : boss.y + boss.displayHeight * 0.39
    this.guardianFlames?.drawJet(boss.x, mouthY, target.x, target.y, reach, strength, this.elapsed)
    drawGuardianBreath(
      this.guardianFire,
      boss.x,
      mouthY,
      target.x,
      target.y,
      charge,
      jet,
      reach,
      strength,
    )
  }

  /**
   * 큰손이 시장가 매도를 쏟아 낸다: 양옆으로 퍼지지 않고 큰손 바로 앞(발밑)에서 한 줄로 이어 나와 곧게 내려온다. 화가 나면(체력 반 아래) 대량 매도도 하나.
   */
  private whaleSummon(boss: Enemy) {
    const { w } = this.view()
    const count = Math.round(ASSAULT_BOSS.summonCount * this.countScale)
    if (boss.wallBoss || this.bossMid) {
      const name = boss.wallBoss?.name ?? '매도고래'
      const art = bossAttackArt(this, name)
      const total = count + Number(boss.hp <= this.bossMax / 2)
      for (let i = 0; i < total; i++) {
        const y = boss.y + 26 + (i % 3) * 8
        const shot = this.spawn(i === count ? 'bulk' : 'market', [boss.x, y])
        if (!shot) continue
        shot.setTexture(art.key)
        shot.bossShot = {
          boss: name,
          spread: total > 1 ? (2 * i) / (total - 1) - 1 : 0,
          originX: boss.x,
          originY: y,
          distance: Math.max(48, this.buyWallY() - y),
        }
      }
      this.pop(boss.x, boss.y + 62, art.name, art.color, 20)
      return
    }
    const x = Phaser.Math.Clamp(boss.x, LANE_LEFT + 10, w - LANE_RIGHT - 10)
    for (let i = 0; i < count; i++) {
      // 같은 자리에 겹치지 않게 앞뒤로 줄지어 세우고, 좌우로는 아주 조금만 어긋나게 한다.
      this.spawn('market', [x + (i % 2 ? 6 : -6), boss.y + 34 + i * 24])
    }
    if (boss.hp <= this.bossMax / 2) this.spawn('bulk', [boss.x, boss.y + 40])
    this.pop(boss.x, boss.y + 62, '전량 매도!!', '#ffffff', 22)
  }

  /** 큰손을 잡았다: 남은 대량 매도벽 칸이 한꺼번에 금이 간다("큰손이 손을 뗐다"). 벽까지 다 부수면 깬다. */
  private whaleDown() {
    haptic.heavy()
    // 멈칫은 두지 않는다 (536번).
    const mid = this.bossMid
    this.bossMid = false
    // 방치형의 큰손은 별도 적이다. 처치 보너스를 벽 명중으로 보고하면
    // 벽에 닿은 공격 없이도 서버가 벽을 돌파시킨다.
    if (this.opts.idle) {
      this.opts.onBanner('큰손 격파!', '#ffd84d')
      return
    }
    const last = this.walls.find((wl) => (mid ? wl.spec.mid : wl.spec.boss) && !wl.broken)
    if (last) {
      this.opts.onBanner(
        mid ? '중간 큰손 격파! 매도벽이 흔들린다' : '큰손 격파!! 대량 매도벽이 흔들린다',
        '#ffd84d',
      )
      // 벽은 한 묶음이라 남은 층 체력의 합에 비례한 한 방을 맨 아래 층에 넣고, 넘친 몫은 위층으로 이어진다.
      const front = this.frontLayer(last)
      const total = last.cells.reduce(
        (sum, e) => (e.active && !e.dying && e.cell ? sum + e.maxHp : sum),
        0,
      )
      if (front) this.hit(front, total * ASSAULT_BOSS.wallBreak, -Math.PI / 2, 'lightning')
    }
    // 중간 큰손을 잡아도 판은 계속된다. 다음 벽은 붕괴 즉시 이미 등장했다.
    if (mid) return
    this.assaultCheckClear()
  }

  /** 짧은 붕괴 연출 뒤 다음 벽을 보이게 세우고, 돌파 속도로 전장을 올린다. */
  private startRush() {
    if (!this.assault || this.over) return
    this.rushLeft = 0
    this.sinceBreak = 0
    this.lastFlow = this.elapsed
    // 첫 프레임부터 벽 아래쪽이 보인다. 도착 위치와 거리를 둬 배경·호가 줄도 함께 흐른다.
    this.addWall(this.wallsBroken, Math.max(32, this.stopY() - 160))
    this.opts.onBanner('매도벽을 부수고 다음 벽으로!', '#3a7bea')
  }

  /** 잡몹 구간(#593) 동안 화면 밖에서 대기하는 다음 벽: 아직 깨지지 않는다. */
  private held(e: Enemy) {
    return Boolean(e.cell && this.rushLeft > 0 && !e.cell.wall.arrived)
  }

  /**
   * 매도벽 너머 (457번): 공격 판에서 화면에 들어온 가장 아래의 성한 매도벽보다 위(벽 너머)에 있는 적은 총알·마법이 닿지 않는다. 벽이 막는다. 벽 칸과
   * 큰손(벽과 함께 싸운다)은 빼고, 자동 조준도 이런 적은 노리지 않는다.
   */
  private beyondWall(e: Enemy) {
    if (!this.assault || e.boss) return false
    // 매도벽은 한 묶음이다: 맨 아래 층만 맞고, 그 뒤(위)의 층은 범위 공격에도 맞지 않는다. 넘친 피해는 hit()이 다음 층으로 넘긴다.
    if (e.cell) return this.behindLayer(e)
    let top = Number.NEGATIVE_INFINITY
    for (const wall of this.walls) {
      if (wall.broken || wall.y <= 0 || this.wallLayers(wall).length === 0) continue
      top = Math.max(top, wall.y - this.wallHeight(wall))
    }
    return e.y < top
  }

  /** 매도벽의 맨 아래(맞는) 층이 아닌 층인가. 맨 아래 층 = 남은 층 가운데 row가 가장 작은 것. */
  private behindLayer(e: Enemy) {
    const c = e.cell
    if (!c) return false
    for (const o of c.wall.cells) {
      if (o !== e && o.active && !o.dying && o.cell && o.cell.row < c.row) return true
    }
    return false
  }

  /** 매도벽의 지금 맞는 층(맨 아래 층). */
  private frontLayer(wall: WallState): Enemy | null {
    let front: Enemy | null = null
    for (const o of wall.cells) {
      if (!o.active || o.dying || !o.cell) continue
      if (!front || o.cell.row < (front.cell?.row ?? 0)) front = o
    }
    return front
  }

  /** Reconcile the existing renderer with saved progress, without client rewards or stage resets. */
  private syncIdleWall() {
    if (!this.opts.idle) return
    const snapshot = this.opts.idle()
    this.wallFlight.update(
      snapshot.wall,
      performance.now(),
      !this.reducedMotion && !snapshot.circuitSeconds && !this.circuit,
    )
    if (this.idleTransition) return
    if (!this.idleWall) {
      this.idleWall = snapshot.wall
      this.idleSerial = snapshot.serial
    }
    const wall = this.walls.find((w) => !w.broken)
    if (!wall) return
    // 번호가 같아도 serial이 바뀌면 새 벽이다 (546번).
    if (snapshot.wall !== this.idleWall || snapshot.serial !== this.idleSerial) {
      // 번호가 내린 것은 부순 것이 아니라 옮긴 것이다(환생, 테스트판의 벽 고르기).
      this.idleMoved = snapshot.wall < this.idleWall
      if (this.circuit) this.endCircuit()
      if (this.bossEnemy?.active) this.kill(this.bossEnemy, false)
      for (const cell of [...wall.cells]) if (cell.active && !cell.dying) this.kill(cell, false)
      return
    }
    // 스냅샷은 이미 맞힌 피해까지 든 값이다 (532번): 벽이 바닥나면 스냅샷의 벽 번호가 넘어가 위에서 곧바로 부서진다.
    // 칸의 체력이 0이 되지 않게만 막는다(서킷브레이커 앞에서 넘친 피해가 기다리는 벽).
    const cells = this.wallLayers(wall)
    for (const cell of cells) {
      cell.maxHp = snapshot.maxHp / Math.max(1, cells.length)
      const hp = Math.max(1e-6, snapshot.hp / Math.max(1, cells.length))
      if (cell.hp !== hp) {
        cell.hp = hp
        this.crackCell(cell)
      }
    }
  }

  /** 개발 화면 검사: 보이는 매도벽이 공격 불가 상태인지 확인한다. */
  inspectWalls() {
    return this.walls
      .filter((wall) => !wall.broken)
      .map((wall) => ({
        index: wall.index,
        upcoming: this.idleQueue?.inspect() ?? [],
        bottom: wall.y + 4,
        /** 벽의 왼쪽·오른쪽 끝 (arrowWallCheck.mjs). */
        left: this.lane().left,
        right: this.lane().left + this.lane().width,
        arrived: wall.arrived,
        held: wall.cells.some((e) => this.held(e)),
        hp: wall.cells.reduce((sum, e) => sum + e.hp, 0),
        /** 남은 층(아래부터)의 체력과 최대 체력: 한 묶음이라 맨 아래 층만 깎여야 한다. */
        layers: this.wallLayers(wall).map((e) => ({ hp: e.hp, maxHp: e.maxHp })),
      }))
  }

  /** 화면에 남은 매도 물량(벽 칸·큰손 빼고)이 위(fromY)에서부터 차례로 체결된다. */
  private sweepFlows(fromY: number) {
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy
      if (!e.active || e.dying || e.cell || e.boss) continue
      // 자동 전투 (504번): 벽이 부서질 때 체결되는 것은 매도 물량뿐이다. 습격으로 온 몬스터는 남아 계속 내려온다.
      if (this.opts.idle && !isOrder(e.kind)) continue
      const delay = this.reducedMotion ? 0 : Math.min(420, Math.max(0, e.y - fromY) * 0.6)
      e.dying = true
      if (e.body) e.body.enable = false
      this.time.delayedCall(delay, () => {
        if (!e.active) return
        e.dying = false
        this.kill(e, true)
      })
    }
  }

  /** 자동 전투의 매수벽이 무너질 때 (494·584번): 매도 물량과 습격 몬스터가 모두 사라진다. 벽 칸과 큰손은 그대로 남는다. */
  private clearIdleEnemies() {
    this.panicRushLeft = 0
    for (const child of [...this.enemies.getChildren()]) {
      const e = child as Enemy
      if (!e.active || e.cell || e.boss) continue
      e.dying = false
      this.kill(e, false)
    }
  }

  /** 마지막 벽까지 다 부수고 큰손도 없으면 깼다: 클리어 연출을 보이고 결과로 넘어간다. */
  private assaultCheckClear() {
    if (this.opts.idle) return
    const spec = this.assault
    if (!spec || this.over) return
    const bossAlive = Boolean(this.bossEnemy?.active && !this.bossEnemy.dying)
    if (this.wallsBroken >= spec.walls.length && !bossAlive) {
      this.opts.onBanner('모든 매도벽 돌파!', '#ffd84d')
      haptic.success()
      this.clearShow()
      this.finish(true, 'clear', this.reducedMotion ? 900 : CLEAR_SHOW_MS)
    }
  }

  /**
   * 공격 판 클리어 연출: 화면이 금빛으로 번쩍이고, 남은 물량이 모두 체결되며, "매도벽 돌파!"와 오른 비율이 크게 찍힌다. 위에서 색종이가 쏟아지고
   * 하늘 곳곳에서 불꽃이 터지며 사장냥이 펄쩍 뛴다.
   */
  private clearShow() {
    const spec = this.assault
    if (!spec) return
    const { w, h } = this.view()
    this.sweepFlows(0)
    sfx.fanfare()
    this.time.delayedCall(350, () => sfx.celebrate())
    const flash = this.add
      .rectangle(w / 2, h / 2, w, h, 0xfff2b0)
      .setDepth(20)
      .setAlpha(0.85)
      .setBlendMode(Phaser.BlendModes.ADD)
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 650,
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    })
    const style = {
      fontFamily: '"Jua", "Gowun Dodum", sans-serif',
      color: '#ffe066',
      stroke: '#7a2e00',
      strokeThickness: 8,
      align: 'center',
      resolution: DPR,
    }
    const title = this.add
      .text(w / 2, h * 0.36, '매도벽 돌파!', { ...style, fontSize: '46px' })
      .setOrigin(0.5)
      .setDepth(22)
      .setScale(0)
    const pct = ((this.assaultNow() - spec.startPrice) / spec.startPrice) * 100
    const sub = this.add
      .text(w / 2, h * 0.36 + 52, '', {
        ...style,
        fontSize: '30px',
        color: '#ff6b7a',
        stroke: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(22)
      .setAlpha(0)
    const count = { n: 0 }
    this.tweens.add({
      targets: title,
      scale: 1,
      duration: 420,
      ease: 'Back.easeOut',
      onComplete: () =>
        this.tweens.add({ targets: title, scale: 1.08, duration: 380, yoyo: true, repeat: -1 }),
    })
    this.tweens.add({
      targets: count,
      n: pct,
      delay: 300,
      duration: 900,
      ease: 'Cubic.easeOut',
      onStart: () => sub.setAlpha(1),
      onUpdate: () => sub.setText(`▲ +${count.n.toFixed(1)}%`),
    })
    // 색종이 비.
    const confetti = this.add
      .particles(0, -10, 'confetti', {
        x: { min: 0, max: w },
        speedY: { min: 160, max: 320 },
        speedX: { min: -60, max: 60 },
        rotate: { start: 0, end: 540 },
        scale: { min: 0.7 * TEX, max: 1.2 * TEX },
        lifespan: h / 0.16,
        quantity: this.reducedMotion ? 1 : 3,
        frequency: 40,
        tint: [0xffd84d, 0xff6b7a, 0x6cc8ff, 0x8be38f, 0xc49bff, 0xffffff],
      })
      .setDepth(21)
    this.time.delayedCall(1400, () => confetti.stop())
    // 불꽃놀이: 하늘 곳곳에서 차례로.
    const colors = [0xffd84d, 0xff6b7a, 0x6cc8ff, 0x8be38f, 0xffa64d]
    const bursts = this.reducedMotion ? 3 : 8
    for (let i = 0; i < bursts; i++) {
      this.time.delayedCall(120 + i * 190, () => {
        const x = w * (0.15 + Math.random() * 0.7)
        const y = h * (0.1 + Math.random() * 0.35)
        const c = colors[i % colors.length]
        const r = 70 + Math.random() * 40
        this.ring(x, y, c, r, 520)
        this.time.delayedCall(90, () => this.ring(x, y, 0xffffff, r * 0.6, 420))
        this.glow(x, y, c, 90, 480, 1)
        this.boltFx.explode(this.fx(24), x, y)
        this.fireFx.explode(this.fx(14), x, y)
        this.playSound('boom')
      })
    }
  }

  /**
   * 체결 글자: 물량이 0까지 깎인 뒤 "체결!"이 떠오르며 사라진다(매도벽 칸·큰손). countdown이 거짓이면 깎이는 수량 없이 "체결!"만
   * 뜬다(매도 티켓, 544번).
   */
  private fill(x: number, y: number, shares: number, color = '#dff0ff', countdown = true) {
    if (this.fills.length === 0) return
    const t = this.fills[this.fillIndex++ % this.fills.length]
    this.tweens.killTweensOf(t)
    const { w } = this.view()
    const px = Phaser.Math.Clamp(x, 30, w - 30)
    t.setColor(color)
      .setPosition(px, y - 6)
      .setAlpha(1)
      .setScale(0.9)
      .setVisible(true)
    const filled = () => {
      t.setText('체결!').setScale(1.25)
      this.tweens.add({
        targets: t,
        y: y - 40,
        scale: 1,
        alpha: 0,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => t.setVisible(false),
      })
    }
    if (countdown) {
      t.setText(`${shares.toLocaleString()}주`)
      const counter = { n: shares }
      this.tweens.add({
        targets: counter,
        n: 0,
        duration: this.reducedMotion ? 1 : 240,
        ease: 'Quad.easeOut',
        onUpdate: () => t.setText(`${(Math.round(counter.n / 10) * 10).toLocaleString()}주`),
        onComplete: filled,
      })
    } else {
      // 매도 티켓 (544번): 깎이는 수량 없이 바로 "체결!"이 떠오르며 사라진다.
      filled()
    }
    this.playSound('coin')
  }

  /** 매도 물량은 벽에서 나온다: 벽 아래 끝에서 튀어나오며 벽 면에 먼지와 파편이 인다. 벽 앞에 오래 막힐수록 잦다. */
  private spawnFlow(wall: WallState) {
    const y = this.frontY(wall)
    const out = this.spawnFlowAt(wall.spec.mix, y + 6)
    for (const e of out) {
      this.chips?.explode(this.fx(2), e.x, y - 4)
      this.boom.cell.explode(this.fx(2), e.x, y - 2)
    }
  }

  /** 매도 물량 한 번: 길 아무 데서나 y에서 나온다. 시장가는 떼로. 나온 물량을 돌려준다. */
  private spawnFlowAt(mix: AssaultWall['mix'], y: number): Enemy[] {
    const out: Enemy[] = []
    const spec = this.assault
    if (!spec) return out
    const lane = this.lane()
    const kind = pickFlow(mix, Math.random())
    // 벽 틈(부서진 칸) 자리에서 나오면 좋고, 아니면 길 아무 데나. 벽 바로 앞에서 나온다.
    // 벽이 한 덩어리라(416번) 벽 앞 아무 데서나 나온다.
    const x = lane.left + 16 + Math.random() * (lane.width - 32)
    if (kind === 'market' || kind === 'panic') {
      const n =
        kind === 'panic'
          ? Math.min(4, swarmSize(spec, Math.random()))
          : swarmSize(spec, Math.random())
      // Fit the whole group before placing it, so edge spawns keep their spacing.
      const span = Math.min((n - 1) * (kind === 'panic' ? 34 : 22), lane.width - 32)
      const left = Phaser.Math.Clamp(x - span / 2, lane.left + 16, lane.right - 16 - span)
      const reverse = Math.random() < 0.5
      for (let i = 0; i < n; i++) {
        const e = this.spawn(kind, [
          left + (span * i) / Math.max(1, n - 1),
          y + (kind === 'panic' ? (reverse ? n - i - 1 : i) * 9 : (i % 2) * 18),
        ])
        if (e) out.push(e)
      }
    } else {
      const e = this.spawn(kind, [x, y])
      if (e) out.push(e)
    }
    return out
  }

  /**
   * 공격 판의 한 프레임: 지금 벽이 멈춤 줄에 닿기 전이면 오르고(벽을 막 뚫었으면 쭉 치고 오르다 천천히), 닿으면 멈춰 쏜다. 오르는 만큼 배경·호가 줄·
   * 가격 눈금·벽·물량이 함께 내려간다. 벽 앞(또는 다가오는 벽)에서 물량이 나온다.
   */
  private assaultStep(dt: number) {
    const spec = this.assault
    if (!spec) return
    const { h } = this.view()
    if (this.nextWallIn > 0) {
      this.nextWallIn = Math.max(0, this.nextWallIn - dt)
      if (this.nextWallIn === 0) {
        // 벽마다 끊는다 (671번): 무너지는 모습을 다 본 뒤 멈춰 카드를 고르고, 고르면 다음 벽으로 오른다.
        if (this.wallCards()) {
          this.rushAfterPick = true
          this.offerCard()
          return
        }
        this.startRush()
      }
    }
    this.sinceBreak += dt
    const wall = this.walls.find((wl) => !wl.broken)
    let move = 0
    const rushing = this.rushLeft > 0
    if (wall && !wall.arrived) {
      move = this.opts.idle
        ? (idleWallLayout(this.lane().width, this.view().h).spacing * dt) / (0.45 * this.idlePace)
        : climbSpeed(this.sinceBreak, this.reducedMotion) * dt
      const stop = rushing ? this.holdY() : this.stopY()
      if (rushing) this.rushLeft = Math.max(0, this.rushLeft - dt)
      if (wall.y + move >= stop) {
        move = Math.max(0, stop - wall.y)
      }
      if (!rushing && wall.y + move >= stop) {
        wall.arrived = true
        this.wallStoodAt = this.elapsed
        this.stuck = 0
        if (wall.index === 0) {
          this.opts.onBanner('매도벽을 부수고 다음 벽으로!', '#3a7bea')
        }
        this.pushHud(true)
      }
    } else if (wall?.arrived) {
      // 벽 앞에 오래 막힐수록 물량이 잦아진다(spawnSeconds). 자동 전투는 끝이 없어 그대로 두면 막힌 벽에서 영영 못 벗어나므로 두 배까지만 잦아진다 (494번).
      this.stuck = this.opts.idle ? Math.min(IDLE_STUCK_MAX, this.stuck + dt) : this.stuck + dt
    }
    const support = this.buyWall?.step(dt)
    if ((this.buyWall && !this.buyWall.active) || support?.retreat) {
      move = -(support?.retreat ?? 0)
      if (wall) wall.arrived = false
    }
    if (support?.rebuilt) {
      // 새 매수벽이 서도 몬스터는 밀지 않는다 (458번). 무너질 때 미는 것(0.35초)은 그대로다.
      this.opts.onBanner('새 매수벽 등장!', '#7be0c3')
    }
    if (support) this.launchBuyOrders(support.fireCount, dt)
    if (this.barrageLeft > 0) {
      // 매수세례 (503번): 매수벽이 짧은 동안 굵은 매수 주문을 쏟아 낸다.
      const every = ACTIVES.barrage.seconds / ACTIVES.barrage.shots
      const lane = this.lane()
      this.barrageClock += dt
      while (this.barrageLeft > 0 && this.barrageClock >= every) {
        this.barrageClock -= every
        this.barrageLeft--
        this.buyWallFx?.launch(
          buyOrderX(lane.left, lane.width),
          this.buyWallY(),
          this.buyOrderDamage() * ACTIVES.barrage.power,
          true,
        )
      }
    }
    if (this.stopLossPending) this.stopLoss()
    if (this.stopLossToss !== null) {
      const target = this.magicTargets().find(this.isSiege)
      const y = target ? target.y + target.displayHeight / 2 : this.stopY()
      if (!this.buyWallFx || this.buyWallFx.stepToss(dt, this.view().w / 2, y)) {
        const damage = this.stopLossToss
        this.stopLossToss = null
        this.stopLossLand(damage)
      }
    }
    this.buyWallFx?.step(dt, (x, fromY, toY, damage, barrage) => {
      // 매수 주문이 벽에 닿으면 서버에 제 종류로 알린다: 탄의 횟수 예산을 쓰지 않는다 (매수세례 503번, 보통 매수 주문 514번).
      this.reportAs = barrage ? 'barrage' : 'buy'
      const targets = this.magicTargets().filter(
        (e) =>
          Math.abs(e.x - x) <= Math.max(16, e.displayWidth * 0.45) &&
          e.y <= fromY + 12 &&
          e.y >= toY - 12,
      )
      const hit = targets.sort((a, b) => b.y - a.y)[0]
      if (!hit) return damage
      if (!this.isVaultGuardian(hit)) this.glow(x, hit.y, 0xffbb79, 28, 180)
      // 매수 주문과 매도 물량은 서로 수량만큼 상쇄한다: 남은 매수는 계속 날아간다. 허매도는 수량 없이 사라지고, 몬스터·벽은 매수를 다 받는다.
      if (hit.kind === 'fake') {
        this.hit(hit, hit.hp, -Math.PI / 2, 'bullet')
        return damage
      }
      if (quantityOrder(hit.kind) && !hit.boss && !hit.cell) {
        const { used, left } = crossOrders(damage, hit.hp)
        this.hit(hit, used, -Math.PI / 2, 'bullet')
        return left
      }
      this.hit(hit, damage, -Math.PI / 2, 'bullet')
      return 0
    })
    this.reportAs = null
    this.drawBuyWall()
    // 벽 앞에서는 멈춰 서서 쏘고, 벽을 부수면 다음 벽까지 걸어간다 (493번): 배경도 그때만 흐른다.
    // 질주의 기세 (608번): 벽을 연달아 빨리 부수면 벽 앞에 멈춘 틈에도 배경이 빠르게 흘러 달리는 느낌이 끊기지 않는다.
    this.momentum = Math.max(0, this.momentum - dt / IDLE_MOMENTUM_FADE)
    const dash = this.reducedMotion ? 0 : this.momentum
    this.runClock += dt * (1 + dash * (IDLE_MOMENTUM_RUN - 1))
    const walkScroll = Math.max(
      this.idleAdvancing && !this.reducedMotion
        ? Math.max(move, dt * (this.runRush > 0 ? 620 : 95))
        : move,
      dt * dash * IDLE_MOMENTUM_SCROLL,
    )
    // 고속 구간에서는 벽 칸의 순간이동 거리를 배경에 그대로 더하지 않는다.
    const flight = this.wallFlight.strength
    const scroll = walkScroll * (1 - flight) + dt * IDLE_MOMENTUM_SCROLL * 1.2 * flight
    this.climbV = dt > 0 ? scroll / dt : 0
    this.groundV = this.climbV
    this.climbed += scroll
    if (scroll !== 0) {
      for (const bg of [this.bg, this.bg2]) {
        if (!bg) continue
        bg.y += scroll * 0.5
        if (bg.y >= h) {
          bg.y -= 2 * h
          const map = this.rollingMap
          if (map && bg.frame.name !== map.key)
            bg.setTexture(`art-${map.sheet}`, map.key).setDisplaySize(this.view().w, h)
        }
        if (bg.y < -h) bg.y += 2 * h
      }
    }
    if (this.rollingMap && !flight) {
      this.setArenaMap(this.rollingMap)
      this.rollingMap = null
    }
    for (const wl of this.walls) {
      wl.y += move
      if (!wl.broken) {
        this.placeWall(wl)
        // 잡몹 구간의 다음 벽은 화면 밖에서 기다린다.
        const a = rushing && !wl.arrived ? 0 : 1
        for (const c of wl.cells) if (c.active && !c.dying) c.setAlpha(a)
      } else wl.price.y += move
    }
    if (wall && !rushing && wall.y > 0 && !wall.bossStarted && (wall.spec.boss || wall.spec.mid)) {
      this.startWhale(wall)
    }
    // 무너진 벽의 이름표가 화면 아래로 빠지면 치운다.
    this.walls = this.walls.filter((wl) => {
      if (wl.broken && wl.price.y > h + 30) {
        wl.price.destroy()
        return false
      }
      return true
    })
    if (wall && wall.y > -20 && !this.over) {
      // 잡몹 구간 (#593)에는 화면 맨 위에 멈춘 다음 벽이 더 잦게 물량을 쏟아 낸다.
      const every = rushing
        ? rushSpawnSeconds(wall.spec, spec)
        : spawnSeconds(wall.spec, spec, this.stuck, wall.arrived)
      if (this.elapsed - this.lastFlow > every) {
        this.lastFlow = this.elapsed
        this.spawnFlow(wall)
      }
    }
    const boss = this.bossEnemy
    if (boss?.active && !boss.dying && this.opts.vault?.score) {
      // 금고 기본 배속에서 6초에 한 번. 전투 시계를 따라 일시정지 중에는 쏘지 않는다.
      this.guardianBreath(boss)
    } else if (
      boss?.active &&
      !boss.dying &&
      this.elapsed - this.lastSummon > whaleSummonSeconds(boss.hp, this.bossMax)
    ) {
      this.lastSummon = this.elapsed
      this.whaleSummon(boss)
    }
    this.drawClimb(dt)
    this.climbV = dt > 0 ? move / dt : 0
  }

  /**
   * 매수 주문 한 장의 피해. 자동 전투는 그 벽의 시장가 매도 한 장과 같은 수량이다 (710·711번): 강화도 팀의 덤도 없다. 스테이지는
   * 공격력 × 바탕 피해다.
   */
  private buyOrderDamage() {
    return this.opts.idle
      ? idleBuyOrderDamage(this.sellScale()) * this.boost('boostBuy') * this.averaging
      : this.loadout.damage * BUY_WALL.orderDamage
  }

  /** 물타기 (591번): 도는 동안 매수 주문이 매수벽이 깎인 만큼 세진다. */
  private get averaging() {
    return this.buyWall && this.elapsed < this.averagingUntil
      ? averagingMult(this.buyWall.hp, this.buyWall.maxHp)
      : 1
  }

  /**
   * 손절 (591번): 매수벽의 남은 체력 절반을 버리고 그만큼 매도벽을 한 번 친다. 매수벽이 무너져 있거나 칠 벽이 아직 없으면(벽 사이를 달리는 중)
   * 기다렸다가 친다. 물타기는 붙지 않고 매수공격 2배(588번)는 붙는다(서버도 같다). 매수벽의 반쪽을 뚝 떼어 매도벽으로 던지고, 그것이 닿을 때
   * 피해가 들어간다(592번). 움직임을 줄인 화면에서는 던지지 않고 바로 친다.
   */
  private stopLoss() {
    const wall = this.buyWall
    if (!wall?.active || this.idleTransition || this.circuit || this.stopLossToss !== null) return
    if (!this.magicTargets().some(this.isSiege)) return
    this.stopLossPending = false
    const lost = wall.sacrifice(ACTIVES.stopLoss.ratio)
    const order = idleBuyOrderDamage(this.sellScale()) * this.boost('boostBuy')
    const damage = stopLossDamage(order, lost, wall.maxHp)
    const x = this.view().w / 2
    this.buyWallFx?.impact(x, false)
    this.pop(x, this.buyWallY() - 55, `손절 -${shareLabel(lost)}`, '#8fc4ff', 22)
    if (damage > 0 && this.buyWallFx && !this.reducedMotion) {
      this.buyWallFx.tear()
      this.stopLossToss = damage
      haptic.medium()
    } else if (damage > 0) this.stopLossLand(damage)
    this.drawBuyWall()
  }

  /** 손절의 한 방이 매도벽에 닿는다. 날아가는 사이에 벽이 무너졌으면 칠 것이 없다. */
  private stopLossLand(damage: number) {
    const target = this.magicTargets().find(this.isSiege)
    if (!target) return
    const x = this.view().w / 2
    const y = target.y + target.displayHeight / 2
    this.glow(x, y, 0x8fc4ff, 150, 420)
    this.glow(x, y, 0xffffff, 70, 220)
    if (!this.reducedMotion) this.cameras.main.shake(260, 0.008)
    this.reportAs = 'stoploss'
    this.hit(target, damage, -Math.PI / 2, 'crit')
    this.reportAs = null
    sfx.crumble()
    haptic.medium()
  }

  /** 지금까지 띄운 매수 주문의 수: 훑기·물결 패턴의 차례다 (712번). */
  private buyLaunched = 0

  /** 손을 댄 자리로 쏘려고 모아 둔 주문의 수와 다음 한 장까지의 시계 (720번). */
  private aimQueue = 0
  private aimClock = 0
  /** 한 번 쏘고 다음에 쏘기까지의 시간(전투 초)의 어림과 마지막으로 쏜 때: 모아 둔 주문을 그 사이에 고르게 편다. */
  private aimPeriod = 1.5
  private volleyAt = -1

  /** 자동 전투에서 화면을 누르고 있는가 (718번). */
  private aiming() {
    return Boolean(this.opts.idle) && this.input.activePointer.isDown
  }

  private launchBuyOrders(count: number, dt = 0) {
    if (count > 0) {
      const gap = this.elapsed - this.volleyAt
      if (this.volleyAt >= 0 && gap > 0 && gap < 6) this.aimPeriod = (this.aimPeriod + gap) / 2
      this.volleyAt = this.elapsed
      // 손을 댄 자리로 쏘기 (718~720번): 자동 전투에서 화면을 누르고 있으면 한꺼번에 쏘지 않고 모아 두었다가 누른 자리로 한 장씩 이어 쏜다.
      if (this.aiming()) {
        if (this.aimQueue === 0)
          this.aimClock = aimEvery(this.aimPeriod, count, BUY_WALL.shotsPerSell)
        this.aimQueue += count
      } else this.launchPattern(count)
    }
    this.stepAim(dt)
  }

  /** 양옆 패턴으로 쏜다: 출전 탭에서 패턴을 고르던 것(712번)은 없앴다 (723번). */
  private launchPattern(count: number) {
    const lane = this.lane()
    for (let i = 0; i < count; i++) {
      const shot = buyLaunch(BUY_PATTERN, lane.left, lane.width, this.buyLaunched++)
      this.buyWallFx?.launch(
        shot.x,
        this.buyWallY(),
        this.buyOrderDamage(),
        false,
        shot.sway,
        shot.phase,
        // 계단·쐐기: 처지는 주문은 그 거리만큼 늦게 뜬다 (713번). 모두 매수벽에서 출발한다.
        shot.behind,
      )
    }
  }

  /** 모아 둔 주문을 누른 자리의 한 줄로 한 장씩 빠르게 이어 쏜다 (720번). 손을 떼면 남은 것은 양옆 패턴으로 나간다. */
  private stepAim(dt: number) {
    if (this.aimQueue <= 0) return
    if (!this.aiming()) {
      const rest = this.aimQueue
      this.aimQueue = 0
      this.launchPattern(rest)
      return
    }
    if (!this.buyWall?.active) return
    const lane = this.lane()
    this.aimClock += dt
    while (this.aimQueue > 0) {
      const every = aimEvery(this.aimPeriod, this.aimQueue, BUY_WALL.shotsPerSell)
      if (this.aimClock < every) break
      this.aimClock -= every
      this.aimQueue--
      const shot = buyAim(this.input.activePointer.worldX, lane.left, lane.width)
      this.buyWallFx?.launch(
        shot.x,
        this.buyWallY(),
        this.buyOrderDamage(),
        false,
        0,
        0,
        0,
        AIM_SPEED,
      )
    }
  }

  private circuitBarrier() {
    const lane = this.lane()
    return { left: lane.left, width: lane.width, y: (this.stopY() + this.buyWallY()) / 2 }
  }

  /** 거래 정지 동안 전투 시계·탄·적은 멈추고 주문 대기와 멘탈 회복만 진행한다. */
  private circuitStep(dt: number) {
    const c = this.circuit
    if (!c) return
    const remaining = this.opts.idle?.().circuitSeconds ?? 0
    // 자동 전투의 정지는 서버가 끝낸다. 화면의 시계는 실제보다 빨리 가므로, 서버가 끝냈다고 할 때까지는 차단벽이 열리기 직전에서
    // 멈춰 둔다: 그러지 않으면 정지가 남았는데 차단벽이 먼저 열려 사라진다 (595번). 끝나면 그때 열린다.
    const target =
      this.opts.idle && remaining > 0
        ? Math.min(CIRCUIT_BREAKER.seconds - CIRCUIT_BREAKER.openSeconds, c.elapsed + dt)
        : c.elapsed + dt
    const recovered = c.step(Math.max(0, target - c.elapsed))
    // 자동 전투에는 멘탈이 없다: 매도 물량을 받아 내는 매수벽이 그 몫을 되채운다 (#913).
    if (this.opts.idle) this.buyWall?.recover(recovered)
    else this.mental = Math.min(this.loadout.maxMental, this.mental + recovered)
    this.marketStats.recovered += recovered
    const { w, h } = this.view()
    const wall = this.circuitWall
    const barrier = this.circuitBarrier()
    // 거래 정지 동안 매도·매수 주문이 대기 줄에 잔뜩 쌓인다. 매도가 훨씬 많다(CIRCUIT_BREAKER.sellEvery·buyEvery).
    const open = c.elapsed < CIRCUIT_BREAKER.seconds - CIRCUIT_BREAKER.stopBefore
    this.circuitSellClock += dt
    while (open && wall && this.circuitSellClock >= CIRCUIT_BREAKER.sellEvery) {
      this.circuitSellClock -= CIRCUIT_BREAKER.sellEvery
      const r = Math.random()
      this.spawn(r < 0.6 ? 'order' : r < 0.9 ? 'market' : 'bulk', [
        barrier.left + barrier.width * (0.08 + Math.random() * 0.84),
        wall.y + 20 + Math.random() * 30,
      ])
    }
    this.circuitBuyClock += dt
    while (open && this.buyWall?.active && this.circuitBuyClock >= CIRCUIT_BREAKER.buyEvery) {
      this.circuitBuyClock -= CIRCUIT_BREAKER.buyEvery
      this.buyWallFx?.launch(
        barrier.left + barrier.width * (0.08 + Math.random() * 0.84),
        this.buyWallY(),
        this.buyOrderDamage(),
      )
    }
    this.launchBuyOrders(this.buyWall?.stepOrders(dt * 0.2) ?? 0, dt * 0.2)
    const sells = (this.enemies.getChildren() as Enemy[])
      .filter((e) => e.active && !e.dying && isOrder(e.kind) && !e.cell && !e.boss)
      .sort((a, b) => b.y - a.y)
    for (const e of sells) {
      this.circuitSellQueue.move(e, dt, barrier, 'sell')
      ;(e.body as Phaser.Physics.Arcade.Body).updateFromGameObject()
    }
    this.buyWallFx?.holdOrders(dt, barrier)
    if (wall) {
      wall.band.setAlpha(1)
      for (const e of wall.cells) {
        e.setAlpha(1)
        e.cell?.label.setAlpha(1)
      }
    }
    const gained = Math.round(c.recovery * c.progress)
    const note = this.opts.idle
      ? !this.buyWall?.active
        ? ''
        : c.recovery > 0
          ? `매수벽 회복 +${shareLabel(gained)}`
          : '매수벽 충전 완료'
      : c.recovery > 0
        ? `멘탈 회복 +${gained}`
        : '멘탈 충전 완료'
    this.circuitFx?.draw(c, w, h, this.player.x, this.player.y, this.reducedMotion, barrier, note)
    this.player.setTexture('hero-idle')
    this.poseGun(this.player, this.aim, 0)
    for (const [i, mate] of this.mates.entries()) {
      mate.body.setTexture(mateKey(this.mateLook(i)))
      this.poseGun(mate.body, mate.aim, 0, mate)
    }
    this.pushHud(true)
    if (!c.done) return
    this.endCircuit()
  }

  private endCircuit() {
    const c = this.circuit
    if (!c) return
    const wall = this.circuitWall
    this.circuitFx?.destroy()
    this.circuitFx = null
    this.circuit = null
    if (wall) {
      wall.arrived = true
      this.wallStoodAt = this.elapsed
      wall.band.setAlpha(1)
      for (const e of wall.cells) {
        e.setAlpha(1)
        e.cell?.label.setAlpha(1)
      }
      this.rushLeft = 0
      this.stuck = 0
      this.marketStats.formedWalls++
      this.marketStats.formedPieces += c.assembled
      this.marketStats.wallHpAfter = wall.cells.reduce((sum, e) => sum + e.hp, 0)
    }
    this.circuitWall = null
    this.circuitSellQueue.clear()
    this.buyWallFx?.endCircuit()
    this.invulnUntil = Math.max(this.invulnUntil, this.elapsed + 1.2)
    this.lastFlow = this.elapsed
    if (this.opts.idle) this.circuitShownAt = `${this.idleWall}:${this.idleSerial}`
    this.opts.onBanner('거래 재개! 대기 주문이 출발합니다!', '#ffce7a')
    if (!this.paused && !this.choosing && !this.stopped && !this.over) this.physics.resume()
  }

  /** 개발 서버의 회귀 검사에서 실제 생성·회복·정지 상태를 읽는다. */
  inspectMarket() {
    return {
      ...this.marketStats,
      arena: { front: this.bg?.frame.name, back: this.bg2?.frame.name },
      boss: this.bossEnemy?.active
        ? {
            hp: this.bossEnemy.hp,
            maxHp: this.bossEnemy.maxHp,
            texture: this.bossEnemy.texture.key,
            name: this.bossEnemy.wallBoss?.name,
          }
        : null,
      bossShots: (this.enemies.getChildren() as Enemy[])
        .filter((enemy) => enemy.active && enemy.bossShot)
        .map((enemy) => ({ texture: enemy.texture.key, x: enemy.x, y: enemy.y })),
      parry: this.parryBand?.visible
        ? { y: this.parryBand.y, chain: this.parry.chain, caption: this.parryLabel?.text }
        : null,
      guardianJetVisible: this.guardianFlames?.jetVisible ?? false,
      simSpeed: this.simSpeed,
      /** 절전 모드 (607번): 전장을 그리고 있는가, 그리고 도는 빈도의 상한(보통은 60, 760번). */
      drawing: this.cameras.main.visible,
      fpsLimit: this.game.loop.fpsLimit,
      /** 다음 벽으로 넘어가는 빠르기 (606번): 1이면 보통, 작을수록 빠르다. */
      idlePace: this.idlePace,
      /** 질주의 기세 (608번)와 지금 배경이 흐르는 빠르기(px/초). */
      flight: this.wallFlight.strength,
      momentum: this.momentum,
      groundV: this.groundV,
      climbed: this.climbed,
      nextWallIn: this.nextWallIn,
      /** 날아가는 총알 수. */
      bullets: (this.bullets.getChildren() as Bullet[]).filter((b) => b.active).length,
      /** 날아가는 스킬(화살 등)의 자리: 당기는 중인 화살은 뺀다 (arrowWallCheck.mjs). */
      skillShots: this.waters
        .filter((shot) => shot.active && shot.drawRemaining <= 0)
        .map((shot) => ({ spell: shot.spell, x: shot.x, y: shot.y })),
      /** 화면에 남은 매도 물량·몬스터 수(벽 칸·큰손 빼고). */
      flows: (this.enemies.getChildren() as Enemy[]).filter(
        (e) => e.active && !e.dying && !e.cell && !e.boss,
      ).length,
      /** 화면의 몬스터(매도 물량·벽 칸·큰손 빼고)의 자리와 내려오는 빠르기 (monsterPullCheck.mjs). */
      monsters: (this.enemies.getChildren() as Enemy[])
        .filter((e) => e.active && !e.dying && !e.cell && !e.boss && !isOrder(e.kind))
        .map((e) => ({ kind: e.kind, y: e.y, velocityY: e.body?.velocity.y ?? 0 })),
      /** 화면의 매도 물량(날아가는 매도 주문)의 자리와 내려오는 빠르기 (monsterPullCheck.mjs, 754번). */
      orders: (this.enemies.getChildren() as Enemy[])
        .filter((e) => e.active && !e.dying && !e.cell && !e.boss && isOrder(e.kind))
        .map((e) => ({ kind: e.kind, y: e.y, velocityY: e.body?.velocity.y ?? 0 })),
      pushedEnemies: (this.enemies.getChildren() as Enemy[])
        .filter((e) => e.active && !e.dying && e.wallPushUntil > this.elapsed)
        .map((e) => ({ y: e.y, velocityY: e.body?.velocity.y })),
      actives: {
        rally: Math.max(0, this.rallyUntil - this.elapsed),
        barrageLeft: this.barrageLeft,
        limitUp: Math.max(0, this.limitUpUntil - this.elapsed),
        averaging: Math.max(0, this.averagingUntil - this.elapsed),
        stopLossPending: this.stopLossPending,
      },
      /** 지금 매수 주문 한 장의 피해 (물타기·매수공격 2배 포함). */
      buyOrder: this.buyOrderDamage(),
      buyWall: this.buyWall
        ? {
            hp: this.buyWall.hp,
            maxHp: this.buyWall.maxHp,
            breaks: this.buyWall.breaks,
            shots: this.buyWall.shots,
            sells: this.buyWall.sells,
            rebuildLeft: this.buyWall.rebuildLeft,
            retreatLeft: this.buyWall.retreatLeft,
            playerX: this.player.x,
            playerY: this.player.y,
            wallY: this.buyWallY(),
            feedback: this.buyWallFx?.inspect(),
            /** 지금 떠 있는 "매수 -N주" (#915): 글자와 좌우 끝(px). */
            lossNote: this.buyLossText?.visible
              ? {
                  text: this.buyLossText.text,
                  left: this.buyLossText.x - this.buyLossText.displayWidth / 2,
                  right: this.buyLossText.x + this.buyLossText.displayWidth / 2,
                }
              : null,
          }
        : null,
      /** 지금 떠 있는 데미지 숫자의 자리 (#914). onWall은 매도벽(맨 앞 벽의 칸과 뒤 벽)에 뜬 숫자다. */
      numbers: [...this.damage.slots, ...this.crits.slots]
        .filter((slot) => slot.item.visible && slot.owner)
        .map((slot) => ({
          x: slot.item.x,
          y: slot.item.y,
          onWall:
            this.pierceOwners.includes(slot.owner as object) || Boolean((slot.owner as Enemy).cell),
        })),
      circuit: this.circuit
        ? {
            elapsed: this.circuit.elapsed,
            assembled: this.circuit.assembled,
            barrier: this.circuitBarrier(),
            caption: this.circuitFx?.caption ?? '',
            queuedBuy: this.buyWallFx?.queuedOrders ?? 0,
            queuedSell: this.circuitSellQueue.size,
          }
        : null,
      sellOrders: (this.enemies.getChildren() as Enemy[]).flatMap((e, id) =>
        e.active && !e.dying && isOrder(e.kind) && !e.cell && !e.boss
          ? [{ id, x: e.x, y: e.y, hp: e.hp }]
          : [],
      ),
      projectiles: (this.bullets.getChildren() as Bullet[]).flatMap((b, id) =>
        b.active
          ? [{ id, x: b.x, y: b.y, expiresAt: b.life, remainingMs: b.life - this.elapsed * 1000 }]
          : [],
      ),
      battleSeconds: this.elapsed,
      running: Boolean(this.opts.idle && !this.circuit && !this.paused),
      runRush: this.runRush,
      catTextures: [this.player.texture.key, ...this.mates.map((mate) => mate.body.texture.key)],
      /** 늘어선 자리 (599번): 사장냥과 고양이의 x, 그리고 고양이마다의 생김새 번호. */
      stand: {
        y: this.player.y,
        tags: [this.heroTag, ...this.mates.map((mate) => mate.tag)].map((tag) =>
          tag?.visible ? tag.text : null,
        ),
        xs: [this.player.x, ...this.mates.map((mate) => mate.body.x)],
        /** 사장냥이 서 있는가(쉬면 그리지 않는다, 672번)와 지금까지 쏜 발수. */
        heroVisible: this.player.visible,
        heroShots: this.heroShots,
        looks: this.mates.map((_, i) => this.mateLook(i)),
      },
      mental: this.mental,
      maxMental: this.loadout.maxMental,
      physicsPaused: this.physics.world.isPaused,
    }
  }

  /** 지나가는 호가 줄(길 위의 옅은 가로줄)과 오르는 동안의 속도선. */
  private drawClimb(dt: number) {
    const spec = this.assault
    const book = this.book
    const ladder = this.ladder
    if (!spec || !book || !ladder) return
    const { h } = this.view()
    const lane = this.lane()
    const step = 46
    const off = this.climbed % step
    book.clear()
    for (let y = off - step; y < h; y += step) {
      book.fillStyle(0xffffff, 0.07)
      book.fillRect(lane.left, y, lane.width, step / 2)
      book.fillStyle(0x8fb8ff, 0.35)
      book.fillRect(lane.left - 6, y, 4, step / 2)
      book.fillRect(lane.right + 2, y, 4, step / 2)
    }
    // 오른쪽 가격 눈금은 뺐다 (416번).
    ladder.clear()
    // 속도선: 오를 때만, 빠를수록 짙게.
    const speed = this.climbV
    const k = Phaser.Math.Clamp(
      (speed - ASSAULT_MOTION.drift * 0.5) / (ASSAULT_MOTION.dash - ASSAULT_MOTION.drift),
      0,
      1,
    )
    for (const line of this.speedLines) {
      line.y += speed * 1.8 * dt
      if (line.y > h + 70) {
        line.y = -Phaser.Math.Between(60, 200)
        line.x = Phaser.Math.Between(lane.left, lane.right)
      }
      line.setAlpha(speed > 0 ? 0.12 + k * 0.6 : Math.max(0, line.alpha - dt * 3))
    }
  }

  // ── 생성

  private spawnPoint(): [number, number] {
    const w = this.view().w
    return [Phaser.Math.Between(Math.round(w * 0.16), Math.round(w * 0.84)), -40]
  }

  /** 적 하나를 꺼낸다. 길막 적(force)은 화면에 적이 많아도 꺼낸다: 못 꺼내면 구간이 안 끝난다. */
  private spawn(kind: UnitKind, at?: [number, number], force = false): Enemy | null {
    // 공격 판은 벽 칸(최대 30)이 함께 살아 있어 물량 상한을 그만큼 넉넉히 둔다.
    const cap = BattleScene.MAX_ALIVE + (this.assault ? 40 : 0)
    if (!force && this.enemies.countActive() >= cap) {
      return null
    }
    const [x, y] = at ?? this.spawnPoint()
    const e = this.enemies.get(x, y, kind) as Enemy | null
    if (!e) {
      return null
    }
    e.cell = null
    e.bossShot = undefined
    e.wallBoss = null
    e.blocker = false
    e.boss = false
    e.wallPushUntil = 0
    e.slowUntil = 0
    e.slowFactor = 1
    e.stunUntil = 0
    e.chilled = false
    e.tintKind = 0
    const v = UNITS[kind]
    const k = unitK(kind) * (isOrder(kind) ? 1 : 1.24)
    e.baseK = k
    e.walkOffset = Phaser.Math.Between(0, WALK_FRAMES - 1)
    e.stageVariant = this.waveTotal > 0 && !force && hasStageMonster(kind) && e.walkOffset % 2 === 1
    e.setTexture(enemyKey(kind, 0, e.stageVariant))
      .enableBody(true, x, y, true, true)
      .setScale(k)
      .setAngle(0)
      .clearTint()
      .setAlpha(1)
      .setDepth(3)
    enemyBody(e, v.r)
    e.look = 0
    e.dying = false
    e.kind = kind
    if (kind !== 'spec') {
      e.setScale(0.3 * k)
      this.tweens.add({ targets: e, scale: k, duration: 220, ease: 'Back.easeOut' })
    }
    // 디펜스 번호 스테이지는 뒤로 갈수록 적이 단단하다 (509번). 공격 판은 판의 물량 체력 배율(413번).
    // 공격 판의 매도 물량은 화면의 수량이 곧 체력이다: 100주면 100주만큼 맞아야 체결된다.
    e.hp =
      this.mode === 'defense'
        ? v.hp * this.staged(this.hpScale)
        : this.assault
          ? quantityOrder(kind) && isOrder(kind)
            ? orderHp(kind, this.sellScale())
            : v.hp * this.hpScale
          : v.hp
    e.maxHp = e.hp
    e.kbx = 0
    e.kby = 0
    e.born = this.elapsed
    e.approachX = x
    e.drift = Phaser.Math.FloatBetween(-1, 1)
    if (this.buyWall && kind !== 'cell' && kind !== 'whale') this.buyWall.sells++
    if (this.assault && (kind === 'panic' || kind === 'dump')) {
      if (this.marketStats[kind] === 0 && !this.opts.idle)
        this.opts.onBanner(
          kind === 'panic' ? '패닉셀 무리 출현!' : '투매 몬스터가 밀려온다!',
          kind === 'panic' ? '#82bbff' : '#c5a1ff',
        )
      this.marketStats[kind]++
    }
    if (this.assault && (kind === 'stop' || kind === 'spec' || kind === 'short')) {
      if (!this.assaultSeen.has(kind)) {
        this.assaultSeen.add(kind)
        const [text, color] = ASSAULT_MOB_BANNERS[kind]
        this.opts.onBanner(text, color)
      }
    }
    return e
  }

  /** 전진 모드의 한 프레임: 화면이 올라가는 중이면 배경을 내리고, 다 올라가면 다음 구간을 연다. 싸우는 중에는 패닉이 이따금 달려든다. */
  private advanceStep(dt: number, h: number) {
    if (this.scrolling > 0) {
      const move = (h / SCROLL_SECONDS) * 0.6 * dt
      for (const bg of [this.bg, this.bg2]) {
        if (!bg) continue
        bg.y += move
        if (bg.y >= h) bg.y -= 2 * h
        if (bg.y < -h) bg.y += 2 * h
      }
      this.scrolling -= dt
      if (this.scrolling <= 0) {
        this.scrolling = 0
        if (this.segment >= this.spec.segments) {
          this.startBoss()
        } else {
          this.startSegment()
        }
      }
      return
    }
    const boss = this.bossEnemy
    if (boss) {
      if (
        boss.active &&
        !boss.dying &&
        this.elapsed - this.lastSummon > bossSummonSeconds(boss.hp, this.bossMax)
      ) {
        this.lastSummon = this.elapsed
        this.summon(boss)
      }
      return
    }
    if (this.elapsed - this.lastTrickle > TRICKLE_SECONDS) {
      // 사장냥 머리 위 언저리로 떨어져 피하거나 쏴야 한다: 아무 데나 떨어지면 거의 닿지 않았다.
      this.lastTrickle = this.elapsed
      const { w } = this.view()
      const x = Phaser.Math.Clamp(this.player.x + Phaser.Math.Between(-80, 80), w * 0.12, w * 0.88)
      this.spawn('panic', [x, -40])
    }
  }

  /** 지금 나올 적의 수 배율. 웨이브 판의 첫 세 웨이브는 덜 나온다 (695번). */
  private crowd() {
    return this.staged(this.countScale) * (this.waveTotal ? waveCrowd(this.waveAt) : 1)
  }

  /**
   * 스테이지 배율을 판 안에서 천천히 건다 (#565): 처음에는 STAGE_RAMP.from만큼만, STAGE_RAMP.seconds에 걸쳐 끝까지. 카드가 쌓이기 전 첫 20초에 판이
   * 갈려 결과가 운(첫 카드)에 달리던 것을 줄인다.
   */
  private staged(scale: number) {
    if (this.mode === 'defense' && this.opts.stage) {
      // 웨이브 판 (690번)은 웨이브로 센다: 첫 웨이브는 60%, 넷째 웨이브부터 끝까지.
      return numberedStageScale(
        scale,
        this.waveTotal ? Math.max(0, this.waveAt - 1) * WAVE_SECONDS : this.elapsed,
      )
    }
    const k = Math.min(
      1,
      STAGE_RAMP.from + ((1 - STAGE_RAMP.from) * this.elapsed) / STAGE_RAMP.seconds,
    )
    return 1 + (scale - 1) * k
  }

  /** 난이도 곡선의 시각(초): 예전 4분 판 기준으로 잡은 곡선을 2분 판에 맞춰 PACE배 빨리 돈다 (363번). */
  private curve() {
    // 웨이브 판 (690번)은 시간이 아니라 웨이브로 돈다: 마지막 웨이브에 같은 세기에 닿는다.
    return this.waveTotal ? waveCurve(this.waveAt, this.waveTotal) : this.elapsed * PACE
  }

  /**
   * 웨이브 판 (690번): 화면의 몬스터를 다 물리치면 잠깐 쉬고 다음 웨이브가 온다. 마지막 웨이브까지 물리치면 깬다(보스 스테이지는 마지막 웨이브의
   * 보스를 쓰러뜨려야 깬다, 509번). 제한 시간은 없다.
   */
  private waveStep(dt: number) {
    if (this.waveStream > 0) {
      this.waveStreamClock = Math.min(this.waveStreamClock + dt, this.waveStreamEvery * 3)
      while (this.waveStream > 0 && this.waveStreamClock >= this.waveStreamEvery) {
        // 화면이 꽉 차 못 꺼내면 자리가 날 때까지 기다린다: 줄기의 수는 줄지 않는다.
        if (!this.spawn(waveStreamKind(Math.random(), this.stageRoster))) break
        this.waveStreamClock -= this.waveStreamEvery
        this.waveStream--
      }
      return
    }
    if (this.waveAt > 0 && this.enemies.countActive() > 0) return
    if (this.waveAt >= this.waveTotal) {
      // 보스 웨이브는 보스가 쓰러질 때 끝난다(kill).
      if (!this.bossEnemy) this.finish(true, 'clear')
      return
    }
    this.waveRest -= dt
    if (this.waveRest <= 0) this.startWave()
  }

  private startWave() {
    this.waveAt++
    this.waveRest = STAGE_WAVE.rest
    const last = this.waveAt >= this.waveTotal
    const head = last ? '마지막 웨이브' : `웨이브 ${this.waveAt}/${this.waveTotal}`
    const stream = waveStream(this.spec.stage, this.waveAt, this.waveTotal, this.crowd())
    this.waveStream = stream.count
    this.waveStreamEvery = stream.interval
    this.waveStreamClock = 0
    if (last && this.defenseBoss) {
      this.bossCalled = true
      sfx.levelUp()
      this.opts.onBanner(`${head} · ${BOSS.name} 등장!!`, '#ff4f6d')
      this.startBoss()
    } else {
      if (this.waveAt % 3 === 0) this.spawn('vaultGolem')
      const formation = (this.waveAt - 1) % this.stageRoster.length
      const mob = this.stageRoster[formation]
      if (formation === 0) this.wavePanic(mob)
      else if (formation === 1) this.waveDump(mob)
      else this.waveShort(false, mob)
      this.opts.onBanner(`${head} · ${ENEMIES[mob].label} 등장!`, ENEMIES[mob].fill)
    }
    // 방금 나온 떼와 앞으로 나올 줄기의 값 (694번). 웨이브는 화면이 빈 뒤에 오므로 살아 있는 것이 곧 이번 떼다.
    let horde = 0
    for (const e of this.enemies.getChildren() as Enemy[])
      if (e.active) horde += UNITS[e.kind].reward
    this.waveReward = horde + this.waveStream * waveStreamReward(this.stageRoster)
    this.pushHud(true)
  }

  /** Rows follow a chevron, a diagonal or two offset flanks. Fit the spacing to the play area. */
  private spawnFormation(kind: EnemyKind, count: number, frontY = -30) {
    const { left, width } = this.lane()
    const columns = Math.min(count, Math.max(2, Math.floor(width / 46)))
    const pattern = Phaser.Math.Between(0, 2)
    const mirror = Math.random() < 0.5
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / columns)
      const inRow = Math.min(columns, count - row * columns)
      const column = i % columns
      const lane = (column + (row % 2 === 0 ? 0.4 : 0.6)) / inRow
      const depth =
        pattern === 0 ? Math.abs(lane - 0.5) * 85 : pattern === 1 ? lane * 64 : (column % 2) * 32
      this.spawn(kind, [
        left + 20 + (mirror ? 1 - lane : lane) * (width - 40),
        frontY - row * 43 - depth,
      ])
    }
  }

  private waveDump(kind: EnemyKind = 'dump') {
    const grow = 1 + Math.min(1.5, this.curve() / 120)
    // 세 줄로 쏟아진다: 처음 15, 뒤로 갈수록 36까지. 전에는 6~15로 '쏟아진다'는 말이 무색했다.
    const n = Math.min(60, Math.round(15 * grow * this.crowd() * (this.assault ? 0.6 : 1)))
    this.spawnFormation(kind, n)
  }

  private waveShort(banner = true, kind: EnemyKind = 'short') {
    // 뒤로 갈수록 여섯에서 열둘까지: 시간 판은 30초마다 하나, 웨이브 판 (690번)은 마지막 웨이브에 열둘.
    const grow = this.waveTotal
      ? waveProgress(this.waveAt, this.waveTotal) * 6
      : Math.min(6, this.elapsed / 30)
    const count = Math.min(24, Math.round((6 + grow) * this.crowd()))
    this.spawnFormation(kind, count)
    if (banner) this.opts.onBanner('공매도 웨이브! 방패 대열이 밀려온다!', '#9eb7ff')
  }

  /**
   * 자동 전투의 몬스터 습격 (500번): 몬스터는 평소에 나오지 않고, 이따금 알림과 함께 한 떼가 몰려온다. 종류는 패닉셀 → 투매 → 공매도 → 투기 순으로
   * 돈다. 거래 정지와 벽이 바뀌는 사이에는 미룬다.
   */
  private idleRaidStep(dt: number) {
    if (this.elapsed >= this.nextIdleRaid && !this.circuit && !this.idleTransition) {
      // 테스트판이 고른 습격(callIdleRaid)이 있으면 그것을, 아니면 차례대로.
      const kind = this.calledRaid ?? idleRaidKind(this.idleRaids++)
      this.calledRaid = null
      this.nextIdleRaid = this.elapsed + idleRaidGap(Math.random())
      const [text, color] = IDLE_RAID_BANNERS[kind]
      this.opts.onIdleRaid?.(text, color)
      if (kind === 'panic') this.startPanicRush()
      else if (kind === 'dump') this.waveDump()
      else if (kind === 'short') this.waveShort()
      else this.raidSpec()
      if (kind !== 'panic') sfx.rumble()
    }
    this.pourPanicRush(dt)
  }

  /** 테스트판 (499번): 기다리지 않고 그 종류의 습격을 바로 부른다. 거래 정지나 벽이 바뀌는 중이면 끝나는 대로 온다. */
  callIdleRaid(kind: IdleRaidKind) {
    if (!this.opts.idle) return
    this.calledRaid = kind
    this.nextIdleRaid = this.elapsed
  }

  /** 투기 세력: 크고 느린 투기 몬스터 몇과 그 앞의 손절매 한 줄. */
  private raidSpec() {
    this.spawn('vaultGolem')
    this.spawnFormation('spec', Math.min(8, Math.round(3 * this.crowd())), -92)
    this.spawnFormation('stop', Math.min(12, Math.round(5 * this.crowd())), -24)
  }

  /** 패닉셀 러시: 판 중간중간 갑자기 "패닉셀이 몰려온다!!" 하고 몇 초 동안 위에서 패닉셀이 쏟아진다. */
  private panicRushStep(dt: number) {
    if (this.panicRushLeft === 0 && this.elapsed >= this.nextPanicRush) {
      // 정해진 파도와 겹치면 조금 미룬다.
      if (Math.abs(this.nextWave - this.elapsed) < PANIC_RUSH.waveGuard) {
        this.nextPanicRush = this.nextWave + PANIC_RUSH.waveGuard
        return
      }
      this.nextPanicRush = this.elapsed + PANIC_RUSH.seconds + panicRushGap(Math.random())
      this.opts.onBanner('패닉셀이 몰려온다!!', '#e8434f')
      this.startPanicRush()
    }
    this.pourPanicRush(dt)
  }

  private startPanicRush() {
    this.panicRushLeft = Math.max(
      8,
      Math.round(PANIC_RUSH.count * this.crowd() * (this.assault ? 0.6 : 1)),
    )
    this.panicRushEvery = PANIC_RUSH.seconds / this.panicRushLeft
    this.panicRushClock = 0
    if (!this.reducedMotion) this.cameras.main.shake(320, 0.006)
    sfx.rumble()
    haptic.medium()
  }

  private pourPanicRush(dt: number) {
    if (this.panicRushLeft === 0) return
    this.panicRushClock += dt
    const { w } = this.view()
    while (this.panicRushLeft > 0 && this.panicRushClock >= this.panicRushEvery) {
      this.panicRushClock -= this.panicRushEvery
      this.panicRushLeft--
      // 길 폭 안에서 두세 마리씩 겹쳐 쏟아지듯 위에서 내려온다.
      this.spawn('panic', [w * (0.14 + Math.random() * 0.72), -30 - Math.random() * 60])
    }
  }

  private wavePanic(kind: EnemyKind = 'panic') {
    const { w, h } = this.view()
    // 두 겹의 반원 떼: 처음 24, 뒤로 갈수록 44까지. 전에는 10~20이라 떼 같지 않았다.
    const n = Math.min(
      80,
      Math.round((24 + Math.min(20, this.curve() / 8)) * this.crowd() * (this.assault ? 0.6 : 1)),
    )
    const half = Math.ceil(n / 2)
    for (let i = 0; i < n; i++) {
      const ring = i < half ? 0 : 1
      const j = ring ? i - half : i
      const m = ring ? n - half : half
      const a = Math.PI + ((j + 0.5) / m) * Math.PI
      const rw = w * (0.28 + ring * 0.05)
      const rh = h * (0.5 + ring * 0.14)
      this.spawn(kind, [w / 2 + Math.cos(a) * rw, -35 + Math.sin(a) * rh])
    }
  }

  // ── 전투

  private pop(
    x: number,
    y: number,
    text: string,
    color = '#ffffff',
    size = 20,
    t = this.pops[this.popIndex++ % this.pops.length],
  ) {
    this.tweens.killTweensOf(t)
    t.setText(text)
      .setColor(color)
      .setFontSize(size)
      .setPosition(x, y)
      .setAlpha(1)
      .setScale(1.3)
      .setVisible(true)
    this.tweens.add({
      targets: t,
      y: y - 36,
      scale: 1,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => t.setVisible(false),
    })
  }

  /**
   * 데미지 숫자 하나 (391번): 적이 피해를 받는 모든 경우에 부른다. 종류(총알·치명타·물·불·번개·불 지속·번개 튐)마다 색과 크기가 다르다. 같은 적의 같은
   * 종류는 MERGE_MS 안이면 떠 있는 숫자에 더해 하나로 보이고, 새 숫자는 적 머리 위에서 살짝 흩뿌려 떠오르며 빨리 사라진다. 텍스트는 풀에서 돌려 쓴다:
   * 글자 크기는 하나로 두고 종류별 크기는 배율로만 바꿔, 글자나 색이 바뀔 때만 한 번 다시 그린다.
   */
  private damageNumber(e: Enemy, amount: number, kind: DamageKind) {
    if (this.opts.idle && e.cell) {
      this.damageNumberAt(e, e.x, e.y, amount, kind, e.hp <= 0, 0)
      return
    }
    // 머리 위: 충돌 원 반지름(텍스처 px)에 지금 크기를 곱한다. 부푼 투기·큰 보스도 머리 위에 뜬다.
    const r = UNITS[e.kind].r * DPR * Math.abs(e.scaleY)
    this.damageNumberAt(e, e.x, e.y - r - 10, amount, kind, e.hp <= 0)
  }

  /**
   * 데미지 숫자를 owner(같은 것끼리 합친다)의 (ox, oy) 자리에 띄운다. 적이 아닌 것(자동 전투의 뒤 벽, 520번)도 쓴다. wallDepth를 주면
   * (ox, oy)는 자동 전투의 매도벽(0은 맨 앞, 1·2는 뒤 벽) 가운데이고, 숫자는 남은 물량 글자의 양옆으로 비켜 뜬다 (#914).
   */
  private damageNumberAt(
    owner: object,
    ox: number,
    oy: number,
    amount: number,
    kind: DamageKind,
    killing = false,
    wallDepth = -1,
  ) {
    if (amount <= 0) return
    const style = DAMAGE_STYLE[kind]
    const pool = kind === 'crit' ? this.crits : this.damage
    const { slot, merged, n } = pool.take(owner, kind, amount, this.time.now)
    const t = slot.item
    const label = damageLabel(kind, slot.total, Boolean(this.assault))
    if (t.style.color !== style.color) {
      // 색만 바꾸고(다시 그리지 않음) 아래 setText 또는 updateText로 한 번만 그린다.
      t.style.color = style.color
      if (t.text === label) t.updateText()
    }
    t.setText(label)
    const stats = this.damageStats
    if (killing) stats.killing++
    if (merged) {
      // 합친 숫자는 제자리에서 한 번 더 튄다. 떠오르며 사라지는 트윈은 처음 뜬 때 그대로라 오래 남지 않는다.
      stats.merged++
      t.punch?.stop()
      t.setScale(style.scale * 1.25)
      t.punch = this.tweens.add({ targets: t, scale: style.scale, duration: 90 })
      return
    }
    stats.shown[kind]++
    this.tweens.killTweensOf(t)
    const { w } = this.view()
    const lane = this.lane()
    const { dx, dy } = scatterOffset(n)
    // 앞뒤 벽과 치명타는 서로 반대쪽에서 시작한다: 한 번에 뚫고 간 총알의 숫자가 한쪽에 줄지어 서지 않게.
    const spot =
      wallDepth >= 0
        ? wallNumberSpot(
            n + wallDepth + (kind === 'crit' ? 1 : 0),
            lane.left,
            lane.width,
            oy,
            IDLE_WALL_TOP + style.rise + 14,
          )
        : { x: ox + dx, y: oy + dy }
    const x = Phaser.Math.Clamp(spot.x, 16, w - 16)
    const y = spot.y
    const big = kind === 'crit' ? 1.7 : 1.3
    t.setPosition(x, y)
      .setAlpha(1)
      .setScale(style.scale * big)
      .setVisible(true)
    t.punch = this.tweens.add({
      targets: t,
      scale: style.scale,
      duration: kind === 'crit' ? 160 : 110,
      ease: 'Back.easeOut',
    })
    this.tweens.add({
      targets: t,
      y: y - style.rise,
      alpha: { value: 0, ease: 'Quad.easeIn' },
      duration: style.life,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        t.setVisible(false)
        pool.release(slot)
      },
    })
    stats.peak = Math.max(stats.peak, this.damage.live() + this.crits.live())
  }

  private guardianDamageRows(): VaultDamageRow[] {
    const team = this.loadout.mateGuns.flatMap((gun) => (gun.tag ? [gun.tag] : []))
    const rows = team.map(({ code, name }) => ({
      code,
      name,
      damage: this.vaultContributions.get(code) ?? 0,
    }))
    if (!this.benched())
      rows.push({ code: 'boss', name: '사장냥', damage: this.vaultContributions.get('boss') ?? 0 })
    const wall = this.vaultContributions.get('wall')
    if (wall) rows.push({ code: 'wall', name: '매수 주문', damage: wall })
    return rows.sort((a, b) => b.damage - a.damage)
  }

  private isVaultGuardian(e: Enemy) {
    return e.boss && Boolean(this.opts.vault?.score)
  }

  private hit(
    e: Enemy,
    dmg: number,
    angle: number,
    kind: DamageKind = 'bullet',
    area = false,
    owner = this.hitOwner,
  ) {
    if (e.dying || !e.active) return
    if (kind !== 'auroraNight' && this.beyondWall(e) && !(area && e.cell)) return
    if (e.kind === 'fake') {
      // 허매도 (413번): 맞히면 그냥 사라진다. 체결이 아니라 처치·경험치가 없다.
      this.damageNumber(e, dmg, kind)
      this.pop(e.x, e.y - 24, '허매도!', '#c8d4e8', 18)
      this.kill(e, false)
      return
    }
    if (this.held(e)) {
      // 잡몹 구간의 다음 벽은 아직 멀어 깨지지 않는다: 튕겨 나가는 불꽃만.
      this.hitSpark.explode(2, e.x - Math.cos(angle) * 10, e.y + 10)
      return
    }
    // 금고 도전 (641번): 이번 주의 약점·내성 스킬은 수호냥에게 적용한다.
    const vault = this.opts.vault
    if (vault?.scale && e.boss) dmg *= vault.scale(kind)
    if (this.isVaultGuardian(e)) {
      // 수호룡은 연속 피격 중에도 원래 모습으로 공격한다. 피해량만 점수와 숫자로 표시한다.
      if (this.over) return
      const code = owner ?? 'wall'
      this.vaultContributions.set(code, (this.vaultContributions.get(code) ?? 0) + dmg)
      this.vaultDamage += dmg
      this.damageNumber(e, dmg, kind)
      sfx.hit()
      return
    }
    if (this.opts.idle && e.cell) {
      // 벽의 체력은 여기서 깎지 않는다: 알린 명중이 예측(idlePredict.ts)에 얹혀 다음 프레임의 스냅샷으로 돌아온다 (532번).
      if (!this.idleTransition) this.reportIdleHit(this.idleWall, kind, dmg, 0)
    } else {
      if (this.opts.idle && !this.idleTransition) {
        this.reportStatsHit(kind, Math.min(dmg, Math.max(0, e.hp)))
      }
      e.hp -= dmg
    }
    // 매도벽은 연사 중에도 장갑과 균열이 보여야 한다. 밝기만 올리고 명중 불꽃을 얹는다.
    if (e.cell) e.clearTint()
    else e.setTintFill(0xffffff)
    this.time.delayedCall(55, () => e.active && this.paint(e))
    // 맞는 자리에 불꽃이 튀고 살짝 들썩인다.
    const monster = !isOrder(e.kind) && !e.boss
    const contact = monster ? UNITS[e.kind].r * e.baseK * DPR : 10
    this.hitSpark.explode(
      this.fx(monster ? 5 : 3),
      e.x - Math.cos(angle) * contact,
      e.y - Math.sin(angle) * contact,
    )
    sfx.hit()
    if (this.assault && (e.cell || e.boss)) {
      // 공격 판의 벽 칸·큰손은 1초에 여러 번 맞아 들썩임 트윈이 겹치면 크기가 조금씩 불었다: 번쩍임과 금·파편만.
      if (e.cell) this.crackCell(e)
    } else {
      // 들썩임은 늘 제 크기(baseK)에서 시작해 제 크기로 끝난다. 지금 크기에서 곱하면 연달아 맞을 때(대량 매도처럼 단단한 적) 가로세로가 따로
      // 불어 찌그러졌다.
      this.tweens.killTweensOf(e)
      const k = e.baseK || e.scaleX
      e.setScale(k)
      this.tweens.add({
        targets: e,
        scaleX: k * (this.reducedMotion ? 1 : monster ? 1.28 : 1.18),
        scaleY: k * (this.reducedMotion ? 1 : monster ? 0.76 : 0.84),
        duration: 50,
        yoyo: true,
        onComplete: () => {
          if (e.active && !e.dying) e.setScale(k)
        },
      })
    }
    // 탄에 맞아도 밀려나지 않는다: 밀리면 내려오던 줄이 흐트러져 조준이 어긋났다. 밀림은 사장냥에 부딪혔을 때(hurt)만.
    // 데미지 숫자는 모든 적, 죽이는 마지막 한 방까지 (391번, 334번의 "한 방에 안 죽는 적에만"을 뒤집음). 리볼버 치명타(376번)는 크고 노랗다.
    this.damageNumber(e, dmg, kind)
    if (e.hp <= 0) {
      const wall = e.cell?.wall
      const over = -e.hp
      this.kill(e, true, angle)
      // 매도벽은 한 묶음의 체력이다: 맨 아래 층을 부수고 남은 피해는 다음 층이 받는다.
      const next = wall && over > 0 && !wall.broken ? this.frontLayer(wall) : null
      if (next) this.hit(next, over, angle, kind)
    }
  }

  private kill(e: Enemy, byPlayer: boolean, angle = -Math.PI / 2) {
    const v = UNITS[e.kind]
    if (e.boss && this.assault) {
      e.boss = false
      this.bossEnemy = null
      this.boom[e.kind].explode(40, e.x, e.y)
      this.fill(e.x, e.y, UNITS.whale.shares ?? 0, '#ffd84d')
      this.whaleDown()
    } else if (e.boss) {
      e.boss = false
      this.bossEnemy = null
      this.hitstop(140)
      this.boom[e.kind].explode(40, e.x, e.y)
      this.opts.onBanner(
        this.mode === 'advance' ? '돌파!! 멘탈 전진 성공' : '보스 격파!! 멘탈 지켜냈다',
        '#ffd84d',
      )
      this.finish(true, 'clear')
    }
    if (e.cell) {
      // 매도벽 칸 (413번): 물량이 체결되며 부서져 떨어진다. 처치 수에는 넣지 않고 경험치를 준다(#700에서 늘림).
      this.cellBroken(e)
      this.score += v.reward
      this.gainXp(v.reward)
      e.dying = true
      this.tweens.killTweensOf(e)
      e.disableBody(true, true)
      return
    }
    if (e.blocker) {
      e.blocker = false
      this.blockersLeft--
      if (this.blockersLeft <= 0 && !this.over) {
        this.segmentCleared()
      }
    }
    this.boom[e.kind].explode(e.kind === 'spec' ? 12 : 7, e.x, e.y)
    if (byPlayer) {
      this.kills++
      this.score += v.reward
      this.gainXp(v.reward)
      if (isOrder(e.kind)) {
        // 매도 물량을 잡았다: 수량이 깎이는 숫자 없이 "체결!"만 뜬다 (544번, 전에는 413번). 물량이 줄면 가격이 조금 오른다 (#593).
        if (e.kind !== 'whale')
          this.fill(e.x, e.y, orderShares(e.kind, this.sellScale()), undefined, false)
      } else {
        sfx.squish()
      }
    }
    // 몸은 바로 꺼지고 그림만 부풀며 사라진다. 풀로 돌아가는 것은 연출이 끝난 뒤.
    e.dying = true
    if (e.body) {
      e.body.enable = false
    }
    this.tweens.killTweensOf(e)
    this.tweens.add({
      targets: e,
      ...(byPlayer && !isOrder(e.kind) && !this.reducedMotion
        ? { x: e.x + Math.cos(angle) * 15, y: e.y + Math.sin(angle) * 15 }
        : {}),
      scale: e.scale * (this.reducedMotion ? 1 : 1.5),
      alpha: 0,
      duration: 170,
      ease: 'Quad.easeOut',
      onComplete: () => e.disableBody(true, true),
    })
  }

  /** 경험치: 적의 값만큼. 다음 레벨에 닿으면 전투를 멈추고 카드를 고르게 한다 (330번). */
  /** 개발 서버의 확인 스크립트: 다음 레벨까지 남은 경험치를 한 번에 준다. */
  devLevelUp() {
    if (this.wallCards()) this.offerCard()
    else this.gainXp(xpToNext(this.level) - this.xp, true)
  }

  /** 개발 서버의 확인 스크립트: 끄면 적을 잡아도 경험치가 쌓이지 않아, 카드 고르기가 스크립트가 부를 때만 뜬다. */
  devXp = true

  /**
   * 매도벽 돌파 스테이지는 벽마다 끊는 로그라이크다 (671번): 경험치로 레벨이 오르지 않고, 벽 하나를 무너뜨릴 때마다 카드를 한 장 고른다.
   * 자동 전투와 금고 도전은 아니다.
   */
  private wallCards() {
    return Boolean(this.assault) && !this.opts.idle && !this.opts.vault
  }

  /** 벽을 넘은 보상으로 카드를 고르는 중이면 고른 뒤 다음 벽으로 오른다. */
  private rushAfterPick = false

  private gainXp(amount: number, forced = false) {
    if (this.opts.idle || this.wallCards() || (!this.devXp && !forced)) return
    // 웨이브 판 (694번)은 웨이브 하나에 한 번에서 한 번 반 오르게 나눠 준다.
    this.xp +=
      this.waveTotal && !forced ? waveXp(amount, this.waveReward, xpToNext(this.level)) : amount
    if (this.xp < xpToNext(this.level) || this.over || this.choosing) {
      return
    }
    this.xp -= xpToNext(this.level)
    this.offerCard()
  }

  /** 전투를 멈추고 카드 석 장을 띄운다: 레벨이 하나 오른다. */
  private offerCard() {
    if (this.over || this.choosing) return
    this.level++
    this.choosing = true
    this.physics.pause()
    this.cameras.main.flash(180, 255, 236, 150)
    sfx.levelUp()
    this.pushHud(true)
    this.opts.onLevelUp(this.level)
  }

  /** 아주 짧게 멈칫: 큰 적을 잡은 무게. */
  private hitstop(ms: number) {
    if (this.over) {
      return
    }
    this.physics.pause()
    this.stopped = true
    this.time.delayedCall(ms, () => {
      if (!this.over && !this.paused && !this.choosing && !this.circuit) {
        this.physics.resume()
      }
      this.stopped = false
    })
  }

  private hurt(dmg: number, e?: Enemy, contactX?: number, force = false) {
    if (this.opts.idle || this.opts.vault?.score) return
    if ((!force && this.elapsed < this.invulnUntil) || this.over) {
      return
    }
    this.mental = Math.max(0, this.mental - dmg)
    this.invulnUntil = this.elapsed + 0.7
    if (this.wall && contactX != null) {
      const ripple = this.ripples[this.rippleIndex++ % this.ripples.length]
      this.tweens.killTweensOf(ripple)
      ripple
        .setPosition(contactX, this.wallY() - 8)
        .setScale(TEX * 0.45)
        .setAlpha(1)
        .setVisible(true)
      this.tweens.add({
        targets: ripple,
        scale: TEX * 1.1,
        alpha: 0,
        duration: 420,
        onComplete: () => ripple.setVisible(false),
      })
    }
    this.opts.onHurt()
    sfx.ouch()
    if (e) this.hurtUntil = this.elapsed * 1000 + HURT_MS
    const target = this.wallZone && !e ? this.wallZone : this.player
    this.pop(target.x, target.y - 34, `멘탈 -${dmg}`, '#ff4f6d', 24)
    if (e)
      this.tweens.add({ targets: this.player, alpha: 0.3, duration: 80, yoyo: true, repeat: 3 })
    if (e) {
      const a = Math.atan2(e.y - this.player.y, e.x - this.player.x)
      e.kbx += Math.cos(a) * 500
      e.kby += Math.sin(a) * 500
    }
    if (this.mental <= 0) {
      this.finish(false, 'mental')
    }
  }

  private parry = new OrderParry()
  private parryBand?: Phaser.GameObjects.Rectangle
  private parryLabel?: Phaser.GameObjects.Text
  private parryCaption = ''
  private parryCaptionUntil = 0

  private createParryLine() {
    this.parryBand = this.add
      .rectangle(0, 0, 1, PARRY_HALF_HEIGHT * 2, 0x247c72, 0.15)
      .setStrokeStyle(1, 0x247c72, 0.75)
      .setDepth(2.5)
    this.parryLabel = this.add
      .text(0, 0, '', {
        ...WALL_LABEL_STYLE,
        fontSize: '13px',
        strokeThickness: 0,
        backgroundColor: '#245c54',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(2.6)
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const band = this.parryBand
      const wall = this.buyWall
      if (!band?.visible || !wall || !this.canParry()) return
      if (pointer.getDuration() > 320 || pointer.getDistance() > 14 * DPR) return
      const { x, y } = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2
      if (Math.abs(x - band.x) > band.width / 2) return
      const result = this.parry.tap(
        this.enemies.getChildren() as Enemy[],
        x,
        y,
        band.y,
        this.elapsed,
      )
      if (!result) return
      this.parryCaptionUntil = this.elapsed + 1.1
      if (!result.ticket) {
        this.parryCaption = '빗나감 · 매도표를 노려요'
        return
      }
      this.kill(result.ticket, true)
      if (result.heal) {
        const before = wall.hp
        wall.recover(wall.maxHp * PARRY_HEAL_RATIO)
        this.parryCaption =
          before < wall.hp ? `3연속! 매수벽 +${shareLabel(wall.hp - before)}` : '3연속! 매수벽 최대'
        haptic.success()
      } else {
        this.parryCaption = `직접 체결 ${this.parry.chain}/3 · 3연속 시 회복`
        haptic.light()
      }
    })
  }

  private canParry() {
    return Boolean(
      this.buyWall?.active &&
        this.cameras.main.visible &&
        !this.paused &&
        !this.circuit &&
        !this.choosing &&
        !this.stopped &&
        !this.over,
    )
  }

  private updateParryLine() {
    const band = this.parryBand
    const label = this.parryLabel
    if (!band || !label) return
    const active = this.canParry()
    band.setVisible(active)
    label.setVisible(active)
    if (!active) return
    const lane = this.lane()
    const y = (this.stopY() + this.buyWallY()) / 2
    if (band.width !== lane.width) band.setSize(lane.width, PARRY_HALF_HEIGHT * 2)
    band.setPosition(lane.left + lane.width / 2, y)
    band.setAlpha(this.elapsed < this.parry.readyAt ? 0.4 : 1)
    label.setPosition(band.x, y - PARRY_HALF_HEIGHT)
    const caption =
      this.elapsed < this.parryCaptionUntil
        ? this.parryCaption
        : this.parry.chain
          ? `체결선 · ${this.parry.chain}/3 · 매도표를 탭`
          : '체결선 · 지나는 매도표를 탭'
    if (label.text !== caption) label.setText(caption)
  }

  private buyWallY() {
    // 위에서 내려오는 물량을 플레이어보다 먼저 막는다. 돌진·후퇴에도 함께 움직인다.
    return this.player.y - 80
  }

  private drawBuyWall() {
    if (!this.buyWall || !this.buyWallFx) return
    const lane = this.lane()
    this.buyWallFx.draw(
      this.buyWall,
      lane.left,
      lane.width,
      this.buyWallY(),
      this.reducedMotion,
      !this.opts.vault?.score,
    )
  }

  /**
   * 매도 주문들을 seconds초 동안 위로(뒤로) 밀어낸다. 매수벽이 무너질 때만 쓰고, 화면 중간선을 넘어온 적만 민다(#699). 새 매수벽이 설 때는
   * 밀지 않는다(458번).
   */
  private pushEnemiesBack(seconds: number) {
    const height = this.view().h
    for (const child of this.enemies.getChildren()) {
      const enemy = child as Enemy
      if (!enemy.active || enemy.dying || enemy.cell) continue
      if (!pushedByCollapse(enemy.y, height)) continue
      enemy.wallPushUntil = Math.max(enemy.wallPushUntil, this.elapsed + seconds)
      enemy.kbx = 0
      enemy.kby = 0
      enemy.setVelocity(0, -600)
    }
  }

  /**
   * 매도 물량이 매수벽에 닿을 때 깎는 양 (전투 단위): 매도 주문·시장가·대량 매도는 남은 수량 그대로다(수량이 곧 공격). 몬스터와 허매도는 바탕 피해 ×
   * 진행 배율이다.
   */
  private sellAttack(e: Enemy): number {
    if (quantityOrder(e.kind) && !e.boss) return Math.max(0, e.hp)
    return Math.round(UNITS[e.kind].dmg * this.staged(this.dmgScale))
  }

  hitBuyWall(damage: number, x: number, burning = false) {
    if (!this.buyWall?.active || this.over) return
    const before = this.buyWall.hp
    const broken = this.buyWall.hit(damage)
    if (!broken && this.buyWall.hp === before) return
    if (!burning || broken) this.buyWallFx?.impact(x, broken)
    const lost = broken ? before : before - this.buyWall.hp
    // 한꺼번에 닿은 물량은 한 글자로 합치고, 화면 끝에서 잘리지 않게 안쪽으로 묶는다 (#915).
    const note = this.buyLossText
    if (note) {
      const merged = this.buyLoss.add(lost, this.time.now)
      const label = `매수 -${shareLabel(this.buyLoss.total)}`
      if (merged && note.visible) note.setText(label)
      else this.pop(x, this.buyWallY() - 55, label, '#ffb278', 20, note)
      // 처음 뜰 때 1.3배로 커졌다 줄어든다: 가장 클 때의 폭으로 잰다.
      note.setX(noteX(note.x, note.width * 1.3, this.view().w))
    }
    if (broken && this.opts.vault?.score) {
      sfx.crumble()
      haptic.medium()
      this.drawBuyWall()
      this.finish(false, 'wall', 1400 * this.time.timeScale)
      return
    }
    if (broken && this.opts.idle) {
      this.pop(this.view().w / 2, this.buyWallY() - 84, '매수벽 붕괴!', '#ff8a5c', 22)
    }
    if (broken) {
      const loss = Math.max(1, Math.round(this.loadout.maxMental * BUY_WALL.mentalLossRatio))
      this.opts.onBanner(`매수벽 붕괴! 멘탈 -${loss} · 1.5초 후 재건`, '#ffb278')
      // 일반 피격 무적 시간과 무관하게 붕괴 한 번당 정확히 한 번 깎는다.
      this.hurt(loss, undefined, undefined, true)
      this.pushEnemiesBack(0.35)
      // 자동 전투는 무너진 동안 공격이 멈춘다(492번): 쌓인 물량이 새 벽을 곧바로 다시 무너뜨리지 않게, 무너지며 화면의 물량을 모두 받아 낸다 (494번).
      if (this.opts.idle) {
        // 매수벽이 무너져도 지금 벽에 그대로 선다 (584번): 화면의 적은 몬스터까지 모두 사라지고, 벽이 다시 설 때까지 공격이 멈춘다.
        this.clearIdleEnemies()
        this.stuck = 0
        this.opts.onBuyWallBreak?.()
      }
      sfx.crumble()
      haptic.medium()
    } else {
      this.playSound('thud')
      haptic.light()
    }
    this.drawBuyWall()
    this.pushHud(true)
  }

  /** 살아 있는 적 가운데 가장 가까운 것. */
  private nearestEnemy(): Enemy | null {
    let best: Enemy | null = null
    let bd = Number.POSITIVE_INFINITY
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy
      if (!e.active || e.dying) {
        continue
      }
      const d = (e.x - this.player.x) ** 2 + (e.y - this.player.y) ** 2
      if (d < bd) {
        bd = d
        best = e
      }
    }
    return best
  }

  /**
   * 자동 조준의 과녁. 보통은 가장 가까운 적이다. 보스가 나와 있으면 보스를 노리되, 졸개가 사장냥 바로 곁(150px)까지 오면 그 졸개를 먼저 쏜다. 가장 가까운
   * 적만 노리면 보스가 계속 부르는 졸개만 쏘다 시간이 다 갔다.
   */
  private autoTarget(): Enemy | null {
    const near = this.nearestEnemy()
    const boss = this.bossEnemy
    if (!boss?.active || boss.dying || !near || near === boss) {
      return near
    }
    const close = (near.x - this.player.x) ** 2 + (near.y - this.player.y) ** 2 < 150 * 150
    return close ? near : boss
  }

  /**
   * 이번에 쏠 곳(0번 사장냥, 1번부터 고양이): 디펜스에서 누르고 있으면 모두 누른 자리, 전진 모드는 자동 조준의 과녁, 디펜스에서 안 누르면
   * 화면에 보이는 가까운 적을 고양이마다 나눠 맡는다(409·715번, mates.ts spreadTargets. 393번에서는 모두 한 적을 쏴 몰렸다).
   */
  private shotTargets(): ({ x: number; y: number } | null)[] {
    const ptr = this.input.activePointer
    const count = 1 + this.mates.length
    // 디펜스에서 누르고 있으면 모두 누른 자리를 쏜다.
    if (ptr.isDown && this.mode === 'defense') {
      const at = { x: ptr.worldX, y: ptr.worldY }
      return Array.from({ length: count }, () => at)
    }
    // 전진 모드는 제자리에서 자동 조준한다.
    if (this.mode === 'advance') {
      const t = this.autoTarget()
      return Array.from({ length: count }, () => t)
    }
    const shooters = [
      ...(this.benched() ? [] : [catShoulder('hero', this.player.x, this.player.y)]),
      ...this.mates.map((m, i) => catShoulder(mateModel(this.mateLook(i)), m.body.x, m.body.y)),
    ]
    // 공격 판 (#593, 413번의 "위로 곧게"를 뒤집음): 자동 조준. 매도 물량(허매도 빼고)을 고양이마다 나눠 맡고, 없으면 큰손, 그것도 없으면 제 머리 위로
    // 곧게(바로 위의 매도벽).
    if (this.assault) {
      const orders: Enemy[] = []
      for (const child of this.enemies.getChildren()) {
        const e = child as Enemy
        if (
          e.active &&
          !e.dying &&
          !e.cell &&
          !e.boss &&
          e.kind !== 'fake' &&
          e.y > -10 &&
          !this.beyondWall(e)
        ) {
          orders.push(e)
        }
      }
      const boss = this.bossEnemy?.active && !this.bossEnemy.dying ? this.bossEnemy : null
      const wallOf = (i: number) =>
        boss ??
        nearestTo(
          this.magicTargets().filter((e) => Boolean(e.cell)),
          shooters[i],
        )
      const targets = spreadTargets(shooters, orders, 900).map((t, i) => t ?? wallOf(i))
      // 자동 전투 (504번): 물량이 끊이지 않아도 매도벽은 맞아야 한다. 고양이가 있으면 사장냥은 벽만 쏘고 고양이들이 물량을 맡는다. 혼자면 세 발에
      // 한 발을 벽에 쏜다(물량을 막는 손이 사장냥뿐이라 더 자주 쏘면 매수벽이 못 버틴다). 전에는 물량이 있는 동안 아무도 벽을 쏘지 않아, 깊은 벽에서 벽이 한참 깎이지 않았다.
      if (this.opts.idle && (shooters.length > 1 || this.leadShots % 3 === 2)) {
        const wall = wallOf(0)
        if (wall && !('cell' in wall && this.held(wall as Enemy))) targets[0] = wall
      }
      return this.benched() ? [null, ...targets] : targets
    }
    // 안 누르면 고양이마다 다른 적을 노린다 (409번). 화면에 보이는 적이면 거리와 상관없이 가까운 것부터 나눠 맡는다 (715번):
    // 전에는 사장냥 총에서 520px 안의 적만 노려, 화면 위쪽에 보이는 몬스터를 두고도 쏘지 않았다.
    const { w, h } = this.view()
    const live: Enemy[] = []
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy
      if (e.active && !e.dying && inSight(e, w, h)) live.push(e)
    }
    const targets = spreadTargets(shooters, live, Number.POSITIVE_INFINITY)
    // 웨이브 판 (690번)은 제한 시간이 없다: 가까운 몬스터가 없는 손은 멀리 있는 보스를 쏜다. 아니면 손을 대지 않는 판에서 보스 웨이브가 끝나지 않는다.
    const boss = this.bossEnemy?.active && !this.bossEnemy.dying ? this.bossEnemy : null
    const assigned = this.waveTotal && boss ? targets.map((t) => t ?? boss) : targets
    return this.benched() ? [null, ...assigned] : assigned
  }

  /** 초당 발사 수를 기존의 80%로 낮춘다. */
  private get attackInterval() {
    return (this.loadout.fireMs * 1.25 * SHOT_WEIGHT) / this.rallyFire
  }

  /** 불장 (503번): 타는 동안 모든 총이 두 배 빨리 나간다. 공격속도 2배(588번)와 겹치면 더 큰 쪽만 센다(서버도 같다). */
  private get rallyFire() {
    return Math.max(
      this.elapsed < this.rallyUntil ? ACTIVES.rally.fire : 1,
      this.boost('boostFire'),
    )
  }

  /** 광고 스킬 (588번): 그 스킬이 도는 동안의 배수. */
  private boost(code: BoostCode) {
    return this.elapsed < this.boostUntil[code] ? BOOST : 1
  }

  /** 스킬 피해의 바탕: 자동 전투는 무기의 실효 화력(636번)이다. 공격력 2배(588·686번)가 도는 동안 두 배다. */
  private attackDamage(owner?: string | null) {
    const caster = owner && this.loadout.mateGuns.find((gun) => gun.tag?.code === owner)
    if (caster && caster.skillDamage !== undefined)
      return caster.skillDamage * this.boost('boostDamage')
    return (this.loadout.skillDamage ?? this.loadout.damage) * this.boost('boostDamage')
  }

  /**
   * 액티브 스킬을 쓴다 (503번): 서버가 받아 준 뒤에 부른다. left(전투 초)를 주면 이미 돌고 있던 효과를 이어 받는 것이라(화면을 다시 열었을 때)
   * 남은 시간만큼만 켜고 알림을 띄우지 않는다.
   */
  castActive(code: ActiveCode, left?: number) {
    if (this.over) return
    // 고유 스킬은 매도벽 돌파 스테이지의 레벨업 카드로 켜고 1분(CARD_SECONDS) 동안 이어진다 (667번).
    if (code === 'barrage') {
      const { seconds, shots } = ACTIVES.barrage
      this.barrageLeft = Math.round(((left ?? CARD_SECONDS) * shots) / seconds)
      this.barrageClock = 0
    } else if (code === 'rally') {
      this.rallyUntil = this.elapsed + (left ?? CARD_SECONDS)
    } else if (code === 'fortify') {
      this.buyWall?.fortify(left ?? CARD_SECONDS)
      this.fortifyUntil = this.elapsed + (left ?? CARD_SECONDS)
      this.buyWallFx?.fortify()
      this.drawBuyWall()
    } else if (code === 'limitUp') {
      this.limitUpUntil = this.elapsed + (left ?? CARD_SECONDS)
    } else if (code === 'stopLoss') {
      if (left != null) return
      this.stopLossPending = true
    } else if (code === 'averaging') {
      this.averagingUntil = this.elapsed + (left ?? CARD_SECONDS)
    } else {
      this.boostUntil[code] = this.elapsed + (left ?? ACTIVES[code].seconds)
    }
    if (left != null) return
    const [text, color] = ACTIVE_BANNERS[code]
    if (this.opts.idle) this.opts.onIdleRaid?.(text, color)
    else this.opts.onBanner(text, color)
    sfx.levelUp()
    haptic.medium()
  }

  /** index번째 고양이가 따로 든 총 (488번). 없으면 사장냥과 같은 총을 쏜다(393번). */
  private mateGun(index: number): MateGun | undefined {
    return this.loadout.mateGuns[index]
  }

  private mateInterval(index: number) {
    return (
      ((this.mateGun(index)?.fireMs ?? this.loadout.fireMs) * 1.25 * SHOT_WEIGHT) / this.rallyFire
    )
  }

  /**
   * 고양이 그림을 든 무기대로 굽는다 (511번). 자동 전투는 고양이마다 제 무기의 등급, 스테이지의 카드 고양이는 사장냥과 같은 무기다.
   * 장비가 바뀌어도 고양이별 전용 몸·눈 아틀라스는 그대로 유지한다.
   */
  private bakeMateGuns() {
    // 그림을 불러오기 전에 수치가 먼저 들어올 수 있다(applyLoadout): 그때는 create가 굽는다.
    if (!this.textures?.exists('art-weapons')) return
    const hero = this.opts.hero.weapon.grade
    const grades = MATE_LOOKS.map(() => (this.opts.idle ? DEFAULT_WEAPON.grade : hero))
    for (const gun of this.loadout.mateGuns)
      if (gun.look !== undefined) grades[gun.look] = gun.grade
    const key = grades.join()
    if (key === this.mateGunsBaked) return
    this.mateGunsBaked = key
    bakeMates(this, grades)
  }
  private mateGunsBaked = ''
  /** 사장냥의 반동 (513번, Mate.kick과 같다). */
  private heroKick = 0
  private heroGun!: Phaser.GameObjects.Image

  /** index번째 고양이의 그림 차례 (mates.ts MATE_LOOKS): 자동 전투는 고양이마다 제 그림, 스테이지는 들어온 차례다. */
  private mateLook(index: number) {
    return this.mateGun(index)?.look ?? index
  }

  /** 자동 전투에서 다음 벽으로 가는 중인가 (493번): 벽을 부순 직후의 질주, 벽 전환, 아직 벽에 닿지 않은 동안. 벽 앞에서는 멈춰 선다. */
  private get idleAdvancing() {
    if (!this.opts.idle) return false
    return this.runRush > 0 || this.idleTransition || !this.walls.find((w) => !w.broken)?.arrived
  }

  /** 자동 전투에서 매수벽이 무너져 다시 설 때까지는 공격이 멈춘다 (492번): 매수벽 강화가 화력을 지킨다. */
  private get disarmed() {
    return Boolean(this.opts.idle && this.buyWall && !this.buyWall.active)
  }

  /** 몸은 회전하지 않고 팔·눈·꼬리가 함께 그려진 9방향 견착 자세로 바꾼다. */
  private poseGun(body: Phaser.GameObjects.Image, aim: number, kick: number, mate?: Mate) {
    // 생성·리사이즈·즉시 발사를 포함해 몸에는 표적 각도를 적용하지 않는다.
    body.setRotation(0)
    const index = mate ? this.mates.indexOf(mate) : -1
    const look = mate ? this.mateLook(index) : undefined
    const model = look === undefined ? 'hero' : mateModel(look)
    const grade = mate
      ? (this.mateGun(index)?.grade ?? this.opts.hero.weapon.grade)
      : this.opts.hero.weapon.grade
    const gun = mate?.gun ?? this.heroGun
    const pose = catGunPose(model, body.x, body.y, aim, this.reducedMotion ? 0 : kick)
    // 기세가 남아 있으면 벽 앞에서도 달리며 쏜다 (608번). 달리는 그림은 기세만큼 빨라진다.
    const dashing = this.momentum > 0.15
    const running = this.opts.idle && (this.idleAdvancing || dashing) && !this.reducedMotion
    const runFrame =
      running && this.wallFlight.strength < 0.5
        ? catRunFrame(this.runClock, index + 1, this.runRush > 0 || dashing)
        : undefined
    body.setTexture(
      bakeCatBody(this, pose.index, look, runFrame, !mate && this.time.now < this.hurtUntil),
    )
    gun
      .setTexture(bakeCatGun(this, grade, model, look))
      .setOrigin(CAT_GUN.pivotX / CAT_GUN.w, CAT_GUN.pivotY / CAT_GUN.h)
      .setDisplaySize(CAT_GUN.w * CAT_SCALE, CAT_GUN.h * CAT_SCALE)
      .setPosition(pose.x, pose.y)
      .setRotation(pose.angle)
      .setAlpha(body.alpha)
      .setVisible(body.visible)
    return pose
  }

  /** 한 발 쏜다. mate가 없으면 사장냥, 있으면 그 고양이가 같은 수치(무기·피해·연사·강화)로 쏜다(393번). */
  private fire(now: number, target: { x: number; y: number }, mate?: Mate) {
    const p = mate ? mate.body : this.player
    if (this.benched() ? mate === this.mates[0] : !mate) this.leadShots++
    const model = mate ? mateModel(this.mateLook(this.mates.indexOf(mate))) : 'hero'
    // 표적이 좌우로 바뀌어도 발사 순간에는 실제 총구에서 정확히 겨눈다.
    const aim = catGunAim(model, p.x, p.y, target)
    const gun = mate ? this.mateGun(this.mates.indexOf(mate)) : undefined
    const kind = gun?.kind ?? this.opts.hero.weapon.kind
    const grade = gun?.grade ?? this.opts.hero.weapon.grade
    const style = GRADE_FIRE[grade]
    // 재장전 (#587): 탄창을 다 쓰면 재장전 시간만큼 다음 한 발이 늦어진다(lastFire를 미래로 민다).
    const traits = WEAPON_TRAITS[kind]
    const reload = (shots: number) =>
      traits.magazine && shots % traits.magazine === 0 ? traits.reloadMs : 0
    // 견착한 손 안에서 총만 짧게 반동하고 몸과 발은 제자리를 지킨다.
    const kick = this.reducedMotion ? 0 : Math.min(1.5, style.flash)
    if (mate) {
      mate.kick = kick
      mate.shots++
      mate.lastFire = now + reload(mate.shots)
      mate.aim = aim
      this.damageStats.mateShots++
    } else {
      this.heroKick = kick
      this.heroShots++
      const wait = reload(this.heroShots)
      this.lastFire = now + wait
      if (wait > 0) this.pop(p.x, p.y - 70, '장전!', '#ffd84d', 16)
      // 총소리는 사장냥 것만: 넷이 다 내면 뭉개지고 오디오 노드가 쌓인다.
      sfx.shot(kind)
      this.aim = aim
    }
    // 총 손맛: 총구 화염. 크기·시간이 무기마다 다르다.
    const posed = this.poseGun(p, aim, kick, mate)
    const m = posed.muzzle
    // 기관단총의 흩어짐도 실제 총구에서 표적을 향한 방향을 기준으로 적용한다.
    const base = aimWithJitter(kind, catShotAngle(m, target), Math.random())
    const flash = this.flashes[this.flashIndex++ % this.flashes.length]
    flash
      .setPosition(m.x, m.y)
      .setRotation(base)
      .setTint(gradeTint(grade))
      .setScale(TEX * style.flash)
      .setAlpha(1)
      .setVisible(true)
    this.tweens.killTweensOf(flash)
    this.tweens.add({
      targets: flash,
      scale: 0.6 * TEX * style.flash,
      alpha: 0,
      duration: style.flashMs,
      onComplete: () => flash.setVisible(false),
    })
    // 산탄총: 총구 앞으로 불꽃이 부채꼴로 튄다(탄은 한 덩이, 362번).
    const sparkCount = Math.min(3, style.sparks)
    this.trail.setParticleTint(gradeTint(grade))
    for (let i = 0; i < sparkCount && !this.reducedMotion; i++) {
      const a = aim + (sparkCount > 1 ? ((i / (sparkCount - 1)) * 2 - 1) * 0.45 : 0)
      this.trail.emitParticleAt(m.x + Math.cos(a) * 18, m.y + Math.sin(a) * 18)
    }
    const stats = bulletStats(gun ?? this.loadout)
    const b = this.bullets.get(m.x, m.y, `bullet-${grade}-0`) as Bullet | null
    if (!b) return
    b.setTexture(`bullet-${grade}-0`).enableBody(true, m.x, m.y, true, true).setDepth(6.5)
    b.kind = kind
    b.grade = grade
    b.critical = gun?.critical ?? 1
    b.owner = mate ? (this.mateGun(this.mates.indexOf(mate))?.tag?.code ?? null) : 'boss'
    b.trailAt = now
    b.look = 0
    b.trailMs = Math.max(90, style.trailMs)
    b.damage = stats.damage * SHOT_WEIGHT * this.boost('boostDamage')
    b.power = stats.power
    b.splashRadius = stats.splashRadius
    b.splashDamage = stats.splashDamage * SHOT_WEIGHT
    b.pierce = pierceOf(kind)
    b.hitList = []
    // 자동 전투에서 사장냥이 매도벽(또는 큰손)을 겨눈 탄은 길 위의 물량을 뚫고 벽까지 간다 (504·516번).
    const aimed = target as Partial<Enemy>
    b.wallShot = Boolean(this.opts.idle) && !mate && Boolean(aimed.cell || aimed.boss)
    b.fromX = m.x
    b.fromY = m.y
    b.range = traits.range == null ? Number.POSITIVE_INFINITY : this.view().h * traits.range
    b.setDisplaySize(
      BULLET_W * stats.scale * style.length * 0.7 * BULLET_VISUAL_SCALE,
      BULLET_ART.h * stats.scale * style.width * 0.7 * BULLET_VISUAL_SCALE,
    ).setRotation(base)
    b.clearTint()
    const hb = bulletHitbox(b.width, b.height, style.length * 0.7 * BULLET_VISUAL_SCALE)
    b.body?.setCircle(hb.radius, hb.ox, hb.oy)
    const speed = gun?.bulletSpeed ?? this.loadout.bulletSpeed
    b.setVelocity(Math.cos(base) * speed, Math.sin(base) * speed)
    b.life = now + BULLET_LIFE
  }

  /** 적의 빛: 기절이면 주황, 느리면 파랑, 아니면 원래대로. */
  private paint(e: Enemy) {
    if (e.tintKind === 2) e.setTint(0xffb38a)
    else if (e.tintKind === 1) e.setTint(0x9fd4ff)
    // 매도벽 칸: 보통 칸은 조금 짙게, 약한 칸은 밝게(좌우로 움직여 노릴 곳). 대량 매도벽은 보라 그림 그대로 둔다.
    else if (e.cell && !e.cell.weak && !e.cell.wall.spec.boss) e.setTint(0xb4c4e4)
    else e.clearTint()
  }

  /** 느리게 한다: 더 느린 쪽, 더 오래 가는 쪽을 남긴다. */
  private slow(e: Enemy, factor: number, seconds: number) {
    const active = e.slowUntil > this.elapsed
    e.slowFactor = active ? Math.min(e.slowFactor, factor) : factor
    e.slowUntil = Math.max(e.slowUntil, this.elapsed + seconds)
  }

  // ── 마법 (392번): 총알과 따로, 제 주기에 스스로 나간다. 레벨이 오를수록 연출이 세 단계로 화려해진다.

  /** 마법의 풀과 파티클을 만든다. 탄·운석·줄기·빛은 미리 만들어 돌려 쓰고, 파티클은 한꺼번에 살아 있는 수를 묶어 폰에서 끊기지 않게 한다. */
  private createMagic() {
    this.casters.push({
      at: () => ({ x: this.player.x, y: this.player.y - 24 }),
      clock: new MagicClock(),
    })
    const soft = (config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) =>
      this.add
        .particles(0, 0, 'magic-soft', { emitting: false, maxAliveParticles: 140, ...config })
        .setDepth(6)
    this.waterFx = soft({
      speed: { min: 60, max: 240 },
      lifespan: { min: 260, max: 520 },
      scale: { start: 0.9 * TEX, end: 0 },
      alpha: { start: 1, end: 0.3 },
      gravityY: 420,
      tint: { onEmit: () => this.trailColor },
    })
    this.fireFx = soft({
      speed: { min: 30, max: 190 },
      lifespan: { min: 300, max: 640 },
      scale: { start: 1.3 * TEX, end: 0.2 * TEX },
      alpha: { start: 1, end: 0 },
      gravityY: -160,
      tint: [0xfff6c0, 0xffd04d, 0xff8a2a, 0xff4a1a, 0xd9261a],
    })
    this.boltFx = this.add
      .particles(0, 0, 'spark', {
        emitting: false,
        maxAliveParticles: 100,
        speed: { min: 120, max: 380 },
        lifespan: { min: 120, max: 300 },
        scale: { start: 1.8 * TEX, end: 0 },
        tint: [0xffffff, 0xfff27a, 0xffd23f, 0x9d8cff],
      })
      .setDepth(7)
    const hidden = (key: string, depth: number) =>
      this.add.image(0, 0, key).setDepth(depth).setVisible(false)
    // 풀은 고양이 넷이 같은 마법을 써도 모자라지 않게 392번의 두 배로 잡는다 (393번). 파티클은 위의 상한이 묶는다.
    for (let i = 0; i < 16; i++) {
      this.waters.push({
        img: hidden('magic-drop', 4),
        drawRemaining: 0,
        color: 0x83d5ff,
        spell: 'water',
        active: false,
        level: 1,
        x: 0,
        y: 0,
        dx: 0,
        dy: -1,
        half: 0,
        depth: 0,
        travelled: 0,
        hitList: [],
      })
    }
    for (let i = 0; i < 24; i++) {
      this.meteors.push({
        img: hidden('magic-rock', 6),
        warning: hidden(this.opts.idle ? 'magic-landing' : 'magic-ring', 3),
        crater: hidden('magic-scorch', 2.5).setTint(0x705d72),
        active: false,
        level: 1,
        tx: 0,
        ty: 0,
        t: 0,
        delay: 0,
        spell: 'meteor',
      })
    }
    for (let i = 0; i < 12; i++) this.bolts.push(this.add.graphics().setDepth(8).setVisible(false))
    for (let i = 0; i < 20; i++) {
      this.rings.push(hidden('magic-ring', 6))
      this.glows.push(hidden('magic-glow', 5))
    }
    // 땅 (433번): 충차 풀(고양이 넷이 같이 써도 넉넉히), 돌기둥, 흙먼지·돌 조각 파티클.
    this.dustFx = soft({
      speed: { min: 20, max: 120 },
      lifespan: { min: 380, max: 760 },
      scale: { start: 1.6 * TEX, end: 2.6 * TEX },
      alpha: { start: 0.7, end: 0 },
      gravityY: -20,
      tint: [0xd8c09a, 0xb8946a, 0x8a6a48],
    }).setDepth(4.5)
    this.rockFx = this.add
      .particles(0, 0, 'magic-rock', {
        emitting: false,
        maxAliveParticles: 80,
        speed: { min: 90, max: 300 },
        lifespan: { min: 360, max: 680 },
        scale: { start: 1.1 * TEX, end: 0.5 * TEX },
        rotate: { min: 0, max: 360 },
        gravityY: 620,
        alpha: { start: 1, end: 0.2 },
      })
      .setDepth(6)
    for (let i = 0; i < 12; i++) {
      this.rams.push({
        img: hidden('magic-ram', 4.6),
        active: false,
        level: 1,
        x: 0,
        y: 0,
        dx: 0,
        dy: -1,
        half: 0,
        depth: 0,
        t: 0,
        travelled: 0,
        nextSpike: 0,
        hitList: [],
      })
    }
    for (let i = 0; i < 16; i++) this.spikes.push(hidden('magic-spike', 3).setOrigin(0.5, 1))
  }

  /** 마법 소리: 같은 소리는 SOUND_GAP_MS 안에 한 번만 (393번, 고양이 넷이 함께 쓸 때). */
  private playSound(key: SoundKey) {
    const now = performance.now()
    if (now - (this.lastSound[key] ?? Number.NEGATIVE_INFINITY) < SOUND_GAP_MS) return
    this.lastSound[key] = now
    sfx[key]()
  }

  /** 마법의 외곽과 적이 잘 보이도록 파티클을 줄인다. */
  private fx(n: number) {
    return Math.ceil(n * (this.reducedMotion ? 0.2 : 0.45))
  }

  /** 4·5레벨은 3단계 연출이 조금씩 더 커진다. */
  private grow(level: number) {
    return 1 + Math.max(0, level - 3) * 0.12
  }

  /** 풀에서 꺼낸 빛·고리 하나를 한 번 퍼뜨린다. from·to는 텍스처 크기에 대한 배율. */
  private flare(
    img: Phaser.GameObjects.Image,
    x: number,
    y: number,
    tint: number,
    from: number,
    to: number,
    ms: number,
    alpha = 1,
  ) {
    this.tweens.killTweensOf(img)
    img
      .setPosition(x, y)
      .setTint(tint)
      .setScale(from * TEX)
      .setAlpha(alpha)
      .setVisible(true)
    this.tweens.add({
      targets: img,
      scale: to * TEX,
      alpha: 0,
      duration: ms,
      ease: 'Cubic.easeOut',
      onComplete: () => img.setVisible(false),
    })
  }

  /** 반지름 r(px)의 고리와 빛. 고리 텍스처는 반지름 36, 빛은 32. */
  private ring(x: number, y: number, tint: number, r: number, ms: number) {
    this.flare(
      this.rings[this.ringIndex++ % this.rings.length].setTexture('magic-ring'),
      x,
      y,
      tint,
      0.25,
      r / 36,
      ms,
    )
  }
  private glow(x: number, y: number, tint: number, r: number, ms: number, alpha = 0.8) {
    this.flare(
      this.glows[this.glowIndex++ % this.glows.length],
      x,
      y,
      tint,
      0.3,
      r / 32,
      Math.min(ms, 240),
      alpha * 0.45,
    )
  }

  /** 마법이 노릴 수 있는 적: 살아 있고 화면 안에 들어온 적. 같은 배열을 다시 채운다. */
  private magicTargets(area = false, global = false): Enemy[] {
    const buf = this.targetBuf
    buf.length = 0
    const { w, h } = this.view()
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy
      if (
        e.active &&
        !e.dying &&
        (e.cell ? e.cell.wall.y > 0 : e.y > (global ? 0 : 12)) &&
        e.y < h &&
        e.x > 0 &&
        e.x < w &&
        !this.held(e) &&
        (global || !this.beyondWall(e) || (area && Boolean(e.cell)))
      )
        buf.push(e)
    }
    return buf
  }

  /** 시전자마다 주기가 된 마법을 쏜다. 노릴 적이 없거나 풀이 다 날고 있으면 잠시 뒤 다시 본다. */
  private castMagic() {
    // 자동 전투 (501번): 고양이는 제 고유 스킬만 쓰고 사장냥은 쓰지 않는다.
    // 스테이지에 데려온 고양이 (669번)도 제 고유 스킬만 쓰지만, 사장냥은 전처럼 카드로 배운 마법을 쓴다.
    const own = this.loadout.mateMagic
    for (const caster of this.casters) {
      if (caster.mate !== undefined && this.mates[caster.mate].drop !== 0) continue
      const boss = caster.mate === undefined
      if (own && boss && (this.opts.idle || this.benched())) continue
      const ownCat = own && !boss
      for (const m of ownCat ? SPELLS : MAGICS) {
        if (ownCat && caster.mate !== undefined && !own[caster.mate]?.includes(m)) continue
        // 자동 전투의 스킬 레벨은 고양이마다 다르다 (515번): 같은 스킬의 두 마리도 저마다 제 레벨로 쓴다.
        const level =
          (ownCat && caster.mate !== undefined
            ? this.loadout.mateMagicLevels?.[caster.mate]
            : null) ??
          (m === 'water' || m === 'meteor' || m === 'lightning' || m === 'earth'
            ? this.loadout[m]
            : 0)
        const now = isArrowSpell(m) ? this.arrowElapsed : this.elapsed
        if (!caster.clock.due(m, level, now)) continue
        const from = caster.at()
        const owner = caster.mate === undefined ? 'boss' : this.mateGun(caster.mate)?.tag?.code
        const cast =
          m === 'auroraNight'
            ? this.castAuroraNight(from, level, caster.mate)
            : isFlow(m)
              ? this.castWater(from, level, m, owner)
              : isFall(m)
                ? this.castMeteor(from, level, m, owner)
                : m === 'earth'
                  ? this.castEarth(from, level, owner)
                  : this.castLightning(from, level, owner)
        if (cast) {
          caster.clock.cast(m, level, now)
          this.damageStats.casts[m]++
          if (caster.mate !== undefined) {
            this.damageStats.mateCasts[caster.mate]++
            if (!this.reducedMotion && this.mateGun(caster.mate)?.tag?.grade === 'S') {
              this.glow(from.x, from.y, 0x6df4ee, 26, 220)
              this.ring(from.x, from.y, 0xffda82, 34, 340)
            }
          }
        } else {
          caster.clock.retry(m, now)
        }
      }
    }
  }

  private castAuroraNight(from: { x: number; y: number }, level: number, mateIndex?: number) {
    if (this.auroraSweep || !this.magicTargets(true, true).length) return false
    const body = mateIndex === undefined ? undefined : this.mates[mateIndex]?.body
    const origin = body ? { x: body.x, y: body.y + 4 } : { x: from.x, y: from.y }
    if (body && !this.reducedMotion) {
      this.tweens.add({
        targets: body,
        scaleY: body.scaleY * 1.08,
        delay: 290 / AURORA_CAST_SPEED,
        duration: 95 / AURORA_CAST_SPEED,
        yoyo: true,
      })
    }
    sfx.charge()
    const hem = this.add
      .image(origin.x, origin.y + 9, 'aurora-hem')
      .setDisplaySize(76, 30)
      .setDepth(6)
    this.tweens.add({
      targets: hem,
      alpha: 0,
      delay: 320,
      duration: 180,
      onComplete: () => hem.destroy(),
    })
    this.auroraFlare(origin.x, origin.y + 8, 26, 420, true)
    if (!this.reducedMotion) {
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3
        const spark = this.add
          .image(
            origin.x + 55 * Math.cos(angle),
            origin.y + 32 * Math.sin(angle),
            'aurora-polar-star',
          )
          .setDisplaySize(13, 13)
          .setDepth(7)
        this.tweens.add({
          targets: spark,
          x: origin.x,
          y: origin.y,
          duration: 310 / AURORA_CAST_SPEED,
          ease: 'Quad.easeIn',
          onComplete: () => spark.destroy(),
        })
      }
    }
    const ribbon = this.add
      .image(origin.x, origin.y, 'aurora-ribbon')
      .setOrigin(0.5, 0)
      .setDisplaySize(8, 4)
      .setDepth(6)
    this.auroraSweep = {
      owner: (mateIndex === undefined ? undefined : this.mateGun(mateIndex)?.tag?.code) ?? 'boss',
      released: false,
      stamped: false,
      started: this.elapsed,
      origin,
      ribbon,
      damage:
        auroraNightStats(level).damage *
        this.attackDamage(mateIndex === undefined ? undefined : this.mateGun(mateIndex)?.tag?.code),
      step: 0,
      distance: 0,
      nextHit: new Map(),
    }
    const { w } = this.view()
    const title = this.add
      .text(
        Phaser.Math.Clamp(from.x, 57, w - 57),
        Math.max(16, from.y - 54),
        SPELLBOOK.auroraNight.name,
        {
          ...WALL_LABEL_STYLE,
          color: '#fff3bc',
          stroke: '#383058',
          strokeThickness: 5,
        },
      )
      .setOrigin(0.5)
      .setDepth(9)
    this.tweens.add({
      targets: title,
      alpha: 0,
      delay: 640,
      duration: 240,
      onComplete: () => title.destroy(),
    })
    return true
  }

  private auroraFlare(x: number, y: number, size: number, duration: number, paw = false) {
    const star = this.add
      .image(x, y, paw ? 'aurora-paw' : 'aurora-polar-star')
      .setDisplaySize(size, size)
      .setDepth(7)
    if (!this.reducedMotion) {
      this.tweens.add({
        targets: star,
        scale: { from: star.scaleX * 0.4, to: star.scaleX },
        angle: paw ? 0 : 30,
        duration: duration * 0.55,
        ease: 'Cubic.easeOut',
      })
    }
    this.tweens.add({
      targets: star,
      alpha: 0,
      delay: duration * 0.55,
      duration: duration * 0.45,
      onComplete: () => star.destroy(),
    })
  }

  private auroraWallContact(y: number) {
    const lane = this.lane()
    this.auroraFlare(lane.left + lane.width / 2, y + 6, 42, 480, true)
    for (const at of [0.1, 0.32, 0.68, 0.9]) {
      const star = this.add
        .image(lane.left + lane.width * at, y, 'aurora-contact-star')
        .setDisplaySize(42, 42)
        .setDepth(7)
      this.tweens.add({
        targets: star,
        alpha: 0,
        delay: 170,
        duration: 240,
        onComplete: () => star.destroy(),
      })
    }
  }

  private advanceAuroraSweep() {
    const sweep = this.auroraSweep
    if (!sweep) return
    const age = this.elapsed - sweep.started
    const { w, h } = this.view()
    const height = 113
    const bottom = h - (36 * height) / 72
    const capeTop = Math.min(bottom, sweep.origin.y - height * 0.74)
    if (age < AURORA_CHARGE_SECONDS) {
      const spread = Phaser.Math.SmoothStep(
        age,
        AURORA_CHARGE_SECONDS * 0.42,
        AURORA_CHARGE_SECONDS,
      )
      sweep.ribbon
        .setPosition(
          Phaser.Math.Linear(sweep.origin.x, w / 2, spread),
          Phaser.Math.Linear(sweep.origin.y, capeTop, spread),
        )
        .setDisplaySize(8 + (w - 8) * spread, 4 + (height - 4) * spread)
      return
    }
    if (!sweep.released) {
      sweep.released = true
      sfx.auroraRelease()
    }
    const endStep = Math.floor((age - AURORA_CHARGE_SECONDS) * AURORA_STEPS_PER_SECOND)
    const freeStep = (bottom + height) / (0.72 * AURORA_STEPS_PER_SECOND)
    if (sweep.step >= endStep) return
    const targets = this.magicTargets(true, true).map((enemy) => {
      const u = enemy.x / w
      const back = auroraFold(u, true)
      const radius = Math.min(18, enemy.displayHeight * 0.25)
      return {
        enemy,
        leading: ((back.edge - 0.8 * back.height) * height) / 72 - radius,
        trailing: (auroraEdge(u) * height) / 72 + radius,
      }
    })
    const layers = this.auroraLayers(height)
    while (sweep.step < endStep && sweep.distance < bottom + height) {
      sweep.step++
      const top = bottom - sweep.distance
      let contact = false
      for (const { enemy, leading, trailing } of targets) {
        if (!enemy.active || enemy.dying || enemy.y < top + leading || enemy.y > top + trailing)
          continue
        const wall = enemy.cell?.wall
        const target = wall ? this.frontLayer(wall) : enemy
        if (!target) continue
        contact = true
        const key = wall ?? enemy
        const born = wall ? 0 : enemy.born
        const next = sweep.nextHit.get(key)
        if (next && next.born === born && sweep.step < next.step) continue
        sweep.nextHit.set(key, { step: sweep.step + AURORA_TICK_STEPS, born })
        if (wall && !sweep.stamped) {
          sweep.stamped = true
          this.auroraWallContact(wall.y)
        } else if (!this.isVaultGuardian(target)) {
          this.auroraFlare(enemy.x, enemy.y, 24, 115)
        }
        this.hit(target, sweep.damage, -Math.PI / 2, 'auroraNight', true, sweep.owner)
      }
      // 뒤 매도벽 (675번): 장막이 겹쳐 있는 동안 맨 앞 벽처럼 느려지고 0.125초마다 맞는다. 피해는 벽 하나를 지날 때마다 절반이다.
      for (const layer of layers) {
        if (layer.y < top + layer.leading || layer.y > top + layer.trailing) continue
        contact = true
        const next = sweep.nextHit.get(layer.key)
        if (next && sweep.step < next.step) continue
        sweep.nextHit.set(layer.key, { step: sweep.step + AURORA_TICK_STEPS, born: 0 })
        const damage = sweep.damage * IDLE_PIERCE[layer.behind]
        this.reportIdleHit(layer.wall, 'auroraNight', damage, layer.behind)
        if (!sweep.stamped) {
          sweep.stamped = true
          this.auroraWallContact(layer.y + this.layerHeight() / 2)
        } else {
          this.auroraFlare(layer.x, layer.y, 20, 115)
        }
        this.damageNumberAt(
          this.pierceOwners[layer.behind - 1],
          layer.x,
          layer.y,
          damage,
          'auroraNight',
          false,
          layer.behind,
        )
      }
      sweep.distance += freeStep * (contact ? AURORA_CONTACT_SPEED : 1)
    }
    sweep.ribbon
      .setPosition(w / 2, Math.min(capeTop, bottom - sweep.distance))
      .setDisplaySize(w, height)
    if (sweep.distance >= bottom + height) {
      sweep.ribbon.destroy()
      this.auroraSweep = null
      this.auroraLayerKeys.clear()
    }
  }

  /**
   * 극광의 밤이 닿는 뒤 매도벽들 (673·675번): 뒤 벽은 물리 대상이 아니라 장막이 지나갈 때 여기서 판정한다. 총알의 관통(520번)과 같이 대량
   * 매도벽은 넘지 못하고, 이미 바닥(체력 1)까지 깎인 벽은 맞지 않는다. band는 장막 가운데(u = 0.5)의 앞뒤 가장자리다.
   */
  private auroraLayers(height: number) {
    if (!this.opts.idle || !this.idleQueue || this.idleTransition || this.circuit) return []
    const reach = idlePierceReach(this.idleWall)
    const back = auroraFold(0.5, true)
    const edge = auroraEdge(0.5)
    return this.idleQueue
      .behind(this.view().w / 2, 0, 0)
      .filter((layer) => layer.wall - this.idleWall <= reach && layer.hp > IDLE_PIERCE_FLOOR)
      .map((layer) => {
        const behind = layer.wall - this.idleWall
        let key = this.auroraLayerKeys.get(layer.wall)
        if (!key) {
          key = {}
          this.auroraLayerKeys.set(layer.wall, key)
        }
        return {
          ...layer,
          behind,
          key,
          leading: ((back.edge - 0.8 * back.height) * height) / 72 - 18,
          trailing: (edge * height) / 72 + 18,
        }
      })
      .filter((layer) => layer.behind >= 1 && layer.behind < IDLE_PIERCE.length)
  }

  /** 뒤 벽마다 타격 주기를 따로 세는 열쇠. 장막이 끝나면 비운다. */
  private auroraLayerKeys = new Map<number, object>()

  private updateMagic(dt: number) {
    this.advanceAuroraSweep()
    for (const s of this.waters) if (s.active) this.moveWater(s, dt)
    for (const s of this.meteors) if (s.active) this.moveMeteor(s, dt)
    for (const r of this.rams) if (r.active) this.moveRam(r, dt)
  }

  // 물: 가까운 적에게 물방울(Lv.1, 맞으면 터져 둘레를 적신다) → 물줄기(Lv.2, 꿰뚫는다) → 큰 물결(Lv.3, 넓게 쓸고 간다). 맞은 적은 느려진다.

  /**
   * 물처럼 날아가는 마법 셋의 모양 (561번): 물은 레벨에 따라 물방울 → 물줄기 → 큰 물결, 얼음은 늘 곧은 창(물줄기 모양), 바람은 늘 넓은
   * 돌풍(물결 모양)이다.
   */
  private flowForm(spell: WaterShot['spell'], level: number): 'drop' | 'jet' | 'wave' {
    if (spell === 'ice') return 'jet'
    if (spell === 'wind') return 'wave'
    if (spell !== 'water') return SPELLBOOK[spell].form
    const tier = magicTier(level)
    return tier === 1 ? 'drop' : tier === 2 ? 'jet' : 'wave'
  }

  private castWater(
    from: { x: number; y: number },
    level: number,
    spell: WaterShot['spell'] = 'water',
    owner?: string,
  ): boolean {
    const target = nearestTo(this.magicTargets(), from)
    const s = this.waters.find((w) => !w.active)
    if (!target || !s) return false
    const tier = magicTier(level)
    const form = this.flowForm(spell, level)
    const a = Math.atan2(target.y - from.y, target.x - from.x)
    s.active = true
    s.owner = owner
    s.level = level
    s.spell = spell
    const arrow = isArrowSpell(spell)
    s.drawRemaining = arrow ? ARROW_DRAW_SECONDS : 0
    s.img.setDepth(arrow ? 6.8 : 4)
    s.color = hexColor(SKILL_MARK_COLORS[spell].mid)
    s.x = from.x
    s.y = from.y
    s.dx = Math.cos(a)
    s.dy = Math.sin(a)
    s.travelled = 0
    s.hitList.length = 0
    s.depth = form === 'wave' ? 18 : 12
    s.img
      .setTexture(
        spell === 'ice'
          ? 'magic-ice'
          : spell === 'wind'
            ? 'magic-gust'
            : spell !== 'water'
              ? spellKey(spell)
              : form === 'wave'
                ? 'magic-wave'
                : 'magic-drop',
      )
      .setPosition(s.x, s.y)
      .setRotation(a)
      .setAlpha(1)
      .setVisible(true)
    if (form === 'drop') {
      // 물방울은 꼬리가 있고, spellbook의 구슬은 둥글다.
      if (spell === 'water') s.img.setDisplaySize(36, 23)
      else
        s.img.setDisplaySize(
          (spell === 'fire' || spell === 'star' ? 46 : 30) + level * 3,
          30 + level * 3,
        )
    } else if (form === 'jet') {
      // 물줄기 말고는 레벨이 오를수록 길고 굵다.
      const k = spell === 'water' ? 1 : 1 + (level - 1) * 0.12
      s.img.setDisplaySize(92 * k, (spell === 'water' ? 26 : 30) * k)
    }
    this.trailColor = s.color
    this.moveWater(s, 0)
    this.waterFx.explode(this.fx(3 * tier), from.x, from.y)
    if (!isArrowSpell(spell)) this.playSound('splash')
    return true
  }

  private moveWater(s: WaterShot, dt: number) {
    if (s.drawRemaining > 0) {
      const elapsed = Math.min(dt / this.simSpeed, s.drawRemaining)
      s.drawRemaining -= elapsed
      const draw = 1 - s.drawRemaining / ARROW_DRAW_SECONDS
      const retreat = (this.reducedMotion ? 5 : 23) * Phaser.Math.Easing.Sine.Out(draw)
      // Only the floating arrow moves. Reserve its shot slot but defer collision until release.
      s.img.setPosition(s.x - s.dx * retreat, s.y - s.dy * retreat).setAlpha(0.45 + 0.55 * draw)
      if (s.drawRemaining > 0) return
      s.x = s.img.x
      s.y = s.img.y
      this.playSound('whoosh')
      dt -= elapsed * this.simSpeed
    }
    this.trailColor = s.color
    const st = flowStats(s.spell, s.level)
    const tier = magicTier(s.level)
    const form = this.flowForm(s.spell, s.level)
    const step = st.speed * dt
    s.x += s.dx * step
    s.y += s.dy * step
    s.travelled += step
    // 큰 물결은 나아가며 넓어진다.
    s.half = form === 'wave' ? Math.min(st.half, 24 + s.travelled * 0.5) : st.half
    const { w, h } = this.view()
    const left = WATER_RANGE - s.travelled
    if (left <= 0 || s.y < -80 || s.y > h + 80 || s.x < -80 || s.x > w + 80) {
      this.endWater(s)
      return
    }
    s.img.setPosition(s.x, s.y).setAlpha(Math.min(1, left / WATER_FADE))
    if (form === 'wave') s.img.setDisplaySize(58 * this.grow(s.level), s.half * 2.1)
    if (dt > 0) {
      // 꼬리 물보라: 물방울은 가끔, 물줄기는 촘촘히, 물결은 폭 전체에서 거품이 튄다.
      if (form === 'drop') {
        if (Math.random() < 0.5) this.waterFx.emitParticleAt(s.x - s.dx * 12, s.y - s.dy * 12)
      } else if (form === 'jet') {
        this.waterFx.emitParticleAt(s.x - s.dx * 30, s.y - s.dy * 30, 2)
      } else {
        for (let i = 0; i < this.fx(2); i++) {
          const k = (Math.random() * 2 - 1) * s.half
          this.waterFx.emitParticleAt(s.x - s.dy * k, s.y + s.dx * k)
        }
      }
    }
    const angle = Math.atan2(s.dy, s.dx)
    const arrow = isArrowSpell(s.spell)
    for (const e of this.magicTargets()) {
      if (s.hitList.includes(e)) continue
      // 화살은 매도벽의 칸을 생긴 대로(네모) 맞힌다 (730번): 칸의 한가운데(반지름)만 보면 비껴 간 화살이 벽을 그냥 지나간다.
      const touches =
        sweepHits(s, e, UNITS[e.kind].r) ||
        (arrow && e.cell && this.areaDistance(e, s.x, s.y) <= Math.max(s.half, s.depth))
      if (!touches) continue
      if (!st.pierce) {
        this.waterSplash(s, st, e.x, e.y)
        return
      }
      if (this.opts.idle && !this.reducedMotion && s.hitList.length === 0)
        this.ring(e.x, e.y, s.color, Math.min(30, 16 + s.level * 2), 220)
      // 맞아서 부서지면 칸이 지워지므로 맞히기 전에 본다.
      const wasCell = Boolean(e.cell)
      s.hitList.push(e)
      if (!this.isVaultGuardian(e)) this.waterFx.explode(this.fx(2 + tier), e.x, e.y)
      this.waterHit(e, st, angle, false, s.spell, s.owner)
      // 화살은 매도벽을 뚫지 못한다 (730번): 벽의 칸에 박히면 거기서 끝난다. 매도 물량과 몬스터는 전처럼 뚫고 간다.
      if (arrow && wasCell) {
        this.endWater(s)
        return
      }
    }
  }

  /** 물방울이 처음 맞은 적에서 터진다: 둘레의 적이 모두 젖는다. */
  private waterSplash(s: WaterShot, st: WaterStats, x: number, y: number) {
    this.endWater(s)
    if (!this.opts.vault?.score) {
      // 터지는 빛깔은 마법의 색을 따른다 (563번).
      const look =
        s.spell === 'water' || s.spell === 'ice' || s.spell === 'wind' ? null : SPELLBOOK[s.spell]
      if (s.spell === 'fire') {
        const bloom =
          this.rings[this.ringIndex++ % this.rings.length].setTexture('magic-fire-bloom')
        this.flare(bloom, x, y, 0xffffff, 0.3, st.splash / 32, this.reducedMotion ? 160 : 310)
      } else this.ring(x, y, look ? hexColor(look.colors.mid) : 0x6cc0ff, st.splash, 260)
      this.glow(x, y, look ? hexColor(look.colors.light) : 0xbfe8ff, st.splash * 0.8, 200, 0.6)
      if (!look) this.waterFx.explode(this.fx(10), x, y)
    }
    const angle = Math.atan2(s.dy, s.dx)
    for (const e of this.magicTargets(true)) {
      if (this.areaDistance(e, x, y) <= st.splash)
        this.waterHit(e, st, angle, true, s.spell, s.owner)
    }
  }

  private waterHit(
    e: Enemy,
    st: WaterStats,
    angle: number,
    area = false,
    spell: Flow = 'water',
    owner?: string,
  ) {
    if (st.slowSeconds > 0) this.slow(e, st.slowFactor, st.slowSeconds)
    // 얼음 (561번): 맞은 적이 잠깐 얼어붙는다. 매도벽 칸과 큰손은 얼지 않는다.
    if (st.stunSeconds > 0 && !e.cell && !e.boss) {
      e.stunUntil = Math.max(e.stunUntil, this.elapsed + st.stunSeconds)
    }
    // 바람 (561번): 맞은 적이 온 쪽으로 밀려난다. 매도벽 칸과 큰손은 밀리지 않는다.
    if (st.pushSeconds > 0 && !e.cell && !e.boss) {
      e.setY(Math.max(-20, e.y - st.pushSeconds * WIND_PUSH))
    }
    this.hit(e, st.damage * this.attackDamage(owner), angle, spell, area, owner)
  }

  private endWater(s: WaterShot) {
    s.active = false
    s.img.setVisible(false)
  }

  // 메테오: 밀집된 적을 예측 조준하고 경고 원 뒤 운석을 수직 낙하시킨다. 화상·지형 피해는 없다.

  private castMeteor(
    from: { x: number; y: number },
    level: number,
    spell: Fall = 'meteor',
    owner?: string,
  ): boolean {
    const st = fallStats(spell, level)
    const look = spell === 'meteor' ? null : SPELLBOOK[spell]
    // 시전자별로 같은 밀집도의 적은 가까운 쪽부터 고른다.
    const candidates = [...this.magicTargets()].sort(
      (a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y),
    )
    // 여러 자리를 친다 (709번): 운석마다 다른 과녁이고, 다른 고양이가 막 던진 자리도 피한다.
    this.recentFalls = this.recentFalls.filter((f) => f.until > this.elapsed)
    const targets = fallTargets(candidates, st.count, st.radius, this.recentFalls)
    const free = this.meteors.filter((s) => !s.active)
    if (targets.length === 0 || free.length < st.count) return false
    for (let i = 0; i < st.count; i++) {
      const target = targets[i]
      const v = target.body?.velocity
      // 과녁이 모자라 같은 자리를 다시 쓰면 반지름의 절반쯤 비껴 떨어뜨린다.
      const again = targets.indexOf(target) < i
      const s = free[i]
      s.active = true
      s.owner = owner
      s.level = level
      s.spell = spell
      s.delay = i * 0.16
      s.t = -s.delay
      s.tx = Phaser.Math.Clamp(
        target.x +
          (v?.x ?? 0) * (st.warning + s.delay) +
          (again ? (i % 2 ? -1 : 1) * st.radius * 0.5 : 0),
        12,
        this.view().w - 12,
      )
      s.ty = Phaser.Math.Clamp(
        target.y + (v?.y ?? 0) * (st.warning + s.delay),
        12,
        this.view().h - 50,
      )
      s.img.setTexture(spell === 'meteor' ? 'magic-paw-comet' : spellKey(spell)).clearTint()
      s.img.setVisible(false).setAlpha(1)
      s.warning
        .setTexture(
          spell === 'meteor'
            ? 'magic-paw-warning'
            : this.opts.idle
              ? 'magic-landing'
              : 'magic-ring',
        )
        .setPosition(s.tx, s.ty)
        .setTint(look ? hexColor(look.colors.mid) : 0xff8d76)
        .setDisplaySize(st.radius * 2, st.radius)
        .setAlpha(0.6)
        .setVisible(false)
      this.recentFalls.push({ x: s.tx, y: s.ty, until: this.elapsed + st.warning + s.delay + 0.6 })
    }
    this.playSound('whoosh')
    return true
  }

  private moveMeteor(s: MeteorShot, dt: number) {
    s.t += dt
    if (s.t < 0) return
    const st = fallStats(s.spell, s.level)
    const progress = Math.min(1, s.t / st.warning)
    s.warning.setVisible(true).setAlpha(0.3 + progress * 0.45)
    const drop = Math.max(0, (progress - 0.45) / 0.55)
    const size =
      (s.spell === 'bomb' ? 46 : s.spell !== 'meteor' ? 24 : s.level === 1 ? 26 : 40) *
      this.grow(s.level)
    const comet = s.spell === 'meteor'
    s.img
      .setOrigin(0.5, comet ? 0.77 : 0.5)
      .setVisible(drop > 0)
      .setDisplaySize(size, comet ? size * 1.8 : size)
      .setPosition(s.tx, s.ty - 280 * (1 - drop * drop))
      .setRotation(comet ? 0 : drop * 1.5)
    if (drop > 0 && !this.reducedMotion && (s.spell === 'meteor' || s.spell === 'bomb'))
      this.fireFx.emitParticleAt(s.img.x, s.img.y - size / 2, 1)
    if (progress < 1) return
    s.active = false
    s.img.setVisible(false)
    s.warning.setVisible(false)
    this.meteorImpact(s)
  }

  private meteorImpact(s: MeteorShot) {
    const { tx: x, ty: y, level, spell } = s
    const st = fallStats(spell, level)
    if (!this.opts.vault?.score) {
      const look = spell === 'meteor' ? null : SPELLBOOK[spell]
      this.ring(x, y, look ? hexColor(look.colors.mid) : 0xff9a78, st.radius, 380)
      if (!this.reducedMotion)
        this.glow(x, y, look ? hexColor(look.colors.light) : 0xffc49a, st.radius, 240, 0.7)
      // 돌 파편과 먼지는 운석과 폭탄만 낸다.
      if (spell === 'meteor' || spell === 'bomb') {
        this.rockFx.explode(this.fx(10 + level * 3), x, y)
        this.dustFx.explode(this.fx(8 + level * 2), x, y)
      }
      this.tweens.killTweensOf(s.crater)
      s.crater
        .setTexture(
          spell === 'meteor'
            ? 'magic-paw-print'
            : spell === 'bomb'
              ? 'magic-scorch'
              : spellKey(spell),
        )
        .setTint(spell === 'bomb' ? 0x705d72 : 0xffffff)
        .setPosition(x, y)
        .setDisplaySize(st.radius * 1.5, st.radius * (spell === 'meteor' ? 1.05 : 0.65))
        .setAlpha(spell === 'meteor' ? 0.95 : 0.5)
        .setVisible(true)
      this.tweens.add({
        targets: s.crater,
        alpha: 0,
        duration: 900,
        onComplete: () => s.crater.setVisible(false),
      })
    }
    this.playSound('boom')
    // 범위 안의 뒤쪽 매도벽도 맞는다. 묶인 벽은 운석당 한 번만 맞는다.
    for (const e of [...this.magicTargets(true)]) {
      const distance = this.areaDistance(e, x, y)
      const factor = meteorFalloff(distance, st.radius)
      if (!factor) continue
      if (st.stunSeconds > 0) e.stunUntil = Math.max(e.stunUntil, this.elapsed + st.stunSeconds)
      if (st.slowSeconds > 0) this.slow(e, st.slowFactor, st.slowSeconds)
      this.hit(
        e,
        st.damage * this.attackDamage(s.owner) * factor,
        Math.atan2(e.y - y, e.x - x),
        spell,
        true,
        s.owner,
      )
    }
  }

  // 충차는 매도벽만 겨냥한다. 이동 중 일반 적과 보스는 통과한다.
  private isSiege = (e: Enemy) => Boolean(e.cell)

  /**
   * 매도벽이 없는 판(스테이지·수련·EX의 디펜스)에서는 충차가 몬스터를 들이받는다 (698번): 벽만 겨냥하면 충차가 한 번도 나가지 않아
   * 판다냥이 쓸모없었다. 자동 전투와 매도벽 돌파 판은 전처럼 벽만 친다.
   */
  private get ramHitsMonsters() {
    return !this.opts.idle && !this.assault
  }

  private castEarth(from: { x: number; y: number }, level: number, owner?: string): boolean {
    const st = earthStats(level)
    const target = this.ramHitsMonsters
      ? nearestTo(this.magicTargets(), from)
      : siegeTarget(this.magicTargets(), from, this.isSiege)
    const s = this.rams.find((r) => !r.active)
    if (!target || !s) return false
    const tier = magicTier(level)
    // 충차는 시전자 바로 위의 매도벽을 향해 곧게 달린다. 출발점은 벽 끝을 넘지 않게 한다.
    let sx = target.x
    if (target.cell) {
      const half = Math.max(0, target.displayWidth / 2 - 14)
      sx = Phaser.Math.Clamp(from.x, target.x - half, target.x + half)
    }
    // 크게 (사용자): 길이 약 130px(돌 충차) → 160 → 200px(대지 충차), 4·5레벨은 더. 화면 아래 끝에서 밀고 올라온다.
    const k = [1.5, 1.85, 2.25][tier - 1] * this.grow(level)
    const { w, h } = this.view()
    const side = 24 * k
    sx = Phaser.Math.Clamp(sx, side, w - side)
    const sy = Math.max(h + 10 * k, target.y + 60)
    const a = -Math.PI / 2
    this.tweens.killTweensOf(s.img)
    s.active = true
    s.owner = owner
    s.level = level
    s.x = sx
    s.y = sy
    s.dx = 0
    s.dy = -1
    // 맞는 폭과 길이는 보이는 크기를 따른다(통나무 앞끝이 닿으면 들이받는다).
    s.half = Math.max(st.half, 20 * k)
    s.depth = 42 * k
    s.t = 0
    s.travelled = 0
    s.nextSpike = SPIKE_GAP
    s.hitList.length = 0
    s.img
      .setPosition(s.x, s.y)
      .setRotation(a)
      .setScale((TEX * k) / RAM_ART)
      .setAlpha(1)
      .setVisible(true)
    this.dustFx.explode(this.fx(6 + tier * 4), sx, Math.min(sy, h - 10))
    this.rockFx.explode(this.fx(2 + tier * 2), sx, Math.min(sy, h - 10))
    this.playSound('rumble')
    return true
  }

  private moveRam(s: RamShot, dt: number) {
    const st = earthStats(s.level)
    const tier = magicTier(s.level)
    s.t += dt
    if (s.t < RAM_WINDUP) {
      // 뒤로 당겼다가(힘 모으기) 박차고 나간다. 당기는 동안은 아무것도 맞히지 않는다.
      const back = Math.sin((s.t / RAM_WINDUP) * Math.PI * 0.5) * 18
      s.img.setPosition(s.x - s.dx * back, s.y - s.dy * back)
      if (dt > 0 && Math.random() < 0.5) this.dustFx.emitParticleAt(s.x, s.y + 20)
      return
    }
    const step = ramSpeed(st.speed, s.t - RAM_WINDUP) * dt
    s.x += s.dx * step
    s.y += s.dy * step
    s.travelled += step
    const { w, h } = this.view()
    const left = RAM_RANGE - s.travelled
    if (left <= 0 || s.y < -80 || s.y > h + 80 || s.x < -80 || s.x > w + 80) {
      s.active = false
      s.img.setVisible(false)
      return
    }
    // 달리며 살짝 덜컹거린다.
    const bob = Math.sin(s.t * 40) * 1.5
    s.img.setPosition(s.x - s.dy * bob, s.y + s.dx * bob).setAlpha(Math.min(1, left / 120))
    if (dt > 0) {
      // 꼬리 흙먼지: 단계가 높을수록 짙고, 대지 충차는 지나간 길에 돌기둥이 솟는다.
      const bx = s.x - s.dx * s.depth
      const by = s.y - s.dy * s.depth
      if (tier === 1) {
        if (Math.random() < 0.5) this.dustFx.emitParticleAt(bx, by)
      } else {
        this.dustFx.emitParticleAt(bx, by, tier)
        if (Math.random() < 0.25 * tier) this.rockFx.emitParticleAt(bx, by)
      }
      if (tier === 3) {
        while (s.travelled >= s.nextSpike) {
          const back = s.travelled - s.nextSpike + s.depth
          this.spike(s.x - s.dx * back, s.y - s.dy * back + 14, 0.75 * this.grow(s.level))
          s.nextSpike += SPIKE_GAP
        }
      }
    }
    if (this.ramHitsMonsters) {
      // 벽이 없는 판 (698번): 멈추지 않고 달리며 지나가는 몬스터를 한 번씩 들이받고 옆으로 밀친다. 보스는 밀리지 않는다.
      const dmg = st.damage * st.siege * this.attackDamage(s.owner)
      for (const e of this.magicTargets()) {
        if (s.hitList.includes(e) || !sweepHits(s, e, UNITS[e.kind].r)) continue
        if (s.hitList.length === 0) {
          this.playSound('ram')
          haptic.medium()
          this.damageStats.rams++
        }
        s.hitList.push(e)
        if (!this.isVaultGuardian(e)) this.rockFx.explode(this.fx(3 + tier * 2), e.x, e.y)
        if (!e.boss) e.setX(Phaser.Math.Clamp(e.x + (e.x < s.x ? -1 : 1) * 26, 16, w - 16))
        this.hit(e, dmg, -Math.PI / 2, 'siege', false, s.owner)
      }
      return
    }
    for (const e of this.magicTargets()) {
      if (!this.isSiege(e)) continue
      // 벽 덩어리는 가로로 길어 원이 아니라 네모로 본다.
      if (
        Math.abs(e.x - s.x) > e.displayWidth / 2 + 6 ||
        Math.abs(e.y - s.y) > e.displayHeight / 2 + s.depth
      )
        continue
      this.ramImpact(s, st, e)
      return
    }
  }

  /** 들이받는다: 매도벽에 피해 × siege, 충차가 튕겨 났다 사라지고 돌 조각과 먼지가 쏟아진다. 대지 충차는 둘레에 충격파와 돌기둥. */
  private ramImpact(s: RamShot, st: EarthStats, e: Enemy) {
    const tier = magicTier(s.level)
    const grow = this.grow(s.level)
    s.active = false
    // 부딪힌 자리: 매도벽의 앞(아래) 끝.
    const x = s.x
    const y = e.cell ? e.y + e.displayHeight / 2 : s.y
    const img = s.img
    this.tweens.killTweensOf(img)
    // 쐐기 끝이 벽에 박힌 자리에 두고, 튕겨 물러나며 사라진다.
    img.setPosition(x - s.dx * (s.depth - 6), y - s.dy * (s.depth - 6))
    this.tweens.add({
      targets: img,
      x: x - s.dx * (s.depth + 30),
      y: y - s.dy * (s.depth + 30),
      alpha: 0,
      duration: 260,
      ease: 'Quad.easeOut',
      onComplete: () => img.setVisible(false),
    })
    this.glow(x, y, 0xffd9a0, [70, 90, 120][tier - 1] * grow, 260, 0.95)
    this.ring(x, y, 0xd8a868, [60, 80, 110][tier - 1] * grow, 340)
    this.rockFx.explode(this.fx([10, 16, 24][tier - 1]), x, y)
    this.dustFx.explode(this.fx([8, 12, 18][tier - 1]), x, y)
    this.chips?.explode(this.fx(4 + tier * 3), x, y - 4)
    this.thump(x, y + 34, [48, 58, 70][tier - 1] * grow)
    this.playSound('ram')
    haptic.medium()
    this.damageStats.rams++
    const angle = Math.atan2(s.dy, s.dx)
    const dmg = st.damage * this.attackDamage(s.owner)
    this.hit(e, dmg * st.siege, angle, 'siege', false, s.owner)
    if (st.quake > 0) {
      // 충격파와 돌기둥은 시각 효과만 낸다. 주변 적에게 피해나 밀림을 주지 않는다.
      this.time.delayedCall(70, () => this.ring(x, y, 0xb88a52, st.quake * 1.15, 360))
      for (let i = 0; i < 3; i++) {
        const a = angle + Math.PI + (i - 1) * 0.9
        this.spike(x + Math.cos(a) * st.quake * 0.5, y + 16 + Math.sin(a) * 10, grow)
      }
    }
  }

  /** 들이받은 자리에 큰 "쿵!": 확 커졌다 줄며 잠깐 머문 뒤 떠오르며 사라진다. */
  private thump(x: number, y: number, size: number) {
    let t = this.thumps[this.thumpIndex++ % 4]
    if (!t) {
      t = this.add
        .text(0, 0, '쿵!', {
          fontFamily: '"Jua", "Gowun Dodum", sans-serif',
          fontSize: '52px',
          color: '#ffd27a',
          stroke: '#5a2a00',
          strokeThickness: 8,
          resolution: DPR,
        })
        .setOrigin(0.5)
        .setDepth(9)
      this.thumps.push(t)
    }
    const k = size / 52
    this.tweens.killTweensOf(t)
    t.setPosition(x, y)
      .setAngle(Phaser.Math.Between(-8, 8))
      .setScale(k * 0.3)
      .setAlpha(1)
      .setVisible(true)
    this.tweens.add({
      targets: t,
      scale: k * 1.25,
      duration: 90,
      ease: 'Quad.easeOut',
      onComplete: () =>
        this.tweens.add({
          targets: t,
          scale: k,
          duration: 110,
          ease: 'Back.easeOut',
          onComplete: () =>
            this.tweens.add({
              targets: t,
              y: y - 30,
              alpha: 0,
              delay: 260,
              duration: 300,
              onComplete: () => t.setVisible(false),
            }),
        }),
    })
  }

  /** 땅에서 돌기둥 하나가 솟았다 가라앉는다. */
  private spike(x: number, y: number, k: number) {
    const img = this.spikes[this.spikeIndex++ % this.spikes.length]
    this.tweens.killTweensOf(img)
    img
      .setPosition(x, y)
      .setScale(TEX * k, 0)
      .setAlpha(1)
      .setVisible(true)
    this.tweens.add({
      targets: img,
      scaleY: TEX * k,
      duration: 110,
      ease: 'Back.easeOut',
      onComplete: () =>
        this.tweens.add({
          targets: img,
          scaleY: 0,
          alpha: 0,
          delay: 260,
          duration: 300,
          onComplete: () => img.setVisible(false),
        }),
    })
  }

  // 번개: 몬스터마다 같은 크기로 표시한다. 몬스터가 없으면 매도벽을 노린다.

  private castLightning(from: { x: number; y: number }, level: number, owner?: string): boolean {
    const st = lightningStats(level)
    const plans = lightningPlan(this.magicTargets(), from, st, (e) => Boolean(e.cell))
    if (plans.length === 0) return false
    for (const { target, chain } of plans) this.strike(target, chain, st, from, owner)
    this.playSound('zap')
    return true
  }

  private strike(
    target: Enemy,
    chain: Enemy[],
    st: LightningStats,
    from: { x: number; y: number },
    owner?: string,
  ) {
    let prev = target
    if (!this.isVaultGuardian(target)) {
      const width = 4
      const g = this.bolts[this.boltIndex++ % this.bolts.length]
      this.tweens.killTweensOf(g)
      g.clear().setAlpha(1).setVisible(true)
      // 시전한 고양이에서 첫 대상까지 가는 가는 줄기: 본 낙뢰보다 훨씬 가늘게, 곁가지 없이. 어디서 쏜 번개인지 보이게만 한다.
      this.drawBolt(g, from.x, from.y, target.x, target.y - 28, 2.4, 0)
      this.drawBolt(g, target.x, target.y - 28, target.x, target.y, width, 0)
      for (const o of chain) {
        this.drawBolt(g, prev.x, prev.y, o.x, o.y, width * 0.7, 0)
        this.drawLightningImpact(g, o.x, o.y, 11)
        prev = o
      }
      this.drawLightningImpact(g, target.x, target.y, 19)
      this.glow(target.x, target.y, 0xfff27a, 42, 360)
      this.ring(target.x, target.y, 0xffe94d, 34, 360)
      this.boltFx.explode(this.fx(10), target.x, target.y)
      // 배속이 트윈 시계를 바꾸므로 시전 순간의 배율로 보정한다. 줄기를 0.7초 보여 준 뒤 한 번만 흐려진다.
      this.tweens.add({
        targets: g,
        alpha: 0,
        delay: 700 * this.simSpeed,
        duration: (this.reducedMotion ? 300 : 550) * this.simSpeed,
        ease: 'Quad.easeIn',
        onComplete: () => g.setVisible(false),
      })
    }
    const dmg = st.damage * this.attackDamage(owner)
    this.hit(target, dmg, Math.PI / 2, 'lightning', false, owner)
    prev = target
    for (const o of chain) {
      this.boltFx.explode(this.fx(3), o.x, o.y)
      if (o.active && !o.dying) {
        this.hit(
          o,
          dmg * st.chainDamage,
          Math.atan2(o.y - prev.y, o.x - prev.x),
          'chain',
          false,
          owner,
        )
      }
      prev = o
    }
  }

  /** 밝은 바닥에서도 맞은 자리를 알아볼 수 있는 보라색 테두리와 노란 방전 고리. */
  private drawLightningImpact(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    radius: number,
  ) {
    g.lineStyle(6, 0x493078, 0.85)
    g.strokeCircle(x, y, radius)
    g.lineStyle(3, 0xffed82, 1)
    g.strokeCircle(x, y, radius)
    for (let i = 0; i < 4; i++) {
      const angle = Math.PI / 4 + (i * Math.PI) / 2
      const dx = Math.cos(angle)
      const dy = Math.sin(angle)
      g.lineBetween(
        x + dx * (radius + 4),
        y + dy * (radius + 4),
        x + dx * (radius + 12),
        y + dy * (radius + 12),
      )
    }
  }

  /**
   * 번개 줄기 하나: 두 점 사이를 꺾인 선으로, 보랏빛 번짐(밝은 바닥에서도 보이게) → 노란 줄기 → 흰 심 세 겹. forks만큼 곁가지가 아래로 갈라진다.
   */
  private drawBolt(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width: number,
    forks: number,
  ) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1
    const xs = this.boltXs
    const ys = this.boltYs
    const n = Math.min(xs.length - 1, Math.max(4, Math.round(len / 22)))
    const nx = -(y2 - y1) / len
    const ny = (x2 - x1) / len
    const jag = Math.min(22, len * 0.12)
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const off = i === 0 || i === n ? 0 : (Math.random() * 2 - 1) * jag
      xs[i] = x1 + (x2 - x1) * t + nx * off
      ys[i] = y1 + (y2 - y1) * t + ny * off
    }
    const stroke = (lw: number, color: number, alpha: number) => {
      g.lineStyle(lw, color, alpha)
      g.beginPath()
      g.moveTo(xs[0], ys[0])
      for (let i = 1; i <= n; i++) g.lineTo(xs[i], ys[i])
      g.strokePath()
    }
    stroke(width * 4, 0x7760e0, 0.2)
    stroke(width * 2, 0x493078, 0.85)
    stroke(width * 1.25, 0xffd23f, 1)
    stroke(Math.max(2, width * 0.5), 0xffffff, 1)
    // 짧은 방전 가지: 본줄기보다 가늘게, 흰 심을 가리지 않게 밖으로 뻗는다.
    g.lineStyle(Math.max(0.7, width * 0.2), 0xd9cfff, 0.8)
    for (let i = 2; i < n; i += 3) {
      const side = i % 2 ? 1 : -1
      const reach = Math.min(18, len * 0.1)
      g.beginPath()
      g.moveTo(xs[i], ys[i])
      g.lineTo(xs[i] + nx * reach * side, ys[i] + ny * reach * side)
      g.lineTo(
        xs[i] + nx * reach * side * 1.5 + (x2 - x1) * 0.025,
        ys[i] + ny * reach * side * 1.5 + (y2 - y1) * 0.025,
      )
      g.strokePath()
    }
    // 곁가지는 꺾인 점을 다 쓴 뒤에 그린다(같은 버퍼를 다시 쓰므로 갈라질 자리를 먼저 적어 둔다).
    const main = Math.atan2(y2 - y1, x2 - x1)
    const starts: [number, number, number][] = []
    for (let f = 0; f < forks; f++) {
      const i = 1 + Math.floor(Math.random() * Math.max(1, n * 0.7))
      const a = main + (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.45)
      starts.push([xs[i], ys[i], a])
    }
    for (const [fx, fy, a] of starts) {
      const l = 40 + Math.random() * 50
      this.drawBolt(g, fx, fy, fx + Math.cos(a) * l, fy + Math.sin(a) * l, width * 0.5, 0)
    }
  }

  /** 범위 피해 (decisions.md 362번): 맞은 적을 뺀, 터진 자리 반지름 안의 적이 함께 맞는다. 바깥으로 밀어내는 각도로 맞는다. */
  private reportIdleHit(wall: number, kind: DamageKind, damage: number, depth: number) {
    if (!Number.isFinite(damage) || damage <= 0) return
    const code = this.idleCode(kind)
    // 전투 통계 (645번): 총알만 쏜 고양이가 있다. 스킬과 매수 주문은 종류(code)로 가린다.
    this.opts.onIdleHit?.(wall, code, damage, depth, this.hitSource(code))
  }

  /** 전투 통계 (647번): 매도벽이 아닌 것을 맞힌 피해. 서버에는 가지 않는다. */
  private reportStatsHit(kind: DamageKind, damage: number) {
    if (!Number.isFinite(damage) || damage <= 0) return
    const code = this.idleCode(kind)
    this.opts.onIdleStatsHit?.(code, damage, this.hitSource(code))
  }

  /** 총알이면 쏜 고양이와 치명타, 아니면 없다 (645번). */
  private hitSource(code: IdleAttackKind) {
    const bullet = code === 'bullet'
    return { owner: bullet ? this.hitOwner : null, crit: bullet && this.hitCrit }
  }

  /** 피해의 종류를 서버가 아는 공격 종류로 바꾼다. */
  private idleCode(kind: DamageKind): IdleAttackKind {
    return (
      this.reportAs ??
      (kind === 'water' ||
      kind === 'meteor' ||
      kind === 'ice' ||
      kind === 'wind' ||
      isExtraSpell(kind)
        ? kind
        : kind === 'lightning' || kind === 'chain'
          ? 'bolt'
          : kind === 'earth' || kind === 'siege'
            ? 'ram'
            : 'bullet')
    )
  }

  /**
   * 총알 관통 (decisions.md 520번): 맨 앞 매도벽을 맞힌 총알이 뒤의 두 벽까지 뚫고 가며 절반씩 줄어든 피해를 준다. 뒤 벽은 물리 대상이 아니라
   * 여기서 판정한다: 맞은 벽 번호와 줄어든 피해를 서버에 알리고, 총알이 이어 날아가는 모습과 줄어든 피해 숫자를 띄운다. 무기 폭발과 고양이 스킬은
   * 뒤 벽에 닿지 않는다(극광의 밤만 닿는다, 673·675번 auroraLayers).
   */
  private pierceIdleWalls(
    bullet: Bullet,
    x: number,
    y: number,
    vx: number,
    vy: number,
    damage: number,
    crit: boolean,
  ) {
    if (!this.opts.idle || !this.idleQueue || this.idleTransition || this.circuit) return
    // 벽은 위로 쌓여 있다: 위로 날던 총알만 뚫고 간다.
    if (vy >= 0) return
    const slope = vx / -vy
    // 대량 매도벽은 뚫리지 않는다: 맨 앞이 대량 매도벽이면 총알이 거기서 멈추고, 뒤의 대량 매도벽 앞에서도 멈춘다.
    const reach = idlePierceReach(this.idleWall)
    const layers = this.idleQueue
      .behind(x, slope, y)
      .filter((layer) => layer.wall - this.idleWall <= reach)
    const hits = idlePierceHits(this.idleWall, damage, layers)
    if (!layers.length) return
    for (const hit of hits) this.reportIdleHit(hit.wall, 'bullet', hit.damage, hit.behind)
    // 총알이 마지막 벽까지 이어 날아간다. 벽을 지날 때마다 불꽃과 줄어든 피해 숫자.
    const last = layers[layers.length - 1]
    const shot = this.pierceShots[this.pierceIndex++ % this.pierceShots.length]
    const ms = Math.min(140, (Math.hypot(last.x - x, last.y - y) / Math.hypot(vx, vy)) * 1000)
    this.tweens.killTweensOf(shot)
    shot
      .setTexture(bullet.texture.key)
      .setPosition(x, y)
      .setRotation(bullet.rotation)
      .setDisplaySize(bullet.displayWidth, bullet.displayHeight)
      .setAlpha(0.85)
      .setVisible(true)
    this.tweens.add({
      targets: shot,
      x: last.x,
      y: last.y,
      alpha: 0.35,
      duration: Math.max(40, ms),
      onComplete: () => shot.setVisible(false),
    })
    for (const hit of hits) {
      const layer = layers.find((entry) => entry.wall === hit.wall)
      if (!layer) continue
      this.time.delayedCall((Math.max(40, ms) * hit.behind) / layers.length, () => {
        if (this.over || this.stopped) return
        this.hitSpark.explode(2, layer.x, layer.y)
        this.damageNumberAt(
          this.pierceOwners[hit.behind - 1],
          layer.x,
          layer.y,
          hit.damage,
          crit ? 'crit' : 'bullet',
          false,
          hit.behind,
        )
      })
    }
  }

  private areaDistance(e: Enemy, x: number, y: number) {
    if (e.cell) {
      return Math.hypot(
        Math.max(0, Math.abs(e.x - x) - e.displayWidth / 2),
        Math.max(0, Math.abs(e.y - y) - e.displayHeight / 2),
      )
    }
    return Math.max(0, Math.hypot(e.x - x, e.y - y) - UNITS[e.kind].r)
  }

  private splash(x: number, y: number, radius: number, dmg: number, except: Enemy) {
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy
      if (e === except || !e.active || e.dying) {
        continue
      }
      if (this.areaDistance(e, x, y) <= radius) {
        this.hit(e, dmg, Math.atan2(e.y - y, e.x - x), 'bullet', true)
      }
    }
  }

  /** 명중 폭발: 재사용 풀로 섬광과 충격파를 함께 펼친다. */
  private impact(x: number, y: number, power: number, grade: Weapon['grade'], angle: number) {
    const effect = this.impacts[this.impactIndex++ % this.impacts.length]
    this.tweens.killTweensOf(effect)
    // 명중 모양도 그 탄의 등급 것이다 (512번).
    effect.setTexture(`impact-${grade}`)
    const size = TEX * (0.45 + Math.min(power, 5) * 0.1)
    effect
      .setPosition(x, y)
      .setScale(size * 0.8)
      .setAlpha(1)
      .setRotation(angle)
      .setVisible(true)
    this.tweens.add({
      targets: effect,
      scale: size * 1.35,
      alpha: 0,
      duration: 160,
      ease: 'Cubic.easeOut',
      onComplete: () => effect.setVisible(false),
    })
  }

  private finish(win: boolean, reason: Outcome['reason'], delayMs?: number) {
    if (this.opts.idle) return
    if (this.over) {
      return
    }
    this.over = true
    this.physics.pause()
    if (!win) {
    }
    this.pushHud(true)
    const wallsTotal = this.assault?.walls.length ?? 0
    this.time.delayedCall(delayMs ?? (win ? 300 : 700), () =>
      this.opts.onDone({
        kills: this.kills,
        mentalLeft: Math.ceil(this.mental),
        maxMental: this.loadout.maxMental,
        win,
        reason,
        segments: this.mode === 'advance' ? this.segment : this.assault ? this.wallsBroken : 0,
        seconds: Math.round(Math.min(this.limitSeconds(), this.elapsed) * 10) / 10,
        wave: this.waveTotal
          ? { at: Math.min(this.waveTotal, Math.max(1, this.waveAt)), total: this.waveTotal }
          : null,
        wallsBroken: this.assault ? this.wallsBroken : 0,
        wallsTotal,
        priceStart: this.assault?.startPrice ?? 0,
        priceEnd: this.assault ? (win ? this.assaultNow() : this.assault.startPrice) : 0,
        damage: this.vaultDamage,
        damageRows: this.opts.vault?.score ? this.guardianDamageRows() : undefined,
        stars:
          this.mode === 'assault'
            ? assaultStars(win, this.wallsBroken)
            : this.mode === 'advance'
              ? stars(
                  {
                    win,
                    seconds: this.elapsed,
                    mentalLeft: this.mental,
                    maxMental: this.loadout.maxMental,
                  },
                  this.limitSeconds(),
                )
              : this.opts.stage
                ? defenseStars(win, this.mental, this.loadout.maxMental)
                : 0,
      }),
    )
  }

  /** 이 판의 제한 시간(초): 공격 판은 3분(#593), 나머지는 BATTLE_SECONDS. 웨이브 판 (690번)은 제한 시간이 없다. */
  private limitSeconds() {
    return (
      this.opts.vault?.score?.seconds ??
      (this.assault ? ASSAULT_SECONDS : this.waveTotal ? Number.POSITIVE_INFINITY : BATTLE_SECONDS)
    )
  }

  /** 전투 추가 수익 눈금은 부순 매도벽에만 비례한다. */
  private assaultNow() {
    return this.assault ? assaultPrice(this.assault, this.wallsBroken) : 0
  }

  private pushHud(force = false) {
    const now = performance.now()
    if (!force && now - this.lastHud < 100) {
      return
    }
    this.lastHud = now
    this.opts.onHud({
      buyWall:
        this.opts.vault?.score && this.buyWall
          ? { hp: this.buyWall.hp, maxHp: this.buyWall.maxHp }
          : undefined,
      wallTop: this.wall ? this.wallY() - WALL_H : undefined,
      mental: Math.ceil(this.mental),
      maxMental: this.loadout.maxMental,
      secondsLeft: this.waveTotal ? 0 : Math.max(0, Math.ceil(this.limitSeconds() - this.elapsed)),
      wave: this.waveTotal
        ? { at: Math.min(this.waveTotal, Math.max(1, this.waveAt)), total: this.waveTotal }
        : null,
      kills: this.kills,
      score: this.score,
      level: this.level,
      xp: Math.min(1, this.xp / xpToNext(this.level)),
      segment:
        this.mode === 'advance'
          ? { at: Math.min(this.spec.segments, this.segment + 1), total: this.spec.segments }
          : this.assault
            ? {
                at: Math.min(this.assault.walls.length, this.wallsBroken + 1),
                total: this.assault.walls.length,
              }
            : null,
      boss:
        this.bossEnemy && !this.opts.vault?.score
          ? {
              name:
                this.bossEnemy.wallBoss?.name ??
                (this.assault ? (this.bossMid ? MID_BOSS_NAME : ASSAULT_BOSS.name) : BOSS.name),
              hp: Math.max(0, this.bossEnemy.hp) / this.bossMax,
            }
          : null,
      assault: this.assault
        ? {
            name: this.assault.name,
            price: this.assaultNow(),
            start: this.assault.startPrice,
            target: assaultTarget(this.assault),
            wallsBroken: this.wallsBroken,
            wallsTotal: this.assault.walls.length,
            stuck: Boolean(this.walls.find((wl) => !wl.broken)?.arrived),
          }
        : null,
      damage: this.vaultDamage,
      skills: this.runningSkills(),
    })
  }

  /** 지금 도는 사장냥 스킬 (683번). 한 방에 끝나는 손절은 돌지 않는다. */
  private runningSkills(): SkillCode[] {
    const running: SkillCode[] = []
    if (this.barrageLeft > 0) running.push('barrage')
    if (this.elapsed < this.rallyUntil) running.push('rally')
    if (this.elapsed < this.fortifyUntil) running.push('fortify')
    if (this.elapsed < this.limitUpUntil) running.push('limitUp')
    if (this.elapsed < this.averagingUntil) running.push('averaging')
    return running
  }

  /** 큰손 체력 막대를 보스 발밑에 그린다 (457번). 보스가 없거나 공격 판이 아니면 지운다. */
  private drawBossBar() {
    const g = this.bossBar
    if (!g) return
    g.clear()
    const boss = this.bossEnemy
    this.wallBossLabel?.setVisible(Boolean(boss?.active && !boss.dying && boss.wallBoss))
    if (!this.assault || !boss?.active || boss.dying) return
    const w = Phaser.Math.Clamp(boss.displayWidth * 0.9, 70, 150)
    const h = 8
    const x = boss.x - w / 2
    const foot = boss.y + boss.displayHeight / 2
    const y =
      (this.guardianJaw?.visible
        ? Math.max(foot, this.guardianJaw.y + this.guardianJaw.displayHeight)
        : foot) + 4
    if (boss.wallBoss)
      this.wallBossLabel?.setText(boss.wallBoss.name).setPosition(boss.x, y + h + 2)
    // 피해량을 겨루는 보스전 (692번): 수호룡 발밑에는 등급 상승만 알린다.
    const score = this.opts.vault?.score
    if (score) {
      const at = score.tier?.(this.vaultDamage)
      if (!at) return
      if (at.tier > this.vaultTier) {
        if (this.vaultTier >= 0)
          this.pop(boss.x, boss.y + boss.displayHeight * 0.3, `${at.name}!`, '#ffd866', 20)
        this.vaultTier = at.tier
      }
      return
    }
    const ratio = Phaser.Math.Clamp(boss.hp / this.bossMax, 0, 1)
    g.fillStyle(0x2b2340, 0.85).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, 5)
    g.fillStyle(0xffffff, 0.25).fillRoundedRect(x, y, w, h, 4)
    if (ratio > 0) g.fillStyle(0xff4f6d, 1).fillRoundedRect(x, y, Math.max(h, w * ratio), h, 4)
  }

  /** 사장냥의 이름표 (605번). 자동 전투에서만 선다. */
  private static readonly TAG_NAME = '사장냥'

  private heroTag: CatNameplate | null = null
  private tagsDressed = ''

  /** 이름표에 등급과 이름을 입힌다 (605번): 자동 전투에서 고양이마다 밑에 적는다. */
  private dressTags() {
    if (!this.opts.idle || !this.player) return
    this.heroTag ??= makeTag(this)
    const tags: (CatTag | undefined)[] = [
      this.benched() ? undefined : { code: 'boss', name: BattleScene.TAG_NAME },
      ...this.mates.map((_, i) => this.mateGun(i)?.tag),
    ]
    const key = tags.map((tag) => (tag ? tagText(tag) : '')).join('|')
    if (key === this.tagsDressed) return
    this.tagsDressed = key
    for (const [i, text] of [this.heroTag, ...this.mates.map((m) => m.tag)].entries()) {
      const tag = tags[i]
      const first = this.benched() ? 1 : 0
      const room =
        this.mates.length > first ? Math.abs(this.standX(first + 1) - this.standX(first)) - 4 : 999
      dressTag(text, tag, room)
    }
  }

  /** 탭과 꾹 누르기를 지원하되, 끌거나 밖에서 놓으면 정보창을 열지 않는다. */
  private watchCatInfo() {
    if (!this.opts.idle || !this.opts.onCatSelect) return
    let timer: Phaser.Time.TimerEvent | null = null
    let from = { x: 0, y: 0 }
    let selected: { code: string; pointerId: number } | null = null
    const cancel = () => {
      timer?.remove()
      timer = null
      selected = null
    }
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      cancel()
      const spots = [this.player, ...this.mates.map((m) => m.body)]
      const benched = this.benched()
      // 몸통의 가운데는 발보다 위다. 쉬는 사장냥은 눌리지 않는다 (672번).
      const at = catAt(
        spots.map((s, i) => ({ x: i === 0 && benched ? -9999 : s.x, y: s.y - 10 })),
        pointer.x,
        pointer.y,
      )
      if (at < 0) return
      from = { x: pointer.x, y: pointer.y }
      const code = at === 0 ? 'boss' : this.mateGun(at - 1)?.tag?.code
      if (!code) return
      selected = { code, pointerId: pointer.id }
      // 화면의 실제 시간으로 잰다: 배속과 상관없다.
      timer = this.time.addEvent({
        delay: HOLD_MS * this.time.timeScale,
        callback: () => {
          timer = null
          selected = null
          haptic.light()
          this.opts.onCatSelect?.(code)
        },
      })
    })
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (
        selected?.pointerId === pointer.id &&
        Math.hypot(pointer.x - from.x, pointer.y - from.y) > HOLD_SLOP
      )
        cancel()
    })
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (selected?.pointerId !== pointer.id) return
      const code = selected.code
      const moved = Math.hypot(pointer.x - from.x, pointer.y - from.y) > HOLD_SLOP
      cancel()
      if (!moved) {
        haptic.light()
        this.opts.onCatSelect?.(code)
      }
    })
    this.input.on('pointerupoutside', cancel)
  }

  /** 함께 싸우는 고양이: 제자리로 미끄러지고, 숨 쉬고, 맡은 적을 겨눠 연사 간격마다 쏜다 (393·409번). */
  private updateMates(time: number, dt: number, targets: ({ x: number; y: number } | null)[]) {
    this.heroTag?.setPosition(this.player.x, this.player.y + TAG_DROP)
    const y = this.mode === 'defense' ? this.playerY() : this.player.y
    const k = Math.min(1, dt * 8)
    const turn = Math.min(1, dt * 10)
    for (const [i, m] of this.mates.entries()) {
      const b = m.body
      const target = targets[i + 1] ?? null
      m.kick = recoilDecay(m.kick, dt)
      b.setPosition(b.x + (this.standX(i + 1) - b.x) * k, y + m.drop)
      m.magicMark.setPosition(b.x, b.y - 58)
      m.tag.setPosition(b.x, b.y + TAG_DROP)
      // 스킬이 둘이면 머리 위에 나란히 선다.
      m.skillMarks.forEach((mark, k) => {
        mark.setPosition(
          b.x + (k - (m.skillCount - 1) / 2) * (SKILL_MARK - 4),
          b.y - SKILL_MARK_RISE,
        )
      })
      if (!this.tweens.isTweening(b)) {
        b.setDisplaySize(HERO_SIZE.w, HERO_SIZE.h)
      }
      if (target) {
        // 공격 판도 맡은 과녁을 겨눈다 (#593). 과녁이 없으면 제 머리 위(벽).
        const want = catGunAim(mateModel(this.mateLook(i)), b.x, b.y, target)
        m.aim += Phaser.Math.Angle.Wrap(want - m.aim) * turn
        if (m.drop === 0 && !this.disarmed && time - m.lastFire > this.mateInterval(i)) {
          const ms = this.mateInterval(i)
          for (let n = 0; time - m.lastFire > ms && n < 3; n++) {
            this.fire(Math.max(m.lastFire + ms, time - ms), target, m)
          }
        }
      }
      this.poseGun(b, m.aim, m.kick, m)
    }
  }

  /**
   * 확인 스크립트용 빠르기(개발 서버에서만, 413번 공격 판 강화 단계별 시간 재기): k배로 돌린다. 물리는 같은 고정 걸음을 k번 더 밟고(탄이 칸을 뚫고
   * 지나가지 않게), 트윈·지연 호출·전투 시계도 k배다. 1이면 아무것도 바꾸지 않는다.
   */
  setSimSpeed(k: number) {
    this.devSpeed = Math.max(1, k)
    this.applySpeed()
  }

  /** 플레이어 배속(gameSpeed.ts). 확인 스크립트가 빠르기를 덮어쓴 동안에는 그쪽을 따른다. */
  setGameSpeed(speed: GameSpeed) {
    this.playerScale = simScale(speed) * (this.opts.speedBase ?? 1)
    this.applySpeed()
  }

  /**
   * 빠르기 k를 전투 시계·트윈·지연 호출·물리에 넣는다. 1보다 빠르면 물리 고정 걸음을 더 자주 밟고(탄이 칸을 뚫지 않게), 느리면 걸음 수는 그대로 두고
   * 한 걸음의 길이를 줄여 30Hz처럼 끊기지 않게 움직인다.
   */
  private applySpeed() {
    const k = this.devSpeed ?? this.playerScale
    this.simSpeed = k
    if (!this.physics?.world) return
    const world = this.physics.world as Phaser.Physics.Arcade.World & { _frameTime: number }
    world.timeScale = 1 / Math.max(k, 1)
    world._frameTime = Math.min(k, 1) / world.fps
    this.tweens.timeScale = k
    this.time.timeScale = k
  }

  /** 지난 update의 화면 시각(ms): 배속·평활화와 상관없는 실제 간격을 잰다. */
  private frameAt = 0

  update(_realTime: number, realDtMs: number) {
    // 프레임 상한(760번)이 걸리면 loop.rawDelta는 화면 한 프레임의 간격이지 update 사이의 간격이 아니다. 직접 잰다.
    // 화면이 가려졌다 돌아온 긴 틈은 한 프레임으로 치지 않는다.
    const now = this.game.loop.now
    const rawDt = Math.min(Math.max(0, now - this.frameAt), 250) / 1000
    this.frameAt = now
    if (this.over && this.opts.vault?.score && this.buyWall?.hp === 0) {
      this.buyWallFx?.stepImpact(realDtMs / 1000)
      this.drawBuyWall()
      return
    }
    if (this.over && !this.player) return
    const dtMs = realDtMs * this.simSpeed
    this.pushHud()
    this.updateParryLine()
    if (this.over || this.stopped || this.choosing || this.paused) {
      return
    }
    this.buyWallFx?.stepFortify(rawDt)
    this.syncIdleWall()
    const dt = dtMs / 1000
    this.runRush = Math.max(0, this.runRush - dt)
    const circuitDue = this.opts.idle
      ? (this.opts.idle().circuitSeconds ?? 0) > 0 &&
        !this.idleTransition &&
        this.circuitShownAt !== `${this.idleWall}:${this.idleSerial}`
      : CIRCUIT_BREAKER.enabled &&
        !this.bossEnemy &&
        this.wallsBroken >= (CIRCUIT_BREAKER.afterWalls[this.circuitIndex] ?? Infinity)
    if (
      this.assault &&
      circuitDue &&
      !this.circuit &&
      this.walls.some((wall) => !wall.broken && (this.opts.idle || wall.arrived))
    ) {
      this.circuitIndex++
      // 무너져 재건을 기다리는 매수벽은 되채울 것이 없다.
      const held = this.opts.idle && this.buyWall?.active ? this.buyWall : null
      this.circuit = held
        ? new CircuitBreaker(held.hp, held.maxHp)
        : new CircuitBreaker(this.mental, this.loadout.maxMental)
      this.circuitWall = this.walls.find((wall) => !wall.broken) ?? null
      if (this.circuitWall) {
        // 다음 벽의 기존 체력은 유지하고, 쌓이는 조각이 보이도록 세 층으로 다시 쌓는다.
        const wall = this.circuitWall
        if (!this.opts.idle) this.restackWall(wall, Math.max(3, wall.spec.rows))
        wall.y = this.stopY()
        this.layoutWall(wall)
        this.placeWall(wall)
        this.marketStats.wallHpBefore = wall.cells.reduce((sum, e) => sum + e.hp, 0)
        wall.band.setAlpha(1)
        for (const e of wall.cells) {
          e.setAlpha(1)
          e.cell?.label.setAlpha(1)
        }
      }
      // 보스 도전의 서킷브레이커 (549번): 이미 날아가던 매도 물량·몬스터, 매수 주문, 총알을 모두 없애고 빈 판에서 시작한다.
      if (this.opts.idle) {
        this.clearIdleEnemies()
        this.buyWallFx?.clearOrders()
        this.aimQueue = 0
        for (const child of this.bullets.getChildren()) {
          const bullet = child as Bullet
          if (bullet.active) bullet.disableBody(true, true)
        }
        for (const shot of this.pierceShots) {
          this.tweens.killTweensOf(shot)
          shot.setVisible(false)
        }
      }
      this.circuitSellQueue.clear()
      this.circuitSellClock = 0
      this.circuitBuyClock = 0
      this.buyWallFx?.beginCircuit()
      this.circuitFx = new CircuitBreakerFx(this)
      if (!this.reducedMotion) this.cameras.main.shake(180, 0.003)
      this.marketStats.circuits++
      this.runRush = 0
      this.physics.pause()
      this.opts.onBanner('서킷브레이커! 거래 정지 · 멘탈 회복', '#8ef3c6')
      sfx.levelUp()
    }
    if (this.circuit) {
      this.circuitStep(this.opts.idle ? (realDtMs / 1000) * 2 : dt)
      return
    }
    this.arrowElapsed += realDtMs / 1000
    this.elapsed += dt
    // 물리가 멈추는 카드 선택·일시정지·서킷브레이커는 탄 수명/연사/재장전에도 포함하지 않는다.
    const time = this.elapsed * 1000
    if (!this.opts.idle && this.elapsed >= this.limitSeconds()) {
      // 디펜스는 버티면 이기고, 전진 모드와 디펜스 보스 스테이지는 시간 안에 못 넘으면(보스를 못 잡으면) 진다 (364·509번).
      if (this.opts.vault?.score) {
        // 금고 보스전 (641번): 시간이 다 되면 넣은 피해량으로 끝난다.
        this.finish(true, 'time')
      } else if (this.mode === 'advance' || this.mode === 'assault' || this.defenseBoss) {
        if (this.assault)
          this.opts.onBanner(
            `시간 초과 · ${assaultTimeoutText(this.wallsBroken, this.assault.walls.length)}`,
            '#6b7a99',
          )
        this.finish(false, 'time')
      } else {
        this.finish(true, 'clear')
      }
      return
    }

    // 붙박이 (332번): 자리는 고정하고, 누른 곳 또는 배정한 표적을 쏜다.
    // 팔·손·꼬리가 포함된 방향별 그림으로 조준하고 몸 전체는 회전하지 않는다.
    const p = this.player
    const { w, h } = this.view()
    p.setVelocity(0, 0)
    this.heroKick = recoilDecay(this.heroKick, dt)
    p.setPosition(this.standX(0), this.playerY())
    p.setDisplaySize(HERO_SIZE.w, HERO_SIZE.h)
    if (this.wall && this.wallZone) {
      this.wall.setPosition(0, this.wallY() - WALL_H).setDisplaySize(w, WALL_H * 3)
      this.wall.setTexture(this.mental <= this.loadout.maxMental / 2 ? 'wall-cracked' : 'wall')
      this.wall.setAlpha(0.55 + (0.45 * this.mental) / this.loadout.maxMental)
      this.wallZone.setPosition(w / 2, this.wallY()).setSize(w, WALL_H * 2)
      ;(this.wallZone.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject()
    }

    // 사장냥과 함께 싸우는 고양이가 저마다 맡은 적을 제 총으로 쏜다 (393·409번). 과녁 찾기는 적 풀 전체를 도니 누가 쏠 때거나 80ms마다만 새로 찾는다.
    const fireMs = this.attackInterval
    const due =
      time - this.lastFire > fireMs ||
      this.mates.some((m, i) => time - m.lastFire > this.mateInterval(i))
    if (due || time - this.targetAt > 80) {
      this.targets = this.shotTargets()
      this.targetAt = time
    }
    const target = this.targets[0] ?? null
    if (target) {
      const want = catGunAim('hero', p.x, p.y, target)
      this.aim += Phaser.Math.Angle.Wrap(want - this.aim) * Math.min(1, dt * 14)
    }
    // 프레임이 연사 간격보다 길면(느린 휴대폰) 밀린 만큼 한 프레임에 몇 발 더 쏜다(최대 3, #587): 아니면 연사가 빠른 무기(기관단총)일수록
    // 프레임 수에 묶여 제 연사를 못 냈다.
    // 쉬는 사장냥은 쏘지 않는다 (672번).
    const benched = this.benched()
    for (
      let n = 0;
      target && !benched && !this.disarmed && time - this.lastFire > fireMs && n < 3;
      n++
    ) {
      this.fire(Math.max(this.lastFire + fireMs, time - fireMs), target)
    }
    this.poseGun(p, this.aim, this.heroKick)
    this.updateMates(time, dt, this.targets)
    this.drawBossBar()
    // 마법은 총알과 따로 제 주기에 스스로 나간다 (392번).
    this.castMagic()
    this.updateMagic(dt)

    if (this.assault) {
      this.assaultStep(dt)
    } else if (this.mode === 'advance') {
      this.advanceStep(dt, h)
    } else if (this.defenseBoss) {
      this.defenseBossStep()
    }

    // 생성: 한 판(2분)에 걸쳐 갈수록 빨라진다. 파도는 15초마다 패닉셀 → 투매 → 공매도 순으로 돌고 뒤로 갈수록 커진다 (340·363번).
    // 웨이브 판 (690번)은 시간이 아니라 웨이브로 나온다: 다 물리쳐야 다음 웨이브가 온다.
    const every = Math.max(200, 700 - this.curve() * 2.6) / this.crowd()
    if (this.waveTotal) {
      this.waveStep(dt)
      if (this.over) return
    } else if (this.mode === 'defense' && time - this.lastSpawn > every) {
      this.lastSpawn = time
      const r = Math.random()
      this.spawn(r < 0.6 ? 'panic' : r < 0.82 ? 'dump' : r < 0.95 ? 'stop' : 'spec')
    }
    if (this.opts.idle) this.idleRaidStep(dt)
    else if (
      !this.waveTotal &&
      !this.opts.vault?.score &&
      (this.mode === 'defense' || this.assault)
    ) {
      if (this.elapsed >= this.nextWave) {
        const kind = waveKind(Math.round(this.nextWave / WAVE_SECONDS) - 1)
        if (kind === 'panic') {
          this.wavePanic()
          this.opts.onBanner('패닉셀 웨이브! 떼가 몰려온다!', '#82bbff')
        } else if (kind === 'dump') {
          this.waveDump()
          this.opts.onBanner('투매 웨이브! 물량이 쏟아진다!', '#c5a1ff')
        } else this.waveShort()
        this.nextWave += WAVE_SECONDS
      }
      this.panicRushStep(dt)
    }

    // 적 움직임: 매 프레임 새 객체를 만들지 않는다.
    const list = this.enemies.getChildren()
    for (let i = 0; i < list.length; i++) {
      const e = list[i] as Enemy
      if (!e.active || e.dying) {
        continue
      }
      const v = UNITS[e.kind]
      // 목표는 멘탈벽 또는 플레이어의 높이.
      const targetY = this.wallZone ? this.wallY() : p.y
      const d = Math.abs(targetY - e.y) || 1
      // 원거리 공격은 없다 (340번): 손절매도 다른 적처럼 곧장 내려와 부딪힌다.
      // 기관단총·물 마법에 맞으면 잠깐 느리고 파르스름하다 (376·392번). 메테오에 맞으면 잠깐 기절한다.
      const slowed = e.slowUntil > this.elapsed
      const stunned = e.stunUntil > this.elapsed
      e.chilled = slowed
      const tintKind = stunned ? 2 : slowed ? 1 : 0
      if (tintKind !== e.tintKind) {
        e.tintKind = tintKind
        if (!this.isVaultGuardian(e)) this.paint(e)
      }
      // 매도벽 칸은 움직이지 않는다: 벽과 함께 assaultStep이 옮긴다.
      if (e.cell || (e.boss && this.opts.vault?.score)) continue
      const speed = v.speed * this.staged(this.speedScale)
      const sy = stunned ? 0 : slowed ? speed * e.slowFactor : speed
      if (e.wallPushUntil > this.elapsed) {
        e.setVelocity(0, -600)
        continue
      }
      if (e.kind === 'spec') {
        // 투기: 부풀다가 터진다.
        const s = 1 + Math.min(1, (this.elapsed - e.born) / 9) * 0.9
        e.setScale(e.baseK * (s + Math.sin(time / 90) * 0.04))
        if (s >= 1.9) {
          const pd = Math.hypot(p.x - e.x, p.y - e.y)
          if (pd < 150 || (this.wallZone && d < 150)) {
            this.hurt(20)
          }
          this.pop(e.x, e.y - 50, '펑!!', '#ff4f6d', 34)
          this.kill(e, false)
          continue
        }
      }
      // Steer toward an arc around the entry point. Stuns and slows also affect lateral travel.
      let sideways = 0
      if (!e.boss && !e.bossShot && !isOrder(e.kind) && sy > 0) {
        const age = this.elapsed - e.born
        const frequency = e.kind === 'coinCrab' ? 2.5 : 0.85 + Math.abs(e.drift)
        const margin = (this.assault ? LANE_LEFT : 0) + 24
        const tx = Phaser.Math.Clamp(
          e.approachX + Math.sin(age * frequency) * e.drift * 46,
          margin,
          w - margin,
        )
        sideways = Phaser.Math.Clamp((tx - e.x) * 2, -sy * 0.7, sy * 0.7)
      }
      if (e.boss && this.assault) {
        // 큰손 (413번): 대량 매도벽 바로 앞에서 좌우로 천천히 오간다. 벽을 가리고 서서, 비키는 틈에 벽을 쏜다.
        const wall = this.walls.find((wl) => (this.bossMid ? wl.spec.mid : wl.spec.boss))
        const lane = this.lane()
        const tx = lane.left + lane.width / 2 + Math.sin(this.elapsed * 0.55) * lane.width * 0.36
        const ty = (wall?.y ?? this.stopY()) + 58
        e.kbx = 0
        e.kby = 0
        e.setVelocity((tx - e.x) * 2, (ty - e.y) * 3)
      } else if (e.boss) {
        // 보스: 화면 위쪽(높이의 18%)까지 내려와 좌우로 오간다. 밀리지 않고 벽까지 내려오지 않는다.
        const tx = w / 2 + Math.sin(this.elapsed * 0.8) * w * 0.28
        e.kbx = 0
        e.kby = 0
        e.setVelocity((tx - e.x) * 2, (h * 0.18 - e.y) * 2)
      } else if (this.assault) {
        if (this.buyWall?.active && e.y >= this.buyWallY() - 15) {
          this.hitBuyWall(this.sellAttack(e), e.x)
          if (e.wallPushUntil <= this.elapsed) this.kill(e, false)
          continue
        }
        // 벽을 지나간 적은 풀에 돌려준다.
        if (e.y > h + 40) {
          e.disableBody(true, true)
          continue
        }
        const shot = e.bossShot
        if (shot) {
          const lane = this.lane()
          const motion = bossShotMotion(
            shot.boss,
            shot.spread,
            (e.y - shot.originY) / shot.distance,
          )
          const tx = Phaser.Math.Clamp(
            shot.originX + motion.offset * lane.width * 0.45,
            lane.left + 12,
            lane.right - 12,
          )
          e.setAngle(this.reducedMotion ? 0 : motion.angle)
          e.setVelocity(
            stunned ? 0 : (tx - e.x) * 8 + e.kbx,
            sy * motion.speed + e.kby + (this.opts.idle ? Math.min(0, this.climbV) : this.climbV),
          )
        } else {
          // 자동 전투의 몬스터와 매도 물량은 다음 매도벽이 내려올 때 함께 끌려오지 않는다 (731·754번): 벽이 부서지자마자 화면의 것들이
          // 매수벽 쪽으로 확 당겨져 왔다. 날아가던 매도 물량은 부서진 벽에서 나온 것이고, 내려오는 것은 새 벽이다.
          // 매수벽이 무너져 물러날 때(음수)는 함께 밀린다.
          const pulled = this.opts.idle ? Math.min(0, this.climbV) : this.climbV
          e.setVelocity(e.kbx + sideways, sy + e.kby + pulled)
        }
      } else if (this.mode === 'advance') {
        // 길막 적은 천천히 사장냥 쪽으로 다가오고, 아래로 지나가면 다시 위에서 내려온다. 달려드는 패닉은 지나가면 사라진다.
        if (e.y > h + 50) {
          if (e.blocker) {
            e.setPosition(Phaser.Math.Between(Math.round(w * 0.16), Math.round(w * 0.84)), -40)
          } else {
            e.disableBody(true, true)
            continue
          }
        }
        const drift = Phaser.Math.Clamp(p.x - e.x, -1, 1) * 25
        e.setVelocity(
          e.kbx + (e.blocker ? drift : sideways),
          (e.blocker ? sy * 0.55 : sy * 1.4) + e.kby,
        )
      } else {
        e.setVelocity(e.kbx + sideways, sy + e.kby)
      }
      e.kbx *= 0.86
      e.kby *= 0.86
      // 전투 시간 기준이라 일시정지·카드 선택 뒤에도 같은 발걸음에서 이어진다.
      // 매도 물량은 걷지 않고 종이가 들썩인다(art.ts bakeOrders): 고르게 돈다.
      const frame = isOrder(e.kind)
        ? this.reducedMotion
          ? 0
          : Math.floor((this.elapsed - e.born) * 9 + e.walkOffset) % WALK_FRAMES
        : walkFrame(e.kind, this.elapsed - e.born, e.walkOffset, this.reducedMotion)
      if (!e.bossShot && frame !== e.look) {
        e.look = frame
        const tile = e.wallBoss?.tile
        e.setTexture(
          tile != null ? wallBossKey(tile, frame) : enemyKey(e.kind, frame, e.stageVariant),
        )
      }
    }
    this.shotLines.clear()
    for (const child of this.bullets.getChildren()) {
      const b = child as Bullet
      if (!b.active) {
        continue
      }
      // 사거리 (#587): 기관단총·산탄총은 정해진 거리만큼 날아가면 사라진다.
      if (time > b.life || (b.x - b.fromX) ** 2 + (b.y - b.fromY) ** 2 > b.range * b.range) {
        b.disableBody(true, true)
        continue
      }
      if (b.kind === 'lens') {
        this.shotLines.lineStyle(2, 0xfff2c6, 0.82).lineBetween(b.fromX, b.fromY, b.x, b.y)
      }
      const look = (Math.floor(time / 70) % 2) as 0 | 1
      if (look !== b.look) {
        b.look = look
        b.setTexture(`bullet-${b.grade}-${look}`)
      }
      if (b.grade !== 'F' && !this.reducedMotion && time - (b.trailAt ?? 0) >= b.trailMs) {
        b.trailAt = time
        // 꼬리는 그 탄의 등급 빛깔이다 (512번): 고양이마다 든 무기가 달라 사장냥 빛깔 하나로 칠하지 않는다.
        const tint = gradeTint(b.grade)
        this.trail.setParticleTint(tint)
        this.trail.emitParticleAt(b.x, b.y)
        if (sparkles(b.grade)) {
          this.twinkle.setParticleTint(Math.random() < 0.5 ? 0xffffff : tint)
          this.twinkle.emitParticleAt(b.x, b.y)
        }
      }
    }
  }
}

/**
 * 전장을 초당 fps번까지만 돌리고 그린다 (760번, 절전 모드 607번). Phaser는 빈도 제한을 고리를 시작할 때만 고르므로, 이미 도는
 * 고리는 멈췄다 다시 건다: 쌓인 시간은 그대로 넘어가 전투가 느려지지 않는다.
 */
function capFrames(game: Phaser.Game, fps: number) {
  const loop = game.loop as unknown as {
    fpsLimit: number
    hasFpsLimit: boolean
    _limitRate: number
    running: boolean
    callback: Phaser.Types.Core.TimeStepCallback
    stop: () => void
    start: (callback: Phaser.Types.Core.TimeStepCallback) => void
  }
  if (loop.hasFpsLimit && loop.fpsLimit === fps) return
  loop.fpsLimit = fps
  loop.hasFpsLimit = true
  loop._limitRate = frameGap(fps)
  if (!loop.running) return
  loop.stop()
  loop.start(loop.callback)
}

/** 한 판을 parent 안에 띄운다. 손잡이로 카드를 쌓고(레벨 업) 끝낸다(창이 닫힐 때). */
export function startBattle(parent: HTMLElement, opts: BattleOptions): BattleHandle {
  const scene = new BattleScene(opts)
  scene.setGameSpeed(opts.speed ?? 1)
  // 선명하게(344번): RESIZE 모드는 zoom을 무시해 폰에서 캔버스가 CSS px 크기로 흐렸다. 캔버스를 배율만큼 크게 잡고 zoom으로 CSS 크기에 맞춘다.
  // 부모 크기가 바뀌면 직접 다시 잡는다.
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#ffe3a4',
    scale: {
      mode: Phaser.Scale.NONE,
      width: Math.round(parent.clientWidth * DPR),
      height: Math.round(parent.clientHeight * DPR),
      zoom: 1 / DPR,
    },
    physics: { default: 'arcade' },
    // 벡터 그림(341번): 부드럽게(그림을 늘리고 돌릴 때의 보간). 화면 전체의 멀티샘플링(antialiasGL)은 끈다 (760번): 그림은 이미
    // 가장자리가 부드럽게 구워져 있어 보이는 차이가 없고, 켜 두면 GPU가 화면의 픽셀마다 여러 번 칠해 기기가 뜨거워진다.
    // 고성능 GPU를 고집하지도 않는다: 오래 켜 두는 화면이다.
    render: { pixelArt: false, antialias: true, antialiasGL: false, powerPreference: 'default' },
    fps: { target: 60 },
    // 그림을 XHR로 다시 내려받지 않고 <img>로 올린다 (#836): 접속 때 미리 받은 그림(App의 BOOT_IMAGES)을 브라우저가 그대로 내준다.
    // XHR은 게임을 만들 때마다 서른 장 가까이를 다시 청했고, 그중 하나가 끝나지 않으면 전장이 배경색만 남았다.
    loader: { imageLoadType: 'HTMLImageElement' },
    scene: [scene],
  })
  if (import.meta.env.DEV) {
    // 개발 서버에서만: 확인 스크립트가 데미지 숫자·마법 집계를 읽고, 마법 레벨을 바로 넣어 레벨마다 연출을 찍는다(stageCheck.ts).
    const dev = window as unknown as {
      __mentalDamage?: DamageStats
      __mentalMagic?: (levels: Partial<MagicLevels>) => void
      __mentalMates?: (mates: number) => void
      __mentalAutopilot?: (on: boolean) => void
      __mentalSpeed?: (k: number) => void
      __mentalWalls?: () => ReturnType<BattleScene['inspectWalls']>
      __mentalBuyWallHit?: (damage: number, x?: number) => void
      __mentalMarket?: () => ReturnType<BattleScene['inspectMarket']>
      __mentalLevelUp?: () => void
      __mentalXp?: (on: boolean) => void
    }
    dev.__mentalDamage = scene.damageStats
    // 공격 판(413번)을 자동으로 돌려 강화 단계별로 걸린 시간을 재는 데 쓴다.
    dev.__mentalAutopilot = (on) => {
      scene.autopilot = on
    }
    dev.__mentalSpeed = (k) => scene.setSimSpeed(k)
    dev.__mentalWalls = () => scene.inspectWalls()
    dev.__mentalMarket = () => scene.inspectMarket()
    // 확인 스크립트가 다음 레벨업(카드 고르기)을 바로 부른다 (stageCardCheck.mjs).
    dev.__mentalLevelUp = () => scene.devLevelUp()
    dev.__mentalXp = (on) => {
      scene.devXp = on
    }
    dev.__mentalBuyWallHit = (damage, x = parent.clientWidth / 2) => scene.hitBuyWall(damage, x)
    dev.__mentalMagic = (levels) => scene.applyLoadout({ ...scene.loadout, ...levels })
    dev.__mentalMates = (mates) => scene.applyLoadout({ ...scene.loadout, mates })
  }
  capFrames(game, FRAME_CAP)
  const ro = new ResizeObserver(() => {
    const w = Math.round(parent.clientWidth * DPR)
    const h = Math.round(parent.clientHeight * DPR)
    if (w > 0 && h > 0 && (w !== game.scale.width || h !== game.scale.height)) {
      game.scale.resize(w, h)
    }
  })
  ro.observe(parent)
  return {
    applyLoadout: (loadout) => scene.applyLoadout(loadout),
    setPaused: (paused) => scene.setPaused(paused),
    setSpeed: (speed) => scene.setGameSpeed(speed),
    callIdleRaid: (kind) => scene.callIdleRaid(kind),
    castActive: (code, left) => scene.castActive(code, left),
    setPowerSave: (on, fps) => {
      // 그리지 않는다: 카메라를 끄면 전장의 그림을 한 장도 그리지 않는다. 물리와 전투의 셈은 그대로 돈다.
      scene.cameras?.main?.setVisible(!on)
      // 도는 빈도를 낮춘다. 끄면 보통의 상한(760번)으로 돌아간다.
      capFrames(game, on ? fps : FRAME_CAP)
    },
    stop: () => {
      ro.disconnect()
      game.destroy(true)
    },
  }
}
