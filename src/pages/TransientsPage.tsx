import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { EquationReveal } from '@/components/EquationReveal.tsx'
import { BounceWorkbench } from '@/components/figures/BounceWorkbench.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { MathText } from '@/components/MathText.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'
import {
  aprilSnapshotQuestion,
  aprilSnapshot,
  defaultTransientState,
} from '@/content/transient-presets.ts'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'Overview' },
  { id: 'workbench', title: 'Bounce diagram', depth: 2 },
  { id: 'predict', title: 'Predict: initial current', depth: 2 },
  { id: 'ends', title: 'Reflections at the ends' },
  { id: 'reading', title: 'Reading a bounce diagram' },
  { id: 'snapshot', title: 'Example: April 2026 P3', depth: 2 },
  { id: 'steady', title: 'Steady state' },
]

function TransientsPage() {
  const [example, setExample] = useState(0)
  return (
    <LessonLayout
      eyebrow="Unit 02 / Transients"
      title="Transients and bounce diagrams"
      lead={tex`When a switch closes, a signal travels at finite speed down the line. Until the first reflection returns at $t = 2T$, the generator sees only $Z_0$ and cannot tell what load sits at the far end.`}
      toc={toc}
    >
      <BounceWorkbench
        key={example}
        initial={example === 0 ? defaultTransientState : aprilSnapshot.state}
      />

      <PredictionPrompt
        id="predict"
        eyebrow="Predict first"
        question={tex`A $5\ \text{V}$ source with $R_g = 100\ \Omega$ drives a $50\ \Omega$ line ended in a short circuit. What current leaves the generator right after switch-on?`}
        options={['33.3 mA', '50 mA', '0 mA']}
        correct={0}
        explanation={tex`The wavefront needs one transit time $T$ to reach the short and another $T$ for the reflection to return. For $0 < t < 2T$, the generator drives a resistance equal to $Z_0 = 50\ \Omega$, so $I_1^+ = 5/(100 + 50) = 33.3\ \text{mA}$. The DC short-circuit current of $50\ \text{mA}$ only appears after the bounces die out.`}
      />

      <ProseSection id="ends" title="Reflections at the ends">
        <P>{tex`Select Short and Voltage above, and watch the right end at $t = T$. The incoming copper wave carries voltage $V_1^+$ into a short circuit where the conductors touch and total voltage must remain zero. To enforce $V = 0$ at $z = \ell$, the short launches a reflected wave with $V_2^- = -V_1^+$ so that $V_1^+ + V_2^- = 0$.`}</P>
        <P>{tex`Now switch to Current. A reflected wave travels toward $-z$, so its current is $I^- = -V^-/Z_0$. Because the short reverses both the voltage sign and the direction of travel, the two minus signs cancel and the currents add: $I_2^- = +I_1^+$, doubling the current at the short.`}</P>
        <P>{tex`Select Match load ($R_L = Z_0$). The incoming wave already has $V^+/I^+ = Z_0 = R_L$, so Ohm's law at the load is satisfied with zero reflection and the dashed path vanishes. For any other load resistance, the load launches just enough reflected wave to bring $(V^+ + V^-)/(I^+ + I^-)$ equal to $R_L$.`}</P>
        <EquationReveal
          sentence={tex`Apply Ohm's law to the total voltage and total current at the load to find the voltage reflection coefficient $\rho_L$.`}
          equation={tex`V^++V^-=R_L\,\frac{V^+-V^-}{Z_0} \qquad \rho_L=\frac{V^-}{V^+}=\frac{R_L-Z_0}{R_L+Z_0} \qquad I^-=-\rho_L I^+`}
        />
        <P>{tex`When that reflected wave arrives back at the generator at $t = 2T$, the DC source voltage is constant, so incremental changes see only $R_g$. Replacing $R_L$ with $R_g$ gives the generator reflection coefficient $\rho_g$.`}</P>
        <EquationReveal
          sentence={tex`The voltage divider of $R_g$ and $Z_0$ sets the first wave; $\rho_g$ sets every later re-reflection at the source.`}
          equation={tex`V_1^+=V_g\frac{Z_0}{R_g+Z_0} \qquad \rho_g=\frac{R_g-Z_0}{R_g+Z_0}`}
        />
      </ProseSection>

      <ProseSection id="reading" title="Reading a bounce diagram">
        <P>{tex`Read upward from the bottom left ($z = 0, t = 0$). Each diagonal represents one wavefront crossing the line in time $T = \ell / v$. To find the voltage or current at any point $(z, t)$, pick that vertical column on the diagram and sum the signed labels of every diagonal below the red time line.`}</P>
        <P>{tex`Looking horizontally along the red line gives the spatial snapshot below the lattice. Wherever the red line intersects a diagonal, the region behind the wavefront already includes that wave while the region ahead of it has not seen it yet, producing the step in the bottom plot. Drag the time cursor upward to watch that step sweep back and forth.`}</P>
        <P>{tex`The staircase on the right records the load waveform $I_L(t)$ or $V_L(t)$. For example, in April 2025 P3 the first wave reaches the load at $T = 1.75\ \mu\text{s}$ and jumps the current from $0$ to $37.04\ \text{mA}$ (both $I_1^+$ and its immediate reflection $I_2^-$ add at the load). At $3T = 5.25\ \mu\text{s}$ it steps down to $35.67\ \text{mA}$, which is the final step before the $6\ \mu\text{s}$ cutoff, already close to the $35.71\ \text{mA}$ steady state.`}</P>
      </ProseSection>

      <ProseSection id="snapshot" title="Example: April 2026 P3" depth={2}>
        <blockquote
          className="border-y border-border-strong py-4 font-serif text-xl leading-7"
          lang="ca"
        >
          <MathText text={aprilSnapshotQuestion} />
        </blockquote>
        <P>{tex`A $20\ \text{V}$ step with $R_g = 50\ \Omega$ drives an $18\ \text{m}$ line ($Z_0 = 75\ \Omega$, $\varepsilon_r = 1.78$) ended in $R_L = 100\ \Omega$. One transit takes $T = \ell\sqrt{\varepsilon_r}/c = 80\ \text{ns}$. At $t = 220\ \text{ns} = 2.75T$, two waves have crossed the entire line and the third wave has travelled $0.75 \times 18\ \text{m} = 13.5\ \text{m}$ from the generator.`}</P>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-sm border border-border-strong bg-card px-3 py-2 text-sm hover:border-foreground focus-visible:outline-ring"
          onClick={() => {
            setExample((value) => value + 1)
            document.getElementById('workbench')?.scrollIntoView()
          }}
        >
          Load 220 ns snapshot{' '}
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
        <EquationReveal
          sentence={tex`Waves 1 and 2 cover the whole cable; wave 3 only covers $z < 13.5\ \text{m}$, creating a step there.`}
          equation={tex`I_1^+=160\ \text{mA} \qquad I_2^-=-\rho_L I_1^+=-22.86\ \text{mA} \qquad I_3^+=-\rho_g I_2^-=-4.57\ \text{mA} \qquad I(z<13.5\,\text{m})=132.57\ \text{mA} \qquad I(z>13.5\,\text{m})=137.14\ \text{mA}`}
        />
      </ProseSection>

      <ProseSection id="steady" title="Steady state">
        <P>{tex`Compare any two consecutive copper arrows heading toward the load. Between them, the wave reflected once at $R_L$ and once at $R_g$, so each forward wave equals the previous one multiplied by $\rho_L\rho_g$. When $\rho_L\rho_g < 0$, the staircase overshoots and rings around the final value; as long as $|\rho_L\rho_g| < 1$, the bounces decay to zero.`}</P>
        <P>{tex`At the load, each arriving wave $V^+$ immediately creates $\rho_L V^+$, contributing $(1 + \rho_L)V^+$ to the load voltage. Summing the geometric series cancels $Z_0$ completely and recovers the ordinary DC voltage divider.`}</P>
        <EquationReveal
          sentence={tex`Summing all round trips on a lossless line yields the same final DC voltage and current as a direct wire between $R_g$ and $R_L$.`}
          equation={tex`V_L(\infty)=V_1^+(1+\rho_L)\sum_{n=0}^{\infty}(\rho_g\rho_L)^n \qquad V_L(\infty)=V_1^+\frac{1+\rho_L}{1-\rho_g\rho_L} \qquad I(\infty)=\frac{V_g}{R_g+R_L}`}
        />
        <P>{tex`In April 2026 P3, that gives $I(\infty) = 20\ \text{V}/(50 + 100)\ \Omega = 133.33\ \text{mA}$ everywhere along the line. With a sinusoidal source instead of a DC step, each round trip also picks up a phase delay $e^{-j2\beta\ell}$, turning this real sum into a complex sum of phasors.`}</P>
        <p>
          <Link
            to="/standing-waves#bounces"
            className="inline-flex items-center gap-2 text-[16px] underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
          >
            See the sinusoidal round-trip sum in Unit 03
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </p>
      </ProseSection>
    </LessonLayout>
  )
}

export { TransientsPage }
