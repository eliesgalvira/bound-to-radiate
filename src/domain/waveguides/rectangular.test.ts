import { describe, expect, it } from 'vitest'
import { abs, arg } from '@/domain/lines/complex.ts'
import {
  cutoff,
  fieldFromPower,
  frequencyFromGuideWavelength,
  type GuideSpec,
  modes,
  permittivityFromGuideWavelength,
  powerFromField,
  propagatingModes,
  propagation,
  reflectionFromMinimum,
  singleModeBand,
  wallAttenuation,
} from './rectangular.ts'

// 30 mm × 15 mm in air: f_c10 = c/2a = 5 GHz, and TE20 and TE01 at 10 GHz.
const GUIDE: GuideSpec = { aM: 0.03, bM: 0.015, epsilonR: 1 }

describe('modes', () => {
  it('orders them by cutoff', () => {
    const list = modes(GUIDE, 4)
    expect(list.map(({ m, n }) => `${m}${n}`)).toEqual(['10', '20', '01', '11'])
    expect(list.map((mode) => mode.cutoffHz / 1e9)).toEqual([
      5,
      10,
      10,
      expect.closeTo(5 * Math.sqrt(5), 9),
    ])
    expect(list.map((mode) => mode.families.length)).toEqual([1, 1, 1, 2])
  })

  it('leaves one octave of single-mode band when b ≤ a/2', () => {
    expect(singleModeBand(GUIDE)).toEqual([5e9, 10e9])
    expect(singleModeBand({ ...GUIDE, bM: 0.02 })?.[1]).toBeCloseTo(7.5e9, 0)
  })

  it('has no single-mode band when the guide is square', () => {
    expect(singleModeBand({ ...GUIDE, bM: 0.03 })).toBeNull()
  })

  it('counts every mode of an oversized guide', () => {
    // In a square guide the pairs that travel have m² + n² < (f/f_c10)² = 36.
    const list = propagatingModes({ ...GUIDE, bM: 0.03 }, 30e9)
    let pairs = 0
    for (let m = 0; m < 9; m += 1) {
      for (let n = 0; n < 9; n += 1) {
        if (m + n > 0 && m * m + n * n < 36) pairs += 1
      }
    }
    expect(list).toHaveLength(pairs)
    expect(propagatingModes(GUIDE, 4.9e9)).toHaveLength(0)
  })

  it('divides every cutoff by √ε_r', () => {
    expect(cutoff({ ...GUIDE, epsilonR: 4 }, 1, 0)).toBeCloseTo(2.5e9, 0)
  })
})

describe('propagation', () => {
  // f = 6.25 GHz makes f_c/f = 0.8 and the dispersion factor 0.6.
  it('uses one factor for everything', () => {
    const p = propagation(6.25e9, 5e9, 1)
    expect(p.propagates).toBe(true)
    if (!p.propagates) return
    expect(p.fd).toBeCloseTo(0.6, 12)
    expect(p.lambdaG).toBeCloseTo(0.048 / 0.6, 12)
    expect(p.vPhase).toBeCloseTo(5e8, 3)
    expect(p.vGroup).toBeCloseTo(1.8e8, 3)
    expect(p.vPhase * p.vGroup).toBeCloseTo(9e16, -6)
    expect(p.zTe).toBeCloseTo(200 * Math.PI, 9)
    expect(p.zTm).toBeCloseTo(72 * Math.PI, 9)
  })

  it('neither travels nor decays at the cutoff itself', () => {
    expect(propagation(5e9, 5e9, 1)).toMatchObject({
      propagates: false,
      alpha: 0,
    })
  })

  it('decays below cutoff, faster the further below', () => {
    const near = propagation(4.9e9, 5e9, 1)
    const far = propagation(2.5e9, 5e9, 1)
    expect(near.propagates || far.propagates).toBe(false)
    if (near.propagates || far.propagates) return
    expect(far.alpha).toBeGreaterThan(near.alpha)
    expect(far.alpha).toBeCloseTo((2 * Math.PI * Math.sqrt(3)) / 0.12, 9)
  })

  it('comes back from λ_g to the frequency and to ε_r', () => {
    const filled = { ...GUIDE, epsilonR: 2.2 }
    const p = propagation(6e9, cutoff(filled, 1, 0), 2.2)
    if (!p.propagates) throw new Error('should propagate')
    expect(frequencyFromGuideWavelength(p.lambdaG, filled)).toBeCloseTo(6e9, 0)
    expect(permittivityFromGuideWavelength(p.lambdaG, 6e9, 0.03)).toBeCloseTo(
      2.2,
      9,
    )
  })
})

describe('power and reflection', () => {
  it('turns power into field and back', () => {
    const e = fieldFromPower(2, GUIDE, 200 * Math.PI)
    expect(powerFromField(e, GUIDE, 200 * Math.PI)).toBeCloseTo(2, 12)
    // E² = 2 · 200π · 2/(0.03 · 0.015)
    expect(e ** 2).toBeCloseTo((800 * Math.PI) / 4.5e-4, 3)
  })

  it('agrees with the integral of E²/Z over the section', () => {
    const steps = 400
    let sum = 0
    for (let i = 0; i < steps; i += 1) {
      sum += Math.sin((Math.PI * (i + 0.5)) / steps) ** 2 / steps
    }
    expect(powerFromField(1000, GUIDE, 500)).toBeCloseTo(
      ((1e6 * sum) / 500) * 0.03 * 0.015,
      12,
    )
  })

  it('reads the load from a minimum', () => {
    // A minimum on the load is ρ = −|ρ|; λ_g/4 away, the load is a maximum.
    expect(reflectionFromMinimum(3, 0, 0.05).re).toBeCloseTo(-0.5, 12)
    expect(reflectionFromMinimum(3, 0.0125, 0.05).re).toBeCloseTo(0.5, 12)
    const rho = reflectionFromMinimum(2, 0.00625, 0.05)
    expect(abs(rho)).toBeCloseTo(1 / 3, 12)
    expect(arg(rho)).toBeCloseTo(-Math.PI / 2, 12)
  })

  // The textbook figure for an X-band copper guide is about 0.11 dB/m.
  it('gives the usual wall loss of X-band copper', () => {
    const wr90 = { aM: 0.02286, bM: 0.01016, epsilonR: 1 }
    expect(wallAttenuation(10e9, wr90, 5.8e7) * 8.686).toBeCloseTo(0.108, 3)
    expect(wallAttenuation(5e9, wr90, 5.8e7)).toBe(Number.POSITIVE_INFINITY)
  })
})
