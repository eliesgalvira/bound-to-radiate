import { complex, type Complex, polarDeg } from '@/domain/lines/complex.ts'
import {
  impedanceFromReflection,
  type LineCircuit,
} from '@/domain/lines/sinusoidal.ts'
import { translator, type Locale } from '@/lib/locale-context.ts'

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
  readonly shortExam: string
  readonly title: string
  /** The data line, KaTeX. */
  readonly givens: string
  /** Language of `statement`, for the `lang` attribute. */
  readonly statementLang: 'ca' | 'en'
  /** The statement as printed (Catalan) or translated (English), one entry per sentence. */
  readonly statement: ReadonlyArray<string>
  readonly circuit: LineCircuit
  readonly generatorLabel: string
  readonly steps: ReadonlyArray<ProblemStep>
}

const june2026RhoL = polarDeg(0.4, -24)

function june2026For(locale: Locale): WorkedProblem {
  const t = translator(locale)
  const d = (en: string, ca: string) => (locale === 'en' ? en : ca)
  return {
    id: 'june-2026-p3',
    exam: t(
      'Final exam, June 2026, problems 3 and 4',
      'Examen final, juny de 2026, problemes 3 i 4',
    ),
    shortExam: t('Final exam, June 2026', 'Examen final, juny de 2026'),
    title: t(
      'Finding the whole line from a single point',
      "Resoldre tota la línia a partir d'un sol punt",
    ),
    givens: d(
      tex`Z_0 = 100\ \Omega,\quad \ell = 1.5\lambda,\quad \rho(-0.3\lambda) = 0.4\angle 120^\circ,\quad \text{canonical generator, } 2\ \text{V rms}`,
      tex`Z_0 = 100\ \Omega,\quad \ell = 1{,}5\lambda,\quad \rho(-0{,}3\lambda) = 0{,}4\angle 120^\circ,\quad \text{generador canònic, } 2\ \text{V ef.}`,
    ),
    statementLang: locale === 'en' ? 'en' : 'ca',
    statement:
      locale === 'en'
        ? [
            tex`P3. Consider a lossless transmission line of length $1.5\lambda$ and characteristic impedance $Z_0 = 100\ \Omega$ terminated in a load $Z_L$ at the reference plane ($z = 0$), creating a standing wave along the line. At a distance $0.3\lambda$ from the load the reflection coefficient is $\rho(-0.3\lambda) = 0.4\angle 120^\circ$.`,
            tex`What is the connected load $Z_L$? What is the input impedance?`,
            tex`Calculate the standing-wave ratio (ROE).`,
            tex`Indicate the coordinates $z$ where voltage maxima and minima occur, and the impedance at those points.`,
            tex`P4. Connect a canonical generator with $2\ \text{V}$ rms open-circuit voltage to the line above, operating at $10\ \text{GHz}$. What power is delivered to $Z_L$? What are the maximum and minimum voltage and current along the transmission line?`,
          ]
        : [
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
    generatorLabel: t('Source, 2 V rms', 'Generador, 2 V ef.'),
    steps: [
      {
        title: t('Walk back to the load', 'Torna fins a la càrrega'),
        prompt: t(
          tex`The probe sits $0.3\lambda$ from the load. Drag it to $z=0$. Which way does the ring turn, and what happens to its radius?`,
          tex`La sonda és a $0{,}3\lambda$ de la càrrega. Arrossega-la fins a $z=0$. En quin sentit gira l'anell i què passa amb el seu radi?`,
        ),
        body: t(
          tex`Returning to the load removes $0.3\lambda$ from each leg of the round trip, so the ring turns counterclockwise by $720^\circ \times 0.3 = 216^\circ$. On a lossless line the radius stays at $0.4$. Subtract $360^\circ$ to write the phase between $-180^\circ$ and $180^\circ$.`,
          tex`Tornar cap a la càrrega treu $0{,}3\lambda$ a cada trajecte d'anada i tornada, de manera que l'anell gira en sentit antihorari $720^\circ \times 0{,}3 = 216^\circ$. En una línia sense pèrdues el radi es manté en $0{,}4$. Restem $360^\circ$ per deixar la fase entre $-180^\circ$ i $180^\circ$.`,
        ),
        equation: tex`\varphi_L = 120^\circ + 216^\circ - 360^\circ = -24^\circ`,
        result: d(
          tex`\rho_L = 0.4\angle -24^\circ`,
          tex`\rho_L = 0{,}4\angle -24^\circ`,
        ),
        answers: 0,
        probeWl: 0.3,
        marks: [
          {
            kind: 'point',
            rho: polarDeg(0.4, 120),
            label: d('ρ(−0.3λ)', 'ρ(−0,3λ)'),
          },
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
        title: t(
          'Load and input impedance',
          "Impedància de càrrega i d'entrada",
        ),
        prompt: t(
          tex`The line is $1.5\lambda$ long. Where should the input square land relative to the load dot?`,
          tex`La línia fa $1{,}5\lambda$ de llarg. On cau el quadrat d'entrada respecte al punt de la càrrega?`,
        ),
        body: t(
          tex`The two markers coincide: every $\lambda/2$ is a full circle on the $\rho$-plane, so $1.5\lambda$ is three full turns and brings $\rho_e$ back to $\rho_L$. Compute $Z_L = Z_0(1 + \rho_L)/(1 - \rho_L)$. Note: the printed exam key writes $-j76.82\ \Omega$ for the imaginary part; direct evaluation gives $-j75.82\ \Omega$.`,
          tex`Les dues marques coincideixen: cada $\lambda/2$ fa una volta sencera al pla $\rho$, així que $1{,}5\lambda$ són tres voltes completes i tornen $\rho_e$ sobre $\rho_L$. Calculem $Z_L = Z_0(1 + \rho_L)/(1 - \rho_L)$. Nota: la pauta impresa de l'examen escriu $-j76{,}82\ \Omega$ a la part imaginària; el càlcul directe dona $-j75{,}82\ \Omega$.`,
        ),
        equation: d(
          tex`Z_L = Z_0\,\frac{1+\rho_L}{1-\rho_L} = 100\,\frac{1 + 0.4\angle -24^\circ}{1 - 0.4\angle -24^\circ} \qquad \rho_e = \rho_L\,e^{-j\,720^\circ \times 1.5} = \rho_L`,
          tex`Z_L = Z_0\,\frac{1+\rho_L}{1-\rho_L} = 100\,\frac{1 + 0{,}4\angle -24^\circ}{1 - 0{,}4\angle -24^\circ} \qquad \rho_e = \rho_L\,e^{-j\,720^\circ \times 1{,}5} = \rho_L`,
        ),
        result: d(
          tex`Z_L = Z_e = 195.73 - j75.82\ \Omega`,
          tex`Z_L = Z_e = 195{,}73 - j75{,}82\ \Omega`,
        ),
        answers: 1,
        probeWl: 0,
        marks: [{ kind: 'arrows' }],
      },
      {
        title: t('Standing-wave ratio', "Relació d'ona estacionària"),
        prompt: t(
          tex`Drag the ring from the rightmost dot to the leftmost one. How much taller is the envelope at the first dot?`,
          tex`Arrossega l'anell del punt de més a la dreta fins al de més a l'esquerra. Quantes vegades més alta és l'envolupant al primer punt?`,
        ),
        body: t(
          tex`From $-1$ to the rightmost point on the circle is $1 + |\rho_L| = 1.4$; to the leftmost point is $1 - |\rho_L| = 0.6$. The incident amplitude $|V^+|$ cancels when dividing maximum by minimum.`,
          tex`De $-1$ fins al punt més a la dreta del cercle hi ha $1 + |\rho_L| = 1{,}4$; fins al punt més a l'esquerra hi ha $1 - |\rho_L| = 0{,}6$. L'amplitud incident $|V^+|$ es cancel·la en dividir el màxim pel mínim.`,
        ),
        equation: d(
          tex`\mathrm{ROE} = \frac{1 + 0.4}{1 - 0.4} = \frac{1.4}{0.6}`,
          tex`\mathrm{ROE} = \frac{1 + 0{,}4}{1 - 0{,}4} = \frac{1{,}4}{0{,}6}`,
        ),
        result: d(tex`\mathrm{ROE} = 2.333`, tex`\mathrm{ROE} = 2{,}333`),
        answers: 2,
        probeWl: 0.46667,
        marks: [{ kind: 'circle', radius: 0.4 }],
      },
      {
        title: t('Voltage peaks and dips', 'Màxims i mínims de tensió'),
        prompt: t(
          tex`Starting at the load, do you reach a peak or a dip first? Use the clockwise arc to locate it.`,
          tex`Sortint de la càrrega cap al generador, trobes abans un màxim o un mínim? Fes servir l'arc horari per situar-lo.`,
        ),
        body: t(
          tex`Moving clockwise from $-24^\circ$ hits the negative real axis ($-180^\circ$) first, a turn of $156^\circ$ or $156/720 = 0.2167\lambda$. The next peak is $\lambda/4$ further at $-0.4667\lambda$, and extrema repeat every $\lambda/2$. At every real-axis crossing the impedance is purely resistive.`,
          tex`Girant en sentit horari des de $-24^\circ$ s'arriba abans al semieix real negatiu ($-180^\circ$), un gir de $156^\circ$, és a dir $156/720 = 0{,}2167\lambda$. El màxim següent és $\lambda/4$ més enllà, a $-0{,}4667\lambda$, i els extrems es repeteixen cada $\lambda/2$. A cada tall amb l'eix real la impedància és purament resistiva.`,
        ),
        equation: d(
          tex`z_{\min} = -0.2167\lambda,\ -0.7167\lambda,\ -1.2167\lambda \qquad z_{\max} = -0.4667\lambda,\ -0.9667\lambda,\ -1.4667\lambda`,
          tex`z_{\min} = -0{,}2167\lambda,\ -0{,}7167\lambda,\ -1{,}2167\lambda \qquad z_{\max} = -0{,}4667\lambda,\ -0{,}9667\lambda,\ -1{,}4667\lambda`,
        ),
        result: d(
          tex`R_{\max} = Z_0\,\mathrm{ROE} = 233.3\ \Omega \qquad R_{\min} = \frac{Z_0}{\mathrm{ROE}} = 42.86\ \Omega`,
          tex`R_{\max} = Z_0\,\mathrm{ROE} = 233{,}3\ \Omega \qquad R_{\min} = \frac{Z_0}{\mathrm{ROE}} = 42{,}86\ \Omega`,
        ),
        answers: 3,
        probeWl: 0.21667,
        marks: [
          {
            kind: 'arc',
            radius: 0.4,
            fromDeg: -24,
            toDeg: -180,
            label: t('156° to dip', '156° al mínim'),
          },
        ],
      },
      {
        title: t('Power and extrema (P4)', 'Potència i extrems (P4)'),
        prompt: t(
          tex`Park the ring at a voltage minimum. Are the currents helping or opposing each other there?`,
          tex`Situa l'anell en un mínim de tensió. Els corrents s'hi sumen o s'hi oposen?`,
        ),
        body: t(
          tex`The reflected current reverses sign, so currents add where voltages subtract. The canonical generator launches $V^+ = V_g/2 = 1\ \text{V rms}$, giving $P^+ = |V^+|^2/Z_0 = 10\ \text{mW}$. Since $|\rho_L|^2 = 0.16$, $16\%$ of that power reflects and $8.4\ \text{mW}$ reaches the load.`,
          tex`El corrent reflectit canvia de signe, de manera que els corrents se sumen on les tensions es resten. El generador canònic llança $V^+ = V_g/2 = 1\ \text{V ef.}$, que dona $P^+ = |V^+|^2/Z_0 = 10\ \text{mW}$. Com que $|\rho_L|^2 = 0{,}16$, un $16\,\%$ es reflecteix i $8{,}4\ \text{mW}$ arriben a la càrrega.`,
        ),
        equation: tex`P_L = P^+\bigl(1-|\rho_L|^2\bigr) \qquad |V|_{\max,\min} = |V^+|\,(1 \pm |\rho_L|) \qquad |I|_{\max,\min} = \frac{|V^+|}{Z_0}\,(1 \pm |\rho_L|)`,
        result: d(
          tex`P_L = 8.4\ \text{mW} \qquad V_{\max} = 1.4\ \text{V},\ V_{\min} = 0.6\ \text{V} \qquad I_{\max} = 14\ \text{mA},\ I_{\min} = 6\ \text{mA}`,
          tex`P_L = 8{,}4\ \text{mW} \qquad V_{\max} = 1{,}4\ \text{V},\ V_{\min} = 0{,}6\ \text{V} \qquad I_{\max} = 14\ \text{mA},\ I_{\min} = 6\ \text{mA}`,
        ),
        answers: 4,
        probeWl: 0.21667,
        marks: [],
      },
    ],
  }
}

function nov2025For(locale: Locale): WorkedProblem {
  const t = translator(locale)
  const d = (en: string, ca: string) => (locale === 'en' ? en : ca)
  return {
    id: 'nov-2025-p4',
    exam: t(
      'Midterm, November 2025, problems 4 and 5',
      'Parcial, novembre de 2025, problemes 4 i 5',
    ),
    shortExam: t('Midterm, November 2025', 'Parcial, novembre de 2025'),
    title: t(
      'The incident wave behind a mismatched generator',
      "L'ona incident darrere d'un generador desadaptat",
    ),
    givens: tex`v_g(t) = 10\cos(\omega t + \pi/2)\ \text{V},\quad R_g = 100\ \Omega,\quad Z_0 = 50\ \Omega,\quad Z_L = 150\ \Omega,\quad \ell = \lambda/8`,
    statementLang: locale === 'en' ? 'en' : 'ca',
    statement:
      locale === 'en'
        ? [
            tex`P4. For the circuit shown, where $v_g(t) = 10\cos(\omega t + \pi/2)$ V, find the peak phasors $V_e^+$ and $V_e^-$ at the input of the lossless transmission line.`,
            tex`P5. In the problem above, find the peak current phasor $I_L$ on the load $Z_L$ and the power $P_L$ dissipated in it.`,
          ]
        : [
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
    generatorLabel: t('Rg = 100 Ω, peak', 'Rg = 100 Ω, pic'),
    steps: [
      {
        title: t('Reflection at each end', 'Reflexió a cada extrem'),
        prompt: t(
          tex`Both resistances exceed the line impedance. Should a voltage wave flip sign when it hits either end?`,
          tex`Totes dues resistències superen la impedància de la línia. Canvia de signe una ona de tensió en arribar a cap dels extrems?`,
        ),
        body: t(
          tex`Both ends need more voltage per ampere than the incoming wave supplies. A positive voltage echo raises the voltage and lowers the current, so both coefficients are positive. The cosine specifies a peak of $10\ \text{V}$ with phase $\pi/2$, pointing straight up on the complex plane.`,
          tex`Tots dos extrems demanen més tensió per ampere que la que porta l'ona incident. Un eco positiu de tensió apuja la tensió i abaixa el corrent, així que tots dos coeficients són positius. El cosinus fixa un valor de pic de $10\ \text{V}$ amb fase $\pi/2$, apuntant cap amunt al pla complex.`,
        ),
        equation: tex`\rho_L = \frac{150 - 50}{150 + 50} \qquad \rho_g = \frac{100 - 50}{100 + 50}`,
        result: tex`\rho_L = \tfrac{1}{2} \qquad \rho_g = \tfrac{1}{3} \qquad V_g = j10\ \text{V}`,
        answers: 0,
        probeWl: 0,
        marks: [],
      },
      {
        title: t('Turn to the input', "Gira fins a l'entrada"),
        prompt: t(
          tex`The line is only an eighth of a wavelength long. Does the reflection rotate by $45^\circ$ or $90^\circ$ on the way to the input?`,
          tex`La línia només mesura una vuitena part de longitud d'ona. El coeficient de reflexió gira $45^\circ$ o $90^\circ$ fins a l'entrada?`,
        ),
        body: t(
          tex`Move the probe left. The incoming wave has $45^\circ$ less travel behind it, while the echo has $45^\circ$ more. Their relative angle drops by $90^\circ$. Follow the clockwise arc from the positive real axis to the negative imaginary axis.`,
          tex`Mou la sonda cap a l'esquerra. L'ona incident té $45^\circ$ menys de recorregut i l'eco en té $45^\circ$ més. El seu angle relatiu baixa $90^\circ$. Segueix l'arc horari del semieix real positiu al semieix imaginari negatiu.`,
        ),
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
            label: t('90° clockwise', '90° horari'),
          },
        ],
      },
      {
        title: t('All round trips', 'Totes les anades i tornades'),
        prompt: t(
          tex`The source phasor points straight up. Which way does the first returning echo tilt the outgoing wave?`,
          tex`El fasor del generador apunta verticalment cap amunt. Cap on inclina el primer eco de tornada l'ona incident?`,
        ),
        body: t(
          tex`The voltage divider launches $j3.333\ \text{V}$. Each round trip multiplies the preceding arrow by $\rho_g\rho_e=-j/6$. The next arrow points right and is one sixth as long. Summing the shrinking turns tilts the result $9.5^\circ$ clockwise and reduces its length by about $1.4\%$.`,
          tex`El divisor de tensió llança $j3{,}333\ \text{V}$. Cada anada i tornada multiplica la fletxa anterior per $\rho_g\rho_e=-j/6$. La fletxa següent apunta a la dreta i fa una sisena part. Sumar els girs decreixents inclina el resultat $9{,}5^\circ$ en sentit horari i en redueix el mòdul un $1{,}4\,\%$.`,
        ),
        equation: tex`V_e^+ = \frac{V_g}{2}\,\frac{1-\rho_g}{1-\rho_g\rho_e} = \frac{j5 \times 2/3}{1 + j/6}`,
        result: d(
          tex`V_e^+ = 0.54 + j3.24\ \text{V}`,
          tex`V_e^+ = 0{,}54 + j3{,}24\ \text{V}`,
        ),
        answers: 0,
        probeWl: 0.125,
        marks: [],
      },
      {
        title: t('Reflected wave at the input', "Ona reflectida a l'entrada"),
        prompt: t(
          tex`Take the incident arrow and turn it a quarter turn clockwise. Which component becomes negative?`,
          tex`Agafa la fletxa incident i gira-la un quart de volta en sentit horari. Quina component passa a ser negativa?`,
        ),
        body: t(
          tex`The square at the input gives $\rho_e=-j/2$. Multiplication by $-j$ turns the upward component to the right and the rightward component down. The factor $1/2$ halves both lengths.`,
          tex`El quadrat de l'entrada marca $\rho_e=-j/2$. Multiplicar per $-j$ porta la component vertical cap a la dreta i la component horitzontal cap avall. El factor $1/2$ en divideix totes dues per la meitat.`,
        ),
        equation: d(
          tex`V_e^- = \rho_e\,V_e^+ = -\tfrac{j}{2}\,(0.54 + j3.24)`,
          tex`V_e^- = \rho_e\,V_e^+ = -\tfrac{j}{2}\,(0{,}54 + j3{,}24)`,
        ),
        result: d(
          tex`V_e^- = 1.62 - j0.27\ \text{V}`,
          tex`V_e^- = 1{,}62 - j0{,}27\ \text{V}`,
        ),
        answers: 0,
        probeWl: 0.125,
        marks: [],
      },
      {
        title: t('Current and power (P5)', 'Corrent i potència (P5)'),
        prompt: t(
          tex`Move the probe back to the load. Why does the incident voltage turn only half as far as the reflection coefficient did?`,
          tex`Torna la sonda a la càrrega. Per què la tensió incident gira només la meitat que el coeficient de reflexió?`,
        ),
        body: t(
          tex`An incident wave makes a single pass of $\lambda/8$, losing $45^\circ$. At the load, $I_L = (V_L^+/Z_0)(1 - \rho_L) = V_L^+/(2Z_0)$. Because the phasors are peak amplitudes, average power includes the factor $1/2$. Keep full precision before rounding; the printed key truncates $V_L^+$ to $2.67 + j1.91\ \text{V}$.`,
          tex`Una ona incident fa un sol trajecte de $\lambda/8$ i perd $45^\circ$. A la càrrega, $I_L = (V_L^+/Z_0)(1 - \rho_L) = V_L^+/(2Z_0)$. Com que els fasors són de pic, la potència mitjana porta un factor $1/2$. Conserva tots els decimals fins al final; la pauta impresa trunca $V_L^+$ a $2{,}67 + j1{,}91\ \text{V}$.`,
        ),
        equation: d(
          tex`V_L^+ = V_e^+\,e^{-j\pi/4} = 2.676 + j1.911\ \text{V} \qquad I_L = \frac{V_L^+}{2Z_0} \qquad P_L = \tfrac{1}{2}\,|I_L|^2 R_L`,
          tex`V_L^+ = V_e^+\,e^{-j\pi/4} = 2{,}676 + j1{,}911\ \text{V} \qquad I_L = \frac{V_L^+}{2Z_0} \qquad P_L = \tfrac{1}{2}\,|I_L|^2 R_L`,
        ),
        result: d(
          tex`I_L = 26.76 + j19.11\ \text{mA} \qquad P_L = 81.08\ \text{mW}`,
          tex`I_L = 26{,}76 + j19{,}11\ \text{mA} \qquad P_L = 81{,}08\ \text{mW}`,
        ),
        answers: 1,
        probeWl: 0,
        marks: [],
      },
    ],
  }
}

export function workedProblemsFor(
  locale: Locale,
): ReadonlyArray<WorkedProblem> {
  return [june2026For(locale), nov2025For(locale)]
}

export const workedProblems: ReadonlyArray<WorkedProblem> =
  workedProblemsFor('ca')
