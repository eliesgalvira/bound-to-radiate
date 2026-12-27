import { describe, expect, it } from 'vitest'
import { arrayDirectivity, arrayFactor, arrayPeak } from './arrays.ts'

describe('a row of equal elements', () => {
  it('peaks broadside when fed in phase', () => {
    for (const n of [2, 5, 8]) {
      expect(
        arrayFactor({ n, spacingWl: 0.5, phaseRad: 0 }, Math.PI / 2),
      ).toBeCloseTo(1, 12)
    }
  })

  it('has its first null where the N phasors close a polygon', () => {
    const n = 4
    const psi = Math.acos(1 / (n * 0.5))
    expect(arrayFactor({ n, spacingWl: 0.5, phaseRad: 0 }, psi)).toBeCloseTo(
      0,
      12,
    )
  })

  it('steers to cosψ = −δ/2πd', () => {
    const array = { n: 6, spacingWl: 0.5, phaseRad: -Math.PI / 2 }
    expect(arrayFactor(array, Math.acos(0.5))).toBeCloseTo(1, 12)
    expect(arrayPeak(array)).toBeCloseTo(1, 4)
  })

  it('repeats the main lobe along the row at d = λ', () => {
    expect(arrayFactor({ n: 5, spacingWl: 1, phaseRad: 0 }, 0)).toBeCloseTo(
      1,
      12,
    )
  })

  it('has directivity N for isotropic elements at λ/2', () => {
    for (const n of [2, 4, 8]) {
      expect(arrayDirectivity({ n, spacingWl: 0.5, phaseRad: 0 })).toBeCloseTo(
        n,
        3,
      )
    }
  })
})
