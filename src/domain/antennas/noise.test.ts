import { describe, expect, it } from 'vitest'
import { abs, abs2, complex } from '@/domain/lines/complex.ts'
import {
  reflectionFromImpedance,
  standingWaveRatio,
} from '@/domain/lines/sinusoidal.ts'
import { toDb, wattsToDbm } from '@/domain/antennas/decibels.ts'
import {
  antennaTemperatureForOutputNoise,
  celsiusToKelvin,
  figureTemperature,
  lossTemperature,
  noiseChain,
  type NoiseStageSpec,
  noisePower,
  signalToNoiseLoss,
  terminalTemperature,
} from '@/domain/antennas/noise.ts'

/** Printed solutions of the collection (Tema 5) and of the June 2026 final. */

const close = (actual: number, expected: number, tolerance: number) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance)
}

describe('June 2026 P9: antenna, preamplifier, 20 m of cable, amplifier', () => {
  const stages: readonly NoiseStageSpec[] = [
    { id: 'antenna', kind: 'antenna-loss', efficiency: 0.85, physicalK: 300 },
    { id: 'preamp', kind: 'amplifier', gainDb: 50, figureDb: 0.3 },
    { id: 'cable', kind: 'line', lossDb: 0.5 * 20, physicalK: 300 },
    { id: 'amp', kind: 'amplifier', gainDb: 30, figureDb: 3 },
  ]
  const chain = noiseChain({
    antennaTemperatureK: 60,
    stages,
    bandwidthHz: null,
    signalW: 1.4e-12 / 0.85,
  })
  const row = (id: string) => {
    const found = chain.rows.find((r) => r.id === id)
    if (found === undefined) {
      throw new Error(`no stage ${id}`)
    }
    return found
  }

  it('each block on its own: 52.94 K, 20.74 K, 2700 K and about 290 K', () => {
    close(row('antenna').ownK, 52.94, 0.005)
    close(row('preamp').ownK, 20.74, 0.005)
    close(row('cable').ownK, 2700, 1e-9)
    // The printed 290 K takes F = 3 dB as exactly 2. 10^0.3 gives 288.6 K.
    close(row('amp').ownK, 290, 1.5)
  })

  it('T_eq = 77.34 K after the preamplifier and 77.41 K after the amplifier', () => {
    close(row('preamp').equivalentAfterK, 77.34, 0.005)
    close(row('amp').equivalentAfterK, 77.41, 0.005)
    close(chain.equivalentK, 77.41, 0.005)
  })

  it('r = 0.002 dB (printed as 1,005, which should read 1,0005)', () => {
    const r = signalToNoiseLoss(chain, 'preamp', 'amp')
    close(r, 1.0005, 5e-5)
    close(toDb(r), 0.002, 5e-4)
  })

  it('without bandwidth there is no absolute noise power', () => {
    expect(chain.noiseInW).toBeNull()
    expect(chain.signalToNoise).toBeNull()
    close(chain.signalOutW ?? Number.NaN, 1.4e-12 * 1e5 * 0.1 * 10 ** 3, 1e-9)
  })
})

describe('T5 P8: T_sky = 100 K, F = 3 dB, 27 MHz', () => {
  const direct = noiseChain({
    antennaTemperatureK: 100,
    stages: [{ id: 'rx', kind: 'amplifier', gainDb: 0, figureDb: 3 }],
    bandwidthHz: 27e6,
    signalW: null,
  })
  const withCable = noiseChain({
    antennaTemperatureK: 100,
    stages: [
      { id: 'cable', kind: 'line', lossDb: (15 * 20) / 100, physicalK: 290 },
      { id: 'rx', kind: 'amplifier', gainDb: 0, figureDb: 3 },
    ],
    bandwidthHz: 27e6,
    signalW: null,
  })

  it('c) N = −98.39 dBm, d) S/N = 22.16 dB with −76.22 dBm of signal', () => {
    const n = wattsToDbm(direct.noiseInW ?? Number.NaN)
    close(n, -98.39, 0.005)
    close(-76.22 - n, 22.16, 0.015)
  })

  it('e) 20 m of cable at 15 dB/100 m: N′ = −94.44 dBm, S/N falls 3.95 dB', () => {
    close(wattsToDbm(withCable.noiseInW ?? Number.NaN), -94.44, 0.005)
    close(toDb(withCable.systemK / direct.systemK), 3.95, 0.005)
  })
})

describe('T5 P10: half-wave dipole Z_e = 75 + j43 Ω with 2 Ω of losses', () => {
  const rho = reflectionFromImpedance(complex(75, 43), 50)
  const available = 10 ** 2 / (4 * 50)

  it('a) P⁺ = 500 mW, P_e = 429.21 mW, S = 2.2, c_a = 0.858', () => {
    close(available * 1e3, 500, 1e-9)
    close(available * (1 - abs2(rho)) * 1e3, 429.21, 0.005)
    close(standingWaveRatio(abs(rho)), 2.2, 0.01)
    close(1 - abs2(rho), 0.858, 5e-4)
  })

  it('b) P_c = 1.38·10⁻¹³ W and S/N = 19.57 dB', () => {
    // 20 µV/m on ℓ_ef = λ/π at 300 MHz, into the 73 Ω radiation resistance.
    const captured = (20e-6 / Math.PI) ** 2 / (4 * 73)
    close(captured * 1e13, 1.38, 0.01)
    const chain = noiseChain({
      antennaTemperatureK: 1000,
      stages: [
        {
          id: 'antenna',
          kind: 'antenna-loss',
          efficiency: 73 / 75,
          physicalK: 300,
        },
        {
          id: 'rx',
          kind: 'amplifier',
          gainDb: 0,
          figureDb: toDb(1 + 100 / 290),
        },
      ],
      bandwidthHz: 100e3,
      signalW: captured,
    })
    close(toDb(chain.signalToNoise ?? Number.NaN), 19.57, 0.005)
  })
})

describe('T5 P15: η = 85 % at −15 °C, 3 dB of coax at 300 K, F = 1.3 dB', () => {
  const stages: readonly NoiseStageSpec[] = [
    {
      id: 'antenna',
      kind: 'antenna-loss',
      efficiency: 0.85,
      physicalK: celsiusToKelvin(-15),
    },
    { id: 'coax', kind: 'line', lossDb: 3, physicalK: 300 },
    { id: 'rx', kind: 'amplifier', gainDb: 20, figureDb: 1.3 },
  ]

  it('T_eq = 634.37 K at the antenna', () => {
    const chain = noiseChain({
      antennaTemperatureK: 0,
      stages,
      bandwidthHz: 10e6,
      signalW: null,
    })
    close(chain.equivalentK, 634.37, 0.01)
    close(
      chain.rows.reduce((sum, r) => sum + r.referredK, 0),
      chain.equivalentK,
      1e-9,
    )
  })

  it('T_a = 216.12 K leaves 5 pW at the output', () => {
    const ta = antennaTemperatureForOutputNoise(5e-12, stages, 10e6)
    close(ta, 216.12, 0.01)
    const chain = noiseChain({
      antennaTemperatureK: ta,
      stages,
      bandwidthHz: 10e6,
      signalW: null,
    })
    close((chain.noiseOutW ?? Number.NaN) * 1e12, 5, 1e-9)
  })
})

describe('T5 P17b: T_a = 150 K, η = 80 % at 20 °C, G = 20 dB, F = 2.3 dB, 12 MHz', () => {
  it('N_out = −82 dBm', () => {
    const chain = noiseChain({
      antennaTemperatureK: 150,
      stages: [
        {
          id: 'antenna',
          kind: 'antenna-loss',
          efficiency: 0.8,
          physicalK: celsiusToKelvin(20),
        },
        { id: 'rx', kind: 'amplifier', gainDb: 20, figureDb: 2.3 },
      ],
      bandwidthHz: 12e6,
      signalW: null,
    })
    close(wattsToDbm(chain.noiseOutW ?? Number.NaN), -82, 0.005)
    // The same power seen from the connector: (η T_a + (1 − η) T_amb + T_rx) k B G.
    const atConnector =
      terminalTemperature(150, 0.8, celsiusToKelvin(20)) +
      figureTemperature(2.3)
    close(
      noisePower(atConnector, 12e6) * 100,
      chain.noiseOutW ?? Number.NaN,
      1e-20,
    )
  })
})

describe('building blocks', () => {
  it('a line at T₀ with loss L has F = L', () => {
    close(lossTemperature(2, 290), figureTemperature(toDb(2)), 1e-9)
  })
})
