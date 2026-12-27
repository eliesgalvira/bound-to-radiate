import { choice, kit, numeric, tex } from '@/content/drill-kit.ts'
import type { Drill, LevelStage, Locale } from '@/content/drill-types.ts'
import { dbmToWatts } from '@/domain/antennas/decibels.ts'
import {
  cableLossDb,
  type ChainRow,
  levelChain,
} from '@/domain/circuits/levels.ts'
import {
  admittanceFromScope,
  componentFromReactance,
} from '@/domain/circuits/phasors.ts'
import { div, ONE } from '@/domain/lines/complex.ts'

/** Original problems on levels and phasors, with their own data. */

function rowOf(rows: readonly ChainRow[], id: string): ChainRow {
  const row = rows.find((item) => item.id === id)
  if (row === undefined) {
    throw new Error(`no stage ${id}`)
  }
  return row
}

function levelBudget(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const inputDbm = 4
  const z0 = 75
  const dbPerMetre = 0.24
  const first = 35
  const second = 20
  const gainDb = 26
  const loss1 = cableLossDb(dbPerMetre, first)
  const loss2 = cableLossDb(dbPerMetre, second)
  const rows = levelChain(inputDbm, [
    { id: 'cable1', gainDb: -loss1 },
    { id: 'amp', gainDb },
    { id: 'cable2', gainDb: -loss2 },
  ])
  const cable = rowOf(rows, 'cable1')
  const out = rowOf(rows, 'cable2')
  const inMw = dbmToWatts(inputDbm) * 1000
  const afterMw = cable.outW * 1000
  const heatMw = cable.heatW * 1000
  const outMw = out.outW * 1000
  const volts = Math.sqrt(out.outW * z0)

  const stages: readonly LevelStage[] = [
    {
      id: 'cable1',
      label: t('cable 1', 'cable 1'),
      kind: 'cable',
      dbPerMetre,
      metres: first,
    },
    { id: 'amp', label: t('amp', 'ampli'), kind: 'amplifier', gainDb },
    {
      id: 'cable2',
      label: t('cable 2', 'cable 2'),
      kind: 'cable',
      dbPerMetre,
      metres: second,
    },
  ]

  return {
    id: 'level-budget',
    code: 'C1',
    topic: 'circuits',
    title: t(
      'Two cables and an amplifier between them',
      'Dos cables i un amplificador al mig',
    ),
    scene: t(
      'A signal crosses a cable, an amplifier and another cable. How much comes out, and how much stays behind as heat?',
      'Un senyal travessa un cable, un amplificador i un altre cable. Quant en surt i quant es queda pel camí en forma de calor?',
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'A chain in decibels appears in 5 of the 8 finals from June 2023 to June 2026.',
        'Una cadena en decibels surt en 5 dels 8 finals de juny de 2023 a juny de 2026.',
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`A matched generator delivers $${n(inputDbm, 0)}$ dBm to a coaxial cable of $${n(z0, 0)}\ \Omega$ that loses $${n(dbPerMetre, 2)}$ dB per metre. After $${n(first, 0)}$ m an amplifier of $${n(gainDb, 0)}$ dB drives another $${n(second, 0)}$ m of the same cable, which ends in a receiver of $${n(z0, 0)}\ \Omega$. Everything is matched.`,
        tex`Un generador adaptat lliura $${n(inputDbm, 0)}$ dBm a un cable coaxial de $${n(z0, 0)}\ \Omega$ que perd $${n(dbPerMetre, 2)}$ dB per metre. Després de $${n(first, 0)}$ m, un amplificador de $${n(gainDb, 0)}$ dB alimenta $${n(second, 0)}$ m més del mateix cable, que acaba en un receptor de $${n(z0, 0)}\ \Omega$. Tot està adaptat.`,
      ),
    ],
    givens: [
      { label: t('Input', 'Entrada'), value: tex`$${n(inputDbm, 0)}$ dBm` },
      {
        label: t('Cable loss', 'Pèrdues del cable'),
        value: tex`$${n(dbPerMetre, 2)}$ dB/m`,
      },
      {
        label: t('Lengths', 'Longituds'),
        value: tex`$${n(first, 0)}$ m, $${n(second, 0)}$ m`,
      },
      {
        label: t('Amplifier', 'Amplificador'),
        value: tex`$${n(gainDb, 0)}$ dB`,
      },
      {
        label: t('Impedance', 'Impedància'),
        value: tex`$${n(z0, 0)}\ \Omega$`,
      },
    ],
    parts: [
      {
        id: 'output',
        label: 'a)',
        question: t(
          'What level reaches the receiver, in dBm?',
          'Quin nivell arriba al receptor, en dBm?',
        ),
        check: numeric(out.outDbm, 0.01, 'dBm'),
        hint: t(
          'Turn each length into decibels, then walk along the staircase.',
          "Passa cada longitud a decibels i després recorre l'escala.",
        ),
        why: t(
          tex`Each stage multiplies the power by a factor, and a product of factors is a sum of decibels. The first cable takes $${n(dbPerMetre, 2)} \times ${n(first, 0)} = ${n(loss1, 1)}$ dB, the amplifier gives $${n(gainDb, 0)}$ dB and the second cable takes $${n(loss2, 1)}$ dB. The staircase ends at $${n(out.outDbm, 1)}$ dBm. The input is a level in dBm and each step is a plain ratio in dB, so the sum is again a level in dBm.`,
          tex`Cada etapa multiplica la potència per un factor, i un producte de factors és una suma de decibels. El primer cable treu $${n(dbPerMetre, 2)} \times ${n(first, 0)} = ${n(loss1, 1)}$ dB, l'amplificador dona $${n(gainDb, 0)}$ dB i el segon cable treu $${n(loss2, 1)}$ dB. L'escala acaba a $${n(out.outDbm, 1)}$ dBm. L'entrada és un nivell en dBm i cada graó és una relació en dB, de manera que la suma torna a ser un nivell en dBm.`,
        ),
        equation: tex`P_{out} = P_{in} - \alpha_{\text{dB}}\,\ell_1 + G - \alpha_{\text{dB}}\,\ell_2 \qquad \alpha_{\text{dB}} = ${n(dbPerMetre, 2)}\ \text{dB/m}`,
        result: tex`P_{out} = ${n(inputDbm, 0)} - ${n(loss1, 1)} + ${n(gainDb, 0)} - ${n(loss2, 1)} = ${n(out.outDbm, 1)}\ \text{dBm} = ${n(outMw, 1)}\ \text{mW}`,
        focus: 'cable2',
      },
      {
        id: 'heat',
        label: 'b)',
        question: t(
          'How much power does the first cable turn into heat, in mW?',
          'Quanta potència converteix en calor el primer cable, en mW?',
        ),
        check: numeric(heatMw, 0.02, 'mW'),
        hint: t(
          'Heat is power in minus power out, in milliwatts.',
          'La calor és potència que entra menys potència que surt, en mil·liwatts.',
        ),
        why: t(
          tex`The cable receives $${n(inMw, 3)}$ mW and passes on $${n(afterMw, 3)}$ mW. What is missing, $${n(heatMw, 2)}$ mW, warmed the cable. Subtract powers, both in the same linear unit. Subtracting the two levels gives $${n(loss1, 1)}$ dB, the ratio between the two powers.`,
          tex`El cable rep $${n(inMw, 3)}$ mW i en deixa passar $${n(afterMw, 3)}$ mW. El que falta, $${n(heatMw, 2)}$ mW, ha escalfat el cable. Resta potències, totes dues en la mateixa unitat lineal. Si restes els dos nivells obtens $${n(loss1, 1)}$ dB, la relació entre les dues potències.`,
        ),
        equation: tex`P_{dis} = P_e - P_s = P_e\left(1 - 10^{-L/10}\right)`,
        result: tex`P_{dis} = ${n(inMw, 3)} - ${n(afterMw, 3)} = ${n(heatMw, 2)}\ \text{mW}`,
        trap: t(
          tex`$${n(loss1, 1)}$ dB read as $${n(loss1, 1)}$ dBm would be $${n(dbmToWatts(loss1) * 1000, 1)}$ mW of heat, more than the generator delivers.`,
          tex`Llegir $${n(loss1, 1)}$ dB com $${n(loss1, 1)}$ dBm donaria $${n(dbmToWatts(loss1) * 1000, 1)}$ mW de calor, més del que lliura el generador.`,
        ),
        focus: 'cable1',
      },
      {
        id: 'voltage',
        label: 'c)',
        question: t(
          'What rms voltage does the receiver see, in volts?',
          'Quina tensió eficaç veu el receptor, en volts?',
        ),
        check: numeric(volts, 0.02, 'V'),
        hint: t(
          tex`The receiver is a resistance of $${n(z0, 0)}\ \Omega$ and you know its power.`,
          tex`El receptor és una resistència de $${n(z0, 0)}\ \Omega$ i en saps la potència.`,
        ),
        why: t(
          tex`A power needs a resistance before it can be a voltage. Here $${n(outMw, 1)}$ mW on $${n(z0, 0)}\ \Omega$ gives $\sqrt{PR} = ${n(volts, 2)}$ V rms. The same power on $50\ \Omega$ would be $${n(Math.sqrt(out.outW * 50), 2)}$ V, so a level in dBm never fixes a voltage on its own.`,
          tex`Una potència necessita una resistència per convertir-se en tensió. Aquí $${n(outMw, 1)}$ mW sobre $${n(z0, 0)}\ \Omega$ donen $\sqrt{PR} = ${n(volts, 2)}$ V eficaços. La mateixa potència sobre $50\ \Omega$ serien $${n(Math.sqrt(out.outW * 50), 2)}$ V, i per això un nivell en dBm sol no fixa cap tensió.`,
        ),
        equation: tex`P = \frac{V_{ef}^2}{R} \;\Rightarrow\; V_{ef} = \sqrt{P\,R}`,
        result: tex`V_{ef} = \sqrt{${n(outMw, 1)}\ \text{mW} \times ${n(z0, 0)}\ \Omega} = ${n(volts, 2)}\ \text{V}`,
        focus: 'cable2',
      },
      {
        id: 'longer',
        label: 'd)',
        question: t(
          'The second cable is replaced by one twice as long. What happens to the level at the receiver?',
          'Es canvia el segon cable per un del doble de longitud. Què li passa al nivell al receptor?',
        ),
        check: choice(
          [
            t(
              tex`It drops by $${n(loss2, 1)}$ dB`,
              tex`Baixa $${n(loss2, 1)}$ dB`,
            ),
            t(tex`It drops by $${n(3, 0)}$ dB`, tex`Baixa $${n(3, 0)}$ dB`),
            t(
              tex`It drops by $${n(2 * loss2, 1)}$ dB`,
              tex`Baixa $${n(2 * loss2, 1)}$ dB`,
            ),
          ],
          1,
        ),
        hint: t(
          'The loss in dB grows in proportion to the length.',
          'Les pèrdues en dB creixen en proporció a la longitud.',
        ),
        why: t(
          tex`Every metre takes the same fraction of what is left, so the decibels add up metre by metre. The extra $${n(second, 0)}$ m take another $${n(loss2, 1)}$ dB on top of the first $${n(loss2, 1)}$ dB. Halving the power is a drop of $3$ dB, and doubling a length does not halve the power.`,
          tex`Cada metre treu la mateixa fracció del que queda, de manera que els decibels se sumen metre a metre. Els $${n(second, 0)}$ m de més treuen $${n(loss2, 1)}$ dB a sobre dels primers $${n(loss2, 1)}$ dB. Perdre la meitat de la potència són $3$ dB, i doblar una longitud no és partir la potència per dos.`,
        ),
        equation: tex`L = \alpha_{\text{dB}}\,\ell \qquad L(2\ell) - L(\ell) = \alpha_{\text{dB}}\,\ell`,
        result: tex`\Delta P = -${n(loss2, 1)}\ \text{dB}`,
        focus: 'cable2',
      },
    ],
    visual: {
      kind: 'level-chain',
      title: t('The level after each stage', 'El nivell després de cada etapa'),
      inputDbm,
      z0,
      stages,
    },
  }
}

function scopeLoad(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const vg = 9
  const rg = 50
  const frequencyHz = 50e6
  const vMagnitude = 4.9
  const delayNs = -1.46
  const periodNs = 1e9 / frequencyHz
  const phaseDeg = (-360 * delayNs) / periodNs
  const y = admittanceFromScope(vg, vMagnitude, delayNs / 1e9, frequencyHz, rg)
  const z = div(ONE, y)
  const coilNh = componentFromReactance(z.im, frequencyHz).value * 1e9
  const powerMw = 0.5 * vMagnitude ** 2 * y.re * 1000
  const availableMw = (vg ** 2 / (8 * rg)) * 1000
  const ratioDeg = -phaseDeg
  const ratio = vg / vMagnitude

  return {
    id: 'scope-load',
    code: 'C2',
    topic: 'circuits',
    title: t(
      'A load read from two scope traces',
      "Una càrrega llegida amb dues traces d'oscil·loscopi",
    ),
    scene: t(
      'The voltage on an unknown load is smaller than the generator voltage and comes a little early. What is inside the load?',
      'La tensió en una càrrega desconeguda és més petita que la del generador i arriba una mica abans. Què hi ha dins de la càrrega?',
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'A circuit with phasors appears in all 8 finals from June 2023 to June 2026, and 2 of them give the amplitudes and the delay, as here.',
        'Un circuit amb fasors surt en els 8 finals de juny de 2023 a juny de 2026, i 2 donen les amplituds i el retard, com aquí.',
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`A generator of $${n(vg, 0)}$ V peak and $${n(rg, 0)}\ \Omega$ at $${n(frequencyHz / 1e6, 0)}$ MHz feeds a resistance $R$ in series with one reactive element. A scope shows that the voltage on the pair has a peak of $${n(vMagnitude, 1)}$ V and a delay of $${n(delayNs, 2)}$ ns with respect to the open circuit voltage of the generator.`,
        tex`Un generador de $${n(vg, 0)}$ V de pic i $${n(rg, 0)}\ \Omega$ a $${n(frequencyHz / 1e6, 0)}$ MHz alimenta una resistència $R$ en sèrie amb un element reactiu. Un oscil·loscopi mostra que la tensió al conjunt té un pic de $${n(vMagnitude, 1)}$ V i un retard de $${n(delayNs, 2)}$ ns respecte de la tensió en circuit obert del generador.`,
      ),
    ],
    givens: [
      {
        label: t('Generator, peak', 'Generador, pic'),
        value: tex`$${n(vg, 0)}$ V, $${n(rg, 0)}\ \Omega$`,
      },
      {
        label: t('Frequency', 'Freqüència'),
        value: tex`$${n(frequencyHz / 1e6, 0)}$ MHz`,
      },
      {
        label: t('Load voltage, peak', 'Tensió a la càrrega, pic'),
        value: tex`$${n(vMagnitude, 1)}$ V`,
      },
      {
        label: t('Delay', 'Retard'),
        value: tex`$\tau = ${n(delayNs, 2)}$ ns`,
      },
    ],
    parts: [
      {
        id: 'phase',
        label: 'a)',
        question: t(
          'What is the phase of the load voltage, in degrees, if the generator is at zero?',
          'Quina és la fase de la tensió de la càrrega, en graus, si el generador és a zero?',
        ),
        check: numeric(phaseDeg, 0.02, '°'),
        hint: t(
          'One period is a full turn. A delay is a negative phase.',
          'Un període és una volta sencera. Un retard és una fase negativa.',
        ),
        why: t(
          tex`One period lasts $${n(periodNs, 0)}$ ns and is worth $360^\circ$, so $${n(Math.abs(delayNs), 2)}$ ns is $${n(phaseDeg, 1)}^\circ$. The delay is negative, which means the crest on the load comes before the crest of the generator, and a phasor that comes first has a positive angle. That is the minus sign in $\tau = -\varphi/\omega$.`,
          tex`Un període dura $${n(periodNs, 0)}$ ns i val $360^\circ$, de manera que $${n(Math.abs(delayNs), 2)}$ ns són $${n(phaseDeg, 1)}^\circ$. El retard és negatiu, i això vol dir que la cresta de la càrrega arriba abans que la del generador. Un fasor que va per davant té l'angle positiu. Aquest és el signe menys de $\tau = -\varphi/\omega$.`,
        ),
        equation: tex`\varphi_L = -\omega\tau = -360^\circ\,\frac{\tau}{T}`,
        result: tex`\varphi_L = 360^\circ \times \frac{${n(Math.abs(delayNs), 2)}}{${n(periodNs, 0)}} = ${n(phaseDeg, 1)}^\circ`,
        focus: 'delay',
      },
      {
        id: 'kind',
        label: 'b)',
        question: t(
          'Which reactive element is in series with the resistance?',
          'Quin element reactiu hi ha en sèrie amb la resistència?',
        ),
        check: choice(
          [
            t('A coil', 'Una bobina'),
            t('A capacitor', 'Un condensador'),
            t(
              'It cannot be known from this',
              'No es pot saber amb aquestes dades',
            ),
          ],
          0,
        ),
        hint: t(
          'Drag the tip of the load voltage above and below the axis and look at the load.',
          "Arrossega la punta de la tensió per sobre i per sota de l'eix i mira la càrrega.",
        ),
        why: t(
          tex`The current is the drop in $R_g$ divided by $R_g$. In the drawing the load arrow points above the axis, so the drop that closes the triangle points below it, and the current lags. The load voltage is ahead of its own current, which is what a coil does.`,
          tex`El corrent és la caiguda a $R_g$ dividida per $R_g$. Al dibuix la fletxa de la càrrega apunta per sobre de l'eix, de manera que la caiguda que tanca el triangle apunta per sota i el corrent va endarrerit. La tensió de la càrrega va per davant del seu corrent, i això és el que fa una bobina.`,
        ),
        equation: tex`I = \frac{V_g - V_L}{R_g} \qquad \varphi_L > 0 \;\Rightarrow\; X_L > 0`,
        result: t(tex`X > 0:\ \text{coil}`, tex`X > 0:\ \text{bobina}`),
        focus: 'phasors',
      },
      {
        id: 'resistance',
        label: 'c)',
        question: t(
          tex`How large is the resistance $R$, in ohms?`,
          tex`Quant val la resistència $R$, en ohms?`,
        ),
        check: numeric(z.re, 0.03, 'Ω'),
        hint: t(
          tex`The divider reads $V_g/V_L = 1 + R_g/Z_L$. Only one term is unknown.`,
          tex`El divisor diu $V_g/V_L = 1 + R_g/Z_L$. Només hi ha una incògnita.`,
        ),
        why: t(
          tex`The scope gives a complex number, $V_g/V_L = ${n(ratio, 3)}\angle ${n(ratioDeg, 1)}^\circ$. The divider says this is $1 + R_g/Z_L$. Take away the $1$, divide by $R_g$ and you have the admittance of the load. Its inverse is $Z_L = ${n(z.re, 1)} + j${n(z.im, 1)}\ \Omega$, and the real part is $R$. Using only the magnitudes, $|V_L|/|V_g| = R/(R+R_g)$, would give $${n((rg * vMagnitude) / (vg - vMagnitude), 1)}\ \Omega$ and lose the coil.`,
          tex`L'oscil·loscopi dona un nombre complex, $V_g/V_L = ${n(ratio, 3)}\angle ${n(ratioDeg, 1)}^\circ$. El divisor diu que això és $1 + R_g/Z_L$. Treu-ne l'$1$, divideix per $R_g$ i tens l'admitància de la càrrega. La inversa és $Z_L = ${n(z.re, 1)} + j${n(z.im, 1)}\ \Omega$, i la part real és $R$. Si només fas servir els mòduls, $|V_L|/|V_g| = R/(R+R_g)$ donaria $${n((rg * vMagnitude) / (vg - vMagnitude), 1)}\ \Omega$ i es perdria la bobina.`,
        ),
        equation: tex`V_L = V_g\frac{Z_L}{Z_L + R_g} \;\Rightarrow\; Z_L = \frac{R_g}{V_g/V_L - 1}`,
        result: tex`Z_L = \frac{${n(rg, 0)}}{${n(ratio, 3)}\angle ${n(ratioDeg, 1)}^\circ - 1} = ${n(z.re, 1)} + j${n(z.im, 1)}\ \Omega`,
        focus: 'load',
      },
      {
        id: 'coil',
        after: 'kind',
        label: 'd)',
        question: t(
          'How large is the inductance, in nH?',
          'Quant val la inductància, en nH?',
        ),
        check: numeric(coilNh, 0.03, 'nH'),
        hint: t(
          'The imaginary part of the impedance is the reactance of the coil at this frequency.',
          'La part imaginària de la impedància és la reactància de la bobina a aquesta freqüència.',
        ),
        why: t(
          tex`A coil opposes the current with $X = \omega L$, so the same $${n(z.im, 1)}\ \Omega$ would mean a different coil at another frequency. At $${n(frequencyHz / 1e6, 0)}$ MHz, $\omega = ${n((2 * Math.PI * frequencyHz) / 1e6, 1)}\cdot 10^6$ rad/s and $L = ${n(coilNh, 0)}$ nH. Forgetting the $2\pi$ gives a coil about six times too large.`,
          tex`Una bobina s'oposa al corrent amb $X = \omega L$, i els mateixos $${n(z.im, 1)}\ \Omega$ serien una altra bobina a una altra freqüència. A $${n(frequencyHz / 1e6, 0)}$ MHz, $\omega = ${n((2 * Math.PI * frequencyHz) / 1e6, 1)}\cdot 10^6$ rad/s i $L = ${n(coilNh, 0)}$ nH. Si t'oblides del $2\pi$, la bobina surt unes sis vegades massa gran.`,
        ),
        equation: tex`X = \omega L \;\Rightarrow\; L = \frac{X}{2\pi f}`,
        result: tex`L = \frac{${n(z.im, 1)}}{2\pi \times ${n(frequencyHz / 1e6, 0)}\cdot 10^6} = ${n(coilNh, 0)}\ \text{nH}`,
        focus: 'load',
      },
      {
        id: 'power',
        label: 'e)',
        question: t(
          'What average power does the load absorb, in mW?',
          'Quina potència mitjana absorbeix la càrrega, en mW?',
        ),
        check: numeric(powerMw, 0.03, 'mW'),
        hint: t(
          'Only the resistance absorbs power, and the voltages are peak values.',
          'Només la resistència absorbeix potència, i les tensions són valors de pic.',
        ),
        why: t(
          tex`The coil gives back every quarter period what it took in the one before, so the average is all in $R$. With peak values, $P = \tfrac12|V_L|^2\,\mathrm{Re}(Y_L) = ${n(powerMw, 1)}$ mW. A load equal to $R_g$ would get the available power, $${n(availableMw, 1)}$ mW, and this one gets $${n((powerMw / availableMw) * 100, 0)}\,\%$ of it. Without the $\tfrac12$ the answer would be $${n(2 * powerMw, 0)}$ mW, which is above the most this generator can give.`,
          tex`La bobina torna a cada quart de període el que havia agafat en l'anterior, de manera que tota la mitjana és a $R$. Amb valors de pic, $P = \tfrac12|V_L|^2\,\mathrm{Re}(Y_L) = ${n(powerMw, 1)}$ mW. Una càrrega igual a $R_g$ rebria la potència disponible, $${n(availableMw, 1)}$ mW, i aquesta en rep el $${n((powerMw / availableMw) * 100, 0)}\,\%$. Sense el $\tfrac12$ sortirien $${n(2 * powerMw, 0)}$ mW, més del màxim que pot donar aquest generador.`,
        ),
        equation: tex`P_L = \tfrac12\,|V_L|^2\,\mathrm{Re}(Y_L) = \tfrac12\,|I|^2 R \qquad P_{av} = \frac{|V_g|^2}{8R_g}`,
        result: tex`P_L = ${n(powerMw, 1)}\ \text{mW} \qquad P_{av} = ${n(availableMw, 1)}\ \text{mW}`,
        trap: t(
          tex`The formula sheet writes $P_{av} = |V_g|^2/4R_g$ for rms phasors. With the peak value it becomes $|V_g|^2/8R_g$.`,
          tex`El formulari escriu $P_{av} = |V_g|^2/4R_g$ amb fasors eficaços. Amb el valor de pic passa a ser $|V_g|^2/8R_g$.`,
        ),
        focus: 'power',
      },
    ],
    visual: {
      kind: 'phasor-circuit',
      title: t(
        'The generator, the load and what is between them',
        'El generador, la càrrega i el que hi ha entremig',
      ),
      vg,
      rg,
      frequencyHz,
      amplitude: 'peak',
      vMagnitude,
      delayNs,
    },
  }
}

export const circuitDrills: readonly ((locale: Locale) => Drill)[] = [
  levelBudget,
  scopeLoad,
]
