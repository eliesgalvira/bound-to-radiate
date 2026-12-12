import { useState } from 'react'
import { defaultLineState, linePresets } from '@/content/line-presets.ts'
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
  { id: 'workbench', title: 'Move the probe' },
  { id: 'predict', title: 'A shorted line' },
  { id: 'rotation', title: 'Why the angle doubles' },
  { id: 'extrema', title: 'Reading the envelope' },
  { id: 'bounces', title: 'Round trips' },
  { id: 'power', title: 'Peak and rms power' },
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
      eyebrow="Unit 03 / Sinusoidal steady state"
      title="Standing waves"
      lead={tex`Why do voltage peaks stay put when both waves are moving? Choose Peak, then Dip. How far does the ring turn?`}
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
        eyebrow="Predict before checking"
        question={tex`Short the far end of an ideal line. The voltage there has to vanish. A quarter wavelength back, what would a meter see at the input?`}
        options={['Another short', 'An open circuit', 'A matched line']}
        correct={1}
        explanation={tex`A short sends back an inverted voltage wave. The extra trip out and back adds half a wavelength, flipping it again. At the input the voltages add and the currents cancel. With voltage but no current, the input looks open. Load the shorted line and slide the probe from the right end to the left.`}
        action={
          <PresetButton
            label="Load the shorted λ/4 line"
            onClick={() => {
              load('quarter-short')
            }}
          />
        }
      />

      <ProseSection id="rotation" title="Why the angle doubles">
        <P>{tex`Stand at the load and use the incoming voltage as a clock. The blue arrow tells you how large the echo is and how far its phase lags or leads. We call that comparison the reflection coefficient, $\rho = V^-/V^+$. The disc marks its value at the load, $\rho_L$. The ring makes the same comparison at the probe.`}</P>
        <P>{tex`Now walk an eighth of a wavelength toward the generator. You meet the incoming wave $45^\circ$ earlier in its journey, but the echo has travelled an extra $45^\circ$. On your clock the echo has fallen behind by $90^\circ$. That’s the clockwise quarter turn you see on the circle.`}</P>
        <P>{tex`Try increasing attenuation. For a probe a distance $d$ from the load, the echo has two lengths of cable to survive. Each costs a factor $e^{-\alpha d}$. The ring spirals inward even though the load hasn’t changed.`}</P>
        <EquationReveal
          sentence={tex`The round trip is $2d$. It costs twice the one-way loss and twice the one-way phase shift $\beta d$, where $\beta=2\pi/\lambda$.`}
          equation={tex`\rho(-d)=\rho_L\,e^{-2\alpha d}\,e^{-j\,4\pi d/\lambda} \qquad z=-d,\quad \gamma=\alpha+j\beta \qquad \rho(z)=\rho_L\,e^{2\gamma z}`}
        />
      </ProseSection>

      <ProseSection id="extrema" title="Reading the envelope">
        <P>{tex`Look at the triangle. Take the copper segment from $-1$ to the center as one unit of incoming voltage. Add the dashed arrow from the center to the ring. The dotted side joins the start to the finish, so its length is $|1+\rho|$. Multiply by the incoming amplitude to get the height of the black curve.`}</P>
        <P>{tex`Choose Peak. The arrows point the same way. Choose Dip and they oppose each other. On an ideal line the ring needs half a turn to get from one to the other, so the probe travels $\lambda/4$. It takes another $\lambda/4$ to find the next peak. Press play. The instantaneous voltage changes, but these places of best and worst alignment stay put.`}</P>
        <EquationReveal
          sentence={tex`On a lossless line, the longest and shortest sums have lengths $1+|\rho_L|$ and $1-|\rho_L|$. Their ratio is the standing-wave ratio, or ROE.`}
          equation={tex`|V(z)| = |V^+(z)|\,|1+\rho(z)| \qquad \mathrm{ROE} = \frac{|V|_{\max}}{|V|_{\min}} = \frac{1+|\rho_L|}{1-|\rho_L|}`}
        />
        <P>{tex`Now choose Match load. The blue arrow shrinks to zero. The same incoming wave passes every point, and on an ideal line the envelope goes flat. A flat trace can carry power all the way to the load.`}</P>
        <P>{tex`For current, the return wave travels against the positive direction. Subtract its arrow instead of adding it. That gives the vector from the ring to $+1$. Divide voltage by current and the two lengths that trade places at a peak and a dip become the impedance ratio.`}</P>
        <EquationReveal
          sentence={tex`On a lossless line a quarter turn of the wave means half a turn of $\rho$. The two factors swap places, inverting the normalized impedance. Another quarter wavelength restores it.`}
          equation={tex`Z=Z_0\,\frac{1+\rho}{1-\rho} \qquad Z(-\lambda/4)=\frac{Z_0^2}{Z_L} \qquad Z(-\lambda/2)=Z_L \qquad Z_{\max}=Z_0\,\mathrm{ROE} \qquad Z_{\min}=\frac{Z_0}{\mathrm{ROE}}`}
        />
        <p>
          <Link
            to="/exams/june-2026-p3"
            className="inline-flex items-center gap-2 text-[16px] underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
          >
            Find every peak from one measurement in June 2026 P3
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </p>
      </ProseSection>

      <ProseSection id="bounces" title="The echo that joins the next wave">
        <P>{tex`At switch-on the generator sees the line impedance $Z_0$. The source resistance $R_g$ takes its share of the voltage and the rest launches down the cable. What happens when the first echo gets back?`}</P>
        <P>{tex`At the input the echo is $\rho_e$ times the outgoing wave. The generator sends a fraction $\rho_g$ of that echo forward again. Draw this new arrow at the tip of the first, then repeat. Each arrow is the previous one multiplied by the same complex number $q=\rho_g\rho_e$.`}</P>
        <EquationReveal
          sentence={tex`The first arrow comes from the voltage divider. The others form a geometric series, $1+q+q^2+\ldots=1/(1-q)$ for $|q|<1$.`}
          equation={tex`\rho_g=\frac{R_g-Z_0}{R_g+Z_0} \qquad V_e^+=\underbrace{V_g\frac{Z_0}{Z_0+R_g}}_{\text{first wave}}\;\underbrace{\frac{1}{1-\rho_g\rho_e}}_{\text{round trips}}`}
        />
        <P>{tex`In November 2025 P4, $q=-j/6$. The first arrow points straight up at $j3.333\ \text{V}$. The next turns right, giving the sum a real part. The smaller arrows bring it to $0.54+j3.24\ \text{V}$. Load the problem and switch to a canonical generator. With $R_g=Z_0$, the first echo dies at the input and the round-trip factor becomes one.`}</P>
        <PresetButton
          label="Load November 2025 P4–P5"
          onClick={() => load('nov-2025-p4')}
        />
      </ProseSection>

      <ProseSection id="power" title="Half the voltage, a quarter of the power">
        <P>{tex`Suppose the reflected arrow is half as long as the incoming one. The reflected current also halves. Power is voltage times current, so just a quarter of the incoming power returns. The load takes the other three quarters.`}</P>
        <P>{tex`A canonical generator splits its voltage equally with the line. In rms units the outgoing power is therefore $|V_g/2|^2/Z_0$. With peak values you still need the average of $\cos^2$ over a cycle, which is $1/2$. Look for “valor de pic” or the coefficient of a cosine in the statement.`}</P>
        <EquationReveal
          sentence={tex`Subtract the reflected power at each end. The difference between net input power and power absorbed by the load heats the line.`}
          equation={tex`P^+=\frac{|V^+_{\rm rms}|^2}{Z_0}=\frac{|V^+_{\rm peak}|^2}{2Z_0} \qquad P_L=P^+_L(1-|\rho_L|^2) \qquad P_{\rm line}=P^+_e(1-|\rho_e|^2)-P_L`}
        />
        <P>{tex`Switch from rms to peak on the workbench. It keeps the numerical voltage fixed, so the power halves. To describe the same physical wave in peak units, you’d have to multiply the rms voltage by $\sqrt{2}$.`}</P>
      </ProseSection>

      <PredictionPrompt
        id="check"
        eyebrow="Check yourself"
        question={tex`Keep the load and the ideal line fixed. Replace a canonical generator with one whose resistance is $3Z_0$. What happens to the ROE?`}
        options={['It rises', 'It stays the same', 'It falls']}
        correct={1}
        explanation={tex`The generator scales both voltage waves together. The height of the envelope can change, but the ring still travels on the same circle. Its radius $|\rho_L|$ alone fixes the ROE.`}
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
