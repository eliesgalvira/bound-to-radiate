import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { EnglishFigures } from '@/components/figures/EnglishFigures.tsx'
import { SlottedLineFigure } from '@/components/figures/SlottedLineFigure.tsx'
import { WaveguideFigure } from '@/components/figures/WaveguideFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'Overview' },
  {
    id: 'workbench',
    title: 'Dispersion and $\\mathrm{TE}_{10}$ field',
    depth: 2,
  },
  { id: 'predict', title: 'Predict: dielectric filling', depth: 2 },
  { id: 'zigzag', title: 'Bouncing plane waves and cutoff' },
  { id: 'modes', title: 'Higher modes and single-mode band', depth: 2 },
  { id: 'velocities', title: 'Phase and group velocity' },
  { id: 'field', title: 'Electric field and power' },
  { id: 'slotted', title: 'Slotted-line measurement' },
  { id: 'shift', title: 'Finding $\\rho_L$ from minimum shift', depth: 2 },
  { id: 'losses', title: 'Evanescence and wall loss' },
  { id: 'final', title: 'Exam reference' },
]

function WaveguidesPage() {
  return (
    <LessonLayout
      eyebrow="Unit 05 / Rectangular waveguides"
      title="Rectangular waveguides"
      lead={tex`A hollow metal tube has no inner conductor, yet waves propagate inside it above a cutoff frequency set by its width. Drag the red frequency line down to see propagation turn into exponential decay.`}
      toc={toc}
    >
      <EnglishFigures>
        <WaveguideFigure
          id="workbench"
          number="05"
          visual={{
            kind: 'waveguide',
            title: tex`Dispersion and $\mathrm{TE}_{10}$ field`,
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
          eyebrow="Predict first"
          question={tex`Fill the waveguide with a dielectric of $\varepsilon_r = 4$ without changing its dimensions $a$ and $b$. What happens to the fundamental cutoff frequency $f_{c10}$?`}
          options={['It halves', 'It doubles', 'It stays the same']}
          correct={0}
          explanation={tex`At cutoff, exactly half a wavelength fits across the wide dimension $a$. Inside a dielectric with $\varepsilon_r = 4$, wavelengths shorten by $\sqrt{4} = 2$, so half the frequency already fits across $a$. Every mode's cutoff shifts down by the same factor $\sqrt{\varepsilon_r}$.`}
        />

        <ProseSection id="zigzag" title="Bouncing plane waves and cutoff">
          <P>{tex`In the top view, the fundamental $\mathrm{TE}_{10}$ mode is the superposition of two plane waves bouncing back and forth between the side walls (solid copper and dashed blue rays). Their electric fields point vertically (dots out of the page, crosses into it) and cancel on both metal walls.`}</P>
          <P>{tex`For those two waves to cancel on both walls simultaneously, their bounce angle must match the width $a$. Lower the frequency and the wavelength grows, forcing the rays to bounce more steeply across the tube. At $f_{c10} = c/(2a\sqrt{\varepsilon_r})$, half a wavelength equals $a$: the wave bounces straight between the walls with zero forward progress. Below $f_{c10}$, no real angle satisfies the boundary condition.`}</P>
          <P>{tex`Almost every waveguide formula hinges on one dimensionless factor, $\sqrt{1 - (f_c/f)^2}$, which is the cosine of the angle between the bouncing ray and the guide axis.`}</P>
          <EquationReveal
            sentence={tex`The axial phase constant $\beta$ is the component of $k$ along the guide; the transverse component $k_c = \pi/a$ is fixed by the wall spacing.`}
            equation={tex`f_{c10} = \frac{c}{2a\sqrt{\varepsilon_r}} \qquad k^2 = \beta^2 + k_c^2 \qquad \beta = k\sqrt{1 - (f_c/f)^2} \qquad \lambda_g = \frac{\lambda}{\sqrt{1 - (f_c/f)^2}}`}
          />
        </ProseSection>

        <ProseSection
          id="modes"
          title="Higher modes and single-mode band"
          depth={2}
        >
          <P>{tex`Drag the frequency line upward until it crosses a second curve. Above that second cutoff, more than one mode can propagate at the same frequency with different group velocities; when multiple modes are excited, a pulse splits into arriving copies. Practical waveguides therefore operate in the single-mode band between the first and second cutoffs.`}</P>
          <P>{tex`For $a > b$, the second mode is either $\mathrm{TE}_{20}$ (at $2f_{c10}$) or $\mathrm{TE}_{01}$ (at $c/(2b\sqrt{\varepsilon_r})$). Keeping $b \le a/2$ ensures $\mathrm{TE}_{20}$ comes first and gives the widest possible single-mode band of one full octave; shrinking $b$ further adds no bandwidth and concentrates the same power into a higher peak electric field. TM modes require both $m \ge 1$ and $n \ge 1$, so the lowest is $\mathrm{TM}_{11}$, degenerate with $\mathrm{TE}_{11}$.`}</P>
          <EquationReveal
            sentence={tex`Each mode index $m$ or $n$ counts half-wavelengths across $a$ or $b$.`}
            equation={tex`f_{cmn} = \frac{c}{2\sqrt{\varepsilon_r}}\sqrt{\left(\frac{m}{a}\right)^2 + \left(\frac{n}{b}\right)^2} = f_{c10}\sqrt{m^2 + n^2\left(\frac{a}{b}\right)^2}`}
          />
        </ProseSection>

        <ProseSection id="velocities" title="Phase and group velocity">
          <P>{tex`On the dispersion plot, the dashed line from the origin to the operating dot has slope $f/\beta = v_p/(2\pi)$, while the solid tangent to the curve has slope $df/d\beta = v_g/(2\pi)$. Drag down toward cutoff: the chord turns vertical ($v_p \to \infty$) while the tangent flattens ($v_g \to 0$).`}</P>
          <P>{tex`Wave crests advance along the guide at the phase velocity $v_p$, which exceeds the unbounded speed $v = c/\sqrt{\varepsilon_r}$ (just like the intersection of a slanted ocean wave racing along a seawall) and carries no information. Energy and pulses advance at the group velocity $v_g$, which is the forward projection of the bouncing rays and always stays below $v$. Use $v_g$ for pulse delays and $v_p$ for wavelengths and phase shifts.`}</P>
          <EquationReveal
            sentence={tex`The ray-angle cosine slows down pulses and stretches the guide wavelength by the exact same factor, keeping $v_g v_p = v^2$.`}
            equation={tex`v_g = v\sqrt{1 - (f_c/f)^2} \qquad v_p = \frac{v}{\sqrt{1 - (f_c/f)^2}} \qquad v = \frac{c}{\sqrt{\varepsilon_r}} \qquad \tau = \frac{\ell}{v_g}`}
          />
        </ProseSection>

        <ProseSection id="field" title="Electric field and power">
          <P>{tex`In the cross-section view, the $\mathrm{TE}_{10}$ electric field follows $E_y(x) = E_0\sin(\pi x/a)$, peaking at the centre and vanishing at both side walls. Integrating $|E|^2/Z_{TE}$ over the area $ab$ brings in the average value of $\sin^2(\pi x/a)$, which is $1/2$. That factor of $2$ in the denominator comes from the spatial sine profile; the exam sheet already writes $E_0$ as an rms field.`}</P>
          <EquationReveal
            sentence={tex`Incident power is the central rms field squared times half the cross-sectional area, divided by $Z_{TE}$.`}
            equation={tex`Z_{TE} = \frac{120\pi/\sqrt{\varepsilon_r}}{\sqrt{1 - (f_c/f)^2}} \qquad P^+ = \frac{|E_0^+|^2\,ab}{2Z_{TE}} \qquad P_L = P^+(1 - |\rho_L|^2) \qquad |E|_{\max} = |E_0^+|(1 + |\rho_L|)`}
          />
        </ProseSection>

        <ProseSection id="slotted" title="Slotted-line measurement">
          <P>{tex`Because a waveguide has no pair of terminals to probe with a voltmeter, impedance is measured with a small probe sliding in a slot along the top wall. First, bolting a flat metal shorting plate onto the flange creates sharp field nulls spaced every $\lambda_g/2$, with one null directly on the flange. Any of those short-plate nulls serves as an electrical copy of the load plane.`}</P>
        </ProseSection>
        <div className="mt-6">
          <SlottedLineFigure
            id="probe"
            number="05B"
            visual={{
              kind: 'slotted-line',
              title: 'Slotted-line standing wave',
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
        <ProseSection
          id="shift"
          title={tex`Finding $\rho_L$ from minimum shift`}
          depth={2}
        >
          <P>{tex`Replace the plate with the unknown load and drag the red minimum. The ratio of peak to dip gives ROE and therefore $|\rho_L|$. The shift $d$ from a short-plate null toward the generator gives the phase: at any field minimum $\rho = -|\rho_L|$, and walking $d$ back toward the load rotates $\rho$ counterclockwise by $4\pi d/\lambda_g$.`}</P>
          <EquationReveal
            sentence={tex`Twice the spacing between short-plate minima gives $\lambda_g$, which together with $a$ determines the operating frequency.`}
            equation={tex`\rho_L = -|\rho_L|\,e^{+j4\pi d/\lambda_g} \qquad |\rho_L| = \frac{\mathrm{ROE} - 1}{\mathrm{ROE} + 1} \qquad \frac{1}{\lambda^2} = \frac{1}{\lambda_g^2} + \frac{1}{(2a)^2}`}
          />
          <P>{tex`Once $\lambda_g$ and $Z_{TE}$ are known, single-mode waveguide problems follow the exact same transmission-line rules as Units 03 and 04. A thin metallic iris across the guide acts as a shunt susceptance, so every matching technique from Unit 04 carries over directly.`}</P>
        </ProseSection>

        <ProseSection id="losses" title="Evanescence and wall loss">
          <P>{tex`Below cutoff, the field decays exponentially as $e^{-\alpha z}$ (evanescent wave). No energy is turned into heat; the incident power is reflected back to the generator. Drag the frequency below cutoff in Figure 05 to see how rapidly the field drops per centimetre, which is why below-cutoff tubes make effective microwave attenuators and RF shielding vents.`}</P>
          <P>{tex`Above cutoff, finite conductivity in the metal walls causes small ohmic losses, typically under $0.1\ \text{dB/m}$ for copper at X-band, far lower than coaxial cable. Wall loss spikes near cutoff because the rays bounce more times per metre of forward progress. None of the eight finals from June 2023 to June 2026 asks for $\alpha_c$, and the formula is not on the exam sheet.`}</P>
          <EquationReveal
            sentence={tex`Conductor attenuation is proportional to surface resistance $R_s$ and diverges as $f \to f_c$.`}
            equation={tex`\alpha_c = \frac{R_s}{b\,\eta\sqrt{1 - (f_c/f)^2}}\left[1 + \frac{2b}{a}\left(\frac{f_c}{f}\right)^2\right] \qquad R_s = \sqrt{\frac{\pi f\mu_0}{\sigma}}`}
          />
        </ProseSection>
      </EnglishFigures>

      <ExamNotes
        id="final"
        asked={tex`About 14 % of final points (June 2023 to June 2026). Seven finals terminate a rectangular guide in a mismatched horn or load, six use $\lambda_g$, six link field to power, and five ask for cutoffs or dimensions.`}
        given={[
          tex`$f_{c10}$, $f_{cmn}$, $\beta$, $\lambda_g$, $v_g$, and $Z_{TE}$ in terms of $\sqrt{1 - (f_c/f)^2}$.`,
          tex`$P^+ = |E_0^+|^2\,ab/(2Z_{TE})$ (rms fields) and $P_L = P^+ - P^-$.`,
        ]}
        missing={[
          tex`Phase velocity $v_p = v/\sqrt{1 - (f_c/f)^2}$.`,
          tex`Phase from minimum position: $\rho_L = -|\rho_L|e^{+j4\pi d/\lambda_g}$ (replace minus with plus for a maximum).`,
          tex`Power from maximum field: $P_L = |E|_{\max}^2\,ab/(2Z_{TE}\,\mathrm{ROE})$.`,
        ]}
        traps={[
          tex`Using free-space $\lambda$ along the guide: distances between standing-wave minima are $\lambda_g/2$.`,
          tex`Using $c$ or $v_p$ for pulse delay: pulses travel at $v_g$.`,
          tex`Taking $10^{-RL/10}$ for $|\rho|$: that is $|\rho|^2$; field ratios need $10^{-RL/20}$.`,
          tex`Assuming $\mathrm{TE}_{20}$ is always the second mode: whenever $b > a/2$, $\mathrm{TE}_{01}$ has a lower cutoff.`,
        ]}
        topics={['guides']}
      />
    </LessonLayout>
  )
}

export { WaveguidesPage }
