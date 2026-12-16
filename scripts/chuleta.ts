/**
 * Builds the printable cheat sheet for the antenna control.
 *
 *   node scripts/chuleta.ts [pdf path]
 *
 * Writes `chuleta-control5-rp.html` at the repo root (self-contained: KaTeX
 * is rendered here and its CSS and fonts are inlined) and prints it to PDF
 * with Chromium. Every number in a worked example is computed by
 * `src/domain/antennas/`; none is typed by hand.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import katex from 'katex'
import { chromium } from 'playwright'
import * as prettier from 'prettier'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// The domain modules import each other through the `@/` alias of the app.
registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier.startsWith('@/')
        ? pathToFileURL(join(root, 'src', specifier.slice(2))).href
        : specifier,
      context,
    )
  },
})

const { fromDb, toDb, wattsToDbm, dbmToWatts } =
  await import('@/domain/antennas/decibels.ts')
const link = await import('@/domain/antennas/link.ts')
const noise = await import('@/domain/antennas/noise.ts')
const patterns = await import('@/domain/antennas/patterns.ts')
const polarization = await import('@/domain/antennas/polarization.ts')
const { abs, abs2, complex } = await import('@/domain/lines/complex.ts')
const { reflectionFromImpedance } = await import('@/domain/lines/sinusoidal.ts')

/* ------------------------------- helpers ---------------------------------- */

const tex = String.raw

/** A number for TeX with a decimal comma. */
const n = (value: number, decimals: number): string =>
  value.toFixed(decimals).replace('.', '{,}')

/** Inline math. */
const m = (latex: string): string =>
  katex.renderToString(latex, { throwOnError: true, strict: 'error' })

/** Inline math at display size, for the formula column. */
const M = (latex: string): string => m(tex`\displaystyle ${latex}`)

const row = (formula: string, note: string): string =>
  `<div class="row"><div class="f">${M(formula)}</div><div class="n">${note}</div></div>`

const example = (body: string, ref: string): string =>
  `<div class="ex"><div><b>Ex.</b> ${body}</div><div class="ref">${ref}</div></div>`

const block = (title: string, ...items: string[]): string =>
  `<section><h2>${title}</h2>${items.join('')}</section>`

/* ------------------------- numbers from the engine ------------------------ */

const RAD = Math.PI / 180

// Pattern and directivity.
const dPlanes = patterns.directivityFromBeamwidths(90, 90)
const dCos = patterns.cosPowerDirectivity(1)
const beamCos = patterns.cosPowerBeamwidthDeg(1)
const squareDegrees = patterns.beamArea(1, 1).directivity
const horn = patterns.beamArea(28.5, 41)
const hornArea = link.effectiveArea(horn.directivity, 10.5e9)
const rRad = 37 * 0.75
const dField = patterns.directivityFromField(120, rRad)

// Transmitter: June 2017, the antenna on a 75 Ω line.
const rho = reflectionFromImpedance(complex(37, 75), 75)
const pRad = 30 * (1 - abs2(rho)) * 0.75
const thetaDeg = link.thetaFromElevationDeg(25)
const tToward = patterns.cutValue('half-wave-dipole', thetaDeg)
const dTx = fromDb(12)
const field = link.fieldAtDistance(pRad, dTx, tToward, 10e3)

// Transmitter backwards: January 2017, the aircraft.
const planeR = Math.hypot(10e3, 1200)
const planeAngle = Math.atan2(1200, 10e3) / RAD
const planeD = 1.75 * Math.cos(planeAngle * RAD) ** 4
const planeRho = link.reflectionMagnitude(70, 50)
const planeDensity = link.powerDensityFromField(2e-3)
const planePmax =
  link.radiatedPowerFromDensity(planeDensity, planeD, planeR) /
  ((1 - planeRho ** 2) * 0.85)

// Receiver: January 2017, Moon to Earth.
const moonDensity = link.powerDensity(2, fromDb(10), 381_000e3)
const moonArea = 1e-14 / moonDensity

// Radar: June 2017.
const radarRange = link.radarRange(
  fromDb(59.5),
  fromDb(32.8),
  2.7e9,
  1.5,
  dbmToWatts(-100),
)

// Noise: June 2017, lossy antenna, line and receiver.
const rxArea = link.effectiveArea(fromDb(25), 10e9)
const rxDensity = link.powerDensityFromField(562.3e-6)
const rxSignal = rxDensity * rxArea
const chain = noise.noiseChain({
  antennaTemperatureK: 200,
  stages: [
    { id: 'antenna', kind: 'antenna-loss', efficiency: 0.85, physicalK: 300 },
    { id: 'line', kind: 'line', lossDb: 4, physicalK: 300 },
    { id: 'rx', kind: 'amplifier', gainDb: 30, figureDb: 2 },
  ],
  bandwidthHz: 5e6,
  signalW: rxSignal,
})
const referred = chain.rows.map((r) => r.referredK)
const noiseIn = noise.noisePower(chain.systemK, 5e6)
const snr = rxSignal / noiseIn
const halfLoss = noise.lineLossForReceiverShare(
  0.5,
  0.85,
  300,
  300,
  noise.figureTemperature(2),
)

// Noise: June 2026, the preamplifier in front.
const dish = noise.noiseChain({
  antennaTemperatureK: 60,
  stages: [
    { id: 'antenna', kind: 'antenna-loss', efficiency: 0.85, physicalK: 300 },
    { id: 'preamp', kind: 'amplifier', gainDb: 50, figureDb: 0.3 },
    { id: 'cable', kind: 'line', lossDb: 10, physicalK: 300 },
    { id: 'amp', kind: 'amplifier', gainDb: 30, figureDb: 3 },
  ],
  bandwidthHz: null,
  signalW: null,
})
const dishK = dish.rows.map((r) => r.referredK)
const dishLoss = toDb(noise.signalToNoiseLoss(dish, 'preamp', 'amp'))

// Noise: January 2017, the signal needed for S/N = 30 dB.
const hf = noise.noiseChain({
  antennaTemperatureK: 100,
  stages: [
    { id: 'line', kind: 'line', lossDb: 0.8, physicalK: 300 },
    { id: 'rx', kind: 'amplifier', gainDb: 0, figureDb: 10 },
  ],
  bandwidthHz: 10e3,
  signalW: null,
})
const hfK = hf.rows.map((r) => r.referredK)
const hfSignal = noise.noisePower(hf.systemK, 10e3) * fromDb(30)

const at = (values: readonly number[], i: number): number => {
  const value = values[i]
  if (value === undefined) {
    throw new Error(`no value ${i}`)
  }
  return value
}

/* --------------------------------- page 1 --------------------------------- */

const conventions = block(
  'Abans de res',
  row(
    tex`\wp = \frac{|E|^2}{120\pi}\ \ \text{W/m}^2`,
    `camps i corrents en valor <b>eficaç</b>: cap factor ${m(tex`\tfrac12`)}`,
  ),
  row(
    tex`x = 10^{\,x_{\text{dB}}/10} \qquad \text{dBm} = \text{dBW} + 30`,
    `dins les fórmules, ${m('D, G, F, L')} sempre en lineal`,
  ),
  row(
    tex`\theta = 90^\circ - \alpha_{\text{elev}}`,
    `${m(tex`\theta`)} es compta des de l'eix ${m('z')}; l'elevació, des del pla XY`,
  ),
  row(
    tex`\lambda = \frac{c}{f} \qquad c = 3\cdot10^{8}\ \text{m/s}`,
    `10 GHz són 3 cm`,
  ),
)

const pattern = block(
  'Diagrama de radiació',
  row(
    tex`t(\theta,\phi) = \frac{\wp(\theta,\phi)}{\wp_{\max}} = \frac{|E(\theta,\phi)|^2}{|E_{\max}|^2}`,
    `en potència, entre 0 i 1`,
  ),
  row(
    tex`\text{XY: } \theta = 90^\circ \qquad \text{XZ: } \phi = 0 \qquad \text{YZ: } \phi = 90^\circ`,
    `tall en un pla: fixa un angle i mou l'altre`,
  ),
  row(
    tex`t = ${n(0.5, 1)} \ \text{a cada costat del màxim} \;\Rightarrow\; \Delta\theta_{-3\,\text{dB}}`,
    `en camp és ${m(tex`|E|/|E_{\max}| = ${n(Math.SQRT1_2, 3)}`)}. Si no s'aïlla, tanteja`,
  ),
  row(
    tex`\text{pla E: conté } \hat r_{\max} \text{ i } \vec E \qquad \text{pla H: conté } \hat r_{\max} \text{ i } \vec H`,
    `primer troba la direcció del màxim`,
  ),
  example(
    `${m(tex`\vec E = E_0 \sin\theta\,\sin\phi\ \hat\theta`)}, ${m(tex`0 \le \phi \le \pi`)}: màxim a ${m('+y')}, on ${m(tex`\hat\theta = -\hat z`)}. Pla E = ZY, pla H = XY. ${m(tex`\sin^2\theta = ${n(0.5, 1)} \Rightarrow \theta = 45^\circ, 135^\circ`)}, i ${m(tex`\Delta\theta_E = \Delta\theta_H = 90^\circ`)}.`,
    'final gener 2017',
  ),
)

const directivity = block(
  'Directivitat i guany',
  row(
    tex`D = \frac{\wp_{\max}}{P_r/4\pi r^2} = \frac{4\pi}{\Omega_{eq}} \qquad \Omega_{eq} = \iint t\,\sin\theta\,d\theta\,d\phi`,
    `quantes vegades més que una font isòtropa`,
  ),
  row(
    tex`D(\theta,\phi) = D\,t(\theta,\phi)`,
    `fora del màxim, la directivitat baixa amb ${m('t')}`,
  ),
  row(
    tex`D \approx \frac{4\pi}{\Delta\theta_E\,\Delta\theta_H}\ \ (\text{rad}) = \frac{${n(squareDegrees, 0).replace(/(\d)(\d{3})$/, tex`$1\,$2`)}}{\Delta\theta_E^\circ\,\Delta\theta_H^\circ}`,
    `amb els amples a ${m(tex`-3`)} dB dels dos plans`,
  ),
  row(
    tex`|E_{\max}| = \frac{K\,I}{r} \;\Rightarrow\; D = \frac{K^2}{30\,R_r} \qquad R_r = \eta_\ell\,R_e`,
    `exacta, a partir del camp i de la resistència de radiació`,
  ),
  row(
    tex`t = \cos^n\theta \ (z > 0) \;\Rightarrow\; D = 2\,(n + 1)`,
    `un sol lòbul cap a ${m('z')}`,
  ),
  row(
    tex`G = \eta_\ell\,D`,
    `${m(tex`\eta_\ell`)}: eficiència de pèrdues òhmiques`,
  ),
  example(
    `${m(tex`t = \cos\theta`)}: ${m(tex`\Delta\theta = ${n(beamCos, 0)}^\circ`)}, ${m(tex`D = ${n(dCos, 0)}`)} (${m(tex`${n(toDb(dCos), 1)}`)} dB), i amb ${m(tex`\eta_\ell = ${n(0.85, 2)}`)}, ${m(tex`G = ${n(patterns.gain(dCos, 0.85), 1)}`)}.`,
    'col·lecció',
  ),
  example(
    `${m(tex`|E_{\max}| = 120\,I/r`)}, ${m(tex`Z_e = 37 + j75\ \Omega`)}, ${m(tex`\eta_\ell = ${n(0.75, 2)}`)}: ${m(tex`R_r = ${n(rRad, 2)}\ \Omega`)}, ${m(tex`D = 120^2/(30 \times ${n(rRad, 2)}) = ${n(dField, 1)}`)}, ${m(tex`${n(toDb(dField), 1)}`)} dB.`,
    'final juny 2017',
  ),
  example(
    `Dos plans amb ${m(tex`90^\circ`)}: ${m(tex`D \approx 16/\pi = ${n(dPlanes, 2)}`)}, ${m(tex`${n(toDb(dPlanes), 1)}`)} dB. Botzina amb ${m(tex`${n(28.5, 1)}^\circ \times 41^\circ`)}: ${m(tex`D \approx ${n(horn.directivity, 1)}`)}, ${m(tex`${n(horn.directivityDb, 1)}`)} dB.`,
    'final gener 2017, pràctica 5',
  ),
)

const transmitter = block(
  'Transmissor: del generador al camp',
  row(
    tex`|\rho| = \left|\frac{Z_e - Z_0}{Z_e + Z_0}\right| \qquad |\rho|^2 = 10^{-RL/10}`,
    `${m('RL')}: pèrdua de retorn en dB, ${m(tex`RL = -20\log|\rho|`)}`,
  ),
  row(
    tex`P_r = P_{\max}\,(1 - |\rho|^2)\,\eta_\ell`,
    `${m(tex`P_{\max}`)}: potència disponible, amb ${m('R_g = Z_0')}`,
  ),
  row(
    tex`\wp = \frac{P_r\,D\,t(\theta,\phi)}{4\pi r^2} \qquad \text{PIRE} = P_r\,D`,
    `la densitat cau com ${m('1/r^2')}`,
  ),
  row(
    tex`|E| = \frac{\sqrt{30\,P_r\,D\,t(\theta,\phi)}}{r}`,
    `eficaç; el camp cau com ${m('1/r')}`,
  ),
  example(
    `${m(tex`P_{\max} = 30`)} W, ${m(tex`Z_0 = 75\ \Omega`)}, ${m(tex`Z_e = 37 + j75\ \Omega`)}, ${m(tex`\eta_\ell = ${n(0.75, 2)}`)}: ${m(tex`|\rho| = ${n(abs(rho), 3)}`)}, ${m(tex`P_r = 30 \times ${n(1 - abs2(rho), 3)} \times ${n(0.75, 2)} = ${n(pRad, 2)}`)} W. Elevació ${m(tex`25^\circ`)}: ${m(tex`\theta = ${n(thetaDeg, 0)}^\circ`)}, ${m(tex`t = ${n(tToward, 3)}`)}. Amb ${m(tex`D = 12\ \text{dB} = ${n(dTx, 2)}`)} a 10 km, ${m(tex`|E| = ${n(field * 1e3, 2)}`)} mV/m.`,
    'final juny 2017',
  ),
  example(
    `Al revés. Avió a ${m(tex`h = ${n(1.2, 1)}`)} km i ${m(tex`d = 10`)} km amb ${m(tex`|E| = 2`)} mV/m, ${m(tex`D = ${n(1.75, 2)}\cos^4\theta`)} des de l'horitzontal, ${m(tex`R_e = 70\ \Omega`)} sobre ${m(tex`50\ \Omega`)}, ${m(tex`\eta_\ell = ${n(0.85, 2)}`)}: ${m(tex`r = ${n(planeR / 1e3, 2)}`)} km, ${m(tex`\theta = ${n(planeAngle, 1)}^\circ`)}, ${m(tex`D(\theta) = ${n(planeD, 2)}`)}, ${m(tex`\wp = ${n(planeDensity * 1e9, 1)}\ \text{nW/m}^2`)}, ${m(tex`P_{\max} = \dfrac{4\pi r^2\,\wp}{(1 - |\rho|^2)\,\eta_\ell\,D(\theta)} = ${n(planePmax, 1)}`)} W.`,
    'final gener 2017',
  ),
)

/* --------------------------------- page 2 --------------------------------- */

const receiver = block(
  'Receptor: del camp a la potència',
  row(
    tex`A_{ef} = \frac{\lambda^2}{4\pi}\,D`,
    `amb ${m('D')}; les pèrdues van a part`,
  ),
  row(
    tex`P_L = \wp\,A_{ef}\;C_p\;\eta_\ell\;(1 - |\rho|^2)`,
    `captada, polarització, pèrdues, desadaptació`,
  ),
  row(
    tex`P_L = \frac{P_r\,D_T}{4\pi r^2}\,A_{ef,R}`,
    `equació de transmissió amb antenes ideals`,
  ),
  row(
    tex`C_p = \cos^2\alpha`,
    `dues lineals girades ${m(tex`\alpha`)}; a ${m(tex`90^\circ`)}, zero. Circular amb lineal: ${m(tex`-3`)} dB`,
  ),
  row(
    tex`V_1 - V_2 = \kappa\,10\log\frac{P_1}{P_2} \qquad \kappa = ${n(31.7, 1)}\ \text{mV/dB}`,
    `detector de la pràctica, vàlid de ${m(tex`${n(polarization.DETECTOR_RANGE_MV.min / 1000, 1)}`)} a ${m(tex`${n(polarization.DETECTOR_RANGE_MV.max / 1000, 1)}`)} V`,
  ),
  example(
    `Lluna a Terra: ${m(tex`P_r = 2`)} W, ${m(tex`D_T = 10`)} dB, ${m(tex`r = 381\,000`)} km, ${m(tex`P_L = 10^{-14}`)} W. ${m(tex`\wp = ${n(moonDensity * 1e17, 2)}\cdot10^{-17}\ \text{W/m}^2`)}, ${m(tex`A_{ef} = P_L/\wp = ${n(moonArea, 0)}\ \text{m}^2`)}.`,
    'final gener 2017',
  ),
  example(
    `${m(tex`|E| = ${n(562.3, 1)}\ \mu\text{V/m}`)}: ${m(tex`\wp = ${n(rxDensity * 1e9, 3)}\ \text{nW/m}^2`)}. ${m(tex`D = 25`)} dB a 10 GHz: ${m(tex`A_{ef} = ${n(rxArea * 1e4, 0)}\ \text{cm}^2`)}. ${m(tex`\wp\,A_{ef} = ${n(rxSignal * 1e12, 1)}`)} pW. Botzina de la pràctica a ${m(tex`${n(10.5, 1)}`)} GHz: ${m(tex`A_{ef} = ${n(hornArea * 1e4, 1)}\ \text{cm}^2`)}.`,
    'final juny 2017, pràctica 5',
  ),
)

const radar = block(
  'Radar monoestàtic',
  row(
    tex`S = \frac{P_r\,D^2\,\lambda^2\,\sigma}{(4\pi)^3\,r^4} \qquad r_{\max} = \sqrt[4]{\frac{P_r\,D^2\,\lambda^2\,\sigma}{(4\pi)^3\,S_{\min}}}`,
    `${m(tex`\sigma`)}: secció recta del blanc, en ${m(tex`\text{m}^2`)}`,
  ),
  example(
    `${m(tex`P_r = ${n(59.5, 1)}`)} dBW, ${m(tex`D = ${n(32.8, 1)}`)} dB, ${m(tex`f = ${n(2.7, 1)}`)} GHz, ${m(tex`\sigma = ${n(1.5, 1)}\ \text{m}^2`)}, ${m(tex`S_{\min} = -100\ \text{dBm} = -130\ \text{dBW}`)}: ${m(tex`\lambda = ${n(link.wavelength(2.7e9) * 100, 1)}`)} cm, ${m(tex`r_{\max} = ${n(radarRange / 1e3, 1)}`)} km.`,
    'final juny 2017',
  ),
)

const noiseBlock = block(
  'Soroll',
  row(
    tex`N = k\,T\,B \qquad k = ${n(noise.BOLTZMANN * 1e23, 2)}\cdot10^{-23}\ \text{J/K} \qquad T_0 = ${n(noise.T0, 0)}\ \text{K}`,
    `${m('B')}: ample de banda de soroll, en Hz`,
  ),
  row(
    tex`T_{eq} = T_0\,(F - 1)`,
    `receptor o amplificador de factor de soroll ${m('F')}`,
  ),
  row(
    tex`T_{eq} = T_f\,(L - 1)`,
    `línia o atenuador a temperatura física ${m('T_f')}`,
  ),
  row(
    tex`T_{eq} = T_f\left(\frac{1}{\eta_\ell} - 1\right)`,
    `pèrdues de l'antena: una pèrdua ${m(tex`L = 1/\eta_\ell`)}`,
  ),
  row(
    tex`T_{eqs} = T_1 + \frac{T_2}{G_1} + \frac{T_3}{G_1 G_2} + \dots`,
    `tot portat a l'antena ideal. Una pèrdua és un guany ${m('1/L')}`,
  ),
  row(
    tex`T_{eqs} = T_f\left(\frac{1}{\eta_\ell} - 1\right) + \frac{T_f\,(L - 1)}{\eta_\ell} + \frac{T_0\,(F - 1)\,L}{\eta_\ell}`,
    `antena amb pèrdues, línia i receptor`,
  ),
  row(
    tex`\frac{S}{N} = \frac{\wp\,A_{ef}}{k\,(T_a + T_{eqs})\,B}`,
    `senyal i soroll al mateix punt: aquí, sense ${m(tex`\eta_\ell`)} ni ${m('1/L')}`,
  ),
  row(
    tex`S_0 = \wp\,A_{ef}\,\eta_\ell\,\frac{1}{L}\,G \qquad N_0 = k\,(T_a + T_{eqs})\,B\,\eta_\ell\,\frac{1}{L}\,G`,
    `a la sortida, tots dos passen per la cadena real`,
  ),
  row(
    tex`T = \eta_\ell\,T_a + (1 - \eta_\ell)\,T_f`,
    `el que es veu als borns d'una antena amb pèrdues`,
  ),
  example(
    `${m(tex`\eta_\ell = ${n(0.85, 2)}`)}, ${m(tex`L = 4`)} dB, ${m(tex`F = 2`)} dB, ${m(tex`T_f = 300`)} K: ${m(tex`T_{eqs} = ${n(at(referred, 0), 1)} + ${n(at(referred, 1), 1)} + ${n(at(referred, 2), 1)} = ${n(chain.equivalentK, 1)}`)} K. Amb ${m(tex`T_a = 200`)} K i ${m(tex`B = 5`)} MHz, ${m(tex`N = ${n(noiseIn * 1e15, 1)}`)} fW. Senyal ${m(tex`\wp\,A_{ef} = ${n(rxSignal * 1e12, 1)}`)} pW: ${m(tex`S/N = ${n(snr, 0)}`)}, ${m(tex`${n(toDb(snr), 1)}`)} dB. Amb ${m(tex`G = 30`)} dB, ${m(tex`S_0 = ${n(wattsToDbm(rxSignal * chain.totalGain), 1)}`)} dBm.`,
    'final juny 2017',
  ),
  example(
    `Receptor al 50 % de ${m(tex`T_{eqs}`)}: ${m(tex`L = \dfrac{T_f\,\eta_\ell}{T_f - T_0\,(F - 1)} = ${n(halfLoss, 3)}`)}, ${m(tex`${n(toDb(halfLoss), 2)}`)} dB.`,
    'final juny 2017',
  ),
  example(
    `Preamplificador de 50 dB al davant, després cable de 10 dB i amplificador: ${m(tex`${n(at(dishK, 0), 2)} + ${n(at(dishK, 1), 2)} + ${n(at(dishK, 2), 3)} + ${n(at(dishK, 3), 3)} = ${n(dish.equivalentK, 2)}`)} K. El cable i el segon amplificador només costen ${m(tex`${n(dishLoss, 3)}`)} dB de ${m('S/N')}.`,
    'final juny 2026',
  ),
  example(
    `Quin senyal cal? Antena ideal, ${m(tex`L = ${n(0.8, 1)}`)} dB a 300 K, ${m(tex`F = 10`)} dB, ${m(tex`T_a = 100`)} K, ${m(tex`B = 10`)} kHz, ${m(tex`S/N = 30`)} dB: ${m(tex`100 + ${n(at(hfK, 0), 1)} + ${n(at(hfK, 1), 0)} = ${n(hf.systemK, 0)}`)} K, ${m(tex`S_i = 1000\,k\,T\,B = ${n(hfSignal * 1e12, 3)}`)} pW.`,
    'final gener 2017',
  ),
)

const trap = (text: string): string => `<li>${text}</li>`

const traps = `<section class="traps"><h2>Paranys</h2><ul>${[
  trap(
    `${m(tex`-3`)} dB al diagrama és ${m(tex`t = ${n(0.5, 1)}`)}. El camp baixa en ${m(tex`\sqrt{${n(0.5, 1)}}`)}.`,
  ),
  trap(`${m(tex`4\pi/(\Delta\theta_E\,\Delta\theta_H)`)} va amb radians.`),
  trap(
    `Elevació ${m(tex`\alpha`)} sobre XY: ${m(tex`\theta = 90^\circ - \alpha`)}.`,
  ),
  trap(
    `${m('T_0')} només va amb ${m('F')}. Cada pèrdua fa servir la seva temperatura física.`,
  ),
  trap(
    `Portar soroll cap a l'antena: divideix pel guany del davant. Una pèrdua al davant el fa créixer.`,
  ),
  trap(
    `${m('A_{ef}')} es calcula amb ${m('D')}. ${m(tex`\eta_\ell`)} s'aplica una sola vegada.`,
  ),
  trap(`dBW i dBm barrejats: passa-ho tot a watts.`),
  trap(`Graus Celsius a kelvin abans de qualsevol fórmula de soroll.`),
].join('')}</ul></section>`

/* ---------------------------------- page ---------------------------------- */

const katexDir = join(root, 'node_modules', 'katex', 'dist')
const katexCss = readFileSync(join(katexDir, 'katex.min.css'), 'utf8').replace(
  /src:url\(fonts\/([\w-]+)\.woff2\) format\("woff2"\)(?:,url\([^)]*\) format\("[a-z0-9]+"\))*/g,
  (_all, name: string) => {
    const font = readFileSync(join(katexDir, 'fonts', `${name}.woff2`))
    return `src:url(data:font/woff2;base64,${font.toString('base64')}) format("woff2")`
  },
)

const css = `
@page { size: A4; margin: 9mm 11mm; }
* { box-sizing: border-box; }
html { font: 9.4pt/1.25 "Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif; color: #111; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; }
.katex { font-size: 1.04em; }
header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1pt solid #111; padding-bottom: 1mm; margin-bottom: 2mm; }
header h1 { font-size: 13pt; margin: 0; }
header span { font-size: 8pt; color: #555; }
section { margin-bottom: 2.4mm; }
h2 { font-size: 10.4pt; margin: 0 0 0.6mm; padding-bottom: 0.4mm; border-bottom: 0.5pt solid #999; break-after: avoid; }
.row { display: grid; grid-template-columns: 52% 1fr; column-gap: 5mm; align-items: center; min-height: 6.4mm; padding: 0.35mm 0; break-inside: avoid; }
.row .n { font-size: 8.6pt; color: #333; }
.ex { display: grid; grid-template-columns: 1fr auto; column-gap: 4mm; align-items: start; background: #f0f0f0; border: 0.5pt solid #c4c4c4; border-radius: 1.2mm; padding: 0.9mm 1.8mm; margin: 0.9mm 0; font-size: 8.7pt; line-height: 1.45; break-inside: avoid; }
.ex .ref { font-size: 7.5pt; color: #6b6b6b; white-space: nowrap; padding-top: 0.3mm; }
.traps ul { margin: 0.6mm 0 0; padding-left: 4.5mm; columns: 2; column-gap: 8mm; font-size: 8.7pt; line-height: 1.4; }
.traps li { break-inside: avoid; margin-bottom: 0.5mm; }
.page { break-after: page; }
.page:last-child { break-after: auto; }
@media screen { body { max-width: 188mm; margin: 8mm auto; } .page { margin-bottom: 12mm; } }
`

const head = (side: string): string =>
  `<header><h1>Antenes: diagrama, directivitat, enllaç i soroll</h1><span>Xuleta del Control 5, cara ${side}</span></header>`

const html = `<!doctype html>
<html lang="ca">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Xuleta del Control 5: antenes</title>
<style>${katexCss}</style>
<style>${css}</style>
</head>
<body>
<div class="page">${head('1')}${conventions}${pattern}${directivity}${transmitter}</div>
<div class="page">${head('2')}${receiver}${radar}${noiseBlock}${traps}</div>
</body>
</html>
`

for (const banned of [/[—–―‒“”‘’«»]/, /NaN|undefined|Infinity/]) {
  const text = html.replaceAll(/<style>[\s\S]*?<\/style>/g, '')
  if (banned.test(text)) {
    throw new Error(`banned text in the sheet: ${banned}`)
  }
}

const htmlPath = join(root, 'chuleta-control5-rp.html')
// Formatted with the repo's own settings so `prettier --check .` stays clean.
writeFileSync(
  htmlPath,
  await prettier.format(html, {
    ...(await prettier.resolveConfig(htmlPath)),
    filepath: htmlPath,
  }),
)

const pdfPath =
  process.argv[2] ?? '/var/tmp/uni-exam-prep-qa/chuleta-control5-rp.pdf'
const cached = join(
  homedir(),
  '.cache/ms-playwright/chromium-1208/chrome-linux64/chrome',
)
const bundled = chromium.executablePath()
const executablePath = existsSync(bundled)
  ? bundled
  : (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
    (existsSync(cached) ? cached : undefined))
const browser = await chromium.launch(
  executablePath === undefined ? {} : { executablePath },
)
try {
  const page = await browser.newPage()
  await page.goto(pathToFileURL(htmlPath).href)
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  await page.pdf({
    path: pdfPath,
    preferCSSPageSize: true,
    printBackground: true,
  })
} finally {
  await browser.close()
}
console.log(`${htmlPath}\n${pdfPath}`)
