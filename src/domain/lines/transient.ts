/**
 * A DC step or a rectangular pulse on a resistive line, wave by wave. Here,
 * as in the course's transient problems, z runs from the generator (z = 0)
 * to the load (z = ℓ), and time is counted in one-way trips T = ℓ/v_p.
 */

export type TransientCircuit = {
  /** Open-circuit generator voltage, volts. */
  readonly vg: number
  readonly rg: number
  /** Load resistance; Infinity is an open circuit. */
  readonly rl: number
  readonly z0: number
  /** Attenuation over the whole line, nepers (αℓ). 0 for an ideal line. */
  readonly alphaLength: number
  /** Pulse duration in units of T; omit it for a DC step. */
  readonly pulseWidthT?: number
}

export type Wave = {
  /** 0 is the first wave the generator launches. */
  readonly index: number
  /** Toward the load (+) or back toward the generator (−). */
  readonly direction: 1 | -1
  /** Launch time in units of T. */
  readonly startT: number
  /** Voltage amplitude where the wave is launched. */
  readonly launchVoltage: number
}

export const reflection = (r: number, z0: number): number =>
  r === Number.POSITIVE_INFINITY ? 1 : (r - z0) / (r + z0)

export function rhoGenerator(circuit: TransientCircuit): number {
  return reflection(circuit.rg, circuit.z0)
}

export function rhoLoad(circuit: TransientCircuit): number {
  return reflection(circuit.rl, circuit.z0)
}

/** The first wave: before 2T the generator only sees Z₀. */
export function firstWave(circuit: TransientCircuit): number {
  return (circuit.vg * circuit.z0) / (circuit.z0 + circuit.rg)
}

/** The waves launched up to time `untilT`, each from one end of the line. */
export function waves(
  circuit: TransientCircuit,
  untilT: number,
): ReadonlyArray<Wave> {
  const rg = rhoGenerator(circuit)
  const rl = rhoLoad(circuit)
  const loss = Math.exp(-circuit.alphaLength)
  const out: Array<Wave> = []
  let amplitude = firstWave(circuit)
  for (let index = 0; index <= untilT; index += 1) {
    const direction = index % 2 === 0 ? 1 : -1
    out.push({ index, direction, startT: index, launchVoltage: amplitude })
    amplitude *= loss * (direction === 1 ? rl : rg)
  }
  return out
}

/** Where a wave is at a point: arrival time (T) and the loss it has taken. */
function reach(wave: Wave, zOverL: number) {
  const travelled = wave.direction === 1 ? zOverL : 1 - zOverL
  return { arrivalT: wave.startT + travelled, travelled }
}

export type LineSample = {
  readonly voltage: number
  readonly current: number
}

/**
 * Voltage and current at position z/ℓ and time t/T: every wave that has
 * reached the point and, for a pulse, has not yet passed it.
 */
export function sampleAt(
  circuit: TransientCircuit,
  zOverL: number,
  tOverT: number,
): LineSample {
  let voltage = 0
  let current = 0
  for (const wave of waves(circuit, Math.ceil(tOverT) + 1)) {
    const { arrivalT, travelled } = reach(wave, zOverL)
    const since = tOverT - arrivalT
    const present =
      since >= -1e-12 &&
      (circuit.pulseWidthT === undefined || since < circuit.pulseWidthT)
    if (!present) {
      continue
    }
    const v = wave.launchVoltage * Math.exp(-circuit.alphaLength * travelled)
    voltage += v
    current += (wave.direction * v) / circuit.z0
  }
  return { voltage, current }
}

/** A step on a lossless line has at most one moving edge. The two
 * terminal samples give the plateaus on either side, including at a bounce. */
export function stepSnapshot(circuit: TransientCircuit, tOverT: number) {
  const input = sampleAt(circuit, 0, tOverT)
  const load = sampleAt(circuit, 1, tOverT)
  const trip = Math.floor(tOverT)
  const fraction = tOverT - trip
  const forward = trip % 2 === 0
  const position = forward ? fraction : 1 - fraction
  return { input, load, position, forward }
}

/** Steady state of a DC step on an ideal line: the line disappears. */
export function steadyState(circuit: TransientCircuit): LineSample {
  if (circuit.rl === Number.POSITIVE_INFINITY) {
    return { voltage: circuit.vg, current: 0 }
  }
  const current = circuit.vg / (circuit.rg + circuit.rl)
  return { voltage: current * circuit.rl, current }
}

export type Plateau = {
  readonly fromT: number
  readonly toT: number
  readonly sample: LineSample
}

/**
 * The staircase at one point, interval by interval up to `untilT`: every
 * breakpoint is an arrival (and, for a pulse, a departure) of a wave.
 */
export function plateausAt(
  circuit: TransientCircuit,
  zOverL: number,
  untilT: number,
): ReadonlyArray<Plateau> {
  const edges = new Set<number>([0, untilT])
  for (const wave of waves(circuit, Math.ceil(untilT))) {
    const { arrivalT } = reach(wave, zOverL)
    edges.add(arrivalT)
    if (circuit.pulseWidthT !== undefined) {
      edges.add(arrivalT + circuit.pulseWidthT)
    }
  }
  const sorted = [...edges]
    .filter((t) => t >= 0 && t <= untilT)
    .sort((a, b) => a - b)
  const out: Array<Plateau> = []
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const fromT = sorted[index] ?? 0
    const toT = sorted[index + 1] ?? untilT
    if (toT - fromT < 1e-9) {
      continue
    }
    out.push({
      fromT,
      toT,
      sample: sampleAt(circuit, zOverL, (fromT + toT) / 2),
    })
  }
  return out
}
