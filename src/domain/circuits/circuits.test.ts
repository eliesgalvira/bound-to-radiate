import { describe, expect, it } from 'vitest'
import { abs } from '@/domain/lines/complex.ts'
import { dbmToDbuv, dbuvToDbm, levelChain } from './levels.ts'
import {
  admittanceFromScope,
  type CircuitSpec,
  componentFromReactance,
  componentFromSusceptance,
  solveCircuit,
  voltageFromPower,
} from './phasors.ts'

const SPEC: CircuitSpec = {
  vg: 8,
  rg: 75,
  topology: 'parallel',
  r: 150,
  x: -120,
  frequencyHz: 40e6,
  amplitude: 'peak',
}

describe('the phasor circuit', () => {
  it('delivers half of V_g in phase to a load equal to R_g', () => {
    const s = solveCircuit({ ...SPEC, topology: 'series', r: 75, x: 0 })
    expect(s.v.re).toBeCloseTo(4, 12)
    expect(s.v.im).toBeCloseTo(0, 12)
    expect(s.delayS).toBeCloseTo(0, 15)
    expect(s.mismatch).toBeCloseTo(1, 12)
    expect(s.available).toBeCloseTo(64 / (8 * 75), 12)
  })

  it('delays the load voltage with a capacitor and advances it with a coil', () => {
    expect(solveCircuit(SPEC).delayS).toBeGreaterThan(0)
    expect(solveCircuit({ ...SPEC, x: 120 }).delayS).toBeLessThan(0)
  })

  it('recovers the load from the scope reading', () => {
    for (const topology of ['series', 'parallel'] as const) {
      const s = solveCircuit({ ...SPEC, topology })
      const y = admittanceFromScope(
        SPEC.vg,
        abs(s.v),
        s.delayS,
        SPEC.frequencyHz,
        SPEC.rg,
      )
      expect(y.re).toBeCloseTo(s.y.re, 12)
      expect(y.im).toBeCloseTo(s.y.im, 12)
    }
  })

  it('agrees with P = 4 R_g R_L P_av/|Z_g + Z_L|²', () => {
    const { z, power, available } = solveCircuit(SPEC)
    const total = (SPEC.rg + z.re) ** 2 + z.im ** 2
    expect(power).toBeCloseTo((available * 4 * SPEC.rg * z.re) / total, 12)
  })

  it('goes back from the power to the voltage', () => {
    const s = solveCircuit(SPEC)
    expect(voltageFromPower(s.power, s.y, 'peak')).toBeCloseTo(abs(s.v), 12)
  })

  it('turns reactance and susceptance into parts', () => {
    const w = 2 * Math.PI * 1e8
    expect(componentFromReactance(50, 1e8)).toEqual({
      kind: 'L',
      value: 50 / w,
    })
    expect(componentFromReactance(-50, 1e8).kind).toBe('C')
    expect(componentFromReactance(-50, 1e8).value).toBeCloseTo(1 / (50 * w), 20)
    expect(componentFromSusceptance(0.02, 1e8).kind).toBe('C')
    expect(componentFromSusceptance(-0.02, 1e8).value).toBeCloseTo(
      1 / (0.02 * w),
      15,
    )
  })
})

describe('levels', () => {
  it('puts 0 dBm on 50 Ω at 107 dBµV and on 75 Ω at 108.75', () => {
    expect(dbmToDbuv(0, 50)).toBeCloseTo(106.99, 2)
    expect(dbmToDbuv(0, 75)).toBeCloseTo(108.75, 2)
    expect(dbuvToDbm(dbmToDbuv(-23, 75), 75)).toBeCloseTo(-23, 12)
  })

  it('counts heat in watts', () => {
    const rows = levelChain(10, [
      { id: 'cable', gainDb: -3 },
      { id: 'amp', gainDb: 20 },
    ])
    expect(rows.map((row) => row.outDbm)).toEqual([7, 27])
    expect(rows[0]?.heatW).toBeCloseTo(0.01 * (1 - 10 ** -0.3), 12)
    expect(rows[1]?.heatW).toBe(0)
  })
})
