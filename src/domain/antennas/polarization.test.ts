import { describe, expect, it } from 'vitest'
import { toDb } from '@/domain/antennas/decibels.ts'
import {
  circularOntoLinearCoefficient,
  detectorDb,
  detectorInRange,
  detectorRatio,
  detectorVoltage,
  polarizationCoefficient,
  rotationFromCoefficientDeg,
} from '@/domain/antennas/polarization.ts'

const close = (actual: number, expected: number, tolerance: number) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance)
}

describe('antenna lab, polarization: the printed theoretical curve', () => {
  it.each([
    [0, 1],
    [30, 0.75],
    [45, 0.5],
    [60, 0.25],
    [90, 0],
  ])('C_p(%i°) = %f, as the curve of the answer sheet', (alpha, cp) => {
    close(polarizationCoefficient(alpha), cp, 1e-12)
    close(polarizationCoefficient(-alpha), cp, 1e-12)
  })
})

describe('antenna lab, preliminary study (no printed answers, κ = 31.7 mV/dB)', () => {
  it('1712 mV to 1700 mV is 12 mV, so 12/31.7 dB below the maximum', () => {
    const db = detectorDb(1700, 1712, 31.7)
    close(db, -12 / 31.7, 1e-12)
    const cp = detectorRatio(1700, 1712, 31.7)
    close(cp, 10 ** (-12 / 317), 1e-12)
    const alpha = rotationFromCoefficientDeg(cp)
    close(polarizationCoefficient(alpha), cp, 1e-12)
    close(detectorVoltage(1712, cp, 31.7), 1700, 1e-9)
  })

  it('1859 mV to 1629 mV is a pattern value of −230/31.7 dB', () => {
    close(detectorDb(1629, 1859, 31.7), -230 / 31.7, 1e-12)
  })

  it('the conversion only holds between 0.9 V and 1.9 V', () => {
    expect(detectorInRange(1712)).toBe(true)
    expect(detectorInRange(1629)).toBe(true)
    expect(detectorInRange(detectorVoltage(1712, 1e-4, 31.7))).toBe(false)
  })
})

describe('T5 P12c: a linear antenna and a circular wave', () => {
  it('C_p = −3 dB', () => {
    close(toDb(circularOntoLinearCoefficient()), -3, 0.02)
  })
})
