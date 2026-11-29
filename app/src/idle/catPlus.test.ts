import { describe, expect, it } from 'vitest'
import { catPlus, plusLabel } from './catPlus'

describe('고양이의 +n (725번)', () => {
  it('처음 얻으면 +0이고 또 뽑을 때마다 하나씩 오른다', () => {
    expect(catPlus(1)).toBe(0)
    expect(catPlus(2)).toBe(1)
    expect(plusLabel(10)).toBe('+9')
  })
  it('아직 없는 고양이도 음수가 되지 않는다', () => {
    expect(catPlus(0)).toBe(0)
  })
})
