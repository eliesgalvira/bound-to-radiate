import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { MatchingFigure } from '@/components/figures/MatchingFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

function MatchingPage() {
  const { t } = useLocale()
  const toc: ReadonlyArray<TocItem> = [
    { id: 'top', title: t('Overview', 'Resum') },
    {
      id: 'workbench',
      title: t('Matching workbench', "Banc d'adaptació"),
      depth: 2,
    },
    {
      id: 'predict',
      title: t(
        'Predict: $\\lambda/4$ impedance',
        'Predicció: adaptador $\\lambda/4$',
      ),
      depth: 2,
    },
    {
      id: 'quarter',
      title: t('Quarter-wave transformer', 'Adaptador $\\lambda/4$'),
    },
    {
      id: 'element',
      title: t('Line plus one element', 'Línia i un element'),
    },
    {
      id: 'stub',
      title: t('Shorted and open stubs', 'Stubs en curt i en obert'),
      depth: 2,
    },
    { id: 'lumped', title: t('L-networks', 'Xarxes en L') },
    {
      id: 'band',
      title: t('Bandwidth and detuning', 'Ample de banda i desajust'),
      depth: 2,
    },
    { id: 'smith', title: t('The Smith chart', 'La carta de Smith') },
    { id: 'final', title: t('Exam reference', "Referència d'examen") },
  ]

  return (
    <LessonLayout
      eyebrow={t(
        'Unit 04 / Impedance matching',
        "Tema 04 / Adaptació d'impedàncies",
      )}
      title={t('Impedance matching', "Adaptació d'impedàncies")}
      lead={t(
        tex`Any passive load with $\mathrm{Re}(Z_L) > 0$ can be matched to $Z_0$ using two lossless steps. Step through the path on the $\rho$-plane, or drag the red load disc to see how each network adapts.`,
        tex`Qualsevol càrrega passiva amb $\mathrm{Re}(Z_L) > 0$ es pot adaptar a $Z_0$ en dos passos sense pèrdues. Avança pel recorregut al pla $\rho$ o arrossega el disc vermell de la càrrega per veure com s'ajusta cada xarxa.`,
      )}
      toc={toc}
    >
      <MatchingFigure
        id="workbench"
        number="04"
        visual={{
          kind: 'matching',
          title: t(
            tex`Matching networks on the $\rho$-plane`,
            tex`Xarxes adaptadores al pla $\rho$`,
          ),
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
        eyebrow={t('Predict first', 'Prediu primer')}
        question={t(
          tex`A $200\ \Omega$ resistive load terminates a $50\ \Omega$ line. What characteristic impedance $Z_0'$ must a quarter-wave section have to match them?`,
          tex`Una càrrega resistiva de $200\ \Omega$ acaba una línia de $50\ \Omega$. Quina impedància característica $Z_0'$ ha de tenir un tram de quart d'ona per adaptar-les?`,
        )}
        options={[tex`$100\ \Omega$`, tex`$125\ \Omega$`, tex`$150\ \Omega$`]}
        correct={0}
        explanation={t(
          tex`A $\lambda/4$ line of impedance $Z_0'$ transforms $R_L$ into $Z_0'^2/R_L$. Setting $Z_0'^2/200 = 50$ gives $Z_0' = \sqrt{50 \times 200} = 100\ \Omega$, the geometric mean of the two resistances. The arithmetic mean ($125\ \Omega$) would transform $200\ \Omega$ into $78.1\ \Omega$ instead.`,
          tex`Un tram $\lambda/4$ d'impedància $Z_0'$ transforma $R_L$ en $Z_0'^2/R_L$. Imposar $Z_0'^2/200 = 50$ dona $Z_0' = \sqrt{50 \times 200} = 100\ \Omega$, la mitjana geomètrica de les dues resistències. La mitjana aritmètica ($125\ \Omega$) transformaria $200\ \Omega$ en $78{,}1\ \Omega$.`,
        )}
      />

      <ProseSection
        id="quarter"
        title={t('Quarter-wave transformer', 'Adaptador $\\lambda/4$')}
      >
        <P>
          {t(
            tex`Select B, then λ/4 and view Step 1. The parallel susceptance moves the point onto the horizontal real axis, where the admittance is purely real ($R = 1/G_L$). Now view Step 2: a quarter-wave section of impedance $Z_0'$ carries that resistance directly to the origin ($\rho = 0$).`,
            tex`Selecciona B i després λ/4 i mira el Pas 1. La susceptància en paral·lel porta el punt sobre l'eix real horitzontal, on l'admitància és purament real ($R = 1/G_L$). Mira ara el Pas 2: un tram de quart d'ona d'impedància $Z_0'$ porta aquesta resistència directament a l'origen ($\rho = 0$).`,
          )}
        </P>
        <P>
          {t(
            tex`A $\lambda/4$ line transforms any impedance $Z$ into $Z_0'^2/Z$. When $Z = R$ is purely real, choosing $Z_0' = \sqrt{Z_0 R}$ yields an input impedance equal to $Z_0$. If the load still had reactance, the transformer would invert that reactance too and miss the origin, so the imaginary part must be removed first.`,
            tex`Una línia $\lambda/4$ transforma qualsevol impedància $Z$ en $Z_0'^2/Z$. Quan $Z = R$ és purament real, triar $Z_0' = \sqrt{Z_0 R}$ dona una impedància d'entrada igual a $Z_0$. Si la càrrega conservés reactància, l'adaptador també la invertiria i no arribaria a l'origen; per això primer cal eliminar la part imaginària.`,
          )}
        </P>
        <P>
          {t(
            tex`Three ways remove the reactance before the $\lambda/4$ section, and all three appear in past finals: cancel $B_L$ in parallel (leaving $R = 1/G_L$), cancel $X_L$ in series (leaving $R = R_L$), or add a length of the main $Z_0$ line until you reach a voltage maximum or minimum (leaving $R = Z_0\,\mathrm{ROE}$ or $Z_0/\mathrm{ROE}$). Alternatively, place the $\lambda/4$ section directly on the load and cancel the remaining susceptance at its input.`,
            tex`Hi ha tres maneres d'eliminar la reactància abans del tram $\lambda/4$, i totes tres surten als finals: cancel·lar $B_L$ en paral·lel (deixant $R = 1/G_L$), cancel·lar $X_L$ en sèrie (deixant $R = R_L$) o intercalar un tram de la línia principal $Z_0$ fins a un màxim o un mínim de tensió (deixant $R = Z_0\,\mathrm{ROE}$ o $Z_0/\mathrm{ROE}$). També es pot posar el tram $\lambda/4$ directament a la càrrega i cancel·lar la susceptància restant a l'entrada.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`The quarter-wave impedance $Z_0'$ is the geometric mean of $Z_0$ and the real resistance $R$ seen at its load end.`,
            tex`La impedància $Z_0'$ de l'adaptador $\lambda/4$ és la mitjana geomètrica entre $Z_0$ i la resistència real $R$ vista al seu extrem de càrrega.`,
          )}
          equation={t(
            tex`Z_e\big|_{\lambda/4} = \frac{Z_0'^2}{Z_L} \qquad Z_0' = \sqrt{Z_0 R} \qquad R = \frac{1}{G_L},\ \ R_L,\ \ Z_0\,\mathrm{ROE}\ \ \text{or}\ \ \frac{Z_0}{\mathrm{ROE}}`,
            tex`Z_e\big|_{\lambda/4} = \frac{Z_0'^2}{Z_L} \qquad Z_0' = \sqrt{Z_0 R} \qquad R = \frac{1}{G_L},\ \ R_L,\ \ Z_0\,\mathrm{ROE}\ \ \text{o}\ \ \frac{Z_0}{\mathrm{ROE}}`,
          )}
        />
      </ProseSection>

      <ProseSection
        id="element"
        title={t('Line plus one element', 'Línia i un element')}
      >
        <P>
          {t(
            tex`Select Line, then B. Moving along the main $Z_0$ line rotates $\rho$ clockwise on a circle of constant $|\rho_L|$. Because every non-zero circle around the origin intersects the unit-conductance circle $g = 1$ twice (once above the real axis and once below), there are always two valid lengths $\ell$ where the normalized admittance becomes $\bar Y_1 = 1 + j\bar B_1$.`,
            tex`Selecciona Línia i després B. Avançar per la línia principal $Z_0$ fa girar $\rho$ en sentit horari sobre un cercle de $|\rho_L|$ constant. Com que tot cercle no nul centrat a l'origen talla el cercle de conductància unitària $g = 1$ en dos punts (un per sobre de l'eix real i un per sota), sempre hi ha dues longituds vàlides $\ell$ on l'admitància normalitzada val $\bar Y_1 = 1 + j\bar B_1$.`,
          )}
        </P>
        <P>
          {t(
            tex`At either crossing, the real part already equals $1$, so connecting a single parallel element of susceptance $-\bar B_1$ cancels the imaginary part and completes the match. Because the two crossings have opposite signs of $\bar B_1$, one solution uses a capacitor and the other an inductor. For a series element (Line, then X), the target is the $r = 1$ circle on the opposite half of the plane.`,
            tex`En qualsevol dels dos talls la part real ja val $1$, així que connectar un sol element en paral·lel de susceptància $-\bar B_1$ cancel·la la part imaginària i completa l'adaptació. Com que els dos talls tenen signes oposats de $\bar B_1$, una solució fa servir un condensador i l'altra una bobina. Amb un element en sèrie (Línia i després X), l'objectiu és el cercle $r = 1$ a l'altra meitat del pla.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`The radius $|\rho_L|$ fixes $|\bar B_1|$ at the $g = 1$ crossing, and the clockwise angle from $\varphi_L$ to that crossing fixes the line length $\ell$.`,
            tex`El radi $|\rho_L|$ fixa $|\bar B_1|$ al tall amb $g = 1$, i l'angle en sentit horari des de $\varphi_L$ fins a aquest tall fixa la longitud $\ell$.`,
          )}
          equation={tex`\bar Y_1 = 1 + j\bar B_1 \qquad \bar B_1 = \pm\frac{2|\rho_L|}{\sqrt{1 - |\rho_L|^2}} \qquad \ell = \frac{\lambda}{4\pi}\left[\pm\left(\frac{\pi}{2} + \arctan\frac{|\bar B_1|}{2}\right) + \varphi_L\right]`}
        />
        <P>
          {t(
            tex`Keep the same sign ($\pm$) in both formulas. If $\ell$ comes out negative, add $\lambda/2$ (one full turn on the $\rho$-plane). Watch the sign of the matching element: $\bar B_1$ is what the line presents, so the shunt element must supply $-\bar B_1$.`,
            tex`Mantén el mateix signe ($\pm$) en totes dues fórmules. Si $\ell$ surt negativa, suma $\lambda/2$ (una volta sencera al pla $\rho$). Vigila el signe de l'element adaptador: $\bar B_1$ és la susceptància que presenta la línia, així que l'element en paral·lel ha d'aportar $-\bar B_1$.`,
          )}
        </P>
      </ProseSection>

      <ProseSection
        id="stub"
        title={t('Shorted and open stubs', 'Stubs en curt i en obert')}
        depth={2}
      >
        <P>
          {t(
            tex`At microwave frequencies, lumped inductors and capacitors are often replaced by a short-circuited or open-circuited piece of transmission line called a stub. Because a short or open reflects all incident power ($|\rho| = 1$), a lossless stub is purely reactive, and its susceptance is tuned simply by choosing its length $d$. Each parallel readout above lists the equivalent shorted and open stub lengths.`,
            tex`A freqüències de microones, les bobines i condensadors concentrats sovint se substitueixen per un tram de línia en curtcircuit o en circuit obert anomenat stub. Com que un curt o un obert reflecteixen tota la potència ($|\rho| = 1$), un stub ideal és purament reactiu i la seva susceptància s'ajusta triant la longitud $d$. Cada lectura en paral·lel de dalt indica les longituds equivalents d'stub en curt i en obert.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`For $d < \lambda/4$, a shorted stub acts as an inductor ($\bar B < 0$) and an open stub acts as a capacitor ($\bar B > 0$); adding $\lambda/4$ swaps their roles.`,
            tex`Per a $d < \lambda/4$, un stub en curtcircuit fa de bobina ($\bar B < 0$) i un stub en circuit obert fa de condensador ($\bar B > 0$); sumar $\lambda/4$ n'intercanvia els papers.`,
          )}
          equation={tex`Z_{cc} = jZ_0\tan(\beta d) \qquad Z_{co} = -jZ_0\cot(\beta d) \qquad \bar Y_{cc} = -j\cot(\beta d) \qquad \bar Y_{co} = j\tan(\beta d)`}
        />
      </ProseSection>

      <ProseSection id="lumped" title={t('L-networks', 'Xarxes en L')}>
        <P>
          {t(
            tex`Select L, B on the load. Without any transmission line, the first element (parallel $B$) slides the load along its circle of constant conductance until it hits $r = 1$, and the second element (series $X$) brings it into the origin. Now drag the red load disc toward the far left of the plane and notice that this topology stops having a solution.`,
            tex`Selecciona L, B a la càrrega. Sense cap tram de línia, el primer element ($B$ en paral·lel) desplaça la càrrega pel seu cercle de conductància constant fins a tallar $r = 1$, i el segon ($X$ en sèrie) la porta a l'origen. Arrossega ara el disc vermell cap a l'esquerra del pla i comprova que aquesta topologia deixa de tenir solució.`,
          )}
        </P>
        <P>
          {t(
            tex`A parallel element cannot change the load's conductance $\bar G_L$. If $\bar G_L > 1$, the load lies inside the $g = 1$ circle, so moving along constant $\bar G_L$ never intersects $r = 1$. In that region you must put the series element on the load instead (which works whenever $\bar R_L < 1$). Because the forbidden regions $\bar G_L > 1$ and $\bar R_L > 1$ never overlap, at least one L-network order always exists.`,
            tex`Un element en paral·lel no pot canviar la conductància $\bar G_L$ de la càrrega. Si $\bar G_L > 1$, la càrrega queda dins del cercle $g = 1$ i moure's a $\bar G_L$ constant no talla mai $r = 1$. En aquesta regió cal posar l'element en sèrie a la càrrega (que funciona sempre que $\bar R_L < 1$). Com que les regions prohibides $\bar G_L > 1$ i $\bar R_L > 1$ no se solapen mai, sempre existeix com a mínim un ordre vàlid.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Find the total reactance or susceptance needed to reach the $r = 1$ or $g = 1$ circle, then subtract what the load already has.`,
            tex`Troba la reactància o susceptància total necessària per arribar al cercle $r = 1$ o $g = 1$ i resta-hi la que ja té la càrrega.`,
          )}
          equation={tex`\begin{aligned}\bar G_L < 1:&\quad \bar B = -\bar B_L \pm \sqrt{\bar G_L(1 - \bar G_L)}, & \bar X &= \frac{\bar B + \bar B_L}{\bar G_L^2 + (\bar B + \bar B_L)^2}\\ \bar R_L < 1:&\quad \bar X = -\bar X_L \pm \sqrt{\bar R_L(1 - \bar R_L)}, & \bar B &= \frac{\bar X + \bar X_L}{\bar R_L^2 + (\bar X + \bar X_L)^2}\end{aligned}`}
        />
      </ProseSection>

      <ProseSection
        id="band"
        title={t('Bandwidth and detuning', 'Ample de banda i desajust')}
        depth={2}
      >
        <P>
          {t(
            tex`Move the frequency slider $f/f_0$ away from $1$. Electrical lengths scale with frequency, while reactances scale as $\omega L$ and $-1/(\omega C)$, so the final input point drifts away from the origin. The match is exact only at the design frequency $f_0$ (and a real load impedance would drift with frequency as well).`,
            tex`Allunya el control de freqüència $f/f_0$ d'$1$. Les longituds elèctriques escalen amb la freqüència i les reactàncies varien com $\omega L$ i $-1/(\omega C)$, de manera que el punt d'entrada s'allunya de l'origen. L'adaptació és exacta només a la freqüència de disseny $f_0$ (i en una càrrega real la impedància també variaria amb la freqüència).`,
          )}
        </P>
        <P>
          {t(
            tex`Compare Solution 1 and Solution 2 of Line, then B at $f/f_0 = 1.1$. The solution with the shorter line length $\ell$ usually stays closer to the origin, because a longer line accumulates more phase error for the same frequency shift.`,
            tex`Compara la Solució 1 i la Solució 2 de Línia i després B a $f/f_0 = 1{,}1$. La solució amb longitud $\ell$ més curta sol quedar més a prop de l'origen, perquè una línia més llarga acumula més error de fase davant del mateix canvi de freqüència.`,
          )}
        </P>
      </ProseSection>

      <ProseSection
        id="smith"
        title={t('The Smith chart', 'La carta de Smith')}
      >
        <P>
          {t(
            tex`Toggle Smith chart grid above. It overlays circles of constant normalized resistance $r$ and reactance $x$ (or conductance $g$ and susceptance $b$ for parallel steps) directly onto the $\rho$-plane.`,
            tex`Activa la Quadrícula de Smith a dalt. Superposa al pla $\rho$ els cercles de resistència normalitzada $r$ i reactància $x$ constants (o de conductància $g$ i susceptància $b$ en passos en paral·lel).`,
          )}
        </P>
        <P>
          {t(
            tex`None of the eight finals asks for graphical Smith-chart readings. Use it as a mental map of the three basic moves: a transmission line rotates clockwise around the origin, a series element follows a circle of constant $r$, and a parallel element follows a circle of constant $g$.`,
            tex`Cap dels vuit finals demana lectures gràfiques sobre la carta de Smith. Fes-la servir com a mapa mental dels tres moviments bàsics: un tram de línia gira en sentit horari al voltant de l'origen, un element en sèrie segueix un cercle de $r$ constant i un element en paral·lel segueix un cercle de $g$ constant.`,
          )}
        </P>
      </ProseSection>

      <ExamNotes
        id="final"
        asked={t(
          tex`About 12 % of final points (June 2023 to June 2026). Seven finals use a quarter-wave transformer, three use a line plus one element or stub, one uses an L-network, and five ask for the power delivered after matching.`,
          tex`Al voltant del 12 % dels punts del final (juny de 2023 a juny de 2026). Set finals fan servir un adaptador $\lambda/4$, tres una línia amb un element o un stub, un una xarxa en L, i cinc demanen la potència lliurada després d'adaptar.`,
        )}
        given={[
          t(
            tex`Quarter-wave input impedance $Z_0^2/Z_L$ and shorted/open stub impedances.`,
            tex`Impedància d'entrada d'un tram $\lambda/4$, $Z_0^2/Z_L$, i impedàncies d'stubs en curt i en obert.`,
          ),
          t(
            tex`Formulas for $\bar B_1$ and $\ell$ in a line-plus-shunt match.`,
            tex`Fórmules de $\bar B_1$ i $\ell$ per a l'adaptació amb línia i element en paral·lel.`,
          ),
          t(
            tex`L-network equations for $\bar R_L < 1$ (series element on the load).`,
            tex`Equacions de la xarxa en L per a $\bar R_L < 1$ (element en sèrie a la càrrega).`,
          ),
        ]}
        missing={[
          t(
            tex`$Z_0' = \sqrt{Z_0 R}$, with $R = 1/G_L$ after parallel cancellation.`,
            tex`$Z_0' = \sqrt{Z_0 R}$, amb $R = 1/G_L$ després de cancel·lar en paral·lel.`,
          ),
          t(
            tex`The dual L-network for $\bar G_L < 1$: swap $R \leftrightarrow G$ and $X \leftrightarrow B$.`,
            tex`La xarxa en L dual per a $\bar G_L < 1$: intercanvia $R \leftrightarrow G$ i $X \leftrightarrow B$.`,
          ),
          t(
            tex`Power after matching: with a canonical generator, $P_L$ rises from $P_{av}(1 - |\rho_L|^2)$ to $P_{av}$.`,
            tex`Potència després d'adaptar: amb un generador canònic, $P_L$ passa de $P_{av}(1 - |\rho_L|^2)$ a $P_{av}$.`,
          ),
        ]}
        traps={[
          t(
            tex`Official December 2026 formula sheet misprint: it prints $\ell = \frac{\lambda}{4}(\ldots)$ with angles in radians. The correct prefactor is $\frac{\lambda}{4\pi}$ (sanity check: a phase turn of $\pi$ radians corresponds to $\lambda/4$).`,
            tex`Errata al formulari oficial de desembre de 2026: hi surt imprès $\ell = \frac{\lambda}{4}(\ldots)$ amb angles en radians. El factor correcte és $\frac{\lambda}{4\pi}$ (comprovació ràpida: un gir de fase de $\pi$ radians correspon a $\lambda/4$).`,
          ),
          t(
            tex`Element sign: $\bar B_1$ is the line's susceptance, so the stub or lumped shunt must supply $-\bar B_1$.`,
            tex`Signe de l'element: $\bar B_1$ és la susceptància de la línia, així que l'stub o l'element en paral·lel ha d'aportar $-\bar B_1$.`,
          ),
          t(
            tex`De-normalizing: divide $\bar B$ by $Z_0$ and multiply $\bar X$ by $Z_0$ before solving for $C$ or $L$.`,
            tex`Desnormalització: divideix $\bar B$ per $Z_0$ i multiplica $\bar X$ per $Z_0$ abans de calcular $C$ o $L$.`,
          ),
          t(
            tex`Physical lengths in metres use the wavelength inside the line's dielectric, $\lambda = c/(f\sqrt{\varepsilon_r})$.`,
            tex`Les longituds físiques en metres fan servir la longitud d'ona dins del dielèctric de la línia, $\lambda = c/(f\sqrt{\varepsilon_r})$.`,
          ),
        ]}
        topics={['matching']}
      />
    </LessonLayout>
  )
}

export { MatchingPage }
