import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { EquationReveal } from '@/components/EquationReveal.tsx'
import { BounceWorkbench } from '@/components/figures/BounceWorkbench.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { MathText } from '@/components/MathText.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'
import {
  aprilSnapshot,
  aprilSnapshotQuestionFor,
  defaultTransientState,
} from '@/content/transient-presets.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

function TransientsPage() {
  const { locale, t } = useLocale()
  const [example, setExample] = useState(0)
  const toc: ReadonlyArray<TocItem> = [
    { id: 'top', title: t('Overview', 'Resum') },
    {
      id: 'workbench',
      title: t('Bounce diagram', 'Diagrama de rebots'),
      depth: 2,
    },
    {
      id: 'predict',
      title: t('Predict: initial current', 'Predicció: corrent inicial'),
      depth: 2,
    },
    {
      id: 'ends',
      title: t('Reflections at the ends', 'Reflexions als extrems'),
    },
    {
      id: 'reading',
      title: t('Reading a bounce diagram', 'Llegir un diagrama de rebots'),
    },
    {
      id: 'snapshot',
      title: t('Example: April 2026 P3', 'Exemple: abril 2026 P3'),
      depth: 2,
    },
    { id: 'steady', title: t('Steady state', 'Règim permanent') },
  ]

  return (
    <LessonLayout
      eyebrow={t('Unit 02 / Transients', 'Tema 02 / Transitoris')}
      title={t(
        'Transients and bounce diagrams',
        'Transitoris i diagrames de rebots',
      )}
      lead={t(
        tex`When a switch closes, a signal travels at finite speed down the line. Until the first reflection returns at $t = 2T$, the generator sees only $Z_0$ and cannot tell what load sits at the far end.`,
        tex`Quan es tanca un interruptor, el senyal viatja a velocitat finita per la línia. Fins que torna la primera reflexió a $t = 2T$, el generador només veu $Z_0$ i encara no sap quina càrrega hi ha a l'altre extrem.`,
      )}
      toc={toc}
    >
      <BounceWorkbench
        key={example}
        initial={example === 0 ? defaultTransientState : aprilSnapshot.state}
      />

      <PredictionPrompt
        id="predict"
        eyebrow={t('Predict first', 'Prediu primer')}
        question={t(
          tex`A $5\ \text{V}$ source with $R_g = 100\ \Omega$ drives a $50\ \Omega$ line ended in a short circuit. What current leaves the generator right after switch-on?`,
          tex`Una font de $5\ \text{V}$ amb $R_g = 100\ \Omega$ alimenta una línia de $50\ \Omega$ acabada en curtcircuit. Quin corrent surt del generador just després de tancar l'interruptor?`,
        )}
        options={[t('33.3 mA', '33,3 mA'), '50 mA', '0 mA']}
        correct={0}
        explanation={t(
          tex`The wavefront needs one transit time $T$ to reach the short and another $T$ for the reflection to return. For $0 < t < 2T$, the generator drives a resistance equal to $Z_0 = 50\ \Omega$, so $I_1^+ = 5/(100 + 50) = 33.3\ \text{mA}$. The DC short-circuit current of $50\ \text{mA}$ only appears after the bounces die out.`,
          tex`El front d'ona necessita un temps de trànsit $T$ per arribar al curtcircuit i un altre $T$ perquè torni la reflexió. Per a $0 < t < 2T$, el generador veu una resistència igual a $Z_0 = 50\ \Omega$, de manera que $I_1^+ = 5/(100 + 50) = 33{,}3\ \text{mA}$. El corrent de curtcircuit de $50\ \text{mA}$ en CC només apareix quan els rebots s'extingeixen.`,
        )}
      />

      <ProseSection
        id="ends"
        title={t('Reflections at the ends', 'Reflexions als extrems')}
      >
        <P>
          {t(
            tex`Select Short and Voltage above, and watch the right end at $t = T$. The incoming copper wave carries voltage $V_1^+$ into a short circuit where the conductors touch and total voltage must remain zero. To enforce $V = 0$ at $z = \ell$, the short launches a reflected wave with $V_2^- = -V_1^+$ so that $V_1^+ + V_2^- = 0$.`,
            tex`Selecciona Curtcircuit i Tensió a dalt, i fixa't a l'extrem dret a $t = T$. L'ona de color coure entrant porta tensió $V_1^+$ cap a un curtcircuit on els conductors es toquen i la tensió total ha de ser zero. Per imposar $V = 0$ a $z = \ell$, el curtcircuit llança una ona reflectida $V_2^- = -V_1^+$ de manera que $V_1^+ + V_2^- = 0$.`,
          )}
        </P>
        <P>
          {t(
            tex`Now switch to Current. A reflected wave travels toward $-z$, so its current is $I^- = -V^-/Z_0$. Because the short reverses both the voltage sign and the direction of travel, the two minus signs cancel and the currents add: $I_2^- = +I_1^+$, doubling the current at the short.`,
            tex`Canvia ara a Corrent. Una ona reflectida viatja cap a $-z$, així que el seu corrent és $I^- = -V^-/Z_0$. Com que el curtcircuit inverteix alhora el signe de la tensió i el sentit de propagació, els dos signes menys es cancel·len i els corrents se sumen: $I_2^- = +I_1^+$, duplicant el corrent al curtcircuit.`,
          )}
        </P>
        <P>
          {t(
            tex`Select Match load ($R_L = Z_0$). The incoming wave already has $V^+/I^+ = Z_0 = R_L$, so Ohm's law at the load is satisfied with zero reflection and the dashed path vanishes. For any other load resistance, the load launches just enough reflected wave to bring $(V^+ + V^-)/(I^+ + I^-)$ equal to $R_L$.`,
            tex`Selecciona Adapta càrrega ($R_L = Z_0$). L'ona entrant ja compleix $V^+/I^+ = Z_0 = R_L$, així que la llei d'Ohm a la càrrega se satisfà sense reflexió i el camí discontinu desapareix. Per a qualsevol altra resistència de càrrega, aquesta llança l'ona reflectida justa perquè $(V^+ + V^-)/(I^+ + I^-)$ iguali $R_L$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Apply Ohm's law to the total voltage and total current at the load to find the voltage reflection coefficient $\rho_L$.`,
            tex`Aplica la llei d'Ohm a la tensió total i al corrent total a la càrrega per obtenir el coeficient de reflexió en tensió $\rho_L$.`,
          )}
          equation={tex`V^++V^-=R_L\,\frac{V^+-V^-}{Z_0} \qquad \rho_L=\frac{V^-}{V^+}=\frac{R_L-Z_0}{R_L+Z_0} \qquad I^-=-\rho_L I^+`}
        />
        <P>
          {t(
            tex`When that reflected wave arrives back at the generator at $t = 2T$, the DC source voltage is constant, so incremental changes see only $R_g$. Replacing $R_L$ with $R_g$ gives the generator reflection coefficient $\rho_g$.`,
            tex`Quan aquesta ona reflectida torna al generador a $t = 2T$, la font de CC és constant i les variacions només veuen $R_g$. Substituir $R_L$ per $R_g$ dona el coeficient de reflexió al generador $\rho_g$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`The voltage divider of $R_g$ and $Z_0$ sets the first wave; $\rho_g$ sets every later re-reflection at the source.`,
            tex`El divisor de tensió entre $R_g$ i $Z_0$ fixa la primera ona; $\rho_g$ fixa cada nova reflexió posterior al generador.`,
          )}
          equation={tex`V_1^+=V_g\frac{Z_0}{R_g+Z_0} \qquad \rho_g=\frac{R_g-Z_0}{R_g+Z_0}`}
        />
      </ProseSection>

      <ProseSection
        id="reading"
        title={t('Reading a bounce diagram', 'Llegir un diagrama de rebots')}
      >
        <P>
          {t(
            tex`Read upward from the bottom left ($z = 0, t = 0$). Each diagonal represents one wavefront crossing the line in time $T = \ell / v$. To find the voltage or current at any point $(z, t)$, pick that vertical column on the diagram and sum the signed labels of every diagonal below the red time line.`,
            tex`Llegeix cap amunt des de baix a l'esquerra ($z = 0, t = 0$). Cada diagonal representa un front d'ona que travessa la línia en un temps $T = \ell / v$. Per saber la tensió o el corrent en un punt $(z, t)$, situa't a aquesta columna vertical i suma amb signe totes les diagonals que queden per sota de la línia vermella del temps.`,
          )}
        </P>
        <P>
          {t(
            tex`Looking horizontally along the red line gives the spatial snapshot below the lattice. Wherever the red line intersects a diagonal, the region behind the wavefront already includes that wave while the region ahead of it has not seen it yet, producing the step in the bottom plot. Drag the time cursor upward to watch that step sweep back and forth.`,
            tex`Mirar horitzontalment al llarg de la línia vermella dona el perfil espacial dibuixat a sota. Allà on la línia vermella talla una diagonal, la regió darrere del front ja inclou aquesta ona mentre la de davant encara no l'ha rebuda, creant el graó del gràfic inferior. Arrossega el cursor de temps cap amunt per veure com aquest graó recorre la línia d'un extrem a l'altre.`,
          )}
        </P>
        <P>
          {t(
            tex`The staircase on the right records the load waveform $I_L(t)$ or $V_L(t)$. For example, in April 2025 P3 the first wave reaches the load at $T = 1.75\ \mu\text{s}$ and jumps the current from $0$ to $37.04\ \text{mA}$ (both $I_1^+$ and its immediate reflection $I_2^-$ add at the load). At $3T = 5.25\ \mu\text{s}$ it steps down to $35.67\ \text{mA}$, which is the final step before the $6\ \mu\text{s}$ cutoff, already close to the $35.71\ \text{mA}$ steady state.`,
            tex`L'escala de la dreta registra la forma d'ona a la càrrega $I_L(t)$ o $V_L(t)$. A l'examen d'abril de 2025 P3, la primera ona arriba a la càrrega a $T = 1{,}75\ \mu\text{s}$ i fa saltar el corrent de $0$ a $37{,}04\ \text{mA}$ (a la càrrega se sumen $I_1^+$ i la seva reflexió immediata $I_2^-$). A $3T = 5{,}25\ \mu\text{s}$ baixa a $35{,}67\ \text{mA}$, l'últim esglaó abans dels $6\ \mu\text{s}$ i ja molt a prop dels $35{,}71\ \text{mA}$ de règim permanent.`,
          )}
        </P>
      </ProseSection>

      <ProseSection
        id="snapshot"
        title={t('Example: April 2026 P3', 'Exemple: abril 2026 P3')}
        depth={2}
      >
        <blockquote
          className="border-y border-border-strong py-4 font-serif text-xl leading-7"
          lang={locale}
        >
          <MathText text={aprilSnapshotQuestionFor(locale)} />
        </blockquote>
        <P>
          {t(
            tex`A $20\ \text{V}$ step with $R_g = 50\ \Omega$ drives an $18\ \text{m}$ line ($Z_0 = 75\ \Omega$, $\varepsilon_r = 1.78$) ended in $R_L = 100\ \Omega$. One transit takes $T = \ell\sqrt{\varepsilon_r}/c = 80\ \text{ns}$. At $t = 220\ \text{ns} = 2.75T$, two waves have crossed the entire line and the third wave has travelled $0.75 \times 18\ \text{m} = 13.5\ \text{m}$ from the generator.`,
            tex`Un graó de $20\ \text{V}$ amb $R_g = 50\ \Omega$ alimenta una línia de $18\ \text{m}$ ($Z_0 = 75\ \Omega$, $\varepsilon_r = 1{,}78$) acabada en $R_L = 100\ \Omega$. Un trànsit dura $T = \ell\sqrt{\varepsilon_r}/c = 80\ \text{ns}$. A $t = 220\ \text{ns} = 2{,}75T$, dues ones ja han creuat tota la línia i la tercera ha recorregut $0{,}75 \times 18\ \text{m} = 13{,}5\ \text{m}$ des del generador.`,
          )}
        </P>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-sm border border-border-strong bg-card px-3 py-2 text-sm hover:border-foreground focus-visible:outline-ring"
          onClick={() => {
            setExample((value) => value + 1)
            document.getElementById('workbench')?.scrollIntoView()
          }}
        >
          {t('Load 220 ns snapshot', 'Carrega el perfil a 220 ns')}{' '}
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
        <EquationReveal
          sentence={t(
            tex`Waves 1 and 2 cover the whole cable; wave 3 only covers $z < 13.5\ \text{m}$, creating a step there.`,
            tex`Les ones 1 i 2 cobreixen tot el cable; l'ona 3 només arriba fins a $z < 13{,}5\ \text{m}$, i hi crea un graó.`,
          )}
          equation={t(
            tex`I_1^+=160\ \text{mA} \qquad I_2^-=-\rho_L I_1^+=-22.86\ \text{mA} \qquad I_3^+=-\rho_g I_2^-=-4.57\ \text{mA} \qquad I(z<13.5\,\text{m})=132.57\ \text{mA} \qquad I(z>13.5\,\text{m})=137.14\ \text{mA}`,
            tex`I_1^+=160\ \text{mA} \qquad I_2^-=-\rho_L I_1^+=-22{,}86\ \text{mA} \qquad I_3^+=-\rho_g I_2^-=-4{,}57\ \text{mA} \qquad I(z<13{,}5\,\text{m})=132{,}57\ \text{mA} \qquad I(z>13{,}5\,\text{m})=137{,}14\ \text{mA}`,
          )}
        />
      </ProseSection>

      <ProseSection id="steady" title={t('Steady state', 'Règim permanent')}>
        <P>
          {t(
            tex`Compare any two consecutive copper arrows heading toward the load. Between them, the wave reflected once at $R_L$ and once at $R_g$, so each forward wave equals the previous one multiplied by $\rho_L\rho_g$. When $\rho_L\rho_g < 0$, the staircase overshoots and rings around the final value; as long as $|\rho_L\rho_g| < 1$, the bounces decay to zero.`,
            tex`Compara dues fletxes coure consecutives que van cap a la càrrega. Entre l'una i l'altra, l'ona ha rebotat un cop a $R_L$ i un cop a $R_g$, així que cada ona incident és l'anterior multiplicada per $\rho_L\rho_g$. Quan $\rho_L\rho_g < 0$, l'escala sobrepassa el valor final i oscil·la al seu voltant; mentre $|\rho_L\rho_g| < 1$, els rebots s'esmorteixen fins a zero.`,
          )}
        </P>
        <P>
          {t(
            tex`At the load, each arriving wave $V^+$ immediately creates $\rho_L V^+$, contributing $(1 + \rho_L)V^+$ to the load voltage. Summing the geometric series cancels $Z_0$ completely and recovers the ordinary DC voltage divider.`,
            tex`A la càrrega, cada ona entrant $V^+$ genera immediatament $\rho_L V^+$ i aporta $(1 + \rho_L)V^+$ a la tensió de càrrega. Sumar la sèrie geomètrica fa desaparèixer $Z_0$ per complet i recupera el divisor de tensió habitual de CC.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Summing all round trips on a lossless line yields the same final DC voltage and current as a direct wire between $R_g$ and $R_L$.`,
            tex`Sumar totes les anades i tornades en una línia ideal dona la mateixa tensió i el mateix corrent de CC que un fil directe entre $R_g$ i $R_L$.`,
          )}
          equation={tex`V_L(\infty)=V_1^+(1+\rho_L)\sum_{n=0}^{\infty}(\rho_g\rho_L)^n \qquad V_L(\infty)=V_1^+\frac{1+\rho_L}{1-\rho_g\rho_L} \qquad I(\infty)=\frac{V_g}{R_g+R_L}`}
        />
        <P>
          {t(
            tex`In April 2026 P3, that gives $I(\infty) = 20\ \text{V}/(50 + 100)\ \Omega = 133.33\ \text{mA}$ everywhere along the line. With a sinusoidal source instead of a DC step, each round trip also picks up a phase delay $e^{-j2\beta\ell}$, turning this real sum into a complex sum of phasors.`,
            tex`A abril de 2026 P3 això dona $I(\infty) = 20\ \text{V}/(50 + 100)\ \Omega = 133{,}33\ \text{mA}$ a tota la línia. Amb una font sinusoidal en lloc d'un graó de CC, cada anada i tornada afegeix també un desfasament $e^{-j2\beta\ell}$, convertint aquesta suma real en una suma complexa de fasors.`,
          )}
        </P>
        <p>
          <Link
            to="/standing-waves#bounces"
            className="inline-flex items-center gap-2 text-[16px] underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
          >
            {t(
              'See the sinusoidal round-trip sum in Unit 03',
              "Mira la suma sinusoidal d'anades i tornades al Tema 03",
            )}
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </p>
      </ProseSection>
    </LessonLayout>
  )
}

export { TransientsPage }
