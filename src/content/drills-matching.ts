import { choice, kit, numeric, tex } from '@/content/drill-kit.ts'
import type { Drill, Locale } from '@/content/drill-types.ts'
import {
  componentFromReactance,
  componentFromSusceptance,
} from '@/domain/circuits/phasors.ts'
import {
  abs,
  arg,
  argDeg,
  complex,
  type Complex,
  div,
  ONE,
} from '@/domain/lines/complex.ts'
import {
  designMatch,
  type MatchNetwork,
  type MatchStep,
  reflection,
  stubLength,
} from '@/domain/matching/networks.ts'

/** Original matching problems, with their own data. */

function stepsOf(
  network: MatchNetwork,
  zL: Complex,
  solution = 0,
): readonly [MatchStep, MatchStep] {
  const design = designMatch(network, zL)
  const steps = design.ok ? design.solutions[solution]?.steps : undefined
  const first = steps?.[0]
  const second = steps?.[1]
  if (first === undefined || second === undefined) {
    throw new Error(`no ${network} for this load`)
  }
  return [first, second]
}

/** b of a parallel step, x of a series one, length of a line. */
function amount(step: MatchStep): number {
  switch (step.kind) {
    case 'shunt':
      return step.b
    case 'series':
      return step.x
    case 'line':
      return step.lengthWl
  }
}

const lineImpedance = (step: MatchStep): number =>
  step.kind === 'line' ? step.zc : Number.NaN

const lossDb = (magnitude: number) => -20 * Math.log10(magnitude)

/** R + jX or R − jX for TeX. */
const cartesian = (z: Complex, n: (v: number, d: number) => string, d = 0) =>
  `${n(z.re, d)} ${z.im < 0 ? '-' : '+'} j${n(Math.abs(z.im), d)}`

function quarterWaveCancel(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const z0 = 50
  const load = complex(20, 30)
  const frequencyHz = 1.2e9
  const availableMw = 40
  const zL = complex(load.re / z0, load.im / z0)
  const mag = abs(reflection(zL))
  const y = div(ONE, load)
  const [shunt, line] = stepsOf('shunt-quarter', zL)
  const b = amount(shunt) / z0
  const picofarads = componentFromSusceptance(b, frequencyHz).value * 1e12
  const resistance = 1 / y.re
  const zPrime = lineImpedance(line) * z0
  const gainDb = -10 * Math.log10(1 - mag ** 2)
  const before = availableMw * (1 - mag ** 2)

  return {
    id: 'quarter-wave-cancel',
    code: 'M1',
    topic: 'matching',
    title: t(
      'Shunt element plus quarter-wave transformer',
      "Element en paral·lel i tram de quart d'ona",
    ),
    scene: t(
      'Cancel the load susceptance in parallel, match the remaining resistance with a quarter-wave section, and check the power gain.',
      "Cancel·la la susceptància de la càrrega en paral·lel, adapta la resistència restant amb un tram de quart d'ona i calcula el guany de potència.",
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'A quarter-wave section appears in 7 of the 8 finals from June 2023 to June 2026.',
        "Un tram de quart d'ona surt en 7 dels 8 finals de juny de 2023 a juny de 2026.",
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`A canonical generator with $${n(availableMw, 0)}$ mW available at $${n(frequencyHz / 1e9, 1)}$ GHz feeds a load $Z_L = ${cartesian(load, n)}\ \Omega$ through a line of $${n(z0, 0)}\ \Omega$. To match it, a reactive element is placed in parallel with the load, followed by a section of length $\lambda/4$ and impedance $Z_0'$.`,
        tex`Un generador canònic amb $${n(availableMw, 0)}$ mW disponibles a $${n(frequencyHz / 1e9, 1)}$ GHz alimenta una càrrega $Z_L = ${cartesian(load, n)}\ \Omega$ amb una línia de $${n(z0, 0)}\ \Omega$. Per adaptar-la es posa un element reactiu en paral·lel amb la càrrega i, a continuació, un tram de longitud $\lambda/4$ i impedància $Z_0'$.`,
      ),
    ],
    givens: [
      {
        label: t('Load', 'Càrrega'),
        value: tex`$${cartesian(load, n)}\ \Omega$`,
      },
      { label: t('Line', 'Línia'), value: tex`$${n(z0, 0)}\ \Omega$` },
      {
        label: t('Frequency', 'Freqüència'),
        value: tex`$${n(frequencyHz / 1e9, 1)}$ GHz`,
      },
      {
        label: t('Available power', 'Potència disponible'),
        value: tex`$${n(availableMw, 0)}$ mW`,
      },
    ],
    parts: [
      {
        id: 'return-loss',
        label: 'a)',
        question: t(
          'What is the return loss before matching, in dB?',
          "Quines són les pèrdues de retorn abans d'adaptar, en dB?",
        ),
        check: numeric(lossDb(mag), 0.02, 'dB'),
        hint: t(
          tex`Find $|\rho_L|$ first. It is a ratio of voltages.`,
          tex`Troba primer $|\rho_L|$. És una relació de tensions.`,
        ),
        why: t(
          tex`The disc sits at $|\rho_L| = ${n(mag, 3)}$ from the centre. The echo has that fraction of the voltage and $|\rho_L|^2 = ${n(mag ** 2, 3)}$ of the power, so it comes back $${n(lossDb(mag), 2)}$ dB below the incident wave. A large return loss is a small echo.`,
          tex`El disc és a $|\rho_L| = ${n(mag, 3)}$ del centre. L'eco té aquesta fracció de la tensió i $|\rho_L|^2 = ${n(mag ** 2, 3)}$ de la potència, de manera que torna $${n(lossDb(mag), 2)}$ dB per sota de l'ona incident. Unes pèrdues de retorn grans són un eco petit.`,
        ),
        equation: tex`\rho_L = \frac{Z_L - Z_0}{Z_L + Z_0} \qquad RL = -20\log|\rho_L|`,
        result: tex`|\rho_L| = ${n(mag, 3)} \qquad RL = ${n(lossDb(mag), 2)}\ \text{dB}`,
        preset: { stage: 0 },
        focus: 'load',
      },
      {
        id: 'element',
        label: 'b)',
        question: t(
          'Which element has to go in parallel with the load?',
          "Quin element ha d'anar en paral·lel amb la càrrega?",
        ),
        check: choice(
          [
            t('A capacitor', 'Un condensador'),
            t('A coil', 'Una bobina'),
            t('Either of them', 'Qualsevol dels dos'),
          ],
          1,
        ),
        hint: t(
          'In parallel you add admittances. Look at the sign of the imaginary part of the admittance.',
          "En paral·lel se sumen admitàncies. Mira el signe de la part imaginària de l'admitància.",
        ),
        why: t(
          tex`In parallel the admittances add, so write the load as $Y_L = ${n(y.re * 1000, 1)} - j${n(-y.im * 1000, 1)}$ mS. The element has to bring $+j${n(b * 1000, 1)}$ mS, and a capacitor has positive susceptance. $B_L$ and $X_L$ have opposite signs, because inverting a complex number flips its angle. Cancelling the $${n(load.im, 0)}\ \Omega$ of $Z_L$ is the job of an element in series.`,
          tex`En paral·lel se sumen les admitàncies, de manera que cal escriure la càrrega com $Y_L = ${n(y.re * 1000, 1)} - j${n(-y.im * 1000, 1)}$ mS. L'element hi ha de posar $+j${n(b * 1000, 1)}$ mS, i un condensador té susceptància positiva. $B_L$ i $X_L$ tenen signes contraris, perquè invertir un nombre complex canvia el signe de l'angle. Cancel·lar els $${n(load.im, 0)}\ \Omega$ de $Z_L$ és feina d'un element en sèrie.`,
        ),
        equation: tex`Y_L = \frac{1}{Z_L} = G_L + jB_L \qquad B = -B_L`,
        result: tex`Y_L = ${n(y.re * 1000, 2)} - j${n(-y.im * 1000, 2)}\ \text{mS} \qquad B = +${n(b * 1000, 2)}\ \text{mS}`,
        preset: { stage: 0 },
        focus: 'load',
      },
      {
        id: 'capacitance',
        after: 'element',
        label: 'c)',
        question: t(
          'How large is that capacitor, in pF?',
          'Quant val aquest condensador, en pF?',
        ),
        check: numeric(picofarads, 0.02, 'pF'),
        hint: t(
          tex`Its susceptance is $\omega C$ at $${n(frequencyHz / 1e9, 1)}$ GHz.`,
          tex`La seva susceptància és $\omega C$ a $${n(frequencyHz / 1e9, 1)}$ GHz.`,
        ),
        why: t(
          tex`The capacitor needs $\omega C = ${n(b * 1000, 1)}$ mS at the working frequency, which gives $${n(picofarads, 2)}$ pF. On the plane the point slides along a circle of constant conductance until it meets the horizontal axis, where the load is a pure resistance.`,
          tex`El condensador necessita $\omega C = ${n(b * 1000, 1)}$ mS a la freqüència de treball, i això són $${n(picofarads, 2)}$ pF. Al pla, el punt llisca per un cercle de conductància constant fins que troba l'eix horitzontal, on la càrrega és una resistència pura.`,
        ),
        equation: tex`B = \omega C \;\Rightarrow\; C = \frac{B}{2\pi f}`,
        result: tex`C = \frac{${n(b * 1000, 2)}\ \text{mS}}{2\pi \times ${n(frequencyHz / 1e9, 1)}\ \text{GHz}} = ${n(picofarads, 2)}\ \text{pF}`,
        preset: { stage: 1 },
        focus: 'first',
      },
      {
        id: 'section',
        label: 'd)',
        question: t(
          tex`What impedance $Z_0'$ does the $\lambda/4$ section need, in ohms?`,
          tex`Quina impedància $Z_0'$ necessita el tram de $\lambda/4$, en ohms?`,
        ),
        check: numeric(zPrime, 0.02, 'Ω'),
        hint: t(
          tex`With the susceptance gone, the load is $1/G_L$. A $\lambda/4$ section turns $R$ into $Z_0'^2/R$.`,
          tex`Sense la susceptància, la càrrega és $1/G_L$. Un tram de $\lambda/4$ converteix $R$ en $Z_0'^2/R$.`,
        ),
        why: t(
          tex`What is left is $1/G_L = ${n(resistance, 1)}\ \Omega$. The section turns it into $Z_0'^2/${n(resistance, 1)}$, and that must be $${n(z0, 0)}\ \Omega$. The answer is the geometric mean of the two impedances it joins, $${n(zPrime, 1)}\ \Omega$. The resistance is $1/G_L$ and is larger than the $${n(load.re, 0)}\ \Omega$ printed in $Z_L$. Using $${n(load.re, 0)}\ \Omega$ would give $${n(Math.sqrt(z0 * load.re), 1)}\ \Omega$, the section for a load whose reactance was cancelled in series.`,
          tex`El que queda és $1/G_L = ${n(resistance, 1)}\ \Omega$. El tram ho converteix en $Z_0'^2/${n(resistance, 1)}$, i això ha de ser $${n(z0, 0)}\ \Omega$. La resposta és la mitjana geomètrica de les dues impedàncies que uneix, $${n(zPrime, 1)}\ \Omega$. La resistència és $1/G_L$ i és més gran que els $${n(load.re, 0)}\ \Omega$ que es veuen a $Z_L$. Amb $${n(load.re, 0)}\ \Omega$ sortirien $${n(Math.sqrt(z0 * load.re), 1)}\ \Omega$, el tram per a una càrrega amb la reactància cancel·lada en sèrie.`,
        ),
        equation: tex`Z_e\big|_{\lambda/4} = \frac{Z_0'^2}{R} = Z_0 \;\Rightarrow\; Z_0' = \sqrt{Z_0\,R} \qquad R = \frac{1}{G_L}`,
        result: tex`Z_0' = \sqrt{${n(z0, 0)} \times ${n(resistance, 1)}} = ${n(zPrime, 1)}\ \Omega`,
        preset: { stage: 2 },
        focus: 'second',
      },
      {
        id: 'power',
        label: 'e)',
        question: t(
          'By how many dB does the power in the load rise once it is matched?',
          'Quants dB puja la potència a la càrrega un cop adaptada?',
        ),
        check: numeric(gainDb, 0.03, 'dB'),
        hint: t(
          tex`Before matching the load takes $1 - |\rho_L|^2$ of the available power.`,
          tex`Abans d'adaptar, la càrrega agafa $1 - |\rho_L|^2$ de la potència disponible.`,
        ),
        why: t(
          tex`A canonical generator sends out its $${n(availableMw, 0)}$ mW whatever the load is. The load kept $1 - |\rho_L|^2 = ${n(1 - mag ** 2, 3)}$ of it, $${n(before, 1)}$ mW. The matching network is lossless, so afterwards all $${n(availableMw, 0)}$ mW end in the load. The rise is $${n(gainDb, 2)}$ dB. Even an echo as strong as this one costs less than $2$ dB.`,
          tex`Un generador canònic envia els seus $${n(availableMw, 0)}$ mW sigui quina sigui la càrrega. La càrrega se'n quedava $1 - |\rho_L|^2 = ${n(1 - mag ** 2, 3)}$, $${n(before, 1)}$ mW. La xarxa adaptadora no té pèrdues, de manera que després els $${n(availableMw, 0)}$ mW acaben tots a la càrrega. La pujada és de $${n(gainDb, 2)}$ dB. Fins i tot un eco tan fort com aquest costa menys de $2$ dB.`,
        ),
        equation: tex`P_L = P_{av}\left(1 - |\rho_L|^2\right) \qquad \Delta = -10\log\left(1 - |\rho_L|^2\right)`,
        result: tex`${n(before, 1)}\ \text{mW} \to ${n(availableMw, 0)}\ \text{mW} \qquad \Delta = ${n(gainDb, 2)}\ \text{dB}`,
        preset: { stage: 2 },
        focus: 'centre',
      },
    ],
    visual: {
      kind: 'matching',
      title: t(
        tex`B first, then $\lambda/4$`,
        tex`Primer B, després $\lambda/4$`,
      ),
      z0,
      rl: load.re,
      xl: load.im,
      network: 'shunt-quarter',
      networks: ['shunt-quarter'],
      frequencyHz,
      detune: false,
    },
  }
}

function lineThenQuarter(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const z0 = 75
  const load = complex(45, -60)
  const epsilonR = 2.25
  const frequencyHz = 900e6
  const zL = complex(load.re / z0, load.im / z0)
  const rho = reflection(zL)
  const mag = abs(rho)
  const roe = (1 + mag) / (1 - mag)
  // Solution 1 stops at the voltage minimum, the first one it meets here.
  const [line, quarter] = stepsOf('line-quarter', zL, 1)
  const [longLine, longQuarter] = stepsOf('line-quarter', zL, 0)
  const zMin = z0 / roe
  const zPrime = lineImpedance(quarter) * z0
  const lambdaCm = (3e8 / Math.sqrt(epsilonR) / frequencyHz) * 100
  const quarterCm = lambdaCm / 4

  return {
    id: 'line-then-quarter',
    code: 'M2',
    topic: 'matching',
    title: t(
      'Line section plus quarter-wave transformer',
      "Tram de línia i transformador de quart d'ona",
    ),
    scene: t(
      'Move along the line to a purely resistive point, then match it with a quarter-wave section.',
      "Mou-te per la línia fins a un punt purament resistiu i adapta'l amb un tram de quart d'ona.",
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'This version, a line and then a quarter wave, appears in 3 of the 8 finals from June 2023 to June 2026.',
        "Aquesta versió, una línia i després un quart d'ona, surt en 3 dels 8 finals de juny de 2023 a juny de 2026.",
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`A load $Z_L = ${cartesian(load, n)}\ \Omega$ ends a cable of $${n(z0, 0)}\ \Omega$ with $\varepsilon_r = ${n(epsilonR, 2)}$ at $${n(frequencyHz / 1e6, 0)}$ MHz. It is matched with a length $\ell$ of the same cable followed by a $\lambda/4$ section of impedance $Z_0'$ and the same dielectric.`,
        tex`Una càrrega $Z_L = ${cartesian(load, n)}\ \Omega$ acaba un cable de $${n(z0, 0)}\ \Omega$ amb $\varepsilon_r = ${n(epsilonR, 2)}$ a $${n(frequencyHz / 1e6, 0)}$ MHz. S'adapta amb una longitud $\ell$ del mateix cable seguida d'un tram de $\lambda/4$ d'impedància $Z_0'$ i el mateix dielèctric.`,
      ),
    ],
    givens: [
      {
        label: t('Load', 'Càrrega'),
        value: tex`$${cartesian(load, n)}\ \Omega$`,
      },
      { label: t('Cable', 'Cable'), value: tex`$${n(z0, 0)}\ \Omega$` },
      {
        label: t('Dielectric', 'Dielèctric'),
        value: tex`$\varepsilon_r = ${n(epsilonR, 2)}$`,
      },
      {
        label: t('Frequency', 'Freqüència'),
        value: tex`$${n(frequencyHz / 1e6, 0)}$ MHz`,
      },
    ],
    parts: [
      {
        id: 'rho',
        label: 'a)',
        question: t(
          'How large is the magnitude of the reflection coefficient at the load?',
          'Quant val el mòdul del coeficient de reflexió a la càrrega?',
        ),
        check: numeric(mag, 0.02, ''),
        hint: t(
          tex`Divide the magnitudes of $Z_L - Z_0$ and $Z_L + Z_0$.`,
          tex`Divideix els mòduls de $Z_L - Z_0$ i $Z_L + Z_0$.`,
        ),
        why: t(
          tex`The magnitude fixes the circle the line will walk on, and the angle fixes where the walk starts. Here $\rho_L = ${n(mag, 2)}\angle ${n(argDeg(rho), 0)}^\circ$, straight below the centre. A capacitive load always starts in the lower half of the plane.`,
          tex`El mòdul fixa el cercle per on caminarà la línia, i l'angle fixa on comença el camí. Aquí $\rho_L = ${n(mag, 2)}\angle ${n(argDeg(rho), 0)}^\circ$, just a sota del centre. Una càrrega capacitiva sempre comença a la meitat inferior del pla.`,
        ),
        equation: tex`\rho_L = \frac{Z_L - Z_0}{Z_L + Z_0} = \frac{${cartesian(complex(load.re - z0, load.im), n)}}{${cartesian(complex(load.re + z0, load.im), n)}}`,
        result: tex`\rho_L = ${n(mag, 2)}\angle ${n(argDeg(rho), 0)}^\circ`,
        preset: { solution: 1, stage: 0 },
        focus: 'load',
      },
      {
        id: 'which',
        label: 'b)',
        question: t(
          'Walking from the load toward the generator, what comes first?',
          'Caminant de la càrrega cap al generador, què es troba primer?',
        ),
        check: choice(
          [
            t('A voltage minimum', 'Un mínim de tensió'),
            t('A voltage maximum', 'Un màxim de tensió'),
            t('Both are equally far', 'Tots dos són igual de lluny'),
          ],
          2,
        ),
        hint: t(
          'Toward the generator is clockwise. Which end of the horizontal axis do you meet first?',
          "Cap al generador és el sentit horari. Quin extrem de l'eix horitzontal trobes primer?",
        ),
        why: t(
          tex`The walk is clockwise, and from the bottom of the circle clockwise leads to the left. On the left $\rho = -${n(mag, 2)}$, the echo opposes the incident wave and the voltage is at a minimum. The maximum is half a turn further, a quarter wavelength of extra line. An inductive load, in the upper half, would find the maximum first.`,
          tex`El camí va en sentit horari, i des de baix del cercle el sentit horari porta cap a l'esquerra. A l'esquerra $\rho = -${n(mag, 2)}$, l'eco s'oposa a l'ona incident i la tensió és mínima. El màxim és mitja volta més enllà, un quart de longitud d'ona més de línia. Una càrrega inductiva, a la meitat superior, trobaria primer el màxim.`,
        ),
        equation: tex`\rho(-d) = \rho_L\,e^{-j4\pi d/\lambda}`,
        result: tex`\rho_{\min} = -${n(mag, 2)} \qquad \rho_{\max} = +${n(mag, 2)}`,
        preset: { solution: 1, stage: 0 },
        focus: 'load',
      },
      {
        id: 'length',
        label: 'c)',
        question: t(
          tex`What is the shortest $\ell$, in wavelengths?`,
          tex`Quina és la $\ell$ més curta, en longituds d'ona?`,
        ),
        check: numeric(amount(line), 0.02, 'λ'),
        hint: t(
          tex`A full turn on the plane is $\lambda/2$ of line.`,
          tex`Una volta sencera al pla són $\lambda/2$ de línia.`,
        ),
        why: t(
          tex`From $${n(argDeg(rho), 0)}^\circ$ to $-180^\circ$ there are $${n(180 + argDeg(rho), 0)}^\circ$ clockwise, and the wave covers each piece of line twice, so a wavelength is worth $720^\circ$. That gives $\ell = ${n(amount(line), 3)}\lambda$. Counting $360^\circ$ per wavelength would double it. The other answer goes on to the maximum, $${n(amount(longLine), 3)}\lambda$, and needs $Z_0' = ${n(lineImpedance(longQuarter) * z0, 1)}\ \Omega$.`,
          tex`De $${n(argDeg(rho), 0)}^\circ$ a $-180^\circ$ hi ha $${n(180 + argDeg(rho), 0)}^\circ$ en sentit horari, i l'ona recorre cada tros de línia dues vegades, de manera que una longitud d'ona val $720^\circ$. Això dona $\ell = ${n(amount(line), 3)}\lambda$. Comptar $360^\circ$ per longitud d'ona donaria el doble. L'altra resposta segueix fins al màxim, $${n(amount(longLine), 3)}\lambda$, i necessita $Z_0' = ${n(lineImpedance(longQuarter) * z0, 1)}\ \Omega$.`,
        ),
        equation: tex`\frac{4\pi\ell}{\lambda} = \pi + \varphi_L \qquad \varphi_L = ${n(arg(rho), 3)}\ \text{rad}`,
        result: tex`\ell = \frac{${n(180 + argDeg(rho), 0)}^\circ}{720^\circ}\,\lambda = ${n(amount(line), 3)}\,\lambda`,
        preset: { solution: 1, stage: 1 },
        focus: 'first',
      },
      {
        id: 'section',
        label: 'd)',
        question: t(
          tex`What $Z_0'$ does the $\lambda/4$ section need there, in ohms?`,
          tex`Quina $Z_0'$ necessita allà el tram de $\lambda/4$, en ohms?`,
        ),
        check: numeric(zPrime, 0.02, 'Ω'),
        hint: t(
          tex`At a voltage minimum the line looks like $Z_0/\mathrm{ROE}$.`,
          tex`En un mínim de tensió la línia sembla $Z_0/\mathrm{ROE}$.`,
        ),
        why: t(
          tex`At the minimum the voltage is smallest and the current is largest, so the impedance is the smallest on the line, $Z_0/\mathrm{ROE} = ${n(zMin, 0)}\ \Omega$. The section has to join $${n(zMin, 0)}$ with $${n(z0, 0)}\ \Omega$, and their geometric mean is $${n(zPrime, 1)}\ \Omega$. It always lies between the two.`,
          tex`Al mínim la tensió és la més petita i el corrent el més gran, de manera que la impedància és la més petita de la línia, $Z_0/\mathrm{ROE} = ${n(zMin, 0)}\ \Omega$. El tram ha d'unir $${n(zMin, 0)}$ amb $${n(z0, 0)}\ \Omega$, i la mitjana geomètrica és $${n(zPrime, 1)}\ \Omega$. Sempre queda entre els dos valors.`,
        ),
        equation: tex`\mathrm{ROE} = \frac{1 + |\rho_L|}{1 - |\rho_L|} \qquad Z_{\min} = \frac{Z_0}{\mathrm{ROE}} \qquad Z_0' = \sqrt{Z_0\,Z_{\min}}`,
        result: tex`Z_0' = \sqrt{${n(z0, 0)} \times ${n(zMin, 0)}} = ${n(zPrime, 1)}\ \Omega`,
        preset: { solution: 1, stage: 2 },
        focus: 'second',
      },
      {
        id: 'centimetres',
        label: 'e)',
        question: t(
          'How long is the quarter-wave section, in centimetres?',
          "Quant fa de llarg el tram de quart d'ona, en centímetres?",
        ),
        check: numeric(quarterCm, 0.02, 'cm'),
        hint: t(
          tex`The wave is slower in the dielectric, $v = c/\sqrt{\varepsilon_r}$.`,
          tex`L'ona és més lenta al dielèctric, $v = c/\sqrt{\varepsilon_r}$.`,
        ),
        why: t(
          tex`The wavelength that counts is the one inside the cable, $\lambda = c/(f\sqrt{\varepsilon_r}) = ${n(lambdaCm, 1)}$ cm, and a quarter of it is $${n(quarterCm, 2)}$ cm. With the wavelength in air the section would be $${n(quarterCm * Math.sqrt(epsilonR), 2)}$ cm long and turn $\rho$ by much more than half a turn.`,
          tex`La longitud d'ona que compta és la de dins del cable, $\lambda = c/(f\sqrt{\varepsilon_r}) = ${n(lambdaCm, 1)}$ cm, i una quarta part són $${n(quarterCm, 2)}$ cm. Amb la longitud d'ona a l'aire el tram faria $${n(quarterCm * Math.sqrt(epsilonR), 2)}$ cm i giraria $\rho$ força més de mitja volta.`,
        ),
        equation: tex`\lambda = \frac{c}{f\sqrt{\varepsilon_r}} \qquad \ell_{\lambda/4} = \frac{\lambda}{4}`,
        result: tex`\ell_{\lambda/4} = \frac{${n(lambdaCm, 2)}\ \text{cm}}{4} = ${n(quarterCm, 2)}\ \text{cm}`,
        preset: { solution: 1, stage: 2 },
        focus: 'second',
      },
    ],
    visual: {
      kind: 'matching',
      title: t(
        tex`A line, then $\lambda/4$`,
        tex`Una línia i després $\lambda/4$`,
      ),
      z0,
      rl: load.re,
      xl: load.im,
      network: 'line-quarter',
      networks: ['line-quarter'],
      frequencyHz: null,
      detune: false,
    },
  }
}

function stubMatch(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const z0 = 50
  const load = complex(25, -50)
  const frequencyHz = 1e9
  const zL = complex(load.re / z0, load.im / z0)
  const rho = reflection(zL)
  const mag = abs(rho)
  const [line, shunt] = stepsOf('line-shunt', zL, 0)
  const [longLine, longShunt] = stepsOf('line-shunt', zL, 1)
  const b1 = -amount(shunt)
  const stub = stubLength(amount(shunt), 'short')
  const wrongStub = stubLength(-amount(shunt), 'short')
  const coilNh =
    componentFromSusceptance(amount(shunt) / z0, frequencyHz).value * 1e9
  const landing = 90 + (Math.atan(b1 / 2) * 180) / Math.PI
  const otherPf =
    componentFromSusceptance(amount(longShunt) / z0, frequencyHz).value * 1e12

  return {
    id: 'stub-match',
    code: 'M3',
    topic: 'matching',
    title: t('Single shorted-stub match', 'Adaptació amb un stub en curt'),
    scene: t(
      'Rotate to the g = 1 circle along the main line and cancel the remaining susceptance with a shorted stub.',
      'Gira fins al cercle g = 1 per la línia principal i cancel·la la susceptància restant amb un stub en curtcircuit.',
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'A stub length or a line with one reactive element appears in 3 of the 8 finals from June 2023 to June 2026.',
        "La longitud d'un stub o una línia amb un sol element reactiu surt en 3 dels 8 finals de juny de 2023 a juny de 2026.",
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`A load $Z_L = ${cartesian(load, n)}\ \Omega$ is connected to a line of $${n(z0, 0)}\ \Omega$ at $${n(frequencyHz / 1e9, 0)}$ GHz. A stub of the same line, shorted at its far end, is placed in parallel at a distance $\ell$ from the load. Take the solution with the shorter $\ell$.`,
        tex`Una càrrega $Z_L = ${cartesian(load, n)}\ \Omega$ es connecta a una línia de $${n(z0, 0)}\ \Omega$ a $${n(frequencyHz / 1e9, 0)}$ GHz. Es posa un stub de la mateixa línia, acabat en curtcircuit, en paral·lel a una distància $\ell$ de la càrrega. Agafa la solució amb la $\ell$ més curta.`,
      ),
    ],
    givens: [
      {
        label: t('Load', 'Càrrega'),
        value: tex`$${cartesian(load, n)}\ \Omega$`,
      },
      {
        label: t('Line and stub', 'Línia i stub'),
        value: tex`$${n(z0, 0)}\ \Omega$`,
      },
      {
        label: t('Stub end', "Final de l'stub"),
        value: t('short circuit', 'curtcircuit'),
      },
      {
        label: t('Frequency', 'Freqüència'),
        value: tex`$${n(frequencyHz / 1e9, 0)}$ GHz`,
      },
    ],
    parts: [
      {
        id: 'susceptance',
        label: 'a)',
        question: t(
          tex`Where the normalized conductance of the line is $1$, how large is the normalized susceptance $|\bar B_1|$?`,
          tex`Al punt on la conductància normalitzada de la línia és $1$, quant val la susceptància normalitzada $|\bar B_1|$?`,
        ),
        check: numeric(b1, 0.02, ''),
        hint: t(
          tex`It only depends on $|\rho_L|$, and the formula is on the sheet.`,
          tex`Només depèn de $|\rho_L|$, i la fórmula és al formulari.`,
        ),
        why: t(
          tex`Walking along the line keeps $|\rho_L| = ${n(mag, 3)}$. The stub can only add susceptance, so it is useful where the conductance is already right. That is where the walk crosses the circle $g = 1$. The size of $|\rho|$ there fixes the susceptance, $|\bar B_1| = 2|\rho_L|/\sqrt{1 - |\rho_L|^2} = ${n(b1, 3)}$.`,
          tex`Caminar per la línia manté $|\rho_L| = ${n(mag, 3)}$. L'stub només pot afegir susceptància, i per això serveix on la conductància ja és la bona. És on el camí talla el cercle $g = 1$. El valor de $|\rho|$ hi fixa la susceptància, $|\bar B_1| = 2|\rho_L|/\sqrt{1 - |\rho_L|^2} = ${n(b1, 3)}$.`,
        ),
        equation: tex`\bar Y_1 = 1 + j\bar B_1 \;\Rightarrow\; |\rho_L| = \frac{|\bar B_1|}{\sqrt{4 + \bar B_1^2}} \;\Rightarrow\; |\bar B_1| = \frac{2|\rho_L|}{\sqrt{1 - |\rho_L|^2}}`,
        result: tex`|\bar B_1| = \frac{2 \times ${n(mag, 3)}}{\sqrt{1 - ${n(mag, 3)}^2}} = ${n(b1, 3)}`,
        preset: { solution: 0, stage: 0 },
        focus: 'load',
      },
      {
        id: 'distance',
        label: 'b)',
        question: t(
          tex`What is the shortest distance $\ell$, in wavelengths?`,
          tex`Quina és la distància $\ell$ més curta, en longituds d'ona?`,
        ),
        check: numeric(amount(line), 0.03, 'λ'),
        hint: t(
          tex`The two crossings are at the angles $\pm(90^\circ + \arctan(|\bar B_1|/2))$. Go clockwise.`,
          tex`Els dos talls són als angles $\pm(90^\circ + \arctan(|\bar B_1|/2))$. Ves en sentit horari.`,
        ),
        why: t(
          tex`The load is at $${n(argDeg(rho), 1)}^\circ$ and the first crossing clockwise is at $-${n(landing, 1)}^\circ$. The turn of $${n(landing + argDeg(rho), 1)}^\circ$, at $720^\circ$ per wavelength, is $${n(amount(line), 4)}\lambda$. The other crossing is $${n(amount(longLine), 3)}\lambda$ from the load and needs a susceptance of the opposite sign.`,
          tex`La càrrega és a $${n(argDeg(rho), 1)}^\circ$ i el primer tall en sentit horari és a $-${n(landing, 1)}^\circ$. El gir de $${n(landing + argDeg(rho), 1)}^\circ$, a $720^\circ$ per longitud d'ona, són $${n(amount(line), 4)}\lambda$. L'altre tall és a $${n(amount(longLine), 3)}\lambda$ de la càrrega i necessita una susceptància de signe contrari.`,
        ),
        equation: tex`\ell = \frac{\lambda}{4\pi}\left(\frac{\pi}{2} + \arctan\frac{|\bar B_1|}{2} + \varphi_L\right) \qquad \bar B_1 > 0`,
        result: tex`\ell = \frac{${n(landing, 1)}^\circ - ${n(-argDeg(rho), 1)}^\circ}{720^\circ}\,\lambda = ${n(amount(line), 4)}\,\lambda`,
        trap: t(
          tex`The December 2026 sheet prints $\lambda/4$ in front of this bracket. With the angles in radians the factor has to be $\lambda/(4\pi)$, because $4\pi$ is the turn of $\rho$ in one wavelength.`,
          tex`El formulari de desembre de 2026 imprimeix $\lambda/4$ davant d'aquest parèntesi. Amb els angles en radians el factor ha de ser $\lambda/(4\pi)$, perquè $4\pi$ és el gir de $\rho$ en una longitud d'ona.`,
        ),
        preset: { solution: 0, stage: 1 },
        focus: 'first',
      },
      {
        id: 'sign',
        label: 'c)',
        question: t(
          'What normalized susceptance does the stub have to present there?',
          "Quina susceptància normalitzada hi ha de presentar l'stub?",
        ),
        check: choice(
          [tex`$-${n(b1, 2)}$`, tex`$+${n(b1, 2)}$`, tex`$-${n(1 / b1, 2)}$`],
          0,
        ),
        hint: t(
          tex`At that point the line shows $1 + j\bar B_1$ with $\bar B_1 > 0$, and the sum has to be $1$.`,
          tex`En aquell punt la línia presenta $1 + j\bar B_1$ amb $\bar B_1 > 0$, i la suma ha de ser $1$.`,
        ),
        why: t(
          tex`The first crossing is in the lower half of the plane, where the susceptance is positive. The line shows $1 + j${n(b1, 2)}$ and the stub has to take the imaginary part away, so it presents $-j${n(b1, 2)}$. $\bar B_1$ belongs to the line and the stub carries the opposite sign. Adding $+j${n(b1, 2)}$ would double the susceptance and make the echo larger.`,
          tex`El primer tall és a la meitat inferior del pla, on la susceptància és positiva. La línia presenta $1 + j${n(b1, 2)}$ i l'stub n'ha de treure la part imaginària, de manera que presenta $-j${n(b1, 2)}$. $\bar B_1$ és de la línia i l'stub porta el signe contrari. Afegir-hi $+j${n(b1, 2)}$ doblaria la susceptància i faria l'eco més gran.`,
        ),
        equation: tex`\bar Y_1 + j\bar B_{stub} = 1 \;\Rightarrow\; \bar B_{stub} = -\bar B_1`,
        result: tex`\bar B_{stub} = -${n(b1, 3)}`,
        preset: { solution: 0, stage: 1 },
        focus: 'first',
      },
      {
        id: 'stub',
        label: 'd)',
        question: t(
          'How long is the shorted stub, in wavelengths?',
          "Quant fa l'stub en curt, en longituds d'ona?",
        ),
        check: numeric(stub, 0.03, 'λ'),
        hint: t(
          tex`A shorted line has $\bar Y = -j\cot(\beta d)$.`,
          tex`Una línia en curt té $\bar Y = -j\cot(\beta d)$.`,
        ),
        why: t(
          tex`A shorted line shows $jZ_0\tan(\beta d)$, so its admittance is $-j\cot(\beta d)/Z_0$. Setting $\cot(\beta d) = ${n(b1, 3)}$ gives $\beta d = ${n(stub * 360, 1)}^\circ$ and $d = ${n(stub, 4)}\lambda$. A shorted stub under $\lambda/4$ is a coil, which agrees with the negative sign. With the wrong sign the stub would come out at $${n(wrongStub, 3)}\lambda$.`,
          tex`Una línia en curt presenta $jZ_0\tan(\beta d)$, i la seva admitància és $-j\cot(\beta d)/Z_0$. Amb $\cot(\beta d) = ${n(b1, 3)}$ surt $\beta d = ${n(stub * 360, 1)}^\circ$ i $d = ${n(stub, 4)}\lambda$. Un stub en curt de menys de $\lambda/4$ és una bobina, i això lliga amb el signe negatiu. Amb el signe canviat l'stub faria $${n(wrongStub, 3)}\lambda$.`,
        ),
        equation: tex`-\cot(\beta d) = \bar B_{stub} \;\Rightarrow\; d = \frac{\lambda}{2\pi}\arctan\frac{1}{\bar B_1}`,
        result: tex`d = \frac{${n(stub * 360, 1)}^\circ}{360^\circ}\,\lambda = ${n(stub, 4)}\,\lambda`,
        preset: { solution: 0, stage: 2 },
        focus: 'second',
      },
      {
        id: 'coil',
        after: 'sign',
        label: 'e)',
        question: t(
          'If a coil replaces the stub, how large is it, in nH?',
          "Si una bobina substitueix l'stub, quant val, en nH?",
        ),
        check: numeric(coilNh, 0.03, 'nH'),
        hint: t(
          tex`Undo the normalization, $|B| = ${n(b1, 2)}/Z_0$.`,
          tex`Desfés la normalització, $|B| = ${n(b1, 2)}/Z_0$.`,
        ),
        why: t(
          tex`In siemens the size of the susceptance is $${n(b1, 3)}/${n(z0, 0)} = ${n((b1 / z0) * 1000, 1)}$ mS, with a negative sign because it is a coil, and $|B| = 1/(\omega L)$. At $${n(frequencyHz / 1e9, 0)}$ GHz that is $${n(coilNh, 2)}$ nH. The other crossing would take a capacitor of $${n(otherPf, 1)}$ pF.`,
          tex`En siemens el valor absolut de la susceptància és $${n(b1, 3)}/${n(z0, 0)} = ${n((b1 / z0) * 1000, 1)}$ mS, amb signe negatiu perquè és una bobina, i $|B| = 1/(\omega L)$. A $${n(frequencyHz / 1e9, 0)}$ GHz són $${n(coilNh, 2)}$ nH. L'altre tall demanaria un condensador de $${n(otherPf, 1)}$ pF.`,
        ),
        equation: tex`|B| = \frac{|\bar B|}{Z_0} = \frac{1}{\omega L} \;\Rightarrow\; L = \frac{Z_0}{2\pi f\,|\bar B|}`,
        result: tex`L = \frac{${n(z0, 0)}}{2\pi \times ${n(frequencyHz / 1e9, 0)}\ \text{GHz} \times ${n(b1, 3)}} = ${n(coilNh, 2)}\ \text{nH}`,
        preset: { solution: 0, stage: 2 },
        focus: 'second',
      },
    ],
    visual: {
      kind: 'matching',
      title: t('A line, then a stub', 'Una línia i després un stub'),
      z0,
      rl: load.re,
      xl: load.im,
      network: 'line-shunt',
      networks: ['line-shunt'],
      frequencyHz,
      detune: false,
    },
  }
}

function lNetwork(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const z0 = 50
  const load = complex(12, -20)
  const frequencyHz = 2.4e9
  const zL = complex(load.re / z0, load.im / z0)
  const [series, shunt] = stepsOf('l-series-first', zL, 0)
  const total = amount(series) + zL.im
  const xOhm = amount(series) * z0
  const coilNh = componentFromReactance(xOhm, frequencyHz).value * 1e9
  const picofarads =
    componentFromSusceptance(amount(shunt) / z0, frequencyHz).value * 1e12
  const mag = abs(reflection(zL))
  const g = div(ONE, zL).re

  return {
    id: 'l-network',
    code: 'M4',
    topic: 'matching',
    title: t(
      'L-network for a low-impedance load',
      'Xarxa en L per a una impedància baixa',
    ),
    scene: t(
      'Choose the valid L-network order for a low-impedance transistor input and find both reactive elements.',
      "Tria l'ordre vàlid de la xarxa en L per a una impedància baixa i calcula tots dos elements reactius.",
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'An L network appears in 1 of the 8 finals from June 2023 to June 2026, and its formulas are on the sheet.',
        'Una xarxa en L surt en 1 dels 8 finals de juny de 2023 a juny de 2026, i les fórmules són al formulari.',
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`The input of an amplifier is $Z_L = ${cartesian(load, n)}\ \Omega$ at $${n(frequencyHz / 1e9, 1)}$ GHz. It has to be matched to a line of $${n(z0, 0)}\ \Omega$ with one coil and one capacitor.`,
        tex`L'entrada d'un amplificador és $Z_L = ${cartesian(load, n)}\ \Omega$ a $${n(frequencyHz / 1e9, 1)}$ GHz. S'ha d'adaptar a una línia de $${n(z0, 0)}\ \Omega$ amb una bobina i un condensador.`,
      ),
    ],
    givens: [
      {
        label: t('Load', 'Càrrega'),
        value: tex`$${cartesian(load, n)}\ \Omega$`,
      },
      { label: t('Line', 'Línia'), value: tex`$${n(z0, 0)}\ \Omega$` },
      {
        label: t('Frequency', 'Freqüència'),
        value: tex`$${n(frequencyHz / 1e9, 1)}$ GHz`,
      },
    ],
    parts: [
      {
        id: 'order',
        label: 'a)',
        question: t(
          'Which part has to be connected directly to the load?',
          "Quina peça ha d'anar connectada directament a la càrrega?",
        ),
        check: choice(
          [
            t('The one in series', 'La que va en sèrie'),
            t('The one in parallel', 'La que va en paral·lel'),
            t('Either of them', 'Qualsevol de les dues'),
          ],
          2,
        ),
        hint: t(
          tex`Compare $R_L/Z_0$ and $G_L Z_0$ with $1$.`,
          tex`Compara $R_L/Z_0$ i $G_L Z_0$ amb $1$.`,
        ),
        why: t(
          tex`An element in series changes the reactance and leaves the resistance alone. With $\bar R_L = ${n(zL.re, 2)} < 1$, some value of $X$ brings the conductance to exactly $1$, and then one element in parallel finishes. Starting in parallel the conductance would stay at $\bar G_L = ${n(g, 2)}$. An element in series can only finish if the resistance reaches $1$, and with $\bar G_L > 1$ the resistance is never above $1/\bar G_L$.`,
          tex`Un element en sèrie canvia la reactància i no toca la resistència. Amb $\bar R_L = ${n(zL.re, 2)} < 1$, algun valor de $X$ porta la conductància exactament a $1$, i llavors un element en paral·lel ho acaba. Si comences en paral·lel, la conductància es queda a $\bar G_L = ${n(g, 2)}$. Un element en sèrie només ho pot acabar si la resistència arriba a $1$, i amb $\bar G_L > 1$ la resistència no passa mai de $1/\bar G_L$.`,
        ),
        equation: tex`\bar R_L < 1:\ X\ \to\ B \qquad\qquad \bar G_L < 1:\ B\ \to\ X`,
        result: tex`\bar R_L = ${n(zL.re, 2)} < 1 \qquad \bar G_L = ${n(g, 2)} > 1`,
        preset: { network: -1 },
        focus: 'load',
      },
      {
        id: 'reactance',
        after: 'order',
        label: 'b)',
        question: t(
          'What positive reactance goes in series, in ohms?',
          'Quina reactància positiva va en sèrie, en ohms?',
        ),
        check: numeric(xOhm, 0.02, 'Ω'),
        hint: t(
          tex`The total reactance must be $\pm\sqrt{\bar R_L(1 - \bar R_L)}$, and the load already brings some.`,
          tex`La reactància total ha de ser $\pm\sqrt{\bar R_L(1 - \bar R_L)}$, i la càrrega ja n'aporta una part.`,
        ),
        why: t(
          tex`For the conductance to be $1$ the total reactance has to be $\pm\sqrt{${n(zL.re, 2)} \times ${n(1 - zL.re, 2)}} = \pm${n(total, 3)}$. The load already has $${n(zL.im, 1)}$, so the coil brings $${n(total, 3)} + ${n(-zL.im, 1)} = ${n(amount(series), 3)}$, or $${n(xOhm, 1)}\ \Omega$. Using $${n(total * z0, 1)}\ \Omega$ directly would forget the reactance that comes with the load.`,
          tex`Perquè la conductància sigui $1$, la reactància total ha de ser $\pm\sqrt{${n(zL.re, 2)} \times ${n(1 - zL.re, 2)}} = \pm${n(total, 3)}$. La càrrega ja té $${n(zL.im, 1)}$, de manera que la bobina hi posa $${n(total, 3)} + ${n(-zL.im, 1)} = ${n(amount(series), 3)}$, és a dir $${n(xOhm, 1)}\ \Omega$. Fer servir directament $${n(total * z0, 1)}\ \Omega$ seria oblidar la reactància que ja porta la càrrega.`,
        ),
        equation: tex`\bar X = -\bar X_L \pm \sqrt{\bar R_L(1 - \bar R_L)}`,
        result: tex`\bar X = ${n(-zL.im, 1)} + ${n(total, 3)} = ${n(amount(series), 3)} \qquad X = ${n(xOhm, 1)}\ \Omega`,
        preset: { solution: 0, stage: 1 },
        focus: 'first',
      },
      {
        id: 'coil',
        after: 'order',
        label: 'c)',
        question: t(
          'Which coil gives that reactance, in nH?',
          'Quina bobina dona aquesta reactància, en nH?',
        ),
        check: numeric(coilNh, 0.03, 'nH'),
        hint: t(tex`Use $X = \omega L$.`, tex`Fes servir $X = \omega L$.`),
        why: t(
          tex`At $${n(frequencyHz / 1e9, 1)}$ GHz each nanohenry is worth $${n(2 * Math.PI * frequencyHz * 1e-9, 1)}\ \Omega$, so $${n(xOhm, 1)}\ \Omega$ takes $${n(coilNh, 2)}$ nH. Parts this small are a few millimetres of track, and that is why this kind of network fits next to a transistor.`,
          tex`A $${n(frequencyHz / 1e9, 1)}$ GHz cada nanohenry val $${n(2 * Math.PI * frequencyHz * 1e-9, 1)}\ \Omega$, de manera que $${n(xOhm, 1)}\ \Omega$ demanen $${n(coilNh, 2)}$ nH. Una peça tan petita són uns mil·límetres de pista, i per això aquesta mena de xarxa cap al costat d'un transistor.`,
        ),
        equation: tex`L = \frac{X}{2\pi f}`,
        result: tex`L = \frac{${n(xOhm, 1)}}{2\pi \times ${n(frequencyHz / 1e9, 1)}\ \text{GHz}} = ${n(coilNh, 2)}\ \text{nH}`,
        preset: { solution: 0, stage: 1 },
        focus: 'first',
      },
      {
        id: 'capacitor',
        after: 'order',
        label: 'd)',
        question: t(
          'Which capacitor goes in parallel, in pF?',
          'Quin condensador va en paral·lel, en pF?',
        ),
        check: numeric(picofarads, 0.03, 'pF'),
        hint: t(
          tex`After the coil the admittance is $1 - j\bar B$. The capacitor removes the $-j\bar B$.`,
          tex`Després de la bobina l'admitància és $1 - j\bar B$. El condensador treu el $-j\bar B$.`,
        ),
        why: t(
          tex`After the coil the impedance is $${n(zL.re, 2)} + j${n(total, 3)}$ and its inverse is $1 - j${n(amount(shunt), 3)}$. The capacitor adds $+j${n(amount(shunt), 3)}$ and the point lands on the centre. In real units, $${n((amount(shunt) / z0) * 1000, 1)}$ mS at $${n(frequencyHz / 1e9, 1)}$ GHz is $${n(picofarads, 2)}$ pF. The load used to reflect $${n(mag ** 2 * 100, 0)}\,\%$ of the power and now reflects nothing.`,
          tex`Després de la bobina la impedància és $${n(zL.re, 2)} + j${n(total, 3)}$ i la inversa és $1 - j${n(amount(shunt), 3)}$. El condensador hi suma $+j${n(amount(shunt), 3)}$ i el punt cau al centre. En unitats reals, $${n((amount(shunt) / z0) * 1000, 1)}$ mS a $${n(frequencyHz / 1e9, 1)}$ GHz són $${n(picofarads, 2)}$ pF. La càrrega reflectia el $${n(mag ** 2 * 100, 0)}\,\%$ de la potència i ara no reflecteix res.`,
        ),
        equation: tex`\bar B = \frac{\bar X + \bar X_L}{\bar R_L^2 + (\bar X + \bar X_L)^2} \qquad C = \frac{\bar B}{2\pi f Z_0}`,
        result: tex`\bar B = \frac{${n(total, 3)}}{${n(zL.re, 2)}^2 + ${n(total, 3)}^2} = ${n(amount(shunt), 3)} \qquad C = ${n(picofarads, 2)}\ \text{pF}`,
        preset: { solution: 0, stage: 2 },
        focus: 'second',
      },
    ],
    visual: {
      kind: 'matching',
      title: t('L-network matching path', 'Camí de la xarxa en L'),
      z0,
      rl: load.re,
      xl: load.im,
      network: 'l-series-first',
      networks: ['l-series-first', 'l-shunt-first'],
      frequencyHz,
      detune: false,
    },
  }
}

export const matchingDrills: readonly ((locale: Locale) => Drill)[] = [
  quarterWaveCancel,
  lineThenQuarter,
  stubMatch,
  lNetwork,
]
