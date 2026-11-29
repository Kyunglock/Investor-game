import { useState } from 'react'
import { GunSprite } from '../mental/GunSprite'
import aurora from './assets/portrait-aurora.webp'
import { CatPortrait } from './CatPortrait'

export function GachaShowcase({
  kind,
  tutorial,
  mergeCount,
}: {
  kind: 'cat' | 'weapon'
  tutorial: boolean
  mergeCount: number
}) {
  const [fusion, setFusion] = useState(false)
  if (kind === 'cat') {
    return (
      <section className="draw-feature draw-aurora" aria-label="고양이 미리보기">
        {tutorial ? (
          <div className="draw-feature-art">
            <CatPortrait code="night" grade="A" />
          </div>
        ) : (
          <img className="draw-aurora-cat" src={aurora} alt="" />
        )}
        <div className="draw-feature-copy">
          <span>{tutorial ? 'A 등급 · 첫 동료' : 'SS 등급 · 고유 스킬'}</span>
          <h3>{tutorial ? '밤냥' : '극광냥'}</h3>
          {!tutorial && (
            <>
              <b>극광의 밤</b>
              <p>
                망토에서 펼쳐진 오로라가
                <br />
                뒤쪽 매도벽까지 휩쓸어요.
              </p>
            </>
          )}
        </div>
      </section>
    )
  }

  const merged = !tutorial && fusion
  return (
    <section
      className={`draw-feature draw-armory ${merged ? 'is-fusion' : ''}`}
      aria-label="무기 미리보기"
    >
      <div className="draw-feature-art" aria-hidden="true">
        <GunSprite
          kind={tutorial ? 'smg' : merged ? 'rifle' : 'shotgun'}
          grade={tutorial ? 'B' : merged ? 'S' : 'A'}
          width={180}
        />
      </div>
      <div className="draw-feature-copy" aria-live="polite">
        <span>
          {tutorial
            ? 'B 등급 · 첫 무기'
            : merged
              ? 'S 등급 · 합성 결과'
              : 'A 등급 · 뽑기 최고 등급'}
        </span>
        <h3>{tutorial ? '기관단총' : merged ? '성운포' : '폭발포'}</h3>
        <p>
          {tutorial ? (
            '빠른 연사로 적을 느리게 해요.'
          ) : merged ? (
            <>
              성운 탄두가 적 넷을 관통하고
              <br />
              주변까지 폭발해요.
            </>
          ) : (
            <>
              가까운 적을 한 번에 밀어내는
              <br />
              묵직한 폭발 한 발.
            </>
          )}
        </p>
      </div>
      {!tutorial && (
        <div className="draw-fusion-strip">
          <span>폭발포 {mergeCount}개 합성 → 성운포</span>
          <button type="button" aria-pressed={fusion} onClick={() => setFusion(!fusion)}>
            {fusion ? '폭발포 보기' : '합성 미리보기'} <i aria-hidden="true">›</i>
          </button>
        </div>
      )}
    </section>
  )
}
