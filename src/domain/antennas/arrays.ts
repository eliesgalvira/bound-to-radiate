import { directivityFromPattern } from '@/domain/antennas/patterns.ts'

/**
 * N equal elements in a row, d wavelengths apart, each fed δ behind the one
 * before. Seen from an angle ψ off the axis, neighbours arrive
 * 2πd cosψ + δ apart in phase.
 */
export interface ArraySpec {
  readonly n: number
  readonly spacingWl: number
  readonly phaseRad: number
}

/** Normalized power pattern of the array factor, 1 when all arrive in phase. */
export function arrayFactor(array: ArraySpec, psiRad: number): number {
  const step = 2 * Math.PI * array.spacingWl * Math.cos(psiRad) + array.phaseRad
  let re = 0
  let im = 0
  for (let i = 0; i < array.n; i += 1) {
    re += Math.cos(i * step)
    im += Math.sin(i * step)
  }
  return (re ** 2 + im ** 2) / array.n ** 2
}

/** Peak of the pattern over real directions; below 1 if none is in phase. */
export function arrayPeak(array: ArraySpec): number {
  let peak = 0
  for (let i = 0; i <= 1800; i += 1) {
    peak = Math.max(peak, arrayFactor(array, (i * Math.PI) / 1800))
  }
  return peak
}

/** Directivity for isotropic elements, by integration. */
export function arrayDirectivity(array: ArraySpec): number {
  const peak = arrayPeak(array)
  return directivityFromPattern(
    (theta) => arrayFactor(array, theta) / peak,
    180,
  )
}
