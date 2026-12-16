import { describe, expect, it } from 'vitest'
import { abs, abs2, complex } from '@/domain/lines/complex.ts'
import { reflectionFromImpedance } from '@/domain/lines/sinusoidal.ts'
import {
  dbmToWatts,
  fromDb,
  toDb,
  wattsToDbm,
} from '@/domain/antennas/decibels.ts'
import {
  effectiveArea,
  fieldAtDistance,
  powerDensity,
  powerDensityFromField,
  radarEcho,
  radarRange,
  radiatedPowerFromDensity,
  reflectionMagnitude,
  thetaFromElevationDeg,
} from '@/domain/antennas/link.ts'
import {
  celsiusToKelvin,
  figureTemperature,
  lineLossForReceiverShare,
  noiseChain,
  type NoiseStageSpec,
} from '@/domain/antennas/noise.ts'
import {
  cutValue,
  directivityFromBeamwidths,
  directivityFromField,
  halfPowerBeam,
} from '@/domain/antennas/patterns.ts'

/**
 * The antenna problems of the two solved finals of 2017 (13 January and
 * 9 June), with the results as handwritten in the solutions.
 */

const close = (actual: number, expected: number, tolerance: number) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance)
}

const RAD = Math.PI / 180

describe('January 2017 P6: field near an aircraft back to P_max', () => {
  const distance = Math.hypot(10e3, 1200)
  const angleDeg = Math.atan2(1200, 10e3) / RAD
  const directivity = 1.75 * Math.cos(angleDeg * RAD) ** 4
  const rho = reflectionMagnitude(70, 50)
  const density = powerDensityFromField(2e-3)

  it('r = 10.072 km, θ = 6.8°, D(θ) = 1.7', () => {
    close(distance / 1e3, 10.072, 5e-4)
    close(angleDeg, 6.8, 0.05)
    close(directivity, 1.7, 0.005)
  })

  it('1 − |ρ|² = 0.972 and ℘ = 1.06·10⁻⁸ W/m²', () => {
    close(1 - rho ** 2, 0.972, 5e-4)
    close(density * 1e8, 1.06, 0.005)
  })

  it('P_max = 9.6 W', () => {
    const radiated = radiatedPowerFromDensity(density, directivity, distance)
    close(radiated / ((1 - rho ** 2) * 0.85), 9.6, 0.05)
  })
})

describe('January 2017 P13: E = E₀ cos θ cos 2θ', () => {
  const t = (deg: number) =>
    Math.abs(deg) <= 90
      ? (Math.cos(deg * RAD) * Math.cos(2 * deg * RAD)) ** 2
      : 0

  it('a) the first null is at 45°', () => {
    close(t(45), 0, 1e-12)
    expect(t(44)).toBeGreaterThan(0)
  })

  it('b) t = cos²θ cos²2θ halves at 20.5°, a beamwidth of 41°', () => {
    const beam = halfPowerBeam(t, 0)
    close(beam?.upperDeg ?? Number.NaN, 20.5, 0.05)
    close(beam?.widthDeg ?? Number.NaN, 41, 0.1)
  })

  it('the handwritten trial values are those of cos θ cos²2θ, hence its 43°', () => {
    const written = (deg: number) =>
      Math.cos(deg * RAD) * Math.cos(2 * deg * RAD) ** 2
    const trials = [
      [10, 0.87],
      [20, 0.55],
      [25, 0.37],
      [22.5, 0.46],
      [21.5, 0.5],
    ] as const
    for (const [deg, printed] of trials) {
      close(written(deg), printed, 0.006)
    }
    const d = directivityFromBeamwidths(43, 43)
    close(d, 22.3, 0.05)
    close(toDb(d), 13.5, 0.05)
  })
})

describe('January 2017 P14: E = E₀ sin θ sin φ', () => {
  it('both half-power beamwidths are π/2 and D ≈ 16/π = 5.09, 7 dB', () => {
    const beamE = halfPowerBeam((deg) => cutValue('sin2-front', deg), 90)
    close(beamE?.widthDeg ?? Number.NaN, 90, 1e-6)
    const d = directivityFromBeamwidths(90, 90)
    close(d, 16 / Math.PI, 1e-9)
    close(d, 5.09, 0.005)
    close(toDb(d), 7, 0.1)
  })
})

describe('January 2017 P16: link from the Moon to the Earth', () => {
  it('A_ef = 912 m²', () => {
    const density = powerDensity(2, fromDb(10), 381_000e3)
    close(1e-14 / density, 912, 0.5)
  })
})

describe('January 2017 P20: signal needed for S/N = 30 dB', () => {
  const stages: readonly NoiseStageSpec[] = [
    {
      id: 'line',
      kind: 'line',
      lossDb: 0.8,
      physicalK: celsiusToKelvin(27, 273),
    },
    { id: 'rx', kind: 'amplifier', gainDb: 0, figureDb: 10 },
  ]
  const chain = noiseChain({
    antennaTemperatureK: 100,
    stages,
    bandwidthHz: 10e3,
    signalW: null,
  })

  it('T_ph = 300 K, L = 1.2 and T_eq of the receiver is 2610 K', () => {
    close(celsiusToKelvin(27, 273), 300, 1e-9)
    close(fromDb(0.8), 1.2, 0.005)
    close(figureTemperature(10), 2610, 1e-6)
  })

  it('the bracket at the receiver input is 2744 K', () => {
    // Referred to the receiver input: the system temperature times 1/L.
    close(chain.systemK * fromDb(-0.8), 2744, 0.5)
  })

  it('S_i = 0.45 pW at the antenna terminals', () => {
    close(((chain.noiseInW ?? Number.NaN) * fromDb(30)) / 1e-12, 0.45, 0.006)
  })
})

describe('June 2017 P14 to P16: lossy antenna, line and receiver', () => {
  const efficiency = 0.85
  const ambientK = 300
  const stagesWith = (lossDb: number): readonly NoiseStageSpec[] => [
    { id: 'antenna', kind: 'antenna-loss', efficiency, physicalK: ambientK },
    { id: 'line', kind: 'line', lossDb, physicalK: ambientK },
    { id: 'rx', kind: 'amplifier', gainDb: 30, figureDb: 2 },
  ]
  const area = effectiveArea(fromDb(25), 10e9)
  const density = powerDensityFromField(562.3e-6)
  const chain = noiseChain({
    antennaTemperatureK: 200,
    stages: stagesWith(4),
    bandwidthHz: 5e6,
    signalW: density * area,
  })

  it('P14: T_eqs = 1087.8 K at the ideal antenna', () => {
    close(chain.equivalentK, 1087.8, 0.05)
  })

  it('P15: the receiver is half of T_eqs for L = 1.955, 2.91 dB', () => {
    const loss = lineLossForReceiverShare(
      0.5,
      efficiency,
      ambientK,
      ambientK,
      figureTemperature(2),
    )
    close(loss, 1.955, 0.001)
    close(toDb(loss), 2.91, 0.005)
    const half = noiseChain({
      antennaTemperatureK: 0,
      stages: stagesWith(toDb(loss)),
      bandwidthHz: null,
      signalW: null,
    })
    const rx = half.rows.find((row) => row.id === 'rx')
    close((rx?.referredK ?? Number.NaN) / half.equivalentK, 0.5, 1e-12)
  })

  it('P16: A_ef = 0.0226 m², ℘ = 0.839 nW/m²', () => {
    close(area, 0.0226, 5e-5)
    close(density * 1e9, 0.839, 5e-4)
  })

  it('P16: S₀ = −51.93 dBm and (S/N)₀ = 23.29 dB', () => {
    // The handwritten solution carries A_ef and ℘ rounded to three figures.
    close(wattsToDbm(chain.signalOutW ?? Number.NaN), -51.93, 0.02)
    close(toDb(chain.signalToNoise ?? Number.NaN), 23.29, 0.02)
  })
})

describe('June 2017 P17 to P19: the field of an antenna along +x', () => {
  const radiationResistance = 37 * 0.75
  const rho = reflectionFromImpedance(complex(37, 75), 75)
  const radiated = 30 * (1 - abs2(rho)) * 0.75
  const thetaDeg = thetaFromElevationDeg(25)
  const t = cutValue('half-wave-dipole', thetaDeg)

  it('P17: both plane patterns are 1 toward +x', () => {
    close(cutValue('half-wave-dipole', 90), 1, 1e-12)
    close(Math.cos((Math.PI / 2) * Math.sin(0)) ** 2, 1, 1e-12)
  })

  it('P18: R_r = 27.75 Ω and D = 480/R_r = 17.29, 12.37 dB', () => {
    close(radiationResistance, 27.75, 1e-9)
    const d = directivityFromField(120, radiationResistance)
    close(d, 480 / radiationResistance, 1e-9)
    close(d, 17.29, 0.01)
    close(toDb(d), 12.37, 0.01)
  })

  it('P19: |ρ_e| = 0.62 and P_r = 13.75 W', () => {
    close(abs(rho), 0.62, 0.005)
    close(radiated, 13.75, 0.01)
  })

  it('P19: an elevation of 25° is θ = 65°, where t = 0.755', () => {
    close(thetaDeg, 65, 1e-9)
    close(t, 0.755, 5e-4)
  })

  it('P19: |E| = 7.026 mV/m at 10 km', () => {
    close(fieldAtDistance(radiated, fromDb(12), t, 10e3) * 1e3, 7.026, 0.005)
  })
})

describe('June 2017 P20: monostatic radar', () => {
  const radiated = fromDb(59.5)
  const directivity = fromDb(32.8)
  const sMin = dbmToWatts(-100)

  it('r_max = 131.8 km', () => {
    const range = radarRange(radiated, directivity, 2.7e9, 1.5, sMin)
    close(range / 1e3, 131.8, 0.05)
    close(radarEcho(radiated, directivity, 2.7e9, 1.5, range) / sMin, 1, 1e-9)
  })
})
