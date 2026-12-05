import {
  Component,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

// 목록·모델·스타일은 서버가 승인한 테스트 회사에서 입구를 누른 뒤에만 가져온다.
export function SSLabEntry({ sandbox }: { sandbox: boolean }) {
  const [open, setOpen] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const trigger = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  useEffect(() => {
    // native dialog의 inert 해제가 끝난 다음 프레임에 입구로 돌아간다.
    const frame =
      !open && wasOpen.current ? requestAnimationFrame(() => trigger.current?.focus()) : 0
    wasOpen.current = open
    return () => cancelAnimationFrame(frame)
  }, [open])
  const Lab = useMemo(() => {
    void attempt
    return lazy(() => import('./ssLab/SSLab'))
  }, [attempt])
  if (sandbox !== true) return null
  return (
    <>
      <button ref={trigger} type="button" data-testid="ss-lab-entry" onClick={() => setOpen(true)}>
        ✦ SS 연구소 · 카드 / 시험 뽑기 / 스킬
      </button>
      {open && (
        <LoadBoundary
          key={attempt}
          retry={() => setAttempt((n) => n + 1)}
          close={() => setOpen(false)}
        >
          <Suspense
            fallback={
              <p role="status">
                SS 연구소를 불러오고 있어요…{' '}
                <button type="button" onClick={() => setOpen(false)}>
                  취소
                </button>
              </p>
            }
          >
            <Lab sandbox={sandbox} onClose={() => setOpen(false)} />
          </Suspense>
        </LoadBoundary>
      )}
    </>
  )
}

class LoadBoundary extends Component<
  { children: ReactNode; retry: () => void; close: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert">
        연구소를 불러오지 못했어요. 연결 상태를 확인해 주세요.
        <button type="button" onClick={this.props.retry}>
          다시 불러오기
        </button>
        <button type="button" onClick={this.props.close}>
          닫기
        </button>
      </div>
    )
  }
}
