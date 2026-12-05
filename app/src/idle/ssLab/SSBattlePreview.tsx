import { useEffect, useRef, useState } from 'react'
import weapons from '../../mental/assets/weapon-battle-overhead-atlas.png'
import { drawBattleGun } from '../../mental/battleWeaponArt'
import { CAT_GUN, catGunPose } from '../../mental/catGun'
import { CAT_SCALE } from '../../mental/catModels'
import { CAT_POSE_DEGREES, catPoseAngle } from '../../mental/catPose'
import { drawCatPose } from '../../mental/catPoseArt'
import type { SSConcept } from './catalog'
import { drawSkill } from './skillArt'
import { demoTrial, SKILL_RULES } from './skillTrial'

const sheets = import.meta.glob('../../mental/assets/reserve/ss-20/*-poses.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function SSBattlePreview({
  cat,
  replay,
  reduced,
}: {
  cat: SSConcept
  replay: number
  reduced: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [boss, setBoss] = useState(true)
  const [pose, setPose] = useState(4)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const result = demoTrial(cat.id, boss)
  const report = [
    result.damage.some((n) => n > 0)
      ? `추가 피해 ${Math.round(result.damage.reduce((a, b) => a + b, 0))}`
      : '',
    result.healing ? `회복 ${result.healing}` : '',
    result.shield ? `보호막 ${result.shield}` : '',
    result.support,
    result.control === 'slow' && !result.support ? '일반 적 둔화' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  // biome-ignore lint/correctness/useExhaustiveDependencies: 재생/재시도 버튼도 시연 시작 시간을 초기화한다.
  useEffect(() => {
    const cv = canvas.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    cv.setAttribute('aria-busy', 'true')
    setFailed(false)
    const body = new Image(),
      gun = new Image()
    body.src = sheets[`../../mental/assets/reserve/ss-20/${cat.id}-poses.png`]
    gun.src = weapons
    let disposed = false,
      frame = 0,
      start = 0
    const sample = demoTrial(cat.id, boss)
    const draw = (now: number) => {
      if (disposed) return
      const t = reduced ? 3.6 : Math.min((now - start) / 1000, 6)
      ctx.clearRect(0, 0, 600, 340)
      ctx.fillStyle = '#eee5d6'
      ctx.fillRect(0, 0, 600, 340)
      ctx.strokeStyle = '#dfd3c0'
      ctx.lineWidth = 1
      for (let x = 0; x < 600; x += 40) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, 340)
        ctx.stroke()
      }
      for (let y = 0; y < 340; y += 40) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(600, y)
        ctx.stroke()
      }
      ctx.fillStyle = '#ddd1ba'
      ctx.fillRect(80, 293, 440, 7)
      for (const [i, x] of (boss ? [300] : [300, 190, 410, 480]).entries()) {
        const w = boss ? 72 : 48
        ctx.fillStyle = boss ? '#78618e' : '#9a899c'
        ctx.beginPath()
        ctx.roundRect(x - w / 2, 91, w, 49, 10)
        ctx.fill()
        ctx.fillStyle = '#eee1fa'
        ctx.fillRect(x - 18, 108, 9, 6)
        ctx.fillRect(x + 9, 108, 9, 6)
        ctx.fillStyle = '#cbbeb6'
        ctx.fillRect(x - w / 2, 149, w, 5)
        const ratio = t < 2.6 ? 1 : 1 - sample.damage[i] / (boss ? 1800 : 600)
        ctx.fillStyle = '#9b6f75'
        ctx.fillRect(x - w / 2, 149, w * ratio, 5)
      }
      for (const [x, label] of [
        [140, 'A'],
        [460, 'B'],
      ] as const) {
        ctx.fillStyle = '#c0b4c1'
        ctx.beginPath()
        ctx.roundRect(x - 19, 245, 38, 35, 10)
        ctx.fill()
        ctx.fillStyle = '#fff7eb'
        ctx.font = 'bold 15px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(label, x, 268)
      }
      const p = catGunPose('hero', 0, 0, catPoseAngle(pose))
      ctx.save()
      ctx.translate(250, 210)
      ctx.save()
      ctx.translate(50 + p.x / CAT_SCALE, 55 + p.y / CAT_SCALE)
      ctx.rotate(p.angle)
      ctx.translate(-CAT_GUN.pivotX, -CAT_GUN.pivotY)
      drawBattleGun(ctx, gun, 'A')
      ctx.restore()
      drawCatPose(ctx, body, pose)
      ctx.restore()
      if (t < 2.6 && !reduced) {
        const progress = (t * 2) % 1
        const mx = 300 + p.muzzle.x / CAT_SCALE,
          my = 265 + p.muzzle.y / CAT_SCALE
        ctx.fillStyle = '#b58c43'
        ctx.beginPath()
        ctx.arc(mx + (300 - mx) * progress, my + (125 - my) * progress, 3, 0, Math.PI * 2)
        ctx.fill()
      }
      drawSkill(ctx, cat, t, boss)
      cv.setAttribute('aria-busy', 'false')
      ctx.fillStyle = '#5c4e59'
      ctx.font = 'bold 13px sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(
        t < 0.8
          ? '01  발동 준비'
          : t < 2.6
            ? '02  충전 · 표식'
            : t < 4.6
              ? '03  스킬 발동'
              : '04  시연 완료',
        16,
        24,
      )
      ctx.textAlign = 'right'
      ctx.font = '11px sans-serif'
      ctx.fillText(boss ? '보스 · 제어 면역' : '일반 적 무리', 584, 24)
      if (t >= 2.6) {
        ctx.textAlign = 'center'
        ctx.fillStyle = '#4e3c54'
        ctx.font = 'bold 12px sans-serif'
        ctx.fillText(report, 300, 331)
      }
      if (t < 6 && !reduced) frame = requestAnimationFrame(draw)
    }
    Promise.all([body.decode(), gun.decode()])
      .then(() => {
        if (!disposed) {
          start = performance.now()
          frame = requestAnimationFrame(draw)
        }
      })
      .catch(() => {
        if (!disposed) {
          ctx.clearRect(0, 0, 600, 340)
          setFailed(true)
        }
      })
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
    }
  }, [cat, replay, reduced, boss, pose, retry, report])
  return (
    <div className="ss-preview">
      <div className="ss-preview-controls">
        <button type="button" aria-pressed={boss} onClick={() => setBoss(true)}>
          보스
        </button>
        <button type="button" aria-pressed={!boss} onClick={() => setBoss(false)}>
          일반 적
        </button>
        <label>
          사격 각도 {CAT_POSE_DEGREES[pose]}°
          <input
            type="range"
            min={0}
            max={8}
            step={1}
            value={pose}
            aria-label="사격 각도"
            onChange={(e) => setPose(Number(e.target.value))}
          />
        </label>
      </div>
      <canvas
        ref={canvas}
        width={600}
        height={340}
        aria-label={`${cat.name} ${cat.skill} 연출 시연. ${report}`}
        role="img"
      />
      {failed && (
        <div role="alert" className="ss-preview-caption">
          모델을 불러오지 못했어요.{' '}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            모델 다시 불러오기
          </button>
        </div>
      )}
      <div className="ss-preview-caption">
        <b>연구소 수치</b> · {SKILL_RULES[cat.id]}
        <br />
        <span>
          공격력 100 · 방어선 1,000 기준의 1회 발동 시연입니다. 실제 전투에 적용되지 않습니다.
        </span>
      </div>
    </div>
  )
}
