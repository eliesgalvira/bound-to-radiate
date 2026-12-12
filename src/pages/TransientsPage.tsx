import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { EquationReveal } from '@/components/EquationReveal.tsx'
import { BounceWorkbench } from '@/components/figures/BounceWorkbench.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import type { TocItem } from '@/components/LessonToc.tsx'
import { MathText } from '@/components/MathText.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import {
  aprilSnapshotQuestion,
  aprilSnapshot,
  defaultTransientState,
} from '@/content/transient-presets.ts'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'The question' },
  { id: 'workbench', title: 'Follow the echo' },
  { id: 'predict', title: 'The first current' },
  { id: 'ends', title: 'Why a wave turns back' },
  { id: 'reading', title: 'A slice through time' },
  { id: 'snapshot', title: 'April 2026 P3' },
  { id: 'steady', title: 'Where it settles' },
]

function TransientsPage() {
  const [example, setExample] = useState(0)
  return (
    <LessonLayout
      eyebrow="Unit 02 / Transients"
      title="Bounces on a line"
      lead={tex`How soon can the generator tell a short circuit from a matched load? Try both. Drag the red line up and watch the current at the left end.`}
      toc={toc}
    >
      <BounceWorkbench
        key={example}
        initial={example === 0 ? defaultTransientState : aprilSnapshot.state}
      />

      <PredictionPrompt
        id="predict"
        eyebrow="Predict the first reading"
        question={tex`A $5\ \text{V}$ source with $100\ \Omega$ of internal resistance drives a $50\ \Omega$ line. The far end is shorted. What current leaves the generator just after switch-on?`}
        options={['33.3 mA', '50 mA', '0 mA']}
        correct={0}
        explanation={tex`The first wave needs one trip $T$ to reach the short and another to bring news back. Until $2T$, the generator drives just $Z_0$. Divide $5\ \text{V}$ by $100+50\ \Omega$ to get $33.3\ \text{mA}$. The $50\ \text{mA}$ reading comes only after the echoes settle.`}
      />

      <ProseSection id="ends" title="Why a wave turns back">
        <P>{tex`Choose Short, then Voltage. Watch the right end at $T$, the time it takes to cross the cable once. A copper wave brings voltage to a point where the two wires touch. How can the voltage there stay zero?`}</P>
        <P>{tex`The short launches an equal, upside-down wave. The two voltages cancel. Now switch to Current. The blue wave has reversed both its voltage and its direction of travel, so the two currents add. That double reversal is the minus sign in $I^-=-V^-/Z_0$.`}</P>
        <P>{tex`Choose Match load. The incoming wave already has the voltage-to-current ratio the load demands, so the dashed path disappears. Any other resistance needs an echo just large enough to bring the ratio to $R_L$.`}</P>
        <EquationReveal
          sentence={tex`Add the two voltages and subtract the returning wave’s contribution to current. Solve Ohm’s law at the load for the fraction of voltage that comes back.`}
          equation={tex`V^++V^-=R_L\,\frac{V^+-V^-}{Z_0} \qquad \rho_L=\frac{V^-}{V^+}=\frac{R_L-Z_0}{R_L+Z_0} \qquad I^-=-\rho_L I^+`}
        />
        <P>{tex`The echo finds a second boundary at the generator. The source voltage has held steady since switch-on, so only its internal resistance responds to the arriving change. Swap $R_L$ for $R_g$ to get the next reflection.`}</P>
        <EquationReveal
          sentence={tex`The source and line divide the original step. On later visits only the mismatch at the generator determines what goes back out.`}
          equation={tex`V_1^+=V_g\frac{Z_0}{R_g+Z_0} \qquad \rho_g=\frac{R_g-Z_0}{R_g+Z_0}`}
        />
      </ProseSection>

      <ProseSection id="reading" title="A slice through time">
        <P>{tex`Read upward from the bottom left. A diagonal crosses the width of the line in one trip. Hold a finger at one position and count every diagonal below the red line. Add their signed labels to get the reading there.`}</P>
        <P>{tex`Now look across the cable at that same instant. Where the red line cuts a diagonal, one side has seen an extra wave. Follow the red dots straight down to the step in the snapshot. Drag the time line upward and the step moves sideways.`}</P>
        <P>{tex`The staircase on the right keeps a history at the load. In April 2025 P3 the first wave arrives at $T=1.75\ \mu\text{s}$, raising the current from zero to $37.04\ \text{mA}$. At $3T$ it drops to $35.67\ \text{mA}$. That’s the last change before the exam’s cutoff at $6\ \mu\text{s}$. The dotted line marks the eventual $35.71\ \text{mA}$.`}</P>
      </ProseSection>

      <ProseSection id="snapshot" title="April 2026 P3">
        <blockquote
          className="border-y border-border-strong py-4 font-serif text-xl leading-7"
          lang="ca"
        >
          <MathText text={aprilSnapshotQuestion} />
        </blockquote>
        <P>{tex`A $20\ \text{V}$ step behind $50\ \Omega$ drives an $18\ \text{m}$ line ending in $100\ \Omega$. One crossing takes $80\ \text{ns}$. At $220\ \text{ns}$ the wave has made two full crossings and three quarters of a third. Sketch the step before you add the currents.`}</P>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-sm border border-border-strong bg-card px-3 py-2 text-sm hover:border-foreground focus-visible:outline-ring"
          onClick={() => {
            setExample((value) => value + 1)
            document.getElementById('workbench')?.scrollIntoView()
          }}
        >
          Show the 220 ns snapshot{' '}
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
        <EquationReveal
          sentence={tex`Two waves have crossed the whole cable. The third has only reached $13.5\ \text{m}$, so add its negative current on the generator side alone.`}
          equation={tex`I_1^+=160\ \text{mA} \qquad I_2^-=-\rho_L I_1^+=-22.86\ \text{mA} \qquad I_3^+=-\rho_g I_2^-=-4.57\ \text{mA} \qquad I(z<13.5\,\text{m})=132.57\ \text{mA} \qquad I(z>13.5\,\text{m})=137.14\ \text{mA}`}
        />
      </ProseSection>

      <ProseSection id="steady" title="Where it settles">
        <P>{tex`Follow two consecutive copper arrows. Between them the wave has bounced once at each end. The next arrow is the previous one multiplied by $\rho_L\rho_g$. If the product is negative the corrections alternate. If its magnitude is less than one they eventually die away.`}</P>
        <P>{tex`At the load, each arrival brings its own reflection at that same instant. Together they contribute $1+\rho_L$ times the arriving voltage. Add all these pairs and the line impedance drops out.`}</P>
        <EquationReveal
          sentence={tex`For a constant step on an ideal line, the converging series gives the same final current as a wire connecting the two resistances.`}
          equation={tex`V_L(\infty)=V_1^+(1+\rho_L)\sum_{n=0}^{\infty}(\rho_g\rho_L)^n \qquad V_L(\infty)=V_1^+\frac{1+\rho_L}{1-\rho_g\rho_L} \qquad I(\infty)=\frac{V_g}{R_g+R_L}`}
        />
        <P>{tex`For April 2026 P3 that gives $20\ \text{V}/150\ \Omega=133.33\ \text{mA}$ everywhere. Now imagine the source oscillating. Each return has picked up a phase shift, so the same series adds arrows that can turn.`}</P>
        <p>
          <Link
            to="/standing-waves#bounces"
            className="inline-flex items-center gap-2 text-[16px] underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
          >
            Follow the same round trips with a sinusoidal source
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </p>
      </ProseSection>
    </LessonLayout>
  )
}

export { TransientsPage }
