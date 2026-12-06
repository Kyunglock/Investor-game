import { describe, expect, it } from 'vitest'
import { adBody, keepAdToken } from './adToken'

describe('광고 표 (741번)', () => {
  it('광고 보상 요청에만 맡겨 둔 표를 한 번 싣는다', () => {
    keepAdToken('t-1')
    expect(adBody(false)).toEqual({ ad: false })
    expect(adBody(true)).toEqual({ ad: true, adToken: 't-1' })
    expect(adBody(true)).toEqual({ ad: true })
  })
})
