import { translator, type Locale } from '@/lib/locale-context.ts'

/** What the bounce workbench lets the student set. */
export type TransientState = {
  readonly vg: number
  readonly rg: number
  readonly rl: number
  readonly z0: number
  /** Time cursor, in one-way trips T. */
  readonly tT: number
  readonly quantity: 'voltage' | 'current'
}

export type TransientPreset = {
  readonly id: string
  readonly label: string
  readonly note: string
  /** One-way trip, for converting T into seconds in the note's units. */
  readonly tripSeconds: number
  readonly lengthM: number
  readonly state: TransientState
}

export const defaultTransientState: TransientState = {
  vg: 12,
  rg: 150,
  rl: 50 / 3,
  z0: 50,
  tT: 1.65,
  quantity: 'current',
}

export function aprilSnapshotFor(locale: Locale): TransientPreset {
  const t = translator(locale)
  return {
    id: 'apr-2026-p3',
    label: t('April 2026 P3', 'Abril 2026 P3'),
    note: t(
      String.raw`A 20 V step behind $R_g = 50\ \Omega$ enters 18 m of $75\ \Omega$ line with $T = 80$ ns and ends in $R_L = 100\ \Omega$. Find the current along the line at $t = 220$ ns, or $2.75T$.`,
      String.raw`Un graó de 20 V darrere $R_g = 50\ \Omega$ entra en 18 m de línia de $75\ \Omega$ amb $T = 80$ ns i acaba en $R_L = 100\ \Omega$. Troba el corrent al llarg de la línia a $t = 220$ ns, o $2{,}75T$.`,
    ),
    tripSeconds: 80e-9,
    lengthM: 18,
    state: { vg: 20, rg: 50, rl: 100, z0: 75, tT: 2.75, quantity: 'current' },
  }
}

export const aprilSnapshot: TransientPreset = aprilSnapshotFor('ca')

export function transientPresetsFor(
  locale: Locale,
): ReadonlyArray<TransientPreset> {
  const t = translator(locale)
  return [
    {
      id: 'apr-2025-p3',
      label: t('April 2025 P3', 'Abril 2025 P3'),
      note: t(
        'A 5 V step behind $R_g = 100\\ \\Omega$ enters 350 m of $50\\ \\Omega$ line with $\\varepsilon_r = 2.25$, giving $T = 1.75\\ \\mu$s, and ends in $R_L = 40\\ \\Omega$. The exam asks for $I_L(t)$ up to $6\\ \\mu$s and in steady state.',
        "Un graó de 5 V darrere $R_g = 100\\ \\Omega$ entra en 350 m de línia de $50\\ \\Omega$ amb $\\varepsilon_r = 2{,}25$, de manera que $T = 1{,}75\\ \\mu$s, i acaba en $R_L = 40\\ \\Omega$. L'examen demana $I_L(t)$ fins a $6\\ \\mu$s i en règim permanent.",
      ),
      tripSeconds: 1.75e-6,
      lengthM: 350,
      state: { vg: 5, rg: 100, rl: 40, z0: 50, tT: 3.43, quantity: 'current' },
    },
    {
      id: 'nov-2025-p2',
      label: t('Nov 2025 P2', 'Nov 2025 P2'),
      note: t(
        'A 12 V step behind $R_g = 3Z_0$ enters 100 m of $50\\ \\Omega$ line with $\\varepsilon_r = 2.25$, giving $T = 0.5\\ \\mu$s, and ends in $R_L = Z_0/3$. The exam asks for the load current while $t < 2\\ \\mu$s.',
        "Un graó de 12 V darrere $R_g = 3Z_0$ entra en 100 m de línia de $50\\ \\Omega$ amb $\\varepsilon_r = 2{,}25$, de manera que $T = 0{,}5\\ \\mu$s, i acaba en $R_L = Z_0/3$. L'examen demana el corrent a la càrrega per a $t < 2\\ \\mu$s.",
      ),
      tripSeconds: 0.5e-6,
      lengthM: 100,
      state: { ...defaultTransientState, tT: 2.5 },
    },
    aprilSnapshotFor(locale),
  ]
}

export const aprilSnapshotQuestion = String.raw`P3.- L'interruptor del circuit de la figura es tanca a l'instant $t=0$. La línia d'impedància característica $Z_0=75\ \Omega$ i $\varepsilon_r=1{,}78$ és ideal i està descarregada per $t<0$. Quin és el corrent a la línia a l'instant $t=220$ ns? Quin és el corrent a la línia per $t=\infty$?`

export function aprilSnapshotQuestionFor(locale: Locale): string {
  return locale === 'en'
    ? String.raw`P3. The switch in the circuit closes at $t = 0$. The lossless line has characteristic impedance $Z_0 = 75\ \Omega$ and $\varepsilon_r = 1.78$, and is uncharged for $t < 0$. What is the current along the line at $t = 220$ ns? What is the current along the line for $t = \infty$?`
    : aprilSnapshotQuestion
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6

export function matchesTransientPreset(
  state: TransientState,
  preset: TransientPreset,
): boolean {
  const p = preset.state
  return (
    near(state.vg, p.vg) &&
    near(state.rg, p.rg) &&
    near(state.rl, p.rl) &&
    near(state.z0, p.z0)
  )
}
