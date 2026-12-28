import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { SlottedLineFigure } from '@/components/figures/SlottedLineFigure.tsx'
import { WaveguideFigure } from '@/components/figures/WaveguideFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

function WaveguidesPage() {
  const { t } = useLocale()
  const toc: ReadonlyArray<TocItem> = [
    { id: 'top', title: t('Overview', 'Resum') },
    {
      id: 'workbench',
      title: t(
        'Dispersion and $\\mathrm{TE}_{10}$ field',
        'Dispersió i camp $\\mathrm{TE}_{10}$',
      ),
      depth: 2,
    },
    {
      id: 'predict',
      title: t('Predict: dielectric filling', 'Predicció: dielèctric intern'),
      depth: 2,
    },
    {
      id: 'zigzag',
      title: t(
        'Bouncing plane waves and cutoff',
        'Ones planes i freqüència de tall',
      ),
    },
    {
      id: 'modes',
      title: t(
        'Higher modes and single-mode band',
        'Modes superiors i banda monomode',
      ),
      depth: 2,
    },
    {
      id: 'velocities',
      title: t('Phase and group velocity', 'Velocitat de fase i de grup'),
    },
    {
      id: 'field',
      title: t('Electric field and power', 'Camp elèctric i potència'),
    },
    {
      id: 'slotted',
      title: t('Slotted-line measurement', 'Mesura amb línia ranurada'),
    },
    {
      id: 'shift',
      title: t(
        'Finding $\\rho_L$ from minimum shift',
        'Trobar $\\rho_L$ pel desplaçament',
      ),
      depth: 2,
    },
    {
      id: 'losses',
      title: t('Evanescence and wall loss', 'Evanescència i pèrdues'),
    },
    { id: 'final', title: t('Exam reference', "Referència d'examen") },
  ]

  return (
    <LessonLayout
      eyebrow={t(
        'Unit 05 / Rectangular waveguides',
        "Tema 05 / Guies d'ona rectangulars",
      )}
      title={t('Rectangular waveguides', "Guies d'ona rectangulars")}
      lead={t(
        tex`A hollow metal tube has no inner conductor, yet waves propagate inside it above a cutoff frequency set by its width. Drag the red frequency line down to see propagation turn into exponential decay.`,
        tex`Un tub metàl·lic buit no té conductor interior, però s'hi propaguen ones per sobre d'una freqüència de tall fixada per la seva amplada. Arrossega la línia vermella de freqüència cap avall per veure com la propagació es converteix en atenuació exponencial.`,
      )}
      toc={toc}
    >
      <WaveguideFigure
        id="workbench"
        number="05"
        visual={{
          kind: 'waveguide',
          title: t(
            tex`Dispersion and $\mathrm{TE}_{10}$ field`,
            tex`Dispersió i camp $\mathrm{TE}_{10}$`,
          ),
          aMm: 32,
          bMm: 14,
          epsilonR: 1,
          frequencyGhz: 7,
          fMaxGhz: 15,
          powerW: 1,
          showWallLoss: true,
        }}
      />

      <PredictionPrompt
        id="predict"
        eyebrow={t('Predict first', 'Prediu primer')}
        question={t(
          tex`Fill the waveguide with a dielectric of $\varepsilon_r = 4$ without changing its dimensions $a$ and $b$. What happens to the fundamental cutoff frequency $f_{c10}$?`,
          tex`Omple la guia d'ona amb un dielèctric de $\varepsilon_r = 4$ sense canviar les dimensions $a$ i $b$. Què passa amb la freqüència de tall fonamental $f_{c10}$?`,
        )}
        options={[
          t('It halves', 'Es redueix a la meitat'),
          t('It doubles', 'Es duplica'),
          t('It stays the same', 'Es manté igual'),
        ]}
        correct={0}
        explanation={t(
          tex`At cutoff, exactly half a wavelength fits across the wide dimension $a$. Inside a dielectric with $\varepsilon_r = 4$, wavelengths shorten by $\sqrt{4} = 2$, so half the frequency already fits across $a$. Every mode's cutoff shifts down by the same factor $\sqrt{\varepsilon_r}$.`,
          tex`Al tall hi cap exactament mitja longitud d'ona a l'amplada $a$. Dins d'un dielèctric amb $\varepsilon_r = 4$, la longitud d'ona s'escurça un factor $\sqrt{4} = 2$, de manera que amb la meitat de freqüència ja hi cap mitja ona. El tall de tots els modes baixa en el mateix factor $\sqrt{\varepsilon_r}$.`,
        )}
      />

      <ProseSection
        id="zigzag"
        title={t(
          'Bouncing plane waves and cutoff',
          'Ones planes i freqüència de tall',
        )}
      >
        <P>
          {t(
            tex`In the top view, the fundamental $\mathrm{TE}_{10}$ mode is the superposition of two plane waves bouncing back and forth between the side walls (solid copper and dashed blue rays). Their electric fields point vertically (dots out of the page, crosses into it) and cancel on both metal walls.`,
            tex`A la vista superior, el mode fonamental $\mathrm{TE}_{10}$ és la superposició de dues ones planes que reboten entre les parets laterals (raigs coure continu i blau discontinu). El seu camp elèctric és vertical (punts sortint del paper, creus entrant-hi) i s'anul·la sobre totes dues parets metàl·liques.`,
          )}
        </P>
        <P>
          {t(
            tex`For those two waves to cancel on both walls simultaneously, their bounce angle must match the width $a$. Lower the frequency and the wavelength grows, forcing the rays to bounce more steeply across the tube. At $f_{c10} = c/(2a\sqrt{\varepsilon_r})$, half a wavelength equals $a$: the wave bounces straight between the walls with zero forward progress. Below $f_{c10}$, no real angle satisfies the boundary condition.`,
            tex`Perquè totes dues ones s'anul·lin alhora sobre les dues parets, l'angle de rebot ha de quadrar amb l'amplada $a$. Si abaixes la freqüència, la longitud d'ona creix i els raigs reboten cada cop més transversals. A $f_{c10} = c/(2a\sqrt{\varepsilon_r})$, mitja longitud d'ona iguala $a$: l'ona rebota perpendicularment entre parets sense avançar. Per sota de $f_{c10}$ cap angle real compleix les condicions de contorn.`,
          )}
        </P>
        <P>
          {t(
            tex`Almost every waveguide formula hinges on one dimensionless factor, $\sqrt{1 - (f_c/f)^2}$, which is the cosine of the angle between the bouncing ray and the guide axis.`,
            tex`Gairebé totes les fórmules de guies d'ona depenen d'un sol factor adimensional, $\sqrt{1 - (f_c/f)^2}$, que és el cosinus de l'angle entre els raigs que reboten i l'eix de la guia.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`The axial phase constant $\beta$ is the component of $k$ along the guide; the transverse component $k_c = \pi/a$ is fixed by the wall spacing.`,
            tex`La constant de fase axial $\beta$ és la projecció de $k$ al llarg de la guia; la component transversal $k_c = \pi/a$ queda fixada per la separació entre parets.`,
          )}
          equation={tex`f_{c10} = \frac{c}{2a\sqrt{\varepsilon_r}} \qquad k^2 = \beta^2 + k_c^2 \qquad \beta = k\sqrt{1 - (f_c/f)^2} \qquad \lambda_g = \frac{\lambda}{\sqrt{1 - (f_c/f)^2}}`}
        />
      </ProseSection>

      <ProseSection
        id="modes"
        title={t(
          'Higher modes and single-mode band',
          'Modes superiors i banda monomode',
        )}
        depth={2}
      >
        <P>
          {t(
            tex`Drag the frequency line upward until it crosses a second curve. Above that second cutoff, more than one mode can propagate at the same frequency with different group velocities; when multiple modes are excited, a pulse splits into arriving copies. Practical waveguides therefore operate in the single-mode band between the first and second cutoffs.`,
            tex`Arrossega la línia de freqüència cap amunt fins que talli una segona corba. Per sobre d'aquest segon tall es poden propagar diversos modes a la mateixa freqüència amb velocitats de grup diferents; si se n'exciten més d'un, un pols es divideix en còpies que arriben desfasades. Per això les guies treballen a la banda monomode entre el primer i el segon tall.`,
          )}
        </P>
        <P>
          {t(
            tex`For $a > b$, the second mode is either $\mathrm{TE}_{20}$ (at $2f_{c10}$) or $\mathrm{TE}_{01}$ (at $c/(2b\sqrt{\varepsilon_r})$). Keeping $b \le a/2$ ensures no higher mode appears below $2f_{c10}$ and gives the widest possible single-mode band of one full octave (with $\mathrm{TE}_{20}$ strictly second for $b < a/2$); shrinking $b$ further adds no bandwidth and concentrates the same power into a higher peak electric field. TM modes require both $m \ge 1$ and $n \ge 1$, so the lowest is $\mathrm{TM}_{11}$, degenerate with $\mathrm{TE}_{11}$.`,
            tex`Amb $a > b$, el segon mode és $\mathrm{TE}_{20}$ (a $2f_{c10}$) o $\mathrm{TE}_{01}$ (a $c/(2b\sqrt{\varepsilon_r})$). Mantenir $b \le a/2$ assegura que no aparegui cap mode per sota de $2f_{c10}$ i dona la màxima banda monomode possible, d'una octava sencera (amb $\mathrm{TE}_{20}$ estrictament segon si $b < a/2$); reduir $b$ encara més no afegeix ample de banda i concentra la mateixa potència en un camp elèctric més alt. Els modes TM exigeixen $m \ge 1$ i $n \ge 1$, de manera que el més baix és $\mathrm{TM}_{11}$, degenerat amb $\mathrm{TE}_{11}$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Each mode index $m$ or $n$ counts half-wavelengths across $a$ or $b$.`,
            tex`Cada índex $m$ o $n$ compta quantes semilongituds d'ona caben al llarg d'$a$ o de $b$.`,
          )}
          equation={tex`f_{cmn} = \frac{c}{2\sqrt{\varepsilon_r}}\sqrt{\left(\frac{m}{a}\right)^2 + \left(\frac{n}{b}\right)^2} = f_{c10}\sqrt{m^2 + n^2\left(\frac{a}{b}\right)^2}`}
        />
      </ProseSection>

      <ProseSection
        id="velocities"
        title={t('Phase and group velocity', 'Velocitat de fase i de grup')}
      >
        <P>
          {t(
            tex`On the dispersion plot, the dashed line from the origin to the operating dot has slope $f/\beta = v_p/(2\pi)$, while the solid tangent to the curve has slope $df/d\beta = v_g/(2\pi)$. Drag down toward cutoff: the chord turns vertical ($v_p \to \infty$) while the tangent flattens ($v_g \to 0$).`,
            tex`Al diagrama de dispersió, la recta discontínua de l'origen fins al punt de treball té pendent $f/\beta = v_p/(2\pi)$, mentre que la tangent contínua a la corba té pendent $df/d\beta = v_g/(2\pi)$. Baixa cap al tall: la corda es torna vertical ($v_p \to \infty$) i la tangent s'aplana ($v_g \to 0$).`,
          )}
        </P>
        <P>
          {t(
            tex`Wave crests advance along the guide at the phase velocity $v_p$, which exceeds the unbounded speed $v = c/\sqrt{\varepsilon_r}$ (just like the intersection of a slanted ocean wave racing along a seawall) and carries no information. Energy and pulses advance at the group velocity $v_g$, which is the forward projection of the bouncing rays and always stays below $v$. Use $v_g$ for pulse delays and $v_p$ for wavelengths and phase shifts.`,
            tex`Les crestes de fase avancen per la guia a la velocitat de fase $v_p$, superior a la velocitat del medi lliure $v = c/\sqrt{\varepsilon_r}$ (com el punt d'impacte d'una onada obliqua corrent per un espigó), però no transporta informació. L'energia i els polsos viatgen a la velocitat de grup $v_g$, projecció axial dels raigs que reboten, sempre inferior a $v$. Fes servir $v_g$ per a retards de polsos i $v_p$ per a longituds d'ona i desfasaments.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`The ray-angle cosine slows down pulses and stretches the guide wavelength by the exact same factor, keeping $v_g v_p = v^2$.`,
            tex`El cosinus de l'angle dels raigs frena els polsos i estira la longitud d'ona a la guia en el mateix factor, mantenint $v_g v_p = v^2$.`,
          )}
          equation={tex`v_g = v\sqrt{1 - (f_c/f)^2} \qquad v_p = \frac{v}{\sqrt{1 - (f_c/f)^2}} \qquad v = \frac{c}{\sqrt{\varepsilon_r}} \qquad \tau = \frac{\ell}{v_g}`}
        />
      </ProseSection>

      <ProseSection
        id="field"
        title={t('Electric field and power', 'Camp elèctric i potència')}
      >
        <P>
          {t(
            tex`In the cross-section view, the $\mathrm{TE}_{10}$ electric field follows $E_y(x) = E_0\sin(\pi x/a)$, peaking at the centre and vanishing at both side walls. Integrating $|E|^2/Z_{TE}$ over the area $ab$ brings in the average value of $\sin^2(\pi x/a)$, which is $1/2$. That factor of $2$ in the denominator comes from the spatial sine profile; the exam sheet already writes $E_0$ as an rms field.`,
            tex`A la secció transversal, el camp elèctric del mode $\mathrm{TE}_{10}$ segueix $E_y(x) = E_0\sin(\pi x/a)$, màxim al centre i nul a les dues parets laterals. Integrar $|E|^2/Z_{TE}$ sobre l'àrea $ab$ introdueix el valor mitjà de $\sin^2(\pi x/a)$, que és $1/2$. Aquest factor $2$ del denominador prové del perfil espacial sinusoidal; el formulari d'examen ja escriu $E_0$ com a valor eficaç.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Incident power is the central rms field squared times half the cross-sectional area, divided by $Z_{TE}$.`,
            tex`La potència incident és el camp eficaç central al quadrat per la meitat de la secció, dividit per $Z_{TE}$.`,
          )}
          equation={tex`Z_{TE} = \frac{120\pi/\sqrt{\varepsilon_r}}{\sqrt{1 - (f_c/f)^2}} \qquad P^+ = \frac{|E_0^+|^2\,ab}{2Z_{TE}} \qquad P_L = P^+(1 - |\rho_L|^2) \qquad |E|_{\max} = |E_0^+|(1 + |\rho_L|)`}
        />
      </ProseSection>

      <ProseSection
        id="slotted"
        title={t('Slotted-line measurement', 'Mesura amb línia ranurada')}
      >
        <P>
          {t(
            tex`Because a waveguide has no pair of terminals to probe with a voltmeter, impedance is measured with a small probe sliding in a slot along the top wall. First, bolting a flat metal shorting plate onto the flange creates sharp field nulls spaced every $\lambda_g/2$, with one null directly on the flange. Any of those short-plate nulls serves as an electrical copy of the load plane.`,
            tex`Com que una guia d'ona no té dos borns on connectar un voltímetre, la impedància es mesura amb una petita sonda que llisca per una ranura a la paret superior. Primer es cargola una placa metàl·lica de curtcircuit a la brida, creant nuls de camp ben marcats cada $\lambda_g/2$, amb un nul exactament sobre la brida. Qualsevol d'aquests nuls serveix de còpia elèctrica del pla de càrrega.`,
          )}
        </P>
      </ProseSection>
      <div className="mt-6">
        <SlottedLineFigure
          id="probe"
          number="05B"
          visual={{
            kind: 'slotted-line',
            title: t(
              'Slotted-line standing wave',
              'Ona estacionària a la línia ranurada',
            ),
            aMm: 32,
            bMm: 14,
            epsilonR: 1,
            frequencyGhz: 7,
            shiftMm: 11,
            roe: 2.2,
            eMax: 900,
          }}
        />
      </div>
      <ProseSection
        id="shift"
        title={t(
          tex`Finding $\rho_L$ from minimum shift`,
          tex`Trobar $\rho_L$ pel desplaçament del mínim`,
        )}
        depth={2}
      >
        <P>
          {t(
            tex`Replace the plate with the unknown load and drag the red minimum. The ratio of peak to dip gives ROE and therefore $|\rho_L|$. The shift $d$ from a short-plate null toward the generator gives the phase: at any field minimum $\rho = -|\rho_L|$, and walking $d$ back toward the load rotates $\rho$ counterclockwise by $4\pi d/\lambda_g$.`,
            tex`Substitueix la placa per la càrrega desconeguda i arrossega el mínim vermell. El quocient entre màxim i mínim dona la ROE i, per tant, $|\rho_L|$. El desplaçament $d$ des d'un nul de la placa cap al generador dona la fase: a qualsevol mínim de camp $\rho = -|\rho_L|$, i tornar una distància $d$ cap a la càrrega gira $\rho$ en sentit antihorari $4\pi d/\lambda_g$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Twice the spacing between short-plate minima gives $\lambda_g$, which together with $a$ determines the operating frequency.`,
            tex`El doble de la distància entre mínims amb placa dona $\lambda_g$, que juntament amb $a$ fixa la freqüència de treball.`,
          )}
          equation={tex`\rho_L = -|\rho_L|\,e^{+j4\pi d/\lambda_g} \qquad |\rho_L| = \frac{\mathrm{ROE} - 1}{\mathrm{ROE} + 1} \qquad \frac{1}{\lambda^2} = \frac{1}{\lambda_g^2} + \frac{1}{(2a)^2}`}
        />
        <P>
          {t(
            tex`Once $\lambda_g$ and $Z_{TE}$ are known, single-mode waveguide problems follow the exact same transmission-line rules as Units 03 and 04. A thin metallic iris across the guide acts as a shunt susceptance, so every matching technique from Unit 04 carries over directly.`,
            tex`Un cop conegudes $\lambda_g$ i $Z_{TE}$, els problemes de guies en règim monomode segueixen les mateixes regles de línies de transmissió dels Temes 03 i 04. Un iris metàl·lic prim dins la guia actua com una susceptància en paral·lel, de manera que totes les tècniques d'adaptació del Tema 04 s'hi apliquen directament.`,
          )}
        </P>
      </ProseSection>

      <ProseSection
        id="losses"
        title={t(
          'Evanescence and wall loss',
          'Evanescència i pèrdues a les parets',
        )}
      >
        <P>
          {t(
            tex`Below cutoff, the field decays exponentially as $e^{-\alpha z}$ (evanescent wave). No energy is turned into heat; the incident power is reflected back to the generator. Drag the frequency below cutoff in Figure 05 to see how rapidly the field drops per centimetre, which is why below-cutoff tubes make effective microwave attenuators and RF shielding vents.`,
            tex`Per sota del tall, el camp decau exponencialment com $e^{-\alpha z}$ (ona evanescent). No es dissipa energia en calor; la potència incident es reflecteix cap al generador. Baixa la freqüència per sota del tall a la Figura 05 per veure amb quina rapidesa cau el camp per centímetre, raó per la qual els conductes sota tall s'usen com a atenuadors de microones i reixes de blindatge.`,
          )}
        </P>
        <P>
          {t(
            tex`Above cutoff, finite conductivity in the metal walls causes small ohmic losses, typically under $0.1\ \text{dB/m}$ for copper at X-band, far lower than coaxial cable. Wall loss spikes near cutoff because the rays bounce more times per metre of forward progress. None of the eight finals from June 2023 to June 2026 asks for $\alpha_c$, and the formula is not on the exam sheet.`,
            tex`Per sobre del tall, la conductivitat finita de les parets metàl·liques produeix petites pèrdues òhmiques, normalment inferiors a $0{,}1\ \text{dB/m}$ en coure a banda X, molt per sota d'un cable coaxial. Les pèrdues creixen ràpidament prop del tall perquè els raigs reboten més vegades per metre d'avanç. Cap dels vuit finals de juny de 2023 a juny de 2026 demana $\alpha_c$, i la fórmula no és al formulari.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Conductor attenuation is proportional to surface resistance $R_s$ and diverges as $f \to f_c$.`,
            tex`L'atenuació en parets conductores és proporcional a la resistència superficial $R_s$ i divergeix quan $f \to f_c$.`,
          )}
          equation={tex`\alpha_c = \frac{R_s}{b\,\eta\sqrt{1 - (f_c/f)^2}}\left[1 + \frac{2b}{a}\left(\frac{f_c}{f}\right)^2\right] \qquad R_s = \sqrt{\frac{\pi f\mu_0}{\sigma}}`}
        />
      </ProseSection>

      <ExamNotes
        id="final"
        asked={t(
          tex`About 14 % of final points (June 2023 to June 2026). Seven finals terminate a rectangular guide in a mismatched horn or load, six use $\lambda_g$, six link field to power, and five ask for cutoffs or dimensions.`,
          tex`Al voltant del 14 % dels punts del final (juny de 2023 a juny de 2026). Set finals acaben una guia rectangular en una botzina o càrrega desadaptada, sis fan servir $\lambda_g$, sis relacionen camp i potència i cinc demanen freqüències de tall o dimensions.`,
        )}
        given={[
          t(
            tex`$f_{c10}$, $f_{cmn}$, $\beta$, $\lambda_g$, $v_g$, and $Z_{TE}$ in terms of $\sqrt{1 - (f_c/f)^2}$.`,
            tex`$f_{c10}$, $f_{cmn}$, $\beta$, $\lambda_g$, $v_g$ i $Z_{TE}$ en funció de $\sqrt{1 - (f_c/f)^2}$.`,
          ),
          t(
            tex`$P^+ = |E_0^+|^2\,ab/(2Z_{TE})$ (rms fields) and $P_L = P^+ - P^-$.`,
            tex`$P^+ = |E_0^+|^2\,ab/(2Z_{TE})$ (camps eficaços) i $P_L = P^+ - P^-$.`,
          ),
        ]}
        missing={[
          t(
            tex`Phase velocity $v_p = v/\sqrt{1 - (f_c/f)^2}$.`,
            tex`Velocitat de fase $v_p = v/\sqrt{1 - (f_c/f)^2}$.`,
          ),
          t(
            tex`Phase from minimum position: $\rho_L = -|\rho_L|e^{+j4\pi d/\lambda_g}$ (replace minus with plus for a maximum).`,
            tex`Fase des de la posició d'un mínim: $\rho_L = -|\rho_L|e^{+j4\pi d/\lambda_g}$ (amb signe positiu si es mesura un màxim).`,
          ),
          t(
            tex`Power from maximum field: $P_L = |E|_{\max}^2\,ab/(2Z_{TE}\,\mathrm{ROE})$.`,
            tex`Potència des del camp màxim: $P_L = |E|_{\max}^2\,ab/(2Z_{TE}\,\mathrm{ROE})$.`,
          ),
        ]}
        traps={[
          t(
            tex`Using free-space $\lambda$ along the guide: distances between standing-wave minima are $\lambda_g/2$.`,
            tex`Fer servir la $\lambda$ d'espai lliure dins la guia: els mínims de l'ona estacionària se separen $\lambda_g/2$.`,
          ),
          t(
            tex`Using $c$ or $v_p$ for pulse delay: pulses travel at $v_g$.`,
            tex`Fer servir $c$ o $v_p$ per al retard d'un pols: els polsos viatgen a $v_g$.`,
          ),
          t(
            tex`Taking $10^{-RL/10}$ for $|\rho|$: that is $|\rho|^2$; field ratios need $10^{-RL/20}$.`,
            tex`Prendre $10^{-RL/10}$ com a $|\rho|$: això és $|\rho|^2$; per al mòdul de camp cal $10^{-RL/20}$.`,
          ),
          t(
            tex`Assuming $\mathrm{TE}_{20}$ is always the second mode: whenever $b > a/2$, $\mathrm{TE}_{01}$ has a lower cutoff.`,
            tex`Suposar que $\mathrm{TE}_{20}$ és sempre el segon mode: quan $b > a/2$, $\mathrm{TE}_{01}$ té una freqüència de tall més baixa.`,
          ),
        ]}
        topics={['guides']}
      />
    </LessonLayout>
  )
}

export { WaveguidesPage }
