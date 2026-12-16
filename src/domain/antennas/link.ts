import { fromDb, toDb } from '@/domain/antennas/decibels.ts'
import { polarizationCoefficient } from '@/domain/antennas/polarization.ts'

/**
 * From the generator to the field in the air and back into a receiver.
 * Fields and currents are rms, as in the solved problems, so the power
 * density of a plane wave is ℘ = |E|²/η₀ with η₀ = 120π Ω.
 */

export const ETA0 = 120 * Math.PI

/** The solved problems take c = 3·10⁸ m/s. */
export const LIGHT_SPEED = 3e8

export const wavelength = (frequencyHz: number): number =>
  LIGHT_SPEED / frequencyHz

/** ℘ = |E|²/(120π), E rms. */
export const powerDensityFromField = (eRms: number): number => eRms ** 2 / ETA0

/** |E| = √(120π ℘), rms. */
export const fieldFromPowerDensity = (wPerM2: number): number =>
  Math.sqrt(wPerM2 * ETA0)

/** |ρ| of a real load R on a line Z₀. */
export const reflectionMagnitude = (r: number, z0: number): number =>
  Math.abs(r - z0) / (r + z0)

/** RL = −20 log|ρ|. */
export const returnLossDb = (rhoMagnitude: number): number =>
  -20 * Math.log10(rhoMagnitude)

/** |ρ|² from a return loss in dB. `null` means matched, nothing comes back. */
export const reflectedFraction = (returnLoss: number | null): number =>
  returnLoss === null ? 0 : fromDb(-returnLoss)

/**
 * P_r = P_max (1 − |ρ|²) η: what the generator could give, minus what the
 * mismatch sends back, minus what the antenna turns into heat (T5 P7e, P16).
 */
export const radiatedPower = (
  pAvailable: number,
  returnLoss: number | null,
  efficiency: number,
): number => pAvailable * (1 - reflectedFraction(returnLoss)) * efficiency

/**
 * ℘ = P_r D t/(4πr²): the isotropic density P_r/(4πr²) times how much the
 * antenna favours that direction.
 */
export const powerDensity = (
  pRadiated: number,
  directivity: number,
  distance: number,
  t = 1,
): number => (pRadiated * directivity * t) / (4 * Math.PI * distance ** 2)

/** The same relation read backwards: P_r = 4πr² ℘/D(θ, φ) (T5 P12b, P14). */
export const radiatedPowerFromDensity = (
  wPerM2: number,
  directivityToward: number,
  distance: number,
): number => (4 * Math.PI * distance ** 2 * wPerM2) / directivityToward

/** Distance at which the field falls to `eRms` in a direction of pattern t. */
export const distanceForField = (
  pRadiated: number,
  directivity: number,
  t: number,
  eRms: number,
): number =>
  Math.sqrt((pRadiated * directivity * t * ETA0) / (4 * Math.PI)) / eRms

/** A_ef = λ²D/(4π) (June 2026 P9). */
export const effectiveArea = (
  directivity: number,
  frequencyHz: number,
): number => (wavelength(frequencyHz) ** 2 * directivity) / (4 * Math.PI)

/** D = 4π A_ef/λ². */
export const directivityFromEffectiveArea = (
  areaM2: number,
  frequencyHz: number,
): number => (4 * Math.PI * areaM2) / wavelength(frequencyHz) ** 2

export type LinkSource =
  | {
      readonly kind: 'generator'
      /** Available power of the generator, W. */
      readonly pAvailableW: number
      /** Return loss of the transmitting antenna in dB, or null if matched. */
      readonly returnLossDb: number | null
      readonly efficiency: number
      readonly directivityDb: number
    }
  /** The product P_r D is given directly (PIRE in the collection). */
  | { readonly kind: 'eirp'; readonly eirpDbw: number }
  /** The wave at the receiver is given by its rms field, V/m. */
  | { readonly kind: 'field'; readonly eRms: number }
  /** The wave at the receiver is given by its power density, W/m². */
  | { readonly kind: 'density'; readonly wPerM2: number }

export interface LinkReceiver {
  readonly aperture:
    | { readonly kind: 'area'; readonly m2: number }
    | {
        readonly kind: 'directivity'
        readonly db: number
        readonly frequencyHz: number
      }
  readonly efficiency: number
  /** Return loss of the receiving antenna in dB, or null if matched. */
  readonly returnLossDb: number | null
}

export interface LinkSpec {
  readonly source: LinkSource
  /** 10 log t toward the receiver, 0 on the maximum and negative off it. */
  readonly patternDb: number
  readonly distanceM: number
  /** Rotation between two linear polarizations, degrees. */
  readonly polarizationDeg: number
  readonly receiver: LinkReceiver | null
}

export type LinkStepId =
  | 'available'
  | 'delivered'
  | 'radiated'
  | 'eirp'
  | 'toward'
  | 'density'
  | 'captured'
  | 'polarized'
  | 'ohmic'
  | 'received'

export interface LinkStep {
  readonly id: LinkStepId
  /** W, or W/m² on the `density` step. */
  readonly value: number
  /** 10 log of `value`: dBW, or dBW/m² on the `density` step. */
  readonly levelDb: number
  readonly unit: 'dBW' | 'dBW/m2'
  /** What this step adds in dB. Null on the first rung. */
  readonly changeDb: number | null
}

export interface LinkResult {
  readonly steps: readonly LinkStep[]
  /** Power density and rms field at the receiver. */
  readonly densityWm2: number
  readonly fieldRms: number
  /** Power into the receiver, or null when the spec has no receiver. */
  readonly receivedW: number | null
}

/**
 * The link as a ladder of levels. Each rung multiplies the one before by a
 * single factor, so in dB each rung is one addition:
 * available → delivered (1 − |ρ|²) → radiated (η) → eirp (D) → toward (t)
 * → density (1/4πr²) → captured (A_ef) → polarized (cos²α) → ohmic (η of the
 * receiver) → received (1 − |ρ|² of the receiver).
 */
export function linkLadder(spec: LinkSpec): LinkResult {
  const steps: LinkStep[] = []
  const push = (
    id: LinkStepId,
    value: number,
    unit: LinkStep['unit'],
    changeDb: number | null,
  ) => {
    steps.push({ id, value, levelDb: toDb(value), unit, changeDb })
  }

  const spreading = 1 / (4 * Math.PI * spec.distanceM ** 2)
  const t = fromDb(spec.patternDb)
  let density: number

  switch (spec.source.kind) {
    case 'generator': {
      const { pAvailableW, returnLossDb: rl, efficiency } = spec.source
      const delivered = pAvailableW * (1 - reflectedFraction(rl))
      const radiated = delivered * efficiency
      const eirp = radiated * fromDb(spec.source.directivityDb)
      push('available', pAvailableW, 'dBW', null)
      push('delivered', delivered, 'dBW', toDb(delivered / pAvailableW))
      push('radiated', radiated, 'dBW', toDb(efficiency))
      push('eirp', eirp, 'dBW', spec.source.directivityDb)
      push('toward', eirp * t, 'dBW', spec.patternDb)
      density = eirp * t * spreading
      push('density', density, 'dBW/m2', toDb(spreading))
      break
    }
    case 'eirp': {
      const eirp = fromDb(spec.source.eirpDbw)
      push('eirp', eirp, 'dBW', null)
      push('toward', eirp * t, 'dBW', spec.patternDb)
      density = eirp * t * spreading
      push('density', density, 'dBW/m2', toDb(spreading))
      break
    }
    case 'field':
      density = powerDensityFromField(spec.source.eRms)
      push('density', density, 'dBW/m2', null)
      break
    case 'density':
      density = spec.source.wPerM2
      push('density', density, 'dBW/m2', null)
      break
  }

  let receivedW: number | null = null
  if (spec.receiver !== null) {
    const { aperture, efficiency, returnLossDb: rl } = spec.receiver
    const area =
      aperture.kind === 'area'
        ? aperture.m2
        : effectiveArea(fromDb(aperture.db), aperture.frequencyHz)
    const cp = polarizationCoefficient(spec.polarizationDeg)
    const mismatch = 1 - reflectedFraction(rl)
    const captured = density * area
    const polarized = captured * cp
    const ohmic = polarized * efficiency
    receivedW = ohmic * mismatch
    push('captured', captured, 'dBW', toDb(area))
    push('polarized', polarized, 'dBW', toDb(cp))
    push('ohmic', ohmic, 'dBW', toDb(efficiency))
    push('received', receivedW, 'dBW', toDb(mismatch))
  }

  return {
    steps,
    densityWm2: density,
    fieldRms: fieldFromPowerDensity(density),
    receivedW,
  }
}

/** θ is counted from the z axis and elevation from the XY plane. */
export const thetaFromElevationDeg = (elevationDeg: number): number =>
  90 - elevationDeg

/**
 * |E| = √(30 P_r D t)/r, rms. The 30 is 120π/4π: the density P_r D t/(4πr²)
 * turned into a field with ℘ = |E|²/(120π) (June 2017 final, P19).
 */
export const fieldAtDistance = (
  pRadiated: number,
  directivity: number,
  t: number,
  distance: number,
): number => Math.sqrt(30 * pRadiated * directivity * t) / distance

/**
 * Monostatic radar: the echo of a target of cross section σ at distance r is
 * P_r D² λ² σ / ((4π)³ r⁴), with the same antenna both ways (June 2017
 * final, P20).
 */
export const radarEcho = (
  pRadiated: number,
  directivity: number,
  frequencyHz: number,
  crossSectionM2: number,
  distance: number,
): number =>
  (pRadiated *
    directivity ** 2 *
    wavelength(frequencyHz) ** 2 *
    crossSectionM2) /
  ((4 * Math.PI) ** 3 * distance ** 4)

/** The distance at which that echo falls to `sMinW`. */
export const radarRange = (
  pRadiated: number,
  directivity: number,
  frequencyHz: number,
  crossSectionM2: number,
  sMinW: number,
): number =>
  ((pRadiated *
    directivity ** 2 *
    wavelength(frequencyHz) ** 2 *
    crossSectionM2) /
    ((4 * Math.PI) ** 3 * sMinW)) **
  0.25
