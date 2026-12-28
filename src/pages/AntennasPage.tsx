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
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'Overview' },
  { id: 'pattern', title: 'Radiation pattern' },
  { id: 'planes', title: 'E and H planes', depth: 2 },
  { id: 'directivity', title: 'Directivity and effective area' },
  { id: 'area', title: 'Effective receiving area', depth: 2 },
  { id: 'predict', title: 'Predict: doubling distance', depth: 2 },
  { id: 'link', title: 'Friis link budget' },
  { id: 'budget', title: 'Stopping at power density', depth: 2 },
  { id: 'polarization', title: 'Polarization mismatch' },
  { id: 'circular', title: 'Circular and elliptical waves', depth: 2 },
  { id: 'noise', title: 'Receiver noise chains' },
  { id: 'cascade', title: 'Friis noise formula and S/N', depth: 2 },
  { id: 'swap', title: 'Check: cable vs. amplifier first', depth: 2 },
  { id: 'radar', title: 'Radar range' },
  { id: 'arrays', title: 'Linear arrays' },
  { id: 'lobes', title: 'Spacing and grating lobes', depth: 2 },
  { id: 'final', title: 'Exam reference' },
]

function AntennasPage() {
  return (
    <LessonLayout
      eyebrow="Unit 06 / Antennas and receiver noise"
      title="Antennas and receiver noise"
      lead={tex`Once power radiates into space, it spreads over spheres of growing radius until a receiving antenna captures a tiny fraction of a watt. Track signal power outward with Friis transmission, then refer every noise source to the antenna to find S/N.`}
      toc={toc}
    >
      <EnglishFigures>
        <ProseSection id="pattern" title="Radiation pattern">
          <P>{tex`A normalized radiation pattern $t(\theta,\phi)$ plots the power density in each direction divided by the maximum power density at the same distance. Drag the probe around this half-wave dipole cut and find the two angles where $t$ drops to $0.5$ ($-3\ \text{dB}$); the angular span between them is the $-3\ \text{dB}$ beamwidth.`}</P>
        </ProseSection>
        <div className="mt-6">
          <PatternCutFigure
            visual={{
              kind: 'pattern-cut',
              title: 'Half-wave dipole pattern cuts',
              cuts: [
                {
                  id: 'e',
                  label: 'E plane (YZ)',
                  shape: 'half-wave-dipole',
                  angleSymbol: 'θ',
                  zeroAxis: 'z',
                  quarterAxis: 'y',
                  formula: tex`t(\theta) = \left[\frac{\cos(\frac{\pi}{2}\cos\theta)}{\sin\theta}\right]^2`,
                },
                {
                  id: 'h',
                  label: 'H plane (XY)',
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
        <ProseSection id="planes" title="E and H planes" depth={2}>
          <P>{tex`Both principal planes pass through the direction of maximum radiation. The E plane also contains the electric field vector there, and the H plane contains the magnetic field vector. Because this dipole lies along $z$, its radiated electric field points along $\hat\theta$ (parallel to $z$ on the equator), so any plane containing the $z$ axis is an E plane, while the equatorial XY plane is the H plane.`}</P>
          <P>{tex`If a problem gives a field pattern $|E(\theta,\phi)|$ instead of a power density, square it before looking for the half-power points: $t = 0.5$ in power corresponds to $|E|/|E_{\max}| = 1/\sqrt{2} \approx 0.707$.`}</P>
          <EquationReveal
            sentence={tex`The normalized pattern compares power density (or squared rms field) in any direction against the maximum at the same distance.`}
            equation={tex`t(\theta,\phi) = \frac{\wp(\theta,\phi)}{\wp_{\max}} = \left|\frac{E(\theta,\phi)}{E_{\max}}\right|^2 \qquad \wp = \frac{|E|_{ef}^2}{120\pi}`}
          />
        </ProseSection>

        <ProseSection id="directivity" title="Directivity and effective area">
          <P>{tex`Represent all directions of space ($4\pi$ steradians) as the large square below, and the antenna's beam as the copper patch. An isotropic source spreads its power across the whole square, whereas a directive antenna funnels the same power into the patch. Directivity $D$ is how many times denser the power is inside that patch, which equals how many patches fit into the full square.`}</P>
        </ProseSection>
        <div className="mt-6">
          <BeamAreaFigure
            visual={{
              kind: 'beam-area',
              title: 'Beam solid angle as a fraction of the sphere',
              widthADeg: 14,
              widthBDeg: 22,
              labelA: 'E plane',
              labelB: 'H plane',
              frequencyHz: 8e9,
            }}
          />
        </div>
        <ProseSection id="area" title="Effective receiving area" depth={2}>
          <P>{tex`Used as a receiver, an antenna captures power as if it were an aperture of effective area $A_{ef} = \lambda^2 D/(4\pi)$ facing the incoming wave. That relation holds for every antenna, whether a wire dipole or a parabolic dish. Because $A_{ef}$ scales as $\lambda^2$, halving the frequency at fixed directivity quadruples the collecting area.`}</P>
          <P>{tex`Estimating $D \approx 4\pi/(\Delta\theta\,\Delta\phi)$ works best for a single narrow main lobe, with both beamwidths in radians. When a closed-form pattern is given, integrate $t(\theta,\phi)$ over the sphere instead. Gain adds ohmic efficiency to directivity: $G = \eta_\ell D$.`}</P>
          <EquationReveal
            sentence={tex`Directivity is the ratio of peak power density to the isotropic average; effective area scales directivity by $\lambda^2/(4\pi)$.`}
            equation={tex`D = \frac{4\pi r^2\,\wp_{\max}}{P_{rad}} = \frac{4\pi}{\iint t\,d\Omega} \approx \frac{4\pi}{\Delta\theta\,\Delta\phi} \qquad A_{ef} = \frac{\lambda^2}{4\pi}D \qquad \eta_\ell = \frac{R_{rad}}{R_{rad} + R_\Omega}`}
          />
        </ProseSection>

        <PredictionPrompt
          id="predict"
          eyebrow="Predict first"
          question={tex`Double the distance $r$ between a transmitter and receiver in free space. By how many dB does the received power drop?`}
          options={['3 dB', '6 dB', '12 dB']}
          correct={1}
          explanation={tex`At twice the radius, the same radiated power spreads across a sphere of four times the surface area ($4\pi r^2$). One quarter of the power is $-6\ \text{dB}$ (and the electric field halves). In a radar link, the wave spreads twice (out to the target and back), so doubling range costs $12\ \text{dB}$.`}
        />

        <ProseSection id="link" title="Friis link budget">
          <P>{tex`Follow the signal across a radio link one factor at a time. On the transmit side, mismatch and ohmic loss reduce the power before $D_T$ concentrates it. Distance spreads it over $4\pi r^2$. On the receive side, $A_{ef}$ collects power from that density, reduced by polarization tilt, ohmic loss, and receiver mismatch. Slide the distance below to watch the power density and received steps shift together.`}</P>
        </ProseSection>
        <div className="mt-6">
          <LinkLadderFigure
            visual={{
              kind: 'link-ladder',
              title: 'Link budget: 2 W across 25 km',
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
        <ProseSection id="budget" title="Stopping at power density" depth={2}>
          <P>{tex`The Friis transmission equation combines every rung of this ladder into one product, using the directional directivities $D_T(\theta,\phi) = D_{T,\max}\,t_T(\theta,\phi)$ and $D_R(\theta,\phi)$ toward the link axis. In exam problems, calculate the power density $\wp$ at the receiver first: it directly gives the electric field $|E|_{ef} = \sqrt{120\pi\,\wp}$ without touching the receiver parameters, and multiplying $\wp$ by $A_{ef}\eta_\ell C_d C_p$ then yields $P_L$.`}</P>
          <EquationReveal
            sentence={tex`Power density at the receiver (including directional pattern $t$) times effective area and receiving losses gives the delivered power.`}
            equation={tex`\wp = \frac{P_{rad}\,D_T(\theta,\phi)}{4\pi r^2} \qquad |E|_{ef} = \sqrt{120\pi\,\wp} = \frac{\sqrt{30\,P_{rad}D_T(\theta,\phi)}}{r} \qquad P_L = P_{rad}\,D_T(\theta,\phi)\,D_R(\theta,\phi)\left(\frac{\lambda}{4\pi r}\right)^2\eta_\ell\,C_d\,C_p`}
          />
        </ProseSection>

        <ProseSection id="polarization" title="Polarization mismatch">
          <P>{tex`A linearly polarized receiving antenna responds only to the component of the incoming electric field parallel to its axis, $E\cos\alpha$. Because power is proportional to field squared, rotating one antenna by $\alpha$ multiplies received power by $C_p = \cos^2\alpha$: at $45^\circ$ half the power ($3\ \text{dB}$) is lost, and at $90^\circ$ reception drops to zero.`}</P>
        </ProseSection>
        <div className="mt-6">
          <PolarizationFigure
            visual={{
              kind: 'polarization',
              title: 'Linear polarization tilt and detector voltage',
              alphaDeg: 35,
              vMaxMv: 1800,
              kappaMvPerDb: 40,
            }}
          />
        </div>
        <ProseSection
          id="circular"
          title="Circular and elliptical waves"
          depth={2}
        >
          <P>{tex`Two equal orthogonal field components $90^\circ$ out of phase produce a field vector of constant length that rotates once per cycle (circular polarization). A linear antenna captures half of its power at any orientation ($C_p = 1/2$). A circular antenna captures all power from a wave spinning the same way ($C_p = 1$) and rejects the opposite handedness ($C_p = 0$). Other amplitudes or phase shifts trace an ellipse, reducing to a tilted linear wave when the phase difference is $0^\circ$ or $180^\circ$.`}</P>
          <EquationReveal
            sentence={tex`The polarization efficiency $C_p$ is the squared inner product of the incoming wave unit vector and the antenna's transmit polarization vector.`}
            equation={tex`C_p = |\hat e_t\cdot\hat e_r^*|^2 \qquad \text{linear: } C_p = \cos^2\alpha \qquad \text{circular onto linear: } C_p = \tfrac12`}
          />
        </ProseSection>

        <ProseSection id="noise" title="Receiver noise chains">
          <P>{tex`Every component in a receiver adds thermal noise. The sky and ground contribute antenna temperature $T_a$; a passive lossy stage at physical temperature $T_{amb}$ adds $(L - 1)T_{amb}$ at its input; and an amplifier with noise factor $F$ adds $T_0(F - 1)$, where $T_0 = 290\ \text{K}$. To compare all noise sources on equal footing against the incoming signal, each stage's noise is referred back to the ideal antenna reference plane.`}</P>
        </ProseSection>
        <div className="mt-6">
          <NoiseChainFigure
            visual={{
              kind: 'noise-chain',
              title: 'Noise sources referred to the antenna',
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
        <ProseSection
          id="cascade"
          title="Friis noise formula and S/N"
          depth={2}
        >
          <P>{tex`Raise the amplifier gain in the figure above: the receiver's bar shrinks because downstream noise is divided by all the gain in front of it. Now raise the cable loss: everything behind the cable grows, because a loss $L$ is a gain $1/L < 1$ that multiplies later noise by $L$. That is why early stages dominate system noise, and why putting loss ahead of the first amplifier is so costly.`}</P>
          <P>{tex`To compute $S/N$, evaluate both signal and noise at the same reference plane. When $T_e$ is referred to the ideal lossless antenna, the matching signal power there is $\wp A_{ef} C_p$, before antenna ohmic loss $\eta_\ell$ or cable loss $L$. Multiplying the signal by $\eta_\ell$ while keeping $T_e$ at the ideal antenna counts the ohmic loss twice.`}</P>
          <EquationReveal
            sentence={tex`Divide each stage's noise temperature by the total gain preceding it, add $T_a$, and multiply by $kB$ to get referred noise power.`}
            equation={tex`T_e = T_{e1} + \frac{T_{e2}}{G_1} + \frac{T_{e3}}{G_1G_2} + \cdots \qquad F = 1 + \frac{T_e}{T_0} \qquad N = k(T_a + T_e)B \qquad \frac{S}{N} = \frac{\wp A_{ef}C_p}{k(T_a + T_e)B}`}
          />
        </ProseSection>

        <PredictionPrompt
          id="swap"
          eyebrow="Check"
          question={tex`You have a $3\ \text{dB}$ lossy cable at $290\ \text{K}$ and a $20\ \text{dB}$ amplifier with $F = 1\ \text{dB}$. Which should go directly at the antenna?`}
          options={[
            'The amplifier',
            'The cable',
            'Either order gives the same S/N',
          ]}
          correct={0}
          explanation={tex`Cable first: with $L = 10^{0.3} \approx 1.995$, the cable adds $(L - 1) \times 290 \approx 289\ \text{K}$ and multiplies the amplifier's $75\ \text{K}$ by $L$, giving $T_e \approx 438\ \text{K}$. Amplifier first: its $75\ \text{K}$ counts once while its $100\times$ gain shrinks the cable's $289\ \text{K}$ down to $2.9\ \text{K}$, giving $T_e \approx 78\ \text{K}$. Both orders have the same total gain, but putting the amplifier first cuts added noise by more than five times.`}
        />

        <ProseSection id="radar" title="Radar range">
          <P>{tex`Note: neither radar nor arrays appear in the eight finals from June 2023 to June 2026 or on the formula sheet, though radar appears in the problem collection.`}</P>
          <P>{tex`A radar transmits power density $\wp = P_{rad}D/(4\pi r^2)$ onto a target of radar cross section $\sigma$. The target intercepts $\wp\,\sigma$ watts and scatters them over a second sphere of area $4\pi r^2$, where the radar antenna captures $A_{ef}$. Because power spreads over two spheres, received power scales as $1/r^4$: doubling range costs $12\ \text{dB}$ and requires $16\times$ the transmit power.`}</P>
          <EquationReveal
            sentence={tex`Transmit density times target cross section, spread over a return sphere, times the receiving aperture.`}
            equation={tex`P_L = \frac{P_{rad}D}{4\pi r^2}\;\sigma\;\frac{1}{4\pi r^2}\;\frac{\lambda^2D}{4\pi} = \frac{P_{rad}D^2\lambda^2\sigma}{(4\pi)^3r^4} \qquad r_{\max} = \left[\frac{P_{rad}D^2\lambda^2\sigma}{(4\pi)^3S_{\min}}\right]^{1/4}`}
          />
        </ProseSection>

        <ProseSection id="arrays" title="Linear arrays">
          <P>{tex`Placing $N$ identical antennas in a line lets their radiated fields interfere constructively in one direction and cancel in others. Adding elements narrows the main beam, while applying a progressive phase shift $\delta$ between neighbours steers the beam electronically without rotating the array.`}</P>
        </ProseSection>
        <div className="mt-6">
          <ArrayFigure id="array" number="06" title="Uniform linear array" />
        </div>
        <ProseSection id="lobes" title="Spacing and grating lobes" depth={2}>
          <P>{tex`Increase the spacing $d$ toward $1\lambda$. Extra full-strength beams (grating lobes) appear whenever the total inter-element phase $\Psi = (2\pi d/\lambda)\cos\psi + \delta$ reaches a non-zero multiple of $2\pi$. Keeping $d \le \lambda/2$ avoids grating lobes for broadside steering, and for isotropic elements at $\delta = 0$ spacing $d = \lambda/2$ gives directivity $D = N$.`}</P>
          <EquationReveal
            sentence={tex`Adjacent elements differ in phase by the path difference $(2\pi d/\lambda)\cos\psi$ plus the feed shift $\delta$.`}
            equation={tex`\Psi = \frac{2\pi d}{\lambda}\cos\psi + \delta \qquad |A(\psi)| = \left|\frac{\sin(N\Psi/2)}{N\sin(\Psi/2)}\right| \qquad t(\psi) = \frac{|A(\psi)|^2}{|A|^2_{\max}} \qquad \cos\psi_{\max} = -\frac{\delta\lambda}{2\pi d}\ \ \text{if}\ |\delta| \le \frac{2\pi d}{\lambda}`}
          />
        </ProseSection>
      </EnglishFigures>

      <ExamNotes
        id="final"
        asked={tex`About 20 % of final points (June 2023 to June 2026). All eight finals include a noise chain, seven ask for received power, six for a pattern or beamwidth, four for directivity, and three for polarization.`}
        given={[
          tex`$D$, $A_{ef}$, $\eta_\ell$, the radiated power integral, and the Friis equation with $C_d$ and $C_p$.`,
          tex`Lossy-stage noise temperature, noise factor $F$, Friis cascade formula, and output $S/N$.`,
        ]}
        missing={[
          tex`Modelling an antenna's ohmic loss as a front-end attenuator $L = 1/\eta_\ell$ at $T_{amb}$.`,
          tex`Output noise power $N_{out} = k(T_a + T_e)B \, G_{total}$, including every gain and loss.`,
          tex`Electric field from radiated power: $|E|_{ef} = \sqrt{30\,P_{rad}D}/r$.`,
        ]}
        traps={[
          tex`Counting antenna ohmic loss twice in $S/N$, once inside $T_e$ and again inside the signal.`,
          tex`Reading $-3\ \text{dB}$ at $0.5$ on a field pattern instead of $1/\sqrt{2} \approx 0.707$.`,
          tex`Plugging degrees into $4\pi/(\Delta\theta\,\Delta\phi)$: both beamwidths must be in radians.`,
          tex`Using $T_0 = 290\ \text{K}$ for a cable at a different physical temperature $T_{amb}$. $T_0$ applies only to $F$.`,
        ]}
        topics={['pattern', 'directivity', 'polarization', 'link', 'noise']}
      />
    </LessonLayout>
  )
}

export { AntennasPage }
