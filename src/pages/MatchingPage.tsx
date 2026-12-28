import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { EnglishFigures } from '@/components/figures/EnglishFigures.tsx'
import { MatchingFigure } from '@/components/figures/MatchingFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'Overview' },
  { id: 'workbench', title: 'Matching workbench', depth: 2 },
  { id: 'predict', title: 'Predict: $\\lambda/4$ impedance', depth: 2 },
  { id: 'quarter', title: 'Quarter-wave transformer' },
  { id: 'element', title: 'Line plus one element' },
  { id: 'stub', title: 'Shorted and open stubs', depth: 2 },
  { id: 'lumped', title: 'L-networks' },
  { id: 'band', title: 'Bandwidth and detuning', depth: 2 },
  { id: 'smith', title: 'The Smith chart' },
  { id: 'final', title: 'Exam reference' },
]

function MatchingPage() {
  return (
    <LessonLayout
      eyebrow="Unit 04 / Impedance matching"
      title="Impedance matching"
      lead={tex`Any passive load with $\mathrm{Re}(Z_L) > 0$ can be matched to $Z_0$ using two lossless steps. Step through the path on the $\rho$-plane, or drag the red load disc to see how each network adapts.`}
      toc={toc}
    >
      <EnglishFigures>
        <MatchingFigure
          id="workbench"
          number="04"
          visual={{
            kind: 'matching',
            title: tex`Matching networks on the $\rho$-plane`,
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
          eyebrow="Predict first"
          question={tex`A $200\ \Omega$ resistive load terminates a $50\ \Omega$ line. What characteristic impedance $Z_0'$ must a quarter-wave section have to match them?`}
          options={[tex`$100\ \Omega$`, tex`$125\ \Omega$`, tex`$150\ \Omega$`]}
          correct={0}
          explanation={tex`A $\lambda/4$ line of impedance $Z_0'$ transforms $R_L$ into $Z_0'^2/R_L$. Setting $Z_0'^2/200 = 50$ gives $Z_0' = \sqrt{50 \times 200} = 100\ \Omega$, the geometric mean of the two resistances. The arithmetic mean ($125\ \Omega$) would transform $200\ \Omega$ into $78.1\ \Omega$ instead.`}
        />

        <ProseSection id="quarter" title="Quarter-wave transformer">
          <P>{tex`Select B, then λ/4 and view Step 1. The parallel susceptance moves the point onto the horizontal real axis, where the admittance is purely real ($R = 1/G_L$). Now view Step 2: a quarter-wave section of impedance $Z_0'$ carries that resistance directly to the origin ($\rho = 0$).`}</P>
          <P>{tex`A $\lambda/4$ line transforms any impedance $Z$ into $Z_0'^2/Z$. When $Z = R$ is purely real, choosing $Z_0' = \sqrt{Z_0 R}$ yields an input impedance equal to $Z_0$. If the load still had reactance, the transformer would invert that reactance too and miss the origin, so the imaginary part must be removed first.`}</P>
          <P>{tex`Three ways remove the reactance before the $\lambda/4$ section, and all three appear in past finals: cancel $B_L$ in parallel (leaving $R = 1/G_L$), cancel $X_L$ in series (leaving $R = R_L$), or add a length of the main $Z_0$ line until you reach a voltage maximum or minimum (leaving $R = Z_0\,\mathrm{ROE}$ or $Z_0/\mathrm{ROE}$). Alternatively, place the $\lambda/4$ section directly on the load and cancel the remaining susceptance at its input.`}</P>
          <EquationReveal
            sentence={tex`The quarter-wave impedance $Z_0'$ is the geometric mean of $Z_0$ and the real resistance $R$ seen at its load end.`}
            equation={tex`Z_e\big|_{\lambda/4} = \frac{Z_0'^2}{Z_L} \qquad Z_0' = \sqrt{Z_0 R} \qquad R = \frac{1}{G_L},\ \ R_L,\ \ Z_0\,\mathrm{ROE}\ \ \text{or}\ \ \frac{Z_0}{\mathrm{ROE}}`}
          />
        </ProseSection>

        <ProseSection id="element" title="Line plus one element">
          <P>{tex`Select Line, then B. Moving along the main $Z_0$ line rotates $\rho$ clockwise on a circle of constant $|\rho_L|$. Because every non-zero circle around the origin intersects the unit-conductance circle $g = 1$ twice (once above the real axis and once below), there are always two valid lengths $\ell$ where the normalized admittance becomes $\bar Y_1 = 1 + j\bar B_1$.`}</P>
          <P>{tex`At either crossing, the real part already equals $1$, so connecting a single parallel element of susceptance $-\bar B_1$ cancels the imaginary part and completes the match. Because the two crossings have opposite signs of $\bar B_1$, one solution uses a capacitor and the other an inductor. For a series element (Line, then X), the target is the $r = 1$ circle on the opposite half of the plane.`}</P>
          <EquationReveal
            sentence={tex`The radius $|\rho_L|$ fixes $|\bar B_1|$ at the $g = 1$ crossing, and the clockwise angle from $\varphi_L$ to that crossing fixes the line length $\ell$.`}
            equation={tex`\bar Y_1 = 1 + j\bar B_1 \qquad \bar B_1 = \pm\frac{2|\rho_L|}{\sqrt{1 - |\rho_L|^2}} \qquad \ell = \frac{\lambda}{4\pi}\left[\pm\left(\frac{\pi}{2} + \arctan\frac{|\bar B_1|}{2}\right) + \varphi_L\right]`}
          />
          <P>{tex`Keep the same sign ($\pm$) in both formulas. If $\ell$ comes out negative, add $\lambda/2$ (one full turn on the $\rho$-plane). Watch the sign of the matching element: $\bar B_1$ is what the line presents, so the shunt element must supply $-\bar B_1$.`}</P>
        </ProseSection>

        <ProseSection id="stub" title="Shorted and open stubs" depth={2}>
          <P>{tex`At microwave frequencies, lumped inductors and capacitors are often replaced by a short-circuited or open-circuited piece of transmission line called a stub. Because a short or open reflects all incident power ($|\rho| = 1$), a lossless stub is purely reactive, and its susceptance is tuned simply by choosing its length $d$. Each parallel readout above lists the equivalent shorted and open stub lengths.`}</P>
          <EquationReveal
            sentence={tex`For $d < \lambda/4$, a shorted stub acts as an inductor ($\bar B < 0$) and an open stub acts as a capacitor ($\bar B > 0$); adding $\lambda/4$ swaps their roles.`}
            equation={tex`Z_{cc} = jZ_0\tan(\beta d) \qquad Z_{co} = -jZ_0\cot(\beta d) \qquad \bar Y_{cc} = -j\cot(\beta d) \qquad \bar Y_{co} = j\tan(\beta d)`}
          />
        </ProseSection>

        <ProseSection id="lumped" title="L-networks">
          <P>{tex`Select L, B on the load. Without any transmission line, the first element (parallel $B$) slides the load along its circle of constant conductance until it hits $r = 1$, and the second element (series $X$) brings it into the origin. Now drag the red load disc toward the far left of the plane and notice that this topology stops having a solution.`}</P>
          <P>{tex`A parallel element cannot change the load's conductance $\bar G_L$. If $\bar G_L > 1$, the load lies inside the $g = 1$ circle, so moving along constant $\bar G_L$ never intersects $r = 1$. In that region you must put the series element on the load instead (which works whenever $\bar R_L < 1$). Because the forbidden regions $\bar G_L > 1$ and $\bar R_L > 1$ never overlap, at least one L-network order always exists.`}</P>
          <EquationReveal
            sentence={tex`Find the total reactance or susceptance needed to land on the unit circle, then subtract what the load already has.`}
            equation={tex`\begin{aligned}\bar G_L < 1:&\quad \bar B = -\bar B_L \pm \sqrt{\bar G_L(1 - \bar G_L)}, & \bar X &= \frac{\bar B + \bar B_L}{\bar G_L^2 + (\bar B + \bar B_L)^2}\\ \bar R_L < 1:&\quad \bar X = -\bar X_L \pm \sqrt{\bar R_L(1 - \bar R_L)}, & \bar B &= \frac{\bar X + \bar X_L}{\bar R_L^2 + (\bar X + \bar X_L)^2}\end{aligned}`}
          />
        </ProseSection>

        <ProseSection id="band" title="Bandwidth and detuning" depth={2}>
          <P>{tex`Move the frequency slider $f/f_0$ away from $1$. Electrical lengths scale with frequency, while reactances scale as $\omega L$ and $-1/(\omega C)$, so the final input point drifts away from the origin. The match is exact only at the design frequency $f_0$ (and a real load impedance would drift with frequency as well).`}</P>
          <P>{tex`Compare Solution 1 and Solution 2 of Line, then B at $f/f_0 = 1.1$. The solution with the shorter line length $\ell$ usually stays closer to the origin, because a longer line accumulates more phase error for the same frequency shift.`}</P>
        </ProseSection>

        <ProseSection id="smith" title="The Smith chart">
          <P>{tex`Toggle Smith chart grid above. It overlays circles of constant normalized resistance $r$ and reactance $x$ (or conductance $g$ and susceptance $b$ for parallel steps) directly onto the $\rho$-plane.`}</P>
          <P>{tex`None of the eight finals asks for graphical Smith-chart readings. Use it as a mental map of the three basic moves: a transmission line rotates clockwise around the origin, a series element follows a circle of constant $r$, and a parallel element follows a circle of constant $g$.`}</P>
        </ProseSection>
      </EnglishFigures>

      <ExamNotes
        id="final"
        asked={tex`About 12 % of final points (June 2023 to June 2026). Seven finals use a quarter-wave transformer, three use a line plus one element or stub, one uses an L-network, and five ask for the power delivered after matching.`}
        given={[
          tex`Quarter-wave input impedance $Z_0^2/Z_L$ and shorted/open stub impedances.`,
          tex`Formulas for $\bar B_1$ and $\ell$ in a line-plus-shunt match.`,
          tex`L-network equations for $\bar R_L < 1$ (series element on the load).`,
        ]}
        missing={[
          tex`$Z_0' = \sqrt{Z_0 R}$, with $R = 1/G_L$ after parallel cancellation.`,
          tex`The dual L-network for $\bar G_L < 1$: swap $R \leftrightarrow G$ and $X \leftrightarrow B$.`,
          tex`Power after matching: with a canonical generator, $P_L$ rises from $P_{av}(1 - |\rho_L|^2)$ to $P_{av}$.`,
        ]}
        traps={[
          tex`Official December 2026 formula sheet misprint: it prints $\ell = \frac{\lambda}{4}(\ldots)$ with angles in radians. The correct prefactor is $\frac{\lambda}{4\pi}$ (sanity check: a phase turn of $\pi$ radians corresponds to $\lambda/4$).`,
          tex`Element sign: $\bar B_1$ is the line's susceptance, so the stub or lumped shunt must supply $-\bar B_1$.`,
          tex`De-normalizing: divide $\bar B$ by $Z_0$ and multiply $\bar X$ by $Z_0$ before solving for $C$ or $L$.`,
          tex`Physical lengths in metres use the wavelength inside the line's dielectric, $\lambda = c/(f\sqrt{\varepsilon_r})$.`,
        ]}
        topics={['matching']}
      />
    </LessonLayout>
  )
}

export { MatchingPage }
