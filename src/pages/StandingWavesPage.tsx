import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { EquationReveal } from '@/components/EquationReveal.tsx'
import { StandingWaveWorkbench } from '@/components/figures/StandingWaveWorkbench.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import type { TocItem } from '@/components/LessonToc.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'The question' },
  { id: 'workbench', title: 'Workbench' },
  { id: 'predict', title: 'Predict' },
  { id: 'rotation', title: 'Walking along the line' },
  { id: 'extrema', title: 'Maxima and minima' },
  { id: 'bounces', title: tex`The incident wave when $R_g \neq Z_0$` },
  { id: 'power', title: 'Power, rms and peak' },
  { id: 'check', title: 'Check yourself' },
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
      eyebrow="Unit 03, Tema 2C"
      title={tex`Standing waves on the polar $\rho$-plane`}
      lead={tex`Seen through a quarter wavelength of line, a short circuit acts like an open circuit. On the polar plane below, that flip is half a turn of the reflection coefficient $\rho$, turning clockwise by 720° per wavelength.`}
      toc={toc}
    >
      <StandingWaveWorkbench requestedPreset={request} />

      <PredictionPrompt
        id="predict"
        eyebrow="Predict before checking"
        question={tex`A line shorted at the load is $\lambda/4$ long. Where does the input square $\rho_e$ land on the polar plane?`}
        options={[
          'On −1, where the short sits',
          'On +1, on the opposite side of the axis',
          'At the center',
        ]}
        correct={1}
        explanation={tex`A quarter wavelength turns $\rho$ clockwise by $720^\circ \times 0.25 = 180^\circ$. Because the short circuit sits at $-1$, half a turn puts $\rho_e$ at $+1$. At that point $1 - \rho_e = 0$, so the input impedance $Z_e$ is infinite and the input acts as an open circuit.`}
        action={
          <PresetButton
            label="Load the shorted λ/4 line"
            onClick={() => {
              load('quarter-short')
            }}
          />
        }
      />

      <ProseSection id="rotation" title="Walking along the line">
        <P>{tex`The crimson disc on the polar plane marks $\rho_L$, the reflection coefficient at the load. Every point along the line has its own reflection coefficient $\rho(z)$, defined as the reflected wave divided by the incident wave at that spot.`}</P>
        <P>{tex`Drag the crimson ring along the blue dashed path to step a distance $d$ from the load toward the generator. The incident wave passes that point earlier by phase $\beta d$, where $\beta = 2\pi/\lambda$ is the phase shift per unit length, while the reflected wave arrives later by the same $\beta d$. Because those two shifts add in opposite directions, their ratio $\rho$ loses $2\beta d$ of phase and turns clockwise by 720° for every wavelength.`}</P>
        <P>{tex`Turn up the attenuation slider $\alpha$ and watch the dashed circle curl inward into a spiral. Losses shrink the incident wave by $e^{-\alpha d}$ on its way to the load and shrink the reflected wave by $e^{-\alpha d}$ on its way back, so $|\rho|$ drops by $e^{-2\alpha d}$. Because the returning echo weakens along the line, the input square $\rho_e$ sits closer to the center than $\rho_L$, making the load look better matched at the generator.`}</P>
        <EquationReveal
          sentence={tex`Walking a distance $d$ toward the generator scales $\rho$ by $e^{-2\alpha d}$ and turns it clockwise by $720^\circ\, d/\lambda$.`}
          equation={tex`\rho(z) = \rho_L\, e^{2\gamma z},\qquad z = -d:\quad \rho(d) = \rho_L\, e^{-2\alpha d}\, e^{-j 4\pi d/\lambda}`}
        />
        <P>{tex`The impedance $Z$ at any point on the line follows directly from $\rho$ at that point. On the polar plane, $1 + \rho$ is the vector from $-1$ to the ring and $1 - \rho$ is the vector from the ring to $+1$, and $Z$ equals the characteristic impedance $Z_0$ times their ratio. Walking $\lambda/4$ rotates $\rho$ by half a turn and swaps the two vectors, which inverts the load impedance, while walking $\lambda/2$ completes a full turn and brings the same impedance back.`}</P>
        <EquationReveal
          sentence={tex`The impedance at any point is $Z_0$ times the ratio of the vector from $-1$ to $\rho$ and the vector from $\rho$ to $+1$.`}
          equation={tex`Z(z) = Z_0\,\frac{1+\rho(z)}{1-\rho(z)} \qquad \ell = \tfrac{\lambda}{4}:\; Z_e = \frac{Z_0^2}{Z_L} \qquad \ell = \tfrac{\lambda}{2}:\; Z_e = Z_L`}
        />
      </ProseSection>

      <ProseSection id="extrema" title="Maxima and minima">
        <P>{tex`The dotted black line on the polar plane runs from $-1$ to the crimson ring, so its length is $|1 + \rho(z)|$. At the probe, the voltage amplitude on the black $|V(z)|$ curve equals the incident amplitude $|V^+(z)|$ times that length. Drag the ring around the circle and watch the dotted line stretch to its maximum on the positive real axis at $0^\circ$ and shrink to its minimum at $180^\circ$.`}</P>
        <P>{tex`Because one full turn of $\rho$ takes half a wavelength of line, consecutive voltage maxima sit $\lambda/2$ apart and each minimum sits $\lambda/4$ from its neighboring maximum, as the brackets above the black curve show. Where $\rho$ crosses the real axis at $0^\circ$ and $180^\circ$, the impedance is purely resistive and reaches its largest and smallest values on the line. The ratio between the voltage maximum and minimum is the standing-wave ratio, written ROE.`}</P>
        <EquationReveal
          sentence={tex`The voltage amplitude $|V|$ equals the incident amplitude times the distance from $-1$ to $\rho$. The ratio of its maximum to its minimum is the ROE, and the impedance at a maximum is $Z_0$ times that ratio.`}
          equation={tex`|V(z)| = |V^+(z)|\,\bigl|1+\rho(z)\bigr| \qquad \mathrm{ROE} = \frac{|V|_{\max}}{|V|_{\min}} = \frac{1+|\rho_L|}{1-|\rho_L|} \qquad Z_{\max} = Z_0\,\mathrm{ROE},\quad Z_{\min} = \frac{Z_0}{\mathrm{ROE}}`}
        />
        <P>{tex`June 2026 P3 gives $\rho$ at a single point and asks for the load, the input impedance, the ROE, and every voltage maximum and minimum. Every answer comes from walking around this circle.`}</P>
        <p>
          <Link
            to="/exams/june-2026-p3"
            className="inline-flex items-center gap-2 text-[16px] underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
          >
            Work June 2026 P3 step by step
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </p>
      </ProseSection>

      <ProseSection
        id="bounces"
        title={tex`The incident wave when $R_g \neq Z_0$`}
      >
        <P>{tex`When a generator first switches on, it cannot see the load yet and sees only the line impedance $Z_0$, so the first wave it launches has voltage $V_g Z_0/(Z_0 + R_g)$. In a time-domain transient, that single wave is the exact answer until the first reflection returns.`}</P>
        <P>{tex`In sinusoidal steady state, those reflections have been bouncing between both ends for a long time. Each wave returning to the input reflects off the generator with coefficient $\rho_g = (R_g - Z_0)/(R_g + Z_0)$ and adds onto the incident wave. Summing all of those round trips multiplies the first wave by $1/(1 - \rho_g \rho_e)$, and the incident-wave readout under the workbench shows both factors side by side.`}</P>
        <EquationReveal
          sentence={tex`The steady-state incident wave at the input is the first wave multiplied by the sum of all round trips.`}
          equation={tex`V_e^+ = \underbrace{\frac{V_g}{2}\,(1-\rho_g)}_{\text{first wave}}\;\underbrace{\frac{1}{1-\rho_g\,\rho_e}}_{\text{round trips}} \qquad \rho_g = \frac{R_g - Z_0}{R_g + Z_0}`}
        />
        <P>{tex`In November 2025 P4, the first wave alone is $3.333\angle 90^\circ$ V, but with $\rho_g = 1/3$ and $\rho_e = -j/2$ the round trips shift it to $0.54 + j3.24$ V. A canonical generator is matched to the line with $R_g = Z_0$, which makes $\rho_g = 0$ so no echo reflects at the input and the round-trip factor is 1.`}</P>
        <PresetButton
          label="Load November 2025 P4–P5"
          onClick={() => {
            load('nov-2025-p4')
          }}
        />
      </ProseSection>

      <ProseSection id="power" title="Power, rms and peak">
        <P>{tex`A canonical generator delivers all of its available power into the incident wave, and the load absorbs whatever fraction does not reflect back. With rms phasors, that incident power is $P^+ = |V_g|^2/(4Z_0)$. With peak phasors, every power formula carries an extra factor of $1/2$.`}</P>
        <P>{tex`Switch the phasor amplitude control on the workbench between rms and peak. Every voltage keeps the same number, while every power readout drops by half. Exam statements specify the convention once, either in words such as "expressats en valor de pic" or by writing the source in time as $10\cos(\omega t + \pi/2)$.`}</P>
        <EquationReveal
          sentence={tex`The load receives the incident power arriving at the end minus the reflected power. On a lossy line, the line dissipates the difference between the power entering at the input and the power reaching the load.`}
          equation={tex`P_L = P^+_L\,\bigl(1-|\rho_L|^2\bigr) \qquad P^+ = \frac{|V^+|^2}{Z_0}\ \text{(rms)} = \frac{|V^+|^2}{2Z_0}\ \text{(peak)} \qquad P_{\text{line}} = P^+_e\bigl(1-|\rho_e|^2\bigr) - P_L`}
        />
      </ProseSection>

      <PredictionPrompt
        id="check"
        eyebrow="Check yourself"
        question={tex`The canonical generator is replaced by one with $R_g = 3Z_0$, and nothing else changes. What happens to the ROE on the line?`}
        options={[
          'It rises, because the generator also reflects waves',
          'It stays the same',
          'It falls, because less power enters the line',
        ]}
        correct={1}
        explanation={tex`The ROE depends only on $|\rho_L|$, which is fixed by the load and $Z_0$. Changing $R_g$ scales the entire incident wave by a single constant, so the black $|V(z)|$ curve shifts up or down while the ratio of its maximum to its minimum stays unchanged. Switch the generator control on the workbench to see the curve change height without changing shape.`}
      />

      <div className="mt-12 flex flex-wrap gap-3">
        <Link
          to="/exams/june-2026-p3"
          className="inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2.5 text-[15px] text-card hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          June 2026 P3–P4, step by step
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/exams/nov-2025-p4"
          className="inline-flex items-center gap-2 rounded-md border border-border-strong px-4 py-2.5 text-[15px] hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          November 2025 P4–P5
        </Link>
      </div>
    </LessonLayout>
  )
}

export { StandingWavesPage }
