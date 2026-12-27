import { ETA0, LIGHT_SPEED } from '@/domain/antennas/link.ts'
import { type Complex, polar } from '@/domain/lines/complex.ts'

/**
 * Hollow or filled rectangular guide, a along x and b along y. Fields are
 * rms, so the TE₁₀ power is |E|² ab/(2 Z_TE).
 */

export interface GuideSpec {
  readonly aM: number
  readonly bM: number
  readonly epsilonR: number
}

/** f_c = (c/2√ε_r) √((m/a)² + (n/b)²). */
export const cutoff = (guide: GuideSpec, m: number, n: number): number =>
  (LIGHT_SPEED / (2 * Math.sqrt(guide.epsilonR))) *
  Math.hypot(m / guide.aM, n / guide.bM)

export interface ModeGroup {
  readonly m: number
  readonly n: number
  readonly cutoffHz: number
  /** TM needs both indices; with both, TE and TM share the cutoff. */
  readonly families: readonly ('TE' | 'TM')[]
}

function modesUpTo(
  guide: GuideSpec,
  mMax: number,
  nMax: number,
): readonly ModeGroup[] {
  const groups: ModeGroup[] = []
  for (let m = 0; m <= mMax; m += 1) {
    for (let n = 0; n <= nMax; n += 1) {
      if (m + n > 0) {
        groups.push({
          m,
          n,
          cutoffHz: cutoff(guide, m, n),
          families: m > 0 && n > 0 ? ['TE', 'TM'] : ['TE'],
        })
      }
    }
  }
  return groups.sort((p, q) => p.cutoffHz - q.cutoffHz || p.n - q.n)
}

/** The first `count` index pairs in order of cutoff frequency. */
export const modes = (guide: GuideSpec, count = 8): readonly ModeGroup[] =>
  modesUpTo(guide, count, count).slice(0, count)

/** Every index pair that propagates at a frequency, lowest cutoff first. */
export function propagatingModes(
  guide: GuideSpec,
  frequencyHz: number,
): readonly ModeGroup[] {
  // Half wavelengths of the filling per metre, so a side of length s fits s·k.
  const perMetre = (2 * frequencyHz * Math.sqrt(guide.epsilonR)) / LIGHT_SPEED
  return modesUpTo(
    guide,
    Math.ceil(perMetre * guide.aM),
    Math.ceil(perMetre * guide.bM),
  ).filter((mode) => mode.cutoffHz < frequencyHz)
}

/** From the first cutoff to the second, or null if two modes share the first. */
export function singleModeBand(
  guide: GuideSpec,
): readonly [number, number] | null {
  const [first, second] = modes(guide, 3)
  return first === undefined ||
    second === undefined ||
    second.cutoffHz - first.cutoffHz < 1e-9 * first.cutoffHz
    ? null
    : [first.cutoffHz, second.cutoffHz]
}

export type Propagation =
  | {
      readonly propagates: true
      /** Dispersion factor √(1 − (f_c/f)²). */
      readonly fd: number
      /** Wavelength of a plane wave in the filling. */
      readonly lambda: number
      readonly lambdaG: number
      readonly beta: number
      readonly vPhase: number
      readonly vGroup: number
      readonly zTe: number
      readonly zTm: number
    }
  | {
      readonly propagates: false
      readonly lambda: number
      /** The field falls as e^{−αz}, Np/m. Zero at the cutoff itself. */
      readonly alpha: number
    }

export function propagation(
  frequencyHz: number,
  cutoffHz: number,
  epsilonR: number,
): Propagation {
  const v = LIGHT_SPEED / Math.sqrt(epsilonR)
  const lambda = v / frequencyHz
  const k = (2 * Math.PI) / lambda
  const square = 1 - (cutoffHz / frequencyHz) ** 2
  // At the cutoff itself nothing travels and nothing fades: α = β = 0.
  if (square < 1e-9) {
    const alpha = square > -1e-9 ? 0 : k * Math.sqrt(-square)
    return { propagates: false, lambda, alpha }
  }
  const fd = Math.sqrt(square)
  const eta = ETA0 / Math.sqrt(epsilonR)
  return {
    propagates: true,
    fd,
    lambda,
    lambdaG: lambda / fd,
    beta: k * fd,
    vPhase: v / fd,
    vGroup: v * fd,
    zTe: eta / fd,
    zTm: eta * fd,
  }
}

/** f from the TE₁₀ guide wavelength: 1/λ² = 1/λ_g² + 1/(2a)². */
export const frequencyFromGuideWavelength = (
  lambdaG: number,
  guide: GuideSpec,
): number =>
  (LIGHT_SPEED / Math.sqrt(guide.epsilonR)) *
  Math.hypot(1 / lambdaG, 1 / (2 * guide.aM))

/** ε_r of the filling from the TE₁₀ guide wavelength at a known frequency. */
export const permittivityFromGuideWavelength = (
  lambdaG: number,
  frequencyHz: number,
  aM: number,
): number =>
  (LIGHT_SPEED / frequencyHz) ** 2 * (1 / lambdaG ** 2 + 1 / (2 * aM) ** 2)

/** TE₁₀ power of a travelling wave of rms amplitude E at the centre. */
export const powerFromField = (
  eRms: number,
  guide: GuideSpec,
  zTe: number,
): number => (eRms ** 2 * guide.aM * guide.bM) / (2 * zTe)

export const fieldFromPower = (
  power: number,
  guide: GuideSpec,
  zTe: number,
): number => Math.sqrt((2 * zTe * power) / (guide.aM * guide.bM))

/**
 * ρ_L from a slotted line. At a field minimum ρ = −|ρ|; undoing the line of
 * length `d` between that minimum and the load turns it by +4πd/λ_g.
 */
export function reflectionFromMinimum(
  roe: number,
  d: number,
  lambdaG: number,
): Complex {
  return polar((roe - 1) / (roe + 1), (4 * Math.PI * d) / lambdaG - Math.PI)
}

/** Surface resistance of a good conductor, √(πfμ₀/σ). */
export const surfaceResistance = (frequencyHz: number, sigma: number) =>
  Math.sqrt((Math.PI * frequencyHz * 4e-7 * Math.PI) / sigma)

/** TE₁₀ attenuation by the walls, Np/m. */
export function wallAttenuation(
  frequencyHz: number,
  guide: GuideSpec,
  sigma: number,
): number {
  const p = propagation(frequencyHz, cutoff(guide, 1, 0), guide.epsilonR)
  if (!p.propagates) {
    return Number.POSITIVE_INFINITY
  }
  const eta = ETA0 / Math.sqrt(guide.epsilonR)
  const { aM: a, bM: b } = guide
  return (
    (surfaceResistance(frequencyHz, sigma) / (b * eta * p.fd)) *
    (1 + ((2 * b) / a) * (p.lambda / (2 * a)) ** 2)
  )
}
