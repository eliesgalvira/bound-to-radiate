import { useState } from 'react'
import { defaultLineState, linePresets } from '@/content/line-presets.ts'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { EquationReveal } from '@/components/EquationReveal.tsx'
import { StandingWaveWorkbench } from '@/components/figures/StandingWaveWorkbench.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'Overview' },
  { id: 'workbench', title: 'Polar $\\rho$-plane and envelope', depth: 2 },
  { id: 'predict', title: 'Predict: shorted $\\lambda/4$ line', depth: 2 },
  { id: 'rotation', title: 'Why $\\rho$ turns at $720^\\circ/\\lambda$' },
  { id: 'extrema', title: 'Envelope, ROE, and impedance' },
  { id: 'bounces', title: 'Generator round trips' },
  { id: 'power', title: 'Power with rms and peak phasors' },
  { id: 'check', title: 'Check: changing $R_g$', depth: 2 },
]

function PresetButton({
  label,
  onClick,
}: {
  readonly label: string
  readonly onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-md border border-border-strong px-3 py-1.5 text-[14px] hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {label}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  )
}

function StandingWavesPage() {
  const [request, setRequest] = useState<{
    readonly id: string
    readonly nonce: number
  } | null>(null)
  const load = (id: string) => {
    setRequest((current) => ({ id, nonce: (current?.nonce ?? 0) + 1 }))
    document.getElementById('workbench')?.scrollIntoView({ block: 'start' })
  }

  return (
    <LessonLayout
      eyebrow="Unit 03 / Sinusoidal steady state"
      title="Standing waves and the polar $\rho$-plane"
      lead={tex`Two travelling waves moving in opposite directions create fixed voltage peaks and dips along the line. Switch between Peak and Dip below to see how position on the line maps to rotation on the $\rho$-plane.`}
      toc={toc}
    >
      <StandingWaveWorkbench
        key={request?.nonce}
        initial={
          linePresets.find((p) => p.id === request?.id)?.state ??
          defaultLineState
        }
      />

      <PredictionPrompt
        id="predict"
        eyebrow="Predict first"
        question={tex`Short-circuit the far end of a lossless line so $V(0) = 0$. What input impedance does a meter see a quarter wavelength back, at $z = -\lambda/4$?`}
        options={['Another short circuit', 'An open circuit', 'A matched load']}
        correct={1}
        explanation={tex`The short reflects an inverted voltage wave ($\rho_L = -1$). Moving $\lambda/4$ toward the generator adds a round-trip path of $\lambda/2$ ($180^\circ$), flipping the reflection again so $\rho(-\lambda/4) = +1$. There the two voltages add while the two currents cancel, making the input behave like an open circuit.`}
        action={
          <PresetButton
            label="Load shorted λ/4 line"
            onClick={() => {
              load('quarter-short')
            }}
          />
        }
      />

      <ProseSection
        id="rotation"
        title={tex`Why $\rho$ turns at $720^\circ/\lambda$`}
      >
        <P>{tex`At any point $z$ on the line, the reflection coefficient $\rho(z) = V^-(z)/V^+(z)$ measures the reflected wave relative to the incident wave. On the polar plane, the solid red disc marks $\rho_L$ at the load ($z = 0$) and the red ring marks $\rho(z)$ at the probe.`}</P>
        <P>{tex`Move the probe a distance $d = \lambda/8$ toward the generator. You meet the incident wave $45^\circ$ earlier in its trip, so $V^+$ leads by $+45^\circ$, while the reflected wave has had to travel an extra $45^\circ$ past the load, so $V^-$ lags by $-45^\circ$. Their ratio $V^-/V^+$ therefore loses $90^\circ$ of phase. Every wavelength toward the generator rotates $\rho$ clockwise by $720^\circ$, so one full circle on the $\rho$-plane is $\lambda/2$ of line.`}</P>
        <P>{tex`Raise the attenuation slider to see a lossy line. A distance $d$ from the load, $V^+$ is stronger by $e^{+\alpha d}$ (it has not suffered those losses yet) while $V^-$ is weaker by $e^{-\alpha d}$. Their ratio shrinks by $e^{-2\alpha d}$, turning the circle into an inward spiral.`}</P>
        <EquationReveal
          sentence={tex`Moving a distance $d$ toward the generator doubles both the attenuation and the phase shift because the two waves travel in opposite directions.`}
          equation={tex`\rho(-d)=\rho_L\,e^{-2\alpha d}\,e^{-j\,4\pi d/\lambda} \qquad z=-d,\quad \gamma=\alpha+j\beta \qquad \rho(z)=\rho_L\,e^{2\gamma z}`}
        />
      </ProseSection>

      <ProseSection id="extrema" title="Envelope, ROE, and impedance">
        <P>{tex`Factor out the incident wave from the total voltage: $V(z) = V^+(z)[1 + \rho(z)]$. On the polar plane, the copper segment from $-1$ to the origin represents $1$ and the dashed blue arrow from the origin to the ring represents $\rho(z)$. Their vector sum is the dotted segment from $-1$ to the ring, of length $|1 + \rho(z)|$. Multiplying that length by $|V^+(z)|$ gives the height of the black voltage envelope.`}</P>
        <P>{tex`Click Peak and the ring lands on the positive real axis, where the two waves add in phase to $1 + |\rho_L|$. Click Dip and it lands on the negative real axis, where they subtract to $1 - |\rho_L|$. On a lossless line, half a turn on the $\rho$-plane is $\lambda/4$, so a maximum and its neighbouring minimum are $\lambda/4$ apart while consecutive maxima are $\lambda/2$ apart. Press play to watch the instantaneous sinusoid oscillate inside this fixed envelope.`}</P>
        <EquationReveal
          sentence={tex`On a lossless line, the ratio between maximum and minimum envelope voltage is the standing-wave ratio (ROE).`}
          equation={tex`|V(z)| = |V^+(z)|\,|1+\rho(z)| \qquad \mathrm{ROE} = \frac{|V|_{\max}}{|V|_{\min}} = \frac{1+|\rho_L|}{1-|\rho_L|}`}
        />
        <P>{tex`Click Match load ($Z_L = Z_0$). The reflection vanishes ($\rho_L = 0$), $\mathrm{ROE} = 1$, and on a lossless line the envelope becomes flat.`}</P>
        <P>{tex`For current, the reflected wave flows toward the generator, so $I(z) = (V^+(z)/Z_0)[1 - \rho(z)]$. Dividing voltage by current gives $Z(z) = Z_0(1 + \rho)/(1 - \rho)$. On a lossless line, moving $\lambda/4$ negates $\rho$, swapping numerator and denominator and inverting the normalized impedance; moving $\lambda/2$ restores the exact same impedance.`}</P>
        <EquationReveal
          sentence={tex`Impedance repeats every $\lambda/2$ and inverts across every $\lambda/4$; at voltage maxima and minima it is purely real.`}
          equation={tex`Z=Z_0\,\frac{1+\rho}{1-\rho} \qquad Z(-\lambda/4)=\frac{Z_0^2}{Z_L} \qquad Z(-\lambda/2)=Z_L \qquad Z_{\max}=Z_0\,\mathrm{ROE} \qquad Z_{\min}=\frac{Z_0}{\mathrm{ROE}}`}
        />
        <p>
          <Link
            to="/exams/june-2026-p3"
            className="inline-flex items-center gap-2 text-[16px] underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
          >
            Worked example: June 2026 P3-P4
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </p>
      </ProseSection>

      <ProseSection id="bounces" title="Generator round trips">
        <P>{tex`When the generator turns on, the voltage divider of $R_g$ and $Z_0$ launches an initial forward wave $V_g Z_0/(Z_0 + R_g)$. When that wave reflects from the load and returns to the input, it arrives as $\rho_e$ times the outgoing wave. If $R_g \neq Z_0$, the generator reflects a fraction $\rho_g$ of it back down the line.`}</P>
        <P>{tex`Each subsequent round trip multiplies the wave by the same complex factor $q = \rho_g\rho_e$. Summing every pass in sinusoidal steady state gives the exact incident phasor $V_e^+$ at the line input.`}</P>
        <EquationReveal
          sentence={tex`The steady-state incident wave equals the first-pass divider output times the geometric series of all round trips, $1/(1 - \rho_g\rho_e)$.`}
          equation={tex`\rho_g=\frac{R_g-Z_0}{R_g+Z_0} \qquad V_e^+=\underbrace{V_g\frac{Z_0}{Z_0+R_g}}_{\text{first wave}}\;\underbrace{\frac{1}{1-\rho_g\rho_e}}_{\text{round trips}}`}
        />
        <P>{tex`In November 2025 P4, $R_g = 100\ \Omega$, $Z_0 = 50\ \Omega$, and $\rho_e = -j/2$, so $q = \rho_g\rho_e = -j/6$. The first pass launches $j3.333\ \text{V}$, and summing the round trips divides it by $1 + j/6$ to give $V_e^+ = 0.54 + j3.24\ \text{V}$. Load that preset and switch to a canonical generator ($R_g = Z_0$): $\rho_g$ drops to zero, the returning echo is absorbed at the input, and the round-trip factor becomes $1$.`}</P>
        <PresetButton
          label="Load Nov 2025 P4-P5"
          onClick={() => load('nov-2025-p4')}
        />
      </ProseSection>

      <ProseSection id="power" title="Power with rms and peak phasors">
        <P>{tex`If the reflected voltage has half the amplitude of the incident wave ($|\rho| = 0.5$), the reflected current also halves, so the reflected power is $0.5^2 = 0.25$ of the incident power. The remaining $75\%$ is absorbed by the load.`}</P>
        <P>{tex`Check carefully whether an exam statement gives rms or peak phasors. A cosine such as $v_g(t) = 10\cos(\omega t)$ or the phrase "valor de pic" specifies a peak phasor, which adds a factor of $1/2$ to every power formula because the cycle average of $\cos^2(\omega t)$ is $1/2$.`}</P>
        <EquationReveal
          sentence={tex`Net power at either end is incident minus reflected power; on a lossy line, the difference between input and load heats the cable.`}
          equation={tex`P^+=\frac{|V^+_{\rm rms}|^2}{Z_0}=\frac{|V^+_{\rm peak}|^2}{2Z_0} \qquad P_L=P^+_L(1-|\rho_L|^2) \qquad P_{\rm line}=P^+_e(1-|\rho_e|^2)-P_L`}
        />
        <P>{tex`Toggle between rms and peak on the workbench above. Keeping the numerical value of $V_g$ fixed while switching from rms to peak halves the computed power, because a peak amplitude of $10\ \text{V}$ carries only $10/\sqrt{2} \approx 7.07\ \text{V rms}$.`}</P>
      </ProseSection>

      <PredictionPrompt
        id="check"
        eyebrow="Check"
        question={tex`Keep the load and lossless line fixed, and replace a canonical generator ($R_g = Z_0$) with one having $R_g = 3Z_0$. What happens to the ROE on the line?`}
        options={['It increases', 'It stays the same', 'It decreases']}
        correct={1}
        explanation={tex`Changing $R_g$ scales both $V^+$ and $V^-$ by the same factor $V_e^+$. Their ratio $\rho(z) = V^-/V^+$ depends only on the load and line, so $|\rho_L|$ and the ROE are unchanged.`}
      />

      <div className="mt-12 flex flex-wrap gap-3">
        <Link
          to="/exams/june-2026-p3"
          className="inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2.5 text-[15px] text-card hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Worked exam: June 2026 P3-P4
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/exams/nov-2025-p4"
          className="inline-flex items-center gap-2 rounded-md border border-border-strong px-4 py-2.5 text-[15px] hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Worked exam: Nov 2025 P4-P5
        </Link>
      </div>
    </LessonLayout>
  )
}

export { StandingWavesPage }
