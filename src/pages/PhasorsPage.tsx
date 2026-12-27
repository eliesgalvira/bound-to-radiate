import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { EnglishFigures } from '@/components/figures/EnglishFigures.tsx'
import { LevelChainFigure } from '@/components/figures/LevelChainFigure.tsx'
import { PhasorFigure } from '@/components/figures/PhasorFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import type { TocItem } from '@/components/LessonToc.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'

const tex = String.raw

const toc: ReadonlyArray<TocItem> = [
  { id: 'top', title: 'The question' },
  { id: 'workbench', title: 'Two arrows' },
  { id: 'predict', title: 'A pure capacitor' },
  { id: 'divider', title: 'From the scope to the load' },
  { id: 'power', title: 'Power in the load' },
  { id: 'levels', title: 'Decibels along a chain' },
  { id: 'final', title: 'In the final' },
]

function PhasorsPage() {
  return (
    <LessonLayout
      eyebrow="Unit 01 / Phasors, power and decibels"
      title="Late, small and measurable"
      lead={tex`A scope shows the voltage on a load smaller than the generator's and shifted in time. What is the load? Drag the tip of the black arrow and read it.`}
      toc={toc}
    >
      <EnglishFigures>
        <PhasorFigure
          id="workbench"
          number="01"
          visual={{
            kind: 'phasor-circuit',
            title: 'What the scope says about the load',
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
          eyebrow="Predict before dragging"
          question={tex`Replace the load with a capacitor alone, of reactance $-50\ \Omega$, behind $R_g = 50\ \Omega$. Where does the tip of $V_L$ land?`}
          options={[
            tex`At the lowest point of the circle, $45^\circ$ behind`,
            tex`On the vertical axis, $90^\circ$ behind`,
            'On the horizontal axis, at half the generator voltage',
          ]}
          correct={0}
          explanation={tex`The voltages on $R_g$ and on a capacitor are at right angles, and together they make $V_g$. A right angle over a diameter always touches the circle. With equal ohms the two sides are equal, so the tip is at the lowest point, with $|V_L| = V_g/\sqrt{2}$ and a lag of $45^\circ$. The $90^\circ$ of a capacitor are between its voltage and its own current.`}
        />

        <ProseSection id="divider" title="From the scope to the load">
          <P>{tex`The copper arrow is the generator with nothing connected. The black one is what is left on the load, and the grey one is the voltage that stayed on $R_g$. They always close a triangle, because the generator is the sum of the other two.`}</P>
          <P>{tex`A crest that arrives $\tau$ later has turned $\omega\tau$ less, so a delay is a negative angle. Move the tip above the horizontal axis and the black trace moves ahead of the copper one. Read the load as you do it: above the axis it contains a coil, below a capacitor.`}</P>
          <P>{tex`The shortest way back to the load is to divide the two voltages. The divider $V_L = V_g Z_L/(Z_L + R_g)$ turned upside down has a single unknown.`}</P>
          <EquationReveal
            sentence={tex`Divide the generator voltage by the load voltage, take away one, and what remains is $R_g$ times the admittance.`}
            equation={tex`\frac{V_g}{V_L} = 1 + R_g Y_L \qquad \varphi_L - \varphi_g = -\omega\tau \qquad Z_L = \frac{1}{Y_L}`}
          />
          <P>{tex`Two readouts describe the same load, as a pair in series and as a pair in parallel. They have different resistances and different reactances. The statement says how the parts are connected, and that decides whether you read $Z_L$ or $Y_L$.`}</P>
        </ProseSection>

        <ProseSection id="power" title="Power in the load">
          <P>{tex`Drag the tip onto the dashed circle. The power falls to zero while the voltage can be almost as large as the generator's. A coil or a capacitor takes energy for a quarter of a period and returns it in the next, so only the resistance keeps any.`}</P>
          <P>{tex`Now look for the largest power. It is at the centre of the circle, where the load equals $R_g$ and gets half of the voltage. That is the available power, and it belongs to the generator alone. Every other load gets a fraction $C_d$ of it.`}</P>
          <EquationReveal
            sentence={tex`With rms phasors power is $|V|^2$ times the conductance. With peak phasors it is half of that.`}
            equation={tex`P_L = |V_L|_{ef}^2\,\mathrm{Re}(Y_L) = \tfrac12|V_L|_{p}^2\,\mathrm{Re}(Y_L) \qquad P_{av} = \frac{|V_g|_{ef}^2}{4R_g} \qquad C_d = \frac{P_L}{P_{av}} = \frac{4R_gR_L}{|Z_g + Z_L|^2}`}
          />
        </ProseSection>

        <ProseSection id="levels" title="Decibels along a chain">
          <P>{tex`Each cable and each amplifier multiplies the power by a factor. In decibels the factors become steps of a staircase, and you add them. Change the length of the cable and watch every later level move together.`}</P>
        </ProseSection>
        <div className="mt-6">
          <LevelChainFigure
            id="staircase"
            number="01B"
            visual={{
              kind: 'level-chain',
              title: 'A staircase of levels',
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
        <ProseSection id="heat" title="Heat is a difference in watts">
          <P>{tex`A level in dBm is a power and a step in dB is a ratio. Adding a ratio to a power gives another power. Subtracting two powers in dBm gives a ratio, so it can never tell you how warm the cable gets. For that, go back to milliwatts and subtract there.`}</P>
          <P>{tex`Volts follow the same rule with a factor of $20$, because power goes with their square. A level in dBµV only fixes a power once you know the resistance.`}</P>
          <EquationReveal
            sentence={tex`Ten times the logarithm for powers, twenty for voltages, and the resistance to go from one to the other.`}
            equation={tex`P(\text{dBm}) = 10\log\frac{P}{1\,\text{mW}} \qquad P(\text{dBW}) = V(\text{dBV}) - 10\log R \qquad P_{dis} = P_e - P_s \qquad L(\text{dB}) = \alpha_{\text{dB}}\,\ell \qquad \alpha_{\text{dB}} = 8.686\,\alpha_{\text{Np/m}}`}
          />
        </ProseSection>
      </EnglishFigures>

      <ExamNotes
        id="final"
        asked={tex`About 14 % of the points over the eight finals from June 2023 to June 2026. All eight have a circuit with phasors, and two of them give the amplitudes and the delay, as in the figure. Five have a chain in decibels.`}
        given={[
          tex`The definitions of dB, dBm and dBµV, $\tau = -(\varphi_v - \varphi_g)/\omega$, $P_{av}$, $P_L$ and $C_d$.`,
          tex`$Z_L = j\omega L$ for a coil and $Z_C = 1/(j\omega C)$ for a capacitor.`,
          tex`Loss as the inverse of gain, $L = 1/G$, and $L = 20\log_{10}(e)\,\alpha$ per metre.`,
        ]}
        missing={[
          tex`The divider $V_L = V_gZ_L/(Z_g + Z_L)$ and its inverted form, $V_g/V_L = 1 + R_gY_L$.`,
          tex`Susceptances: $B = \omega C$ for a capacitor and $B = -1/(\omega L)$ for a coil.`,
        ]}
        traps={[
          tex`The sheet writes powers for rms phasors. If the statement gives a peak value, divide the power by two.`,
          tex`A delay is a negative phase. A negative delay means the load comes first.`,
          tex`Heat computed as a difference of dBm. Convert to watts first.`,
        ]}
        topics={['circuits']}
      />
    </LessonLayout>
  )
}

export { PhasorsPage }
