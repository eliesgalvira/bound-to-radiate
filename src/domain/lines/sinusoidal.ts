import {
  abs,
  abs2,
  add,
  arg,
  complex,
  type Complex,
  div,
  exp,
  isFiniteComplex,
  mul,
  ONE,
  polar,
  scale,
  sub,
} from '@/domain/lines/complex.ts'

/**
 * Sinusoidal steady state on a uniform line, in the course's convention:
 * the load sits at z = 0 and the generator at z = −ℓ. Positions here are the
 * distance d = −z walked from the load toward the generator, in wavelengths,
 * so ρ(d) = ρ_L e^{−2γd} turns clockwise by 720° for every wavelength.
 */

/** Peak or rms phasors. Only the power formulas care: P = k |V|²/Z₀. */
export type Amplitude = 'peak' | 'rms'

export const powerFactor = (amplitude: Amplitude): number =>
  amplitude === 'peak' ? 0.5 : 1

export const NEPER_TO_DB = 20 / Math.LN10

/** ρ = (Z − Z₀)/(Z + Z₀). An infinite Z is an open circuit, ρ = 1. */
export function reflectionFromImpedance(z: Complex, z0: number): Complex {
  if (!isFiniteComplex(z)) {
    return ONE
  }
  return div(sub(z, complex(z0)), add(z, complex(z0)))
}

/** Z = Z₀ (1 + ρ)/(1 − ρ). At ρ = 1 the impedance is infinite. */
export function impedanceFromReflection(rho: Complex, z0: number): Complex {
  return scale(div(add(ONE, rho), sub(ONE, rho)), z0)
}

/** e^{−2γd} with γd = αd + j2πd, d in wavelengths and α in Np per wavelength. */
export function roundTrip(dWl: number, alphaPerWl: number): Complex {
  return exp(complex(-2 * alphaPerWl * dWl, -4 * Math.PI * dWl))
}

/** ρ at a distance d from the load toward the generator. */
export function reflectionAt(
  rhoL: Complex,
  dWl: number,
  alphaPerWl = 0,
): Complex {
  return mul(rhoL, roundTrip(dWl, alphaPerWl))
}

/** The load reflection that turns into ρ_e after a line of length ℓ. */
export function loadFromInput(
  rhoE: Complex,
  lengthWl: number,
  alphaPerWl = 0,
): Complex {
  return mul(
    rhoE,
    exp(complex(2 * alphaPerWl * lengthWl, 4 * Math.PI * lengthWl)),
  )
}

/** Standing-wave ratio (ROE). Infinite for total reflection. */
export function standingWaveRatio(rhoMagnitude: number): number {
  if (rhoMagnitude >= 1) {
    return Number.POSITIVE_INFINITY
  }
  return (1 + rhoMagnitude) / (1 - rhoMagnitude)
}

export type Extrema = {
  /** Distances from the load (wavelengths) where the phase of ρ is 0. */
  readonly maxima: ReadonlyArray<number>
  /** Distances from the load (wavelengths) where the phase of ρ is π. */
  readonly minima: ReadonlyArray<number>
}

const positiveMod = (value: number, modulus: number): number =>
  ((value % modulus) + modulus) % modulus

/**
 * Voltage maxima and minima on a line of length ℓ: the points where ρ(d)
 * crosses the positive real axis (|V| max, Z max) or the negative one
 * (|V| min, Z min). They sit every λ/2, and a minimum is λ/4 from a maximum.
 */
export function extremaPositions(rhoL: Complex, lengthWl: number): Extrema {
  if (abs(rhoL) < 1e-12) {
    return { maxima: [], minima: [] }
  }
  const phase = arg(rhoL)
  const firstMax = positiveMod(phase, 2 * Math.PI) / (4 * Math.PI)
  const firstMin = positiveMod(phase - Math.PI, 2 * Math.PI) / (4 * Math.PI)
  const walk = (first: number) => {
    const out: Array<number> = []
    for (let d = first; d <= lengthWl + 1e-9; d += 0.5) {
      out.push(d)
    }
    return out
  }
  return { maxima: walk(firstMax), minima: walk(firstMin) }
}

export type LineCircuit = {
  /** Characteristic impedance, real. */
  readonly z0: number
  readonly zLoad: Complex
  readonly lengthWl: number
  /** Attenuation in nepers per wavelength (0 for an ideal line). */
  readonly alphaPerWl: number
  /** Open-circuit generator voltage phasor. */
  readonly vg: Complex
  readonly zg: Complex
  readonly amplitude: Amplitude
}

export type LineSolution = {
  readonly circuit: LineCircuit
  readonly rhoL: Complex
  readonly rhoE: Complex
  readonly rhoG: Complex
  readonly zIn: Complex
  /** 1/(1 − ρ_g ρ_e): every round trip the generator sends back, summed. */
  readonly bounceFactor: Complex
  /** V_g Z₀/(Z₀ + Z_g), the first wave alone. Right only if ρ_g ρ_e = 0. */
  readonly singlePassVePlus: Complex
  readonly vePlus: Complex
  readonly veMinus: Complex
  readonly vIn: Complex
  readonly iIn: Complex
  readonly vlPlus: Complex
  readonly vlMinus: Complex
  readonly vLoad: Complex
  readonly iLoad: Complex
  readonly vswrLoad: number
  readonly vswrIn: number
  /** Z₀·ROE and Z₀/ROE, from |ρ_L|. On a lossy line they drift along it. */
  readonly zMax: number
  readonly zMin: number
  readonly power: {
    /** Incident and reflected power at the input and at the load. */
    readonly incidentIn: number
    readonly reflectedIn: number
    readonly incidentLoad: number
    readonly reflectedLoad: number
    /** Power that enters the line at the input. */
    readonly input: number
    readonly load: number
    /** Power the line turns into heat: input minus load. */
    readonly line: number
    /** |V_g|²/(4 R_g) in rms terms, the most the generator can give. */
    readonly available: number
  }
}

/** Incident-wave voltage V⁺(d) at distance d from the load. */
function incidentAt(vlPlus: Complex, dWl: number, alphaPerWl: number) {
  return mul(vlPlus, exp(complex(alphaPerWl * dWl, 2 * Math.PI * dWl)))
}

export function solveLine(circuit: LineCircuit): LineSolution {
  const { z0, zLoad, lengthWl, alphaPerWl, vg, zg, amplitude } = circuit
  const rhoL = reflectionFromImpedance(zLoad, z0)
  const rhoE = reflectionAt(rhoL, lengthWl, alphaPerWl)
  const rhoG = reflectionFromImpedance(zg, z0)
  const zIn = impedanceFromReflection(rhoE, z0)
  const singlePassVePlus = scale(div(vg, add(complex(z0), zg)), z0)
  const bounceFactor = div(ONE, sub(ONE, mul(rhoG, rhoE)))
  const vePlus = mul(singlePassVePlus, bounceFactor)
  const veMinus = mul(rhoE, vePlus)
  const vIn = add(vePlus, veMinus)
  const iIn = scale(sub(vePlus, veMinus), 1 / z0)
  const vlPlus = mul(
    vePlus,
    exp(complex(-alphaPerWl * lengthWl, -2 * Math.PI * lengthWl)),
  )
  const vlMinus = mul(rhoL, vlPlus)
  const vLoad = add(vlPlus, vlMinus)
  const iLoad = scale(sub(vlPlus, vlMinus), 1 / z0)
  const k = powerFactor(amplitude)
  const incidentIn = (k * abs2(vePlus)) / z0
  const reflectedIn = incidentIn * abs2(rhoE)
  const incidentLoad = (k * abs2(vlPlus)) / z0
  const reflectedLoad = incidentLoad * abs2(rhoL)
  const input = incidentIn - reflectedIn
  const load = incidentLoad - reflectedLoad
  const vswrLoad = standingWaveRatio(abs(rhoL))
  return {
    circuit,
    rhoL,
    rhoE,
    rhoG,
    zIn,
    bounceFactor,
    singlePassVePlus,
    vePlus,
    veMinus,
    vIn,
    iIn,
    vlPlus,
    vlMinus,
    vLoad,
    iLoad,
    vswrLoad,
    vswrIn: standingWaveRatio(abs(rhoE)),
    zMax: z0 * vswrLoad,
    zMin: z0 / vswrLoad,
    power: {
      incidentIn,
      reflectedIn,
      incidentLoad,
      reflectedLoad,
      input,
      load,
      line: input - load,
      available: (k * abs2(vg)) / (4 * zg.re),
    },
  }
}

export type LinePoint = {
  readonly dWl: number
  readonly rho: Complex
  readonly vPlus: Complex
  readonly vMinus: Complex
  readonly v: Complex
  readonly i: Complex
  readonly z: Complex
}

/** Everything at one point of the line, d wavelengths from the load. */
export function pointAt(solution: LineSolution, dWl: number): LinePoint {
  const { z0, alphaPerWl } = solution.circuit
  const rho = reflectionAt(solution.rhoL, dWl, alphaPerWl)
  const vPlus = incidentAt(solution.vlPlus, dWl, alphaPerWl)
  const vMinus = mul(rho, vPlus)
  return {
    dWl,
    rho,
    vPlus,
    vMinus,
    v: add(vPlus, vMinus),
    i: scale(sub(vPlus, vMinus), 1 / z0),
    z: impedanceFromReflection(rho, z0),
  }
}

/** |V(d)| sampled from the load (d = 0) to the input (d = ℓ). */
export function envelope(
  solution: LineSolution,
  samples: number,
): ReadonlyArray<LinePoint> {
  const { lengthWl } = solution.circuit
  return Array.from({ length: samples + 1 }, (_, index) =>
    pointAt(solution, (lengthWl * index) / samples),
  )
}

/** Instantaneous v(d, t) = Re{V(d) e^{jωt}} for an animation phase ωt. */
export function instantaneous(v: Complex, omegaT: number): number {
  return mul(v, polar(1, omegaT)).re
}
