import {
  abs,
  add,
  arg,
  complex,
  type Complex,
  div,
  mul,
  ONE,
  polar,
  sub,
} from '@/domain/lines/complex.ts'

/**
 * Lossless matching networks. Everything is normalized to the Z₀ of the
 * access line, so the target is always z = 1, the centre of the ρ-plane.
 * Steps run from the load toward the generator.
 */

export type MatchStep =
  /** A susceptance b in parallel. */
  | { readonly kind: 'shunt'; readonly b: number }
  /** A reactance x in series. */
  | { readonly kind: 'series'; readonly x: number }
  /** A line of `lengthWl` wavelengths and impedance `zc` (in units of Z₀). */
  | { readonly kind: 'line'; readonly lengthWl: number; readonly zc: number }

export type MatchNetwork =
  /** B at the load cancels B_L, then λ/4 transforms the real part. */
  | 'shunt-quarter'
  /** X at the load cancels X_L, then λ/4. */
  | 'series-quarter'
  /** λ/4 straight on the load, then B at its input. */
  | 'quarter-shunt'
  /** A line of Z₀ to a voltage maximum or minimum, then λ/4. */
  | 'line-quarter'
  /** A line of Z₀ to the circle g = 1, then a parallel element. */
  | 'line-shunt'
  /** A line of Z₀ to the circle r = 1, then a series element. */
  | 'line-series'
  /** Two lumped elements, the parallel one on the load. Needs g_L < 1. */
  | 'l-shunt-first'
  /** Two lumped elements, the series one on the load. Needs r_L < 1. */
  | 'l-series-first'

export interface MatchSolution {
  readonly steps: readonly MatchStep[]
}

/** `reactive`: no resistance to deliver power to. `region`: see the network. */
export type MatchDesign =
  | {
      readonly ok: true
      readonly solutions: readonly [MatchSolution, ...MatchSolution[]]
    }
  | { readonly ok: false; readonly reason: 'reactive' | 'region' }

export const reflection = (z: Complex): Complex =>
  Number.isFinite(z.re) && Number.isFinite(z.im)
    ? div(sub(z, ONE), add(z, ONE))
    : ONE

const impedance = (rho: Complex): Complex => div(add(ONE, rho), sub(ONE, rho))

/** Wavelengths of line that turn ρ clockwise from one phase to another. */
export function lineBetweenPhases(fromRad: number, toRad: number): number {
  const turn = 2 * Math.PI
  return ((((fromRad - toRad) % turn) + turn) % turn) / (2 * turn)
}

/** z after a step, or after the first `fraction` of it. */
export function applyStep(z: Complex, step: MatchStep, fraction = 1): Complex {
  switch (step.kind) {
    case 'shunt': {
      const y = div(ONE, z)
      return div(ONE, complex(y.re, y.im + step.b * fraction))
    }
    case 'series':
      return complex(z.re, z.im + step.x * fraction)
    case 'line': {
      const local = complex(z.re / step.zc, z.im / step.zc)
      const turned = mul(
        reflection(local),
        polar(1, -4 * Math.PI * step.lengthWl * fraction),
      )
      const out = impedance(turned)
      return complex(out.re * step.zc, out.im * step.zc)
    }
  }
}

/** z at the load and after every step. The last one should be 1. */
export function nodeImpedances(
  zL: Complex,
  steps: readonly MatchStep[],
): readonly Complex[] {
  const nodes = [zL]
  let z = zL
  for (const step of steps) {
    z = applyStep(z, step)
    nodes.push(z)
  }
  return nodes
}

/** The track of ρ through one step, for drawing. */
export function stepTrack(
  z: Complex,
  step: MatchStep,
  samples = 48,
): readonly Complex[] {
  return Array.from({ length: samples + 1 }, (_, i) =>
    reflection(applyStep(z, step, i / samples)),
  )
}

/** Return loss RL = −20 log|ρ| of a normalized impedance, dB. */
export const returnLossOf = (z: Complex): number =>
  -20 * Math.log10(abs(reflection(z)))

export function designMatch(network: MatchNetwork, zL: Complex): MatchDesign {
  if (!(zL.re > 1e-6)) {
    return { ok: false, reason: 'reactive' }
  }
  const yL = div(ONE, zL)
  const rhoL = reflection(zL)
  const mag = abs(rhoL)
  const phase = arg(rhoL)
  const quarter = (zc: number): MatchStep => ({
    kind: 'line',
    lengthWl: 0.25,
    zc,
  })
  const line = (toPhase: number): MatchStep => ({
    kind: 'line',
    lengthWl: lineBetweenPhases(phase, toPhase),
    zc: 1,
  })

  switch (network) {
    case 'shunt-quarter':
      return {
        ok: true,
        solutions: [
          {
            steps: [
              { kind: 'shunt', b: -yL.im },
              quarter(Math.sqrt(1 / yL.re)),
            ],
          },
        ],
      }
    case 'series-quarter':
      return {
        ok: true,
        solutions: [
          {
            steps: [{ kind: 'series', x: -zL.im }, quarter(Math.sqrt(zL.re))],
          },
        ],
      }
    case 'quarter-shunt':
      // Y_in = Z_L/Z₀'²: its real part has to be 1.
      return {
        ok: true,
        solutions: [
          {
            steps: [
              quarter(Math.sqrt(zL.re)),
              { kind: 'shunt', b: -zL.im / zL.re },
            ],
          },
        ],
      }
    case 'line-quarter': {
      const roe = (1 + mag) / (1 - mag)
      return {
        ok: true,
        solutions: [
          { steps: [line(0), quarter(Math.sqrt(roe))] },
          { steps: [line(Math.PI), quarter(1 / Math.sqrt(roe))] },
        ],
      }
    }
    case 'line-shunt': {
      // y₁ = 1 + jb₁ on the circle |ρ| = |ρ_L|.
      const b1 = (2 * mag) / Math.sqrt(1 - mag ** 2)
      const phi1 = Math.PI / 2 + Math.atan(b1 / 2)
      return {
        ok: true,
        solutions: [
          { steps: [line(-phi1), { kind: 'shunt', b: -b1 }] },
          { steps: [line(phi1), { kind: 'shunt', b: b1 }] },
        ],
      }
    }
    case 'line-series': {
      const x1 = (2 * mag) / Math.sqrt(1 - mag ** 2)
      const phi1 = Math.PI / 2 - Math.atan(x1 / 2)
      return {
        ok: true,
        solutions: [
          { steps: [line(-phi1), { kind: 'series', x: x1 }] },
          { steps: [line(phi1), { kind: 'series', x: -x1 }] },
        ],
      }
    }
    case 'l-shunt-first': {
      const root = yL.re * (1 - yL.re)
      if (root < 0) {
        return { ok: false, reason: 'region' }
      }
      const total = Math.sqrt(root)
      const make = (bt: number): MatchSolution => ({
        steps: [
          { kind: 'shunt', b: bt - yL.im },
          { kind: 'series', x: bt / (yL.re ** 2 + bt ** 2) },
        ],
      })
      return { ok: true, solutions: [make(total), make(-total)] }
    }
    case 'l-series-first': {
      const root = zL.re * (1 - zL.re)
      if (root < 0) {
        return { ok: false, reason: 'region' }
      }
      const total = Math.sqrt(root)
      const make = (xt: number): MatchSolution => ({
        steps: [
          { kind: 'series', x: xt - zL.im },
          { kind: 'shunt', b: xt / (zL.re ** 2 + xt ** 2) },
        ],
      })
      return { ok: true, solutions: [make(total), make(-total)] }
    }
  }
}

/**
 * Shortest stub that gives a normalized susceptance `b`, in wavelengths.
 * `zStub` is its characteristic impedance in units of the Z₀ behind `b`.
 * Shorted: y = −j cot(βd)/z_s. Open: y = j tan(βd)/z_s.
 */
export function stubLength(b: number, end: 'short' | 'open', zStub = 1) {
  const local = b * zStub
  const angle = end === 'short' ? Math.atan2(1, -local) : Math.atan(local)
  return (angle < 0 ? angle + Math.PI : angle) / (2 * Math.PI)
}

/**
 * The same hardware at `ratio` times the design frequency: electrical
 * lengths grow with f, a coil's x and a capacitor's b grow with f, and
 * their opposites fall with it.
 */
export function detune(step: MatchStep, ratio: number): MatchStep {
  switch (step.kind) {
    case 'line':
      return { ...step, lengthWl: step.lengthWl * ratio }
    case 'shunt':
      return { ...step, b: step.b >= 0 ? step.b * ratio : step.b / ratio }
    case 'series':
      return { ...step, x: step.x >= 0 ? step.x * ratio : step.x / ratio }
  }
}
