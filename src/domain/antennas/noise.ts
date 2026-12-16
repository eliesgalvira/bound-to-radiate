import { fromDb } from '@/domain/antennas/decibels.ts'

/**
 * Thermal noise of a receiving chain. Every block is replaced by a noiseless
 * copy plus an equivalent temperature at its own input. Moving that
 * temperature back to the antenna divides it by all the gain in front of it,
 * and there it adds to the antenna temperature T_a (June 2026 P9).
 */

/** The solved problems take k = 1.38·10⁻²³ J/K and T₀ = 290 K. */
export const BOLTZMANN = 1.38e-23
export const T0 = 290

export const celsiusToKelvin = (celsius: number, zero = 273.15): number =>
  celsius + zero

/** N = k T B. */
export const noisePower = (temperatureK: number, bandwidthHz: number): number =>
  BOLTZMANN * temperatureK * bandwidthHz

/** T_eq = T₀ (F − 1) for an amplifier or receiver of noise figure F. */
export const figureTemperature = (figureDb: number): number =>
  T0 * (fromDb(figureDb) - 1)

/** T_eq = T_phys (L − 1) for a line or attenuator of loss L ≥ 1. */
export const lossTemperature = (loss: number, physicalK: number): number =>
  physicalK * (loss - 1)

/**
 * What a lossy antenna hands to its connector: η T_a from the sky plus
 * (1 − η) T_phys from its own resistance (T5 P17).
 */
export const terminalTemperature = (
  antennaK: number,
  efficiency: number,
  physicalK: number,
): number => efficiency * antennaK + (1 - efficiency) * physicalK

export type NoiseStageSpec =
  /** Ohmic losses of the antenna: a loss L = 1/η at temperature `physicalK`. */
  | {
      readonly id: string
      readonly kind: 'antenna-loss'
      readonly efficiency: number
      readonly physicalK: number
    }
  /** A cable or waveguide of `lossDb` at temperature `physicalK`. */
  | {
      readonly id: string
      readonly kind: 'line'
      readonly lossDb: number
      readonly physicalK: number
    }
  | {
      readonly id: string
      readonly kind: 'amplifier'
      readonly gainDb: number
      readonly figureDb: number
    }

export interface NoiseChainSpec {
  /** T_a, defined before the antenna's own losses. */
  readonly antennaTemperatureK: number
  readonly stages: readonly NoiseStageSpec[]
  /** Noise bandwidth, or null when the problem never needs it. */
  readonly bandwidthHz: number | null
  /** Signal a lossless antenna would deliver, W, or null if not given. */
  readonly signalW: number | null
}

/** Power gain of a stage, below 1 for the lossy ones. */
export function stageGain(stage: NoiseStageSpec): number {
  switch (stage.kind) {
    case 'antenna-loss':
      return stage.efficiency
    case 'line':
      return fromDb(-stage.lossDb)
    case 'amplifier':
      return fromDb(stage.gainDb)
  }
}

/** Equivalent noise temperature of a stage at its own input. */
export function stageTemperature(stage: NoiseStageSpec): number {
  switch (stage.kind) {
    case 'antenna-loss':
      return lossTemperature(1 / stage.efficiency, stage.physicalK)
    case 'line':
      return lossTemperature(fromDb(stage.lossDb), stage.physicalK)
    case 'amplifier':
      return figureTemperature(stage.figureDb)
  }
}

export interface NoiseStageRow {
  readonly id: string
  readonly kind: NoiseStageSpec['kind']
  readonly gain: number
  /** Product of the gains of every stage in front of this one. */
  readonly gainBefore: number
  /** Its own equivalent temperature, at its own input. */
  readonly ownK: number
  /** The same noise moved to the antenna: `ownK / gainBefore`. */
  readonly referredK: number
  /** T_eq of the chain cut right after this stage, at the antenna. */
  readonly equivalentAfterK: number
  /** T_a + `equivalentAfterK`. */
  readonly systemAfterK: number
  /** S/N at the output of this stage, or null without signal and bandwidth. */
  readonly signalToNoiseAfter: number | null
}

export interface NoiseChainResult {
  readonly rows: readonly NoiseStageRow[]
  /** T_eq of the whole chain at the antenna, and T_a + T_eq. */
  readonly equivalentK: number
  readonly systemK: number
  readonly totalGain: number
  /** k (T_a + T_eq) B at the antenna and at the output. Null without B. */
  readonly noiseInW: number | null
  readonly noiseOutW: number | null
  /** Signal at the output, and S/N there. Null if the data is missing. */
  readonly signalOutW: number | null
  readonly signalToNoise: number | null
}

export function noiseChain(spec: NoiseChainSpec): NoiseChainResult {
  const { antennaTemperatureK: ta, bandwidthHz, signalW } = spec
  const rows: NoiseStageRow[] = []
  let gainBefore = 1
  let equivalentK = 0
  for (const stage of spec.stages) {
    const ownK = stageTemperature(stage)
    const referredK = ownK / gainBefore
    equivalentK += referredK
    const systemAfterK = ta + equivalentK
    rows.push({
      id: stage.id,
      kind: stage.kind,
      gain: stageGain(stage),
      gainBefore,
      ownK,
      referredK,
      equivalentAfterK: equivalentK,
      systemAfterK,
      signalToNoiseAfter:
        signalW === null || bandwidthHz === null
          ? null
          : signalW / noisePower(systemAfterK, bandwidthHz),
    })
    gainBefore *= stageGain(stage)
  }
  const systemK = ta + equivalentK
  const noiseInW =
    bandwidthHz === null ? null : noisePower(systemK, bandwidthHz)
  return {
    rows,
    equivalentK,
    systemK,
    totalGain: gainBefore,
    noiseInW,
    noiseOutW: noiseInW === null ? null : noiseInW * gainBefore,
    signalOutW: signalW === null ? null : signalW * gainBefore,
    signalToNoise:
      signalW === null || noiseInW === null ? null : signalW / noiseInW,
  }
}

/**
 * How much worse S/N is after stage `toId` than after stage `fromId`. The
 * signal and kB cancel, so only the two system temperatures are left.
 */
export function signalToNoiseLoss(
  result: NoiseChainResult,
  fromId: string,
  toId: string,
): number {
  const from = result.rows.find((row) => row.id === fromId)
  const to = result.rows.find((row) => row.id === toId)
  if (from === undefined || to === undefined) {
    return Number.NaN
  }
  return to.systemAfterK / from.systemAfterK
}

/** The T_a that leaves `noiseOutW` at the output of the chain (T5 P15). */
export function antennaTemperatureForOutputNoise(
  noiseOutW: number,
  stages: readonly NoiseStageSpec[],
  bandwidthHz: number,
): number {
  const chain = noiseChain({
    antennaTemperatureK: 0,
    stages,
    bandwidthHz,
    signalW: null,
  })
  return (
    noiseOutW / (BOLTZMANN * bandwidthHz * chain.totalGain) - chain.equivalentK
  )
}

/**
 * Line loss L (as a ratio) for which the receiver is the fraction `share` of
 * T_eq in the chain antenna losses, line, receiver (June 2017 final, P15).
 * T_eq(L) = T_ant (1/η − 1) + T_line (L − 1)/η + T_rx L/η, and the receiver
 * term is T_rx L/η.
 */
export const lineLossForReceiverShare = (
  share: number,
  efficiency: number,
  antennaPhysicalK: number,
  linePhysicalK: number,
  receiverK: number,
): number =>
  (share * (antennaPhysicalK * (1 - efficiency) - linePhysicalK)) /
  (receiverK * (1 - share) - share * linePhysicalK)
