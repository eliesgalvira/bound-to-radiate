import { describe, expect, it } from 'vitest'
import {
  loadFromPolarDrag,
  MAX_DRAG_RHO,
} from '@/components/figures/polar-geometry.ts'
import { abs, complex, polarDeg } from '@/domain/lines/complex.ts'
import { reflectionFromImpedance } from '@/domain/lines/sinusoidal.ts'

describe('polar load drag across the full unit disc', () => {
  it('reaches ρ_L = +0.9 with Z_0 = 100 Ω without truncating at R_L = 300 Ω', () => {
    const load = loadFromPolarDrag(complex(0.9, 0), 100)
    expect(load.rl).toBeCloseTo(1900, 6)
    expect(load.xl).toBeCloseTo(0, 6)

    const roundTrip = reflectionFromImpedance(complex(load.rl, load.xl), 100)
    expect(roundTrip.re).toBeCloseTo(0.9, 9)
    expect(roundTrip.im).toBeCloseTo(0, 9)
  })

  it('reaches high-reactance inductive and capacitive loads near |ρ_L| = 0.9', () => {
    const target = polarDeg(0.9, 15)
    const load = loadFromPolarDrag(target, 100)
    expect(Number.isFinite(load.rl)).toBe(true)
    expect(Number.isFinite(load.xl)).toBe(true)
    expect(load.rl).toBeGreaterThan(0)
    expect(Math.abs(load.xl)).toBeGreaterThan(200)

    const roundTrip = reflectionFromImpedance(complex(load.rl, load.xl), 100)
    expect(roundTrip.re).toBeCloseTo(target.re, 9)
    expect(roundTrip.im).toBeCloseTo(target.im, 9)
  })

  it('clamps boundary and outside-disc drags to |ρ_L| ≤ 0.99 with finite passive Z_L', () => {
    for (const rho of [
      complex(1, 0),
      complex(1.5, 0.2),
      complex(-1, 0),
      complex(0, 1),
      complex(0, -1.2),
    ]) {
      const load = loadFromPolarDrag(rho, 100)
      expect(Number.isFinite(load.rl)).toBe(true)
      expect(Number.isFinite(load.xl)).toBe(true)
      expect(load.rl).toBeGreaterThanOrEqual(0)

      const roundTrip = reflectionFromImpedance(complex(load.rl, load.xl), 100)
      expect(abs(roundTrip)).toBeLessThanOrEqual(MAX_DRAG_RHO + 1e-12)
      expect(abs(roundTrip)).toBeCloseTo(MAX_DRAG_RHO, 9)
    }
  })

  it('snaps near-centre drags to the matched load Z_L = Z_0', () => {
    const load = loadFromPolarDrag(complex(0.01, -0.005), 75)
    expect(load.rl).toBeCloseTo(75, 9)
    expect(load.xl).toBeCloseTo(0, 9)
  })
})
