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
      lead={tex`Seen through a quarter wavelength of line, a short circuit looks like an open circuit. On the plane below that is half a turn: walking toward the generator turns $\rho$ clockwise, 720° for every wavelength.`}
      toc={toc}
    >
      <StandingWaveWorkbench requestedPreset={request} />

      <PredictionPrompt
        id="predict"
        eyebrow="Predict, then check on the workbench"
        question={tex`A line shorted at the load is $\lambda/4$ long. Where does $\rho_e$ land on the plane?`}
        options={[
          'On −1, where the short is',
          'On +1, the opposite end of the axis',
          'At the centre',
        ]}
        correct={1}
        explanation={tex`A quarter wavelength turns $\rho$ by $720^\circ \times 0.25 = 180^\circ$. The short sits at $-1$, so $\rho_e$ lands on $+1$. There $1 - \rho_e = 0$ and $Z_e$ has no finite value: the input behaves as an open circuit.`}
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
        <P>{tex`Every point of the line has its own reflection coefficient: the reflected wave divided by the incident wave, both measured at that point. At the load it is $\rho_L$, the disc you can drag.`}</P>
        <P>{tex`Step a distance $d$ toward the generator. The incident wave reaches that point $\beta d$ earlier than it reaches the load, and the reflected wave reaches it $\beta d$ later, so their ratio loses $2\beta d$ of phase. With $\beta = 2\pi/\lambda$ that is 720° per wavelength, clockwise. The dashed path on the plane is the trip from the load to the input, and the ring is wherever the probe stands.`}</P>
        <P>{tex`Turn up the attenuation. Each wave now shrinks by $e^{-\alpha d}$ on its way, the incident one going and the reflected one coming back, so $|\rho|$ falls by $e^{-2\alpha d}$ and the circle closes into a spiral. The generator sees a better match than the load really is.`}</P>
        <EquationReveal
          sentence={tex`Walking toward the generator multiplies $\rho$ by $e^{-2\alpha d}$ and turns it clockwise by $720^\circ\, d/\lambda$.`}
          equation={tex`\rho(z) = \rho_L\, e^{2\gamma z},\qquad z = -d:\quad \rho(d) = \rho_L\, e^{-2\alpha d}\, e^{-j 4\pi d/\lambda}`}
        />
        <P>{tex`The impedance at a point depends on $\rho$ there and nothing else. On the plane, $1 + \rho$ is the arrow from $-1$ to the point and $1 - \rho$ the arrow from the point to $+1$, and $Z$ is $Z_0$ times their ratio. Half a turn swaps the two arrows, which is why a $\lambda/4$ section inverts the load. A full turn, $\lambda/2$ of line, gives the load back.`}</P>
        <EquationReveal
          sentence={tex`The impedance is $Z_0$ times the ratio of the arrow from $-1$ to the arrow to $+1$.`}
          equation={tex`Z(z) = Z_0\,\frac{1+\rho(z)}{1-\rho(z)} \qquad \ell = \tfrac{\lambda}{4}:\; Z_e = \frac{Z_0^2}{Z_L} \qquad \ell = \tfrac{\lambda}{2}:\; Z_e = Z_L`}
        />
      </ProseSection>

      <ProseSection id="extrema" title="Maxima and minima">
        <P>{tex`The dotted segment on the plane runs from $-1$ to the probe. Its length is $|1 + \rho(z)|$, and the voltage at the probe is the incident amplitude times that length. Drag the ring around and watch the black curve follow: the segment is longest when $\rho$ crosses the positive real axis and shortest when it crosses the negative one.`}</P>
        <P>{tex`So a maximum sits wherever the phase of $\rho$ is 0° and a minimum wherever it is 180°. One full turn of $\rho$ takes $\lambda/2$ of line, which puts consecutive maxima $\lambda/2$ apart and each minimum $\lambda/4$ from the maximum before it. At those points $\rho$ is real, so the impedance is real too, the largest and the smallest on the line.`}</P>
        <EquationReveal
          sentence={tex`$|V|$ is the incident amplitude times the distance from $-1$. Its largest and smallest values set the standing-wave ratio, and the impedance at a maximum is $Z_0$ times that ratio.`}
          equation={tex`|V(z)| = |V^+(z)|\,\bigl|1+\rho(z)\bigr| \qquad \mathrm{ROE} = \frac{|V|_{\max}}{|V|_{\min}} = \frac{1+|\rho_L|}{1-|\rho_L|} \qquad Z_{\max} = Z_0\,\mathrm{ROE},\quad Z_{\min} = \frac{Z_0}{\mathrm{ROE}}`}
        />
        <P>{tex`June 2026 P3 gives $\rho$ at one point of the line and asks for the load, the input impedance, the ROE and every maximum and minimum. All of it comes from walking around this circle.`}</P>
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
        <P>{tex`When the generator switches on it sees only $Z_0$, so the first wave it launches is $V_g Z_0/(Z_0 + R_g)$. In a transient problem that is the answer until the first echo comes back.`}</P>
        <P>{tex`In steady state the echoes have been coming back for a long time. Each one that reaches the generator is reflected with $\rho_g$ and sent down the line again, on top of the incident wave. Adding up every round trip multiplies the first wave by $1/(1 - \rho_g \rho_e)$. The readout under the figure shows both numbers.`}</P>
        <EquationReveal
          sentence={tex`The incident wave at the input is the first wave times the sum of all its round trips.`}
          equation={tex`V_e^+ = \underbrace{\frac{V_g}{2}\,(1-\rho_g)}_{\text{first wave}}\;\underbrace{\frac{1}{1-\rho_g\,\rho_e}}_{\text{round trips}} \qquad \rho_g = \frac{R_g - Z_0}{R_g + Z_0}`}
        />
        <P>{tex`In November 2025 P4 the first wave alone is $3.333\angle 90^\circ$ V. With $\rho_g = 1/3$ and $\rho_e = -j/2$ the round trips turn it into $0.54 + j3.24$ V, the value the official solution prints. A canonical generator has $R_g = Z_0$, so $\rho_g = 0$ and the factor is exactly 1.`}</P>
        <PresetButton
          label="Load November 2025 P4–P5"
          onClick={() => {
            load('nov-2025-p4')
          }}
        />
      </ProseSection>

      <ProseSection id="power" title="Power, rms and peak">
        <P>{tex`A canonical generator puts all its available power into the incident wave, and the load keeps whatever does not come back. With rms phasors $P^+ = |V_g|^2/(4Z_0)$; with peak phasors every power formula carries an extra factor of $1/2$.`}</P>
        <P>{tex`Switch between rms and peak on the workbench. The voltages keep their numbers and every power halves. Exams state which one they use, sometimes only once in the statement: "expressats en valor de pic", or a source written as $10\cos(\omega t + \pi/2)$.`}</P>
        <EquationReveal
          sentence={tex`The load receives the incident power minus the reflected power. On a lossy line, the line keeps the difference between what enters and what arrives.`}
          equation={tex`P_L = P^+_L\,\bigl(1-|\rho_L|^2\bigr) \qquad P^+ = \frac{|V^+|^2}{Z_0}\ \text{(rms)} = \frac{|V^+|^2}{2Z_0}\ \text{(peak)} \qquad P_{\text{line}} = P^+_e\bigl(1-|\rho_e|^2\bigr) - P_L`}
        />
      </ProseSection>

      <PredictionPrompt
        id="check"
        eyebrow="Check yourself"
        question={tex`The canonical generator is replaced by one with $R_g = 3Z_0$, and nothing else changes. What happens to the ROE on the line?`}
        options={[
          'It rises, because the generator reflects too',
          'It stays the same',
          'It falls, because less power enters',
        ]}
        correct={1}
        explanation={tex`The ROE depends only on $|\rho_L|$. The generator sets how tall the incident wave is, so the whole envelope scales by the same factor and the ratio of its maximum to its minimum stays put. Switch the generator on the workbench and watch the envelope change height and keep its shape.`}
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
