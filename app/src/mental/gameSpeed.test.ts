import { expect, it } from 'vitest'
import { BASE_SIM_SCALE, simScale } from './gameSpeed'

it('1배는 예전 빠르기의 절반이고 2배가 예전 빠르기다', () => {
  expect(BASE_SIM_SCALE).toBe(0.5)
  expect(simScale(1)).toBe(0.5)
  expect(simScale(2)).toBe(1)
})
