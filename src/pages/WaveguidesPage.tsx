import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { EnglishFigures } from '@/components/figures/EnglishFigures.tsx'
import { SlottedLineFigure } from '@/components/figures/SlottedLineFigure.tsx'
import { WaveguideFigure } from '@/components/figures/WaveguideFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import type { TocItem } from '@/components/LessonToc.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'The question' },
  { id: 'workbench', title: 'Cross the cutoff' },
  { id: 'predict', title: 'A smaller tube' },
  { id: 'zigzag', title: 'Two waves and a wall' },
  { id: 'modes', title: 'More than one mode' },
  { id: 'velocities', title: 'Two velocities' },
  { id: 'field', title: 'Field and power' },
  { id: 'slotted', title: 'Reading a load' },
  { id: 'losses', title: 'Losses' },
  { id: 'final', title: 'In the final' },
]

function WaveguidesPage() {
  return (
    <LessonLayout
      eyebrow="Unit 05 / Rectangular waveguides"
      title="A tube that chooses frequencies"
      lead={tex`There is no second conductor in this tube, and a wave still gets through. Drag the red line down. At some point the field stops travelling and only fades. What decides where?`}
      toc={toc}
    >
      <EnglishFigures>
        <WaveguideFigure
          id="workbench"
          number="05"
          visual={{
            kind: 'waveguide',
            title: 'Frequency, modes and the zigzag',
            aMm: 32,
            bMm: 14,
            epsilonR: 1,
            frequencyGhz: 7,
            fMaxGhz: 15,
            powerW: 1,
            showWallLoss: true,
          }}
        />

        <PredictionPrompt
          id="predict"
          eyebrow="Predict before dragging"
          question={tex`Fill the guide with a dielectric of $\varepsilon_r = 4$ and keep its size. What happens to the first cutoff frequency?`}
          options={['It halves', 'It doubles', 'It stays the same']}
          correct={0}
          explanation={tex`At cutoff half a wavelength fits across $a$. In the dielectric every wave is $\sqrt{4} = 2$ times shorter, so half the frequency is enough to fit. Move the filling slider to $4$ and watch the curve come down. All the other modes come down by the same factor.`}
        />

        <ProseSection id="zigzag" title="Two waves and a wall">
          <P>{tex`Look at the guide from above. The copper line is a plane wave on its way to one wall, and the dashed blue line is the same wave after the bounce. The dots and crosses are their sum. At the walls the two electric fields cancel, as a metal demands.`}</P>
          <P>{tex`For the cancellation to happen at both walls, the angle of the zigzag has to fit the width. Lower the frequency and the waves get longer, so the zigzag stands more upright. At $f_c = c/(2a\sqrt{\varepsilon_r})$ the wave bounces straight from wall to wall and goes nowhere. Below it no angle fits.`}</P>
          <P>{tex`One factor holds all of this, $\sqrt{1 - (f_c/f)^2}$. It is the cosine of the angle between the zigzag and the axis. Everything else on the sheet multiplies or divides by it.`}</P>
          <EquationReveal
            sentence={tex`The phase constant is the part of $k$ that points along the guide. The part across it is fixed by the width.`}
            equation={tex`f_{c10} = \frac{c}{2a\sqrt{\varepsilon_r}} \qquad k^2 = \beta^2 + k_c^2 \qquad \beta = k\sqrt{1 - (f_c/f)^2} \qquad \lambda_g = \frac{\lambda}{\sqrt{1 - (f_c/f)^2}}`}
          />
        </ProseSection>

        <ProseSection id="modes" title="More than one mode">
          <P>{tex`Drag the red line up until it meets a second curve. Now two field patterns can travel at the same frequency with different velocities, and the same pulse arrives twice. A guide is used between its first and second cutoffs to avoid it.`}</P>
          <P>{tex`The next mode is $\mathrm{TE}_{20}$, at twice the first cutoff, or $\mathrm{TE}_{01}$, at $c/(2b\sqrt{\varepsilon_r})$. With $b$ up to half of $a$ the first of them wins and the band is one octave. A smaller $b$ gives no more band and raises the field for the same power. TM modes need both indices, so the first is $\mathrm{TM}_{11}$, with the cutoff of $\mathrm{TE}_{11}$.`}</P>
          <EquationReveal
            sentence={tex`Count the half waves across each side.`}
            equation={tex`f_{cmn} = \frac{c}{2\sqrt{\varepsilon_r}}\sqrt{\left(\frac{m}{a}\right)^2 + \left(\frac{n}{b}\right)^2} = f_{c10}\sqrt{m^2 + n^2\left(\frac{a}{b}\right)^2}`}
          />
        </ProseSection>

        <ProseSection id="velocities" title="Two velocities">
          <P>{tex`The dashed copper line from the origin to the dot has a slope of $f/\beta = v_p/2\pi$. The solid one, tangent to the curve, has a slope of $df/d\beta = v_g/2\pi$. Drag down to the cutoff: one becomes vertical and the other flat.`}</P>
          <P>{tex`Crests move at $v_p$, faster than a wave in the filling without walls, and carry no news. In an empty guide that is above the speed of light. A pulse moves at $v_g$, always below $c$. Their product stays at $c^2/\varepsilon_r$. For a delay use $v_g$ and for a phase or a wavelength use $v_p$.`}</P>
          <EquationReveal
            sentence={tex`The zigzag shortens the progress of a pulse and stretches the distance between crests by the same factor.`}
            equation={tex`v_g = v\sqrt{1 - (f_c/f)^2} \qquad v_p = \frac{v}{\sqrt{1 - (f_c/f)^2}} \qquad v = \frac{c}{\sqrt{\varepsilon_r}} \qquad \tau = \frac{\ell}{v_g}`}
          />
        </ProseSection>

        <ProseSection id="field" title="Field and power">
          <P>{tex`The end view shows the electric field of $\mathrm{TE}_{10}$, strongest in the middle and zero at the sides. The power is $|E|^2/Z_{TE}$ added over the section, and the average of $\sin^2$ is one half. That is the origin of the $2$ in the formula. It has nothing to do with peak values, because the sheet uses rms fields.`}</P>
          <EquationReveal
            sentence={tex`Power is the square of the central field, times the area, over twice the wave impedance. With an echo, use the incident field and subtract the reflected power.`}
            equation={tex`Z_{TE} = \frac{120\pi/\sqrt{\varepsilon_r}}{\sqrt{1 - (f_c/f)^2}} \qquad P^+ = \frac{|E_0^+|^2\,ab}{2Z_{TE}} \qquad P_L = P^+(1 - |\rho_L|^2) \qquad |E|_{\max} = |E_0^+|(1 + |\rho_L|)`}
          />
        </ProseSection>

        <ProseSection id="slotted" title="Reading a load">
          <P>{tex`A guide has no wires to clip a voltmeter to. A small probe in a slot along the top reads the size of the field instead. A metal plate on the flange gives sharp minima, and one of them sits on the flange itself. Every $\lambda_g/2$ the pattern repeats, so any of those minima can stand for the position of the load.`}</P>
        </ProseSection>
        <div className="mt-6">
          <SlottedLineFigure
            id="probe"
            number="05B"
            visual={{
              kind: 'slotted-line',
              title: 'The minimum moves with the load',
              aMm: 32,
              bMm: 14,
              epsilonR: 1,
              frequencyGhz: 7,
              shiftMm: 11,
              roe: 2.2,
              eMax: 900,
            }}
          />
        </div>
        <ProseSection id="shift" title="From the shift to the load">
          <P>{tex`Drag the red minimum. Its depth gives $|\rho_L|$ and its distance to the plate minimum gives the phase. At a minimum $\rho$ is $-|\rho_L|$, and the load is a distance $d$ toward the end, which is a counterclockwise turn.`}</P>
          <EquationReveal
            sentence={tex`Two plate minima give the guide wavelength, and with $a$ it gives the frequency.`}
            equation={tex`\rho_L = -|\rho_L|\,e^{+j4\pi d/\lambda_g} \qquad |\rho_L| = \frac{\mathrm{ROE} - 1}{\mathrm{ROE} + 1} \qquad \frac{1}{\lambda^2} = \frac{1}{\lambda_g^2} + \frac{1}{(2a)^2}`}
          />
          <P>{tex`From here on a guide is a transmission line with $\lambda_g$ for the wavelength and $Z_{TE}$ for the impedance. A thin iris across it is a susceptance in parallel, so the matching of unit 04 works here without changes.`}</P>
        </ProseSection>

        <ProseSection id="losses" title="Losses">
          <P>{tex`Below cutoff the field falls as $e^{-\alpha z}$ and the power comes back to the generator. It is reflected, and nothing gets warm. Take the figure a little below cutoff and read how many decibels a centimetre costs. A short piece of guide below cutoff is a good attenuator and a good way to close a vent.`}</P>
          <P>{tex`Above cutoff the walls carry current and take a little power. For copper at a few gigahertz it is about a tenth of a decibel per metre or less, far below a coaxial cable of the same band. The loss rises near cutoff, where the wave bounces many times for each metre of progress. No final from June 2023 to June 2026 asks for this formula and the sheet does not have it.`}</P>
          <EquationReveal
            sentence={tex`The surface resistance of the metal, spread over the walls.`}
            equation={tex`\alpha_c = \frac{R_s}{b\,\eta\sqrt{1 - (f_c/f)^2}}\left[1 + \frac{2b}{a}\left(\frac{f_c}{f}\right)^2\right] \qquad R_s = \sqrt{\frac{\pi f\mu_0}{\sigma}}`}
          />
        </ProseSection>
      </EnglishFigures>

      <ExamNotes
        id="final"
        asked={tex`About 14 % of the points over the eight finals from June 2023 to June 2026. Seven end the guide in a mismatched horn or load, six use $\lambda_g$, six relate a field to a power, and five ask for cutoffs or dimensions. All of them use rectangular guides.`}
        given={[
          tex`$f_{c10}$, $f_{cmn}$, $\beta$, $\lambda_g$, $v_g$ and $Z_{TE}$, all with the same factor.`,
          tex`$P^+ = |E_0^+|^2\,ab/(2Z_{TE})$ with rms fields, and $P_L = P^+ - P^-$.`,
        ]}
        missing={[
          tex`$v_p = v/\sqrt{1 - (f_c/f)^2}$.`,
          tex`The phase from a distance, $\rho_L = -|\rho_L|e^{+j4\pi d/\lambda_g}$ for a minimum, with a plus sign in front for a maximum.`,
          tex`Power from the largest field, $P_L = |E|_{\max}^2\,ab/(2Z_{TE}\,\mathrm{ROE})$.`,
        ]}
        traps={[
          tex`Using $\lambda$ where the statement measures along the guide. Distances between minima are $\lambda_g/2$.`,
          tex`Dividing by $c$ to find a delay. A pulse needs $v_g$.`,
          tex`Taking $10^{-RL/10}$ for $|\rho|$. That is $|\rho|^2$, and fields need $10^{-RL/20}$.`,
          tex`Checking only $\mathrm{TE}_{20}$ for the single-mode band. If $b > a/2$, $\mathrm{TE}_{01}$ comes first.`,
        ]}
        topics={['guides']}
      />
    </LessonLayout>
  )
}

export { WaveguidesPage }
