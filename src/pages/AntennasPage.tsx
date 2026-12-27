import { BeamAreaFigure } from '@/components/drill/figures/BeamAreaFigure.tsx'
import { LinkLadderFigure } from '@/components/drill/figures/LinkLadderFigure.tsx'
import { NoiseChainFigure } from '@/components/drill/figures/NoiseChainFigure.tsx'
import { PatternCutFigure } from '@/components/drill/figures/PatternCutFigure.tsx'
import { PolarizationFigure } from '@/components/drill/figures/PolarizationFigure.tsx'
import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { ArrayFigure } from '@/components/figures/ArrayFigure.tsx'
import { EnglishFigures } from '@/components/figures/EnglishFigures.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import type { TocItem } from '@/components/LessonToc.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'The question' },
  { id: 'pattern', title: 'Where it radiates' },
  { id: 'directivity', title: 'How much it concentrates' },
  { id: 'predict', title: 'Twice the distance' },
  { id: 'link', title: 'From one antenna to the other' },
  { id: 'polarization', title: 'Polarization' },
  { id: 'noise', title: 'Noise' },
  { id: 'swap', title: 'Cable or amplifier first' },
  { id: 'radar', title: 'Radar' },
  { id: 'arrays', title: 'Arrays' },
  { id: 'final', title: 'In the final' },
]

function AntennasPage() {
  return (
    <LessonLayout
      eyebrow="Unit 06 / Antennas and noise"
      title="Out of the guide and into the noise"
      lead={tex`The wave has left the metal. It thins out over kilometres until an antenna catches a trillionth of a watt. Is that enough? Follow the power out, then follow the noise in.`}
      toc={toc}
    >
      <EnglishFigures>
        <ProseSection id="pattern" title="Where it radiates">
          <P>{tex`The drawing is a half-wave dipole cut by two planes. The distance from the centre to the curve is $t$, the power density in that direction divided by the largest one. Drag around the curve and look for the two directions where $t$ has fallen to one half. The angle between them is the $-3$ dB beamwidth.`}</P>
        </ProseSection>
        <div className="mt-6">
          <PatternCutFigure
            visual={{
              kind: 'pattern-cut',
              title: 'A half-wave dipole in its two main planes',
              cuts: [
                {
                  id: 'e',
                  label: 'E plane, YZ',
                  shape: 'half-wave-dipole',
                  angleSymbol: 'θ',
                  zeroAxis: 'z',
                  quarterAxis: 'y',
                  formula: tex`t(\theta) = \left[\frac{\cos(\frac{\pi}{2}\cos\theta)}{\sin\theta}\right]^2`,
                },
                {
                  id: 'h',
                  label: 'H plane, XY',
                  shape: 'uniform',
                  angleSymbol: 'φ',
                  zeroAxis: 'x',
                  quarterAxis: 'y',
                  formula: tex`t(\phi) = 1`,
                },
              ],
              cut: 0,
              n: 1,
              probeDeg: 60,
              showDirectivity: false,
            }}
          />
        </div>
        <ProseSection id="planes" title="Two planes describe the beam">
          <P>{tex`Both planes contain the direction of the maximum. The E plane also contains the electric field and the H plane the magnetic field. The dipole lies along $z$, so its field at the maximum points along $z$ and any plane that contains the wire is an E plane.`}</P>
          <P>{tex`If the statement gives a field pattern, square it before you look for one half. A field at $0.707$ of the maximum is the same edge as a density at $0.5$.`}</P>
          <EquationReveal
            sentence={tex`The pattern compares each direction with the best one, at the same distance.`}
            equation={tex`t(\theta,\phi) = \frac{\wp(\theta,\phi)}{\wp_{\max}} = \left|\frac{E(\theta,\phi)}{E_{\max}}\right|^2 \qquad \wp = \frac{|E|_{ef}^2}{120\pi}`}
          />
        </ProseSection>

        <ProseSection id="directivity" title="How much it concentrates">
          <P>{tex`The square below is every direction of space, $4\pi$ steradians. The patch is a beam. An isotropic antenna would spread its power over the whole square, and this one keeps it in the patch. Directivity is how many patches fill the square.`}</P>
        </ProseSection>
        <div className="mt-6">
          <BeamAreaFigure
            visual={{
              kind: 'beam-area',
              title: 'A beam as a part of the sphere',
              widthADeg: 14,
              widthBDeg: 22,
              labelA: 'E-plane beamwidth',
              labelB: 'H-plane beamwidth',
              frequencyHz: 8e9,
            }}
          />
        </div>
        <ProseSection id="area" title="The same number, in square metres">
          <P>{tex`Turn the antenna around and use it to receive. It now behaves like an opening that catches the power falling on it. The size of that opening is $\lambda^2D/(4\pi)$, whatever the antenna is made of. For the same directivity, half the frequency means four times the area.`}</P>
          <P>{tex`The product of two beamwidths is an approximation for a single narrow beam. If the pattern is given as a formula, integrate it. Gain also counts what the antenna turns into heat, $G = \eta_\ell D$.`}</P>
          <EquationReveal
            sentence={tex`Compare the density at the maximum with the one an isotropic antenna would give for the same radiated power.`}
            equation={tex`D = \frac{4\pi r^2\,\wp_{\max}}{P_{rad}} = \frac{4\pi}{\iint t\,d\Omega} \approx \frac{4\pi}{\Delta\theta\,\Delta\phi} \qquad A_{ef} = \frac{\lambda^2}{4\pi}D \qquad \eta_\ell = \frac{R_{rad}}{R_{rad} + R_\Omega}`}
          />
        </ProseSection>

        <PredictionPrompt
          id="predict"
          eyebrow="Predict before checking"
          question={tex`You double the distance between two antennas. How much does the received power drop?`}
          options={['3 dB', '6 dB', '12 dB']}
          correct={1}
          explanation={tex`The same power now crosses a sphere of twice the radius and four times the area. A quarter of the density is $6$ dB less, and the field is halved. In a radar the echo has to come back as well, and the drop is $12$ dB.`}
        />

        <ProseSection id="link" title="From one antenna to the other">
          <P>{tex`Each rung is one factor. The transmitting antenna loses a little in the mismatch and in heat, and concentrates the rest. The distance spreads it over a sphere. The receiving antenna catches an area of it and loses its own share. Move the distance and see which rungs follow.`}</P>
        </ProseSection>
        <div className="mt-6">
          <LinkLadderFigure
            visual={{
              kind: 'link-ladder',
              title: 'Two watts across twenty-five kilometres',
              link: {
                source: {
                  kind: 'generator',
                  pAvailableW: 2,
                  returnLossDb: 12,
                  efficiency: 0.92,
                  directivityDb: 16,
                },
                patternDb: 0,
                distanceM: 25e3,
                polarizationDeg: 0,
                receiver: {
                  aperture: {
                    kind: 'directivity',
                    db: 24,
                    frequencyHz: 3.5e9,
                  },
                  efficiency: 0.9,
                  returnLossDb: 15,
                },
              },
              sliders: ['distanceM', 'patternDb', 'polarizationDeg'],
            }}
          />
        </div>
        <ProseSection id="budget" title="One equation, read in pieces">
          <P>{tex`The transmission equation on the sheet is this ladder in one line. In an exam it is safer to stop at the density. It answers questions about the field, it needs nothing from the receiver, and from there the received power is one more product.`}</P>
          <EquationReveal
            sentence={tex`Density at the receiver, times the effective area, times the losses of the receiving end.`}
            equation={tex`\wp = \frac{P_{rad}\,D_T}{4\pi r^2} \qquad |E|_{ef} = \sqrt{120\pi\,\wp} = \frac{\sqrt{30\,P_{rad}D_T}}{r} \qquad P_L = P_{rad}\,D_T\,D_R\left(\frac{\lambda}{4\pi r}\right)^2\eta_\ell\,C_d\,C_p`}
          />
        </ProseSection>

        <ProseSection id="polarization" title="Polarization">
          <P>{tex`Look along the line that joins the antennas and turn one of them. It only feels the part of the field that points along its wires, $E\cos\alpha$, and the power goes with the square. At $45^\circ$ half the power is lost and at $90^\circ$ all of it.`}</P>
        </ProseSection>
        <div className="mt-6">
          <PolarizationFigure
            visual={{
              kind: 'polarization',
              title: 'Two linear antennas face to face',
              alphaDeg: 35,
              vMaxMv: 1800,
              kappaMvPerDb: 40,
            }}
          />
        </div>
        <ProseSection id="circular" title="When the field turns">
          <P>{tex`Two components at right angles, equal in size and a quarter of a period apart, make a field that turns without changing length. That is circular polarization. A linear antenna catches half of it at any angle, $C_p = 1/2$. A circular antenna catches all of a wave that turns its own way and nothing of the opposite one. With other sizes or phases the tip draws an ellipse.`}</P>
          <EquationReveal
            sentence={tex`Compare the direction of the incoming field with the direction the antenna would transmit, both as unit vectors.`}
            equation={tex`C_p = |\hat e_t\cdot\hat e_r^*|^2 \qquad \text{linear: } C_p = \cos^2\alpha \qquad \text{circular onto linear: } C_p = \tfrac12`}
          />
        </ProseSection>

        <ProseSection id="noise" title="Noise">
          <P>{tex`Everything warm that the signal crosses adds noise of its own. The sky enters through the antenna as a temperature $T_a$. A lossy part adds $(L - 1)T_{amb}$, and an amplifier adds $T_0(F - 1)$. The bar moves all of them to the same place, the antenna, so they can be added.`}</P>
        </ProseSection>
        <div className="mt-6">
          <NoiseChainFigure
            visual={{
              kind: 'noise-chain',
              title: 'Every source, moved to the antenna',
              antennaTemperatureK: 50,
              stages: [
                {
                  id: 'antenna',
                  kind: 'antenna-loss',
                  efficiency: 0.95,
                  physicalK: 290,
                  label: 'Antenna losses',
                },
                {
                  id: 'cable',
                  kind: 'line',
                  lossDb: 2,
                  physicalK: 290,
                  label: 'Cable',
                },
                {
                  id: 'amp',
                  kind: 'amplifier',
                  gainDb: 20,
                  figureDb: 1.5,
                  label: 'Amplifier',
                },
                {
                  id: 'receiver',
                  kind: 'amplifier',
                  gainDb: 30,
                  figureDb: 8,
                  label: 'Receiver',
                },
              ],
              bandwidthHz: 10e6,
              signalW: 5e-12,
              sliders: ['antennaTemperatureK', 'gainDb', 'lossDb'],
            }}
          />
        </div>
        <ProseSection id="cascade" title="What the gain hides">
          <P>{tex`Raise the gain of the amplifier. The receiver behind it shrinks in the bar, because its noise is divided by all the gain in front. Now raise the loss of the cable. Everything behind it grows, since a loss is a gain below one. The first part of a receiver decides almost everything.`}</P>
          <P>{tex`To find the signal-to-noise ratio, take signal and noise at the same point. With $T_e$ moved to the ideal antenna, the signal is $\wp A_{ef}C_p$, before any ohmic loss. For aligned antennas $C_p = 1$.`}</P>
          <EquationReveal
            sentence={tex`Divide each temperature by the gain in front of it, add the sky, and turn the sum into power with $kB$.`}
            equation={tex`T_e = T_{e1} + \frac{T_{e2}}{G_1} + \frac{T_{e3}}{G_1G_2} + \cdots \qquad F = 1 + \frac{T_e}{T_0} \qquad N = k(T_a + T_e)B \qquad \frac{S}{N} = \frac{\wp A_{ef}C_p}{k(T_a + T_e)B}`}
          />
        </ProseSection>

        <PredictionPrompt
          id="swap"
          eyebrow="Check yourself"
          question={tex`A cable with $3$ dB of loss at $290$ K and an amplifier of $20$ dB with $F = 1$ dB. Which one goes next to the antenna?`}
          options={['The amplifier', 'The cable', 'It makes no difference']}
          correct={0}
          explanation={tex`With the cable first, its $289$ K count in full and the $75$ K of the amplifier are doubled, about $438$ K. With the amplifier first, its $75$ K count in full and the cable is divided by $100$, about $78$ K. The total gain is the same in both cases, and the noise the pair adds is more than five times smaller.`}
        />

        <ProseSection id="radar" title="Radar">
          <P>{tex`Leave this section and the next for last. None of the eight finals asks for them and neither is on the formula sheet. The radar equation is in the problem collection and uses only what you already have.`}</P>
          <P>{tex`Send a density $\wp = P_{rad}D/(4\pi r^2)$ to a target. Its cross section $\sigma$ is the area that catches that density and sends it back in all directions. The echo spreads over another sphere, and your own antenna catches $A_{ef}$ of it. Two spheres make $r^4$, so doubling the range costs $12$ dB. To see twice as far you need sixteen times the power.`}</P>
          <EquationReveal
            sentence={tex`Out over one sphere, back over another, into the same antenna.`}
            equation={tex`P_L = \frac{P_{rad}D}{4\pi r^2}\;\sigma\;\frac{1}{4\pi r^2}\;\frac{\lambda^2D}{4\pi} = \frac{P_{rad}D^2\lambda^2\sigma}{(4\pi)^3r^4} \qquad r_{\max} = \left[\frac{P_{rad}D^2\lambda^2\sigma}{(4\pi)^3S_{\min}}\right]^{1/4}`}
          />
        </ProseSection>

        <ProseSection id="arrays" title="Arrays">
          <P>{tex`Put equal antennas in a row and feed them together. In the direction where all of them arrive in phase the fields add up. In others they cancel. Add elements and the beam narrows, give each one a phase step and the beam turns without moving anything.`}</P>
        </ProseSection>
        <div className="mt-6">
          <ArrayFigure id="array" number="06" title="A row of equal antennas" />
        </div>
        <ProseSection id="lobes" title="The spacing has a limit">
          <P>{tex`Raise the spacing to one wavelength. New beams as strong as the first appear along the row, because there the path difference is a whole turn. Half a wavelength is the usual choice. It allows the beam to point anywhere, and for isotropic elements it gives $D = N$ with no phase step.`}</P>
          <EquationReveal
            sentence={tex`Neighbours differ by the extra path plus the phase you give them. The sum of $N$ equal turns has a closed form, and the pattern compares it with its largest value. That value is $1$ when some direction has all the elements in phase.`}
            equation={tex`\Psi = \frac{2\pi d}{\lambda}\cos\psi + \delta \qquad |A(\psi)| = \left|\frac{\sin(N\Psi/2)}{N\sin(\Psi/2)}\right| \qquad t(\psi) = \frac{|A(\psi)|^2}{|A|^2_{\max}} \qquad \cos\psi_{\max} = -\frac{\delta\lambda}{2\pi d}\ \ \text{if}\ |\delta| \le \frac{2\pi d}{\lambda}`}
          />
        </ProseSection>
      </EnglishFigures>

      <ExamNotes
        id="final"
        asked={tex`About 20 % of the points over the eight finals from June 2023 to June 2026. All eight have a noise chain and seven a received power. Six ask for a pattern, its planes or its beamwidth, four for a directivity and three for a polarization.`}
        given={[
          tex`$D$, $A_{ef}$, $\eta_\ell$, the radiated power integral and the transmission equation with $C_d$ and $C_p$.`,
          tex`$T_e$ of a lossy part, $F$, the cascade and the $S/N$ at the output.`,
        ]}
        missing={[
          tex`An antenna with ohmic losses is an attenuator $L = 1/\eta_\ell$ at the front of the chain.`,
          tex`Noise at the output, $k(T_a + T_e)B$ times the whole gain, with every loss included.`,
          tex`The field from the radiated power, $|E| = \sqrt{30P_{rad}D}/r$.`,
        ]}
        traps={[
          tex`Counting a loss twice in $S/N$, once in $T_e$ and once in the signal.`,
          tex`Reading $-3$ dB at $0.5$ on a field pattern. There it is $0.707$.`,
          tex`Beamwidths in degrees inside $4\pi/(\Delta\theta\,\Delta\phi)$. They go in radians.`,
          tex`Using $T_0 = 290$ K for a cable at another temperature. $T_0$ belongs to $F$, and the cable uses its own.`,
        ]}
        topics={['pattern', 'directivity', 'polarization', 'link', 'noise']}
      />
    </LessonLayout>
  )
}

export { AntennasPage }
