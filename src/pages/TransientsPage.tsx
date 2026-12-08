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
      lead={tex`Close the switch and the generator sees only the line impedance $Z_0$ for one full round trip $2T$. After that, every step on the line happens when a wave hits an end and reflects back.`}
      toc={toc}
    >
      <BounceWorkbench />

      <PredictionPrompt
        id="predict"
        eyebrow="Predict before checking"
        question={tex`A 5 V step behind $R_g = 100\ \Omega$ drives a $50\ \Omega$ line that ends in a short circuit. What current enters the line just after $t = 0$?`}
        options={['33.3 mA', '50 mA', '0 mA, because the short takes it all']}
        correct={0}
        explanation={tex`Until $t = 2T$, no echo has returned from the load, so the generator sees only $Z_0$ and launches $I_1^+ = V_g/(R_g + Z_0) = 5/150\ \text{A} = 33.3\ \text{mA}$. The short circuit only determines the reflection that starts back at $t = T$. Set $R_L$ to $0\ \Omega$ on the workbench and check the first copper line at the bottom of the diagram.`}
      />

      <ProseSection id="ends" title="What each end sends back">
        <P>{tex`When a forward copper wave reaches the load, Ohm's law at $R_L$ forces the total voltage and current to match the load resistance. To satisfy that condition, the load launches a backward blue dashed wave whose voltage is $\rho_L$ times the wave that arrived. When that echo returns to the input, the generator resistance $R_g$ reflects it forward again with coefficient $\rho_g$.`}</P>
        <P>{tex`A current wave carries the sign of its travel direction, so a wave heading back toward the generator has current $-V^-/Z_0$. Because of that minus sign, current mode labels the top of the diagram with $-\rho_g$ and $-\rho_L$. Switch between Current and Voltage on the workbench and compare the numbers on the same segment.`}</P>
        <EquationReveal
          sentence={tex`Each end reflects a voltage wave by $\rho$, and reflects a current wave by $-\rho$.`}
          equation={tex`\rho_g = \frac{R_g - Z_0}{R_g + Z_0},\quad \rho_L = \frac{R_L - Z_0}{R_L + Z_0} \qquad V^- = \rho\,V^+,\quad I^- = -\rho\,I^+ \qquad V_1^+ = V_g\,\frac{Z_0}{Z_0 + R_g}`}
        />
      </ProseSection>

      <ProseSection id="reading" title="Reading the diagram">
        <P>{tex`Each spot inside the diagram represents one position $z$ across the line at one time $t$ upward. Every copper or blue segment passing below that spot has already arrived there, so the voltage or current at that instant is the sum of their labels. Dragging the crimson horizontal line evaluates that sum across the whole line and plots the step profile below.`}</P>
        <P>{tex`Select the April 2026 P3 preset and keep the crimson line at $2.75T$. The third wave left the generator at $2T$ and has traveled three quarters of the 18 m line, reaching 13.5 m. Behind that wavefront three waves add up to 132.57 mA, while ahead of it only two waves have arrived, giving 137.14 mA. That single step in the bottom plot is the exam answer.`}</P>
        <P>{tex`The staircase on the right runs the same sum at the load $z = \ell$ as time moves upward. April 2025 P3 asks for that curve up to $6\ \mu\text{s}$, where the load current stays at 0 until $T$, jumps to 37.04 mA, and settles to 35.67 mA from $3T$ onward.`}</P>
      </ProseSection>

      <ProseSection id="steady" title="Where it settles">
        <P>{tex`Each round trip multiplies the wave amplitude by $\rho_g\rho_L$. Unless both ends reflect everything, $|\rho_g\rho_L| < 1$ and the bounces form a converging geometric series. After enough trips the line drops out of the circuit, leaving only the generator connected directly to the load, at the level marked by the dotted steady-state lines.`}</P>
        <EquationReveal
          sentence={tex`In steady state, the transmission line drops out and only the generator and load remain.`}
          equation={tex`V_L(\infty) = V_1^+\,(1+\rho_L)\bigl(1 + \rho_g\rho_L + (\rho_g\rho_L)^2 + \cdots\bigr) = V_1^+\,\frac{1+\rho_L}{1-\rho_g\rho_L} = V_g\,\frac{R_L}{R_g + R_L}`}
        />
        <P>{tex`In sinusoidal steady state, that same geometric series returns with complex phases attached, producing the round-trip factor $1/(1-\rho_g\rho_e)$ on the incident wave.`}</P>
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
