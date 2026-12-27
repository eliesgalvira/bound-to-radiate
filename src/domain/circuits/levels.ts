import { fromDb, toDb } from '@/domain/antennas/decibels.ts'

/**
 * Levels along a chain of amplifiers and cables. In decibels every stage is
 * one addition; heat has to be counted in watts, because a difference of two
 * levels is a ratio and never a power.
 */

/** dBµV of the rms voltage that carries `dbm` on a matched resistance. */
export const dbmToDbuv = (dbm: number, z0: number): number =>
  dbm + 90 + toDb(z0)

export const dbuvToDbm = (dbuv: number, z0: number): number =>
  dbuv - 90 - toDb(z0)

/** Loss in dB of `metres` of cable that loses `dbPerMetre`. */
export const cableLossDb = (dbPerMetre: number, metres: number): number =>
  dbPerMetre * metres

export interface ChainStage {
  readonly id: string
  /** Positive for an amplifier, negative for a cable or attenuator. */
  readonly gainDb: number
}

export interface ChainRow {
  readonly id: string
  readonly inW: number
  readonly outW: number
  readonly outDbm: number
  /** Power a passive stage turns into heat, W. Zero for an amplifier. */
  readonly heatW: number
}

export function levelChain(
  inputDbm: number,
  stages: readonly ChainStage[],
): readonly ChainRow[] {
  const rows: ChainRow[] = []
  let level = inputDbm
  for (const stage of stages) {
    const inW = fromDb(level - 30)
    level += stage.gainDb
    const outW = fromDb(level - 30)
    rows.push({
      id: stage.id,
      inW,
      outW,
      outDbm: level,
      heatW: Math.max(0, inW - outW),
    })
  }
  return rows
}
