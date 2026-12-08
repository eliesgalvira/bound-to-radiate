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
  generatorLabel: 'canonical generator, 2 V rms',
  steps: [
    {
      title: 'Walk back to the load',
      body: tex`The black dot on the polar plane marks the given point $\rho(-0.3\lambda)$, located $0.3\lambda$ from the load. Following the arrow back toward the load turns $\rho$ counterclockwise by $720^\circ \times 0.3 = 216^\circ$. Because the line is ideal, the magnitude stays at $0.4$.`,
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
          label: '216° toward the load',
        },
      ],
    },
    {
      title: 'Load and input impedance',
      body: tex`On the polar plane, $Z_L$ is $Z_0$ times the ratio of the solid arrow $1+\rho_L$ to the dashed arrow $1-\rho_L$. Because the line is $1.5\lambda$ long, walking to the input completes three full turns on the circle and lands back on $\rho_L$, so $Z_e = Z_L$. The official solution prints $-j76.82\ \Omega$, whereas the exact division gives $-j75.82\ \Omega$.`,
      equation: tex`Z_L = Z_0\,\frac{1+\rho_L}{1-\rho_L} = 100\,\frac{1 + 0.4\angle -24^\circ}{1 - 0.4\angle -24^\circ} \qquad \rho_e = \rho_L\,e^{-j\,720^\circ \times 1.5} = \rho_L`,
      result: tex`Z_L = Z_e = 195.73 - j75.82\ \Omega`,
      answers: 1,
      probeWl: 0,
      marks: [{ kind: 'arrows' }],
    },
    {
      title: 'Standing-wave ratio',
      body: tex`On an ideal line, $\rho$ stays on the circle of radius $0.4$. The two black dots mark where that circle crosses the real axis, giving $|1+\rho| = 1.4$ on the right and $|1+\rho| = 0.6$ on the left. Their ratio is the standing-wave ratio ROE.`,
      equation: tex`\mathrm{ROE} = \frac{1 + 0.4}{1 - 0.4} = \frac{1.4}{0.6}`,
      result: tex`\mathrm{ROE} = 2.333`,
      answers: 2,
      probeWl: 0.46667,
      marks: [{ kind: 'circle', radius: 0.4 }],
    },
    {
      title: 'Maxima and minima along the line',
      body: tex`Starting from $\rho_L$ at $-24^\circ$, the clockwise arrow reaches the negative real axis at $-180^\circ$ after turning $156^\circ$, which equals $156/720 = 0.2167\lambda$ and locates the first voltage minimum. Minima repeat every $\lambda/2$ and each maximum sits $\lambda/4$ farther along the line, giving three of each on this $1.5\lambda$ line. At every extremum $\rho$ is real, so the impedance is purely resistive.`,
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
          label: '156° to the first minimum',
        },
      ],
    },
    {
      title: 'Power, voltage and current (P4)',
      body: tex`A canonical generator of $2\ \text{V rms}$ puts $P^+ = |V_g|^2/(4Z_0) = 10\ \text{mW}$ into the incident wave, and on an ideal line all of it reaches the load, which absorbs the fraction $1 - |\rho_L|^2 = 0.84$. That incident power corresponds to $|V^+| = \sqrt{P^+ Z_0} = 1\ \text{V}$ everywhere on the line, so the black envelope swings between $1 \pm 0.4\ \text{V}$ while the current peaks where the voltage is smallest.`,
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
  generatorLabel: 'Rg = 100 Ω, peak phasors',
  steps: [
    {
      title: 'Reflection at each end',
      body: tex`The time-domain source $10\cos(\omega t + \pi/2)\ \text{V}$ corresponds to the peak phasor $V_g = 10e^{j\pi/2} = j10\ \text{V}$. Because both $R_g$ and $Z_L$ are purely resistive, both reflection coefficients are real.`,
      equation: tex`\rho_L = \frac{150 - 50}{150 + 50} \qquad \rho_g = \frac{100 - 50}{100 + 50}`,
      result: tex`\rho_L = \tfrac{1}{2} \qquad \rho_g = \tfrac{1}{3} \qquad V_g = j10\ \text{V}`,
      answers: 0,
      probeWl: 0,
      marks: [],
    },
    {
      title: 'Turn to the input',
      body: tex`Walking $\lambda/8$ toward the generator follows the clockwise arrow by $720^\circ / 8 = 90^\circ$, moving $\rho$ from $+0.5$ on the real axis down to $-j0.5$ on the negative imaginary axis.`,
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
          label: '90° toward the generator',
        },
      ],
    },
    {
      title: 'Incident wave with all round trips',
      body: tex`The first wave launched by the generator is $V_g Z_0/(Z_0 + R_g) = j3.333\ \text{V}$. Every returning echo reflects at the generator with $\rho_g$ and adds to that wave, multiplying it by the round-trip factor $1/(1 - \rho_g\rho_e)$. Here that factor shrinks the amplitude by 1.4 % and rotates its phase $9.5^\circ$ clockwise.`,
      equation: tex`V_e^+ = \frac{V_g}{2}\,\frac{1-\rho_g}{1-\rho_g\rho_e} = \frac{j5 \times 2/3}{1 + j/6}`,
      result: tex`V_e^+ = 0.54 + j3.24\ \text{V}`,
      answers: 0,
      probeWl: 0.125,
      marks: [],
    },
    {
      title: 'Reflected wave at the input',
      body: tex`At the input, the reflected wave $V_e^-$ is $\rho_e$ times the incident wave $V_e^+$.`,
      equation: tex`V_e^- = \rho_e\,V_e^+ = -\tfrac{j}{2}\,(0.54 + j3.24)`,
      result: tex`V_e^- = 1.62 - j0.27\ \text{V}`,
      answers: 0,
      probeWl: 0.125,
      marks: [],
    },
    {
      title: 'Current and power at the load (P5)',
      body: tex`Traveling $\lambda/8$ to the load delays the incident wave by $\beta\ell = 45^\circ$. Since $\rho_L = 1/2$, the load current is $V_L^+(1-\rho_L)/Z_0 = V_L^+/(2Z_0)$, and because all phasors are peak values, the dissipated power includes a factor of $1/2$. The printed solution truncates $V_L^+$ to $2.67 + j1.91\ \text{V}$.`,
      equation: tex`V_L^+ = V_e^+\,e^{-j\pi/4} = 2.676 + j1.911\ \text{V} \qquad I_L = \frac{V_L^+}{2Z_0} \qquad P_L = \tfrac{1}{2}\,|I_L|^2 R_L`,
      result: tex`I_L = 26.76 + j19.11\ \text{mA} \qquad P_L = 81.08\ \text{mW}`,
      answers: 1,
      probeWl: 0,
      marks: [],
    },
  ],
}

export const workedProblems: ReadonlyArray<WorkedProblem> = [june2026, nov2025]
