import { complex, type Complex, polarDeg } from '@/domain/lines/complex.ts'
import {
  type Amplitude,
  impedanceFromReflection,
} from '@/domain/lines/sinusoidal.ts'
import { translator, type Locale } from '@/lib/locale-context.ts'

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

export function linePresetsFor(locale: Locale): ReadonlyArray<LinePreset> {
  const t = translator(locale)
  return [
    {
      id: 'jun-2026-p3',
      label: t('June 2026 P3-P4', 'Juny 2026 P3-P4'),
      note: t(
        'A $1.5\\lambda$ line of $Z_0 = 100\\ \\Omega$ with $\\rho(-0.3\\lambda) = 0.4\\angle 120^\\circ$, driven by a 2 V rms canonical generator.',
        'Línia de $1{,}5\\lambda$ i $Z_0 = 100\\ \\Omega$ amb $\\rho(-0{,}3\\lambda) = 0{,}4\\angle 120^\\circ$, alimentada per un generador canònic de 2 V eficaços.',
      ),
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
      label: t('Nov 2025 P4-P5', 'Nov 2025 P4-P5'),
      note: t(
        'A source $v_g = 10\\cos(\\omega t + \\pi/2)$ V behind $R_g = 100\\ \\Omega$ feeding a $\\lambda/8$ line of $50\\ \\Omega$ ended in $Z_L = 150\\ \\Omega$, using peak phasors.',
        'Font $v_g = 10\\cos(\\omega t + \\pi/2)$ V darrere $R_g = 100\\ \\Omega$ en una línia $\\lambda/8$ de $50\\ \\Omega$ acabada en $Z_L = 150\\ \\Omega$, amb fasors de pic.',
      ),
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
      label: t('Nov 2024 P7-P9', 'Nov 2024 P7-P9'),
      note: t(
        'A $0.75\\lambda$ line of $50\\ \\Omega$ ended in $\\rho_L = j0.47$, driven by a canonical generator with 0.5 W of available power.',
        'Línia de $0{,}75\\lambda$ i $50\\ \\Omega$ acabada en $\\rho_L = j0{,}47$, alimentada per un generador canònic de 0,5 W de potència disponible.',
      ),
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
      label: t('April 2025 P5', 'Abril 2025 P5'),
      note: t(
        'A $\\lambda/4$ line of $75\\ \\Omega$ ended in $Z_L = 3Z_0$, where $\\rho_e = -\\rho_L$, driven by a 10 V rms canonical generator.',
        'Línia $\\lambda/4$ de $75\\ \\Omega$ acabada en $Z_L = 3Z_0$, on $\\rho_e = -\\rho_L$, amb un generador canònic de 10 V eficaços.',
      ),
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
      label: t('Shorted λ/4 line', 'Línia λ/4 en curt'),
      note: t(
        'A shorted $\\lambda/4$ line, turning $\\rho_L = -1$ by half a turn to $+1$ at the input.',
        "Línia $\\lambda/4$ en curtcircuit: fa girar $\\rho_L = -1$ mitja volta fins a $+1$ a l'entrada.",
      ),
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
}

export const linePresets: ReadonlyArray<LinePreset> = linePresetsFor('ca')

export const defaultLineState: LineState = {
  z0: 50,
  rl: 15.36,
  xl: 14.85,
  lengthWl: 0.9,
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
