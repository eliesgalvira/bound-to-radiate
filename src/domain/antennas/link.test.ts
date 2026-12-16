import { describe, expect, it } from 'vitest'
import { fromDb, toDb, wattsToDbm } from '@/domain/antennas/decibels.ts'
import {
  directivityFromEffectiveArea,
  distanceForField,
  effectiveArea,
  ETA0,
  fieldFromPowerDensity,
  linkLadder,
  powerDensity,
  powerDensityFromField,
  radiatedPower,
  radiatedPowerFromDensity,
  reflectionMagnitude,
  returnLossDb,
} from '@/domain/antennas/link.ts'
import { polarizationCoefficient } from '@/domain/antennas/polarization.ts'

/** Printed solutions of the collection (Tema 5) and of the June 2026 final. */

const close = (actual: number, expected: number, tolerance: number) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance)
}

const RAD = Math.PI / 180

describe('T5 P3b: elemental dipole at 300 MHz', () => {
  it('A_ef = 0.12 m²', () => {
    close(effectiveArea(1.5, 300e6), 0.12, 0.005)
  })
})

describe('T5 P6: D = 1.5 sin²θ, R_e = 60 Ω, R_rad = 56 Ω, 4 W available', () => {
  const rl = returnLossDb(reflectionMagnitude(60, 50))
  const result = linkLadder({
    source: {
      kind: 'generator',
      pAvailableW: 4,
      returnLossDb: rl,
      efficiency: 56 / 60,
      directivityDb: toDb(1.5),
    },
    patternDb: toDb(Math.sin(75 * RAD) ** 2),
    distanceM: 5000,
    polarizationDeg: 0,
    receiver: null,
  })

  it('E = 2494 µV/m rms at 5 km, 15° above the horizontal', () => {
    close(result.fieldRms * 1e6, 2494, 0.5)
    expect(result.receivedW).toBeNull()
  })

  it('each rung adds its own dB to the one before', () => {
    const [first, ...rest] = result.steps
    let level = first?.levelDb ?? Number.NaN
    for (const step of rest) {
      level += step.changeDb ?? Number.NaN
      close(step.levelDb, level, 1e-9)
    }
    expect(result.steps.map((s) => s.id)).toEqual([
      'available',
      'delivered',
      'radiated',
      'eirp',
      'toward',
      'density',
    ])
  })
})

describe('T5 P7: 1 nW in a 0.3 m², 90 % antenna at 10 km', () => {
  // P_L = |A|²/(120π r²) A_ef η_Rx
  const density = 1e-9 / (0.3 * 0.9)

  it('d) A = 11.82 V', () => {
    close(fieldFromPowerDensity(density) * 10e3, 11.82, 0.005)
  })

  it('e) ℘ = 3.7 nW/m² and P_max = 2.42 W with D = 4 dB, 85 %, RL = 10 dB', () => {
    close(density * 1e9, 3.7, 0.05)
    const perWatt = powerDensity(radiatedPower(1, 10, 0.85), fromDb(4), 10e3)
    close(density / perWatt, 2.42, 0.005)
  })
})

describe('T5 P8: satellite downlink, PIRE = 60 dBW at 36 000 km', () => {
  const result = linkLadder({
    source: { kind: 'eirp', eirpDbw: 60 },
    patternDb: 0,
    distanceM: 36e6,
    polarizationDeg: 0,
    receiver: {
      aperture: { kind: 'directivity', db: 39, frequencyHz: 12.1e9 },
      efficiency: 1,
      returnLossDb: null,
    },
  })

  it('a) ℘ = 61.4 pW/m²', () => {
    close(result.densityWm2 * 1e12, 61.4, 0.05)
  })

  it('b) P_c = −76.22 dBm', () => {
    close(wattsToDbm(result.receivedW ?? Number.NaN), -76.22, 0.005)
  })
})

describe('T5 P11b: 3 V/m on A_ef = 5.5 cm², η = 0.85, off the maximum', () => {
  it('P_L = 8.37 µW with t = cos²30° = 0.75 read on the XY plot', () => {
    const result = linkLadder({
      source: { kind: 'field', eRms: 3 },
      patternDb: 0,
      distanceM: 1,
      polarizationDeg: 0,
      receiver: {
        aperture: { kind: 'area', m2: 5.5e-4 },
        efficiency: 0.85,
        returnLossDb: null,
      },
    })
    close((result.receivedW ?? Number.NaN) * 0.75 * 1e6, 8.37, 0.005)
  })
})

describe('T5 P12: 3 V/m at 500 m with I = 5 A and D = 10 dB', () => {
  it('b) R_rad = 300 Ω', () => {
    const pRad = radiatedPowerFromDensity(powerDensityFromField(3), 10, 500)
    close(pRad / 5 ** 2, 300, 1e-9)
  })

  it('d) P_rad = 1080 W and P_dis = 270 W from 1.5 kW, RL = 10 dB, η = 80 %', () => {
    const radiated = radiatedPower(1500, 10, 0.8)
    close(radiated, 1080, 1e-9)
    close(radiatedPower(1500, 10, 1) - radiated, 270, 1e-9)
  })
})

describe('T5 P14: D = 2.5 sin²θ cos²[π/4 (cosφ − 1)]', () => {
  it('c) 0.04 V/m at r = 100 m, θ = 50°, φ = 70° means P_r = 0.481 W', () => {
    const toward =
      2.5 *
      Math.sin(50 * RAD) ** 2 *
      Math.cos((Math.PI / 4) * (Math.cos(70 * RAD) - 1)) ** 2
    close(
      radiatedPowerFromDensity(powerDensityFromField(0.04), toward, 100),
      0.481,
      5e-4,
    )
  })
})

describe('T5 P16 and P17: a 17 dB horn at 10.5 GHz, RL = 8 dB, η = 80 %', () => {
  const horn = {
    kind: 'generator',
    pAvailableW: 1.5,
    returnLossDb: 8,
    efficiency: 0.8,
    directivityDb: 17,
  } as const
  const pRad = radiatedPower(1.5, 8, 0.8)

  it('P16a) P_r = 1 W', () => {
    close(pRad, 1, 0.01)
  })

  it('P16b) |E| = 55.1 mV/m at 500 m where the pattern is −3 dB (t = 0.5)', () => {
    const result = linkLadder({
      source: horn,
      patternDb: toDb(0.5),
      distanceM: 500,
      polarizationDeg: 0,
      receiver: null,
    })
    close(result.fieldRms * 1e3, 55.1, 0.05)
  })

  it('P17a) P_e = −45.36 dBm into the twin horn turned 25°', () => {
    // The printed figure needs the 8 dB return loss of the receiving horn
    // too, although the statement says the receiver is matched to it.
    const result = linkLadder({
      source: { kind: 'field', eRms: 0.078 },
      patternDb: 0,
      distanceM: 1,
      polarizationDeg: 25,
      receiver: {
        aperture: { kind: 'directivity', db: 17, frequencyHz: 10.5e9 },
        efficiency: 0.8,
        returnLossDb: 8,
      },
    })
    close(wattsToDbm(result.receivedW ?? Number.NaN), -45.36, 0.01)
    const polarized = result.steps.find((s) => s.id === 'polarized')
    close(
      polarized?.changeDb ?? Number.NaN,
      toDb(polarizationCoefficient(25)),
      1e-12,
    )
  })

  it('78 mV/m is the on-axis field of the same horn at 500 m', () => {
    close(distanceForField(pRad, fromDb(17), 1, 0.078), 500, 0.5)
  })
})

describe('June 2026 P9: 8.8 pW/m² at 11 GHz gives 1.4 pW at the terminals', () => {
  it('A_ef = 0.1872 m² and D = 35 dB', () => {
    const area = 1.4e-12 / (8.8e-12 * 0.85)
    close(area, 0.1872, 5e-5)
    close(toDb(directivityFromEffectiveArea(area, 11e9)), 35, 0.005)
    close(
      effectiveArea(directivityFromEffectiveArea(area, 11e9), 11e9),
      area,
      1e-15,
    )
  })
})

describe('plane wave in free space', () => {
  it('℘ = |E|²/(120π) and back', () => {
    close(powerDensityFromField(3), 9 / ETA0, 1e-15)
    close(fieldFromPowerDensity(powerDensityFromField(0.078)), 0.078, 1e-15)
  })
})
