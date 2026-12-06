import type { components } from '../../api/schema'

type Company = components['schemas']['Company']
type CompanyDelta = components['schemas']['CompanyDelta']

/** 접속 신호의 답: 지문을 실었으면 달라진 칸만(CompanyDelta), 옛 서버나 시험용 가짜 서버면 회사 전체다. */
export type IdleAnswer = Company | CompanyDelta

/** 서버가 아래 칸까지 나눠 보내는 칸 (CompanyDeltas.SPLIT). 이 칸은 통째로 바꾸지 않고 가진 것에 덧입힌다. */
const SPLIT = new Set(['idle', 'pass'])

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)

/**
 * 접속 신호의 답을 화면이 가진 회사에 덧입힌다 (decisions.md 741번). `base`가 없으면(지문을 비워 보냈으면) 답만으로 회사를 짓는다.
 * 답이 회사 전체여도 "모두 달라진" 답으로 똑같이 읽힌다. 바뀌지 않은 칸은 같은 객체를 그대로 둔다.
 */
export function applyDelta(base: Company | null | undefined, answer: IdleAnswer): Company {
  const { hashes: _hashes, gone, ...parts } = answer as Record<string, unknown>
  const next: Record<string, unknown> = base ? { ...base } : {}
  const copied = new Set<string>()
  const own = (key: string): Record<string, unknown> => {
    if (!copied.has(key)) {
      next[key] = isObject(next[key]) ? { ...next[key] } : {}
      copied.add(key)
    }
    return next[key] as Record<string, unknown>
  }
  for (const path of Array.isArray(gone) ? (gone as string[]) : []) {
    const dot = path.indexOf('.')
    if (dot < 0) delete next[path]
    else if (isObject(next[path.slice(0, dot)])) delete own(path.slice(0, dot))[path.slice(dot + 1)]
  }
  for (const [key, value] of Object.entries(parts)) {
    if (SPLIT.has(key) && isObject(value)) Object.assign(own(key), value)
    else {
      next[key] = value
      copied.delete(key)
    }
  }
  return next as Company
}

/**
 * 다음 신호에 실을 지문: 보낸 지문에 새 지문을 덮고 없어진 조각은 뺀다. 답에 지문이 없으면(옛 서버·회사 전체) 비워서 다음에도 전체를
 * 받는다.
 */
export function nextKnown(
  sent: Record<string, string>,
  answer: IdleAnswer,
): Record<string, string> {
  const { hashes, gone } = answer as Partial<CompanyDelta>
  if (!isObject(hashes)) return {}
  const next = { ...sent, ...(hashes as Record<string, string>) }
  for (const path of Array.isArray(gone) ? gone : []) delete next[path]
  return next
}
