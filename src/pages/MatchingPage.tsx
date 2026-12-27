import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { EnglishFigures } from '@/components/figures/EnglishFigures.tsx'
import { MatchingFigure } from '@/components/figures/MatchingFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import type { TocItem } from '@/components/LessonToc.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'The question' },
  { id: 'workbench', title: 'A path to the centre' },
  { id: 'predict', title: 'Two resistances' },
  { id: 'quarter', title: 'The quarter wave' },
  { id: 'element', title: 'One reactive element' },
  { id: 'stub', title: 'Stubs' },
  { id: 'lumped', title: 'Two lumped elements' },
  { id: 'band', title: 'Off the design frequency' },
  { id: 'smith', title: 'The Smith chart' },
  { id: 'final', title: 'In the final' },
]

function MatchingPage() {
  return (
    <LessonLayout
      eyebrow="Unit 04 / Impedance matching"
      title="A path to the centre"
      lead={tex`The red disc is a load that sends back part of every wave. Two parts that absorb nothing can bring it to the centre, where the echo is zero. Step through the path, then drag the load and watch the parts change.`}
      toc={toc}
    >
      <EnglishFigures>
        <MatchingFigure
          id="workbench"
          number="04"
          visual={{
            kind: 'matching',
            title: 'Eight ways to remove an echo',
            z0: 50,
            rl: 25,
            xl: 35,
            network: 'shunt-quarter',
            networks: [
              'shunt-quarter',
              'series-quarter',
              'quarter-shunt',
              'line-quarter',
              'line-shunt',
              'line-series',
              'l-shunt-first',
              'l-series-first',
            ],
            frequencyHz: 1e9,
            detune: true,
          }}
        />

        <PredictionPrompt
          id="predict"
          eyebrow="Predict before checking"
          question={tex`A $200\ \Omega$ resistance ends a $50\ \Omega$ line. Which quarter-wave section joins them without an echo?`}
          options={[tex`$100\ \Omega$`, tex`$125\ \Omega$`, tex`$150\ \Omega$`]}
          correct={0}
          explanation={tex`The section shows $Z_0'^2/200$ at its input, and that has to be $50\ \Omega$. So $Z_0' = \sqrt{50 \times 200} = 100\ \Omega$. It is twice one side and half of the other, the geometric mean. The average of the two, $125\ \Omega$, would leave $78\ \Omega$ at the input.`}
        />

        <ProseSection id="quarter" title="The quarter wave">
          <P>{tex`Choose B, then λ/4 and step to 1. The point slides until it reaches the horizontal axis, where the load is a plain resistance. Step to 2. A quarter wave of another impedance carries it to the centre.`}</P>
          <P>{tex`A quarter wave is half a turn of $\rho$, and half a turn swaps voltage and current. The section turns a resistance $R$ into $Z_0'^2/R$. You choose $Z_0'$ so that this equals $Z_0$. If the load still has a reactance, the section also inverts it and the point misses the axis, so something has to remove the reactance first.`}</P>
          <P>{tex`There are three ways to do that, and the finals have used all of them. A susceptance in parallel leaves $1/G_L$. A reactance in series leaves $R_L$. A piece of the same line waits for a voltage maximum or minimum, where the line looks like $Z_0\,\mathrm{ROE}$ or $Z_0/\mathrm{ROE}$. The section can also go first, straight on the load, and leave one susceptance to cancel at its input.`}</P>
          <EquationReveal
            sentence={tex`The impedance of the section is the geometric mean of the two resistances it joins.`}
            equation={tex`Z_e\big|_{\lambda/4} = \frac{Z_0'^2}{Z_L} \qquad Z_0' = \sqrt{Z_0 R} \qquad R = \frac{1}{G_L},\ \ R_L,\ \ Z_0\,\mathrm{ROE}\ \ \text{or}\ \ \frac{Z_0}{\mathrm{ROE}}`}
          />
        </ProseSection>

        <ProseSection id="element" title="One reactive element">
          <P>{tex`Choose Line, then B. The line turns the point clockwise at a constant distance from the centre. Somewhere on that turn the point crosses the circle $g = 1$. There the conductance is already the one of the line, and a single susceptance finishes the match.`}</P>
          <P>{tex`Every turn crosses the circle twice, once above the axis and once below. That is why there are two solutions. They have the same size of $B$ with opposite signs, so one needs a capacitor and the other a coil. With an element in series the circle to meet is $r = 1$, on the other side of the plane.`}</P>
          <EquationReveal
            sentence={tex`The distance to the centre fixes the susceptance at the crossing. The angle of the crossing fixes the length of the line.`}
            equation={tex`\bar Y_1 = 1 + j\bar B_1 \qquad \bar B_1 = \pm\frac{2|\rho_L|}{\sqrt{1 - |\rho_L|^2}} \qquad \ell = \frac{\lambda}{4\pi}\left[\pm\left(\frac{\pi}{2} + \arctan\frac{|\bar B_1|}{2}\right) + \varphi_L\right]`}
          />
          <P>{tex`Take the same sign in both formulas. If the length comes out negative, add $\lambda/2$, a full turn. $\bar B_1$ is what the line shows, so the element you connect has $-\bar B_1$.`}</P>
        </ProseSection>

        <ProseSection id="stub" title="Stubs">
          <P>{tex`A piece of line that ends in a short or an open circuit reflects everything. It absorbs no power and shows a pure reactance that depends on its length. That makes it a coil or a capacitor cut with scissors. The readout of each parallel element gives the length of the stub that does the same work.`}</P>
          <EquationReveal
            sentence={tex`Under a quarter wave a shorted stub is a coil and an open one is a capacitor. Another quarter wave swaps them.`}
            equation={tex`Z_{cc} = jZ_0\tan(\beta d) \qquad Z_{co} = -jZ_0\cot(\beta d) \qquad \bar Y_{cc} = -j\cot(\beta d) \qquad \bar Y_{co} = j\tan(\beta d)`}
          />
        </ProseSection>

        <ProseSection id="lumped" title="Two lumped elements">
          <P>{tex`Choose L, B on the load. No line is needed. The first element moves the point along its own circle until it meets $r = 1$ and the second one takes it to the centre. Now drag the load to the far left and the network stops working.`}</P>
          <P>{tex`An element in parallel cannot change the conductance. If $\bar G_L$ is above $1$ the point is inside the circle $g = 1$ and its track never leaves it, so it never meets $r = 1$. Then the series element has to go on the load. The two forbidden regions never overlap, so at least one of the two orders always works.`}</P>
          <EquationReveal
            sentence={tex`Compute the total susceptance or reactance that puts the point on the circle, then subtract what the load already has.`}
            equation={tex`\begin{aligned}\bar G_L < 1:&\quad \bar B = -\bar B_L \pm \sqrt{\bar G_L(1 - \bar G_L)}, & \bar X &= \frac{\bar B + \bar B_L}{\bar G_L^2 + (\bar B + \bar B_L)^2}\\ \bar R_L < 1:&\quad \bar X = -\bar X_L \pm \sqrt{\bar R_L(1 - \bar R_L)}, & \bar B &= \frac{\bar X + \bar X_L}{\bar R_L^2 + (\bar X + \bar X_L)^2}\end{aligned}`}
          />
        </ProseSection>

        <ProseSection id="band" title="Off the design frequency">
          <P>{tex`Move the frequency slider. The lines are now longer or shorter in wavelengths, the coils and capacitors change their reactance, and the last point drifts away from the centre. The network is designed for $f_0$ and the match is lost on both sides of it. The load is kept fixed here, and a real one would move as well.`}</P>
          <P>{tex`Compare the two solutions of the same network at $f/f_0 = 1.1$. The one with the shorter line usually stays closer to the centre, because a long line turns more for the same change of frequency.`}</P>
        </ProseSection>

        <ProseSection id="smith" title="The Smith chart">
          <P>{tex`Turn on the Smith chart grid. It is the same plane with circles of constant resistance and reactance drawn on it, or of conductance and susceptance when the next element goes in parallel. Printed on paper it let engineers read impedances without a calculator.`}</P>
          <P>{tex`None of the eight finals asks you to use it. What it is good for is the picture: a line turns around the centre, an element in series follows a circle of constant $r$, and an element in parallel follows a circle of constant $g$. If you can sketch those three moves, you know which formula comes next.`}</P>
        </ProseSection>
      </EnglishFigures>

      <ExamNotes
        id="final"
        asked={tex`About 12 % of the points over the eight finals from June 2023 to June 2026. Seven use a quarter-wave section, three a stub or one reactive element after a line, and one an L network. Five go on to use the power once matched.`}
        given={[
          tex`$Z_0^2/Z_L$ for a quarter wave, and the impedance of shorted and open lines.`,
          tex`$\bar B_1$ and $\ell$ for a line with one parallel element.`,
          tex`The L network with $\bar R_L < 1$, where the series element is on the load.`,
        ]}
        missing={[
          tex`$Z_0' = \sqrt{Z_0R}$, and that $R$ is $1/G_L$ after cancelling in parallel.`,
          tex`The other L network, for $\bar G_L < 1$. Swap $R$ with $G$ and $X$ with $B$.`,
          tex`Power after matching: with a canonical generator the load goes from $P_{av}(1 - |\rho_L|^2)$ to $P_{av}$.`,
        ]}
        traps={[
          tex`The December 2026 sheet prints $\ell = \frac{\lambda}{4}(\ldots)$ with the angles in radians. The factor has to be $\frac{\lambda}{4\pi}$. Check: a turn of $\pi$ must give $\lambda/4$.`,
          tex`The sign of the element. $\bar B_1$ belongs to the line, and the element or stub carries $-\bar B_1$.`,
          tex`Everything in those formulas is normalized. Divide $\bar B$ by $Z_0$ and multiply $\bar X$ by $Z_0$ before finding a capacitor or a coil.`,
          tex`Lengths in $\lambda$ use the wavelength in the dielectric of that line.`,
        ]}
        topics={['matching']}
      />
    </LessonLayout>
  )
}

export { MatchingPage }
