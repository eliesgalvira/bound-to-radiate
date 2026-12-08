import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { EquationReveal } from '@/components/EquationReveal.tsx'
import { BounceWorkbench } from '@/components/figures/BounceWorkbench.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import type { TocItem } from '@/components/LessonToc.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'The question' },
  { id: 'workbench', title: 'Workbench' },
  { id: 'predict', title: 'Predict' },
  { id: 'ends', title: 'What each end sends back' },
  { id: 'reading', title: 'Reading the diagram' },
  { id: 'steady', title: 'Where it settles' },
]

function TransientsPage() {
  return (
    <LessonLayout
      eyebrow="Unit 02, Tema 2A"
      title="Bounces on a line"
      lead={tex`Close the switch and the generator cannot know what sits at the far end. For one full round trip it sees only $Z_0$. After that, every event on the line is a wave reaching an end and splitting into a part that stays and a part that turns back.`}
      toc={toc}
    >
      <BounceWorkbench />

      <PredictionPrompt
        id="predict"
        eyebrow="Predict"
        question={tex`A 5 V step behind $R_g = 100\ \Omega$ drives a $50\ \Omega$ line that ends in a short circuit. What current enters the line just after $t = 0$?`}
        options={['33.3 mA', '50 mA', '0 mA, the short takes it all']}
        correct={0}
        explanation={tex`Until $2T$ the generator only sees $Z_0$, so $I^+ = V_g/(R_g + Z_0) = 5/150$ A $= 33.3$ mA. The short circuit decides what comes back, and nothing has come back yet. Set $R_L$ to 0 on the workbench and look at the bottom segment of the diagram.`}
      />

      <ProseSection id="ends" title="What each end sends back">
        <P>{tex`A wave that reaches the load is split in two. The load voltage is the sum of the wave that arrived and the one that leaves, and Ohm's law at the load fixes their ratio at $\rho_L$. The generator does the same with $\rho_g$ for every wave that comes back to it.`}</P>
        <P>{tex`Current waves carry a sign for their direction: a wave going back toward the generator has current $-V^-/Z_0$. That is why the diagram, in current mode, labels the ends with $-\rho_g$ and $-\rho_L$. Switch between voltage and current and compare the labels on the same segment.`}</P>
        <EquationReveal
          sentence={tex`Each end returns $\rho$ times the voltage wave that reaches it, and $-\rho$ times the current wave.`}
          equation={tex`\rho_g = \frac{R_g - Z_0}{R_g + Z_0},\quad \rho_L = \frac{R_L - Z_0}{R_L + Z_0} \qquad V^- = \rho\,V^+,\quad I^- = -\rho\,I^+ \qquad V_1^+ = V_g\,\frac{Z_0}{Z_0 + R_g}`}
        />
      </ProseSection>

      <ProseSection id="reading" title="Reading the diagram">
        <P>{tex`Pick a point of the line and a moment: a position across and a height on the diagram. Every wave segment that passes below that spot has already reached the point, and the value there is the sum of their labels. The crimson cursor does this for every point at once and draws the result at the bottom.`}</P>
        <P>{tex`Load April 2026 P3 and leave the cursor at $2.75T$. The third wave left the generator at $2T$ and has covered three quarters of the line, 13.5 of 18 m. Behind its front three waves add up to 132.57 mA; ahead of it only two, 137.14 mA. That step in the bottom trace is the exam's answer.`}</P>
        <P>{tex`On the right the same sum runs at the load, upward in time. April 2025 P3 asks for that trace up to $6\ \mu$s: zero until $T$, then 37.04 mA, then 35.67 mA from $3T$.`}</P>
      </ProseSection>

      <ProseSection id="steady" title="Where it settles">
        <P>{tex`Every round trip multiplies the wave by $\rho_g\rho_L$, which is smaller than 1 in size unless both ends reflect everything, so the sum is a geometric series. After many trips the line disappears from the answer and the circuit is the generator and the load alone. The dotted lines on the diagram mark that value.`}</P>
        <EquationReveal
          sentence={tex`The steady state is the circuit without the line.`}
          equation={tex`V_L(\infty) = V_1^+\,(1+\rho_L)\bigl(1 + \rho_g\rho_L + (\rho_g\rho_L)^2 + \cdots\bigr) = V_1^+\,\frac{1+\rho_L}{1-\rho_g\rho_L} = V_g\,\frac{R_L}{R_g + R_L}`}
        />
        <P>{tex`In sinusoidal steady state the same series reappears, with phases attached. It is the factor $1/(1-\rho_g\rho_e)$ on the incident wave.`}</P>
        <p>
          <Link
            to="/standing-waves#bounces"
            className="inline-flex items-center gap-2 text-[16px] underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
          >
            The same series on the standing-wave workbench
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </p>
      </ProseSection>
    </LessonLayout>
  )
}

export { TransientsPage }
