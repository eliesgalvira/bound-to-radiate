import { choice, kit, numeric, tex } from '@/content/drill-kit.ts'
import type { Drill, Locale } from '@/content/drill-types.ts'
import { LIGHT_SPEED } from '@/domain/antennas/link.ts'
import { abs, argDeg } from '@/domain/lines/complex.ts'
import {
  cutoff,
  fieldFromPower,
  frequencyFromGuideWavelength,
  type GuideSpec,
  modes,
  propagation,
  reflectionFromMinimum,
} from '@/domain/waveguides/rectangular.ts'

/** Original problems on rectangular guides, with their own data. */

/** Everything about a wave that is known to travel. */
function travelling(frequencyHz: number, guide: GuideSpec) {
  const wave = propagation(frequencyHz, cutoff(guide, 1, 0), guide.epsilonR)
  if (!wave.propagates) {
    throw new Error('below cutoff')
  }
  return wave
}

function guideModes(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const aMm = 40
  const bMm = 18
  const guide: GuideSpec = { aM: aMm / 1000, bM: bMm / 1000, epsilonR: 1 }
  const fGhz = 5
  const slowGhz = 4
  const lengthM = 12
  const [first, second, third] = modes(guide, 3)
  const fc = (first?.cutoffHz ?? 0) / 1e9
  const fc2 = (second?.cutoffHz ?? 0) / 1e9
  const fc3 = (third?.cutoffHz ?? 0) / 1e9
  const wave = travelling(fGhz * 1e9, guide)
  const slow = travelling(slowGhz * 1e9, guide)
  const lambdaMm = wave.lambda * 1000
  const lambdaGMm = wave.lambdaG * 1000
  const delayNs = (lengthM / wave.vGroup) * 1e9
  const wrongNs = (lengthM / LIGHT_SPEED) * 1e9
  const phaseNs = (lengthM / wave.vPhase) * 1e9
  const slowNs = (lengthM / slow.vGroup) * 1e9

  return {
    id: 'guide-modes',
    code: 'G1',
    topic: 'guides',
    title: t(
      'Which waves fit in a rectangular tube',
      'Quines ones caben en un tub rectangular',
    ),
    scene: t(
      'A metal tube lets some frequencies through and stops the rest. Where does it start to carry a wave, and how fast does a pulse travel in it?',
      'Un tub de metall deixa passar unes freqüències i en frena la resta. On comença a portar una ona i a quina velocitat hi viatja un pols?',
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'Cutoffs and modes appear in 5 of the 8 finals from June 2023 to June 2026, and the guide wavelength in 6.',
        "Els talls i els modes surten en 5 dels 8 finals de juny de 2023 a juny de 2026, i la longitud d'ona a la guia en 6.",
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`A rectangular guide filled with air has $a = ${n(aMm, 0)}$ mm and $b = ${n(bMm, 0)}$ mm and is $${n(lengthM, 0)}$ m long. It carries pulses on a carrier of $${n(fGhz, 0)}$ GHz.`,
        tex`Una guia rectangular plena d'aire té $a = ${n(aMm, 0)}$ mm i $b = ${n(bMm, 0)}$ mm i fa $${n(lengthM, 0)}$ m de llarg. Porta polsos sobre una portadora de $${n(fGhz, 0)}$ GHz.`,
      ),
    ],
    givens: [
      {
        label: t('Section', 'Secció'),
        value: tex`$${n(aMm, 0)} \times ${n(bMm, 0)}$ mm`,
      },
      { label: t('Filling', 'Farciment'), value: t('air', 'aire') },
      { label: t('Length', 'Longitud'), value: tex`$${n(lengthM, 0)}$ m` },
      {
        label: t('Carrier', 'Portadora'),
        value: tex`$${n(fGhz, 0)}$ GHz`,
      },
    ],
    parts: [
      {
        id: 'cutoff',
        label: 'a)',
        question: t(
          'From which frequency does the guide carry a wave, in GHz?',
          'A partir de quina freqüència la guia porta una ona, en GHz?',
        ),
        check: numeric(fc, 0.01, 'GHz'),
        hint: t(
          'Half a wavelength has to fit across the wide side.',
          "Mitja longitud d'ona ha de cabre al costat ample.",
        ),
        why: t(
          tex`The electric field has to vanish on the two side walls, so the slowest variation it can have is half a wave across $a$. That fits when $\lambda/2 = a$, at $f = c/2a = ${n(fc, 2)}$ GHz. Below it the field fades along the guide. The side $b$ plays no part in this mode, because the field does not change in that direction.`,
          tex`El camp elèctric s'ha d'anul·lar a les dues parets laterals, de manera que la variació més lenta possible és mitja ona al llarg de $a$. Això cap quan $\lambda/2 = a$, a $f = c/2a = ${n(fc, 2)}$ GHz. Per sota, el camp s'apaga al llarg de la guia. El costat $b$ no hi compta, perquè en aquest mode el camp no canvia en aquella direcció.`,
        ),
        equation: tex`f_{c10} = \frac{c}{2a\sqrt{\varepsilon_r}}`,
        result: tex`f_{c10} = \frac{3\cdot 10^8}{2 \times ${n(aMm, 0)}\cdot 10^{-3}} = ${n(fc, 2)}\ \text{GHz}`,
        focus: 'cutoffs',
      },
      {
        id: 'next',
        label: 'b)',
        question: t(
          'As the frequency rises, which mode is the second to appear?',
          'Quan puja la freqüència, quin mode és el segon a aparèixer?',
        ),
        check: choice(
          [
            tex`$\mathrm{TE}_{20}$`,
            tex`$\mathrm{TE}_{01}$`,
            tex`$\mathrm{TE}_{11}$`,
          ],
          1,
        ),
        hint: t(tex`Compare $2/a$ with $1/b$.`, tex`Compara $2/a$ amb $1/b$.`),
        why: t(
          tex`$\mathrm{TE}_{20}$ needs two half waves across $a$ and starts at $${n(fc2, 2)}$ GHz. $\mathrm{TE}_{01}$ needs one half wave across $b$ and starts at $${n(fc3, 2)}$ GHz. As $b$ is less than half of $a$, $\mathrm{TE}_{20}$ comes first. Between $${n(fc, 2)}$ and $${n(fc2, 2)}$ GHz there is a single mode, and that is the band where the guide is used. If $b$ were larger than $a/2$ the order would change and the band would shrink.`,
          tex`El $\mathrm{TE}_{20}$ necessita dues mitges ones al llarg de $a$ i comença a $${n(fc2, 2)}$ GHz. El $\mathrm{TE}_{01}$ necessita mitja ona al llarg de $b$ i comença a $${n(fc3, 2)}$ GHz. Com que $b$ és menys de la meitat de $a$, el $\mathrm{TE}_{20}$ arriba primer. Entre $${n(fc, 2)}$ i $${n(fc2, 2)}$ GHz hi ha un sol mode, i aquesta és la banda on es fa servir la guia. Si $b$ fos més gran que $a/2$, l'ordre canviaria i la banda s'escurçaria.`,
        ),
        equation: tex`f_{cmn} = f_{c10}\sqrt{m^2 + n^2\left(\frac{a}{b}\right)^2}`,
        result: tex`f_{c20} = ${n(fc2, 2)}\ \text{GHz} \qquad f_{c01} = ${n(fc3, 2)}\ \text{GHz}`,
        preset: { frequencyGhz: 8 },
        focus: 'cutoffs',
      },
      {
        id: 'wavelength',
        label: 'c)',
        question: t(
          'What is the wavelength along the guide at the carrier, in mm?',
          "Quina és la longitud d'ona al llarg de la guia a la portadora, en mm?",
        ),
        check: numeric(lambdaGMm, 0.02, 'mm'),
        hint: t(
          tex`Divide the wavelength in air by $\sqrt{1 - (f_c/f)^2}$.`,
          tex`Divideix la longitud d'ona a l'aire per $\sqrt{1 - (f_c/f)^2}$.`,
        ),
        why: t(
          tex`The mode is made of two plane waves that zigzag between the walls. Their crests are $${n(lambdaMm, 0)}$ mm apart, and a cut along the guide crosses them at a slant, so the crests look further apart. The factor is $\sqrt{1 - (${n(fc, 2)}/${n(fGhz, 0)})^2} = ${n(wave.fd, 4)}$ and the result is $${n(lambdaGMm, 1)}$ mm. Inside a guide $\lambda_g$ is always longer than $\lambda$. Multiplying by the factor would give $${n(lambdaMm * wave.fd, 1)}$ mm, shorter than in air.`,
          tex`El mode està fet de dues ones planes que fan ziga-zaga entre les parets. Les seves crestes estan separades $${n(lambdaMm, 0)}$ mm, i un tall al llarg de la guia les travessa de biaix, de manera que les crestes semblen més separades. El factor és $\sqrt{1 - (${n(fc, 2)}/${n(fGhz, 0)})^2} = ${n(wave.fd, 4)}$ i el resultat és $${n(lambdaGMm, 1)}$ mm. Dins d'una guia $\lambda_g$ sempre és més llarga que $\lambda$. Si multipliques pel factor surten $${n(lambdaMm * wave.fd, 1)}$ mm, més curta que a l'aire.`,
        ),
        equation: tex`\lambda_g = \frac{\lambda}{\sqrt{1 - (f_c/f)^2}} \qquad \lambda = \frac{c}{f\sqrt{\varepsilon_r}}`,
        result: tex`\lambda_g = \frac{${n(lambdaMm, 0)}\ \text{mm}}{${n(wave.fd, 4)}} = ${n(lambdaGMm, 1)}\ \text{mm}`,
        focus: 'wavelength',
      },
      {
        id: 'delay',
        label: 'd)',
        question: t(
          'How long does a pulse take to cross the guide, in ns?',
          'Quant triga un pols a travessar la guia, en ns?',
        ),
        check: numeric(delayNs, 0.02, 'ns'),
        hint: t(
          'A pulse travels at the group velocity.',
          'Un pols viatja a la velocitat de grup.',
        ),
        why: t(
          tex`The plane waves move at $c$ along their zigzag, and only a part of that motion goes forward. The pulse advances at $v_g = c \times ${n(wave.fd, 4)}$ and takes $${n(delayNs, 1)}$ ns. In a straight line at $c$ it would take $${n(wrongNs, 0)}$ ns. The phase velocity is larger than $c$ and would give $${n(phaseNs, 1)}$ ns, a time no signal can achieve.`,
          tex`Les ones planes van a $c$ per la seva ziga-zaga, i només una part d'aquest moviment va endavant. El pols avança a $v_g = c \times ${n(wave.fd, 4)}$ i triga $${n(delayNs, 1)}$ ns. En línia recta a $c$ trigaria $${n(wrongNs, 0)}$ ns. La velocitat de fase és més gran que $c$ i donaria $${n(phaseNs, 1)}$ ns, un temps que cap senyal pot aconseguir.`,
        ),
        equation: tex`v_g = \frac{c}{\sqrt{\varepsilon_r}}\sqrt{1 - (f_c/f)^2} \qquad \tau = \frac{\ell}{v_g}`,
        result: tex`\tau = \frac{${n(lengthM, 0)}}{${n(wave.fd, 4)} \times 3\cdot 10^8} = ${n(delayNs, 1)}\ \text{ns}`,
        focus: 'velocity',
      },
      {
        id: 'dispersion',
        label: 'e)',
        question: t(
          tex`Another pulse is sent at the same time on a carrier of $${n(slowGhz, 0)}$ GHz. When does it arrive?`,
          tex`S'envia un altre pols al mateix temps amb una portadora de $${n(slowGhz, 0)}$ GHz. Quan arriba?`,
        ),
        check: choice(
          [
            t('After the first one', 'Després del primer'),
            t('Before the first one', 'Abans que el primer'),
            t('At the same time', 'Al mateix temps'),
          ],
          0,
        ),
        hint: t(
          'Drag the red line down and watch the slope of the curve and the zigzag.',
          'Baixa la línia vermella i mira el pendent de la corba i la ziga-zaga.',
        ),
        why: t(
          tex`Closer to cutoff the zigzag stands more upright and less of the motion goes forward. At $${n(slowGhz, 0)}$ GHz the factor falls to $${n(slow.fd, 3)}$ and the pulse takes $${n(slowNs, 0)}$ ns. This is dispersion, and it also stretches a pulse that covers a wide band. In the drawing the slope of the curve is $v_g/2\pi$, flat at cutoff.`,
          tex`Més a prop del tall la ziga-zaga es posa més dreta i una part més petita del moviment va endavant. A $${n(slowGhz, 0)}$ GHz el factor baixa a $${n(slow.fd, 3)}$ i el pols triga $${n(slowNs, 0)}$ ns. Això és la dispersió, i també eixampla un pols que ocupa una banda ampla. Al dibuix el pendent de la corba és $v_g/2\pi$, pla al tall.`,
        ),
        equation: tex`\frac{v_g(${n(slowGhz, 0)}\ \text{GHz})}{v_g(${n(fGhz, 0)}\ \text{GHz})} = \frac{${n(slow.fd, 3)}}{${n(wave.fd, 3)}}`,
        result: tex`\tau(${n(slowGhz, 0)}\ \text{GHz}) = ${n(slowNs, 0)}\ \text{ns} > ${n(delayNs, 0)}\ \text{ns}`,
        preset: { frequencyGhz: slowGhz },
        focus: 'velocity',
      },
    ],
    visual: {
      kind: 'waveguide',
      title: t('Modes and the zigzag', 'Els modes i la ziga-zaga'),
      aMm,
      bMm,
      epsilonR: 1,
      frequencyGhz: fGhz,
      fMaxGhz: 12,
      powerW: null,
      showWallLoss: false,
    },
  }
}

function slottedLoad(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const aMm = 34
  const bMm = 15
  const guide: GuideSpec = { aM: aMm / 1000, bM: bMm / 1000, epsilonR: 1 }
  const spacing = 29
  const roe = 2.4
  const shift = 8.5
  const lambdaG = 2 * spacing
  const fGhz = frequencyFromGuideWavelength(lambdaG / 1000, guide) / 1e9
  const airGhz = 300 / lambdaG
  const rho = reflectionFromMinimum(roe, shift, lambdaG)
  const mag = abs(rho)
  const loss = -20 * Math.log10(mag)

  return {
    id: 'slotted-load',
    code: 'G2',
    topic: 'guides',
    title: t('A load found with a ruler', 'Una càrrega trobada amb un regle'),
    scene: t(
      'A probe slides along a guide and only reads where the field is strong or weak. How does that reveal the frequency and the load?',
      'Una sonda llisca per una guia i només llegeix on el camp és fort o feble. Com pot dir la freqüència i la càrrega?',
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'The distance to a minimum or maximum, tied to the reflection, appears in 4 of the 8 finals from June 2023 to June 2026.',
        'La relació entre la reflexió i la distància a un mínim o a un màxim surt en 4 dels 8 finals de juny de 2023 a juny de 2026.',
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`On an air-filled guide of $${n(aMm, 0)} \times ${n(bMm, 0)}$ mm that carries only $\mathrm{TE}_{10}$, a metal plate on the flange leaves field minima every $${n(spacing, 0)}$ mm. With a load in place of the plate, the ratio between the largest and the smallest field is $${n(roe, 1)}$ and each minimum moves $${n(shift, 1)}$ mm toward the generator.`,
        tex`En una guia d'aire de $${n(aMm, 0)} \times ${n(bMm, 0)}$ mm que només porta el $\mathrm{TE}_{10}$, una placa metàl·lica a la brida deixa mínims de camp cada $${n(spacing, 0)}$ mm. Amb una càrrega en lloc de la placa, la relació entre el camp més gran i el més petit és $${n(roe, 1)}$ i cada mínim es mou $${n(shift, 1)}$ mm cap al generador.`,
      ),
    ],
    givens: [
      {
        label: t('Section', 'Secció'),
        value: tex`$${n(aMm, 0)} \times ${n(bMm, 0)}$ mm`,
      },
      {
        label: t('Minima with the plate', 'Mínims amb la placa'),
        value: t(
          tex`every $${n(spacing, 0)}$ mm`,
          tex`cada $${n(spacing, 0)}$ mm`,
        ),
      },
      {
        label: t('With the load', 'Amb la càrrega'),
        value: tex`$\mathrm{ROE} = ${n(roe, 1)}$`,
      },
      {
        label: t('Shift', 'Desplaçament'),
        value: tex`$d = ${n(shift, 1)}$ mm`,
      },
    ],
    parts: [
      {
        id: 'frequency',
        label: 'a)',
        question: t(
          'What is the frequency, in GHz?',
          'Quina és la freqüència, en GHz?',
        ),
        check: numeric(fGhz, 0.01, 'GHz'),
        hint: t(
          tex`Two neighbouring minima are $\lambda_g/2$ apart, and $1/\lambda^2 = 1/\lambda_g^2 + 1/(2a)^2$.`,
          tex`Dos mínims veïns estan separats $\lambda_g/2$, i $1/\lambda^2 = 1/\lambda_g^2 + 1/(2a)^2$.`,
        ),
        why: t(
          tex`Minima come every half wavelength, so $\lambda_g = ${n(lambdaG, 0)}$ mm. That is the wavelength along the guide, and the frequency needs the one in air. In $k_c^2 = k^2 - \beta^2$ each constant is $2\pi$ over a length, and the three lengths are $2a$, $\lambda$ and $\lambda_g$. The result is $${n(fGhz, 2)}$ GHz. Taking $\lambda_g$ for the wavelength in air would give $${n(airGhz, 2)}$ GHz.`,
          tex`Els mínims surten cada mitja longitud d'ona, de manera que $\lambda_g = ${n(lambdaG, 0)}$ mm. Aquesta és la longitud d'ona al llarg de la guia, i la freqüència demana la de l'aire. A $k_c^2 = k^2 - \beta^2$ cada constant és $2\pi$ dividit per una longitud, i les tres longituds són $2a$, $\lambda$ i $\lambda_g$. El resultat és $${n(fGhz, 2)}$ GHz. Si agafes $\lambda_g$ com la longitud d'ona a l'aire surten $${n(airGhz, 2)}$ GHz.`,
        ),
        equation: tex`\lambda_g = 2 \times ${n(spacing, 0)}\ \text{mm} \qquad f = c\,\sqrt{\frac{1}{\lambda_g^2} + \frac{1}{(2a)^2}}`,
        result: tex`f = ${n(fGhz, 2)}\ \text{GHz}`,
        focus: 'spacing',
      },
      {
        id: 'magnitude',
        label: 'b)',
        question: t(
          'How large is the magnitude of the reflection coefficient of the load?',
          'Quant val el mòdul del coeficient de reflexió de la càrrega?',
        ),
        check: numeric(mag, 0.02, ''),
        hint: t(
          tex`The largest field is $1 + |\rho|$ and the smallest $1 - |\rho|$.`,
          tex`El camp més gran és $1 + |\rho|$ i el més petit $1 - |\rho|$.`,
        ),
        why: t(
          tex`At a maximum the incident and reflected fields add, and at a minimum they subtract. Their ratio is $${n(roe, 1)}$, which leaves $|\rho_L| = (${n(roe, 1)} - 1)/(${n(roe, 1)} + 1) = ${n(mag, 3)}$. The return loss is $${n(loss, 1)}$ dB. If the probe reads power, take the square root of the ratio first.`,
          tex`En un màxim els camps incident i reflectit se sumen, i en un mínim es resten. La relació és $${n(roe, 1)}$ i això deixa $|\rho_L| = (${n(roe, 1)} - 1)/(${n(roe, 1)} + 1) = ${n(mag, 3)}$. Les pèrdues de retorn són $${n(loss, 1)}$ dB. Si la sonda llegeix potència, fes primer l'arrel quadrada de la relació.`,
        ),
        equation: tex`\mathrm{ROE} = \frac{1 + |\rho_L|}{1 - |\rho_L|} \;\Rightarrow\; |\rho_L| = \frac{\mathrm{ROE} - 1}{\mathrm{ROE} + 1}`,
        result: tex`|\rho_L| = ${n(mag, 3)} \qquad RL = ${n(loss, 2)}\ \text{dB}`,
        focus: 'ratio',
      },
      {
        id: 'phase',
        label: 'c)',
        question: t(
          tex`What is the phase of $\rho_L$, in degrees between $-180^\circ$ and $180^\circ$?`,
          tex`Quina és la fase de $\rho_L$, en graus entre $-180^\circ$ i $180^\circ$?`,
        ),
        check: numeric(argDeg(rho), 0.03, '°'),
        hint: t(
          tex`At a minimum $\rho = -|\rho_L|$. The plate had one right at the flange.`,
          tex`En un mínim $\rho = -|\rho_L|$. La placa en tenia un just a la brida.`,
        ),
        why: t(
          tex`The plate forces a minimum at the flange, so its minima repeat the position of the flange every $\lambda_g/2$. The load has its minimum $d = ${n(shift, 1)}$ mm before that. At the minimum the phase is $180^\circ$, and walking $d$ back to the load turns $\rho$ counterclockwise by $720^\circ d/\lambda_g = ${n((720 * shift) / lambdaG, 1)}^\circ$. The result is $-180^\circ + ${n((720 * shift) / lambdaG, 1)}^\circ = ${n(argDeg(rho), 1)}^\circ$. Turning the other way gives the conjugate load.`,
          tex`La placa obliga a tenir un mínim a la brida, de manera que els seus mínims repeteixen la posició de la brida cada $\lambda_g/2$. La càrrega té el mínim $d = ${n(shift, 1)}$ mm abans. Al mínim la fase és $180^\circ$, i tornar $d$ cap a la càrrega gira $\rho$ en sentit antihorari $720^\circ d/\lambda_g = ${n((720 * shift) / lambdaG, 1)}^\circ$. El resultat és $-180^\circ + ${n((720 * shift) / lambdaG, 1)}^\circ = ${n(argDeg(rho), 1)}^\circ$. Si gires al revés surt la càrrega conjugada.`,
        ),
        equation: tex`\rho_L = -|\rho_L|\,e^{+j4\pi d/\lambda_g}`,
        result: tex`\rho_L = ${n(mag, 3)}\angle ${n(argDeg(rho), 1)}^\circ`,
        focus: 'shift',
      },
      {
        id: 'nature',
        label: 'd)',
        question: t(
          'What kind of load is on the flange?',
          'Quina mena de càrrega hi ha a la brida?',
        ),
        check: choice(
          [
            t(
              'A resistance with a capacitor',
              'Una resistència amb un condensador',
            ),
            t('A resistance with a coil', 'Una resistència amb una bobina'),
            t('A pure resistance', 'Una resistència pura'),
          ],
          2,
        ),
        hint: t(
          tex`Which half of the $\rho$ plane is it in?`,
          tex`A quina meitat del pla $\rho$ és?`,
        ),
        why: t(
          tex`The phase is negative, so $\rho_L$ is in the lower half of the plane, where the reactance is negative. You can check it by eye: walking from the load toward the generator, a capacitive load meets a minimum first, less than $\lambda_g/4$ away. Here $${n(shift, 1)}$ mm is less than $${n(lambdaG / 4, 1)}$ mm.`,
          tex`La fase és negativa, de manera que $\rho_L$ és a la meitat inferior del pla, on la reactància és negativa. Es pot comprovar a ull: caminant de la càrrega cap al generador, una càrrega capacitiva troba primer un mínim, a menys de $\lambda_g/4$. Aquí $${n(shift, 1)}$ mm és menys que $${n(lambdaG / 4, 1)}$ mm.`,
        ),
        equation: tex`\bar Z_L = \frac{1 + \rho_L}{1 - \rho_L} \qquad \mathrm{Im}(\rho_L) < 0 \;\Rightarrow\; X_L < 0`,
        result: t(
          tex`d < \lambda_g/4:\ \text{capacitive}`,
          tex`d < \lambda_g/4:\ \text{capacitiva}`,
        ),
        focus: 'shift',
      },
    ],
    visual: {
      kind: 'slotted-line',
      title: t('A probe along the guide', 'Una sonda al llarg de la guia'),
      aMm,
      bMm,
      epsilonR: 1,
      frequencyGhz: fGhz,
      shiftMm: shift,
      roe,
      eMax: null,
    },
  }
}

function guidePower(locale: Locale): Drill {
  const { t, n } = kit(locale)
  const aMm = 26
  const bMm = 12
  const guide: GuideSpec = { aM: aMm / 1000, bM: bMm / 1000, epsilonR: 1 }
  const fGhz = 8.5
  const powerW = 0.2
  const lossDb = 9
  const minimumMm = 7
  const wave = travelling(fGhz * 1e9, guide)
  const mag = 10 ** (-lossDb / 20)
  const incident = fieldFromPower(powerW, guide, wave.zTe)
  const largest = incident * (1 + mag)
  const radiatedMw = powerW * (1 - mag ** 2) * 1000
  const quarterMm = (wave.lambdaG * 1000) / 4
  const maximumMm = minimumMm + quarterMm
  const areaMm2 = aMm * bMm

  return {
    id: 'guide-power',
    code: 'G3',
    topic: 'guides',
    title: t('How strong is the field inside', 'Quant val el camp a dins'),
    scene: t(
      'A guide feeds a horn that sends part of the wave back. What field do the walls have to stand, and how much power leaves the horn?',
      "Una guia alimenta una botzina que torna part de l'ona. Quin camp han d'aguantar les parets i quanta potència surt de la botzina?",
    ),
    source: {
      kind: 'exam-style',
      detail: t(
        'Field against power appears in 6 of the 8 finals from June 2023 to June 2026, and a mismatched horn or load in 7.',
        'El camp i la potència surten en 6 dels 8 finals de juny de 2023 a juny de 2026, i una botzina o càrrega desadaptada en 7.',
      ),
    },
    statementLang: locale,
    statement: [
      t(
        tex`A matched generator sends an incident wave of $${n(powerW * 1000, 0)}$ mW at $${n(fGhz, 1)}$ GHz in the $\mathrm{TE}_{10}$ mode of an air-filled guide of $${n(aMm, 0)} \times ${n(bMm, 0)}$ mm. The guide ends in a lossless horn with a return loss of $${n(lossDb, 0)}$ dB. The field minimum closest to the horn is $${n(minimumMm, 0)}$ mm from it.`,
        tex`Un generador adaptat envia una ona incident de $${n(powerW * 1000, 0)}$ mW a $${n(fGhz, 1)}$ GHz en el mode $\mathrm{TE}_{10}$ d'una guia d'aire de $${n(aMm, 0)} \times ${n(bMm, 0)}$ mm. La guia acaba en una botzina sense pèrdues òhmiques i amb unes pèrdues de retorn de $${n(lossDb, 0)}$ dB. El mínim de camp més proper a la botzina és a $${n(minimumMm, 0)}$ mm.`,
      ),
    ],
    givens: [
      {
        label: t('Section', 'Secció'),
        value: tex`$${n(aMm, 0)} \times ${n(bMm, 0)}$ mm`,
      },
      {
        label: t('Frequency', 'Freqüència'),
        value: tex`$${n(fGhz, 1)}$ GHz`,
      },
      {
        label: t('Incident power', 'Potència incident'),
        value: tex`$${n(powerW * 1000, 0)}$ mW`,
      },
      {
        label: t('Horn', 'Botzina'),
        value: tex`$RL = ${n(lossDb, 0)}$ dB`,
      },
    ],
    parts: [
      {
        id: 'impedance',
        label: 'a)',
        question: t(
          'What is the wave impedance of the mode, in ohms?',
          "Quina és la impedància d'ona del mode, en ohms?",
        ),
        check: numeric(wave.zTe, 0.02, 'Ω'),
        hint: t(
          tex`Start from $120\pi$ and use the same factor as for the wavelength.`,
          tex`Comença amb $120\pi$ i fes servir el mateix factor que per a la longitud d'ona.`,
        ),
        why: t(
          tex`In the zigzag only a part of the magnetic field points across the guide, and all of the electric field does. The ratio between the two grows from $120\pi$ to $120\pi/${n(wave.fd, 4)} = ${n(wave.zTe, 1)}\ \Omega$. For a TE mode the impedance is always above that of a plane wave in the same filling, here air, and for a TM mode below.`,
          tex`A la ziga-zaga només una part del camp magnètic és transversal a la guia, i el camp elèctric ho és tot. La relació entre els dos puja de $120\pi$ a $120\pi/${n(wave.fd, 4)} = ${n(wave.zTe, 1)}\ \Omega$. En un mode TE la impedància sempre és més gran que la d'una ona plana en el mateix farciment, aquí aire, i en un mode TM més petita.`,
        ),
        equation: tex`Z_{TE} = \frac{120\pi/\sqrt{\varepsilon_r}}{\sqrt{1 - (f_c/f)^2}}`,
        result: tex`Z_{TE} = \frac{120\pi}{${n(wave.fd, 4)}} = ${n(wave.zTe, 1)}\ \Omega`,
        focus: 'ratio',
      },
      {
        id: 'incident',
        label: 'b)',
        question: t(
          'What is the rms field of the incident wave at the centre of the guide, in V/m?',
          "Quin és el camp eficaç de l'ona incident al centre de la guia, en V/m?",
        ),
        check: numeric(incident, 0.02, 'V/m'),
        hint: t(
          tex`The power is spread over the section as $\sin^2(\pi x/a)$, whose average is $\tfrac12$.`,
          tex`La potència es reparteix per la secció com $\sin^2(\pi x/a)$, i la mitjana és $\tfrac12$.`,
        ),
        why: t(
          tex`The field is largest at the centre and zero at the side walls. Averaged over the section, $|E|^2$ is half of its value at the centre, so $P^+ = |E_0^+|^2\,ab/(2Z_{TE})$. Here that $\tfrac12$ comes from the shape of the mode, since the fields are already rms. Leaving it out gives $${n(incident / Math.SQRT2, 0)}$ V/m.`,
          tex`El camp és màxim al centre i zero a les parets laterals. Fent la mitjana a la secció, $|E|^2$ és la meitat del valor al centre, i per això $P^+ = |E_0^+|^2\,ab/(2Z_{TE})$. Aquí el $\tfrac12$ ve de la forma del mode, perquè els camps ja són eficaços. Sense aquest factor surten $${n(incident / Math.SQRT2, 0)}$ V/m.`,
        ),
        equation: tex`P^+ = \frac{|E_0^+|^2}{2 Z_{TE}}\,ab \;\Rightarrow\; |E_0^+| = \sqrt{\frac{2 Z_{TE} P^+}{ab}}`,
        result: tex`|E_0^+| = \sqrt{\frac{2 \times ${n(wave.zTe, 1)} \times ${n(powerW, 1)}}{${n(areaMm2, 0)}\cdot 10^{-6}}} = ${n(incident, 0)}\ \text{V/m}`,
        focus: 'power',
      },
      {
        id: 'largest',
        label: 'c)',
        question: t(
          'What is the largest rms field anywhere in the guide, in V/m?',
          'Quin és el camp eficaç més gran a qualsevol punt de la guia, en V/m?',
        ),
        check: numeric(largest, 0.02, 'V/m'),
        hint: t(
          'Find the points where the echo adds to the incident wave.',
          "Busca els punts on l'eco se suma a l'ona incident.",
        ),
        why: t(
          tex`A return loss of $${n(lossDb, 0)}$ dB is $|\rho| = 10^{-${n(lossDb, 0)}/20} = ${n(mag, 3)}$. Where the echo is in phase, the fields add to $${n(1 + mag, 3)}$ times the incident one, $${n(largest, 0)}$ V/m. This is the field that has to stay under the breakdown of air. Taking $10^{-${n(lossDb, 0)}/10} = ${n(mag ** 2, 3)}$ would use a ratio of powers on a field.`,
          tex`Unes pèrdues de retorn de $${n(lossDb, 0)}$ dB són $|\rho| = 10^{-${n(lossDb, 0)}/20} = ${n(mag, 3)}$. On l'eco està en fase els camps sumen $${n(1 + mag, 3)}$ vegades l'incident, $${n(largest, 0)}$ V/m. Aquest és el camp que ha de quedar per sota de la ruptura de l'aire. Agafar $10^{-${n(lossDb, 0)}/10} = ${n(mag ** 2, 3)}$ seria aplicar una relació de potències a un camp.`,
        ),
        equation: tex`|\rho| = 10^{-RL/20} \qquad |E|_{\max} = |E_0^+|\,(1 + |\rho|)`,
        result: tex`|E|_{\max} = ${n(incident, 0)} \times ${n(1 + mag, 3)} = ${n(largest, 0)}\ \text{V/m}`,
        focus: 'ratio',
      },
      {
        id: 'where',
        label: 'd)',
        question: t(
          'How far from the horn is the closest field maximum?',
          'A quina distància de la botzina és el màxim de camp més proper?',
        ),
        check: choice(
          [
            tex`$${n(maximumMm, 1)}$ mm`,
            tex`$${n(quarterMm, 1)}$ mm`,
            tex`$${n(minimumMm + 2 * quarterMm, 1)}$ mm`,
          ],
          1,
        ),
        hint: t(
          tex`A maximum and the next minimum are $\lambda_g/4$ apart.`,
          tex`Un màxim i el mínim següent estan separats $\lambda_g/4$.`,
        ),
        why: t(
          tex`The guide wavelength is $\lambda_g = ${n(4 * quarterMm, 1)}$ mm, so maxima sit $${n(quarterMm, 1)}$ mm on each side of a minimum. On the side of the horn that would be behind its mouth, because the minimum is only $${n(minimumMm, 0)}$ mm away. The closest one inside the guide is $${n(minimumMm, 0)} + ${n(quarterMm, 1)} = ${n(maximumMm, 1)}$ mm away. The next minimum is $${n(minimumMm + 2 * quarterMm, 1)}$ mm away.`,
          tex`La longitud d'ona a la guia és $\lambda_g = ${n(4 * quarterMm, 1)}$ mm, de manera que hi ha màxims a $${n(quarterMm, 1)}$ mm a cada costat d'un mínim. Cap a la botzina cauria més enllà de la seva boca, perquè el mínim és a només $${n(minimumMm, 0)}$ mm. El més proper dins de la guia és a $${n(minimumMm, 0)} + ${n(quarterMm, 1)} = ${n(maximumMm, 1)}$ mm. El mínim següent és a $${n(minimumMm + 2 * quarterMm, 1)}$ mm.`,
        ),
        equation: tex`d_{\max} = d_{\min} \pm \frac{\lambda_g}{4} \qquad \lambda_g = \frac{\lambda}{\sqrt{1 - (f_c/f)^2}}`,
        result: tex`d_{\max} = ${n(minimumMm, 0)} + ${n(quarterMm, 1)} = ${n(maximumMm, 1)}\ \text{mm}`,
        focus: 'shift',
      },
      {
        id: 'radiated',
        label: 'e)',
        question: t(
          'How much power does the horn radiate, in mW?',
          'Quanta potència radia la botzina, en mW?',
        ),
        check: numeric(radiatedMw, 0.02, 'mW'),
        hint: t(
          tex`The echo carries $10^{-RL/10}$ of the incident power.`,
          tex`L'eco porta $10^{-RL/10}$ de la potència incident.`,
        ),
        why: t(
          tex`The echo takes back $10^{-${n(lossDb / 10, 1)}} = ${n(mag ** 2, 3)}$ of the $${n(powerW * 1000, 0)}$ mW, and the horn has no losses, so the other $${n(radiatedMw, 0)}$ mW are radiated. To radiate the rest too, a thin iris in the guide can act as a susceptance in parallel, placed where the normalized conductance is $1$.`,
          tex`L'eco s'emporta $10^{-${n(lossDb / 10, 1)}} = ${n(mag ** 2, 3)}$ dels $${n(powerW * 1000, 0)}$ mW, i la botzina no té pèrdues, de manera que els altres $${n(radiatedMw, 0)}$ mW es radien. Per radiar també la resta, un diafragma prim dins de la guia pot fer de susceptància en paral·lel, posat on la conductància normalitzada és $1$.`,
        ),
        equation: tex`P_{rad} = P^+\left(1 - |\rho|^2\right) = P^+\left(1 - 10^{-RL/10}\right)`,
        result: tex`P_{rad} = ${n(powerW * 1000, 0)} \times ${n(1 - mag ** 2, 3)} = ${n(radiatedMw, 0)}\ \text{mW}`,
        focus: 'power',
      },
    ],
    visual: {
      kind: 'slotted-line',
      title: t('The field up to the horn', 'El camp fins a la botzina'),
      aMm,
      bMm,
      epsilonR: 1,
      frequencyGhz: fGhz,
      shiftMm: minimumMm,
      roe: (1 + mag) / (1 - mag),
      eMax: largest,
    },
  }
}

export const guideDrills: readonly ((locale: Locale) => Drill)[] = [
  guideModes,
  slottedLoad,
  guidePower,
]
