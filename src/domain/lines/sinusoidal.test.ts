import { describe, expect, it } from 'vitest'
import {
  abs,
  argDeg,
  complex,
  polarDeg,
  type Complex,
} from '@/domain/lines/complex.ts'
import {
  extremaPositions,
  impedanceFromReflection,
  loadFromInput,
  NEPER_TO_DB,
  pointAt,
  reflectionAt,
  reflectionFromImpedance,
  solveLine,
  standingWaveRatio,
} from '@/domain/lines/sinusoidal.ts'

/**
 * Every fixture below is a solved RP exam problem. Results are quoted with
 * the precision the official solution prints.
 */

const close = (actual: number, expected: number, tolerance: number) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance)
}

const closeComplex = (
  actual: Complex,
  expected: Complex,
  tolerance: number,
) => {
  close(actual.re, expected.re, tolerance)
  close(actual.im, expected.im, tolerance)
}

describe('polar ρ-plane: clockwise 720° per wavelength toward the generator', () => {
  it('April 2025 P8: ρ_L = 0.35∠150° on a 1.4λ line gives ρ_e = 0.35∠−138°', () => {
    const rhoE = reflectionAt(polarDeg(0.35, 150), 1.4)
    close(abs(rhoE), 0.35, 1e-12)
    close(argDeg(rhoE), -138, 1e-9)
  })

  it('June 2026 P3: ρ(−0.3λ) = 0.4∠120° walks back to ρ_L = 0.4∠−24°', () => {
    const rhoL = loadFromInput(polarDeg(0.4, 120), 0.3)
    close(abs(rhoL), 0.4, 1e-12)
    close(argDeg(rhoL), -24, 1e-9)
  })

  it('June 2026 P3: Z_L = 195.7 − j75.8 Ω and Z_e = Z_L on a 1.5λ line', () => {
    const rhoL = polarDeg(0.4, -24)
    const zL = impedanceFromReflection(rhoL, 100)
    closeComplex(zL, complex(195.73, -75.82), 0.01)
    const zIn = impedanceFromReflection(reflectionAt(rhoL, 1.5), 100)
    closeComplex(zIn, zL, 1e-9)
  })

  it('June 2026 P3: ROE 2.333, first minimum at 0.2167λ, R_max 233 Ω, R_min 42.85 Ω', () => {
    const rhoL = polarDeg(0.4, -24)
    const solution = solveLine({
      z0: 100,
      zLoad: impedanceFromReflection(rhoL, 100),
      lengthWl: 1.5,
      alphaPerWl: 0,
      vg: complex(2),
      zg: complex(100),
      amplitude: 'rms',
    })
    close(solution.vswrLoad, 2.3333, 1e-4)
    close(solution.zMax, 233.33, 0.01)
    close(solution.zMin, 42.857, 0.001)
    const { maxima, minima } = extremaPositions(rhoL, 1.5)
    close(minima[0] ?? Number.NaN, 0.21667, 1e-5)
    expect(minima).toHaveLength(3)
    close(maxima[0] ?? Number.NaN, 0.46667, 1e-5)
    expect(maxima).toHaveLength(3)
    // A real impedance at every extremum: the point sits on the real axis.
    close(pointAt(solution, minima[0] ?? 0).z.im, 0, 1e-9)
    close(pointAt(solution, minima[0] ?? 0).z.re, 42.857, 0.001)
  })

  it('June 2026 P4: canonical 2 V rms gives P⁺ 10 mW, P_L 8.4 mW, V 1.4/0.6 V, I 14/6 mA', () => {
    const solution = solveLine({
      z0: 100,
      zLoad: impedanceFromReflection(polarDeg(0.4, -24), 100),
      lengthWl: 1.5,
      alphaPerWl: 0,
      vg: complex(2),
      zg: complex(100),
      amplitude: 'rms',
    })
    close(solution.power.incidentLoad, 0.01, 1e-12)
    close(solution.power.load, 0.0084, 1e-12)
    close(abs(solution.vePlus), 1, 1e-12)
    const { maxima, minima } = extremaPositions(solution.rhoL, 1.5)
    close(abs(pointAt(solution, maxima[0] ?? 0).v), 1.4, 1e-9)
    close(abs(pointAt(solution, minima[0] ?? 0).v), 0.6, 1e-9)
    close(abs(pointAt(solution, minima[0] ?? 0).i), 0.014, 1e-9)
    close(abs(pointAt(solution, maxima[0] ?? 0).i), 0.006, 1e-9)
  })

  it('Nov 2024 P7: ρ_L = j0.47 on 0.75λ puts maxima at 0.125λ and 0.625λ, a minimum at 0.375λ', () => {
    const rhoL = complex(0, 0.47)
    const { maxima, minima } = extremaPositions(rhoL, 0.75)
    expect(maxima).toHaveLength(2)
    close(maxima[0] ?? Number.NaN, 0.125, 1e-12)
    close(maxima[1] ?? Number.NaN, 0.625, 1e-12)
    close(minima[0] ?? Number.NaN, 0.375, 1e-12)
    close(standingWaveRatio(0.47), 2.774, 0.001)
    close(50 * standingWaveRatio(0.47), 138.7, 0.05)
    close(50 / standingWaveRatio(0.47), 18.03, 0.01)
  })

  it('Nov 2024 P8: |Z_L| = Z₀ on a 3λ/4 line gives Z_e = Z_L*', () => {
    const zL = complex(31.9, 38.5)
    const zIn = impedanceFromReflection(
      reflectionAt(reflectionFromImpedance(zL, 50), 0.75),
      50,
    )
    closeComplex(zIn, complex(31.9, -38.5), 0.05)
  })

  it('Nov 2025 P8: a maximum 0.7λ from the load means φ_L = 0.8π, Z_L = 35.2 + j8.62 Ω', () => {
    // Phase 0 after turning 720° × 0.7 clockwise.
    const rhoL = polarDeg(0.2, 144)
    const { maxima } = extremaPositions(rhoL, 1)
    close(maxima[1] ?? Number.NaN, 0.7, 1e-12)
    closeComplex(impedanceFromReflection(rhoL, 50), complex(35.2, 8.62), 0.01)
  })

  it('April 2025 P9: Z_min 24.07 Ω, Z_max 103.85 Ω with |ρ| = 0.35 on 50 Ω', () => {
    close(50 / standingWaveRatio(0.35), 24.07, 0.005)
    close(50 * standingWaveRatio(0.35), 103.85, 0.005)
  })
})

describe('generator and incident wave: the bounce factor 1/(1 − ρ_g ρ_e)', () => {
  it('Nov 2024 P4: Z_e = 150 Ω, V_g = 10 V, R_g = 75 Ω on 50 Ω gives V_e⁺ 4.44 V, V_e⁻ 2.22 V', () => {
    // Z_e is given, so a zero-length line with Z_L = Z_e reproduces the input.
    const solution = solveLine({
      z0: 50,
      zLoad: complex(150),
      lengthWl: 0,
      alphaPerWl: 0,
      vg: complex(10),
      zg: complex(75),
      amplitude: 'peak',
    })
    close(solution.rhoE.re, 0.5, 1e-12)
    close(abs(solution.vIn), 6.667, 0.001)
    close(abs(solution.vePlus), 4.444, 0.001)
    close(abs(solution.veMinus), 2.222, 0.001)
    // The first wave alone would be 4 V: the bounces add 11 %.
    close(abs(solution.singlePassVePlus), 4, 1e-12)
  })

  it('Nov 2024 P5: 0.1 dB/m at 300 MHz over 10.2λ, ρ_L = 0.562∠144°, V_L⁺ = 4.19∠−72° V', () => {
    // ε_r = 4 → λ = 0.5 m; 0.1 dB/m = 0.05 dB/λ.
    const alphaPerWl = 0.05 / NEPER_TO_DB
    const rhoL = loadFromInput(complex(0.5), 10.2, alphaPerWl)
    close(abs(rhoL), 0.562, 0.001)
    close(argDeg(rhoL), 144, 1e-6)
    const solution = solveLine({
      z0: 50,
      zLoad: impedanceFromReflection(rhoL, 50),
      lengthWl: 10.2,
      alphaPerWl,
      vg: complex(10),
      zg: complex(75),
      amplitude: 'peak',
    })
    close(abs(solution.vePlus), 4.444, 0.001)
    close(abs(solution.vlPlus), 4.19, 0.005)
    close(argDeg(solution.vlPlus), -72, 1e-6)
    close(abs(solution.vlMinus), 2.356, 0.005)
    close(argDeg(solution.vlMinus), 72, 1e-6)
  })

  it('Nov 2025 P4–P5: v_g = 10 cos(ωt + π/2), R_g = 100 Ω, Z_L = 150 Ω, ℓ = λ/8', () => {
    const solution = solveLine({
      z0: 50,
      zLoad: complex(150),
      lengthWl: 0.125,
      alphaPerWl: 0,
      vg: complex(0, 10),
      zg: complex(100),
      amplitude: 'peak',
    })
    close(solution.rhoG.re, 1 / 3, 1e-12)
    closeComplex(solution.rhoE, complex(0, -0.5), 1e-12)
    closeComplex(solution.vePlus, complex(0.54, 3.24), 0.005)
    closeComplex(solution.veMinus, complex(1.62, -0.27), 0.005)
    // The solution prints V_L⁺ = 2.67 + j1.91 V, truncated; I_L fixes it at 2.676.
    closeComplex(solution.vlPlus, complex(2.676, 1.911), 0.001)
    closeComplex(solution.iLoad, complex(0.02676, 0.01911), 0.0001)
    close(solution.power.load, 0.08108, 0.00005)
  })

  it('April 2025 P5: canonical 10 V rms, Z_L = 3Z₀ on λ/4 gives Z_e 25 Ω, P⁺ 333.3, P⁻ 83.3, P_L 250 mW', () => {
    const solution = solveLine({
      z0: 75,
      zLoad: complex(225),
      lengthWl: 0.25,
      alphaPerWl: 0,
      vg: complex(10),
      zg: complex(75),
      amplitude: 'rms',
    })
    closeComplex(solution.zIn, complex(25), 1e-9)
    close(solution.power.incidentIn, 0.33333, 1e-5)
    close(solution.power.reflectedIn, 0.083333, 1e-6)
    close(solution.power.load, 0.25, 1e-9)
    close(solution.power.available, solution.power.incidentIn, 1e-12)
    closeComplex(solution.bounceFactor, complex(1), 1e-12)
  })

  it('April 2025 P6: ℓ = λ/8 on 75 Ω with ρ_e = −j0.5 gives Z_e = 45 − j60 Ω', () => {
    closeComplex(
      impedanceFromReflection(complex(0, -0.5), 75),
      complex(45, -60),
      1e-9,
    )
  })

  it('Nov 2025 P7: canonical P_max = 180 mW, |ρ_L| = 0.2 on 50 Ω gives V_max 3.6 V, V_min 2.4 V rms', () => {
    // P_max = |V_g|²/(4 Z₀) → |V_g| = 6 V rms.
    const rhoL = polarDeg(0.2, 30)
    const solution = solveLine({
      z0: 50,
      zLoad: impedanceFromReflection(rhoL, 50),
      lengthWl: 1,
      alphaPerWl: 0,
      vg: complex(6),
      zg: complex(50),
      amplitude: 'rms',
    })
    close(solution.power.available, 0.18, 1e-12)
    close(abs(solution.vePlus), 3, 1e-12)
    const { maxima, minima } = extremaPositions(rhoL, 1)
    close(abs(pointAt(solution, maxima[0] ?? 0).v), 3.6, 1e-9)
    close(abs(pointAt(solution, minima[0] ?? 0).v), 2.4, 1e-9)
  })

  it('April 2026 P5–P6: shorted lossy line, ρ_e = 0.8356, I_L = −j60.94 mA, line burns 25.15 mW', () => {
    // 28 dB/100 m at 2150 MHz, v_p = 0.66c: λ = 0.0921 m, ℓ = 30.25λ.
    const lambda = (0.66 * 3e8) / 2.15e9
    const alphaPerWl = (0.28 / NEPER_TO_DB) * lambda
    const solution = solveLine({
      z0: 75,
      zLoad: complex(0),
      lengthWl: 30.25,
      alphaPerWl,
      vg: complex(5),
      zg: complex(75),
      amplitude: 'rms',
    })
    close(abs(solution.rhoE), 0.8356, 0.0005)
    closeComplex(solution.iLoad, complex(0, -0.06094), 0.0002)
    close(solution.zIn.re, 837.4, 2)
    close(solution.power.line, 0.02515, 0.0001)
    close(solution.power.load, 0, 1e-12)
  })
})
