import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { LevelChainFigure } from '@/components/figures/LevelChainFigure.tsx'
import { PhasorFigure } from '@/components/figures/PhasorFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

function PhasorsPage() {
  const { t } = useLocale()
  const toc: ReadonlyArray<TocItem> = [
    { id: 'top', title: t('Overview', 'Resum') },
    {
      id: 'workbench',
      title: t(
        'Phasor triangle and scope',
        'Triangle fasorial i oscil·loscopi',
      ),
      depth: 2,
    },
    {
      id: 'predict',
      title: t('Predict: pure capacitor', 'Predicció: condensador pur'),
      depth: 2,
    },
    {
      id: 'divider',
      title: t('From scope trace to load', "De l'oscil·loscopi a la càrrega"),
    },
    { id: 'power', title: t('Load power and $P_{av}$', 'Potència i $P_{av}$') },
    {
      id: 'levels',
      title: t('Decibels along a chain', 'Decibels en una cadena'),
    },
    {
      id: 'heat',
      title: t('Dissipated power in watts', 'Potència dissipada en watts'),
      depth: 2,
    },
    { id: 'final', title: t('Exam reference', "Referència d'examen") },
  ]

  return (
    <LessonLayout
      eyebrow={t(
        'Unit 01 / Phasors, power, and decibels',
        'Tema 01 / Fasors, potència i decibels',
      )}
      title={t('Phasors, power, and decibels', 'Fasors, potència i decibels')}
      lead={t(
        tex`An oscilloscope shows a load voltage $V_L$ that is smaller than the open-circuit generator voltage $V_g$ and shifted in time. Drag the tip of $V_L$ to see which impedance produces that trace.`,
        tex`L'oscil·loscopi mostra una tensió de càrrega $V_L$ més petita que la del generador en circuit obert $V_g$ i desplaçada en el temps. Arrossega la punta de $V_L$ per veure quina impedància produeix aquest traç.`,
      )}
      toc={toc}
    >
      <PhasorFigure
        id="workbench"
        number="01"
        visual={{
          kind: 'phasor-circuit',
          title: t(
            'Phasor triangle and scope trace',
            "Triangle fasorial i traç d'oscil·loscopi",
          ),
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
        eyebrow={t('Predict first', 'Prediu primer')}
        question={t(
          tex`Connect a pure capacitor of reactance $-50\ \Omega$ behind $R_g = 50\ \Omega$. Where does the tip of $V_L$ land on the diagram?`,
          tex`Connecta un condensador pur de reactància $-50\ \Omega$ darrere de $R_g = 50\ \Omega$. On cau la punta de $V_L$ al diagrama?`,
        )}
        options={[
          t(
            tex`At the bottom of the dashed circle, $45^\circ$ behind $V_g$`,
            tex`Al punt més baix del cercle discontinu, $45^\circ$ retardat respecte a $V_g$`,
          ),
          t(
            tex`On the vertical axis, $90^\circ$ behind $V_g$`,
            tex`Sobre l'eix vertical, $90^\circ$ retardat respecte a $V_g$`,
          ),
          t(
            tex`On the horizontal axis, at $V_g/2$`,
            tex`Sobre l'eix horitzontal, a $V_g/2$`,
          ),
        ]}
        correct={0}
        explanation={t(
          tex`The voltage across $R_g$ is in phase with the current, while the capacitor voltage lags the current by $90^\circ$. Because $V_L + R_g I = V_g$, the two vectors meet at a right angle over the diameter $V_g$, which puts the tip on the dashed circle. With $|X_C| = R_g = 50\ \Omega$, both legs have equal length, so $|V_L| = V_g/\sqrt{2}$ and the phase is $-45^\circ$.`,
          tex`La caiguda a $R_g$ va en fase amb el corrent, mentre que la tensió del condensador es retarda $90^\circ$ respecte al corrent. Com que $V_L + R_g I = V_g$, els dos vectors formen un angle recte sobre el diàmetre $V_g$, i la punta cau sobre el cercle discontinu. Amb $|X_C| = R_g = 50\ \Omega$, tots dos catets són iguals: $|V_L| = V_g/\sqrt{2}$ i fase $-45^\circ$.`,
        )}
      />

      <ProseSection
        id="divider"
        title={t('From scope trace to load', "De l'oscil·loscopi a la càrrega")}
      >
        <P>
          {t(
            tex`In the phasor diagram, the copper arrow is the open-circuit generator voltage $V_g$, the black arrow is the load voltage $V_L$, and the grey arrow is the drop $R_g I$ across the source resistance. Because $V_g = V_L + R_g I$, the three arrows always close a triangle.`,
            tex`Al diagrama fasorial, la fletxa coure és la tensió del generador en circuit obert $V_g$, la negra és la tensió a la càrrega $V_L$ i la grisa és la caiguda $R_g I$ a la resistència del generador. Com que $V_g = V_L + R_g I$, les tres fletxes tanquen sempre un triangle.`,
          )}
        </P>
        <P>
          {t(
            tex`On the scope, a time delay $\tau > 0$ means the load crest arrives later than the generator crest, so its phase lags by $\omega\tau$ radians ($\varphi_L - \varphi_g = -\omega\tau$). For example, at $80\ \text{MHz}$ one period is $T = 12.5\ \text{ns}$ ($360^\circ$), so a $1\ \text{ns}$ delay corresponds to $-28.8^\circ$, while $\tau = -1\ \text{ns}$ means the load leads by $+28.8^\circ$. Drag the tip above the horizontal axis and $V_L$ leads $V_g$, which happens for an inductive load; below the axis the load is capacitive.`,
            tex`A l'oscil·loscopi, un retard $\tau > 0$ indica que la cresta de la càrrega arriba més tard que la del generador, de manera que la fase es retarda $\omega\tau$ radians ($\varphi_L - \varphi_g = -\omega\tau$). A $80\ \text{MHz}$ un període fa $T = 12{,}5\ \text{ns}$ ($360^\circ$): un retard d'$1\ \text{ns}$ correspon a $-28{,}8^\circ$, mentre que $\tau = -1\ \text{ns}$ vol dir que la càrrega s'avança $+28{,}8^\circ$. Arrossega la punta per sobre de l'eix horitzontal i $V_L$ s'avança a $V_g$ (càrrega inductiva); per sota de l'eix, la càrrega és capacitiva.`,
          )}
        </P>
        <P>
          {t(
            tex`To recover $Z_L$ from the scope reading, invert the voltage divider $V_L = V_g Z_L/(Z_L + R_g)$. That puts the unknown in a single term, $V_g/V_L = 1 + R_g Y_L$, giving the load admittance $Y_L$ in one subtraction and one division.`,
            tex`Per recuperar $Z_L$ des de l'oscil·loscopi, inverteix el divisor de tensió $V_L = V_g Z_L/(Z_L + R_g)$. La incògnita queda en un sol terme, $V_g/V_L = 1 + R_g Y_L$, i obtens l'admitància $Y_L$ amb una resta i una divisió.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Divide $V_g$ by $V_L$, subtract $1$, and divide by $R_g$ to get the load admittance $Y_L$.`,
            tex`Divideix $V_g$ per $V_L$, resta $1$ i divideix per $R_g$ per trobar l'admitància de càrrega $Y_L$.`,
          )}
          equation={tex`\frac{V_g}{V_L} = 1 + R_g Y_L \qquad \varphi_L - \varphi_g = -\omega\tau \qquad Z_L = \frac{1}{Y_L}`}
        />
        <P>
          {t(
            tex`The readouts list the same load as a series pair ($Z_L = R_s + jX_s$) and as a parallel pair ($Y_L = G_p + jB_p$). Both give the exact same terminal voltage at this frequency, even though $R_s \neq 1/G_p$ whenever a reactance is present. Check how the problem connects the elements to know whether to read $Z_L$ or $Y_L$.`,
            tex`Les lectures mostren la mateixa càrrega com a parell sèrie ($Z_L = R_s + jX_s$) i com a parell paral·lel ($Y_L = G_p + jB_p$). Tots dos donen exactament la mateixa tensió als borns a aquesta freqüència, tot i que $R_s \neq 1/G_p$ sempre que hi hagi reactància. Mira com connecta els elements l'enunciat per saber si has de llegir $Z_L$ o $Y_L$.`,
          )}
        </P>
      </ProseSection>

      <ProseSection
        id="power"
        title={t('Load power and $P_{av}$', 'Potència a la càrrega i $P_{av}$')}
      >
        <P>
          {t(
            tex`Drag the tip of $V_L$ onto the dashed circle. The absorbed power drops to zero even when $|V_L|$ is large, because on that circle $V_L$ and $R_g I$ meet at $90^\circ$, meaning the load is purely reactive. An ideal inductor or capacitor stores energy for a quarter cycle and returns it during the next, so its average power is zero.`,
            tex`Arrossega la punta de $V_L$ fins al cercle discontinu. La potència absorbida cau a zero fins i tot amb $|V_L|$ gran, perquè sobre aquest cercle $V_L$ i $R_g I$ es tallen a $90^\circ$ i la càrrega és purament reactiva. Una bobina o un condensador ideals emmagatzemen energia durant un quart de període i la retornen al següent, amb potència mitjana nul·la.`,
          )}
        </P>
        <P>
          {t(
            tex`Now drag the tip to the centre of the circle, $V_L = V_g/2$. Here $Z_L = R_g$, the load absorbs the maximum power this generator can supply, and that maximum is the available power $P_{av}$. Any other load absorbs a fraction $C_d = P_L/P_{av}$ of it.`,
            tex`Ara arrossega la punta al centre del cercle, $V_L = V_g/2$. Aquí $Z_L = R_g$, la càrrega absorbeix la màxima potència que pot lliurar aquest generador, anomenada potència disponible $P_{av}$. Qualsevol altra càrrega n'absorbeix una fracció $C_d = P_L/P_{av}$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`With rms phasors, power is $|V_L|^2 \mathrm{Re}(Y_L)$. With peak phasors, include a factor of $1/2$ from averaging $\cos^2(\omega t)$.`,
            tex`Amb fasors eficaços, la potència és $|V_L|^2 \mathrm{Re}(Y_L)$. Amb fasors de pic, apareix un factor $1/2$ de la mitjana de $\cos^2(\omega t)$.`,
          )}
          equation={tex`P_L = |V_L|_{ef}^2\,\mathrm{Re}(Y_L) = \tfrac12|V_L|_{p}^2\,\mathrm{Re}(Y_L) \qquad P_{av} = \frac{|V_g|_{ef}^2}{4R_g} \qquad C_d = \frac{P_L}{P_{av}} = \frac{4R_gR_L}{|Z_g + Z_L|^2}`}
        />
      </ProseSection>

      <ProseSection
        id="levels"
        title={t('Decibels along a chain', 'Decibels en una cadena')}
      >
        <P>
          {t(
            tex`Each matched cable or amplifier multiplies the power by a constant factor. Converting to decibels turns those multiplications into vertical steps that you simply add or subtract along the chain. Change the cable length below and watch every downstream level shift by the same number of dB.`,
            tex`Cada cable o amplificador adaptat multiplica la potència per un factor constant. Passar a decibels transforma aquests productes en graons verticals que se sumen o es resten al llarg de la cadena. Canvia la longitud del cable a sota i observa com tots els nivells posteriors es desplacen exactament els mateixos dB.`,
          )}
        </P>
      </ProseSection>
      <div className="mt-6">
        <LevelChainFigure
          id="staircase"
          number="01B"
          visual={{
            kind: 'level-chain',
            title: t(
              'Power levels along a matched chain',
              'Nivells de potència en una cadena adaptada',
            ),
            inputDbm: -10,
            z0: 50,
            stages: [
              {
                id: 'lna',
                label: t('amp 1', 'ampli 1'),
                kind: 'amplifier',
                gainDb: 18,
              },
              {
                id: 'run',
                label: t('cable', 'cable'),
                kind: 'cable',
                dbPerMetre: 0.3,
                metres: 40,
              },
              {
                id: 'pa',
                label: t('amp 2', 'ampli 2'),
                kind: 'amplifier',
                gainDb: 24,
              },
            ],
          }}
        />
      </div>
      <ProseSection
        id="heat"
        title={t('Dissipated power in watts', 'Potència dissipada en watts')}
        depth={2}
      >
        <P>
          {t(
            tex`Keep levels and ratios distinct. A quantity in dBm is an absolute power referenced to $1\ \text{mW}$, whereas a gain or loss in dB is a dimensionless ratio. Adding a ratio in dB to a power in dBm produces a new power in dBm, while subtracting two dBm values produces a ratio in dB. For example, if $10\ \text{dBm}$ ($10\ \text{mW}$) enters a $3\ \text{dB}$ cable, $7\ \text{dBm}$ ($5\ \text{mW}$) comes out. The difference $10 - 7 = 3\ \text{dB}$ tells you the ratio is $2$, while the heat dissipated is $10\ \text{mW} - 5\ \text{mW} = 5\ \text{mW}$. Always convert to watts or milliwatts before subtracting powers.`,
            tex`Distingeix sempre nivells absoluts i relacions. Un valor en dBm és una potència absoluta referida a $1\ \text{mW}$, mentre que un guany o unes pèrdues en dB són una relació adimensional. Sumar dB a dBm dona una nova potència en dBm; restar dos valors en dBm dona una relació en dB. Si entren $10\ \text{dBm}$ ($10\ \text{mW}$) en un cable de $3\ \text{dB}$, en surten $7\ \text{dBm}$ ($5\ \text{mW}$). La diferència $10 - 7 = 3\ \text{dB}$ indica un factor $2$, però la calor dissipada és $10\ \text{mW} - 5\ \text{mW} = 5\ \text{mW}$. Converteix sempre a watts o mil·liwatts abans de restar potències.`,
          )}
        </P>
        <P>
          {t(
            tex`Voltages use $20\log$ because power scales as $V^2/R$. Consequently, a voltage level in dBV or $\text{dB}\mu\text{V}$ only determines a power once you know the impedance $R$.`,
            tex`Les tensions porten $20\log$ perquè la potència escala com $V^2/R$. Per això un nivell de tensió en dBV o $\text{dB}\mu\text{V}$ només fixa una potència quan coneixes la impedància $R$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Use $10\log$ for power, $20\log$ for voltage, and $10\log R$ to convert between them.`,
            tex`Fes servir $10\log$ per a potència, $20\log$ per a tensió i $10\log R$ per passar de l'una a l'altra.`,
          )}
          equation={t(
            tex`P(\text{dBm}) = 10\log\frac{P}{1\,\text{mW}} \qquad P(\text{dBW}) = V(\text{dBV}) - 10\log R \qquad P_{dis} = P_e - P_s \qquad L(\text{dB}) = \alpha_{\text{dB}}\,\ell \qquad \alpha_{\text{dB}} = 8.686\,\alpha_{\text{Np/m}}`,
            tex`P(\text{dBm}) = 10\log\frac{P}{1\,\text{mW}} \qquad P(\text{dBW}) = V(\text{dBV}) - 10\log R \qquad P_{dis} = P_e - P_s \qquad L(\text{dB}) = \alpha_{\text{dB}}\,\ell \qquad \alpha_{\text{dB}} = 8{,}686\,\alpha_{\text{Np/m}}`,
          )}
        />
      </ProseSection>

      <ExamNotes
        id="final"
        asked={t(
          tex`About 14 % of final points (June 2023 to June 2026). Every final includes a phasor circuit, two give scope amplitudes and a delay as above, and five include a decibel chain.`,
          tex`Al voltant del 14 % dels punts del final (juny de 2023 a juny de 2026). Tots els finals inclouen un circuit fasorial, dos donen amplituds i retard a l'oscil·loscopi com a dalt, i cinc porten una cadena en decibels.`,
        )}
        given={[
          t(
            tex`Definitions of dB, dBm, and dBµV, plus $\tau = -(\varphi_v - \varphi_g)/\omega$, $P_{av}$, $P_L$, and $C_d$.`,
            tex`Definicions de dB, dBm i dBµV, a més de $\tau = -(\varphi_v - \varphi_g)/\omega$, $P_{av}$, $P_L$ i $C_d$.`,
          ),
          t(
            tex`Impedances $Z_L = j\omega L$ (inductor) and $Z_C = 1/(j\omega C)$ (capacitor).`,
            tex`Impedàncies $Z_L = j\omega L$ (bobina) i $Z_C = 1/(j\omega C)$ (condensador).`,
          ),
          t(
            tex`Loss $L = 1/G$ and conversion $\alpha_{\text{dB}} = 20\log_{10}(e)\,\alpha \approx 8.686\,\alpha$.`,
            tex`Pèrdues $L = 1/G$ i conversió $\alpha_{\text{dB}} = 20\log_{10}(e)\,\alpha \approx 8{,}686\,\alpha$.`,
          ),
        ]}
        missing={[
          t(
            tex`The voltage divider $V_L = V_g Z_L/(Z_g + Z_L)$ and its inverted form $V_g/V_L = 1 + R_g Y_L$.`,
            tex`El divisor de tensió $V_L = V_g Z_L/(Z_g + Z_L)$ i la forma invertida $V_g/V_L = 1 + R_g Y_L$.`,
          ),
          t(
            tex`Susceptances: $B = \omega C$ for a capacitor and $B = -1/(\omega L)$ for an inductor.`,
            tex`Susceptàncies: $B = \omega C$ en un condensador i $B = -1/(\omega L)$ en una bobina.`,
          ),
        ]}
        traps={[
          t(
            tex`The formula sheet writes powers for rms phasors. With peak phasors, divide the power by $2$.`,
            tex`El formulari escriu les potències per a fasors eficaços. Amb fasors de pic, divideix la potència per $2$.`,
          ),
          t(
            tex`A positive delay $\tau > 0$ gives a negative phase shift; $\tau < 0$ means the load leads.`,
            tex`Un retard positiu $\tau > 0$ dona un desfasament negatiu; $\tau < 0$ indica que la càrrega s'avança.`,
          ),
          t(
            tex`Never subtract dBm values to find dissipated heat. Convert both powers to watts first.`,
            tex`No restis mai valors en dBm per trobar la calor dissipada. Passa primer totes dues potències a watts.`,
          ),
        ]}
        topics={['circuits']}
      />
    </LessonLayout>
  )
}

export { PhasorsPage }
