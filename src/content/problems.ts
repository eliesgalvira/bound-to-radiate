import { complex, type Complex, polarDeg } from '@/domain/lines/complex.ts'
import {
  impedanceFromReflection,
  type LineCircuit,
} from '@/domain/lines/sinusoidal.ts'

const tex = String.raw

/** Drawing on the ρ-plane for one step. Angles in degrees, math sense. */
export type PlaneMark =
  | {
      readonly kind: 'arc'
      readonly radius: number
      readonly fromDeg: number
      readonly toDeg: number
      readonly label: string
    }
  | { readonly kind: 'point'; readonly rho: Complex; readonly label: string }
  | { readonly kind: 'arrows' }
  | { readonly kind: 'circle'; readonly radius: number }

export type ProblemStep = {
  readonly title: string
  readonly prompt: string
  readonly body: string
  readonly equation?: string
  readonly result?: string
  /** Index of the statement sentence this step answers. */
  readonly answers?: number
  readonly probeWl: number
  readonly marks: ReadonlyArray<PlaneMark>
}

export type WorkedProblem = {
  readonly id: string
  readonly exam: string
  readonly title: string
  /** The data line, KaTeX. */
  readonly givens: string
  /** The statement as printed (Catalan), one entry per sentence. */
  readonly statement: ReadonlyArray<string>
  readonly circuit: LineCircuit
  readonly generatorLabel: string
  readonly steps: ReadonlyArray<ProblemStep>
}

const june2026RhoL = polarDeg(0.4, -24)

const june2026: WorkedProblem = {
  id: 'june-2026-p3',
  exam: 'Final exam, June 2026, problems 3 and 4',
  title: 'Finding the whole line from a single point',
  givens: tex`Z_0 = 100\ \Omega,\quad \ell = 1.5\lambda,\quad \rho(-0.3\lambda) = 0.4\angle 120^\circ,\quad \text{canonical generator, } 2\ \text{V rms}`,
  statement: [
    tex`P3. Tenim una línia de transmissió ideal de longitud $1{,}5\lambda$ i d'impedància característica $Z_0 = 100\ \Omega$ acabada amb una impedància $Z_L$ a la posició de referència ($z = 0$), de manera que es genera una ona estacionària al llarg de la línia. Sabem que a una distància $0{,}3\lambda$ de la càrrega el coeficient de reflexió és $\rho(-0{,}3\lambda) = 0{,}4\angle 120^\circ$.`,
    tex`Quin és el valor de la càrrega $Z_L$ connectada? Quina és la impedància d'entrada?`,
    tex`Calculeu la relació d'ona estacionària (ROE).`,
    tex`Indiqueu les coordenades $z$ on es mesuren màxims i mínims de tensió, així com el valor de la impedància en aquests punts.`,
    tex`P4. A la línia del problema anterior li connectem un generador canònic amb tensió eficaç en circuit obert de 2 V. La freqüència de treball és 10 GHz. Quina és la potència entregada a la càrrega $Z_L$? Quins són els valors de la tensió i el corrent màxim i mínim mesurats al llarg de la línia de transmissió?`,
  ],
  circuit: {
    z0: 100,
    zLoad: impedanceFromReflection(june2026RhoL, 100),
    lengthWl: 1.5,
    alphaPerWl: 0,
    vg: complex(2),
    zg: complex(100),
    amplitude: 'rms',
  },
  generatorLabel: 'Source, 2 V rms',
  steps: [
    {
      title: 'Walk back to the load',
      prompt: tex`The probe sits $0.3\lambda$ from the load. Drag it to $z=0$. Which way does the ring turn, and what happens to its radius?`,
      body: tex`Returning to the load removes $0.3\lambda$ from each leg of the round trip. The ring turns counterclockwise by $360^\circ \times 2 \times 0.3 = 216^\circ$. There’s no loss to undo, so the radius stays at $0.4$. Subtract one full turn to read the final angle.`,
      equation: tex`\varphi_L = 120^\circ + 216^\circ - 360^\circ = -24^\circ`,
      result: tex`\rho_L = 0.4\angle -24^\circ`,
      answers: 0,
      probeWl: 0.3,
      marks: [
        { kind: 'point', rho: polarDeg(0.4, 120), label: 'ρ(−0.3λ)' },
        {
          kind: 'arc',
          radius: 0.4,
          fromDeg: 120,
          toDeg: 336,
          label: '216°',
        },
      ],
    },
    {
      title: 'Load and input impedance',
      prompt: tex`The line is $1.5\lambda$ long. Where should the input square land relative to the load dot?`,
      body: tex`The two markers coincide. Every half wavelength retraces the circle, so three turns bring the input back to the load. The solid arrow is proportional to voltage and the dashed one to current. Their complex ratio gives $Z_L/Z_0$. The printed solution gives $-j76.82\ \Omega$ for the imaginary term. Direct division gives $-j75.82\ \Omega$.`,
      equation: tex`Z_L = Z_0\,\frac{1+\rho_L}{1-\rho_L} = 100\,\frac{1 + 0.4\angle -24^\circ}{1 - 0.4\angle -24^\circ} \qquad \rho_e = \rho_L\,e^{-j\,720^\circ \times 1.5} = \rho_L`,
      result: tex`Z_L = Z_e = 195.73 - j75.82\ \Omega`,
      answers: 1,
      probeWl: 0,
      marks: [{ kind: 'arrows' }],
    },
    {
      title: 'Standing-wave ratio',
      prompt: tex`Drag the ring from the rightmost dot to the leftmost one. How much taller is the envelope at the first dot?`,
      body: tex`Measure from $-1$ to the ring. At the rightmost point the echo adds its full length to one unit of incident voltage. At the leftmost point it subtracts that length. The incident amplitude cancels when you divide the two heights.`,
      equation: tex`\mathrm{ROE} = \frac{1 + 0.4}{1 - 0.4} = \frac{1.4}{0.6}`,
      result: tex`\mathrm{ROE} = 2.333`,
      answers: 2,
      probeWl: 0.46667,
      marks: [{ kind: 'circle', radius: 0.4 }],
    },
    {
      title: 'Voltage peaks and dips',
      prompt: tex`Starting at the load, do you reach a peak or a dip first? Use the clockwise arc to locate it.`,
      body: tex`From $-24^\circ$ the first crossing is the negative axis at $-180^\circ$. That puts a dip $156/720=0.2167$ wavelengths from the load. Another quarter wavelength brings a peak. Repeat each position every half wavelength, taking $z$ negative toward the generator. At each crossing the impedance is real.`,
      equation: tex`z_{\min} = -0.2167\lambda,\ -0.7167\lambda,\ -1.2167\lambda \qquad z_{\max} = -0.4667\lambda,\ -0.9667\lambda,\ -1.4667\lambda`,
      result: tex`R_{\max} = Z_0\,\mathrm{ROE} = 233.3\ \Omega \qquad R_{\min} = \frac{Z_0}{\mathrm{ROE}} = 42.86\ \Omega`,
      answers: 3,
      probeWl: 0.21667,
      marks: [
        {
          kind: 'arc',
          radius: 0.4,
          fromDeg: -24,
          toDeg: -180,
          label: '156° to dip',
        },
      ],
    },
    {
      title: 'Power and extrema (P4)',
      prompt: tex`Park the ring at a voltage minimum. Are the currents helping or opposing each other there?`,
      body: tex`The returning current reverses sign, so it adds where the voltages subtract. The matched generator launches half its open-circuit voltage, $1\ \text{V rms}$. That gives $10\ \text{mW}$ incident on the load. The returning voltage fraction is $0.4$, so the returning power fraction is $0.4^2=0.16$.`,
      equation: tex`P_L = P^+\bigl(1-|\rho_L|^2\bigr) \qquad |V|_{\max,\min} = |V^+|\,(1 \pm |\rho_L|) \qquad |I|_{\max,\min} = \frac{|V^+|}{Z_0}\,(1 \pm |\rho_L|)`,
      result: tex`P_L = 8.4\ \text{mW} \qquad V_{\max} = 1.4\ \text{V},\ V_{\min} = 0.6\ \text{V} \qquad I_{\max} = 14\ \text{mA},\ I_{\min} = 6\ \text{mA}`,
      answers: 4,
      probeWl: 0.21667,
      marks: [],
    },
  ],
}

const nov2025: WorkedProblem = {
  id: 'nov-2025-p4',
  exam: 'Midterm, November 2025, problems 4 and 5',
  title: 'The incident wave behind a mismatched generator',
  givens: tex`v_g(t) = 10\cos(\omega t + \pi/2)\ \text{V},\quad R_g = 100\ \Omega,\quad Z_0 = 50\ \Omega,\quad Z_L = 150\ \Omega,\quad \ell = \lambda/8`,
  statement: [
    tex`P4. Pel circuit de la figura, on $v_g(t) = 10\cos(\omega t + \pi/2)$ V, determineu els fasors $V_e^+$ i $V_e^-$, expressats en valor de pic, a l'entrada de la línia de transmissió, suposada ideal.`,
    tex`P5. En el problema anterior trobeu el fasor de corrent $I_L$, en valor de pic, sobre la càrrega $Z_L$ i la potència dissipada en ella $P_L$.`,
  ],
  circuit: {
    z0: 50,
    zLoad: complex(150),
    lengthWl: 0.125,
    alphaPerWl: 0,
    vg: complex(0, 10),
    zg: complex(100),
    amplitude: 'peak',
  },
  generatorLabel: 'Rg = 100 Ω, peak',
  steps: [
    {
      title: 'Reflection at each end',
      prompt: tex`Both resistances exceed the line impedance. Should a voltage wave flip sign when it hits either end?`,
      body: tex`Both ends need more voltage per ampere than the incoming wave supplies. A positive voltage echo raises the voltage and lowers the current, so both coefficients are positive. The cosine specifies a peak of $10\ \text{V}$ with phase $\pi/2$, pointing straight up on the complex plane.`,
      equation: tex`\rho_L = \frac{150 - 50}{150 + 50} \qquad \rho_g = \frac{100 - 50}{100 + 50}`,
      result: tex`\rho_L = \tfrac{1}{2} \qquad \rho_g = \tfrac{1}{3} \qquad V_g = j10\ \text{V}`,
      answers: 0,
      probeWl: 0,
      marks: [],
    },
    {
      title: 'Turn to the input',
      prompt: tex`The line is only an eighth of a wavelength long. Does the reflection rotate by $45^\circ$ or $90^\circ$ on the way to the input?`,
      body: tex`Move the probe left. The incoming wave has $45^\circ$ less travel behind it, while the echo has $45^\circ$ more. Their relative angle drops by $90^\circ$. Follow the clockwise arc from the positive real axis to the negative imaginary axis.`,
      equation: tex`\rho_e = \rho_L\,e^{-j\,720^\circ/8} = \tfrac{1}{2}\angle -90^\circ`,
      result: tex`\rho_e = -j/2`,
      answers: 0,
      probeWl: 0.125,
      marks: [
        {
          kind: 'arc',
          radius: 0.5,
          fromDeg: 0,
          toDeg: -90,
          label: '90° clockwise',
        },
      ],
    },
    {
      title: 'All round trips',
      prompt: tex`The source phasor points straight up. Which way does the first returning echo tilt the outgoing wave?`,
      body: tex`The voltage divider launches $j3.333\ \text{V}$. Each round trip multiplies the preceding arrow by $\rho_g\rho_e=-j/6$. The next arrow points right and is one sixth as long. Summing the shrinking turns tilts the result $9.5^\circ$ clockwise and reduces its length by about $1.4\%$.`,
      equation: tex`V_e^+ = \frac{V_g}{2}\,\frac{1-\rho_g}{1-\rho_g\rho_e} = \frac{j5 \times 2/3}{1 + j/6}`,
      result: tex`V_e^+ = 0.54 + j3.24\ \text{V}`,
      answers: 0,
      probeWl: 0.125,
      marks: [],
    },
    {
      title: 'Reflected wave at the input',
      prompt: tex`Take the incident arrow and turn it a quarter turn clockwise. Which component becomes negative?`,
      body: tex`The square at the input gives $\rho_e=-j/2$. Multiplication by $-j$ turns the upward component to the right and the rightward component down. The factor $1/2$ halves both lengths.`,
      equation: tex`V_e^- = \rho_e\,V_e^+ = -\tfrac{j}{2}\,(0.54 + j3.24)`,
      result: tex`V_e^- = 1.62 - j0.27\ \text{V}`,
      answers: 0,
      probeWl: 0.125,
      marks: [],
    },
    {
      title: 'Current and power (P5)',
      prompt: tex`Move the probe back to the load. Why does the incident voltage turn only half as far as the reflection coefficient did?`,
      body: tex`An incident wave makes just one crossing, losing $45^\circ$. At the load the return wave cancels half the incoming current. Average the square of the remaining sinusoid to get the factor $1/2$ in the power. Keep the unrounded voltage through the calculation. The printed solution truncates it to $2.67+j1.91\ \text{V}$.`,
      equation: tex`V_L^+ = V_e^+\,e^{-j\pi/4} = 2.676 + j1.911\ \text{V} \qquad I_L = \frac{V_L^+}{2Z_0} \qquad P_L = \tfrac{1}{2}\,|I_L|^2 R_L`,
      result: tex`I_L = 26.76 + j19.11\ \text{mA} \qquad P_L = 81.08\ \text{mW}`,
      answers: 1,
      probeWl: 0,
      marks: [],
    },
  ],
}

export const workedProblems: ReadonlyArray<WorkedProblem> = [june2026, nov2025]
