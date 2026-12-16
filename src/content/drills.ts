import type {
  Drill,
  DrillCheck,
  Locale,
  PatternCut,
} from '@/content/drill-types.ts'
import { fromDb, toDb, wattsToDbm } from '@/domain/antennas/decibels.ts'
import {
  distanceForField,
  effectiveArea,
  directivityFromEffectiveArea,
  linkLadder,
  type LinkSpec,
  powerDensityFromField,
  radiatedPower,
  radiatedPowerFromDensity,
  reflectedFraction,
  reflectionMagnitude,
  returnLossDb,
  wavelength,
} from '@/domain/antennas/link.ts'
import {
  BOLTZMANN,
  celsiusToKelvin,
  figureTemperature,
  lineLossForReceiverShare,
  noiseChain,
  type NoiseChainResult,
  noisePower,
  type NoiseStageSpec,
  signalToNoiseLoss,
  T0,
  terminalTemperature,
} from '@/domain/antennas/noise.ts'
import {
  beamArea,
  cosPowerBeamwidthDeg,
  cosPowerDirectivity,
  cutPeakDeg,
  type CutShape,
  cutValue,
  directivityFromBeamwidths,
  directivityFromField,
  directivityFromPattern,
  gain,
  halfPowerBeam,
} from '@/domain/antennas/patterns.ts'
import {
  DETECTOR_RANGE_MV,
  detectorDb,
  detectorRatio,
  detectorVoltage,
  polarizationCoefficient,
  rotationFromCoefficientDeg,
} from '@/domain/antennas/polarization.ts'

/**
 * The drills of the antenna block, as a study path from the pattern to the
 * noise. Statements are quoted as printed (Catalan or Spanish) and
 * translated for `en`; every other string exists in both languages. No
 * result is typed by hand: each number below is computed by
 * `src/domain/antennas/` from the data of the statement.
 */

const tex = String.raw

type Translate = (en: string, ca: string) => string

interface Kit {
  readonly t: Translate
  /** A number for TeX: fixed decimals, decimal comma in Catalan. */
  readonly n: (value: number, decimals: number) => string
}

function kit(locale: Locale): Kit {
  return {
    t: (en, ca) => (locale === 'en' ? en : ca),
    n: (value, decimals) => {
      const text = value.toFixed(decimals)
      const clean = Number(text) === 0 ? (0).toFixed(decimals) : text
      return locale === 'ca' ? clean.replace('.', '{,}') : clean
    },
  }
}

const numeric = (
  answer: number,
  tolerance: number,
  unit: string,
): DrillCheck => ({ kind: 'numeric', answer, tolerance, unit })

/**
 * A choice check. The first option is the right one; `position` is where
 * it is shown, so the right answer does not always sit on the same button.
 */
function choice(
  options: readonly [string, ...string[]],
  position: number,
): DrillCheck {
  const [right, ...wrong] = options
  return {
    kind: 'choice',
    options: [...wrong.slice(0, position), right, ...wrong.slice(position)],
    correct: position,
  }
}

const RAD = Math.PI / 180

/** The −3 dB beam of a cut. Every cut used below has one. */
function beamOf(shape: CutShape, n = 1) {
  const beam = halfPowerBeam(
    (deg) => cutValue(shape, deg, n),
    cutPeakDeg(shape),
  )
  if (beam === null) {
    throw new Error(`${shape} has no half-power points`)
  }
  return beam
}

function rowOf(chain: NoiseChainResult, id: string) {
  const row = chain.rows.find((r) => r.id === id)
  if (row === undefined) {
    throw new Error(`no noise stage ${id}`)
  }
  return row
}

function stepOf(spec: LinkSpec, id: string) {
  const step = linkLadder(spec).steps.find((s) => s.id === id)
  if (step === undefined) {
    throw new Error(`no link step ${id}`)
  }
  return step
}

/* -------------------------------------------------------------------------- */
/* A1. Collection, problems 1 and 2: t = cosⁿθ over the upper hemisphere       */
/* -------------------------------------------------------------------------- */

function cosHemisphere(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const efficiency = 0.85
  const beam = beamOf('cos-n', 1)
  const dMax = cosPowerDirectivity(1)
  const g = gain(dMax, efficiency)
  const widthN1 = cosPowerBeamwidthDeg(1)
  const approxN1 = directivityFromBeamwidths(widthN1, widthN1)
  const widthN8 = cosPowerBeamwidthDeg(8)
  const approxN8 = directivityFromBeamwidths(widthN8, widthN8)
  const exactN8 = cosPowerDirectivity(8)

  const cut = (id: string, label: string, quarterAxis: string): PatternCut => ({
    id,
    label,
    shape: 'cos-n',
    angleSymbol: 'θ',
    zeroAxis: 'z',
    quarterAxis,
    formula: tex`t(\theta) = \cos^n\theta`,
  })

  return {
    id: 'cos-hemisphere',
    code: 'A1',
    topic: 'pattern',
    title: t(
      'A beam that fades as the cosine',
      "Un feix que s'apaga com el cosinus",
    ),
    scene: t(
      'An antenna radiates only upward and less and less toward the horizon. How wide is its beam, and how much does it concentrate the power?',
      "Una antena radia només cap amunt i cada cop menys cap a l'horitzó. Quina amplada té el feix i quant concentra la potència?",
    ),
    source: {
      kind: 'collection',
      label: t(
        'Problem collection, antennas',
        'Col·lecció de problemes, antenes',
      ),
      detail: t(
        'Problems 1 and 2, page 30. Printed results on page 35.',
        'Problemes 1 i 2, pàgina 30. Resultats impresos a la pàgina 35.',
      ),
    },
    statementLang: locale === 'en' ? 'en' : 'es',
    statement:
      locale === 'en'
        ? [
            tex`1) The power density radiated by an antenna placed at the origin of coordinates is given by $\wp(\theta,\phi) = A\,\dfrac{\cos\theta}{r^2}$ for $0 \le \theta \le \pi/2$ and $0 \le \phi \le 2\pi$, where $A$ is a constant with units of W. For values of $\theta$ and $\phi$ outside the stated range the power density is zero. Assuming that in the direction of maximum radiation the electric field has an "x" component and the magnetic field a "y" component, find the following parameters:`,
            tex`a. The $-3$ dB beamwidth in the E plane and in the H plane. b. The directivity as a function of the angles $\theta$ and $\phi$. c. The maximum directivity of the antenna. d. The gain of the antenna if the efficiency is $85\,\%$.`,
            tex`2) The radiation pattern of an antenna has the form $t(\theta,\phi) = \cos^n(\theta)$ for $\theta$ between $0$ and $\pi/2$, and $0$ for $\theta$ between $\pi/2$ and $\pi$. Find the expression of the directivity of the antenna, exactly and approximately (from the beamwidths in two orthogonal planes).`,
          ]
        : [
            tex`1) La densidad de potencia radiada por una antena situada en el origen de coordenadas viene dada por la expresión: $\wp(\theta,\phi) = A\,\dfrac{\cos\theta}{r^2}$ para $0 \le \theta \le \pi/2$ y $0 \le \phi \le 2\pi$ donde A es una constante con unidades de W. Para valores de θ y φ fuera del margen especificado, la densidad de potencia es nula. Si se supone que en la dirección de máxima radiación el campo eléctrico tiene componente "x" y el magnético "y", determinar los siguientes parámetros:`,
            tex`a. El ancho de haz a $-3$ dB en el plano E y H. b. La directividad en función de los ángulos θ y φ. c. La directividad máxima de la antena. d. La ganancia de la antena si la eficiencia es del 85% .`,
            tex`2) El diagrama de radiación de una antena es de la forma $t(\theta,\phi)=\cos^n(\theta)$ para θ comprendido entre 0 y π/2 y 0 para θ comprendido entre π/2 y π. Encontrar la expresión de la directividad de la antena de forma exacta y aproximada (a partir de los anchos de haz en dos planos ortogonales).`,
          ],
    givens: [
      {
        label: t('Power density', 'Densitat de potència'),
        value: tex`$\wp = A\cos\theta/r^2$, $0 \le \theta \le \pi/2$`,
      },
      {
        label: t('Fields at the maximum', 'Camps al màxim'),
        value: t(
          tex`$\vec E$ along x, $\vec H$ along y`,
          tex`$\vec E$ segons x, $\vec H$ segons y`,
        ),
      },
      {
        label: t('Efficiency', 'Eficiència'),
        value: tex`$\eta = ${n(efficiency, 2)}$`,
      },
      {
        label: t('Pattern of problem 2', 'Diagrama del problema 2'),
        value: tex`$t = \cos^n\theta$, $0 \le \theta \le \pi/2$`,
      },
    ],
    parts: [
      {
        id: 'beamwidth',
        label: 'a)',
        question: t(
          'On the plane XZ, how many degrees separate the two directions where the power density has fallen to half of its maximum?',
          'Al pla XZ, quants graus separen les dues direccions on la densitat de potència ha caigut a la meitat del màxim?',
        ),
        check: numeric(beam.widthDeg, 0.01, '°'),
        hint: t(
          tex`Half the power means $t = \cos\theta = ${n(0.5, 1)}$. The beam has two edges, one on each side of the z axis.`,
          tex`Meitat de potència vol dir $t = \cos\theta = ${n(0.5, 1)}$. El feix té dues vores, una a cada costat de l'eix z.`,
        ),
        why: t(
          tex`The beamwidth answers a plain question, over what angle does the antenna keep at least half of its best power density. On the polar plot the curve is $t = \cos\theta$, and the half-power circle cuts it where $\cos\theta = ${n(0.5, 1)}$, at $\theta = ${n(beam.upperDeg, 0)}^\circ$ on each side of the z axis. The width is the whole opening between the two marks, $${n(beam.widthDeg, 0)}^\circ$. Stopping at $${n(beam.upperDeg, 0)}^\circ$ gives only the half angle from the axis to one edge.`,
          tex`L'ample de feix respon una pregunta senzilla, en quin angle l'antena manté almenys la meitat de la seva millor densitat de potència. Al diagrama polar la corba és $t = \cos\theta$, i el cercle de meitat de potència la talla on $\cos\theta = ${n(0.5, 1)}$, a $\theta = ${n(beam.upperDeg, 0)}^\circ$ a cada costat de l'eix z. L'amplada és tota l'obertura entre les dues marques, $${n(beam.widthDeg, 0)}^\circ$. Si et quedes en $${n(beam.upperDeg, 0)}^\circ$ només tens el semiangle, de l'eix fins a una vora.`,
        ),
        equation: tex`t(\theta) = \cos\theta = \tfrac12 \;\Rightarrow\; \theta_3 = ${n(beam.upperDeg, 0)}^\circ \qquad \Delta\theta_{-3\,\text{dB}} = 2\,\theta_3`,
        result: tex`\Delta\theta^{E}_{-3\,\text{dB}} = \Delta\theta^{H}_{-3\,\text{dB}} = ${n(beam.widthDeg, 0)}^\circ`,
        trap: t(
          tex`The data is a power density, so $t$ is already a power ratio and $-3$ dB is $t = ${n(0.5, 1)}$. A field pattern has to be squared first.`,
          tex`La dada és una densitat de potència, de manera que $t$ ja és una relació de potències i $-3$ dB és $t = ${n(0.5, 1)}$. Un diagrama de camp s'ha d'elevar primer al quadrat.`,
        ),
        preset: { n: 1, cut: 0, probeDeg: beam.upperDeg },
        focus: 'beamwidth',
      },
      {
        id: 'planes',
        label: 'b)',
        question: t(
          'At the maximum the electric field points along x and the magnetic field along y. Which plane is the E plane?',
          'Al màxim el camp elèctric apunta segons x i el magnètic segons y. Quin pla és el pla E?',
        ),
        check: choice(
          [
            t('The plane XZ', 'El pla XZ'),
            t('The plane YZ', 'El pla YZ'),
            t('The plane XY', 'El pla XY'),
          ],
          2,
        ),
        hint: t(
          'A principal plane always holds the direction of maximum radiation. Find that direction first.',
          'Un pla principal sempre conté la direcció de màxima radiació. Troba primer aquesta direcció.',
        ),
        why: t(
          tex`The E plane is the plane that holds the direction of maximum radiation and the electric field there. The maximum is along z, where $\cos\theta = 1$, and the field points along x, so the E plane is XZ. The H plane holds z and the magnetic field along y, which is YZ. The plane XY holds both fields but leaves out the direction of the maximum, so it cannot be a principal plane. This pattern does not depend on $\phi$, so both cuts show the same curve and the same $${n(beam.widthDeg, 0)}^\circ$.`,
          tex`El pla E és el pla que conté la direcció de màxima radiació i el camp elèctric en aquesta direcció. El màxim és segons z, on $\cos\theta = 1$, i el camp apunta segons x, de manera que el pla E és XZ. El pla H conté z i el camp magnètic segons y, que és YZ. El pla XY conté els dos camps però deixa fora la direcció del màxim, i per això no pot ser un pla principal. Aquest diagrama no depèn de $\phi$, de manera que els dos talls mostren la mateixa corba i els mateixos $${n(beam.widthDeg, 0)}^\circ$.`,
        ),
        equation: t(
          tex`\text{E plane} \ni \hat z\ (\text{maximum}),\ \hat x\ (\vec E) \qquad \text{H plane} \ni \hat z\ (\text{maximum}),\ \hat y\ (\vec H)`,
          tex`\text{pla E} \ni \hat z\ (\text{màxim}),\ \hat x\ (\vec E) \qquad \text{pla H} \ni \hat z\ (\text{màxim}),\ \hat y\ (\vec H)`,
        ),
        result: t(
          tex`\text{E plane: XZ} \qquad \text{H plane: YZ}`,
          tex`\text{pla E: XZ} \qquad \text{pla H: YZ}`,
        ),
        preset: { n: 1, cut: 0, probeDeg: 0 },
        focus: 'maximum',
      },
      {
        id: 'directivity',
        label: 'c)',
        question: t(
          'What is the maximum directivity of the antenna, as a plain number?',
          "Quina és la directivitat màxima de l'antena, com a nombre sense unitats?",
        ),
        check: numeric(dMax, 0.02, ''),
        hint: t(
          tex`Compare the density on the z axis, $A/r^2$, with the density an isotropic source would give with the same total power. The total power is the integral of $\wp\,r^2$ over the upper hemisphere.`,
          tex`Compara la densitat a l'eix z, $A/r^2$, amb la que donaria una font isòtropa amb la mateixa potència total. La potència total és la integral de $\wp\,r^2$ sobre l'hemisferi superior.`,
        ),
        why: t(
          tex`Directivity compares the antenna with an isotropic source that radiates the same power, and asks how many times denser the power is in the best direction. All the radiated power crosses the sphere, $P_r = \int \wp\,r^2\,d\Omega$, and here that integral is $A\pi$, because the solid angle of the upper hemisphere weighted by $\cos\theta$ is $\pi$ steradians. An isotropic source would spread $A\pi$ over $4\pi r^2$, a density of $A/(4r^2)$, and the antenna puts $A/r^2$ on the z axis, $${n(dMax, 0)}$ times more. Away from the axis the ratio falls with the pattern, $D(\theta) = ${n(dMax, 0)}\cos\theta$. Counting only that the antenna uses half of the sphere would give $D = 2$, which ignores that the power also thins out toward the horizon.`,
          tex`La directivitat compara l'antena amb una font isòtropa que radia la mateixa potència, i pregunta quantes vegades més densa és la potència en la millor direcció. Tota la potència radiada travessa l'esfera, $P_r = \int \wp\,r^2\,d\Omega$, i aquí la integral val $A\pi$, perquè l'angle sòlid de l'hemisferi superior ponderat per $\cos\theta$ és $\pi$ estereoradians. Una font isòtropa repartiria $A\pi$ sobre $4\pi r^2$, una densitat de $A/(4r^2)$, i l'antena posa $A/r^2$ a l'eix z, $${n(dMax, 0)}$ vegades més. Fora de l'eix la relació baixa amb el diagrama, $D(\theta) = ${n(dMax, 0)}\cos\theta$. Comptar només que l'antena fa servir mitja esfera donaria $D = 2$, i això ignora que la potència també s'aprima cap a l'horitzó.`,
        ),
        equation: tex`D = \frac{\wp_{\max}}{P_r/(4\pi r^2)} = \frac{4\pi}{\int t\,d\Omega} \qquad \int t\,d\Omega = 2\pi\int_0^{\pi/2}\cos\theta\,\sin\theta\,d\theta = \pi`,
        result: tex`D(\theta,\phi) = ${n(dMax, 0)}\cos\theta \qquad D_{\max} = ${n(dMax, 0)} = ${n(toDb(dMax), 2)}\ \text{dB}`,
        preset: { n: 1, cut: 0, probeDeg: 0 },
        focus: 'directivity',
      },
      {
        id: 'gain',
        label: 'd)',
        question: t(
          tex`What is the gain of the antenna if its efficiency is $${n(efficiency * 100, 0)}\,\%$?`,
          tex`Quin és el guany de l'antena si l'eficiència és del $${n(efficiency * 100, 0)}\,\%$?`,
        ),
        check: numeric(g, 0.02, ''),
        hint: t(
          'Gain counts from the power that enters the antenna. Directivity counts from the power that leaves it.',
          "El guany compta des de la potència que entra a l'antena. La directivitat compta des de la potència que en surt.",
        ),
        why: t(
          tex`Gain asks the same question as directivity but counts from the power delivered to the antenna instead of the power it radiates. Of every watt delivered, the ohmic losses keep $${n((1 - efficiency) * 100, 0)}\,\%$ as heat and $${n(efficiency * 100, 0)}\,\%$ is radiated, so every direction gets $${n(efficiency, 2)}$ of what $D$ promised. That gives $G = \eta D = ${n(g, 1)}$. Dividing by the efficiency would make a lossy antenna look better than a lossless one.`,
          tex`El guany fa la mateixa pregunta que la directivitat però compta des de la potència lliurada a l'antena en lloc de la potència que radia. De cada watt lliurat, les pèrdues òhmiques se'n queden el $${n((1 - efficiency) * 100, 0)}\,\%$ en forma de calor i es radia el $${n(efficiency * 100, 0)}\,\%$, de manera que cada direcció rep $${n(efficiency, 2)}$ del que prometia $D$. Això dona $G = \eta D = ${n(g, 1)}$. Dividir per l'eficiència faria que una antena amb pèrdues semblés millor que una sense.`,
        ),
        equation: tex`G = \eta\,D_{\max} = ${n(efficiency, 2)} \times ${n(dMax, 0)}`,
        result: tex`G = ${n(g, 1)}`,
        preset: { n: 1, cut: 0, probeDeg: 0 },
        focus: 'directivity',
      },
      {
        id: 'cos-n',
        label: 'e)',
        question: t(
          tex`Problem 2 generalizes the pattern to $t = \cos^n\theta$. Which expression is its exact directivity?`,
          tex`El problema 2 generalitza el diagrama a $t = \cos^n\theta$. Quina expressió és la seva directivitat exacta?`,
        ),
        check: choice(
          [
            tex`$D = 2(n+1)$`,
            tex`$D = \pi/\arccos^2\!\left(\sqrt[n]{${n(0.5, 1)}}\right)$`,
            tex`$D = 4n$`,
            tex`$D = n + 1$`,
          ],
          1,
        ),
        hint: t(
          tex`It has to give back $D = ${n(dMax, 0)}$ for $n = 1$. Two of the options do, and only one of them comes from the integral.`,
          tex`Ha de tornar $D = ${n(dMax, 0)}$ per a $n = 1$. Dues opcions ho fan, i només una surt de la integral.`,
        ),
        why: t(
          tex`Raise the exponent $n$ in the figure and the lobe narrows, so the directivity has to grow, because the same power is squeezed into fewer directions. The exact value comes from the same integral as before, $\int t\,d\Omega = 2\pi/(n+1)$, so $D = 2(n+1)$. The approximate formula replaces the beam by a patch $\Delta\theta$ wide in each plane that holds all the power, $D \approx 4\pi/\Delta\theta^2$. For $n = 1$ the patch gives $${n(approxN1, 2)}$ against the exact $${n(dMax, 0)}$, a poor estimate for a beam $${n(widthN1, 0)}^\circ$ wide. For $n = 8$ the beam is $${n(widthN8, 1)}^\circ$ wide and the patch gives $${n(approxN8, 1)}$ against $${n(exactN8, 0)}$. The narrower the beam, the better the patch describes it.`,
          tex`Apuja l'exponent $n$ a la figura i el lòbul s'estreny, de manera que la directivitat ha de créixer, perquè la mateixa potència es concentra en menys direccions. El valor exacte surt de la mateixa integral d'abans, $\int t\,d\Omega = 2\pi/(n+1)$, i per tant $D = 2(n+1)$. La fórmula aproximada substitueix el feix per un pedaç d'amplada $\Delta\theta$ en cada pla que conté tota la potència, $D \approx 4\pi/\Delta\theta^2$. Per a $n = 1$ el pedaç dona $${n(approxN1, 2)}$ davant del valor exacte $${n(dMax, 0)}$, una estimació pobra per a un feix de $${n(widthN1, 0)}^\circ$. Per a $n = 8$ el feix fa $${n(widthN8, 1)}^\circ$ i el pedaç dona $${n(approxN8, 1)}$ davant de $${n(exactN8, 0)}$. Com més estret és el feix, millor el descriu el pedaç.`,
        ),
        equation: tex`\int t\,d\Omega = 2\pi\int_0^{\pi/2}\cos^n\theta\,\sin\theta\,d\theta = \frac{2\pi}{n+1} \qquad \Delta\theta_{-3\,\text{dB}} = 2\arccos\sqrt[n]{${n(0.5, 1)}}`,
        result: tex`D = 2(n+1) \qquad D \approx \frac{4\pi}{\Delta\theta_{-3\,\text{dB}}^2} = \frac{\pi}{\arccos^2\sqrt[n]{${n(0.5, 1)}}}`,
        trap: t(
          tex`The approximate formula needs the beamwidths in radians. In degrees the numerator $4\pi$ becomes $${n(4 * Math.PI * (180 / Math.PI) ** 2, 0)}$ square degrees.`,
          tex`La fórmula aproximada vol els amples de feix en radians. En graus el numerador $4\pi$ passa a ser $${n(4 * Math.PI * (180 / Math.PI) ** 2, 0)}$ graus quadrats.`,
        ),
        preset: { n: 8, cut: 0, probeDeg: widthN8 / 2 },
        focus: 'directivity',
      },
    ],
    visual: {
      kind: 'pattern-cut',
      title: t(
        tex`Cut of $t = \cos^n\theta$ through the z axis`,
        tex`Tall de $t = \cos^n\theta$ per l'eix z`,
      ),
      cuts: [
        cut('xz', t('Plane XZ (E plane)', 'Pla XZ (pla E)'), 'x'),
        cut('yz', t('Plane YZ (H plane)', 'Pla YZ (pla H)'), 'y'),
      ],
      cut: 0,
      n: 1,
      probeDeg: beam.upperDeg,
      showDirectivity: true,
    },
  }
}

/* -------------------------------------------------------------------------- */
/* A2. Final exam, June 2026, problem 8                                        */
/* -------------------------------------------------------------------------- */

function june2026P8(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const rRad = 7.896
  const fieldCoefficient = 6 * Math.PI
  const d = directivityFromField(fieldCoefficient, rRad)
  const xy = beamOf('sin2')
  const xz = beamOf('cos2')

  return {
    id: 'june-2026-p8',
    code: 'A2',
    topic: 'pattern',
    title: t('Three cuts of one pattern', "Tres talls d'un mateix diagrama"),
    scene: t(
      'The same antenna seen from three perpendicular planes. What does each cut look like, and how directive is the antenna?',
      "La mateixa antena vista des de tres plans perpendiculars. Quina forma té cada tall i quina directivitat té l'antena?",
    ),
    source: {
      kind: 'past-exam',
      label: t('Final exam, June 2026', 'Examen final, juny de 2026'),
      detail: t('Problem 8, solved.', 'Problema 8, resolt.'),
    },
    statementLang: locale === 'en' ? 'en' : 'ca',
    statement:
      locale === 'en'
        ? [
            tex`P8. The field radiated by an antenna at $f = 30$ MHz is $\vec E_{rad} = -j6\pi I\,\dfrac{e^{-jkr}}{r}\left(\cos\theta\cos\phi\,\hat\theta - \sin\phi\,\hat\phi\right)$`,
            tex`Find the radiation pattern of the antenna and particularize it for the planes (X,Y), (X,Z) and (Y,Z). If the radiation resistance of the antenna is $R_r = 7.896\ \Omega$, what is the maximum directivity of the antenna? Compute the $-3$ dB beamwidth in the planes (X,Y) and (X,Z). Justify the answer.`,
          ]
        : [
            tex`P8.- El camp radiat per una antena a $f = 30$ MHz val: $\vec E_{rad} = -j6\pi I\,\dfrac{e^{-jkr}}{r}\left(\cos\theta\cos\phi\,\hat\theta - \sin\phi\,\hat\phi\right)$`,
            tex`Trobeu el diagrama de radiació de l'antena i particularitzeu el diagrama pels plans (X,Y), (X,Z) i (Y,Z). Si la resistència de radiació de l'antena és $R_r = 7{,}896\ \Omega$, quant val la directivitat màxima de l'antena. Calculeu l'ample de feix a $-3$ dB en els plans (X,Y) i (X,Z). Justifiqueu la resposta.`,
          ],
    givens: [
      {
        label: t('Largest rms field', 'Camp eficaç màxim'),
        value: tex`$|\vec E_{rad}|_{\max} = 6\pi I/r$`,
      },
      {
        label: t('Radiation resistance', 'Resistència de radiació'),
        value: tex`$R_r = ${n(rRad, 3)}\ \Omega$`,
      },
      {
        label: t('Frequency', 'Freqüència'),
        value: tex`$f = 30$ MHz`,
      },
    ],
    parts: [
      {
        id: 'cut-xy',
        label: 'a)',
        question: t(
          tex`Square the field to get $t(\theta,\phi)$. What is left of the pattern on the plane (X,Y)?`,
          tex`Eleva el camp al quadrat per obtenir $t(\theta,\phi)$. Què queda del diagrama al pla (X,Y)?`,
        ),
        check: choice(
          [
            tex`$t = \sin^2\phi$`,
            tex`$t = \cos^2\phi$`,
            tex`$t = \cos^2\theta$`,
            tex`$t = 1$`,
          ],
          0,
        ),
        hint: t(
          tex`The plane (X,Y) is $\theta = 90^\circ$. The two components of the field are perpendicular, so their squares add.`,
          tex`El pla (X,Y) és $\theta = 90^\circ$. Les dues components del camp són perpendiculars, de manera que els seus quadrats se sumen.`,
        ),
        why: t(
          tex`A cut answers this question. If I walk around the antenna without leaving one plane, how does the power density change? Power goes with $|\vec E|^2$, and the components along $\hat\theta$ and $\hat\phi$ are perpendicular, so their squares add and $t = \cos^2\theta\cos^2\phi + \sin^2\phi$, whose maximum is already 1. The plane (X,Y) is $\theta = 90^\circ$, where $\cos\theta = 0$ removes the first term and leaves $\sin^2\phi$, two lobes along the y axis. Adding the components before squaring, $(\cos\theta\cos\phi - \sin\phi)^2$, would mix two fields that point in different directions.`,
          tex`Un tall respon aquesta pregunta. Si dono la volta a l'antena sense sortir d'un pla, com canvia la densitat de potència? La potència va amb $|\vec E|^2$, i les components segons $\hat\theta$ i $\hat\phi$ són perpendiculars, de manera que els seus quadrats se sumen i $t = \cos^2\theta\cos^2\phi + \sin^2\phi$, que ja té màxim 1. El pla (X,Y) és $\theta = 90^\circ$, on $\cos\theta = 0$ elimina el primer terme i deixa $\sin^2\phi$, dos lòbuls segons l'eix y. Sumar les components abans d'elevar al quadrat, $(\cos\theta\cos\phi - \sin\phi)^2$, barrejaria dos camps que apunten en direccions diferents.`,
        ),
        equation: tex`t(\theta,\phi) = \frac{|\vec E_{rad}|^2}{|\vec E_{rad}|^2_{\max}} = \cos^2\theta\cos^2\phi + \sin^2\phi`,
        result: tex`(X,Y):\ t(\tfrac{\pi}{2},\phi) = \sin^2\phi \qquad (X,Z):\ t(\theta,0) = \cos^2\theta \qquad (Y,Z):\ t(\theta,\tfrac{\pi}{2}) = 1`,
        preset: { cut: 0, probeDeg: xy.peakDeg },
        focus: 'maximum',
      },
      {
        id: 'directivity',
        label: 'b)',
        question: t(
          tex`With $R_r = ${n(rRad, 3)}\ \Omega$, what is the maximum directivity, as a plain number?`,
          tex`Amb $R_r = ${n(rRad, 3)}\ \Omega$, quant val la directivitat màxima, com a nombre sense unitats?`,
        ),
        check: numeric(d, 0.02, ''),
        hint: t(
          tex`Write the largest power density from $|E|_{\max} = 6\pi I/r$ and compare it with $I^2R_r$ spread over a sphere.`,
          tex`Escriu la densitat de potència màxima a partir de $|E|_{\max} = 6\pi I/r$ i compara-la amb $I^2R_r$ repartida sobre una esfera.`,
        ),
        why: t(
          tex`Directivity asks how many times denser the power is in the best direction than if the antenna radiated the same power evenly. The numerator comes from the field. The largest rms field is $6\pi I/r$, so $\wp_{\max} = |E|^2/120\pi = 3\pi I^2/(10\,r^2)$. The denominator comes from the circuit. The antenna radiates $P_r = I^2R_r$, which an isotropic source would spread over $4\pi r^2$. The current and the distance cancel and $D = ${n(d, 2)}$. Without the radiation resistance you would have to integrate the pattern over the whole sphere, which gives the same $${n(d, 2)}$ with much more work.`,
          tex`La directivitat pregunta quantes vegades més densa és la potència en la millor direcció que si l'antena radiés la mateixa potència per igual. El numerador surt del camp. El camp eficaç màxim és $6\pi I/r$, i per tant $\wp_{\max} = |E|^2/120\pi = 3\pi I^2/(10\,r^2)$. El denominador surt del circuit. L'antena radia $P_r = I^2R_r$, que una font isòtropa repartiria sobre $4\pi r^2$. El corrent i la distància es cancel·len i $D = ${n(d, 2)}$. Sense la resistència de radiació caldria integrar el diagrama sobre tota l'esfera, que dona el mateix $${n(d, 2)}$ amb molta més feina.`,
        ),
        equation: tex`\wp_{\max} = \frac{|\vec E_{rad}|^2_{\max}}{120\pi} = \frac{36\pi^2 I^2}{120\pi\,r^2} = \frac{3\pi I^2}{10\,r^2} \qquad D = \frac{\wp_{\max}}{I^2R_r/(4\pi r^2)} = \frac{12\pi^2}{10\,R_r}`,
        result: tex`D = ${n(d, 2)} = ${n(toDb(d), 2)}\ \text{dB}`,
        trap: t(
          tex`$I$ is an rms current here, so $\wp = |E|^2/120\pi$ and $P_r = I^2R_r$ carry no factor $\tfrac12$. A peak formula in one and an rms formula in the other changes $D$ by a factor 2.`,
          tex`Aquí $I$ és un corrent eficaç, de manera que $\wp = |E|^2/120\pi$ i $P_r = I^2R_r$ no porten cap factor $\tfrac12$. Una fórmula de pic en una i una d'eficaç en l'altra canvia $D$ en un factor 2.`,
        ),
        preset: { cut: 0, probeDeg: xy.peakDeg },
        focus: 'maximum',
      },
      {
        id: 'beamwidth-xy',
        label: 'c)',
        question: t(
          tex`What is the $-3$ dB beamwidth on the plane (X,Y)?`,
          tex`Quin és l'ample de feix a $-3$ dB al pla (X,Y)?`,
        ),
        check: numeric(xy.widthDeg, 0.01, '°'),
        hint: t(
          tex`Find where $\sin^2\phi = ${n(0.5, 1)}$, then look at the figure to see around which axis the lobe opens.`,
          tex`Troba on $\sin^2\phi = ${n(0.5, 1)}$ i després mira a la figura al voltant de quin eix s'obre el lòbul.`,
        ),
        why: t(
          tex`On the (X,Y) cut the curve is $\sin^2\phi$ and its maximum points along the y axis, at $\phi = ${n(xy.peakDeg, 0)}^\circ$. The half-power circle cuts it where $\sin^2\phi = ${n(0.5, 1)}$, at $\phi_3 = ${n(xy.lowerDeg, 0)}^\circ$ and, by symmetry, at $${n(xy.upperDeg, 0)}^\circ$. The beam is the opening between those two marks, $2\,(${n(xy.peakDeg, 0)}^\circ - ${n(xy.lowerDeg, 0)}^\circ) = ${n(xy.widthDeg, 0)}^\circ$. Doubling $\phi_3$ gives the same number here only by coincidence, because $\phi_3$ is measured from the x axis, where this cut has a null.`,
          tex`Al tall (X,Y) la corba és $\sin^2\phi$ i el màxim apunta segons l'eix y, a $\phi = ${n(xy.peakDeg, 0)}^\circ$. El cercle de meitat de potència la talla on $\sin^2\phi = ${n(0.5, 1)}$, a $\phi_3 = ${n(xy.lowerDeg, 0)}^\circ$ i, per simetria, a $${n(xy.upperDeg, 0)}^\circ$. El feix és l'obertura entre aquestes dues marques, $2\,(${n(xy.peakDeg, 0)}^\circ - ${n(xy.lowerDeg, 0)}^\circ) = ${n(xy.widthDeg, 0)}^\circ$. Doblar $\phi_3$ dona el mateix nombre aquí només per casualitat, perquè $\phi_3$ es mesura des de l'eix x, on aquest tall té un nul.`,
        ),
        equation: tex`\sin^2\phi_3 = \tfrac12 \;\Rightarrow\; \phi_3 = ${n(xy.lowerDeg, 0)}^\circ \qquad \Delta\phi_{-3\,\text{dB}} = 2\,(${n(xy.peakDeg, 0)}^\circ - \phi_3)`,
        result: tex`\Delta\phi_{-3\,\text{dB}} = ${n(xy.widthDeg, 0)}^\circ`,
        preset: { cut: 0, probeDeg: xy.lowerDeg },
        focus: 'beamwidth',
      },
      {
        id: 'beamwidth-xz',
        label: 'd)',
        question: t(
          tex`On the plane (X,Z) the cut is $\cos^2\theta$ and $\theta_3 = ${n(xz.upperDeg, 0)}^\circ$. Why is the beamwidth $2\theta_3$ there, when on (X,Y) it was $2\,(${n(xy.peakDeg, 0)}^\circ - \phi_3)$?`,
          tex`Al pla (X,Z) el tall és $\cos^2\theta$ i $\theta_3 = ${n(xz.upperDeg, 0)}^\circ$. Per què l'ample de feix hi val $2\theta_3$, si al (X,Y) valia $2\,(${n(xy.peakDeg, 0)}^\circ - \phi_3)$?`,
        ),
        check: choice(
          [
            t(
              tex`Because on (X,Z) the maximum is at $\theta = 0$, the axis the angle is counted from`,
              tex`Perquè al (X,Z) el màxim és a $\theta = 0$, l'eix des d'on es compta l'angle`,
            ),
            t(
              tex`Because $\theta$ only runs from $0$ to $180^\circ$`,
              tex`Perquè $\theta$ només va de $0$ a $180^\circ$`,
            ),
            t(
              tex`Because $\cos^2$ falls faster than $\sin^2$`,
              tex`Perquè $\cos^2$ cau més de pressa que $\sin^2$`,
            ),
            t('Because (X,Z) is the E plane', 'Perquè (X,Z) és el pla E'),
          ],
          3,
        ),
        hint: t(
          'Switch between the two cuts in the figure and look at where each lobe points.',
          'Canvia entre els dos talls a la figura i mira cap on apunta cada lòbul.',
        ),
        why: t(
          tex`A beamwidth is always measured around the maximum, from one half-power direction to the other. On (X,Z) the lobe points along the z axis, $\theta = 0$, exactly where $\theta$ starts counting, so the two edges sit $\theta_3 = ${n(xz.upperDeg, 0)}^\circ$ away on either side and the width is $2\theta_3 = ${n(xz.widthDeg, 0)}^\circ$. On (X,Y) the lobe points along y, $${n(xy.peakDeg, 0)}^\circ$ away from where $\phi$ starts, which is why the width there was $2\,(${n(xy.peakDeg, 0)}^\circ - \phi_3)$. On the plane (Y,Z) the curve is the full circle $t = 1$. The antenna radiates equally in every direction of that plane and there are no half-power points to mark.`,
          tex`Un ample de feix es mesura sempre al voltant del màxim, d'una direcció de meitat de potència a l'altra. Al (X,Z) el lòbul apunta segons l'eix z, $\theta = 0$, just on $\theta$ comença a comptar, de manera que les dues vores queden a $\theta_3 = ${n(xz.upperDeg, 0)}^\circ$ a banda i banda i l'amplada és $2\theta_3 = ${n(xz.widthDeg, 0)}^\circ$. Al (X,Y) el lòbul apunta segons y, a $${n(xy.peakDeg, 0)}^\circ$ d'on comença $\phi$, i per això l'amplada hi valia $2\,(${n(xy.peakDeg, 0)}^\circ - \phi_3)$. Al pla (Y,Z) la corba és el cercle sencer $t = 1$. L'antena radia igual en totes les direccions d'aquest pla i no hi ha punts de meitat de potència per marcar.`,
        ),
        equation: tex`\cos^2\theta_3 = \tfrac12 \;\Rightarrow\; \theta_3 = ${n(xz.upperDeg, 0)}^\circ \qquad \Delta\theta_{-3\,\text{dB}} = 2\,\theta_3`,
        result: tex`\Delta\theta_{-3\,\text{dB}} = ${n(xz.widthDeg, 0)}^\circ`,
        preset: { cut: 1, probeDeg: xz.upperDeg },
        focus: 'beamwidth',
      },
    ],
    visual: {
      kind: 'pattern-cut',
      title: t(
        'The pattern on its three coordinate planes',
        'El diagrama als seus tres plans coordenats',
      ),
      cuts: [
        {
          id: 'xy',
          label: t('Plane (X,Y)', 'Pla (X,Y)'),
          shape: 'sin2',
          angleSymbol: 'φ',
          zeroAxis: 'x',
          quarterAxis: 'y',
          formula: tex`t(\phi) = \sin^2\phi`,
        },
        {
          id: 'xz',
          label: t('Plane (X,Z)', 'Pla (X,Z)'),
          shape: 'cos2',
          angleSymbol: 'θ',
          zeroAxis: 'z',
          quarterAxis: 'x',
          formula: tex`t(\theta) = \cos^2\theta`,
        },
        {
          id: 'yz',
          label: t('Plane (Y,Z)', 'Pla (Y,Z)'),
          shape: 'uniform',
          angleSymbol: 'θ',
          zeroAxis: 'z',
          quarterAxis: 'y',
          formula: tex`t(\theta) = 1`,
        },
      ],
      cut: 0,
      n: 1,
      probeDeg: xy.peakDeg,
      showDirectivity: false,
    },
  }
}

/* -------------------------------------------------------------------------- */
/* A3. Collection, problem 14                                                  */
/* -------------------------------------------------------------------------- */

function collectionP14(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const dMax = 2.5
  const thetaDeg = 50
  const phiDeg = 70
  const eRms = 0.04
  const r = 100
  const zx = beamOf('sin2-front')
  const xyBeam = beamOf('shifted-cosine')
  const tTheta = cutValue('sin2-front', thetaDeg)
  const tPhi = cutValue('shifted-cosine', phiDeg)
  const dToward = dMax * tTheta * tPhi
  const density = powerDensityFromField(eRms)
  const pRad = radiatedPowerFromDensity(density, dToward, r)
  const pRadNaive = radiatedPowerFromDensity(density, dMax, r)
  // The printed D(θ, φ) does not integrate to 4π: its own pattern gives D = 3.
  const dFromPattern = directivityFromPattern(
    (theta, phi) =>
      Math.sin(theta) ** 2 * Math.cos((Math.PI / 4) * (Math.cos(phi) - 1)) ** 2,
  )

  return {
    id: 'collection-p14',
    code: 'A3',
    topic: 'directivity',
    title: t(
      'From one field reading to the total power',
      "D'una lectura de camp a la potència total",
    ),
    scene: t(
      'A field meter sits at one point off the maximum. How much power is the antenna radiating in total?',
      "Un mesurador de camp és en un punt fora del màxim. Quanta potència radia l'antena en total?",
    ),
    source: {
      kind: 'collection',
      label: t(
        'Problem collection, antennas',
        'Col·lecció de problemes, antenes',
      ),
      detail: t(
        'Problem 14, page 34. Printed results on page 36.',
        'Problema 14, pàgina 34. Resultats impresos a la pàgina 36.',
      ),
    },
    statementLang: locale === 'en' ? 'en' : 'ca',
    statement:
      locale === 'en'
        ? [
            tex`14) The directivity of a transmitting antenna is $D(\theta,\phi) = 2.5\,\sin^2\theta\,\cos^2\!\left[\tfrac{\pi}{4}(\cos\phi - 1)\right]$.`,
            tex`a) Find the direction of maximum radiation and the $-3$ dB beamwidth in the planes ZX and XY. b) Sketch the cuts of the pattern in these planes. c) If at the point of coordinates $r = 100$ m, $\theta = 50^\circ$ and $\phi = 70^\circ$ the rms amplitude of the radiated electric field is $0.04$ V/m, compute the total power radiated by the antenna.`,
          ]
        : [
            tex`14) La directivitat d'una antena transmissora és $D(\theta,\phi) = 2{,}5\,\sin^2\theta\,\cos^2\!\left[\tfrac{\pi}{4}(\cos\phi - 1)\right]$.`,
            tex`a) Determineu la direcció de màxima radiació i l'ample de feix a $-3$ dB en els plans ZX i XY b) Feu un croquis dels talls del diagrama en aquests plans c) Si en el punt de coordenades r=100m, θ=50º i φ=70º l'amplitud eficaç del camp elèctric radiat és 0,04 V/m, calculeu la potència total radiada per l'antena.`,
          ],
    givens: [
      {
        label: t('Directivity', 'Directivitat'),
        value: tex`$D = ${n(dMax, 1)}\,\sin^2\theta\,\cos^2[\tfrac{\pi}{4}(\cos\phi - 1)]$`,
      },
      {
        label: t('Measurement point', 'Punt de mesura'),
        value: tex`$r = ${n(r, 0)}$ m, $\theta = ${n(thetaDeg, 0)}^\circ$, $\phi = ${n(phiDeg, 0)}^\circ$`,
      },
      {
        label: t('Rms field there', 'Camp eficaç al punt'),
        value: tex`$|E| = ${n(eRms, 2)}$ V/m`,
      },
    ],
    parts: [
      {
        id: 'maximum',
        label: 'a)',
        question: t(
          'In which direction does the antenna radiate most?',
          "En quina direcció radia més l'antena?",
        ),
        check: choice(
          [
            t(
              tex`Along $+x$ ($\theta = 90^\circ$, $\phi = 0$)`,
              tex`Segons $+x$ ($\theta = 90^\circ$, $\phi = 0$)`,
            ),
            t(
              tex`Along $-x$ ($\theta = 90^\circ$, $\phi = 180^\circ$)`,
              tex`Segons $-x$ ($\theta = 90^\circ$, $\phi = 180^\circ$)`,
            ),
            t(tex`Along $z$ ($\theta = 0$)`, tex`Segons $z$ ($\theta = 0$)`),
            t(
              tex`Along $y$ ($\theta = 90^\circ$, $\phi = 90^\circ$)`,
              tex`Segons $y$ ($\theta = 90^\circ$, $\phi = 90^\circ$)`,
            ),
          ],
          2,
        ),
        hint: t(
          'Both factors of the directivity have to reach 1 at the same time.',
          'Els dos factors de la directivitat han de valer 1 alhora.',
        ),
        why: t(
          tex`The maximum is where both factors of $D$ reach 1 at once. The first, $\sin^2\theta$, is 1 on the horizontal plane, $\theta = 90^\circ$. The second is the $\cos^2$ of the angle $\tfrac{\pi}{4}(\cos\phi - 1)$, which is 1 only when that angle is zero, so $\cos\phi = 1$ and $\phi = 0$. That is the positive x axis, where $D = ${n(dMax, 1)}$. On the negative x axis $\cos\phi = -1$, the angle becomes $-\pi/2$ and the factor is zero, so the antenna has a null straight behind its maximum.`,
          tex`El màxim és on els dos factors de $D$ valen 1 alhora. El primer, $\sin^2\theta$, val 1 al pla horitzontal, $\theta = 90^\circ$. El segon és el $\cos^2$ de l'angle $\tfrac{\pi}{4}(\cos\phi - 1)$, que val 1 només quan aquest angle és zero, és a dir $\cos\phi = 1$ i $\phi = 0$. Això és el semieix x positiu, on $D = ${n(dMax, 1)}$. Al semieix x negatiu $\cos\phi = -1$, l'angle passa a ser $-\pi/2$ i el factor val zero, de manera que l'antena té un nul just darrere del màxim.`,
        ),
        equation: tex`\sin^2\theta = 1 \;\Rightarrow\; \theta = \tfrac{\pi}{2} \qquad \tfrac{\pi}{4}(\cos\phi - 1) = 0 \;\Rightarrow\; \phi = 0`,
        result: t(
          tex`\text{maximum along } +x \qquad D_{\max} = ${n(dMax, 1)}`,
          tex`\text{màxim segons } +x \qquad D_{\max} = ${n(dMax, 1)}`,
        ),
        trap: t(
          tex`The statement fixes $D_{\max} = ${n(dMax, 1)}$, but its own pattern does not agree. Integrating $t = \sin^2\theta\,\cos^2[\tfrac{\pi}{4}(\cos\phi - 1)]$ over the sphere gives $\Omega_{eq} = 4\pi/3$ and so $D = 4\pi/\Omega_{eq} = ${n(dFromPattern, 2)}$. In the exam, use the $D$ the statement gives, since every later part is built on it, and mention the mismatch if you notice it.`,
          tex`L'enunciat fixa $D_{\max} = ${n(dMax, 1)}$, però el seu propi diagrama no hi quadra. Integrant $t = \sin^2\theta\,\cos^2[\tfrac{\pi}{4}(\cos\phi - 1)]$ sobre l'esfera surt $\Omega_{eq} = 4\pi/3$ i per tant $D = 4\pi/\Omega_{eq} = ${n(dFromPattern, 2)}$. A l'examen, fes servir la $D$ de l'enunciat, perquè tots els apartats següents s'hi basen, i comenta la discrepància si la veus.`,
        ),
        preset: { cut: 1, probeDeg: 0 },
        focus: 'maximum',
      },
      {
        id: 'beamwidth-zx',
        label: 'b)',
        question: t(
          tex`What is the $-3$ dB beamwidth on the plane ZX?`,
          tex`Quin és l'ample de feix a $-3$ dB al pla ZX?`,
        ),
        check: numeric(zx.widthDeg, 0.01, '°'),
        hint: t(
          tex`The plane ZX is $\phi = 0$. See which factor of $D$ stays at 1 there.`,
          tex`El pla ZX és $\phi = 0$. Mira quin factor de $D$ s'hi queda en 1.`,
        ),
        why: t(
          tex`The plane ZX is $\phi = 0$, where the second factor stays at 1 and the cut is $t = \sin^2\theta$. The lobe points along x, at $\theta = ${n(zx.peakDeg, 0)}^\circ$, and falls to half where $\sin^2\theta = ${n(0.5, 1)}$, at $\theta = ${n(zx.lowerDeg, 0)}^\circ$ and $${n(zx.upperDeg, 0)}^\circ$. The opening between the two marks is $${n(zx.widthDeg, 0)}^\circ$, the $\pi/2$ of the printed solution. The whole plane ZX also holds the back half, $\phi = 180^\circ$, where the pattern is zero, so only one lobe is drawn.`,
          tex`El pla ZX és $\phi = 0$, on el segon factor es queda en 1 i el tall és $t = \sin^2\theta$. El lòbul apunta segons x, a $\theta = ${n(zx.peakDeg, 0)}^\circ$, i cau a la meitat on $\sin^2\theta = ${n(0.5, 1)}$, a $\theta = ${n(zx.lowerDeg, 0)}^\circ$ i $${n(zx.upperDeg, 0)}^\circ$. L'obertura entre les dues marques és de $${n(zx.widthDeg, 0)}^\circ$, el $\pi/2$ de la solució impresa. El pla ZX sencer també conté la meitat del darrere, $\phi = 180^\circ$, on el diagrama val zero, i per això només es dibuixa un lòbul.`,
        ),
        equation: tex`t(\theta, 0) = \sin^2\theta = \tfrac12 \;\Rightarrow\; \theta = ${n(zx.lowerDeg, 0)}^\circ,\ ${n(zx.upperDeg, 0)}^\circ`,
        result: tex`\Delta\theta_{-3\,\text{dB}} = ${n(zx.widthDeg, 0)}^\circ = \tfrac{\pi}{2}`,
        preset: { cut: 0, probeDeg: zx.lowerDeg },
        focus: 'beamwidth',
      },
      {
        id: 'beamwidth-xy',
        label: 'c)',
        question: t(
          tex`What is the $-3$ dB beamwidth on the plane XY?`,
          tex`Quin és l'ample de feix a $-3$ dB al pla XY?`,
        ),
        check: numeric(xyBeam.widthDeg, 0.01, '°'),
        hint: t(
          tex`Half power needs the angle inside the $\cos^2$ to be $\pm\pi/4$.`,
          tex`La meitat de potència demana que l'angle de dins del $\cos^2$ sigui $\pm\pi/4$.`,
        ),
        why: t(
          tex`The plane XY is $\theta = 90^\circ$ and the cut is $t = \cos^2[\tfrac{\pi}{4}(\cos\phi - 1)]$. Half power needs the angle inside to be $\pm\pi/4$, so $\cos\phi - 1 = -1$ and $\cos\phi = 0$. The edges are at $\phi = \pm ${n(xyBeam.upperDeg, 0)}^\circ$, the y axis on both sides, and the beam covers the whole front half plane, $${n(xyBeam.widthDeg, 0)}^\circ$. Solving $\cos^2\phi = ${n(0.5, 1)}$ out of habit gives $90^\circ$, which is the width of a different pattern.`,
          tex`El pla XY és $\theta = 90^\circ$ i el tall és $t = \cos^2[\tfrac{\pi}{4}(\cos\phi - 1)]$. La meitat de potència demana que l'angle de dins sigui $\pm\pi/4$, és a dir $\cos\phi - 1 = -1$ i $\cos\phi = 0$. Les vores són a $\phi = \pm ${n(xyBeam.upperDeg, 0)}^\circ$, l'eix y a banda i banda, i el feix cobreix tot el semiplà del davant, $${n(xyBeam.widthDeg, 0)}^\circ$. Resoldre $\cos^2\phi = ${n(0.5, 1)}$ per costum dona $90^\circ$, que és l'amplada d'un altre diagrama.`,
        ),
        equation: tex`\cos^2\!\left[\tfrac{\pi}{4}(\cos\phi - 1)\right] = \tfrac12 \;\Rightarrow\; \tfrac{\pi}{4}(1 - \cos\phi) = \tfrac{\pi}{4} \;\Rightarrow\; \phi = \pm ${n(xyBeam.upperDeg, 0)}^\circ`,
        result: tex`\Delta\phi_{-3\,\text{dB}} = ${n(xyBeam.widthDeg, 0)}^\circ = \pi`,
        preset: { cut: 1, probeDeg: xyBeam.upperDeg },
        focus: 'beamwidth',
      },
      {
        id: 'directivity-toward',
        label: 'd)',
        question: t(
          tex`What is the directivity toward the measurement point, $\theta = ${n(thetaDeg, 0)}^\circ$ and $\phi = ${n(phiDeg, 0)}^\circ$?`,
          tex`Quina és la directivitat cap al punt de mesura, $\theta = ${n(thetaDeg, 0)}^\circ$ i $\phi = ${n(phiDeg, 0)}^\circ$?`,
        ),
        check: numeric(dToward, 0.01, ''),
        hint: t(
          'Read each factor on its own cut of the figure, then multiply.',
          'Llegeix cada factor al seu tall de la figura i després multiplica.',
        ),
        why: t(
          tex`The field was measured off the maximum, so the antenna only favours that direction by $D(${n(thetaDeg, 0)}^\circ, ${n(phiDeg, 0)}^\circ)$, which is smaller than $${n(dMax, 1)}$. Each factor is read on one cut of the figure, $\sin^2 ${n(thetaDeg, 0)}^\circ = ${n(tTheta, 3)}$ on ZX and $\cos^2[\tfrac{\pi}{4}(\cos ${n(phiDeg, 0)}^\circ - 1)] = ${n(tPhi, 3)}$ on XY. Their product with $${n(dMax, 1)}$ is $${n(dToward, 3)}$. Using $D_{\max}$ for a point that is off the x axis credits the antenna with more concentration than it has there, and the radiated power comes out as $${n(pRadNaive, 3)}$ W, $${n(dMax / dToward, 2)}$ times too small.`,
          tex`El camp s'ha mesurat fora del màxim, de manera que l'antena només afavoreix aquella direcció en $D(${n(thetaDeg, 0)}^\circ, ${n(phiDeg, 0)}^\circ)$, que és més petita que $${n(dMax, 1)}$. Cada factor es llegeix en un tall de la figura, $\sin^2 ${n(thetaDeg, 0)}^\circ = ${n(tTheta, 3)}$ al ZX i $\cos^2[\tfrac{\pi}{4}(\cos ${n(phiDeg, 0)}^\circ - 1)] = ${n(tPhi, 3)}$ al XY. El seu producte amb $${n(dMax, 1)}$ és $${n(dToward, 3)}$. Fer servir $D_{\max}$ per a un punt que és fora de l'eix x atribueix a l'antena més concentració de la que hi té, i la potència radiada surt de $${n(pRadNaive, 3)}$ W, $${n(dMax / dToward, 2)}$ vegades massa petita.`,
        ),
        equation: tex`D(${n(thetaDeg, 0)}^\circ, ${n(phiDeg, 0)}^\circ) = ${n(dMax, 1)} \times \sin^2 ${n(thetaDeg, 0)}^\circ \times \cos^2\!\left[\tfrac{\pi}{4}(\cos ${n(phiDeg, 0)}^\circ - 1)\right] = ${n(dMax, 1)} \times ${n(tTheta, 3)} \times ${n(tPhi, 3)}`,
        result: tex`D(${n(thetaDeg, 0)}^\circ, ${n(phiDeg, 0)}^\circ) = ${n(dToward, 3)}`,
        preset: { cut: 1, probeDeg: phiDeg },
        focus: 'probe',
      },
      {
        id: 'radiated-power',
        label: 'e)',
        question: t(
          'What is the total power radiated by the antenna?',
          "Quina és la potència total radiada per l'antena?",
        ),
        check: numeric(pRad, 0.01, 'W'),
        hint: t(
          tex`Turn the field into a power density, then ask what an isotropic source would need to give $\wp/D$ at that distance.`,
          tex`Passa el camp a densitat de potència i després pregunta't què necessitaria una font isòtropa per donar $\wp/D$ a aquella distància.`,
        ),
        why: t(
          tex`One field reading is enough to know the total power because the directivity says how that direction compares with the average over the sphere. The reading gives the density at the point, $\wp = |E|^2/120\pi = ${n(density * 1e6, 2)}\ \mu\text{W/m}^2$. An isotropic source with the same total power would give $\wp/D$ there, and it would give it over the whole sphere of area $4\pi r^2$. So $P_r = 4\pi r^2\,\wp/D(\theta,\phi) = ${n(pRad, 3)}$ W.`,
          tex`N'hi ha prou amb una lectura de camp per saber la potència total perquè la directivitat diu com és aquella direcció comparada amb la mitjana sobre l'esfera. La lectura dona la densitat al punt, $\wp = |E|^2/120\pi = ${n(density * 1e6, 2)}\ \mu\text{W/m}^2$. Una font isòtropa amb la mateixa potència total hi donaria $\wp/D$, i la donaria sobre tota l'esfera d'àrea $4\pi r^2$. Per tant $P_r = 4\pi r^2\,\wp/D(\theta,\phi) = ${n(pRad, 3)}$ W.`,
        ),
        equation: tex`\wp = \frac{|E|^2}{120\pi} = \frac{${n(eRms, 2)}^2}{120\pi} \qquad \wp = \frac{P_r\,D(\theta,\phi)}{4\pi r^2} \;\Rightarrow\; P_r = \frac{4\pi r^2\,\wp}{D(\theta,\phi)}`,
        result: tex`P_r = \frac{4\pi \times ${n(r, 0)}^2 \times ${n(density * 1e6, 2)}\ \mu\text{W/m}^2}{${n(dToward, 3)}} = ${n(pRad, 3)}\ \text{W}`,
        trap: t(
          tex`$${n(eRms, 2)}$ V/m is an rms amplitude, so $\wp = |E|^2/120\pi$ has no factor $\tfrac12$.`,
          tex`$${n(eRms, 2)}$ V/m és una amplitud eficaç, de manera que $\wp = |E|^2/120\pi$ no porta cap factor $\tfrac12$.`,
        ),
        preset: { cut: 1, probeDeg: phiDeg },
        focus: 'probe',
      },
    ],
    visual: {
      kind: 'pattern-cut',
      title: t('The two cuts through the maximum', 'Els dos talls pel màxim'),
      cuts: [
        {
          id: 'zx',
          label: t('Plane ZX', 'Pla ZX'),
          shape: 'sin2-front',
          angleSymbol: 'θ',
          zeroAxis: 'z',
          quarterAxis: 'x',
          formula: tex`t(\theta) = \sin^2\theta`,
        },
        {
          id: 'xy',
          label: t('Plane XY', 'Pla XY'),
          shape: 'shifted-cosine',
          angleSymbol: 'φ',
          zeroAxis: 'x',
          quarterAxis: 'y',
          formula: tex`t(\phi) = \cos^2\!\left[\tfrac{\pi}{4}(\cos\phi - 1)\right]`,
        },
      ],
      cut: 1,
      n: 1,
      probeDeg: 0,
      showDirectivity: false,
    },
  }
}

/* -------------------------------------------------------------------------- */
/* A4. Antenna lab, preliminary study, section 1: polarization                 */
/* -------------------------------------------------------------------------- */

function labPolarization(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const kappa = 31.7
  const vMax = 1712
  const v = 1700
  const db = detectorDb(v, vMax, kappa)
  const cp = detectorRatio(v, vMax, kappa)
  const alpha = rotationFromCoefficientDeg(cp)
  const alphaNoRoot = rotationFromCoefficientDeg(cp ** 2)
  const floorDb = detectorDb(DETECTOR_RANGE_MV.min, vMax, kappa)
  const floorCp = fromDb(floorDb)
  const floorAlpha = rotationFromCoefficientDeg(floorCp)
  const tableEdgeDb = toDb(polarizationCoefficient(50))
  const minus3Reading = detectorVoltage(vMax, fromDb(-3), kappa)

  return {
    id: 'lab-polarization',
    code: 'A4',
    topic: 'polarization',
    title: t(
      'Reading a rotation on the detector',
      'Llegir una rotació al detector',
    ),
    scene: t(
      'Two horns face each other and one is turned about the line that joins them. How much power does the turn cost, and how does a voltmeter tell you?',
      "Dues botzines estan encarades i una es gira al voltant de la línia que les uneix. Quanta potència costa el gir i com t'ho diu un voltímetre?",
    ),
    source: {
      kind: 'practice',
      label: t(
        'Antenna measurement lab, preliminary study',
        "Pràctica de mesura d'antenes, estudi previ",
      ),
      detail: t(
        'Section 1, polarization, page 1. The sheet has no printed answers.',
        'Apartat 1, polarització, pàgina 1. El full no té respostes impreses.',
      ),
    },
    statementLang: locale === 'en' ? 'en' : 'ca',
    statement:
      locale === 'en'
        ? [
            tex`The polarization mismatch coefficient between two antennas, $C_p = P/P_{\max}$, describes the drop in the power captured by one of them (the receiver) when its polarization vector is not aligned with that of the electric field it receives from the other (the transmitter). To measure $C_p$ in the lab a detector is used that gives a DC voltage proportional to the logarithm of the received power, according to $V_1[\text{mV}] - V_2[\text{mV}] \approx \kappa \cdot 10\log\dfrac{P_1}{P_2}$, where $V_1$ and $V_2$ are two voltage readings, $P_1$ and $P_2$ the corresponding powers and $\kappa$ a constant that depends on the receiver. In the preliminary study take $\kappa = 31.7$ mV/dB. The formula is correct only if the voltages are between 0.9 V and 1.9 V.`,
            tex`Consider two antennas, transmitter and receiver, linearly polarized. When both are perfectly oriented and aligned the detector reads $V_{\max} = 1712$ mV, and when one of them is turned by a rotation angle $\alpha$ the reading becomes $V = 1700$ mV. Use the expression above to compute the polarization mismatch coefficient $C_p$. Then compute the rotation angle $\alpha$ between the two antennas from that coefficient, assuming that for $\alpha = 0$ they are perfectly aligned.`,
          ]
        : [
            tex`El coeficient de desacoblament de polarització entre dues antenes $C_p = P/P_{\text{màx}}$ caracteritza la disminució de la potència captada per una d'elles (receptora) quan el seu vector de polarització no està alineat amb el del camp elèctric que rep provinent de l'altra (transmissora). Per mesurar $C_p$ al laboratori s'utilitza un detector que proporciona una tensió contínua (DC) proporcional al logaritme de la potència rebuda, d'acord amb l'equació següent $V_1[mV] - V_2[mV] \approx \kappa \cdot 10\log\dfrac{P_1}{P_2}$ on $V_1$ i $V_2$ són dues mesures de tensió, $P_1$ i $P_2$ les corresponents potències i $\kappa$ una constant que depèn del receptor. A l'estudi previ preneu $\kappa = 31{,}7$ mV/dB. La fórmula anterior és correcta només si les tensions estan entre 0,9V i 1,9V.`,
            tex`Considereu dues antenes, transmissora i receptora, linealment polaritzades. Quan ambdues estan perfectament orientades i alineades, el detector mesura $V_{\text{màx}}$=1712 mV; i quan una d'elles es gira un determinat angle de rotació α, la lectura passa a ser de $V$=1700 mV. Utilitzeu l'expressió anterior per calcular el coeficient de desacoblament de polarització $C_p$. A continuació, calculeu l'angle de rotació α entre les dues antenes a partir del coeficient obtingut, suposant que, per α=0, estan perfectament alineades.`,
          ],
    givens: [
      {
        label: t('Detector constant', 'Constant del detector'),
        value: tex`$\kappa = ${n(kappa, 1)}$ mV/dB`,
      },
      {
        label: t('Reading, aligned', 'Lectura amb les antenes alineades'),
        value: tex`$V_{\max} = ${n(vMax, 0)}$ mV`,
      },
      {
        label: t('Reading, turned', 'Lectura amb una antena girada'),
        value: tex`$V = ${n(v, 0)}$ mV`,
      },
      {
        label: t('Valid range of the detector', 'Marge vàlid del detector'),
        value: t(
          tex`$${n(DETECTOR_RANGE_MV.min / 1000, 1)}$ V to $${n(DETECTOR_RANGE_MV.max / 1000, 1)}$ V`,
          tex`de $${n(DETECTOR_RANGE_MV.min / 1000, 1)}$ V a $${n(DETECTOR_RANGE_MV.max / 1000, 1)}$ V`,
        ),
      },
    ],
    parts: [
      {
        id: 'decibels',
        label: 'a)',
        question: t(
          tex`The reading fell from $${n(vMax, 0)}$ mV to $${n(v, 0)}$ mV. How many dB did the received power change? Give a negative number for a loss.`,
          tex`La lectura ha baixat de $${n(vMax, 0)}$ mV a $${n(v, 0)}$ mV. Quants dB ha canviat la potència rebuda? Dona un nombre negatiu si és una pèrdua.`,
        ),
        check: numeric(db, 0.02, 'dB'),
        hint: t(
          tex`$\kappa$ says how many millivolts one decibel is worth.`,
          tex`$\kappa$ diu quants mil·livolts val un decibel.`,
        ),
        why: t(
          tex`The detector answers in millivolts and the question is about power, so the first step is to turn a voltage difference into decibels. Its output follows the logarithm of the power, and $\kappa$ says how many millivolts one decibel is worth. The reading dropped $${n(vMax - v, 0)}$ mV, and $${n(vMax - v, 0)}/${n(kappa, 1)}$ is $${n(-db, 3)}$ dB of lost power. Treating the voltage as proportional to the power, $${n(v, 0)}/${n(vMax, 0)} = ${n(v / vMax, 3)}$, would report a much smaller loss than the real one.`,
          tex`El detector respon en mil·livolts i la pregunta és sobre potència, de manera que el primer pas és convertir una diferència de tensions en decibels. La seva sortida segueix el logaritme de la potència, i $\kappa$ diu quants mil·livolts val un decibel. La lectura ha baixat $${n(vMax - v, 0)}$ mV, i $${n(vMax - v, 0)}/${n(kappa, 1)}$ són $${n(-db, 3)}$ dB de potència perduda. Tractar la tensió com si fos proporcional a la potència, $${n(v, 0)}/${n(vMax, 0)} = ${n(v / vMax, 3)}$, donaria una pèrdua molt més petita que la real.`,
        ),
        equation: tex`10\log C_p = \frac{V - V_{\max}}{\kappa} = \frac{${n(v, 0)} - ${n(vMax, 0)}}{${n(kappa, 1)}}`,
        result: tex`10\log C_p = ${n(db, 3)}\ \text{dB}`,
        preset: { alphaDeg: alpha },
        focus: 'detector',
      },
      {
        id: 'coefficient',
        label: 'b)',
        question: t(
          tex`What is the polarization mismatch coefficient $C_p$?`,
          tex`Quin és el coeficient de desacoblament de polarització $C_p$?`,
        ),
        check: numeric(cp, 0.005, ''),
        hint: t(
          'It is a power ratio between 0 and 1. Undo the decibels with a 10, since they come from powers.',
          'És una relació de potències entre 0 i 1. Desfés els decibels amb un 10, perquè venen de potències.',
        ),
        why: t(
          tex`$C_p$ is the fraction of the aligned power that still reaches the receiver, so it is a plain ratio between 0 and 1. Undoing the decibels gives $C_p = 10^{${n(db, 3)}/10} = ${n(cp, 4)}$, so the rotation costs a little over $${n((1 - cp) * 100, 0)}\,\%$ of the power. Dividing by 20 would treat the reading as a ratio of voltages, and the statement says the detector follows the logarithm of the power.`,
          tex`$C_p$ és la fracció de la potència alineada que encara arriba al receptor, i per tant és una relació entre 0 i 1. Desfent els decibels surt $C_p = 10^{${n(db, 3)}/10} = ${n(cp, 4)}$, de manera que la rotació costa una mica més del $${n((1 - cp) * 100, 0)}\,\%$ de la potència. Dividir per 20 tractaria la lectura com una relació de tensions, i l'enunciat diu que el detector segueix el logaritme de la potència.`,
        ),
        equation: tex`C_p = \frac{P}{P_{\max}} = 10^{\,(V - V_{\max})/(10\,\kappa)}`,
        result: tex`C_p = ${n(cp, 4)}`,
        preset: { alphaDeg: alpha },
        focus: 'curve',
      },
      {
        id: 'rotation',
        label: 'c)',
        question: t(
          tex`What rotation angle $\alpha$ between the two antennas gives that coefficient?`,
          tex`Quin angle de rotació $\alpha$ entre les dues antenes dona aquest coeficient?`,
        ),
        check: numeric(alpha, 0.01, '°'),
        hint: t(
          tex`In the figure the receiver only picks up the projection of the field on its own polarization. Power goes with the square of the field.`,
          tex`A la figura el receptor només capta la projecció del camp sobre la seva polarització. La potència va amb el quadrat del camp.`,
        ),
        why: t(
          tex`The figure shows why the loss depends on the angle. The receiving antenna only responds to the part of the field that lies along its own polarization, and with the antennas turned $\alpha$ apart that part is the projection $E\cos\alpha$. Power goes with the square of the field, so $C_p = \cos^2\alpha$. That is the theoretical curve printed on the answer sheet, which passes through $${n(polarizationCoefficient(30), 2)}$ at $30^\circ$ and $${n(polarizationCoefficient(45), 1)}$ at $45^\circ$. Inverting it, $\alpha = \arccos\sqrt{C_p} = ${n(alpha, 1)}^\circ$. Without the square root, $\arccos(${n(cp, 4)})$ gives $${n(alphaNoRoot, 1)}^\circ$.`,
          tex`La figura mostra per què la pèrdua depèn de l'angle. L'antena receptora només respon a la part del camp que cau sobre la seva pròpia polarització, i amb les antenes girades $\alpha$ aquesta part és la projecció $E\cos\alpha$. La potència va amb el quadrat del camp, i per tant $C_p = \cos^2\alpha$. Aquesta és la corba teòrica impresa al full de respostes, que passa per $${n(polarizationCoefficient(30), 2)}$ a $30^\circ$ i per $${n(polarizationCoefficient(45), 1)}$ a $45^\circ$. Invertint-la, $\alpha = \arccos\sqrt{C_p} = ${n(alpha, 1)}^\circ$. Sense l'arrel quadrada, $\arccos(${n(cp, 4)})$ dona $${n(alphaNoRoot, 1)}^\circ$.`,
        ),
        equation: tex`C_p = \cos^2\alpha \;\Rightarrow\; \alpha = \arccos\sqrt{C_p} = \arccos\sqrt{${n(cp, 4)}}`,
        result: tex`\alpha = ${n(alpha, 2)}^\circ`,
        preset: { alphaDeg: alpha },
        focus: 'projection',
      },
      {
        id: 'crossed',
        label: 'd)',
        question: t(
          tex`The antennas are now crossed, $\alpha = 90^\circ$. What happens to the detector reading?`,
          tex`Ara les antenes estan creuades, $\alpha = 90^\circ$. Què li passa a la lectura del detector?`,
        ),
        check: choice(
          [
            t(
              tex`It falls below $${n(DETECTOR_RANGE_MV.min / 1000, 1)}$ V, outside the range where the conversion holds`,
              tex`Cau per sota de $${n(DETECTOR_RANGE_MV.min / 1000, 1)}$ V, fora del marge on val la conversió`,
            ),
            t(
              tex`It reads half of $V_{\max}$, $${n(vMax / 2, 0)}$ mV`,
              tex`Marca la meitat de $V_{\max}$, $${n(vMax / 2, 0)}$ mV`,
            ),
            t(
              tex`It reads $V_{\max} - 3\kappa = ${n(minus3Reading, 1)}$ mV`,
              tex`Marca $V_{\max} - 3\kappa = ${n(minus3Reading, 1)}$ mV`,
            ),
            t(
              tex`It stays at $V_{\max}$, because the distance has not changed`,
              tex`Es queda en $V_{\max}$, perquè la distància no ha canviat`,
            ),
          ],
          1,
        ),
        hint: t(
          tex`Drag $\alpha$ to $90^\circ$ and watch the projection of the field.`,
          tex`Arrossega $\alpha$ fins a $90^\circ$ i mira la projecció del camp.`,
        ),
        why: t(
          tex`At $90^\circ$ the projection of the field on the receiver is zero, so $C_p = \cos^2 90^\circ = 0$ and the loss in dB has no bound. The formula of the detector would push the voltage down without limit, and long before that the reading leaves the range where the statement says it is valid. With $V_{\max} = ${n(vMax, 0)}$ mV the floor of $${n(DETECTOR_RANGE_MV.min, 0)}$ mV is reached at $${n(floorDb, 1)}$ dB, which is $C_p = ${n(floorCp, 4)}$ and $\alpha = ${n(floorAlpha, 1)}^\circ$. The lab table stops at $\pm 50^\circ$, where the loss is still $${n(-tableEdgeDb, 1)}$ dB.`,
          tex`A $90^\circ$ la projecció del camp sobre el receptor és zero, de manera que $C_p = \cos^2 90^\circ = 0$ i la pèrdua en dB no té límit. La fórmula del detector faria baixar la tensió sense fi, i molt abans la lectura surt del marge on l'enunciat diu que és vàlida. Amb $V_{\max} = ${n(vMax, 0)}$ mV el terra de $${n(DETECTOR_RANGE_MV.min, 0)}$ mV s'assoleix a $${n(floorDb, 1)}$ dB, que és $C_p = ${n(floorCp, 4)}$ i $\alpha = ${n(floorAlpha, 1)}^\circ$. La taula del laboratori s'atura a $\pm 50^\circ$, on la pèrdua encara és de $${n(-tableEdgeDb, 1)}$ dB.`,
        ),
        equation: tex`C_p(90^\circ) = \cos^2 90^\circ = 0 \qquad V = ${n(DETECTOR_RANGE_MV.min, 0)}\ \text{mV} \;\Rightarrow\; 10\log C_p = \frac{${n(DETECTOR_RANGE_MV.min, 0)} - ${n(vMax, 0)}}{${n(kappa, 1)}}`,
        result: tex`10\log C_p = ${n(floorDb, 1)}\ \text{dB} \qquad \alpha = ${n(floorAlpha, 1)}^\circ`,
        preset: { alphaDeg: 90 },
        focus: 'range',
      },
    ],
    visual: {
      kind: 'polarization',
      title: t(
        'Two linear antennas, one turned by α',
        'Dues antenes lineals, una girada α',
      ),
      alphaDeg: 0,
      vMaxMv: vMax,
      kappaMvPerDb: kappa,
    },
  }
}

/* -------------------------------------------------------------------------- */
/* A5. Antenna lab, preliminary study, section 2: radiation pattern            */
/* -------------------------------------------------------------------------- */

function labPattern(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const kappa = 31.7
  const vMax = 1859
  const v = 1629
  const frequency = 10.5e9
  // −3 dB crossings measured on the printed theoretical curves (page 5).
  const halfWidthE = 14.25
  const halfWidthH = 20.5
  const widthE = 2 * halfWidthE
  const widthH = 2 * halfWidthH
  const tDb = detectorDb(v, vMax, kappa)
  const edgeReading = detectorVoltage(vMax, fromDb(-3), kappa)
  const halfVoltageDb = detectorDb(vMax / 2, vMax, kappa)
  const area = beamArea(widthE, widthH)
  const lambda = wavelength(frequency)
  const aEff = effectiveArea(area.directivity, frequency)
  const squareDegrees = 4 * Math.PI * (180 / Math.PI) ** 2

  return {
    id: 'lab-pattern',
    code: 'A5',
    topic: 'directivity',
    title: t(
      'The pattern of a horn, from millivolts',
      "El diagrama d'una botzina, a partir de mil·livolts",
    ),
    scene: t(
      'A horn is turned step by step in front of a fixed transmitter. How do the detector readings become a pattern in dB, a directivity and an effective area?',
      "Una botzina es gira pas a pas davant d'un transmissor fix. Com es converteixen les lectures del detector en un diagrama en dB, una directivitat i una àrea efectiva?",
    ),
    source: {
      kind: 'practice',
      label: t(
        'Antenna measurement lab, preliminary study',
        "Pràctica de mesura d'antenes, estudi previ",
      ),
      detail: t(
        'Section 2, radiation pattern, pages 3 and 5. The sheet has no printed answers. The beamwidths are read on its theoretical curves.',
        'Apartat 2, diagrama de radiació, pàgines 3 i 5. El full no té respostes impreses. Els amples de feix es llegeixen a les seves corbes teòriques.',
      ),
    },
    statementLang: locale === 'en' ? 'en' : 'ca',
    statement:
      locale === 'en'
        ? [
            tex`In the lab the radiation pattern of an antenna is measured by detecting the power it captures from different directions of space. A second, fixed transmitting antenna is used, while the antenna under test (the receiver) is turned step by step. At every moment the polarization rotation angle is zero ($\alpha = 0$) and the transmitter always points at the receiver. In the initial position, when the two antennas point exactly at each other ($\theta = 0$), the received power is maximum and the radiation pattern is $t(0) = 1 = 0$ dB.`,
            tex`The system uses the receiver described in the previous section, whose voltage is proportional to the logarithm of the power according to the given characterization. Suppose the initial reading, with the antennas pointed for maximum reception, is $V_{\max} = 1859$ mV. If at a certain angle a voltage $V = 1629$ mV is read, what is the value of the radiation pattern, in dB ($<0$), at that angle?`,
            tex`The theoretical radiation patterns of the horn measured in the lab are given on the last pages of this document, for the E and H planes. From these plots, compute the $-3$ dB beamwidths in both planes and the theoretical directivity of the antenna, in dB. Compute also the effective area at $f = 10.5$ GHz.`,
          ]
        : [
            tex`Al laboratori es mesura el diagrama de radiació d'una antena detectant la potència que capta des de diferents direccions de l'espai. Per fer-ho, s'utilitza una altra antena transmissora fixa, mentre l'antena a mesurar (receptora) es va girant pas a pas. En tot moment, l'angle de rotació de polarització, és zero (α=0) i la transmissora sempre apunta a la receptora. La figura mostra esquemàticament el muntatge. En la situació inicial, quan les dues antenes estan perfectament apuntades (θ=0), la potència rebuda és màxima i el diagrama de radiació és $t$(0)=1=0dB.`,
            tex`El sistema utilitza el receptor descrit a l'apartat anterior, en que la tensió és proporcional al logaritme de la potència d'acord amb la caracterització donada. Suposeu que la mesura inicial, quan les antenes estan apuntades a màxima recepció, es $V_{\text{màx}}$=1859 mV. Si, a un determinat angle, es llegeix una tensió de $V$=1629 mV, quin és el valor del diagrama de radiació, en dB (<0), corresponent a aquest angle?`,
            tex`Els diagrames de radiació teòrics de la botzina que es mesura al laboratori es faciliten a les darreres pàgines d'aquest document, pels plans E i H. A partir d'aquestes gràfiques, calculeu els amples de feix a $-3$ dB en ambdós plans i la directivitat teòrica de l'antena, en dB. Calculeu, també, l'àrea efectiva a $f$=10,5 GHz.`,
          ],
    givens: [
      {
        label: t('Detector constant', 'Constant del detector'),
        value: tex`$\kappa = ${n(kappa, 1)}$ mV/dB`,
      },
      {
        label: t('Readings', 'Lectures'),
        value: tex`$V_{\max} = ${n(vMax, 0)}$ mV, $V = ${n(v, 0)}$ mV`,
      },
      {
        label: t(
          'E plane, read on the printed curve',
          'Pla E, llegit a la corba impresa',
        ),
        value: t(
          tex`$-3$ dB at about $\pm ${n(halfWidthE, 2)}^\circ$`,
          tex`$-3$ dB cap a $\pm ${n(halfWidthE, 2)}^\circ$`,
        ),
      },
      {
        label: t(
          'H plane, read on the printed curve',
          'Pla H, llegit a la corba impresa',
        ),
        value: t(
          tex`$-3$ dB at about $\pm ${n(halfWidthH, 1)}^\circ$`,
          tex`$-3$ dB cap a $\pm ${n(halfWidthH, 1)}^\circ$`,
        ),
      },
      {
        label: t('Frequency', 'Freqüència'),
        value: tex`$f = ${n(frequency / 1e9, 1)}$ GHz`,
      },
    ],
    parts: [
      {
        id: 'pattern-db',
        label: 'a)',
        question: t(
          tex`The reading falls from $${n(vMax, 0)}$ mV to $${n(v, 0)}$ mV. What is the radiation pattern at that angle, in dB?`,
          tex`La lectura baixa de $${n(vMax, 0)}$ mV a $${n(v, 0)}$ mV. Quant val el diagrama de radiació en aquell angle, en dB?`,
        ),
        check: numeric(tDb, 0.005, 'dB'),
        hint: t(
          tex`The detector already works in dB. Each $${n(kappa, 1)}$ mV is one of them.`,
          tex`El detector ja treballa en dB. Cada $${n(kappa, 1)}$ mV en són un.`,
        ),
        why: t(
          tex`The pattern in dB is the power received at that angle compared with the power at the maximum, and the detector already works in dB. The reading fell $${n(vMax - v, 0)}$ mV from the aligned position, and each $${n(kappa, 1)}$ mV is one decibel, so $t = ${n(tDb, 3)}$ dB. In linear units that is $t = ${n(fromDb(tDb), 3)}$, less than a fifth of the power. The voltage never has to be converted to watts, because only the ratio matters and any constant offset cancels in the subtraction.`,
          tex`El diagrama en dB és la potència rebuda en aquell angle comparada amb la potència al màxim, i el detector ja treballa en dB. La lectura ha baixat $${n(vMax - v, 0)}$ mV respecte de la posició alineada, i cada $${n(kappa, 1)}$ mV són un decibel, de manera que $t = ${n(tDb, 3)}$ dB. En unitats lineals això és $t = ${n(fromDb(tDb), 3)}$, menys d'una cinquena part de la potència. La tensió no s'ha de passar mai a watts, perquè només compta la relació i qualsevol desplaçament constant es cancel·la en la resta.`,
        ),
        equation: tex`t\,[\text{dB}] = \frac{V - V_{\max}}{\kappa} = \frac{${n(v, 0)} - ${n(vMax, 0)}}{${n(kappa, 1)}}`,
        result: tex`t = ${n(tDb, 3)}\ \text{dB}`,
        trap: t(
          'The answer sheet asks for three decimals in every result.',
          'El full de respostes demana tres xifres decimals a tots els resultats.',
        ),
      },
      {
        id: 'edge-reading',
        label: 'b)',
        question: t(
          tex`While you turn the horn, which reading marks the edge of the $-3$ dB beam?`,
          tex`Mentre gires la botzina, quina lectura marca la vora del feix a $-3$ dB?`,
        ),
        check: choice(
          [
            tex`$V_{\max} - 3\kappa = ${n(edgeReading, 1)}$ mV`,
            tex`$V_{\max}/2 = ${n(vMax / 2, 1)}$ mV`,
            tex`$V_{\max}/\sqrt2 = ${n(vMax / Math.SQRT2, 1)}$ mV`,
            tex`$V_{\max} - \kappa = ${n(vMax - kappa, 1)}$ mV`,
          ],
          3,
        ),
        hint: t(
          'Three decibels are a fixed number of millivolts on this detector.',
          'Tres decibels són un nombre fix de mil·livolts en aquest detector.',
        ),
        why: t(
          tex`The edge of the beam is where the power is $3$ dB below the maximum. On a detector that gives $\kappa$ millivolts per decibel, three decibels are a fixed step of $3 \times ${n(kappa, 1)} = ${n(3 * kappa, 1)}$ mV, whatever $V_{\max}$ is. So the edge reads $${n(vMax, 0)} - ${n(3 * kappa, 1)} = ${n(edgeReading, 1)}$ mV. Halving the voltage would be right for a detector proportional to the power. This one follows the logarithm, and $${n(vMax / 2, 1)}$ mV would be $${n(-halfVoltageDb, 1)}$ dB down.`,
          tex`La vora del feix és on la potència és $3$ dB per sota del màxim. En un detector que dona $\kappa$ mil·livolts per decibel, tres decibels són un pas fix de $3 \times ${n(kappa, 1)} = ${n(3 * kappa, 1)}$ mV, sigui quin sigui $V_{\max}$. Per tant la vora marca $${n(vMax, 0)} - ${n(3 * kappa, 1)} = ${n(edgeReading, 1)}$ mV. Dividir la tensió per dos seria correcte en un detector proporcional a la potència. Aquest segueix el logaritme, i $${n(vMax / 2, 1)}$ mV serien $${n(-halfVoltageDb, 1)}$ dB per sota.`,
        ),
        equation: tex`V_{-3\,\text{dB}} = V_{\max} - 3\,\kappa = ${n(vMax, 0)} - 3 \times ${n(kappa, 1)}`,
        result: tex`V_{-3\,\text{dB}} = ${n(edgeReading, 1)}\ \text{mV}`,
      },
      {
        id: 'directivity',
        label: 'c)',
        question: t(
          tex`With beamwidths of $${n(widthE, 1)}^\circ$ (E plane) and $${n(widthH, 0)}^\circ$ (H plane), what is the approximate directivity of the horn, in dB?`,
          tex`Amb amples de feix de $${n(widthE, 1)}^\circ$ (pla E) i $${n(widthH, 0)}^\circ$ (pla H), quina és la directivitat aproximada de la botzina, en dB?`,
        ),
        check: numeric(area.directivityDb, 0.01, 'dB'),
        hint: t(
          'Count how many beam patches fit in the square of all directions.',
          'Compta quants pedaços de feix caben al quadrat de totes les direccions.',
        ),
        why: t(
          tex`The figure shows the idea. All the directions of space add up to $4\pi$ steradians, the large square of $${n(squareDegrees, 0)}$ square degrees. If the horn sent all its power evenly through a patch as wide as its two $-3$ dB beamwidths, the density inside would be the isotropic one multiplied by the number of patches that fit in the square. With $${n(widthE, 1)}^\circ$ by $${n(widthH, 0)}^\circ$ that is $${n(area.directivity, 1)}$ patches, $${n(area.directivityDb, 2)}$ dB. It is an estimate, because the real beam neither ends at $-3$ dB nor is flat inside. With $4\pi$ in the numerator the widths go in radians, $${n(widthE * RAD, 3)}$ and $${n(widthH * RAD, 3)}$.`,
          tex`La figura mostra la idea. Totes les direccions de l'espai sumen $4\pi$ estereoradians, el quadrat gran de $${n(squareDegrees, 0)}$ graus quadrats. Si la botzina enviés tota la potència per igual a través d'un pedaç tan ample com els seus dos amples de feix a $-3$ dB, la densitat a dins seria la isòtropa multiplicada pel nombre de pedaços que caben al quadrat. Amb $${n(widthE, 1)}^\circ$ per $${n(widthH, 0)}^\circ$ són $${n(area.directivity, 1)}$ pedaços, $${n(area.directivityDb, 2)}$ dB. És una estimació, perquè el feix real ni s'acaba a $-3$ dB ni és pla per dins. Amb $4\pi$ al numerador les amplades van en radians, $${n(widthE * RAD, 3)}$ i $${n(widthH * RAD, 3)}$.`,
        ),
        equation: tex`D \approx \frac{4\pi}{\Delta\theta_E\,\Delta\theta_H} = \frac{4\pi}{${n(widthE * RAD, 3)} \times ${n(widthH * RAD, 3)}}`,
        result: tex`D \approx ${n(area.directivity, 1)} = ${n(area.directivityDb, 2)}\ \text{dB}`,
        trap: t(
          tex`The formula wants full widths, from edge to edge. The curves cross $-3$ dB at about $\pm ${n(halfWidthE, 2)}^\circ$ and $\pm ${n(halfWidthH, 1)}^\circ$, so the widths are $${n(widthE, 1)}^\circ$ and $${n(widthH, 0)}^\circ$.`,
          tex`La fórmula vol amplades senceres, de vora a vora. Les corbes creuen els $-3$ dB cap a $\pm ${n(halfWidthE, 2)}^\circ$ i $\pm ${n(halfWidthH, 1)}^\circ$, de manera que les amplades són $${n(widthE, 1)}^\circ$ i $${n(widthH, 0)}^\circ$.`,
        ),
        preset: { widthADeg: widthE, widthBDeg: widthH },
        focus: 'directivity',
      },
      {
        id: 'effective-area',
        label: 'd)',
        question: t(
          tex`What is the effective area of the horn at $${n(frequency / 1e9, 1)}$ GHz, in $\text{cm}^2$?`,
          tex`Quina és l'àrea efectiva de la botzina a $${n(frequency / 1e9, 1)}$ GHz, en $\text{cm}^2$?`,
        ),
        check: numeric(aEff * 1e4, 0.01, '$\\text{cm}^2$'),
        hint: t(
          tex`Effective area and directivity are tied by $\lambda^2/4\pi$. Start with the wavelength.`,
          tex`L'àrea efectiva i la directivitat estan lligades per $\lambda^2/4\pi$. Comença per la longitud d'ona.`,
        ),
        why: t(
          tex`Effective area answers the receiving question. If a wave of density $\wp$ arrives, a lossless antenna hands over $\wp\,A_{ef}$ watts, the power that crosses a surface of that size. An antenna that concentrates more when it transmits collects more when it receives, and the two are tied by $A_{ef} = \lambda^2 D/4\pi$. At $${n(frequency / 1e9, 1)}$ GHz the wavelength is $${n(lambda * 100, 3)}$ cm, so $A_{ef} = ${n(aEff * 1e4, 2)}\ \text{cm}^2$. The area goes with $\lambda^2$, so the same directivity at a tenth of the frequency needs an area a hundred times larger.`,
          tex`L'àrea efectiva respon la pregunta de la recepció. Si arriba una ona de densitat $\wp$, una antena sense pèrdues lliura $\wp\,A_{ef}$ watts, la potència que travessa una superfície d'aquesta mida. Una antena que concentra més quan transmet recull més quan rep, i les dues coses estan lligades per $A_{ef} = \lambda^2 D/4\pi$. A $${n(frequency / 1e9, 1)}$ GHz la longitud d'ona és de $${n(lambda * 100, 3)}$ cm, i per tant $A_{ef} = ${n(aEff * 1e4, 2)}\ \text{cm}^2$. L'àrea va amb $\lambda^2$, de manera que la mateixa directivitat a una desena part de la freqüència necessita una àrea cent vegades més gran.`,
        ),
        equation: tex`\lambda = \frac{c}{f} = \frac{3\times10^{8}}{${n(frequency / 1e9, 1)}\times10^{9}} = ${n(lambda * 100, 3)}\ \text{cm} \qquad A_{ef} = \frac{\lambda^2}{4\pi}\,D`,
        result: tex`A_{ef} = \frac{${n(lambda * 100, 3)}^2}{4\pi} \times ${n(area.directivity, 1)} = ${n(aEff * 1e4, 2)}\ \text{cm}^2`,
        preset: { widthADeg: widthE, widthBDeg: widthH },
        focus: 'area',
      },
    ],
    visual: {
      kind: 'beam-area',
      title: t(
        'The beam as a patch of all directions',
        'El feix com un pedaç de totes les direccions',
      ),
      widthADeg: widthE,
      widthBDeg: widthH,
      labelA: t('E plane', 'Pla E'),
      labelB: t('H plane', 'Pla H'),
      frequencyHz: frequency,
    },
  }
}

/* -------------------------------------------------------------------------- */
/* A6. Collection, problem 6                                                   */
/* -------------------------------------------------------------------------- */

function collectionP6(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const pAvailable = 4
  const rInput = 60
  const rRad = 56
  const z0 = 50
  const dMax = 1.5
  const distance = 5000
  const elevationDeg = 15
  const thetaDeg = 90 - elevationDeg
  const rho = reflectionMagnitude(rInput, z0)
  const rl = returnLossDb(rho)
  const efficiency = rRad / rInput
  const tToward = cutValue('sin2', thetaDeg)
  const link: LinkSpec = {
    source: {
      kind: 'generator',
      pAvailableW: pAvailable,
      returnLossDb: rl,
      efficiency,
      directivityDb: toDb(dMax),
    },
    patternDb: toDb(tToward),
    distanceM: distance,
    polarizationDeg: 0,
    receiver: null,
  }
  const result = linkLadder(link)
  const delivered = stepOf(link, 'delivered').value
  const radiated = stepOf(link, 'radiated').value
  const dToward = dMax * tToward
  const dWrongAngle = dMax * cutValue('sin2', elevationDeg)

  return {
    id: 'collection-p6',
    code: 'A6',
    topic: 'link',
    title: t('The field 5 km away', 'El camp a 5 km'),
    scene: t(
      'A generator feeds an antenna through a line. What field does a receiver see 5 km away, a little above the horizon?',
      "Un generador alimenta una antena a través d'una línia. Quin camp veu un receptor a 5 km, una mica per sobre de l'horitzó?",
    ),
    source: {
      kind: 'collection',
      label: t(
        'Problem collection, antennas',
        'Col·lecció de problemes, antenes',
      ),
      detail: t(
        'Problem 6, page 31. Printed result on page 35.',
        'Problema 6, pàgina 31. Resultat imprès a la pàgina 35.',
      ),
    },
    statementLang: locale === 'en' ? 'en' : 'es',
    statement:
      locale === 'en'
        ? [
            tex`6) The directivity of the antenna in the figure is $D(\theta,\varphi) = 1.5\,\sin^2\theta$, its input impedance is $R_e = 60\ \Omega$ and its radiation resistance is $R_{rad} = 56\ \Omega$. It is fed through an ideal transmission line of impedance $Z_0 = 50\ \Omega$ by a generator of impedance $R_g = 50\ \Omega$ and available power $P_{max} = 4$ W.`,
            tex`Compute the radiated electric field strength $E_0$ ($\mu$V/m) at 5 km from the antenna and at an elevation of $15^\circ$ above the horizontal plane (XY).`,
          ]
        : [
            tex`6) La directividad de la antena de la figura es $D(\theta,\varphi) = 1.5\,\sin^2\theta$, su impedancia de entrada es $R_e = 60\ \Omega$ y su resistencia de radiación es $R_{rad} = 56\ \Omega$. Se alimenta a través de una línea de transmisión ideal de impedancia $Z_0 = 50\ \Omega$ mediante un generador de impedancia $R_g = 50\ \Omega$ y potencia disponible $P_{max} = 4\ W$.`,
            tex`Calcular la intensidad de campo eléctrico radiado $E_0\ (\mu V/m)$ a 5 km de la antena y con una elevación de 15º respecto del plano horizontal (XY).`,
          ],
    givens: [
      {
        label: t('Generator', 'Generador'),
        value: tex`$P_{\max} = ${n(pAvailable, 0)}$ W, $R_g = Z_0 = ${n(z0, 0)}\ \Omega$`,
      },
      {
        label: t('Antenna', 'Antena'),
        value: tex`$R_e = ${n(rInput, 0)}\ \Omega$, $R_{rad} = ${n(rRad, 0)}\ \Omega$`,
      },
      {
        label: t('Directivity', 'Directivitat'),
        value: tex`$D(\theta) = ${n(dMax, 1)}\,\sin^2\theta$`,
      },
      {
        label: t('Observation point', "Punt d'observació"),
        value: t(
          tex`$r = ${n(distance / 1000, 0)}$ km, elevation $${n(elevationDeg, 0)}^\circ$`,
          tex`$r = ${n(distance / 1000, 0)}$ km, elevació $${n(elevationDeg, 0)}^\circ$`,
        ),
      },
    ],
    parts: [
      {
        id: 'delivered',
        label: 'a)',
        question: t(
          'How much power enters the antenna?',
          "Quanta potència entra a l'antena?",
        ),
        check: numeric(delivered, 0.005, 'W'),
        hint: t(
          tex`The line is $${n(z0, 0)}\ \Omega$ and the antenna shows $${n(rInput, 0)}\ \Omega$. A small wave comes back.`,
          tex`La línia és de $${n(z0, 0)}\ \Omega$ i l'antena presenta $${n(rInput, 0)}\ \Omega$. Torna una ona petita.`,
        ),
        why: t(
          tex`The ladder in the figure starts at the $${n(pAvailable, 0)}$ W the generator can give and loses a little on each rung. The first loss is the mismatch. The line is $${n(z0, 0)}\ \Omega$ and the antenna shows $${n(rInput, 0)}\ \Omega$, so a wave with $\rho = ${n(rho, 3)}$ comes back and carries $|\rho|^2 = ${n(rho ** 2 * 100, 2)}\,\%$ of the power. The antenna takes the rest, $${n(delivered, 3)}$ W. The generator is matched to the line, $R_g = Z_0$, so nothing bounces a second time and the available power is exactly the incident power.`,
          tex`L'escala de la figura comença als $${n(pAvailable, 0)}$ W que pot donar el generador i perd una mica a cada graó. La primera pèrdua és la desadaptació. La línia és de $${n(z0, 0)}\ \Omega$ i l'antena presenta $${n(rInput, 0)}\ \Omega$, de manera que torna una ona amb $\rho = ${n(rho, 3)}$ que s'emporta $|\rho|^2 = ${n(rho ** 2 * 100, 2)}\,\%$ de la potència. L'antena es queda la resta, $${n(delivered, 3)}$ W. El generador està adaptat a la línia, $R_g = Z_0$, de manera que res rebota una segona vegada i la potència disponible és exactament la incident.`,
        ),
        equation: tex`\rho = \frac{R_e - Z_0}{R_e + Z_0} = \frac{${n(rInput, 0)} - ${n(z0, 0)}}{${n(rInput, 0)} + ${n(z0, 0)}} = ${n(rho, 3)} \qquad P_e = P_{\max}\,(1 - |\rho|^2)`,
        result: tex`P_e = ${n(pAvailable, 0)} \times (1 - ${n(rho ** 2, 4)}) = ${n(delivered, 3)}\ \text{W}`,
        focus: 'delivered',
      },
      {
        id: 'radiated',
        label: 'b)',
        question: t(
          'How much of that power is radiated?',
          "Quanta d'aquesta potència es radia?",
        ),
        check: numeric(radiated, 0.005, 'W'),
        hint: t(
          tex`Of the $${n(rInput, 0)}\ \Omega$ at the input, only $${n(rRad, 0)}\ \Omega$ stand for radiation. Both carry the same current.`,
          tex`Dels $${n(rInput, 0)}\ \Omega$ de l'entrada, només $${n(rRad, 0)}\ \Omega$ representen radiació. Per tots dos passa el mateix corrent.`,
        ),
        why: t(
          tex`Of the $${n(rInput, 0)}\ \Omega$ the line sees, only $${n(rRad, 0)}\ \Omega$ stand for power that leaves as radiation. The other $${n(rInput - rRad, 0)}\ \Omega$ are ohmic resistance in series, crossed by the same current, so the power splits in the same proportion as the resistances. The efficiency is $\eta = R_{rad}/R_e = ${n(efficiency, 3)}$ and $P_r = ${n(radiated, 3)}$ W. Using the full $${n(delivered, 3)}$ W as radiated power counts the heat in the conductors as signal.`,
          tex`Dels $${n(rInput, 0)}\ \Omega$ que veu la línia, només $${n(rRad, 0)}\ \Omega$ representen potència que surt com a radiació. Els altres $${n(rInput - rRad, 0)}\ \Omega$ són resistència òhmica en sèrie, travessada pel mateix corrent, de manera que la potència es reparteix en la mateixa proporció que les resistències. L'eficiència és $\eta = R_{rad}/R_e = ${n(efficiency, 3)}$ i $P_r = ${n(radiated, 3)}$ W. Fer servir els $${n(delivered, 3)}$ W sencers com a potència radiada compta la calor dels conductors com a senyal.`,
        ),
        equation: tex`\eta = \frac{R_{rad}}{R_e} = \frac{${n(rRad, 0)}}{${n(rInput, 0)}} = ${n(efficiency, 3)} \qquad P_r = \eta\,P_e`,
        result: tex`P_r = ${n(efficiency, 3)} \times ${n(delivered, 3)} = ${n(radiated, 3)}\ \text{W}`,
        focus: 'radiated',
      },
      {
        id: 'angle',
        label: 'c)',
        question: t(
          tex`The point is $${n(elevationDeg, 0)}^\circ$ above the horizontal plane. Which $\theta$ goes into $D(\theta)$?`,
          tex`El punt és $${n(elevationDeg, 0)}^\circ$ per sobre del pla horitzontal. Quina $\theta$ entra a $D(\theta)$?`,
        ),
        check: choice(
          [
            tex`$\theta = ${n(thetaDeg, 0)}^\circ$`,
            tex`$\theta = ${n(elevationDeg, 0)}^\circ$`,
            tex`$\theta = 90^\circ$`,
            tex`$\theta = ${n(180 - elevationDeg, 0)}^\circ$`,
          ],
          1,
        ),
        hint: t(
          tex`$\theta$ is counted from the z axis. Elevation is counted from the horizontal plane.`,
          tex`$\theta$ es compta des de l'eix z. L'elevació es compta des del pla horitzontal.`,
        ),
        why: t(
          tex`$\theta$ is measured from the z axis and elevation from the horizontal plane, so the two add up to $90^\circ$ and $\theta = ${n(thetaDeg, 0)}^\circ$. The pattern $\sin^2\theta$ has its maximum on the horizon, and at $${n(thetaDeg, 0)}^\circ$ it has only dropped to $${n(tToward, 3)}$, so $D = ${n(dMax, 1)} \times ${n(tToward, 3)} = ${n(dToward, 3)}$. Putting $${n(elevationDeg, 0)}^\circ$ straight into the formula gives $D = ${n(dWrongAngle, 2)}$, as if the point were almost on the axis of the antenna, where it hardly radiates.`,
          tex`$\theta$ es mesura des de l'eix z i l'elevació des del pla horitzontal, de manera que totes dues sumen $90^\circ$ i $\theta = ${n(thetaDeg, 0)}^\circ$. El diagrama $\sin^2\theta$ té el màxim a l'horitzó, i a $${n(thetaDeg, 0)}^\circ$ només ha baixat a $${n(tToward, 3)}$, de manera que $D = ${n(dMax, 1)} \times ${n(tToward, 3)} = ${n(dToward, 3)}$. Posar $${n(elevationDeg, 0)}^\circ$ directament a la fórmula dona $D = ${n(dWrongAngle, 2)}$, com si el punt fos gairebé a l'eix de l'antena, on quasi no radia.`,
        ),
        equation: tex`\theta = 90^\circ - ${n(elevationDeg, 0)}^\circ = ${n(thetaDeg, 0)}^\circ \qquad D(${n(thetaDeg, 0)}^\circ) = ${n(dMax, 1)}\,\sin^2 ${n(thetaDeg, 0)}^\circ`,
        result: tex`D(${n(thetaDeg, 0)}^\circ) = ${n(dToward, 3)}`,
        focus: 'toward',
      },
      {
        id: 'field',
        label: 'd)',
        question: t(
          tex`What is the rms electric field at that point, in $\mu$V/m?`,
          tex`Quin és el camp elèctric eficaç en aquell punt, en $\mu$V/m?`,
        ),
        check: numeric(result.fieldRms * 1e6, 0.005, tex`$\mu$V/m`),
        hint: t(
          tex`Spread $P_r\,D$ over the sphere of radius $r$ to get the density, then use $\wp = |E|^2/120\pi$.`,
          tex`Reparteix $P_r\,D$ sobre l'esfera de radi $r$ per obtenir la densitat i després fes servir $\wp = |E|^2/120\pi$.`,
        ),
        why: t(
          tex`Now the power spreads. An isotropic source would put $P_r/4\pi r^2$ on the sphere of radius $${n(distance / 1000, 0)}$ km, and this antenna puts $D(${n(thetaDeg, 0)}^\circ)$ times that toward the point, $\wp = ${n(result.densityWm2 * 1e9, 2)}\ \text{nW/m}^2$. A plane wave carries $\wp = |E|^2/120\pi$ with $E$ in rms, so $|E| = \sqrt{120\pi\,\wp} = ${n(result.fieldRms * 1e6, 0)}\ \mu$V/m. The density falls as $1/r^2$ and the field as $1/r$. Move the distance slider to twice the distance and the density drops to a quarter while the field only halves.`,
          tex`Ara la potència s'escampa. Una font isòtropa posaria $P_r/4\pi r^2$ sobre l'esfera de radi $${n(distance / 1000, 0)}$ km, i aquesta antena hi posa $D(${n(thetaDeg, 0)}^\circ)$ vegades això cap al punt, $\wp = ${n(result.densityWm2 * 1e9, 2)}\ \text{nW/m}^2$. Una ona plana transporta $\wp = |E|^2/120\pi$ amb $E$ eficaç, de manera que $|E| = \sqrt{120\pi\,\wp} = ${n(result.fieldRms * 1e6, 0)}\ \mu$V/m. La densitat cau com $1/r^2$ i el camp com $1/r$. Mou el control de distància al doble i la densitat baixa a una quarta part mentre que el camp només es redueix a la meitat.`,
        ),
        equation: tex`\wp = \frac{P_r\,D(\theta)}{4\pi r^2} = \frac{${n(radiated, 3)} \times ${n(dToward, 3)}}{4\pi \times ${n(distance, 0)}^2} \qquad |E| = \sqrt{120\pi\,\wp}`,
        result: tex`\wp = ${n(result.densityWm2 * 1e9, 2)}\ \text{nW/m}^2 \qquad |E| = ${n(result.fieldRms * 1e6, 0)}\ \mu\text{V/m}`,
        trap: t(
          tex`The printed result is an rms value. A peak amplitude would be $\sqrt2$ times larger.`,
          tex`El resultat imprès és un valor eficaç. Una amplitud de pic seria $\sqrt2$ vegades més gran.`,
        ),
        focus: 'field',
      },
    ],
    visual: {
      kind: 'link-ladder',
      title: t(
        'From the generator to the field in the air',
        "Del generador al camp a l'aire",
      ),
      link,
      sliders: ['distanceM', 'patternDb'],
    },
  }
}

/* -------------------------------------------------------------------------- */
/* A7. Final exam, June 2017, problems 14 to 16                                */
/* -------------------------------------------------------------------------- */

function june2017P14(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const efficiency = 0.85
  const directivityDb = 25
  const frequency = 10e9
  const lineLossDb = 4
  const figureDb = 2
  const gainDb = 30
  const ambientK = 300
  const fieldRms = 562.3e-6
  const bandwidth = 5e6
  const ta = 200
  const stagesWith = (lossDb: number): readonly NoiseStageSpec[] => [
    { id: 'antenna', kind: 'antenna-loss', efficiency, physicalK: ambientK },
    { id: 'line', kind: 'line', lossDb, physicalK: ambientK },
    { id: 'rx', kind: 'amplifier', gainDb, figureDb },
  ]
  const area = effectiveArea(fromDb(directivityDb), frequency)
  const density = powerDensityFromField(fieldRms)
  const signalIdeal = density * area
  const chain = noiseChain({
    antennaTemperatureK: ta,
    stages: stagesWith(lineLossDb),
    bandwidthHz: bandwidth,
    signalW: signalIdeal,
  })
  const antenna = rowOf(chain, 'antenna')
  const line = rowOf(chain, 'line')
  const rx = rowOf(chain, 'rx')
  const loss = fromDb(lineLossDb)
  const figure = fromDb(figureDb)
  const rawSum = antenna.ownK + line.ownK + rx.ownK
  const rxShare = rx.referredK / chain.equivalentK
  const halfLoss = lineLossForReceiverShare(
    0.5,
    efficiency,
    ambientK,
    ambientK,
    rx.ownK,
  )
  const halfLossDb = toDb(halfLoss)
  const halfChain = noiseChain({
    antennaTemperatureK: ta,
    stages: stagesWith(halfLossDb),
    bandwidthHz: bandwidth,
    signalW: signalIdeal,
  })
  const signalOut = signalIdeal * chain.totalGain
  const signalOutDbm = wattsToDbm(signalOut)
  const signalAtReceiver = (signalIdeal * efficiency) / loss
  const noiseIn = noisePower(chain.systemK, bandwidth)
  const snr = signalIdeal / noiseIn
  const snrDb = toDb(snr)
  const snrTwiceDb = toDb(signalAtReceiver / noiseIn)

  return {
    id: 'june-2017-p14-p16',
    code: 'A7',
    topic: 'noise',
    title: t(
      'From the wave to the signal-to-noise ratio',
      "De l'ona a la relació senyal-soroll",
    ),
    scene: t(
      'A wave reaches a lossy antenna, a line and a receiver. How strong is the signal at the output, and how far above the noise does it stand?',
      'Una ona arriba a una antena amb pèrdues, una línia i un receptor. Quin senyal hi ha a la sortida, i quant queda per sobre del soroll?',
    ),
    source: {
      kind: 'past-exam',
      label: t('Final exam, June 2017', 'Examen final, juny de 2017'),
      detail: t(
        'Problems 14, 15 and 16, solved by hand.',
        'Problemes 14, 15 i 16, resolts a mà.',
      ),
    },
    statementLang: locale === 'en' ? 'en' : 'es',
    statement:
      locale === 'en'
        ? [
            tex`P14.- P15.- A receiving system is made of a lossy antenna with $\eta_\ell = 0.85$ and directivity $D = 25$ dB at the frequency of 10 GHz, a transmission line of total attenuation $L = 4$ dB and a receiver with $F_R = 2$ dB and $G_R = 30$ dB. Compute the equivalent temperature of the system $T_{eqs}$ if the ambient temperature is $T_{amb} = 300$ K and $T_0 = 290$ K. What should the total attenuation of the transmission line be, in dB, if the total contribution of the receiver to the equivalent temperature of the system must be 50%?`,
            tex`P16.- A wave at the frequency of 10 GHz with an rms electric field of 562.3 $\mu$V/m falls on the antenna of the previous problem. Compute the signal at the output of the receiver in dBm. Compute the signal-to-noise ratio at the output of the receiver in dB if the noise bandwidth is $B = 5$ MHz, the antenna temperature $T_a = 200$ K and the Boltzmann constant $k = 1.38\cdot10^{-23}$ J/K.`,
          ]
        : [
            tex`P14.- P15.- Un sistema receptor está compuesto por una antena con pérdidas con $\eta_\ell = 0.85$ y directividad $D = 25$ dB a la frecuencia de 10 GHz, una línea de transmisión de atenuación total $L = 4$ dB y un receptor con $F_R = 2$ dB y $G_R = 30$ dB. Calcule la temperatura equivalente del sistema $T_{eqs}$ si la temperatura ambiente $T_{amb} = 300$ K y $T_0 = 290$ K. ¿Cuánto debería valer la atenuación total de la línea de transmisión, en dB, si la contribución total del receptor a la temperatura equivalente del sistema debe de ser del 50%?`,
            tex`P16.- Sobre la antena del problema anterior incide una onda a la frecuencia de 10 GHz con un campo eléctrico eficaz de 562,3 $\mu$V/m. Calcular la señal a la salida del receptor en dBm. Calcular la relación señal a ruido a la salida del receptor en dB si el ancho de banda de ruido $B = 5$ MHz, la temperatura de antena $T_a = 200$ K y la constante del Boltzmann $k = 1.38\cdot10^{-23}$ J/K.`,
          ],
    givens: [
      {
        label: t('Antenna', 'Antena'),
        value: tex`$\eta_\ell = ${n(efficiency, 2)}$, $D = ${n(directivityDb, 0)}$ dB, $f = ${n(frequency / 1e9, 0)}$ GHz`,
      },
      {
        label: t('Line', 'Línia'),
        value: tex`$L = ${n(lineLossDb, 0)}$ dB, $T_{amb} = ${n(ambientK, 0)}$ K`,
      },
      {
        label: t('Receiver', 'Receptor'),
        value: tex`$F_R = ${n(figureDb, 0)}$ dB, $G_R = ${n(gainDb, 0)}$ dB`,
      },
      {
        label: t('Incident wave', 'Ona incident'),
        value: t(
          tex`$|E| = ${n(fieldRms * 1e6, 1)}\ \mu$V/m, rms`,
          tex`$|E| = ${n(fieldRms * 1e6, 1)}\ \mu$V/m, eficaç`,
        ),
      },
      {
        label: t('Noise', 'Soroll'),
        value: tex`$B = ${n(bandwidth / 1e6, 0)}$ MHz, $T_a = ${n(ta, 0)}$ K`,
      },
      {
        label: t('Reference', 'Referència'),
        value: t(
          tex`The figure of the statement places $T_{eqs}$ at an ideal antenna, $\eta_\ell = 1$`,
          tex`La figura de l'enunciat situa $T_{eqs}$ en una antena ideal, $\eta_\ell = 1$`,
        ),
      },
      {
        label: t('Constants', 'Constants'),
        value: tex`$k = ${n(BOLTZMANN * 1e23, 2)}\cdot10^{-23}$ J/K, $T_0 = ${n(T0, 0)}$ K`,
      },
    ],
    parts: [
      {
        id: 'referral',
        label: 'a)',
        question: t(
          tex`Alone, the receiver has $T_R = T_0\,(F_R - 1) = ${n(rx.ownK, 1)}$ K at its own input. How much does it count at the ideal antenna, in front of $\eta_\ell$ and of the line?`,
          tex`Tot sol, el receptor té $T_R = T_0\,(F_R - 1) = ${n(rx.ownK, 1)}$ K a la seva entrada. Quant compta a l'antena ideal, davant de $\eta_\ell$ i de la línia?`,
        ),
        check: choice(
          [
            tex`$T_R\,L/\eta_\ell = ${n(rx.referredK, 1)}$ K`,
            tex`$T_R\,\eta_\ell/L = ${n((rx.ownK * efficiency) / loss, 1)}$ K`,
            tex`$T_R/(L\,\eta_\ell) = ${n(rx.ownK / (loss * efficiency), 1)}$ K`,
            t(
              tex`$T_R = ${n(rx.ownK, 1)}$ K, the same`,
              tex`$T_R = ${n(rx.ownK, 1)}$ K, la mateixa`,
            ),
          ],
          2,
        ),
        hint: t(
          'Think of a noise source at the ideal antenna. How large must it be to reach the receiver with the strength of the receiver noise, after the two losses?',
          "Pensa en una font de soroll a l'antena ideal. Com de gran ha de ser per arribar al receptor amb la força del soroll del receptor, després de les dues pèrdues?",
        ),
        why: t(
          tex`The dashed mark in the figure is the place where everything is added, which is the ideal antenna before the ohmic loss. The $${n(rx.ownK, 1)}$ K of the receiver are defined at its own input, two blocks later. A noise source at the ideal antenna loses a factor $\eta_\ell$ in the antenna and a factor $1/L$ in the line on its way to the receiver, so to arrive as $${n(rx.ownK, 1)}$ K it has to start $L/\eta_\ell = ${n(loss / efficiency, 3)}$ times larger, $${n(rx.referredK, 1)}$ K. Dividing the other way gives $${n((rx.ownK * efficiency) / loss, 1)}$ K, which would mean that putting losses in front of a receiver makes it quieter.`,
          tex`La marca discontínua de la figura és el lloc on se suma tot: l'antena ideal, abans de la pèrdua òhmica. Els $${n(rx.ownK, 1)}$ K del receptor estan definits a la seva entrada, dos blocs més enllà. Una font de soroll a l'antena ideal perd un factor $\eta_\ell$ a l'antena i un factor $1/L$ a la línia de camí al receptor, de manera que per arribar-hi com a $${n(rx.ownK, 1)}$ K ha de sortir $L/\eta_\ell = ${n(loss / efficiency, 3)}$ vegades més gran, $${n(rx.referredK, 1)}$ K. Dividir a l'inrevés dona $${n((rx.ownK * efficiency) / loss, 1)}$ K, i això voldria dir que posar pèrdues davant d'un receptor el fa més silenciós.`,
        ),
        equation: tex`T_R = T_0\,(F_R - 1) = ${n(T0, 0)} \times ${n(figure - 1, 3)} = ${n(rx.ownK, 1)}\ \text{K} \qquad T_R^{\,ant} = \frac{T_R\,L}{\eta_\ell}`,
        result: tex`T_R^{\,ant} = \frac{${n(rx.ownK, 1)} \times ${n(loss, 3)}}{${n(efficiency, 2)}} = ${n(rx.referredK, 1)}\ \text{K}`,
        focus: 'rx',
      },
      {
        id: 'system',
        label: 'b)',
        question: t(
          tex`What is the equivalent noise temperature of the system, $T_{eqs}$, at the ideal antenna?`,
          tex`Quina és la temperatura equivalent de soroll del sistema, $T_{eqs}$, a l'antena ideal?`,
        ),
        check: numeric(chain.equivalentK, 0.005, 'K'),
        hint: t(
          'There are three blocks, so there are three terms, one for the ohmic loss of the antenna, one for the line and one for the receiver. Each one is divided by the gain in front of it.',
          "Tres blocs, tres termes: la pèrdua òhmica de l'antena, la línia i el receptor. Cadascun es divideix pel guany que té al davant.",
        ),
        why: t(
          tex`The bar under the blocks has one segment per block, all measured at the ideal antenna. The ohmic loss of the antenna is an attenuator of loss $1/\eta_\ell$ at $${n(ambientK, 0)}$ K with nothing in front, $${n(ambientK, 0)}\,(1/${n(efficiency, 2)} - 1) = ${n(antenna.referredK, 1)}$ K. The line has $T_{amb}\,(L - 1) = ${n(line.ownK, 1)}$ K at its own input and sits behind $\eta_\ell$, so it counts $${n(line.referredK, 1)}$ K. The receiver counts the $${n(rx.referredK, 1)}$ K of the previous part. The bar is $${n(chain.equivalentK, 1)}$ K long. Adding the three temperatures as each block gives them, $${n(rawSum, 0)}$ K, leaves out that every loss in front makes the later noise weigh more.`,
          tex`La barra de sota dels blocs té un segment per bloc, tots mesurats a l'antena ideal. La pèrdua òhmica de l'antena és un atenuador de pèrdua $1/\eta_\ell$ a $${n(ambientK, 0)}$ K sense res al davant, $${n(ambientK, 0)}\,(1/${n(efficiency, 2)} - 1) = ${n(antenna.referredK, 1)}$ K. La línia té $T_{amb}\,(L - 1) = ${n(line.ownK, 1)}$ K a la seva entrada i és darrere de $\eta_\ell$, de manera que compta $${n(line.referredK, 1)}$ K. El receptor compta els $${n(rx.referredK, 1)}$ K de l'apartat anterior. La barra fa $${n(chain.equivalentK, 1)}$ K de llarg. Sumar les tres temperatures tal com les dona cada bloc, $${n(rawSum, 0)}$ K, deixa fora que cada pèrdua del davant fa pesar més el soroll posterior.`,
        ),
        equation: tex`T_{eqs} = T_{amb}\left(\frac{1}{\eta_\ell} - 1\right) + \frac{T_{amb}\,(L - 1)}{\eta_\ell} + \frac{T_0\,(F_R - 1)\,L}{\eta_\ell}`,
        result: tex`T_{eqs} = ${n(antenna.referredK, 1)} + ${n(line.referredK, 1)} + ${n(rx.referredK, 1)} = ${n(chain.equivalentK, 1)}\ \text{K}`,
        trap: t(
          tex`The antenna and the line are at $T_{amb} = ${n(ambientK, 0)}$ K. $T_0 = ${n(T0, 0)}$ K only goes with the noise figure of the receiver.`,
          tex`L'antena i la línia estan a $T_{amb} = ${n(ambientK, 0)}$ K. $T_0 = ${n(T0, 0)}$ K només va amb el factor de soroll del receptor.`,
        ),
        focus: 'total',
      },
      {
        id: 'half-loss',
        label: 'c)',
        question: t(
          tex`With $L = ${n(lineLossDb, 0)}$ dB the receiver is $${n(rxShare * 100, 1)}\,\%$ of $T_{eqs}$. Which line attenuation, in dB, makes it exactly half?`,
          tex`Amb $L = ${n(lineLossDb, 0)}$ dB el receptor és el $${n(rxShare * 100, 1)}\,\%$ de $T_{eqs}$. Quina atenuació de la línia, en dB, fa que sigui exactament la meitat?`,
        ),
        check: numeric(halfLossDb, 0.01, 'dB'),
        hint: t(
          tex`Half of the total means that the receiver term equals the sum of the other two. $L$ appears on both sides.`,
          tex`La meitat del total vol dir que el terme del receptor és igual a la suma dels altres dos. $L$ surt als dos costats.`,
        ),
        why: t(
          tex`Half of the bar means that the receiver segment is as long as the other two together. The antenna loss and the line are both at $${n(ambientK, 0)}$ K, so together they act as one attenuator of loss $L/\eta_\ell$ and their two segments add up to $T_{amb}\,(L/\eta_\ell - 1)$. Setting that equal to $T_R\,L/\eta_\ell$ leaves a single $L$ to solve for, $L = T_{amb}\,\eta_\ell/(T_{amb} - T_R) = ${n(halfLoss, 3)}$, which is $${n(halfLossDb, 2)}$ dB. The answer is a shorter line than the one given. Less loss shrinks both segments, and the line segment shrinks faster because it would vanish at $L = 1$ while the receiver would still be there. Move the loss control to $${n(halfLossDb, 2)}$ dB and the bar reads $${n(halfChain.equivalentK, 1)}$ K with the receiver at one half.`,
          tex`La meitat de la barra vol dir que el segment del receptor és tan llarg com els altres dos junts. La pèrdua de l'antena i la línia estan totes dues a $${n(ambientK, 0)}$ K, de manera que juntes fan d'un sol atenuador de pèrdua $L/\eta_\ell$ i els seus dos segments sumen $T_{amb}\,(L/\eta_\ell - 1)$. Igualar això a $T_R\,L/\eta_\ell$ deixa una sola $L$ per aïllar, $L = T_{amb}\,\eta_\ell/(T_{amb} - T_R) = ${n(halfLoss, 3)}$, que són $${n(halfLossDb, 2)}$ dB. La resposta és una línia més curta que la de l'enunciat. Menys pèrdua escurça els dos segments, i el de la línia s'escurça més de pressa perquè desapareixeria amb $L = 1$ mentre que el receptor encara hi seria. Mou el control de pèrdua a $${n(halfLossDb, 2)}$ dB i la barra marca $${n(halfChain.equivalentK, 1)}$ K amb el receptor a la meitat.`,
        ),
        equation: tex`\frac{T_R\,L}{\eta_\ell} = T_{amb}\left(\frac{L}{\eta_\ell} - 1\right) \;\Rightarrow\; L = \frac{T_{amb}\,\eta_\ell}{T_{amb} - T_0\,(F_R - 1)}`,
        result: tex`L = \frac{${n(ambientK, 0)} \times ${n(efficiency, 2)}}{${n(ambientK, 0)} - ${n(rx.ownK, 1)}} = ${n(halfLoss, 3)} \;\to\; ${n(halfLossDb, 2)}\ \text{dB}`,
        preset: { lossDb: halfLossDb },
        focus: 'rx',
      },
      {
        id: 'signal-out',
        label: 'd)',
        question: t(
          tex`Back to $L = ${n(lineLossDb, 0)}$ dB. A wave of $${n(fieldRms * 1e6, 1)}\ \mu$V/m rms arrives. What is the signal at the output of the receiver, in dBm?`,
          tex`Tornem a $L = ${n(lineLossDb, 0)}$ dB. Arriba una ona de $${n(fieldRms * 1e6, 1)}\ \mu$V/m eficaços. Quin és el senyal a la sortida del receptor, en dBm?`,
        ),
        check: numeric(signalOutDbm, 0.005, 'dBm'),
        hint: t(
          tex`Density from the rms field, times $A_{ef} = \lambda^2 D/4\pi$. Then take it through the real chain, which is $\eta_\ell$, $1/L$ and $G_R$.`,
          tex`Densitat a partir del camp eficaç, per $A_{ef} = \lambda^2 D/4\pi$. Després la cadena real: $\eta_\ell$, $1/L$ i $G_R$.`,
        ),
        why: t(
          tex`The signal follows the blocks of the figure from top to bottom. The wave carries $\wp = |E|^2/120\pi = ${n(density * 1e9, 3)}\ \text{nW/m}^2$, with $E$ in rms. An antenna of directivity $${n(directivityDb, 0)}$ dB at $\lambda = ${n(wavelength(frequency) * 100, 0)}$ cm collects it over $A_{ef} = \lambda^2 D/4\pi = ${n(area * 1e4, 0)}\ \text{cm}^2$, which would be $${n(signalIdeal * 1e12, 1)}$ pW with a lossless antenna. The real signal then crosses every block, so it takes $\times\,${n(efficiency, 2)}$ in the antenna, $-${n(lineLossDb, 0)}$ dB in the line and $+${n(gainDb, 0)}$ dB in the receiver, and leaves at $${n(signalOutDbm, 2)}$ dBm. $A_{ef}$ is built from the directivity, so the ohmic loss has to be applied once, as a separate factor.`,
          tex`El senyal segueix els blocs de la figura de dalt a baix. L'ona transporta $\wp = |E|^2/120\pi = ${n(density * 1e9, 3)}\ \text{nW/m}^2$, amb $E$ eficaç. Una antena de directivitat $${n(directivityDb, 0)}$ dB a $\lambda = ${n(wavelength(frequency) * 100, 0)}$ cm la recull sobre $A_{ef} = \lambda^2 D/4\pi = ${n(area * 1e4, 0)}\ \text{cm}^2$, que serien $${n(signalIdeal * 1e12, 1)}$ pW amb una antena sense pèrdues. El senyal real travessa després cada bloc: $\times\,${n(efficiency, 2)}$ a l'antena, $-${n(lineLossDb, 0)}$ dB a la línia i $+${n(gainDb, 0)}$ dB al receptor, i surt a $${n(signalOutDbm, 2)}$ dBm. $A_{ef}$ es construeix amb la directivitat, de manera que la pèrdua òhmica s'ha d'aplicar una vegada, com a factor a part.`,
        ),
        equation: tex`\wp = \frac{|E|^2}{120\pi} \qquad A_{ef} = \frac{\lambda^2}{4\pi}\,D \qquad S_0 = \wp\,A_{ef}\,\eta_\ell\,\frac{1}{L}\,G_R`,
        result: tex`S_0 = ${n(signalIdeal * 1e12, 2)}\ \text{pW} \times ${n(efficiency, 2)} \times ${n(1 / loss, 3)} \times ${n(fromDb(gainDb), 0)} = ${n(signalOut * 1e9, 2)}\ \text{nW} \;\to\; ${n(signalOutDbm, 2)}\ \text{dBm}`,
        trap: t(
          tex`The field is an rms value, so $\wp = |E|^2/120\pi$ has no factor $1/2$. Treating it as a peak value loses 3 dB.`,
          tex`El camp és un valor eficaç, de manera que $\wp = |E|^2/120\pi$ no porta cap factor $1/2$. Tractar-lo com a valor de pic fa perdre 3 dB.`,
        ),
        preset: { lossDb: lineLossDb },
        focus: 'output',
      },
      {
        id: 'snr',
        label: 'e)',
        question: t(
          tex`What is the signal-to-noise ratio at the output of the receiver, in dB, with $B = ${n(bandwidth / 1e6, 0)}$ MHz and $T_a = ${n(ta, 0)}$ K?`,
          tex`Quina és la relació senyal-soroll a la sortida del receptor, en dB, amb $B = ${n(bandwidth / 1e6, 0)}$ MHz i $T_a = ${n(ta, 0)}$ K?`,
        ),
        check: numeric(snrDb, 0.005, 'dB'),
        hint: t(
          tex`$T_{eqs}$ sits at the ideal antenna. Compare it with the signal at that same place.`,
          tex`$T_{eqs}$ és a l'antena ideal. Compara-la amb el senyal en aquell mateix lloc.`,
        ),
        why: t(
          tex`From the dashed mark onward, signal and noise cross the same blocks, so their ratio at the output is the ratio at the mark. The noise there is the whole bar turned into power, $k\,(T_a + T_{eqs})\,B = k \times ${n(chain.systemK, 1)}\ \text{K} \times ${n(bandwidth / 1e6, 0)}\ \text{MHz} = ${n(noiseIn * 1e15, 1)}$ fW. The signal at that same place is what an ideal antenna would deliver, $\wp\,A_{ef} = ${n(signalIdeal * 1e12, 1)}$ pW, with no $\eta_\ell$ and no $1/L$. The ratio is $${n(snr, 0)}$, $${n(snrDb, 1)}$ dB. Taking the signal at the receiver input, $${n(signalAtReceiver * 1e12, 2)}$ pW, against this noise counts the two losses twice and gives $${n(snrTwiceDb, 1)}$ dB.`,
          tex`De la marca discontínua endavant, senyal i soroll travessen els mateixos blocs, de manera que la seva relació a la sortida és la relació a la marca. El soroll allà és tota la barra convertida en potència, $k\,(T_a + T_{eqs})\,B = k \times ${n(chain.systemK, 1)}\ \text{K} \times ${n(bandwidth / 1e6, 0)}\ \text{MHz} = ${n(noiseIn * 1e15, 1)}$ fW. El senyal en aquell mateix lloc és el que lliuraria una antena ideal, $\wp\,A_{ef} = ${n(signalIdeal * 1e12, 1)}$ pW, sense $\eta_\ell$ ni $1/L$. La relació és $${n(snr, 0)}$, $${n(snrDb, 1)}$ dB. Agafar el senyal a l'entrada del receptor, $${n(signalAtReceiver * 1e12, 2)}$ pW, contra aquest soroll compta les dues pèrdues dues vegades i dona $${n(snrTwiceDb, 1)}$ dB.`,
        ),
        equation: tex`\left(\frac{S}{N}\right)_0 = \frac{\wp\,A_{ef}}{k\,(T_a + T_{eqs})\,B}`,
        result: tex`\left(\frac{S}{N}\right)_0 = \frac{${n(signalIdeal * 1e12, 2)}\ \text{pW}}{${n(noiseIn * 1e15, 1)}\ \text{fW}} = ${n(snr, 1)} \;\to\; ${n(snrDb, 2)}\ \text{dB}`,
        trap: t(
          tex`Signal and noise must be taken at the same point. With $T_{eqs}$ at the ideal antenna, the signal is $\wp\,A_{ef}$.`,
          tex`Senyal i soroll s'han d'agafar al mateix punt. Amb $T_{eqs}$ a l'antena ideal, el senyal és $\wp\,A_{ef}$.`,
        ),
        preset: { lossDb: lineLossDb },
        focus: 'output',
      },
    ],
    visual: {
      kind: 'noise-chain',
      title: t(
        'What each block adds at the ideal antenna',
        "Què afegeix cada bloc a l'antena ideal",
      ),
      antennaTemperatureK: ta,
      stages: [
        {
          id: 'antenna',
          kind: 'antenna-loss',
          efficiency,
          physicalK: ambientK,
          label: t('Antenna losses', "Pèrdues de l'antena"),
        },
        {
          id: 'line',
          kind: 'line',
          lossDb: lineLossDb,
          physicalK: ambientK,
          label: t('Transmission line', 'Línia de transmissió'),
        },
        {
          id: 'rx',
          kind: 'amplifier',
          gainDb,
          figureDb,
          label: t('Receiver', 'Receptor'),
        },
      ],
      bandwidthHz: bandwidth,
      signalW: signalIdeal,
      sliders: ['lossDb', 'antennaTemperatureK'],
    },
  }
}

/* -------------------------------------------------------------------------- */
/* A8. Final exam, June 2026, problem 9                                        */
/* -------------------------------------------------------------------------- */

function june2026P9(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const efficiency = 0.85
  const preampGainDb = 50
  const preampFigureDb = 0.3
  const cableDbPerM = 0.5
  const cableLength = 20
  const cableLossDb = cableDbPerM * cableLength
  const ampGainDb = 30
  const ampFigureDb = 3
  const density = 8.8e-12
  const frequency = 11e9
  const ta = 60
  const ambientK = 300
  const signalAtTerminals = 1.4e-12
  const aEff = signalAtTerminals / (density * efficiency)
  const aEffNoEfficiency = signalAtTerminals / density
  const d = directivityFromEffectiveArea(aEff, frequency)
  const lambda = wavelength(frequency)
  const isotropicArea = effectiveArea(1, frequency)
  const stages: readonly NoiseStageSpec[] = [
    { id: 'antenna', kind: 'antenna-loss', efficiency, physicalK: ambientK },
    {
      id: 'preamp',
      kind: 'amplifier',
      gainDb: preampGainDb,
      figureDb: preampFigureDb,
    },
    { id: 'cable', kind: 'line', lossDb: cableLossDb, physicalK: ambientK },
    { id: 'amp', kind: 'amplifier', gainDb: ampGainDb, figureDb: ampFigureDb },
  ]
  const chain = noiseChain({
    antennaTemperatureK: ta,
    stages,
    bandwidthHz: null,
    signalW: signalAtTerminals / efficiency,
  })
  const antenna = rowOf(chain, 'antenna')
  const preamp = rowOf(chain, 'preamp')
  const cable = rowOf(chain, 'cable')
  const amp = rowOf(chain, 'amp')
  const r = signalToNoiseLoss(chain, 'preamp', 'amp')
  const rawTail = cable.ownK + amp.ownK
  const cableLoss = fromDb(cableLossDb)

  return {
    id: 'june-2026-p9',
    code: 'A8',
    topic: 'noise',
    title: t(
      'What 50 dB up front do to the noise',
      'Què fan 50 dB al davant amb el soroll',
    ),
    scene: t(
      'A satellite dish feeds a preamplifier, twenty metres of lossy cable and a second amplifier. How much does everything after the preamplifier spoil the signal-to-noise ratio?',
      'Una parabòlica alimenta un preamplificador, vint metres de cable amb pèrdues i un segon amplificador. Quant espatlla la relació senyal-soroll tot el que ve després del preamplificador?',
    ),
    source: {
      kind: 'past-exam',
      label: t('Final exam, June 2026', 'Examen final, juny de 2026'),
      detail: t('Problem 9, solved.', 'Problema 9, resolt.'),
    },
    statementLang: locale === 'en' ? 'en' : 'ca',
    statement:
      locale === 'en'
        ? [
            tex`P9. In a satellite television receiving system, an antenna with loss efficiency $\eta_\ell = 0.85$ has been connected to a preamplifier of gain 50 dB and noise figure 0.3 dB. At the output of the preamplifier there is a cable of attenuation 0.5 dB/m and length 20 m, and at the other end of the cable an amplifier of gain 30 dB and noise figure 3 dB (see figure). A power density of 8.8 $\text{pW/m}^2$ arrives at the antenna at a frequency of 11 GHz. The antenna temperature is $T_a = 60$ K, the ambient temperature $T_{amb} = 300$ K and $T_0 = 290$ K.`,
            tex`Compute the directivity of the receiving antenna, in dB, if the signal at the terminals of the antenna (real antenna) is 1.4 pW. Compute also the ratio $r$ between the signal-to-noise ratio at the output of the preamplifier and at the output of the amplifier, in dB (worsening of the S/N), defined as $r = \dfrac{(S/N)_{out-pream}}{(S/N)_{out-a}}$`,
          ]
        : [
            tex`P9.- En un sistema de recepció de televisió per satèl·lit, s'ha connectat una antena, amb eficiència de pèrdues $\eta_\ell = 0{,}85$, a un preamplificador de guany 50 dB i factor de soroll 0,3 dB. A la sortida del preamplificador es connecta un cable, d'atenuació 0,5 dB/m i longitud 20 m, i a l'altra banda del cable es connecta un amplificador de guany 30 dB i factor de soroll 3 dB (vegeu figura). Sobre l'antena arriba una densitat de potència de 8,8 $\text{pW/m}^2$ a la freqüència de 11 GHz. La temperatura d'antena és $T_a$=60 K, la temperatura ambient $T_{amb}$=300 K i $T_0$=290 K.`,
            tex`Calculeu la directivitat de l'antena receptora, en dB, si el senyal en bornes de l'antena (antena real) val 1,4 pW. Calculeu també la relació, $r$, entre la relació senyal soroll a la sortida del preamplificador i de l'amplificador en dB (empitjorament de la S/N) definida com: $r = \dfrac{(S/N)_{out-pream}}{(S/N)_{out-a}}$`,
          ],
    givens: [
      {
        label: t('Antenna', 'Antena'),
        value: tex`$\eta_\ell = ${n(efficiency, 2)}$, $T_a = ${n(ta, 0)}$ K, $T_{amb} = ${n(ambientK, 0)}$ K`,
      },
      {
        label: t('Preamplifier', 'Preamplificador'),
        value: tex`$G_p = ${n(preampGainDb, 0)}$ dB, $F = ${n(preampFigureDb, 1)}$ dB`,
      },
      {
        label: t('Cable', 'Cable'),
        value: tex`$${n(cableDbPerM, 1)}$ dB/m $\times$ $${n(cableLength, 0)}$ m $= ${n(cableLossDb, 0)}$ dB`,
      },
      {
        label: t('Amplifier', 'Amplificador'),
        value: tex`$G = ${n(ampGainDb, 0)}$ dB, $F = ${n(ampFigureDb, 0)}$ dB`,
      },
      {
        label: t('Incident wave', 'Ona incident'),
        value: tex`$\wp_{inc} = ${n(density * 1e12, 1)}\ \text{pW/m}^2$, $f = ${n(frequency / 1e9, 0)}$ GHz`,
      },
      {
        label: t('Signal at the terminals', 'Senyal en bornes'),
        value: tex`$S = ${n(signalAtTerminals * 1e12, 1)}$ pW`,
      },
    ],
    parts: [
      {
        id: 'effective-area',
        label: 'a)',
        question: t(
          tex`What is the effective area of the receiving antenna, in $\text{m}^2$?`,
          tex`Quina és l'àrea efectiva de l'antena receptora, en $\text{m}^2$?`,
        ),
        check: numeric(aEff, 0.005, '$\\text{m}^2$'),
        hint: t(
          tex`The $${n(signalAtTerminals * 1e12, 1)}$ pW are measured on the real antenna, after its losses.`,
          tex`Els $${n(signalAtTerminals * 1e12, 1)}$ pW es mesuren a l'antena real, després de les seves pèrdues.`,
        ),
        why: t(
          tex`A receiving antenna turns a density in $\text{W/m}^2$ into watts, and the factor between the two is an area. A lossless antenna would deliver $\wp_{inc}\,A_{ef}$, and the real one keeps the fraction $\eta_\ell$ of that, so the $${n(signalAtTerminals * 1e12, 1)}$ pW at its terminals are $\wp_{inc}\,A_{ef}\,\eta_\ell$. Solving, $A_{ef} = ${n(aEff, 4)}\ \text{m}^2$. Leaving the efficiency out gives $${n(aEffNoEfficiency, 3)}\ \text{m}^2$, which describes the real antenna as a collector, and the directivity is defined for the lossless one.`,
          tex`Una antena receptora converteix una densitat en $\text{W/m}^2$ en watts, i el factor entre totes dues és una àrea. Una antena sense pèrdues lliuraria $\wp_{inc}\,A_{ef}$, i la real se'n queda la fracció $\eta_\ell$, de manera que els $${n(signalAtTerminals * 1e12, 1)}$ pW en bornes són $\wp_{inc}\,A_{ef}\,\eta_\ell$. Aïllant, $A_{ef} = ${n(aEff, 4)}\ \text{m}^2$. Si es deixa fora l'eficiència surt $${n(aEffNoEfficiency, 3)}\ \text{m}^2$, que descriu l'antena real com a col·lector, i la directivitat es defineix per a l'antena sense pèrdues.`,
        ),
        equation: tex`S = \wp_{inc}\,A_{ef}\,\eta_\ell \;\Rightarrow\; A_{ef} = \frac{S}{\wp_{inc}\,\eta_\ell} = \frac{${n(signalAtTerminals * 1e12, 1)}}{${n(density * 1e12, 1)} \times ${n(efficiency, 2)}}`,
        result: tex`A_{ef} = ${n(aEff, 4)}\ \text{m}^2`,
        focus: 'antenna',
      },
      {
        id: 'directivity',
        label: 'b)',
        question: t(
          'What is the directivity of the receiving antenna, in dB?',
          "Quina és la directivitat de l'antena receptora, en dB?",
        ),
        check: numeric(toDb(d), 0.005, 'dB'),
        hint: t(
          tex`$\lambda^2/4\pi$ converts between effective area and directivity.`,
          tex`$\lambda^2/4\pi$ converteix entre àrea efectiva i directivitat.`,
        ),
        why: t(
          tex`Directivity and effective area describe the same concentration, once for transmitting and once for receiving, and $\lambda^2/4\pi$ converts one into the other. At $${n(frequency / 1e9, 0)}$ GHz the wavelength is $${n(lambda * 100, 3)}$ cm, so $D = 4\pi A_{ef}/\lambda^2 = ${n(d, 0)}$, which is $${n(toDb(d), 1)}$ dB. An isotropic antenna would have an area of $\lambda^2/4\pi = ${n(isotropicArea * 1e4, 2)}\ \text{cm}^2$, and this dish collects as much as $${n(d, 0)}$ of them.`,
          tex`La directivitat i l'àrea efectiva descriuen la mateixa concentració, una vegada per transmetre i una altra per rebre, i $\lambda^2/4\pi$ converteix l'una en l'altra. A $${n(frequency / 1e9, 0)}$ GHz la longitud d'ona és de $${n(lambda * 100, 3)}$ cm, de manera que $D = 4\pi A_{ef}/\lambda^2 = ${n(d, 0)}$, que són $${n(toDb(d), 1)}$ dB. Una antena isòtropa tindria una àrea de $\lambda^2/4\pi = ${n(isotropicArea * 1e4, 2)}\ \text{cm}^2$, i aquesta parabòlica recull tant com $${n(d, 0)}$ d'elles.`,
        ),
        equation: tex`\lambda = \frac{3\times10^{8}}{${n(frequency / 1e9, 0)}\times10^{9}} = ${n(lambda * 100, 3)}\ \text{cm} \qquad D_R = \frac{4\pi}{\lambda^2}\,A_{ef}`,
        result: tex`D_R = ${n(d, 0)} = ${n(toDb(d), 2)}\ \text{dB}`,
        focus: 'antenna',
      },
      {
        id: 'preamp-temperature',
        label: 'c)',
        question: t(
          'What is the equivalent noise temperature at the antenna of everything up to the output of the preamplifier?',
          "Quina és la temperatura equivalent de soroll, a l'antena, de tot el que hi ha fins a la sortida del preamplificador?",
        ),
        check: numeric(preamp.equivalentAfterK, 0.005, 'K'),
        hint: t(
          'Two blocks count here. The preamplifier sits behind the losses of the antenna.',
          "Aquí compten dos blocs. El preamplificador és darrere de les pèrdues de l'antena.",
        ),
        why: t(
          tex`To compare signal with noise at the output of the preamplifier, every noise source up to that point is moved to the antenna, where it adds to $T_a$. The ohmic loss of the antenna is a loss $1/\eta_\ell$ at $${n(ambientK, 0)}$ K and gives $T_{amb}\,(1/\eta_\ell - 1) = ${n(antenna.ownK, 2)}$ K. The preamplifier adds $T_0\,(F - 1) = ${n(preamp.ownK, 2)}$ K at its own input, which is behind the antenna loss, so at the antenna it counts $${n(preamp.ownK, 2)}/${n(efficiency, 2)} = ${n(preamp.referredK, 2)}$ K. Together they make $${n(preamp.equivalentAfterK, 2)}$ K. The passive loss of the antenna adds more noise than the $${n(preampFigureDb, 1)}$ dB preamplifier behind it.`,
          tex`Per comparar senyal i soroll a la sortida del preamplificador, totes les fonts de soroll fins a aquell punt es porten a l'antena, on se sumen a $T_a$. La pèrdua òhmica de l'antena és una pèrdua $1/\eta_\ell$ a $${n(ambientK, 0)}$ K i dona $T_{amb}\,(1/\eta_\ell - 1) = ${n(antenna.ownK, 2)}$ K. El preamplificador afegeix $T_0\,(F - 1) = ${n(preamp.ownK, 2)}$ K a la seva entrada, que és darrere de la pèrdua de l'antena, i a l'antena compta $${n(preamp.ownK, 2)}/${n(efficiency, 2)} = ${n(preamp.referredK, 2)}$ K. Junts fan $${n(preamp.equivalentAfterK, 2)}$ K. La pèrdua passiva de l'antena afegeix més soroll que el preamplificador de $${n(preampFigureDb, 1)}$ dB que té al darrere.`,
        ),
        equation: tex`T_{eq1} = T_{amb}\left(\frac{1}{\eta_\ell} - 1\right) = ${n(antenna.ownK, 2)}\ \text{K} \qquad T_{eq2} = T_0\,(F_{pamp} - 1) = ${n(preamp.ownK, 2)}\ \text{K}`,
        result: tex`T_{eq\_pamp} = T_{eq1} + \frac{T_{eq2}}{\eta_\ell} = ${n(antenna.ownK, 2)} + ${n(preamp.referredK, 2)} = ${n(preamp.equivalentAfterK, 2)}\ \text{K}`,
        focus: 'preamp',
      },
      {
        id: 'tail',
        label: 'd)',
        question: t(
          tex`On its own the cable is worth $${n(cable.ownK, 0)}$ K and the last amplifier $${n(amp.ownK, 1)}$ K. How much do the two add at the antenna?`,
          tex`Per si sol el cable val $${n(cable.ownK, 0)}$ K i l'últim amplificador $${n(amp.ownK, 1)}$ K. Quant afegeixen tots dos a l'antena?`,
        ),
        check: choice(
          [
            t(
              tex`Less than $${n(0.1, 1)}$ K, because both sit behind $${n(preampGainDb, 0)}$ dB of gain`,
              tex`Menys de $${n(0.1, 1)}$ K, perquè tots dos són darrere de $${n(preampGainDb, 0)}$ dB de guany`,
            ),
            t(
              tex`About $${n(rawTail, 0)}$ K, their sum`,
              tex`Uns $${n(rawTail, 0)}$ K, la seva suma`,
            ),
            t(
              tex`About $${n(rawTail / efficiency, 0)}$ K, their sum divided by $\eta_\ell$`,
              tex`Uns $${n(rawTail / efficiency, 0)}$ K, la seva suma dividida per $\eta_\ell$`,
            ),
            t(
              tex`About $${n(rawTail / cableLoss, 0)}$ K, their sum divided by the loss of the cable`,
              tex`Uns $${n(rawTail / cableLoss, 0)}$ K, la seva suma dividida per la pèrdua del cable`,
            ),
          ],
          0,
        ),
        hint: t(
          'Lower the gain of the preamplifier in the figure and watch the two thin segments of the bar.',
          'Abaixa el guany del preamplificador a la figura i mira els dos segments prims de la barra.',
        ),
        why: t(
          tex`Moving noise back to the antenna divides it by all the gain in front of it. The cable sits behind $\eta_\ell$ and the $${n(preampGainDb, 0)}$ dB of the preamplifier, a factor $${n(efficiency, 2)} \times 10^{5}$, so its $${n(cable.ownK, 0)}$ K count as $${n(cable.referredK, 3)}$ K. The amplifier also sits behind the $${n(cableLossDb, 0)}$ dB of the cable, which multiplies its noise by $${n(cableLoss, 0)}$, and it counts $${n(amp.referredK, 3)}$ K. The total rises from $${n(preamp.equivalentAfterK, 2)}$ K to $${n(chain.equivalentK, 2)}$ K. With the gain slider at $0$ dB the cable alone would add $${n(cable.ownK / efficiency, 0)}$ K.`,
          tex`Portar soroll fins a l'antena el divideix per tot el guany que té al davant. El cable és darrere de $\eta_\ell$ i dels $${n(preampGainDb, 0)}$ dB del preamplificador, un factor $${n(efficiency, 2)} \times 10^{5}$, de manera que els seus $${n(cable.ownK, 0)}$ K compten $${n(cable.referredK, 3)}$ K. L'amplificador, a més, és darrere dels $${n(cableLossDb, 0)}$ dB del cable, que multipliquen el seu soroll per $${n(cableLoss, 0)}$, i compta $${n(amp.referredK, 3)}$ K. El total puja de $${n(preamp.equivalentAfterK, 2)}$ K a $${n(chain.equivalentK, 2)}$ K. Amb el control de guany a $0$ dB el cable sol afegiria $${n(cable.ownK / efficiency, 0)}$ K.`,
        ),
        equation: tex`T_{eq\_amp} = T_{eq1} + \frac{T_{eq2}}{\eta_\ell} + \frac{T_{amb}\,(L - 1)}{\eta_\ell\,G_p} + \frac{T_0\,(F_{amp} - 1)\,L}{\eta_\ell\,G_p}`,
        result: tex`T_{eq\_amp} = ${n(antenna.referredK, 2)} + ${n(preamp.referredK, 2)} + ${n(cable.referredK, 3)} + ${n(amp.referredK, 3)} = ${n(chain.equivalentK, 2)}\ \text{K}`,
        trap: t(
          tex`The printed solution writes $290$ K for the last amplifier, taking $3$ dB as exactly 2. With $10^{0.3}$ it is $${n(amp.ownK, 1)}$ K, and the total keeps its two decimals.`,
          tex`La solució impresa escriu $290$ K per a l'últim amplificador, prenent $3$ dB com a 2 exacte. Amb $10^{0{,}3}$ són $${n(amp.ownK, 1)}$ K, i el total conserva els dos decimals.`,
        ),
        preset: { gainDb: preampGainDb },
        focus: 'cable',
      },
      {
        id: 'ratio',
        label: 'e)',
        question: t(
          tex`What is $r$, the worsening of the signal-to-noise ratio between the output of the preamplifier and the output of the amplifier, in dB?`,
          tex`Quant val $r$, l'empitjorament de la relació senyal-soroll entre la sortida del preamplificador i la de l'amplificador, en dB?`,
        ),
        check: numeric(toDb(r), 0.3, 'dB'),
        hint: t(
          tex`The signal and $kB$ are the same in both ratios. Only two temperatures are left, and $T_a$ is in both.`,
          tex`El senyal i $kB$ són els mateixos a totes dues relacions. Només queden dues temperatures, i $T_a$ és a totes dues.`,
        ),
        why: t(
          tex`$r$ asks how much worse the signal-to-noise ratio is after the whole chain than right after the preamplifier. The signal and the factor $kB$ are the same in both ratios, so only the two system temperatures remain, $r = (T_a + T_{eq\_amp})/(T_a + T_{eq\_pamp}) = ${n(amp.systemAfterK, 2)}/${n(preamp.systemAfterK, 2)} = ${n(r, 4)}$, or $${n(toDb(r), 3)}$ dB. Twenty metres of cable with $${n(cableLossDb, 0)}$ dB of loss cost nothing measurable, because the preamplifier lifted signal and noise together by $${n(preampGainDb, 0)}$ dB before the cable could add its own noise.`,
          tex`$r$ pregunta quant pitjor és la relació senyal-soroll després de tota la cadena que just després del preamplificador. El senyal i el factor $kB$ són els mateixos a totes dues relacions, de manera que només queden les dues temperatures de sistema, $r = (T_a + T_{eq\_amp})/(T_a + T_{eq\_pamp}) = ${n(amp.systemAfterK, 2)}/${n(preamp.systemAfterK, 2)} = ${n(r, 4)}$, és a dir $${n(toDb(r), 3)}$ dB. Vint metres de cable amb $${n(cableLossDb, 0)}$ dB de pèrdua no costen res que es pugui mesurar, perquè el preamplificador ha aixecat senyal i soroll alhora $${n(preampGainDb, 0)}$ dB abans que el cable hi pogués afegir el seu soroll.`,
        ),
        equation: tex`r = \frac{S/[kB\,(T_a + T_{eq\_pamp})]}{S/[kB\,(T_a + T_{eq\_amp})]} = \frac{T_a + T_{eq\_amp}}{T_a + T_{eq\_pamp}} = \frac{${n(ta, 0)} + ${n(chain.equivalentK, 2)}}{${n(ta, 0)} + ${n(preamp.equivalentAfterK, 2)}}`,
        result: tex`r = ${n(r, 4)} = ${n(toDb(r), 3)}\ \text{dB}`,
        trap: t(
          tex`The printed solution shows $r = 1{,}005$, which does not match its own $0{,}002$ dB. The ratio of the two temperatures is $${n(r, 4)}$.`,
          tex`La solució impresa mostra $r = 1{,}005$, que no quadra amb els seus propis $0{,}002$ dB. El quocient de les dues temperatures és $${n(r, 4)}$.`,
        ),
        preset: { gainDb: preampGainDb },
        focus: 'output',
      },
    ],
    visual: {
      kind: 'noise-chain',
      title: t(
        'What each block adds at the antenna',
        "Què afegeix cada bloc a l'antena",
      ),
      antennaTemperatureK: ta,
      stages: [
        {
          id: 'antenna',
          kind: 'antenna-loss',
          efficiency,
          physicalK: ambientK,
          label: t('Antenna losses', "Pèrdues de l'antena"),
        },
        {
          id: 'preamp',
          kind: 'amplifier',
          gainDb: preampGainDb,
          figureDb: preampFigureDb,
          label: t('Preamplifier', 'Preamplificador'),
        },
        {
          id: 'cable',
          kind: 'line',
          lossDb: cableLossDb,
          physicalK: ambientK,
          label: t('Cable, 20 m', 'Cable, 20 m'),
        },
        {
          id: 'amp',
          kind: 'amplifier',
          gainDb: ampGainDb,
          figureDb: ampFigureDb,
          label: t('Amplifier', 'Amplificador'),
        },
      ],
      bandwidthHz: null,
      signalW: signalAtTerminals / efficiency,
      sliders: ['gainDb', 'antennaTemperatureK'],
    },
  }
}

/* -------------------------------------------------------------------------- */
/* A9. Collection, problems 16 and 17                                          */
/* -------------------------------------------------------------------------- */

function collectionP16P17(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const pAvailable = 1.5
  const frequency = 10.5e9
  const rl = 8
  const efficiency = 0.8
  const directivityDb = 17
  const distance = 500
  const eOnAxis = 0.078
  const rotationDeg = 25
  const rxGainDb = 20
  const rxFigureDb = 2.3
  const bandwidth = 12e6
  const ta = 150
  const ambientC = 20
  const ambientK = celsiusToKelvin(ambientC)

  const reflected = reflectedFraction(rl)
  const pRad = radiatedPower(pAvailable, rl, efficiency)
  const d = fromDb(directivityDb)
  const horn = {
    kind: 'generator',
    pAvailableW: pAvailable,
    returnLossDb: rl,
    efficiency,
    directivityDb,
  } as const
  const receiver = {
    aperture: {
      kind: 'directivity',
      db: directivityDb,
      frequencyHz: frequency,
    },
    efficiency,
    returnLossDb: rl,
  } as const
  const offAxis: LinkSpec = {
    source: horn,
    patternDb: toDb(0.5),
    distanceM: distance,
    polarizationDeg: 0,
    receiver,
  }
  const offAxisResult = linkLadder(offAxis)
  const onAxisDistance = distanceForField(pRad, d, 1, eOnAxis)
  const p17: LinkSpec = {
    source: { kind: 'field', eRms: eOnAxis },
    patternDb: 0,
    distanceM: onAxisDistance,
    polarizationDeg: rotationDeg,
    receiver,
  }
  const p17Result = linkLadder(p17)
  const received = p17Result.receivedW ?? Number.NaN
  const captured = stepOf(p17, 'captured').value
  const cp = polarizationCoefficient(rotationDeg)
  const aEff = effectiveArea(d, frequency)
  const withoutMismatch = received / (1 - reflected)

  const noiseStages: readonly NoiseStageSpec[] = [
    { id: 'antenna', kind: 'antenna-loss', efficiency, physicalK: ambientK },
    { id: 'rx', kind: 'amplifier', gainDb: rxGainDb, figureDb: rxFigureDb },
  ]
  const noise = noiseChain({
    antennaTemperatureK: ta,
    stages: noiseStages,
    bandwidthHz: bandwidth,
    signalW: null,
  })
  const noiseOut = noise.noiseOutW ?? Number.NaN
  const antennaRow = rowOf(noise, 'antenna')
  const rxRow = rowOf(noise, 'rx')
  const atConnector =
    terminalTemperature(ta, efficiency, ambientK) +
    figureTemperature(rxFigureDb)

  return {
    id: 'collection-p16-p17',
    code: 'A9',
    topic: 'link',
    title: t('Two horns face to face', 'Dues botzines cara a cara'),
    scene: t(
      'One horn transmits and an identical one receives, slightly turned. How much signal reaches the receiver, and how much noise leaves it?',
      'Una botzina transmet i una altra idèntica rep, una mica girada. Quant senyal arriba al receptor i quant soroll en surt?',
    ),
    source: {
      kind: 'collection',
      label: t(
        'Problem collection, antennas',
        'Col·lecció de problemes, antenes',
      ),
      detail: t(
        'Problems 16 and 17, page 34. Printed results on page 36.',
        'Problemes 16 i 17, pàgina 34. Resultats impresos a la pàgina 36.',
      ),
    },
    statementLang: locale === 'en' ? 'en' : 'ca',
    statement:
      locale === 'en'
        ? [
            tex`16) A canonical generator of available power 1.5 W and frequency 10.5 GHz feeds an antenna that has a return loss of 8 dB, an ohmic efficiency of $80\,\%$ and a maximum directivity of 17 dB. Compute: a) The power radiated by the horn. b) The rms amplitude of the radiated electric field at a distance of 500 m in a direction where the radiation pattern is $-3$ dB.`,
            tex`17) The antenna of the previous problem emits a locally plane wave in the direction perpendicular to the plane of the aperture (z axis), which coincides with the direction of maximum radiation. At a certain coordinate z, the rms amplitude of the radiated electric field is 78 mV/m. At that point a second, identical antenna is placed, with the plane of its aperture parallel to that of the first but turned about the z axis by an angle of 25 degrees, and connected to a receiver matched to it. The receiver has 20 dB of gain, a noise figure of 2.3 dB and a bandwidth of 12 MHz. Compute: a) The input power to the receiver in dBm. b) The available noise power at the output in dBm.`,
            tex`Data: $k = 1.38\cdot10^{-23}$ J/K, $T_0 = 290$ K, $0\ \text{K} = -273.15\,^\circ$C, $T_a = 150$ K, $T_{amb} = 20\,^\circ$C`,
          ]
        : [
            tex`16) Un generador canònic de potència disponible 1,5W i freqüència 10,5 GHz alimenta una antena que te una pèrdua de retorn de 8dB, una eficiència òhmica del 80% i una directivitat màxima de 17dB. Calculeu, a) La potència radiada per la botzina b) Amplitud eficaç del camp elèctric radiat a una distància de 500m en una direcció en què el diagrama de radiació és $-3$dB.`,
            tex`17) L'antena del problema anterior emet una ona localment plana en la direcció perpendicular al pla de l'obertura (eix z), que coincideix amb la direcció de màxima radiació. Per una determinada coordenada z, l'amplitud eficaç de camp elèctric radiat és de 78 mV/m. En aquest punt se situa una altra antena idèntica, amb el pla de l'obertura paral·lel al de l'anterior però girada respecte de l'eix z un angle de 25 graus i connectada a un receptor adaptat a la mateixa. El receptor té 20dB de guany, 2,3dB de factor de soroll i 12MHz d'ample de banda. Calculeu a) La potència d'entrada al receptor en dBm. b) La potència disponible de soroll a la sortida en dBm`,
            tex`Dades: $k=1{,}38\cdot10^{-23}$ J/K, $T_0$=290K, 0K=$-273{,}15\,^\circ$C, $T_a$=150K, $T_{amb}$=20ºC`,
          ],
    givens: [
      {
        label: t('Generator', 'Generador'),
        value: tex`$P_{\max} = ${n(pAvailable, 1)}$ W, $f = ${n(frequency / 1e9, 1)}$ GHz`,
      },
      {
        label: t('Each horn', 'Cada botzina'),
        value: tex`$RL = ${n(rl, 0)}$ dB, $\eta = ${n(efficiency, 1)}$, $D = ${n(directivityDb, 0)}$ dB`,
      },
      {
        label: t('Problem 16', 'Problema 16'),
        value: t(
          tex`$r = ${n(distance, 0)}$ m, pattern at $-3$ dB`,
          tex`$r = ${n(distance, 0)}$ m, diagrama a $-3$ dB`,
        ),
      },
      {
        label: t('Problem 17', 'Problema 17'),
        value: t(
          tex`$|E| = ${n(eOnAxis * 1000, 0)}$ mV/m on the axis, receiver turned $${n(rotationDeg, 0)}^\circ$`,
          tex`$|E| = ${n(eOnAxis * 1000, 0)}$ mV/m a l'eix, receptora girada $${n(rotationDeg, 0)}^\circ$`,
        ),
      },
      {
        label: t('Receiver', 'Receptor'),
        value: tex`$G = ${n(rxGainDb, 0)}$ dB, $F = ${n(rxFigureDb, 1)}$ dB, $B = ${n(bandwidth / 1e6, 0)}$ MHz`,
      },
      {
        label: t('Temperatures', 'Temperatures'),
        value: tex`$T_a = ${n(ta, 0)}$ K, $T_{amb} = ${n(ambientC, 0)}\,^\circ\text{C} = ${n(ambientK, 2)}$ K`,
      },
    ],
    parts: [
      {
        id: 'radiated',
        label: 'a)',
        question: t(
          'How much power does the transmitting horn radiate?',
          'Quanta potència radia la botzina transmissora?',
        ),
        check: numeric(pRad, 0.02, 'W'),
        hint: t(
          tex`A return loss of $${n(rl, 0)}$ dB says how far below the incident wave the reflected one is. The antenna keeps everything else.`,
          tex`Una pèrdua de retorn de $${n(rl, 0)}$ dB diu quant per sota de l'ona incident queda la reflectida. L'antena es queda tota la resta.`,
        ),
        why: t(
          tex`Two things stand between the $${n(pAvailable, 1)}$ W the generator offers and the power in the air. A return loss of $${n(rl, 0)}$ dB means the reflected wave is $${n(rl, 0)}$ dB below the incident one, $|\rho|^2 = 10^{-${n(rl / 10, 1)}} = ${n(reflected, 3)}$, so $${n((1 - reflected) * 100, 1)}\,\%$ goes into the horn. Of that, the ohmic efficiency lets $${n(efficiency * 100, 0)}\,\%$ out as radiation. That leaves $P_r = ${n(pRad, 2)}$ W, the $1$ W of the printed solution. Taking $${n(rl, 0)}$ dB off the power would leave only $${n(pAvailable * reflected, 2)}$ W, which is the power of the echo.`,
          tex`Entre els $${n(pAvailable, 1)}$ W que ofereix el generador i la potència a l'aire hi ha dues coses. Una pèrdua de retorn de $${n(rl, 0)}$ dB vol dir que l'ona reflectida queda $${n(rl, 0)}$ dB per sota de la incident, $|\rho|^2 = 10^{-${n(rl / 10, 1)}} = ${n(reflected, 3)}$, de manera que el $${n((1 - reflected) * 100, 1)}\,\%$ entra a la botzina. D'això, l'eficiència òhmica en deixa sortir el $${n(efficiency * 100, 0)}\,\%$ com a radiació. Queda $P_r = ${n(pRad, 2)}$ W, l'$1$ W de la solució impresa. Treure $${n(rl, 0)}$ dB a la potència deixaria només $${n(pAvailable * reflected, 2)}$ W, que és la potència de l'eco.`,
        ),
        equation: tex`|\rho|^2 = 10^{-RL/10} = 10^{-${n(rl / 10, 1)}} = ${n(reflected, 3)} \qquad P_r = P_{\max}\,(1 - |\rho|^2)\,\eta`,
        result: tex`P_r = ${n(pAvailable, 1)} \times ${n(1 - reflected, 3)} \times ${n(efficiency, 1)} = ${n(pRad, 2)}\ \text{W}`,
        preset: {
          patternDb: offAxis.patternDb,
          distanceM: distance,
          polarizationDeg: 0,
        },
        focus: 'radiated',
      },
      {
        id: 'field',
        label: 'b)',
        question: t(
          tex`What is the rms field at $${n(distance, 0)}$ m in a direction where the pattern is $-3$ dB, in mV/m?`,
          tex`Quin és el camp eficaç a $${n(distance, 0)}$ m en una direcció on el diagrama és $-3$ dB, en mV/m?`,
        ),
        check: numeric(offAxisResult.fieldRms * 1000, 0.01, 'mV/m'),
        hint: t(
          tex`On the ladder the directivity is a step up and the direction a step down. Then spread the result over the sphere.`,
          tex`A l'escala la directivitat és un graó amunt i la direcció un graó avall. Després reparteix el resultat sobre l'esfera.`,
        ),
        why: t(
          tex`On the ladder the directivity is a step up of $${n(directivityDb, 0)}$ dB, a factor $${n(d, 1)}$, and the direction costs $3$ dB because the pattern there is one half. Toward that point the horn behaves like an isotropic source of $${n(pRad, 2)} \times ${n(d, 1)} \times ${n(0.5, 1)} = ${n(pRad * d * 0.5, 1)}$ W. Spread over the sphere of $${n(distance, 0)}$ m that is $\wp = ${n(offAxisResult.densityWm2 * 1e6, 2)}\ \mu\text{W/m}^2$, and the rms field is $\sqrt{120\pi\,\wp} = ${n(offAxisResult.fieldRms * 1000, 1)}$ mV/m. On the axis the density doubles and the field grows by $\sqrt2$ to $${n(offAxisResult.fieldRms * Math.SQRT2 * 1000, 0)}$ mV/m, the value the next problem starts from.`,
          tex`A l'escala la directivitat és un graó amunt de $${n(directivityDb, 0)}$ dB, un factor $${n(d, 1)}$, i la direcció costa $3$ dB perquè el diagrama hi val un mig. Cap a aquell punt la botzina es comporta com una font isòtropa de $${n(pRad, 2)} \times ${n(d, 1)} \times ${n(0.5, 1)} = ${n(pRad * d * 0.5, 1)}$ W. Repartit sobre l'esfera de $${n(distance, 0)}$ m això és $\wp = ${n(offAxisResult.densityWm2 * 1e6, 2)}\ \mu\text{W/m}^2$, i el camp eficaç és $\sqrt{120\pi\,\wp} = ${n(offAxisResult.fieldRms * 1000, 1)}$ mV/m. A l'eix la densitat es dobla i el camp creix en $\sqrt2$ fins a $${n(offAxisResult.fieldRms * Math.SQRT2 * 1000, 0)}$ mV/m, el valor d'on parteix el problema següent.`,
        ),
        equation: tex`\wp = \frac{P_r\,D\,t}{4\pi r^2} = \frac{${n(pRad, 2)} \times ${n(d, 1)} \times ${n(0.5, 1)}}{4\pi \times ${n(distance, 0)}^2} \qquad |E| = \sqrt{120\pi\,\wp}`,
        result: tex`\wp = ${n(offAxisResult.densityWm2 * 1e6, 2)}\ \mu\text{W/m}^2 \qquad |E| = ${n(offAxisResult.fieldRms * 1000, 1)}\ \text{mV/m}`,
        trap: t(
          tex`$-3$ dB on the pattern is $t = ${n(0.5, 1)}$ in power. The field falls by $\sqrt{${n(0.5, 1)}}$, never by $${n(0.5, 1)}$.`,
          tex`$-3$ dB al diagrama és $t = ${n(0.5, 1)}$ en potència. El camp baixa en $\sqrt{${n(0.5, 1)}}$, mai en $${n(0.5, 1)}$.`,
        ),
        preset: {
          patternDb: offAxis.patternDb,
          distanceM: distance,
          polarizationDeg: 0,
        },
        focus: 'field',
      },
      {
        id: 'polarization',
        label: 'c)',
        question: t(
          tex`The receiving horn is turned $${n(rotationDeg, 0)}^\circ$ about the z axis. What fraction of the power does the polarization keep?`,
          tex`La botzina receptora està girada $${n(rotationDeg, 0)}^\circ$ respecte de l'eix z. Quina fracció de la potència conserva la polarització?`,
        ),
        check: choice(
          [
            tex`$\cos^2 ${n(rotationDeg, 0)}^\circ = ${n(cp, 3)}$`,
            tex`$\cos ${n(rotationDeg, 0)}^\circ = ${n(Math.sqrt(cp), 3)}$`,
            tex`$1 - ${n(rotationDeg, 0)}/90 = ${n(1 - rotationDeg / 90, 3)}$`,
            tex`$\sin^2 ${n(rotationDeg, 0)}^\circ = ${n(1 - cp, 3)}$`,
          ],
          3,
        ),
        hint: t(
          'The receiver picks up the projection of the field on its own polarization. Power goes with the square.',
          'El receptor capta la projecció del camp sobre la seva polarització. La potència va amb el quadrat.',
        ),
        why: t(
          tex`Both horns are linearly polarized, and turning one about the line that joins them tilts its polarization by $${n(rotationDeg, 0)}^\circ$ against the incoming field. The receiver only responds to the projection $E\cos ${n(rotationDeg, 0)}^\circ$, and power goes with the square, so $C_p = \cos^2 ${n(rotationDeg, 0)}^\circ = ${n(cp, 3)}$, a loss of $${n(-toDb(cp), 2)}$ dB. The apertures are still parallel and face each other, so the pattern of the receiving horn costs nothing. The turn is about the axis of the beam and only the polarization changes.`,
          tex`Totes dues botzines tenen polarització lineal, i girar-ne una al voltant de la línia que les uneix inclina la seva polarització $${n(rotationDeg, 0)}^\circ$ respecte del camp que arriba. El receptor només respon a la projecció $E\cos ${n(rotationDeg, 0)}^\circ$, i la potència va amb el quadrat, de manera que $C_p = \cos^2 ${n(rotationDeg, 0)}^\circ = ${n(cp, 3)}$, una pèrdua de $${n(-toDb(cp), 2)}$ dB. Les obertures continuen paral·leles i encarades, i per tant el diagrama de la botzina receptora no costa res. El gir és al voltant de l'eix del feix i només canvia la polarització.`,
        ),
        equation: tex`C_p = \cos^2\alpha = \cos^2 ${n(rotationDeg, 0)}^\circ`,
        result: tex`C_p = ${n(cp, 3)} = ${n(toDb(cp), 2)}\ \text{dB}`,
        preset: {
          patternDb: 0,
          distanceM: onAxisDistance,
          polarizationDeg: rotationDeg,
        },
        focus: 'polarized',
      },
      {
        id: 'received',
        label: 'd)',
        question: t(
          'What is the input power to the receiver, in dBm?',
          "Quina és la potència d'entrada al receptor, en dBm?",
        ),
        check: numeric(wattsToDbm(received), 0.005, 'dBm'),
        hint: t(
          tex`Start from what a lossless, aligned, matched copy of the horn would collect, $\wp\,A_{ef}$. Then take one factor per imperfection.`,
          tex`Parteix del que recolliria una còpia de la botzina sense pèrdues, alineada i adaptada, $\wp\,A_{ef}$. Després aplica un factor per cada imperfecció.`,
        ),
        why: t(
          tex`A lossless, aligned, matched copy of the horn would collect $\wp\,A_{ef}$. The wave of $${n(eOnAxis * 1000, 0)}$ mV/m carries $\wp = |E|^2/120\pi = ${n(p17Result.densityWm2 * 1e6, 1)}\ \mu\text{W/m}^2$, and $${n(directivityDb, 0)}$ dB at $${n(frequency / 1e9, 1)}$ GHz are an effective area $A_{ef} = \lambda^2 D/4\pi = ${n(aEff * 1e4, 1)}\ \text{cm}^2$, so the product is $${n(captured * 1e9, 1)}$ nW. Then each imperfection of the real horn takes its share, one rung each. The polarization keeps $${n(cp, 3)}$, the ohmic efficiency $${n(efficiency, 1)}$ and the mismatch $1 - |\rho|^2 = ${n(1 - reflected, 3)}$. What is left is $${n(received * 1e9, 1)}$ nW, $${n(wattsToDbm(received), 2)}$ dBm.`,
          tex`Una còpia de la botzina sense pèrdues, alineada i adaptada recolliria $\wp\,A_{ef}$. L'ona de $${n(eOnAxis * 1000, 0)}$ mV/m transporta $\wp = |E|^2/120\pi = ${n(p17Result.densityWm2 * 1e6, 1)}\ \mu\text{W/m}^2$, i $${n(directivityDb, 0)}$ dB a $${n(frequency / 1e9, 1)}$ GHz són una àrea efectiva $A_{ef} = \lambda^2 D/4\pi = ${n(aEff * 1e4, 1)}\ \text{cm}^2$, de manera que el producte és de $${n(captured * 1e9, 1)}$ nW. Després cada imperfecció de la botzina real se n'emporta la seva part, un graó cadascuna. La polarització conserva $${n(cp, 3)}$, l'eficiència òhmica $${n(efficiency, 1)}$ i la desadaptació $1 - |\rho|^2 = ${n(1 - reflected, 3)}$. El que queda són $${n(received * 1e9, 1)}$ nW, $${n(wattsToDbm(received), 2)}$ dBm.`,
        ),
        equation: tex`P_e = \frac{|E|^2}{120\pi}\;\frac{\lambda^2}{4\pi}\,D\;\cos^2\alpha\;\eta\;(1 - |\rho|^2)`,
        result: tex`P_e = ${n(captured * 1e9, 1)}\ \text{nW} \times ${n(cp, 3)} \times ${n(efficiency, 1)} \times ${n(1 - reflected, 3)} = ${n(received * 1e9, 1)}\ \text{nW} = ${n(wattsToDbm(received), 2)}\ \text{dBm}`,
        trap: t(
          tex`The printed $-45{.}36$ dBm includes the factor $1 - |\rho|^2$ of the $${n(rl, 0)}$ dB return loss on the receiving horn, although the statement says the receiver is matched to it. Without that factor the result is $${n(wattsToDbm(withoutMismatch), 2)}$ dBm.`,
          tex`Els $-45{,}36$ dBm impresos inclouen el factor $1 - |\rho|^2$ de la pèrdua de retorn de $${n(rl, 0)}$ dB a la botzina receptora, tot i que l'enunciat diu que el receptor hi està adaptat. Sense aquest factor el resultat és $${n(wattsToDbm(withoutMismatch), 2)}$ dBm.`,
        ),
        preset: {
          patternDb: 0,
          distanceM: onAxisDistance,
          polarizationDeg: rotationDeg,
        },
        focus: 'received',
      },
      {
        id: 'noise',
        label: 'e)',
        question: t(
          'What is the available noise power at the output of the receiver, in dBm?',
          'Quina és la potència disponible de soroll a la sortida del receptor, en dBm?',
        ),
        check: numeric(wattsToDbm(noiseOut), 0.003, 'dBm'),
        hint: t(
          tex`Add three temperatures at the antenna, before its losses. Then multiply by $kB$ and by the gain of the whole chain, $\eta\,G$.`,
          tex`Suma tres temperatures a l'antena, abans de les seves pèrdues. Després multiplica per $kB$ i pel guany de tota la cadena, $\eta\,G$.`,
        ),
        why: t(
          tex`The noise at the output is what a resistor at the total system temperature would give, amplified by the chain. At the antenna, before its losses, three terms add. The sky gives $T_a = ${n(ta, 0)}$ K. The ohmic loss of the horn at $${n(ambientC, 0)}\,^\circ$C gives $${n(ambientK, 2)}\,(1/${n(efficiency, 1)} - 1) = ${n(antennaRow.referredK, 1)}$ K. The receiver gives $T_0\,(F - 1) = ${n(rxRow.ownK, 1)}$ K, which sits behind the efficiency and counts $${n(rxRow.referredK, 1)}$ K. The sum is $${n(noise.systemK, 1)}$ K. Through $\eta = ${n(efficiency, 1)}$ and $G = ${n(fromDb(rxGainDb), 0)}$ in a band of $${n(bandwidth / 1e6, 0)}$ MHz that is $${n(noiseOut * 1e12, 2)}$ pW, $${n(wattsToDbm(noiseOut), 1)}$ dBm. The figure of this problem is the link ladder, so the noise bar is not drawn. The same sum seen from the connector is $\eta\,T_a + (1 - \eta)\,T_{amb} + T_{rx} = ${n(atConnector, 1)}$ K times $kBG$.`,
          tex`El soroll a la sortida és el que donaria una resistència a la temperatura total del sistema, amplificat per la cadena. A l'antena, abans de les seves pèrdues, se sumen tres termes. El cel dona $T_a = ${n(ta, 0)}$ K. La pèrdua òhmica de la botzina a $${n(ambientC, 0)}\,^\circ$C dona $${n(ambientK, 2)}\,(1/${n(efficiency, 1)} - 1) = ${n(antennaRow.referredK, 1)}$ K. El receptor dona $T_0\,(F - 1) = ${n(rxRow.ownK, 1)}$ K, que és darrere de l'eficiència i compta $${n(rxRow.referredK, 1)}$ K. La suma és de $${n(noise.systemK, 1)}$ K. A través de $\eta = ${n(efficiency, 1)}$ i $G = ${n(fromDb(rxGainDb), 0)}$ en una banda de $${n(bandwidth / 1e6, 0)}$ MHz això són $${n(noiseOut * 1e12, 2)}$ pW, $${n(wattsToDbm(noiseOut), 1)}$ dBm. La figura d'aquest problema és l'escala de l'enllaç, i per això la barra de soroll no hi surt. La mateixa suma vista des del connector és $\eta\,T_a + (1 - \eta)\,T_{amb} + T_{rx} = ${n(atConnector, 1)}$ K per $kBG$.`,
        ),
        equation: tex`T_{sys} = T_a + T_{amb}\left(\frac{1}{\eta} - 1\right) + \frac{T_0\,(F - 1)}{\eta} \qquad N_{out} = k\,T_{sys}\,B\,\eta\,G`,
        result: tex`T_{sys} = ${n(ta, 0)} + ${n(antennaRow.referredK, 1)} + ${n(rxRow.referredK, 1)} = ${n(noise.systemK, 1)}\ \text{K} \qquad N_{out} = ${n(noiseOut * 1e12, 2)}\ \text{pW} = ${n(wattsToDbm(noiseOut), 2)}\ \text{dBm}`,
        trap: t(
          tex`The mismatch factor that the printed solution applies to the signal is not applied to the noise. The printed $-82$ dBm comes out with $\eta$ and $G$ alone.`,
          tex`El factor de desadaptació que la solució impresa aplica al senyal no s'aplica al soroll. Els $-82$ dBm impresos surten només amb $\eta$ i $G$.`,
        ),
        preset: {
          patternDb: 0,
          distanceM: onAxisDistance,
          polarizationDeg: rotationDeg,
        },
        focus: 'received',
      },
    ],
    visual: {
      kind: 'link-ladder',
      title: t(
        'From the generator to the input of the receiver',
        "Del generador a l'entrada del receptor",
      ),
      link: offAxis,
      sliders: ['distanceM', 'patternDb', 'polarizationDeg'],
    },
  }
}

/* -------------------------------------------------------------------------- */

const builders: readonly ((locale: Locale) => Drill)[] = [
  cosHemisphere,
  june2026P8,
  collectionP14,
  labPolarization,
  labPattern,
  collectionP6,
  june2017P14,
  june2026P9,
  collectionP16P17,
]

/** The drills in study order. */
export function getDrills(locale: Locale): readonly Drill[] {
  return builders.map((build) => build(locale))
}

export function getDrill(id: string, locale: Locale): Drill | undefined {
  return getDrills(locale).find((drill) => drill.id === id)
}
