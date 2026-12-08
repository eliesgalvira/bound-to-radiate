import { describe, expect, it } from 'vitest'
import { envelopeYScale } from '@/components/figures/envelope-geometry.ts'
import { abs, arg, complex, polarDeg } from '@/domain/lines/complex.ts'
import {
  envelope,
  impedanceFromReflection,
  instantaneous,
  pointAt,
  solveLine,
} from '@/domain/lines/sinusoidal.ts'

const TOP = 70
const BOTTOM = 268

describe('envelope vertical scale and instantaneous wave alignment', () => {
  it('places 0 at the bottom in envelope-only mode and at the vertical centre in wave mode', () => {
    const unipolar = envelopeYScale(1.4, false, TOP, BOTTOM)
    expect(unipolar.yMin).toBe(0)
    expect(unipolar.yOf(0)).toBe(BOTTOM)
    expect(unipolar.yOf(unipolar.yTop)).toBe(TOP)

    const bipolar = envelopeYScale(1.4, true, TOP, BOTTOM)
    expect(bipolar.yMin).toBe(-bipolar.yTop)
    expect(bipolar.yOf(0)).toBeCloseTo((TOP + BOTTOM) / 2, 10)
    expect(bipolar.yOf(bipolar.yTop)).toBe(TOP)
    expect(bipolar.yOf(-bipolar.yTop)).toBe(BOTTOM)
    expect(bipolar.yTicks).toContain(0)
    expect(bipolar.yTicks[0]).toBe(-bipolar.yTop)
    expect(bipolar.yTicks[bipolar.yTicks.length - 1]).toBe(bipolar.yTop)
  })

  it('keeps v(z, t) inside ±|V(z)|, tangent to +|V(z)| at crests, and pinned to 0 at null nodes', () => {
    const shorted = solveLine({
      z0: 50,
      zLoad: complex(0),
      lengthWl: 0.75,
      alphaPerWl: 0,
      vg: complex(10),
      zg: complex(50),
      amplitude: 'rms',
    })
    const points = envelope(shorted, 180)
    const vMax = Math.max(
      ...points.map((p) => Math.max(abs(p.v), abs(p.vPlus))),
    )
    const { yOf } = envelopeYScale(vMax, true, TOP, BOTTOM)
    const zeroY = yOf(0)

    // Null nodes at d = 0 and d = λ/2 must stay strictly on the 0 line for every phase.
    for (const nodeD of [0, 0.5]) {
      const node = pointAt(shorted, nodeD)
      expect(abs(node.v)).toBeLessThan(1e-12)
      for (const omegaT of [0, Math.PI / 4, Math.PI / 2, Math.PI, 1.9]) {
        const yWave = yOf(instantaneous(node.v, omegaT))
        expect(yWave).toBeCloseTo(zeroY, 9)
      }
    }

    // At an antinode (d = λ/4), v(z, t) touches +|V(z)| and −|V(z)| exactly at opposite phases.
    const antinode = pointAt(shorted, 0.25)
    const phase = arg(antinode.v)
    expect(yOf(instantaneous(antinode.v, -phase))).toBeCloseTo(
      yOf(abs(antinode.v)),
      9,
    )
    expect(yOf(instantaneous(antinode.v, Math.PI - phase))).toBeCloseTo(
      yOf(-abs(antinode.v)),
      9,
    )

    // Across a general mismatched line, every instantaneous sample stays within [−|V|, +|V|].
    const mismatched = solveLine({
      z0: 100,
      zLoad: impedanceFromReflection(polarDeg(0.4, -24), 100),
      lengthWl: 1.5,
      alphaPerWl: 0,
      vg: complex(2),
      zg: complex(100),
      amplitude: 'rms',
    })
    const mPoints = envelope(mismatched, 120)
    const mScale = envelopeYScale(
      Math.max(...mPoints.map((p) => Math.max(abs(p.v), abs(p.vPlus)))),
      true,
      TOP,
      BOTTOM,
    )
    for (const omegaT of [0, 0.7, 1.6, 2.8, 4.5]) {
      for (const p of mPoints) {
        const yWave = mScale.yOf(instantaneous(p.v, omegaT))
        const yUpper = mScale.yOf(abs(p.v))
        const yLower = mScale.yOf(-abs(p.v))
        expect(yWave).toBeGreaterThanOrEqual(yUpper - 1e-9)
        expect(yWave).toBeLessThanOrEqual(yLower + 1e-9)
      }
    }
  })
})
