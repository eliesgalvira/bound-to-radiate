import {
  abs2,
  add,
  arg,
  complex,
  type Complex,
  div,
  ONE,
  polar,
  scale,
  sub,
} from '@/domain/lines/complex.ts'
import { type Amplitude, powerFactor } from '@/domain/lines/sinusoidal.ts'

/**
 * The first problem of nearly every final: a generator V_g with an internal
 * resistance R_g drives a load, and the scope shows how late and how small
 * the load voltage is. V_g is taken as the phase reference.
 */

export type LoadTopology = 'series' | 'parallel'

export interface CircuitSpec {
  readonly vg: number
  readonly rg: number
  readonly topology: LoadTopology
  readonly r: number
  /** Reactance in ohms: positive for an inductor, negative for a capacitor. */
  readonly x: number
  readonly frequencyHz: number
  readonly amplitude: Amplitude
}

export interface CircuitSolution {
  readonly z: Complex
  readonly y: Complex
  readonly v: Complex
  readonly i: Complex
  /** τ = −φ/ω. Negative when the load voltage comes first. */
  readonly delayS: number
  readonly power: number
  /** What the generator would give a load Z = R_g. */
  readonly available: number
  /** C_d = P_L/P_av. */
  readonly mismatch: number
}

export function loadImpedance(
  topology: LoadTopology,
  r: number,
  x: number,
): Complex {
  return topology === 'series'
    ? complex(r, x)
    : div(ONE, complex(1 / r, -1 / x))
}

export function solveCircuit(spec: CircuitSpec): CircuitSolution {
  const z = loadImpedance(spec.topology, spec.r, spec.x)
  const y = div(ONE, z)
  const i = div(complex(spec.vg), add(complex(spec.rg), z))
  const v = sub(complex(spec.vg), scale(i, spec.rg))
  const k = powerFactor(spec.amplitude)
  const power = k * abs2(i) * z.re
  const available = (k * spec.vg ** 2) / (4 * spec.rg)
  return {
    z,
    y,
    v,
    i,
    delayS: -arg(v) / (2 * Math.PI * spec.frequencyHz),
    power,
    available,
    mismatch: power / available,
  }
}

/**
 * The load behind a scope reading. The divider gives V_g/V = 1 + R_g Y, so
 * the measured amplitude ratio and delay fix Y with one subtraction.
 */
export function admittanceFromScope(
  vg: number,
  vMagnitude: number,
  delayS: number,
  frequencyHz: number,
  rg: number,
): Complex {
  const v = polar(vMagnitude, -2 * Math.PI * frequencyHz * delayS)
  return scale(sub(div(complex(vg), v), ONE), 1 / rg)
}

export interface Component {
  readonly kind: 'L' | 'C'
  /** Henries or farads. */
  readonly value: number
}

/** The coil or capacitor with reactance `x` ohms at `frequencyHz`. */
export function componentFromReactance(
  x: number,
  frequencyHz: number,
): Component {
  const omega = 2 * Math.PI * frequencyHz
  return x >= 0
    ? { kind: 'L', value: x / omega }
    : { kind: 'C', value: 1 / (-x * omega) }
}

/** The coil or capacitor with susceptance `b` siemens at `frequencyHz`. */
export function componentFromSusceptance(
  b: number,
  frequencyHz: number,
): Component {
  const omega = 2 * Math.PI * frequencyHz
  return b >= 0
    ? { kind: 'C', value: b / omega }
    : { kind: 'L', value: 1 / (-b * omega) }
}

/** |V| of a power P on a load of admittance Y: P = k |V|² Re Y. */
export const voltageFromPower = (
  power: number,
  y: Complex,
  amplitude: Amplitude,
): number => Math.sqrt(power / (powerFactor(amplitude) * y.re))
