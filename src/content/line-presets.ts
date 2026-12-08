import { complex, type Complex, polarDeg } from '@/domain/lines/complex.ts'
import {
  type Amplitude,
  impedanceFromReflection,
} from '@/domain/lines/sinusoidal.ts'

/** Everything the standing-wave workbench lets the student set. */
export type LineState = {
  readonly z0: number
  readonly rl: number
  readonly xl: number
  readonly lengthWl: number
  /** Attenuation in dB per wavelength. */
  readonly lossDbPerWl: number
  readonly probeWl: number
  /** Canonical means R_g = Z₀. */
  readonly generator: 'canonical' | 'custom'
  readonly rg: number
  readonly vg: Complex
  readonly amplitude: Amplitude
}

export type LinePreset = {
  readonly id: string
  /** Chip text. */
  readonly label: string
  /** What the exam gave and asked, one sentence with inline math. */
  readonly note: string
  readonly state: LineState
}

const fromRho = (rho: Complex, z0: number) => impedanceFromReflection(rho, z0)

const june2026Load = fromRho(polarDeg(0.4, -24), 100)
const nov2024Load = fromRho(complex(0, 0.47), 50)

export const linePresets: ReadonlyArray<LinePreset> = [
  {
    id: 'jun-2026-p3',
    label: 'June 2026 P3–P4',
    note: 'A $1.5\\lambda$ line of $Z_0 = 100\\ \\Omega$ with $\\rho(-0.3\\lambda) = 0.4\\angle 120^\\circ$, driven by a 2 V rms canonical generator.',
    state: {
      z0: 100,
      rl: june2026Load.re,
      xl: june2026Load.im,
      lengthWl: 1.5,
      lossDbPerWl: 0,
      probeWl: 0.3,
      generator: 'canonical',
      rg: 100,
      vg: complex(2),
      amplitude: 'rms',
    },
  },
  {
    id: 'nov-2025-p4',
    label: 'Nov 2025 P4–P5',
    note: 'A source $v_g = 10\\cos(\\omega t + \\pi/2)$ V behind $R_g = 100\\ \\Omega$ feeding a $\\lambda/8$ line of $50\\ \\Omega$ ended in $Z_L = 150\\ \\Omega$, using peak phasors.',
    state: {
      z0: 50,
      rl: 150,
      xl: 0,
      lengthWl: 0.125,
      lossDbPerWl: 0,
      probeWl: 0.125,
      generator: 'custom',
      rg: 100,
      vg: complex(0, 10),
      amplitude: 'peak',
    },
  },
  {
    id: 'nov-2024-p7',
    label: 'Nov 2024 P7–P9',
    note: 'A $0.75\\lambda$ line of $50\\ \\Omega$ ended in $\\rho_L = j0.47$, driven by a canonical generator with 0.5 W of available power.',
    state: {
      z0: 50,
      rl: nov2024Load.re,
      xl: nov2024Load.im,
      lengthWl: 0.75,
      lossDbPerWl: 0,
      probeWl: 0.125,
      generator: 'canonical',
      rg: 50,
      vg: complex(10),
      amplitude: 'rms',
    },
  },
  {
    id: 'apr-2025-p5',
    label: 'April 2025 P5',
    note: 'A $\\lambda/4$ line of $75\\ \\Omega$ ended in $Z_L = 3Z_0$, where $\\rho_e = -\\rho_L$, driven by a 10 V rms canonical generator.',
    state: {
      z0: 75,
      rl: 225,
      xl: 0,
      lengthWl: 0.25,
      lossDbPerWl: 0,
      probeWl: 0.25,
      generator: 'canonical',
      rg: 75,
      vg: complex(10),
      amplitude: 'rms',
    },
  },
  {
    id: 'quarter-short',
    label: 'Shorted λ/4 line',
    note: 'A shorted $\\lambda/4$ line, turning $\\rho_L = -1$ by half a turn to $+1$ at the input.',
    state: {
      z0: 50,
      rl: 0,
      xl: 0,
      lengthWl: 0.25,
      lossDbPerWl: 0,
      probeWl: 0.25,
      generator: 'canonical',
      rg: 50,
      vg: complex(10),
      amplitude: 'rms',
    },
  },
]

export const defaultLineState: LineState = {
  z0: 50,
  rl: 15.36,
  xl: 14.85,
  lengthWl: 0.62,
  lossDbPerWl: 0,
  probeWl: 0.3,
  generator: 'custom',
  rg: 75,
  vg: complex(10),
  amplitude: 'rms',
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6

export function matchesPreset(state: LineState, preset: LinePreset): boolean {
  const p = preset.state
  return (
    near(state.z0, p.z0) &&
    near(state.rl, p.rl) &&
    near(state.xl, p.xl) &&
    near(state.lengthWl, p.lengthWl) &&
    near(state.lossDbPerWl, p.lossDbPerWl) &&
    state.generator === p.generator &&
    (state.generator === 'canonical' || near(state.rg, p.rg)) &&
    near(state.vg.re, p.vg.re) &&
    near(state.vg.im, p.vg.im) &&
    state.amplitude === p.amplitude
  )
}
