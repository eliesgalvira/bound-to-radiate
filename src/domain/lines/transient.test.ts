import { describe, expect, it } from 'vitest'
import {
  firstWave,
  plateausAt,
  rhoGenerator,
  rhoLoad,
  sampleAt,
  steadyState,
  stepSnapshot,
  type TransientCircuit,
} from '@/domain/lines/transient.ts'

const close = (actual: number, expected: number, tolerance: number) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance)
}

describe('DC step, wave by wave (Tema 2A)', () => {
  // 5 V, R_g = 100 Ω, R_L = 40 Ω, Z₀ = 50 Ω, 350 m at ε_r = 2.25: T = 1.75 µs.
  const april2025: TransientCircuit = {
    vg: 5,
    rg: 100,
    rl: 40,
    z0: 50,
    alphaLength: 0,
  }

  it('April 2025 P3: ρ_g = 1/3, ρ_L = −1/9, I⁺ = 33.3 mA', () => {
    close(rhoGenerator(april2025), 1 / 3, 1e-12)
    close(rhoLoad(april2025), -1 / 9, 1e-12)
    close(firstWave(april2025) / april2025.z0, 0.033333, 1e-6)
    const returning = stepSnapshot(april2025, 1.75)
    close(returning.position, 0.25, 1e-12)
    close(returning.input.current, 1 / 30, 1e-12)
    close(returning.load.current, 0.03704, 1e-5)
    close(stepSnapshot(april2025, 2).input.current, 0.0358, 1e-5)
  })

  it('April 2025 P3: load current 0, 37.04, 35.67 mA, settling at 35.71 mA', () => {
    const plateaus = plateausAt(april2025, 1, 6)
    expect(plateaus.map((p) => [p.fromT, p.toT])).toEqual([
      [0, 1],
      [1, 3],
      [3, 5],
      [5, 6],
    ])
    close(plateaus[0]?.sample.current ?? Number.NaN, 0, 1e-12)
    close(plateaus[1]?.sample.current ?? Number.NaN, 0.03704, 1e-5)
    close(plateaus[2]?.sample.current ?? Number.NaN, 0.03567, 1e-5)
    close(steadyState(april2025).current, 0.03571, 1e-5)
    close(sampleAt(april2025, 1, 400).current, 0.035714, 1e-6)
  })

  it('Nov 2025 P2: R_g = 3Z₀, R_L = Z₀/3, 12 V: load current 90 then 67.5 mA, 1.2 V and 72 mA at the end', () => {
    const circuit: TransientCircuit = {
      vg: 12,
      rg: 150,
      rl: 50 / 3,
      z0: 50,
      alphaLength: 0,
    }
    close(firstWave(circuit) / 50, 0.06, 1e-12)
    close(sampleAt(circuit, 1, 1.5).current, 0.09, 1e-12)
    close(sampleAt(circuit, 1, 3.5).current, 0.0675, 1e-12)
    close(steadyState(circuit).voltage, 1.2, 1e-12)
    close(steadyState(circuit).current, 0.072, 1e-12)
  })

  it('April 2026 P3: at t = 2.75T the current is 132.57 mA up to 13.5 m and 137.14 mA beyond', () => {
    const circuit: TransientCircuit = {
      vg: 20,
      rg: 50,
      rl: 100,
      z0: 75,
      alphaLength: 0,
    }
    close(rhoLoad(circuit), 0.1429, 1e-4)
    close(rhoGenerator(circuit), -0.2, 1e-12)
    const snapshot = stepSnapshot(circuit, 2.75)
    close(snapshot.position * 18, 13.5, 1e-12)
    close(snapshot.input.current, 0.13257, 1e-5)
    close(snapshot.load.current, 0.13714, 1e-5)
    close(
      sampleAt(circuit, 5 / 18, 2.75).current,
      snapshot.input.current,
      1e-12,
    )
    close(
      sampleAt(circuit, 16 / 18, 2.75).current,
      snapshot.load.current,
      1e-12,
    )
    close(steadyState(circuit).current, 0.13333, 1e-5)
  })
})

describe('Pulses with losses: e^{−αd} on every pass', () => {
  it('April 2026 P4: 10 V, 0.1 µs pulse, α = 0.002 Np/m over 100 m gives 54.6 mA then −6.1 mA at the load', () => {
    // v_p = 2·10⁸ m/s → T = 0.5 µs, pulse = 0.2T.
    const circuit: TransientCircuit = {
      vg: 10,
      rg: 150,
      rl: 25,
      z0: 50,
      alphaLength: 0.2,
      pulseWidthT: 0.2,
    }
    close(sampleAt(circuit, 1, 1.1).current, 0.0546, 0.0001)
    close(sampleAt(circuit, 1, 3.1).current, -0.0061, 0.0001)
    close(sampleAt(circuit, 1, 2).current, 0, 1e-12)
  })

  it('Nov 2024 P3: 4 V pulse, 34.8 dB/km over 15 m: V₁ = 0.81 V, V₂ = −0.05 V at the load', () => {
    const alphaLength = (34.8e-3 / (20 / Math.LN10)) * 15
    const circuit: TransientCircuit = {
      vg: 4,
      rg: 100,
      rl: 25,
      z0: 75,
      alphaLength,
      pulseWidthT: 0.6,
    }
    close(sampleAt(circuit, 1, 1.3).voltage, 0.81, 0.005)
    close(sampleAt(circuit, 1, 3.3).voltage, -0.05, 0.005)
  })
})
