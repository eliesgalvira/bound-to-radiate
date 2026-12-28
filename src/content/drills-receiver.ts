import { choice, kit, numeric, tex } from '@/content/drill-kit.ts'
import type { Drill, Locale } from '@/content/drill-types.ts'
import { fromDb, toDb, wattsToDbm } from '@/domain/antennas/decibels.ts'
import {
  effectiveArea,
  linkLadder,
  type LinkSpec,
} from '@/domain/antennas/link.ts'
import { noiseChain, T0 } from '@/domain/antennas/noise.ts'
import { polarizationCoefficient } from '@/domain/antennas/polarization.ts'

/** An original problem from the transmitter to the S/N of the receiver. */
function linkToNoise(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const pW = 0.5
  const txDb = 12
  const txEfficiency = 0.9
  const txLossDb = 14
  const distanceM = 18e3
  const frequencyHz = 5.8e9
  const rxDb = 30
  const rxEfficiency = 0.85
  const tiltDeg = 20
  const ta = 60
  const figureDb = 2.5
  const gainDb = 25
  const bandwidthHz = 20e6

  const link: LinkSpec = {
    source: {
      kind: 'generator',
      pAvailableW: pW,
      returnLossDb: txLossDb,
      efficiency: txEfficiency,
      directivityDb: txDb,
    },
    patternDb: 0,
    distanceM,
    polarizationDeg: tiltDeg,
    receiver: {
      aperture: { kind: 'directivity', db: rxDb, frequencyHz },
      efficiency: rxEfficiency,
      returnLossDb: null,
    },
  }
  const ladder = linkLadder(link)
  const polarized =
    ladder.steps.find((step) => step.id === 'polarized')?.value ?? Number.NaN
  const received = ladder.receivedW ?? Number.NaN
  const eirp =
    ladder.steps.find((step) => step.id === 'eirp')?.value ?? Number.NaN
  const cp = polarizationCoefficient(tiltDeg)
  const area = effectiveArea(fromDb(rxDb), frequencyHz)
  const chain = noiseChain({
    antennaTemperatureK: ta,
    stages: [
      {
        id: 'antenna',
        kind: 'antenna-loss',
        efficiency: rxEfficiency,
        physicalK: T0,
      },
      { id: 'receiver', kind: 'amplifier', gainDb, figureDb },
    ],
    bandwidthHz,
    // Before the ohmic losses, where the noise temperature is referred.
    signalW: polarized,
  })
  const [antennaRow, receiverRow] = chain.rows
  const own = receiverRow?.ownK ?? Number.NaN
  const referred = receiverRow?.referredK ?? Number.NaN
  const lossK = antennaRow?.referredK ?? Number.NaN
  const noiseIn = chain.noiseInW ?? Number.NaN
  const snrDb = toDb(chain.signalToNoise ?? Number.NaN)
  const twiceDb = toDb(received / noiseIn)

  return {
    id: 'link-to-noise',
    code: 'A10',
    topic: 'noise',
    title: t(
      'Complete link budget to receiver S/N',
      'Balanç complet fins a la relació senyal-soroll',
    ),
    scene: t(
      'Combine Friis transmission, polarization mismatch, antenna ohmic loss, and receiver noise temperature into output S/N.',
      "Combina l'equació de Friis, el desacoblament de polarització, les pèrdues òhmiques de l'antena i el soroll del receptor per trobar la S/N.",
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'Received power appears in 7 of the 8 finals from June 2023 to June 2026, and a noise chain in all 8.',
        'La potència rebuda surt en 7 dels 8 finals de juny de 2023 a juny de 2026, i una cadena de soroll en tots 8.',
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`A generator with $${n(pW * 1000, 0)}$ mW available at $${n(frequencyHz / 1e9, 1)}$ GHz feeds an antenna with a directivity of $${n(txDb, 0)}$ dB, an ohmic efficiency of $${n(txEfficiency * 100, 0)}\,\%$ and a return loss of $${n(txLossDb, 0)}$ dB. The receiver is $${n(distanceM / 1000, 0)}$ km away in the direction of the maximum. Its antenna has $${n(rxDb, 0)}$ dB of directivity and an ohmic efficiency of $${n(rxEfficiency * 100, 0)}\,\%$ and is matched. Both antennas are linearly polarized and one is turned $${n(tiltDeg, 0)}^\circ$ from the other.`,
        tex`Un generador amb $${n(pW * 1000, 0)}$ mW disponibles a $${n(frequencyHz / 1e9, 1)}$ GHz alimenta una antena amb una directivitat de $${n(txDb, 0)}$ dB, una eficiència òhmica del $${n(txEfficiency * 100, 0)}\,\%$ i unes pèrdues de retorn de $${n(txLossDb, 0)}$ dB. El receptor és a $${n(distanceM / 1000, 0)}$ km en la direcció del màxim. La seva antena té $${n(rxDb, 0)}$ dB de directivitat i una eficiència òhmica del $${n(rxEfficiency * 100, 0)}\,\%$ i està adaptada. Les dues antenes tenen polarització lineal i una està girada $${n(tiltDeg, 0)}^\circ$ respecte de l'altra.`,
      ),
      t(
        tex`The receiving antenna sees a noise temperature of $${n(ta, 0)}$ K and is at $${n(T0, 0)}$ K. The receiver has a noise figure of $${n(figureDb, 1)}$ dB and a bandwidth of $${n(bandwidthHz / 1e6, 0)}$ MHz.`,
        tex`L'antena receptora veu una temperatura de soroll de $${n(ta, 0)}$ K i és a $${n(T0, 0)}$ K. El receptor té una figura de soroll de $${n(figureDb, 1)}$ dB i una amplada de banda de $${n(bandwidthHz / 1e6, 0)}$ MHz.`,
      ),
    ],
    givens: [
      {
        label: t('Transmitter', 'Transmissor'),
        value: tex`$${n(pW * 1000, 0)}$ mW, $${n(txDb, 0)}$ dB`,
      },
      {
        label: t('Its losses', 'Les seves pèrdues'),
        value: tex`$\eta = ${n(txEfficiency, 1)}$, $RL = ${n(txLossDb, 0)}$ dB`,
      },
      {
        label: t('Path', 'Trajecte'),
        value: tex`$${n(distanceM / 1000, 0)}$ km, $${n(frequencyHz / 1e9, 1)}$ GHz`,
      },
      {
        label: t('Receiving antenna', 'Antena receptora'),
        value: tex`$${n(rxDb, 0)}$ dB, $\eta = ${n(rxEfficiency, 2)}$`,
      },
      {
        label: t('Noise', 'Soroll'),
        value: tex`$T_a = ${n(ta, 0)}$ K, $F = ${n(figureDb, 1)}$ dB`,
      },
      {
        label: t('Bandwidth', 'Amplada de banda'),
        value: tex`$${n(bandwidthHz / 1e6, 0)}$ MHz`,
      },
    ],
    parts: [
      {
        id: 'polarization',
        label: 'a)',
        question: t(
          'How much is lost because one antenna is turned?',
          'Quant es perd perquè una antena està girada?',
        ),
        check: choice(
          [
            tex`$${n(-toDb(cp), 2)}$ dB`,
            tex`$${n(-toDb(cp) / 2, 2)}$ dB`,
            tex`$${n(-toDb(1 - cp), 2)}$ dB`,
          ],
          1,
        ),
        hint: t(
          'The antenna takes the part of the field along its own direction. Power goes with the square.',
          "L'antena agafa la part del camp en la seva direcció. La potència va amb el quadrat.",
        ),
        why: t(
          tex`Only the projection of the field on the antenna counts, $\cos ${n(tiltDeg, 0)}^\circ = ${n(Math.cos((tiltDeg * Math.PI) / 180), 3)}$, and the power goes with its square, $C_p = ${n(cp, 3)}$. That is $${n(-toDb(cp), 2)}$ dB, small for such a visible angle. Forgetting the square gives half as many decibels.`,
          tex`Només compta la projecció del camp sobre l'antena, $\cos ${n(tiltDeg, 0)}^\circ = ${n(Math.cos((tiltDeg * Math.PI) / 180), 3)}$, i la potència va amb el quadrat, $C_p = ${n(cp, 3)}$. Són $${n(-toDb(cp), 2)}$ dB, poc per a un angle que es veu tan clar. Si t'oblides del quadrat surten la meitat de decibels.`,
        ),
        equation: tex`C_p = |\hat e_t \cdot \hat e_r^*|^2 = \cos^2\alpha`,
        result: tex`C_p = ${n(cp, 3)} = ${n(toDb(cp), 2)}\ \text{dB}`,
        focus: 'polarized',
      },
      {
        id: 'field',
        label: 'b)',
        question: t(
          'What rms field reaches the receiving antenna, in mV/m?',
          "Quin camp eficaç arriba a l'antena receptora, en mV/m?",
        ),
        check: numeric(ladder.fieldRms * 1000, 0.02, 'mV/m'),
        hint: t(
          tex`Find the power density $\wp$ first, then use $|E|^2 = 120\pi\,\wp$.`,
          tex`Troba primer la densitat de potència $\wp$ i després fes servir $|E|^2 = 120\pi\,\wp$.`,
        ),
        why: t(
          tex`Follow the power outward. Of the $${n(pW * 1000, 0)}$ mW the antenna accepts $1 - |\rho|^2 = ${n(1 - fromDb(-txLossDb), 3)}$, radiates $${n(txEfficiency, 1)}$ of that and concentrates it $${n(fromDb(txDb), 1)}$ times. The product is $${n(eirp, 2)}$ W. Spread over a sphere of radius $${n(distanceM / 1000, 0)}$ km it leaves $${n(ladder.densityWm2 * 1e9, 2)}\ \text{nW/m}^2$, a field of $${n(ladder.fieldRms * 1000, 3)}$ mV/m. The receiving antenna plays no part in it.`,
          tex`Segueix la potència cap enfora. Dels $${n(pW * 1000, 0)}$ mW l'antena n'accepta $1 - |\rho|^2 = ${n(1 - fromDb(-txLossDb), 3)}$, en radia $${n(txEfficiency, 1)}$ i ho concentra $${n(fromDb(txDb), 1)}$ vegades. El producte són $${n(eirp, 2)}$ W. Repartits en una esfera de radi $${n(distanceM / 1000, 0)}$ km deixen $${n(ladder.densityWm2 * 1e9, 2)}\ \text{nW/m}^2$, un camp de $${n(ladder.fieldRms * 1000, 3)}$ mV/m. L'antena receptora no hi té res a veure.`,
        ),
        equation: tex`\wp = \frac{P_{av}\,(1 - |\rho|^2)\,\eta\,D}{4\pi r^2} \qquad |E| = \sqrt{120\pi\,\wp}`,
        result: tex`\wp = ${n(ladder.densityWm2 * 1e9, 2)}\ \text{nW/m}^2 \qquad |E| = ${n(ladder.fieldRms * 1000, 3)}\ \text{mV/m}`,
        focus: 'density',
      },
      {
        id: 'received',
        label: 'c)',
        question: t(
          'What power enters the receiver, in dBm?',
          'Quina potència entra al receptor, en dBm?',
        ),
        check: numeric(wattsToDbm(received), 0.005, 'dBm'),
        hint: t(
          tex`Multiply the density by $A_{ef} = \lambda^2 D/(4\pi)$, then by $C_p$ and by the efficiency.`,
          tex`Multiplica la densitat per $A_{ef} = \lambda^2 D/(4\pi)$, i després per $C_p$ i per l'eficiència.`,
        ),
        why: t(
          tex`Directivity becomes an area, $A_{ef} = \lambda^2 D/(4\pi) = ${n(area, 3)}\ \text{m}^2$, and the antenna collects what falls on it. The tilt and the ohmic losses take their factors and $${n(received * 1e12, 0)}$ pW are left, $${n(wattsToDbm(received), 1)}$ dBm. The antenna is matched, so nothing is sent back.`,
          tex`La directivitat es converteix en una àrea, $A_{ef} = \lambda^2 D/(4\pi) = ${n(area, 3)}\ \text{m}^2$, i l'antena recull el que hi cau. El gir i les pèrdues òhmiques hi posen els seus factors i en queden $${n(received * 1e12, 0)}$ pW, $${n(wattsToDbm(received), 1)}$ dBm. L'antena està adaptada i no torna res.`,
        ),
        equation: tex`P_L = \wp\,A_{ef}\,C_p\,\eta_r \qquad A_{ef} = \frac{\lambda^2}{4\pi}D_r`,
        result: tex`P_L = ${n(received * 1e12, 0)}\ \text{pW} = ${n(wattsToDbm(received), 1)}\ \text{dBm}`,
        focus: 'received',
      },
      {
        id: 'system',
        label: 'd)',
        question: t(
          tex`What is the total noise temperature $T_a + T_{e}$ referred to the ideal antenna, in kelvin?`,
          tex`Quina és la temperatura de soroll total $T_a + T_{e}$ referida a l'antena ideal, en kelvin?`,
        ),
        check: numeric(chain.systemK, 0.02, 'K'),
        hint: t(
          tex`The ohmic loss of the antenna is an attenuator $L = 1/\eta$ in front of the receiver.`,
          tex`Les pèrdues òhmiques de l'antena són un atenuador $L = 1/\eta$ davant del receptor.`,
        ),
        why: t(
          tex`Three sources add up. The sky gives $${n(ta, 0)}$ K. The antenna is a warm attenuator with $L = 1/${n(rxEfficiency, 2)}$ and gives $(L - 1)T_{amb} = ${n(lossK, 1)}$ K. The receiver gives $T_0(F - 1) = ${n(own, 1)}$ K at its own input, and seen from in front of the attenuator it counts $L$ times more, $${n(referred, 1)}$ K. The total is $${n(chain.systemK, 1)}$ K. Leaving out the antenna losses would give $${n(ta + own, 1)}$ K.`,
          tex`Se sumen tres fonts. El cel dona $${n(ta, 0)}$ K. L'antena és un atenuador calent amb $L = 1/${n(rxEfficiency, 2)}$ i dona $(L - 1)T_{amb} = ${n(lossK, 1)}$ K. El receptor dona $T_0(F - 1) = ${n(own, 1)}$ K a la seva entrada, i vist des de davant de l'atenuador compta $L$ vegades més, $${n(referred, 1)}$ K. El total són $${n(chain.systemK, 1)}$ K. Sense les pèrdues de l'antena sortirien $${n(ta + own, 1)}$ K.`,
        ),
        equation: tex`T_e = (L - 1)\,T_{amb} + L\,T_0(F - 1) \qquad L = \frac{1}{\eta}`,
        result: tex`T_a + T_e = ${n(ta, 0)} + ${n(lossK, 1)} + ${n(referred, 1)} = ${n(chain.systemK, 1)}\ \text{K}`,
        focus: 'ohmic',
      },
      {
        id: 'snr',
        label: 'e)',
        question: t(
          'What is the signal-to-noise ratio at the output, in dB?',
          'Quina és la relació senyal-soroll a la sortida, en dB?',
        ),
        check: numeric(snrDb, 0.005, 'dB'),
        hint: t(
          'Signal and noise have to be taken at the same point, before the ohmic losses.',
          "El senyal i el soroll s'han d'agafar al mateix punt, abans de les pèrdues òhmiques.",
        ),
        why: t(
          tex`The noise referred to the ideal antenna is $k\,(T_a + T_e)\,B = ${n(noiseIn * 1e15, 0)}$ fW. At that same point the signal has not met the ohmic losses yet and is $${n(polarized * 1e12, 0)}$ pW. The ratio is $${n(snrDb, 1)}$ dB, and the receiver gain multiplies both and drops out. Using the $${n(received * 1e12, 0)}$ pW of the previous part counts the loss twice and gives $${n(twiceDb, 1)}$ dB.`,
          tex`El soroll referit a l'antena ideal és $k\,(T_a + T_e)\,B = ${n(noiseIn * 1e15, 0)}$ fW. En aquell mateix punt el senyal encara no ha trobat les pèrdues òhmiques i val $${n(polarized * 1e12, 0)}$ pW. La relació són $${n(snrDb, 1)}$ dB, i el guany del receptor multiplica tots dos i se'n va. Fer servir els $${n(received * 1e12, 0)}$ pW de l'apartat anterior compta les pèrdues dues vegades i dona $${n(twiceDb, 1)}$ dB.`,
        ),
        equation: tex`\frac{S}{N} = \frac{\wp\,A_{ef}\,C_p}{k\,(T_a + T_e)\,B}`,
        result: tex`\frac{S}{N} = \frac{${n(polarized * 1e12, 0)}\ \text{pW}}{${n(noiseIn * 1e15, 0)}\ \text{fW}} = ${n(snrDb, 1)}\ \text{dB}`,
        trap: t(
          tex`Received power includes $\eta$. The signal that goes with $T_a + T_e$ at the ideal antenna leaves it out.`,
          tex`La potència rebuda inclou $\eta$. El senyal que va amb $T_a + T_e$ a l'antena ideal no l'inclou.`,
        ),
        focus: 'polarized',
      },
    ],
    visual: {
      kind: 'link-ladder',
      title: t(
        'From the generator to the receiver',
        'Del generador al receptor',
      ),
      link,
      sliders: ['distanceM', 'polarizationDeg'],
    },
  }
}

export const receiverDrills: readonly ((locale: Locale) => Drill)[] = [
  linkToNoise,
]
