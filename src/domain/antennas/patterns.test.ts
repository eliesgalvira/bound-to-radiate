import { describe, expect, it } from 'vitest'
import { toDb } from '@/domain/antennas/decibels.ts'
import {
  beamArea,
  capSolidAngle,
  cosPowerBeamwidthDeg,
  cosPowerDirectivity,
  cutPeakDeg,
  cutReadout,
  cutValue,
  directivityFromBeamwidths,
  directivityFromField,
  directivityFromPattern,
  directivityFromSolidAngle,
  gain,
  halfPowerBeam,
  sectorSolidAngle,
} from '@/domain/antennas/patterns.ts'

/**
 * Fixtures are the printed solutions of the problem collection (Tema 5,
 * "T5") and of the June 2026 final, quoted with their printed precision.
 */

const close = (actual: number, expected: number, tolerance: number) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance)
}

const beamOf = (shape: Parameters<typeof cutValue>[0], n = 1) => {
  const beam = halfPowerBeam(
    (deg) => cutValue(shape, deg, n),
    cutPeakDeg(shape),
  )
  if (beam === null) {
    throw new Error(`${shape} has no −3 dB points`)
  }
  return beam
}

describe('T5 P1: ℘ = A cosθ/r² over the upper hemisphere', () => {
  it('the −3 dB beamwidth is 120°, ±60° around the z axis', () => {
    const beam = beamOf('cos-n', 1)
    close(beam.widthDeg, 120, 1e-6)
    close(beam.lowerDeg, -60, 1e-6)
    close(beam.upperDeg, 60, 1e-6)
  })

  it('D(θ) = 4 cosθ, D_max = 6 dB, G = 3.4 at 85 % efficiency', () => {
    const d = directivityFromPattern((theta) =>
      theta <= Math.PI / 2 ? Math.cos(theta) : 0,
    )
    close(d, 4, 1e-3)
    close(toDb(d), 6, 0.05)
    close(gain(cosPowerDirectivity(1), 0.85), 3.4, 1e-12)
  })
})

describe('T5 P2: t = cosⁿθ, exact and approximate directivity', () => {
  it.each([1, 2, 4, 8])('n = %i: the integral gives 2(n + 1)', (n) => {
    const d = directivityFromPattern((theta) =>
      theta <= Math.PI / 2 ? Math.cos(theta) ** n : 0,
    )
    close(d, cosPowerDirectivity(n), 2e-3)
  })

  it.each([1, 2, 4, 8])('n = %i: D ≈ π/arccos²(0.5^{1/n})', (n) => {
    const width = cosPowerBeamwidthDeg(n)
    close(beamOf('cos-n', n).widthDeg, width, 1e-6)
    close(
      directivityFromBeamwidths(width, width),
      Math.PI / Math.acos(0.5 ** (1 / n)) ** 2,
      1e-9,
    )
  })
})

describe('T5 P3: elemental dipole, t = sin²θ', () => {
  it('D = 3/2, and plane H is a circle with no −3 dB points', () => {
    close(
      directivityFromPattern((theta) => Math.sin(theta) ** 2),
      1.5,
      1e-3,
    )
    expect(halfPowerBeam((deg) => cutValue('uniform', deg), 0)).toBeNull()
    close(beamOf('sin2').widthDeg, 90, 1e-6)
  })
})

describe('T5 P4: an antenna that only sees the Sun, 0.5° across', () => {
  it('D = 53.2 dB', () => {
    close(toDb(directivityFromSolidAngle(capSolidAngle(0.5))), 53.2, 0.05)
  })
})

describe('T5 P5: half-wave dipole, |E| = 60 I/r at the maximum, R_r = 73 Ω', () => {
  it('D = 1.644, printed as 2.15 dB', () => {
    close(directivityFromField(60, 73), 1.644, 5e-4)
    close(toDb(directivityFromField(60, 73)), 2.15, 0.01)
  })

  it('−3 dB beamwidth: 78.1° here, 77.9° in the printed solution', () => {
    // The printed 77.9° does not solve t = 0.5 exactly; the root is 78.08°.
    const beam = beamOf('half-wave-dipole')
    close(beam.widthDeg, 78.08, 0.01)
    close(beam.widthDeg, 77.9, 0.2)
    close(cutValue('half-wave-dipole', beam.lowerDeg), 0.5, 1e-9)
  })
})

describe('June 2026 P8: t = cos²θ cos²φ + sin²φ, R_r = 7.896 Ω', () => {
  const t = (theta: number, phi: number) =>
    Math.cos(theta) ** 2 * Math.cos(phi) ** 2 + Math.sin(phi) ** 2

  it('the three cuts are sin²φ (XY), cos²θ (XZ) and 1 (YZ)', () => {
    for (const deg of [0, 20, 45, 70, 90, 135]) {
      const a = (deg * Math.PI) / 180
      close(t(Math.PI / 2, a), cutValue('sin2', deg), 1e-12)
      close(t(a, 0), cutValue('cos2', deg), 1e-12)
      close(t(a, Math.PI / 2), cutValue('uniform', deg), 1e-12)
    }
  })

  it('D = 1.5 from |E|max = 6πI/r and R_r, and from the integral', () => {
    close(directivityFromField(6 * Math.PI, 7.896), 1.5, 1e-3)
    close(directivityFromPattern(t), 1.5, 1e-3)
  })

  it('Δφ = 90° in XY (around φ = 90°) and Δθ = 90° in XZ (around θ = 0)', () => {
    const xy = beamOf('sin2')
    close(xy.peakDeg, 90, 0)
    close(xy.lowerDeg, 45, 1e-6)
    close(xy.widthDeg, 90, 1e-6)
    const xz = beamOf('cos2')
    close(xz.upperDeg, 45, 1e-6)
    close(xz.widthDeg, 90, 1e-6)
  })
})

describe('T5 P7 and P14: t = sin²θ cos²[π/4 (cosφ − 1)]', () => {
  it('Δθ = π/2 in the plane ZX and Δφ = π in the plane XY', () => {
    close(beamOf('sin2-front').widthDeg, 90, 1e-6)
    close(beamOf('shifted-cosine').widthDeg, 180, 1e-6)
    // Behind the maximum (φ = 180°) the second factor is zero.
    expect(cutValue('sin2-front', -90)).toBe(0)
    close(cutValue('shifted-cosine', 180), 0, 1e-12)
  })
})

describe('T5 P11: beamwidths of 60° and 90° read on the polar plots', () => {
  it('D ≈ 8.83 dB', () => {
    close(toDb(directivityFromBeamwidths(60, 90)), 8.83, 0.005)
    close(beamArea(60, 90).directivityDb, 8.83, 0.005)
    close(
      beamArea(60, 90).sphereFraction * beamArea(60, 90).directivity,
      1,
      1e-12,
    )
  })
})

describe('T5 P12a: t = 1 for 45° ≤ θ ≤ 90°, 0° ≤ φ ≤ 120°', () => {
  it('D = 9.28 dB', () => {
    const d = directivityFromSolidAngle(sectorSolidAngle(45, 90, 120))
    close(toDb(d), 9.28, 0.01)
  })
})

describe('the probe readout of the polar figure', () => {
  it('reads t in dB and reports a null as −∞', () => {
    close(cutReadout('cos2', 1, 45).valueDb, toDb(0.5), 1e-9)
    expect(cutReadout('cos-n', 1, 120).valueDb).toBe(Number.NEGATIVE_INFINITY)
    expect(cutReadout('uniform', 1, 30).beam).toBeNull()
  })
})
