import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { EnglishFigures } from '@/components/figures/EnglishFigures.tsx'
import { LevelChainFigure } from '@/components/figures/LevelChainFigure.tsx'
import { PhasorFigure } from '@/components/figures/PhasorFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'Overview' },
  { id: 'workbench', title: 'Phasor triangle and scope', depth: 2 },
  { id: 'predict', title: 'Predict: pure capacitor', depth: 2 },
  { id: 'divider', title: 'From scope trace to load' },
  { id: 'power', title: 'Load power and $P_{av}$' },
  { id: 'levels', title: 'Decibels along a chain' },
  { id: 'heat', title: 'Dissipated power in watts', depth: 2 },
  { id: 'final', title: 'Exam reference' },
]

function PhasorsPage() {
  return (
    <LessonLayout
      eyebrow="Unit 01 / Phasors, power, and decibels"
      title="Phasors, power, and decibels"
      lead={tex`An oscilloscope shows a load voltage $V_L$ that is smaller than the open-circuit generator voltage $V_g$ and shifted in time. Drag the tip of $V_L$ to see which impedance produces that trace.`}
      toc={toc}
    >
      <EnglishFigures>
        <PhasorFigure
          id="workbench"
          number="01"
          visual={{
            kind: 'phasor-circuit',
            title: 'Phasor triangle and scope trace',
            vg: 12,
            rg: 50,
            frequencyHz: 80e6,
            amplitude: 'peak',
            vMagnitude: 7,
            delayNs: -1,
          }}
        />

        <PredictionPrompt
          id="predict"
          eyebrow="Predict first"
          question={tex`Connect a pure capacitor of reactance $-50\ \Omega$ behind $R_g = 50\ \Omega$. Where does the tip of $V_L$ land on the diagram?`}
          options={[
            tex`At the bottom of the dashed circle, $45^\circ$ behind $V_g$`,
            tex`On the vertical axis, $90^\circ$ behind $V_g$`,
            tex`On the horizontal axis, at $V_g/2$`,
          ]}
          correct={0}
          explanation={tex`The voltage across $R_g$ is in phase with the current, while the capacitor voltage lags the current by $90^\circ$. Because $V_L + R_g I = V_g$, the two vectors meet at a right angle over the diameter $V_g$, which puts the tip on the dashed circle. With $|X_C| = R_g = 50\ \Omega$, both legs have equal length, so $|V_L| = V_g/\sqrt{2}$ and the phase is $-45^\circ$.`}
        />

        <ProseSection id="divider" title="From scope trace to load">
          <P>{tex`In the phasor diagram, the copper arrow is the open-circuit generator voltage $V_g$, the black arrow is the load voltage $V_L$, and the grey arrow is the drop $R_g I$ across the source resistance. Because $V_g = V_L + R_g I$, the three arrows always close a triangle.`}</P>
          <P>{tex`On the scope, a time delay $\tau > 0$ means the load crest arrives later than the generator crest, so its phase lags by $\omega\tau$ radians ($\varphi_L - \varphi_g = -\omega\tau$). For example, at $80\ \text{MHz}$ one period is $T = 12.5\ \text{ns}$ ($360^\circ$), so a $1\ \text{ns}$ delay corresponds to $-28.8^\circ$, while $\tau = -1\ \text{ns}$ means the load leads by $+28.8^\circ$. Drag the tip above the horizontal axis and $V_L$ leads $V_g$, which happens for an inductive load; below the axis the load is capacitive.`}</P>
          <P>{tex`To recover $Z_L$ from the scope reading, invert the voltage divider $V_L = V_g Z_L/(Z_L + R_g)$. That puts the unknown in a single term, $V_g/V_L = 1 + R_g Y_L$, giving the load admittance $Y_L$ in one subtraction and one division.`}</P>
          <EquationReveal
            sentence={tex`Divide $V_g$ by $V_L$, subtract $1$, and divide by $R_g$ to get the load admittance $Y_L$.`}
            equation={tex`\frac{V_g}{V_L} = 1 + R_g Y_L \qquad \varphi_L - \varphi_g = -\omega\tau \qquad Z_L = \frac{1}{Y_L}`}
          />
          <P>{tex`The readouts list the same load as a series pair ($Z_L = R_s + jX_s$) and as a parallel pair ($Y_L = G_p + jB_p$). Both give the exact same terminal voltage at this frequency, even though $R_s \neq 1/G_p$ whenever a reactance is present. Check how the problem connects the elements to know whether to read $Z_L$ or $Y_L$.`}</P>
        </ProseSection>

        <ProseSection id="power" title="Load power and $P_{av}$">
          <P>{tex`Drag the tip of $V_L$ onto the dashed circle. The absorbed power drops to zero even when $|V_L|$ is large, because on that circle $V_L$ and $R_g I$ meet at $90^\circ$, meaning the load is purely reactive. An ideal inductor or capacitor stores energy for a quarter cycle and returns it during the next, so its average power is zero.`}</P>
          <P>{tex`Now drag the tip to the centre of the circle, $V_L = V_g/2$. Here $Z_L = R_g$, the load absorbs the maximum power this generator can supply, and that maximum is the available power $P_{av}$. Any other load absorbs a fraction $C_d = P_L/P_{av}$ of it.`}</P>
          <EquationReveal
            sentence={tex`With rms phasors, power is $|V_L|^2 \mathrm{Re}(Y_L)$. With peak phasors, include a factor of $1/2$ from averaging $\cos^2(\omega t)$.`}
            equation={tex`P_L = |V_L|_{ef}^2\,\mathrm{Re}(Y_L) = \tfrac12|V_L|_{p}^2\,\mathrm{Re}(Y_L) \qquad P_{av} = \frac{|V_g|_{ef}^2}{4R_g} \qquad C_d = \frac{P_L}{P_{av}} = \frac{4R_gR_L}{|Z_g + Z_L|^2}`}
          />
        </ProseSection>

        <ProseSection id="levels" title="Decibels along a chain">
          <P>{tex`Each matched cable or amplifier multiplies the power by a constant factor. Converting to decibels turns those multiplications into vertical steps that you simply add or subtract along the chain. Change the cable length below and watch every downstream level shift by the same number of dB.`}</P>
        </ProseSection>
        <div className="mt-6">
          <LevelChainFigure
            id="staircase"
            number="01B"
            visual={{
              kind: 'level-chain',
              title: 'Power levels along a matched chain',
              inputDbm: -10,
              z0: 50,
              stages: [
                { id: 'lna', label: 'amp 1', kind: 'amplifier', gainDb: 18 },
                {
                  id: 'run',
                  label: 'cable',
                  kind: 'cable',
                  dbPerMetre: 0.3,
                  metres: 40,
                },
                { id: 'pa', label: 'amp 2', kind: 'amplifier', gainDb: 24 },
              ],
            }}
          />
        </div>
        <ProseSection id="heat" title="Dissipated power in watts" depth={2}>
          <P>{tex`Keep levels and ratios distinct. A quantity in dBm is an absolute power referenced to $1\ \text{mW}$, whereas a gain or loss in dB is a dimensionless ratio. Adding a ratio in dB to a power in dBm produces a new power in dBm, while subtracting two dBm values produces a ratio in dB. For example, if $10\ \text{dBm}$ ($10\ \text{mW}$) enters a $3\ \text{dB}$ cable, $7\ \text{dBm}$ ($5\ \text{mW}$) comes out. The difference $10 - 7 = 3\ \text{dB}$ tells you the ratio is $2$, while the heat dissipated is $10\ \text{mW} - 5\ \text{mW} = 5\ \text{mW}$. Always convert to watts or milliwatts before subtracting powers.`}</P>
          <P>{tex`Voltages use $20\log$ because power scales as $V^2/R$. Consequently, a voltage level in dBV or $\text{dB}\mu\text{V}$ only determines a power once you know the impedance $R$.`}</P>
          <EquationReveal
            sentence={tex`Use $10\log$ for power, $20\log$ for voltage, and $10\log R$ to convert between them.`}
            equation={tex`P(\text{dBm}) = 10\log\frac{P}{1\,\text{mW}} \qquad P(\text{dBW}) = V(\text{dBV}) - 10\log R \qquad P_{dis} = P_e - P_s \qquad L(\text{dB}) = \alpha_{\text{dB}}\,\ell \qquad \alpha_{\text{dB}} = 8.686\,\alpha_{\text{Np/m}}`}
          />
        </ProseSection>
      </EnglishFigures>

      <ExamNotes
        id="final"
        asked={tex`About 14 % of final points (June 2023 to June 2026). Every final includes a phasor circuit, two give scope amplitudes and a delay as above, and five include a decibel chain.`}
        given={[
          tex`Definitions of dB, dBm, and dBµV, plus $\tau = -(\varphi_v - \varphi_g)/\omega$, $P_{av}$, $P_L$, and $C_d$.`,
          tex`Impedances $Z_L = j\omega L$ (inductor) and $Z_C = 1/(j\omega C)$ (capacitor).`,
          tex`Loss $L = 1/G$ and conversion $\alpha_{\text{dB}} = 20\log_{10}(e)\,\alpha \approx 8.686\,\alpha$.`,
        ]}
        missing={[
          tex`The voltage divider $V_L = V_g Z_L/(Z_g + Z_L)$ and its inverted form $V_g/V_L = 1 + R_g Y_L$.`,
          tex`Susceptances: $B = \omega C$ for a capacitor and $B = -1/(\omega L)$ for an inductor.`,
        ]}
        traps={[
          tex`The formula sheet writes powers for rms phasors. With peak phasors, divide the power by $2$.`,
          tex`A positive delay $\tau > 0$ gives a negative phase shift; $\tau < 0$ means the load leads.`,
          tex`Never subtract dBm values to find dissipated heat. Convert both powers to watts first.`,
        ]}
        topics={['circuits']}
      />
    </LessonLayout>
  )
}

export { PhasorsPage }
