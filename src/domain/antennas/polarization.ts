import { fromDb, toDb } from '@/domain/antennas/decibels.ts'

/**
 * Polarization mismatch and the logarithmic detector of the antenna lab.
 * C_p = P/P_max is the fraction of the power a receiving antenna keeps when
 * its polarization is not lined up with the incoming field.
 */

const RAD = Math.PI / 180

/**
 * Two linearly polarized antennas turned α apart. The receiver only picks up
 * the projection E cosα of the field, and power goes with the square.
 */
export const polarizationCoefficient = (alphaDeg: number): number => {
  const cp = Math.cos(alphaDeg * RAD) ** 2
  // cos 90° leaves 6e-17 in floating point; crossed antennas share nothing.
  return cp < 1e-30 ? 0 : cp
}

/** The rotation that gives a coefficient, in degrees between 0 and 90. */
export const rotationFromCoefficientDeg = (cp: number): number =>
  Math.acos(Math.sqrt(cp)) / RAD

/**
 * A circularly polarized wave on a linear antenna. The field turns at a
 * steady rate, so the antenna sees every α for the same share of the time
 * and keeps the average of cos²α over a turn, one half (T5 P12c, −3 dB).
 */
export function circularOntoLinearCoefficient(steps = 360): number {
  let sum = 0
  for (let i = 0; i < steps; i += 1) {
    sum += polarizationCoefficient(((i + 0.5) * 360) / steps)
  }
  return sum / steps
}

/** The detector reading is only trusted between these two voltages (mV). */
export const DETECTOR_RANGE_MV = { min: 900, max: 1900 } as const

export const detectorInRange = (mv: number): boolean =>
  mv >= DETECTOR_RANGE_MV.min && mv <= DETECTOR_RANGE_MV.max

/**
 * V₁ − V₂ ≈ κ 10 log(P₁/P₂), with κ in mV per dB. Returns 10 log(P₁/P₂):
 * every κ millivolts of difference is one decibel.
 */
export const detectorDb = (
  v1Mv: number,
  v2Mv: number,
  kappaMvPerDb: number,
): number => (v1Mv - v2Mv) / kappaMvPerDb

/** P₁/P₂ from two detector readings. */
export const detectorRatio = (
  v1Mv: number,
  v2Mv: number,
  kappaMvPerDb: number,
): number => fromDb(detectorDb(v1Mv, v2Mv, kappaMvPerDb))

/** The reading for a power ratio P/P_ref, given the reading at P_ref. */
export const detectorVoltage = (
  vRefMv: number,
  ratio: number,
  kappaMvPerDb: number,
): number => vRefMv + kappaMvPerDb * toDb(ratio)
