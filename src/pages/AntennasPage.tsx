import { BeamAreaFigure } from '@/components/drill/figures/BeamAreaFigure.tsx'
import { LinkLadderFigure } from '@/components/drill/figures/LinkLadderFigure.tsx'
import { NoiseChainFigure } from '@/components/drill/figures/NoiseChainFigure.tsx'
import { PatternCutFigure } from '@/components/drill/figures/PatternCutFigure.tsx'
import { PolarizationFigure } from '@/components/drill/figures/PolarizationFigure.tsx'
import { EquationReveal } from '@/components/EquationReveal.tsx'
import { ExamNotes } from '@/components/ExamNotes.tsx'
import { ArrayFigure } from '@/components/figures/ArrayFigure.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

function AntennasPage() {
  const { t } = useLocale()
  const toc: ReadonlyArray<TocItem> = [
    { id: 'top', title: t('Overview', 'Resum') },
    { id: 'pattern', title: t('Radiation pattern', 'Diagrama de radiació') },
    { id: 'planes', title: t('E and H planes', 'Plans E i H'), depth: 2 },
    {
      id: 'directivity',
      title: t(
        'Directivity and effective area',
        'Directivitat i àrea efectiva',
      ),
    },
    {
      id: 'area',
      title: t('Effective receiving area', 'Àrea efectiva de recepció'),
      depth: 2,
    },
    {
      id: 'predict',
      title: t('Predict: doubling distance', 'Predicció: doble distància'),
      depth: 2,
    },
    { id: 'link', title: t('Friis link budget', "Balanç d'enllaç de Friis") },
    {
      id: 'budget',
      title: t('Stopping at power density', 'Passar per la densitat'),
      depth: 2,
    },
    {
      id: 'polarization',
      title: t('Polarization mismatch', 'Desadaptació de polarització'),
    },
    {
      id: 'circular',
      title: t(
        'Circular and elliptical waves',
        'Polarització circular i el·líptica',
      ),
      depth: 2,
    },
    { id: 'noise', title: t('Receiver noise chains', 'Cadenes de soroll') },
    {
      id: 'cascade',
      title: t('Friis noise formula and S/N', 'Fórmula de Friis i S/N'),
      depth: 2,
    },
    {
      id: 'swap',
      title: t(
        'Check: cable vs. amplifier first',
        'Comprova: cable o amplificador',
      ),
      depth: 2,
    },
    { id: 'radar', title: t('Radar range', 'Equació del radar') },
    { id: 'arrays', title: t('Linear arrays', 'Agrupacions lineals') },
    {
      id: 'lobes',
      title: t('Spacing and grating lobes', 'Espaiat i lòbuls de difracció'),
      depth: 2,
    },
    { id: 'final', title: t('Exam reference', "Referència d'examen") },
  ]

  return (
    <LessonLayout
      eyebrow={t(
        'Unit 06 / Antennas and receiver noise',
        'Tema 06 / Antenes i soroll del receptor',
      )}
      title={t('Antennas and receiver noise', 'Antenes i soroll del receptor')}
      lead={t(
        tex`Once power radiates into space, it spreads over spheres of growing radius until a receiving antenna captures a tiny fraction of a watt. Track signal power outward with Friis transmission, then refer every noise source to the antenna to find S/N.`,
        tex`Un cop la potència es radia a l'espai, es reparteix sobre esferes cada cop més grans fins que l'antena receptora en capta una fracció diminuta. Segueix la potència del senyal amb la fórmula de Friis i refereix totes les fonts de soroll a l'antena per obtenir la relació S/N.`,
      )}
      toc={toc}
    >
      <ProseSection
        id="pattern"
        title={t('Radiation pattern', 'Diagrama de radiació')}
      >
        <P>
          {t(
            tex`A normalized radiation pattern $t(\theta,\phi)$ plots the power density in each direction divided by the maximum power density at the same distance. Drag the probe around this half-wave dipole cut and find the two angles where $t$ drops to $0.5$ ($-3\ \text{dB}$); the angular span between them is the $-3\ \text{dB}$ beamwidth.`,
            tex`El diagrama de radiació normalitzat $t(\theta,\phi)$ representa la densitat de potència en cada direcció dividida per la màxima a la mateixa distància. Arrossega la sonda sobre aquest tall d'un dipol de mitja ona i busca els dos angles on $t$ cau a $0{,}5$ ($-3\ \text{dB}$); l'obertura entre tots dos és l'ample de feix a $-3\ \text{dB}$.`,
          )}
        </P>
      </ProseSection>
      <div className="mt-6">
        <PatternCutFigure
          visual={{
            kind: 'pattern-cut',
            title: t(
              'Half-wave dipole pattern cuts',
              'Talls del diagrama del dipol de mitja ona',
            ),
            cuts: [
              {
                id: 'e',
                label: t('E plane (YZ)', 'Pla E (YZ)'),
                shape: 'half-wave-dipole',
                angleSymbol: 'θ',
                zeroAxis: 'z',
                quarterAxis: 'y',
                formula: tex`t(\theta) = \left[\frac{\cos(\frac{\pi}{2}\cos\theta)}{\sin\theta}\right]^2`,
              },
              {
                id: 'h',
                label: t('H plane (XY)', 'Pla H (XY)'),
                shape: 'uniform',
                angleSymbol: 'φ',
                zeroAxis: 'x',
                quarterAxis: 'y',
                formula: tex`t(\phi) = 1`,
              },
            ],
            cut: 0,
            n: 1,
            probeDeg: 60,
            showDirectivity: false,
          }}
        />
      </div>
      <ProseSection
        id="planes"
        title={t('E and H planes', 'Plans E i H')}
        depth={2}
      >
        <P>
          {t(
            tex`Both principal planes pass through the direction of maximum radiation. The E plane also contains the electric field vector there, and the H plane contains the magnetic field vector. Because this dipole lies along $z$, its radiated electric field points along $\hat\theta$ (parallel to $z$ on the equator), so any plane containing the $z$ axis is an E plane, while the equatorial XY plane is the H plane.`,
            tex`Tots dos plans principals passen per la direcció de màxima radiació. El pla E conté a més el vector camp elèctric en aquesta direcció, i el pla H conté el vector camp magnètic. Com que aquest dipol és al llarg de $z$, el camp elèctric radiat apunta segons $\hat\theta$ (paral·lel a $z$ a l'equador), així que qualsevol pla que contingui l'eix $z$ és un pla E i el pla equatorial XY és el pla H.`,
          )}
        </P>
        <P>
          {t(
            tex`If a problem gives a field pattern $|E(\theta,\phi)|$ instead of a power density, square it before looking for the half-power points: $t = 0.5$ in power corresponds to $|E|/|E_{\max}| = 1/\sqrt{2} \approx 0.707$.`,
            tex`Si un enunciat dona un diagrama de camp $|E(\theta,\phi)|$ en lloc d'una densitat de potència, eleva'l al quadrat abans de buscar els punts de meitat de potència: $t = 0{,}5$ en potència correspon a $|E|/|E_{\max}| = 1/\sqrt{2} \approx 0{,}707$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`The normalized pattern compares power density (or squared rms field) in any direction against the maximum at the same distance.`,
            tex`El diagrama normalitzat compara la densitat de potència (o el camp eficaç al quadrat) en cada direcció amb el màxim a la mateixa distància.`,
          )}
          equation={tex`t(\theta,\phi) = \frac{\wp(\theta,\phi)}{\wp_{\max}} = \left|\frac{E(\theta,\phi)}{E_{\max}}\right|^2 \qquad \wp = \frac{|E|_{ef}^2}{120\pi}`}
        />
      </ProseSection>

      <ProseSection
        id="directivity"
        title={t(
          'Directivity and effective area',
          'Directivitat i àrea efectiva',
        )}
      >
        <P>
          {t(
            tex`Represent all directions of space ($4\pi$ steradians) as the large square below, and the antenna's beam as the copper patch. An isotropic source spreads its power across the whole square, whereas a directive antenna funnels the same power into the patch. Directivity $D$ is how many times denser the power is inside that patch, which equals how many patches fit into the full square.`,
            tex`Representa totes les direccions de l'espai ($4\pi$ estereoradians) com el quadrat gran de sota i el feix de l'antena com el pedaç coure. Una font isòtropa reparteix la potència per tot el quadrat, mentre que una antena directiva concentra la mateixa potència dins del pedaç. La directivitat $D$ indica quantes vegades és més densa la potència al pedaç, és a dir, quants pedaços caben al quadrat sencer.`,
          )}
        </P>
      </ProseSection>
      <div className="mt-6">
        <BeamAreaFigure
          visual={{
            kind: 'beam-area',
            title: t(
              'Beam solid angle as a fraction of the sphere',
              "Angle sòlid del feix com a fracció de l'esfera",
            ),
            widthADeg: 14,
            widthBDeg: 22,
            labelA: t('E plane', 'Pla E'),
            labelB: t('H plane', 'Pla H'),
            frequencyHz: 8e9,
          }}
        />
      </div>
      <ProseSection
        id="area"
        title={t('Effective receiving area', 'Àrea efectiva de recepció')}
        depth={2}
      >
        <P>
          {t(
            tex`Used as a receiver, an antenna captures power as if it were an aperture of effective area $A_{ef} = \lambda^2 D/(4\pi)$ facing the incoming wave. That relation holds for every antenna, whether a wire dipole or a parabolic dish. Because $A_{ef}$ scales as $\lambda^2$, halving the frequency at fixed directivity quadruples the collecting area.`,
            tex`Treballant en recepció, una antena capta potència com si fos una obertura d'àrea efectiva $A_{ef} = \lambda^2 D/(4\pi)$ encarada a l'ona incident. Aquesta relació val per a qualsevol antena, tant un dipol de fil com una parabòlica. Com que $A_{ef}$ escala amb $\lambda^2$, reduir la freqüència a la meitat amb directivitat fixa quadruplica l'àrea de captació.`,
          )}
        </P>
        <P>
          {t(
            tex`Estimating $D \approx 4\pi/(\Delta\theta\,\Delta\phi)$ works best for a single narrow main lobe, with both beamwidths in radians. When a closed-form pattern is given, integrate $t(\theta,\phi)$ over the sphere instead. Gain adds ohmic efficiency to directivity: $G = \eta_\ell D$.`,
            tex`L'aproximació $D \approx 4\pi/(\Delta\theta\,\Delta\phi)$ funciona bé per a un sol lòbul principal estret, amb tots dos amples de feix en radians. Quan l'enunciat dona l'expressió de $t(\theta,\phi)$, integra-la sobre l'esfera. El guany incorpora l'eficiència òhmica a la directivitat: $G = \eta_\ell D$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Directivity is the ratio of peak power density to the isotropic average; effective area scales directivity by $\lambda^2/(4\pi)$.`,
            tex`La directivitat és el quocient entre la densitat màxima i la mitjana isòtropa; l'àrea efectiva multiplica la directivitat per $\lambda^2/(4\pi)$.`,
          )}
          equation={tex`D = \frac{4\pi r^2\,\wp_{\max}}{P_{rad}} = \frac{4\pi}{\iint t\,d\Omega} \approx \frac{4\pi}{\Delta\theta\,\Delta\phi} \qquad A_{ef} = \frac{\lambda^2}{4\pi}D \qquad \eta_\ell = \frac{R_{rad}}{R_{rad} + R_\Omega}`}
        />
      </ProseSection>

      <PredictionPrompt
        id="predict"
        eyebrow={t('Predict first', 'Prediu primer')}
        question={t(
          tex`Double the distance $r$ between a transmitter and receiver in free space. By how many dB does the received power drop?`,
          tex`Duplica la distància $r$ entre transmissor i receptor en espai lliure. Quants dB cau la potència rebuda?`,
        )}
        options={['3 dB', '6 dB', '12 dB']}
        correct={1}
        explanation={t(
          tex`At twice the radius, the same radiated power spreads across a sphere of four times the surface area ($4\pi r^2$). One quarter of the power is $-6\ \text{dB}$ (and the electric field halves). In a radar link, the wave spreads twice (out to the target and back), so doubling range costs $12\ \text{dB}$.`,
          tex`Al doble de radi, la mateixa potència radiada es reparteix sobre una esfera de quatre vegades més superfície ($4\pi r^2$). Una quarta part de potència són $-6\ \text{dB}$ (i el camp elèctric cau a la meitat). En un radar, l'ona es dispersa dues vegades (anada al blanc i tornada), així que doblar la distància costa $12\ \text{dB}$.`,
        )}
      />

      <ProseSection
        id="link"
        title={t('Friis link budget', "Balanç d'enllaç de Friis")}
      >
        <P>
          {t(
            tex`Follow the signal across a radio link one factor at a time. On the transmit side, mismatch and ohmic loss reduce the power before $D_T$ concentrates it. Distance spreads it over $4\pi r^2$. On the receive side, $A_{ef}$ collects power from that density, reduced by polarization tilt, ohmic loss, and receiver mismatch. Slide the distance below to watch the power density and received steps shift together.`,
            tex`Segueix el senyal en un radioenllaç pas a pas. A transmissió, la desadaptació i les pèrdues òhmiques redueixen la potència abans que $D_T$ la concentri. La distància la reparteix sobre $4\pi r^2$. A recepció, $A_{ef}$ capta potència d'aquesta densitat, reduïda pel gir de polarització, les pèrdues òhmiques i la desadaptació del receptor. Mou la distància a sota per veure com la densitat i la potència rebuda baixen juntes.`,
          )}
        </P>
      </ProseSection>
      <div className="mt-6">
        <LinkLadderFigure
          visual={{
            kind: 'link-ladder',
            title: t(
              'Link budget: 2 W across 25 km',
              "Balanç d'enllaç: 2 W a 25 km",
            ),
            link: {
              source: {
                kind: 'generator',
                pAvailableW: 2,
                returnLossDb: 12,
                efficiency: 0.92,
                directivityDb: 16,
              },
              patternDb: 0,
              distanceM: 25e3,
              polarizationDeg: 0,
              receiver: {
                aperture: {
                  kind: 'directivity',
                  db: 24,
                  frequencyHz: 3.5e9,
                },
                efficiency: 0.9,
                returnLossDb: 15,
              },
            },
            sliders: ['distanceM', 'patternDb', 'polarizationDeg'],
          }}
        />
      </div>
      <ProseSection
        id="budget"
        title={t(
          'Stopping at power density',
          'Passar per la densitat de potència',
        )}
        depth={2}
      >
        <P>
          {t(
            tex`The Friis transmission equation combines every rung of this ladder into one product, using the directional directivities $D_T(\theta,\phi) = D_{T,\max}\,t_T(\theta,\phi)$ and $D_R(\theta,\phi)$ toward the link axis. In exam problems, calculate the power density $\wp$ at the receiver first: it directly gives the electric field $|E|_{ef} = \sqrt{120\pi\,\wp}$ without touching the receiver parameters, and multiplying $\wp$ by $A_{ef}\eta_\ell C_d C_p$ then yields $P_L$.`,
            tex`La fórmula de transmissió de Friis agrupa tots els esglaons d'aquesta escala en un sol producte, amb les directivitats direccionals $D_T(\theta,\phi) = D_{T,\max}\,t_T(\theta,\phi)$ i $D_R(\theta,\phi)$ en la direcció de l'enllaç. Als problemes d'examen convé calcular primer la densitat de potència $\wp$ al receptor: dona directament el camp elèctric $|E|_{ef} = \sqrt{120\pi\,\wp}$ sense tocar paràmetres de recepció, i multiplicar $\wp$ per $A_{ef}\eta_\ell C_d C_p$ dona $P_L$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Power density at the receiver (including directional pattern $t$) times effective area and receiving losses gives the delivered power.`,
            tex`La densitat de potència al receptor (incloent-hi el diagrama $t$) multiplicada per l'àrea efectiva i els factors de recepció dona la potència lliurada.`,
          )}
          equation={tex`\wp = \frac{P_{rad}\,D_T(\theta,\phi)}{4\pi r^2} \qquad |E|_{ef} = \sqrt{120\pi\,\wp} = \frac{\sqrt{30\,P_{rad}D_T(\theta,\phi)}}{r} \qquad P_L = P_{rad}\,D_T(\theta,\phi)\,D_R(\theta,\phi)\left(\frac{\lambda}{4\pi r}\right)^2\eta_\ell\,C_d\,C_p`}
        />
      </ProseSection>

      <ProseSection
        id="polarization"
        title={t('Polarization mismatch', 'Desadaptació de polarització')}
      >
        <P>
          {t(
            tex`A linearly polarized receiving antenna responds only to the component of the incoming electric field parallel to its axis, $E\cos\alpha$. Because power is proportional to field squared, rotating one antenna by $\alpha$ multiplies received power by $C_p = \cos^2\alpha$: at $45^\circ$ half the power ($3\ \text{dB}$) is lost, and at $90^\circ$ reception drops to zero.`,
            tex`Una antena receptora de polarització lineal només respon a la component del camp elèctric incident paral·lela al seu eix, $E\cos\alpha$. Com que la potència va amb el quadrat del camp, girar una antena un angle $\alpha$ multiplica la potència rebuda per $C_p = \cos^2\alpha$: a $45^\circ$ es perd la meitat de potència ($3\ \text{dB}$) i a $90^\circ$ la recepció s'anul·la.`,
          )}
        </P>
      </ProseSection>
      <div className="mt-6">
        <PolarizationFigure
          visual={{
            kind: 'polarization',
            title: t(
              'Linear polarization tilt and detector voltage',
              'Gir de polarització lineal i tensió del detector',
            ),
            alphaDeg: 35,
            vMaxMv: 1800,
            kappaMvPerDb: 40,
          }}
        />
      </div>
      <ProseSection
        id="circular"
        title={t(
          'Circular and elliptical waves',
          'Polarització circular i el·líptica',
        )}
        depth={2}
      >
        <P>
          {t(
            tex`Two equal orthogonal field components $90^\circ$ out of phase produce a field vector of constant length that rotates once per cycle (circular polarization). A linear antenna captures half of its power at any orientation ($C_p = 1/2$). A circular antenna captures all power from a wave spinning the same way ($C_p = 1$) and rejects the opposite handedness ($C_p = 0$). Other amplitudes or phase shifts trace an ellipse, reducing to a tilted linear wave when the phase difference is $0^\circ$ or $180^\circ$.`,
            tex`Dues components ortogonals d'igual amplitud desfasades $90^\circ$ generen un vector de mòdul constant que fa una volta per període (polarització circular). Una antena lineal en capta la meitat de potència en qualsevol orientació ($C_p = 1/2$). Una antena circular capta tota la potència d'una ona amb el mateix sentit de gir ($C_p = 1$) i rebutja el sentit oposat ($C_p = 0$). Altres amplituds o desfasaments tracen una el·lipse, que es redueix a una lineal inclinada quan el desfasament és $0^\circ$ o $180^\circ$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`The polarization efficiency $C_p$ is the squared inner product of the incoming wave unit vector and the antenna's transmit polarization vector.`,
            tex`El factor de polarització $C_p$ és el mòdul al quadrat del producte escalar entre el vector unitari de l'ona incident i el vector de polarització de l'antena en transmissió.`,
          )}
          equation={t(
            tex`C_p = |\hat e_t\cdot\hat e_r^*|^2 \qquad \text{linear: } C_p = \cos^2\alpha \qquad \text{circular onto linear: } C_p = \tfrac12`,
            tex`C_p = |\hat e_t\cdot\hat e_r^*|^2 \qquad \text{lineal: } C_p = \cos^2\alpha \qquad \text{circular sobre lineal: } C_p = \tfrac12`,
          )}
        />
      </ProseSection>

      <ProseSection
        id="noise"
        title={t('Receiver noise chains', 'Cadenes de soroll al receptor')}
      >
        <P>
          {t(
            tex`Every component in a receiver adds thermal noise. The sky and ground contribute antenna temperature $T_a$; a passive lossy stage at physical temperature $T_{amb}$ adds $(L - 1)T_{amb}$ at its input; and an amplifier with noise factor $F$ adds $T_0(F - 1)$, where $T_0 = 290\ \text{K}$. To compare all noise sources on equal footing against the incoming signal, each stage's noise is referred back to the ideal antenna reference plane.`,
            tex`Cada element d'un receptor afegeix soroll tèrmic. El cel i el terra aporten la temperatura d'antena $T_a$; una etapa passiva amb pèrdues a temperatura física $T_{amb}$ aporta $(L - 1)T_{amb}$ a la seva entrada; i un amplificador amb factor de soroll $F$ aporta $T_0(F - 1)$, amb $T_0 = 290\ \text{K}$. Per comparar totes les fonts de soroll amb el senyal entrant al mateix pla, cada contribució es refereix a l'antena ideal.`,
          )}
        </P>
      </ProseSection>
      <div className="mt-6">
        <NoiseChainFigure
          visual={{
            kind: 'noise-chain',
            title: t(
              'Noise sources referred to the antenna',
              "Fonts de soroll referides a l'antena",
            ),
            antennaTemperatureK: 50,
            stages: [
              {
                id: 'antenna',
                kind: 'antenna-loss',
                efficiency: 0.95,
                physicalK: 290,
                label: t('Antenna losses', "Pèrdues de l'antena"),
              },
              {
                id: 'cable',
                kind: 'line',
                lossDb: 2,
                physicalK: 290,
                label: t('Cable', 'Cable'),
              },
              {
                id: 'amp',
                kind: 'amplifier',
                gainDb: 20,
                figureDb: 1.5,
                label: t('Amplifier', 'Amplificador'),
              },
              {
                id: 'receiver',
                kind: 'amplifier',
                gainDb: 30,
                figureDb: 8,
                label: t('Receiver', 'Receptor'),
              },
            ],
            bandwidthHz: 10e6,
            signalW: 5e-12,
            sliders: ['antennaTemperatureK', 'gainDb', 'lossDb'],
          }}
        />
      </div>
      <ProseSection
        id="cascade"
        title={t(
          'Friis noise formula and S/N',
          'Fórmula de soroll de Friis i S/N',
        )}
        depth={2}
      >
        <P>
          {t(
            tex`Raise the amplifier gain in the figure above: the receiver's bar shrinks because downstream noise is divided by all the gain in front of it. Now raise the cable loss: everything behind the cable grows, because a loss $L$ is a gain $1/L < 1$ that multiplies later noise by $L$. That is why early stages dominate system noise, and why putting loss ahead of the first amplifier is so costly.`,
            tex`Apuja el guany de l'amplificador a la figura de dalt: la barra del receptor s'encongeix perquè el soroll posterior queda dividit per tot el guany que té al davant. Ara apuja les pèrdues del cable: tot el que hi ha darrere creix, perquè unes pèrdues $L$ són un guany $1/L < 1$ que multiplica per $L$ el soroll següent. Per això les primeres etapes dominen el soroll del sistema i col·locar pèrdues abans del primer amplificador penalitza tant.`,
          )}
        </P>
        <P>
          {t(
            tex`To compute $S/N$, evaluate both signal and noise at the same reference plane. When $T_e$ is referred to the ideal lossless antenna, the matching signal power there is $\wp A_{ef} C_p$, before antenna ohmic loss $\eta_\ell$ or cable loss $L$. Multiplying the signal by $\eta_\ell$ while keeping $T_e$ at the ideal antenna counts the ohmic loss twice.`,
            tex`Per calcular $S/N$, avalua senyal i soroll exactament al mateix pla de referència. Quan $T_e$ està referida a l'antena ideal sense pèrdues, la potència de senyal en aquest pla és $\wp A_{ef} C_p$, abans de les pèrdues òhmiques $\eta_\ell$ o del cable $L$. Multiplicar el senyal per $\eta_\ell$ mantenint $T_e$ a l'antena ideal compta les pèrdues òhmiques dues vegades.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Divide each stage's noise temperature by the total gain preceding it, add $T_a$, and multiply by $kB$ to get referred noise power.`,
            tex`Divideix la temperatura de soroll de cada etapa pel guany acumulat al davant, suma-hi $T_a$ i multiplica per $kB$ per tenir la potència de soroll referida.`,
          )}
          equation={tex`T_e = T_{e1} + \frac{T_{e2}}{G_1} + \frac{T_{e3}}{G_1G_2} + \cdots \qquad F = 1 + \frac{T_e}{T_0} \qquad N = k(T_a + T_e)B \qquad \frac{S}{N} = \frac{\wp A_{ef}C_p}{k(T_a + T_e)B}`}
        />
      </ProseSection>

      <PredictionPrompt
        id="swap"
        eyebrow={t('Check', 'Comprova')}
        question={t(
          tex`You have a $3\ \text{dB}$ lossy cable at $290\ \text{K}$ and a $20\ \text{dB}$ amplifier with $F = 1\ \text{dB}$. Which should go directly at the antenna?`,
          tex`Tens un cable de $3\ \text{dB}$ de pèrdues a $290\ \text{K}$ i un amplificador de $20\ \text{dB}$ amb $F = 1\ \text{dB}$. Quin convé posar directament a l'antena?`,
        )}
        options={[
          t('The amplifier', "L'amplificador"),
          t('The cable', 'El cable'),
          t(
            'Either order gives the same S/N',
            'Tots dos ordres donen la mateixa S/N',
          ),
        ]}
        correct={0}
        explanation={t(
          tex`Cable first: with $L = 10^{0.3} \approx 1.995$, the cable adds $(L - 1) \times 290 \approx 289\ \text{K}$ and multiplies the amplifier's $75\ \text{K}$ by $L$, giving $T_e \approx 438\ \text{K}$. Amplifier first: its $75\ \text{K}$ counts once while its $100\times$ gain shrinks the cable's $289\ \text{K}$ down to $2.9\ \text{K}$, giving $T_e \approx 78\ \text{K}$. Both orders have the same total gain, but putting the amplifier first cuts added noise by more than five times.`,
          tex`Cable primer: amb $L = 10^{0{,}3} \approx 1{,}995$, el cable aporta $(L - 1) \times 290 \approx 289\ \text{K}$ i multiplica els $75\ \text{K}$ de l'amplificador per $L$, donant $T_e \approx 438\ \text{K}$. Amplificador primer: els seus $75\ \text{K}$ compten un cop i el seu guany de $100$ redueix els $289\ \text{K}$ del cable a $2{,}9\ \text{K}$, donant $T_e \approx 78\ \text{K}$. Tots dos muntatges tenen el mateix guany total, però posar l'amplificador primer divideix per més de cinc el soroll afegit.`,
        )}
      />

      <ProseSection id="radar" title={t('Radar range', 'Equació del radar')}>
        <P>
          {t(
            tex`Note: neither radar nor arrays appear in the eight finals from June 2023 to June 2026 or on the formula sheet, though radar appears in the problem collection.`,
            tex`Nota: ni el radar ni les agrupacions d'antenes surten als vuit finals de juny de 2023 a juny de 2026 ni al formulari, tot i que el radar apareix a la col·lecció de problemes.`,
          )}
        </P>
        <P>
          {t(
            tex`A radar transmits power density $\wp = P_{rad}D/(4\pi r^2)$ onto a target of radar cross section $\sigma$. The target intercepts $\wp\,\sigma$ watts and scatters them over a second sphere of area $4\pi r^2$, where the radar antenna captures $A_{ef}$. Because power spreads over two spheres, received power scales as $1/r^4$: doubling range costs $12\ \text{dB}$ and requires $16\times$ the transmit power.`,
            tex`Un radar envia una densitat de potència $\wp = P_{rad}D/(4\pi r^2)$ sobre un blanc de secció radar $\sigma$. El blanc intercepta $\wp\,\sigma$ watts i els dispersa sobre una segona esfera d'àrea $4\pi r^2$, on l'antena del radar capta amb $A_{ef}$. Com que la potència es reparteix sobre dues esferes, la potència rebuda escala com $1/r^4$: doblar l'abast costa $12\ \text{dB}$ i exigeix multiplicar per $16$ la potència transmesa.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Transmit density times target cross section, spread over a return sphere, times the receiving aperture.`,
            tex`Densitat transmesa per secció del blanc, repartida sobre l'esfera de tornada, per l'àrea efectiva de recepció.`,
          )}
          equation={tex`P_L = \frac{P_{rad}D}{4\pi r^2}\;\sigma\;\frac{1}{4\pi r^2}\;\frac{\lambda^2D}{4\pi} = \frac{P_{rad}D^2\lambda^2\sigma}{(4\pi)^3r^4} \qquad r_{\max} = \left[\frac{P_{rad}D^2\lambda^2\sigma}{(4\pi)^3S_{\min}}\right]^{1/4}`}
        />
      </ProseSection>

      <ProseSection
        id="arrays"
        title={t('Linear arrays', "Agrupacions lineals d'antenes")}
      >
        <P>
          {t(
            tex`Placing $N$ identical antennas in a line lets their radiated fields interfere constructively in one direction and cancel in others. Adding elements narrows the main beam, while applying a progressive phase shift $\delta$ between neighbours steers the beam electronically without rotating the array.`,
            tex`Col·locar $N$ antenes idèntiques en fila fa que els camps radiats interfereixin constructivament en una direcció i es cancel·lin en d'altres. Afegir elements estreny el feix principal, i aplicar un desfasament progressiu $\delta$ entre elements veïns apunta el feix electrònicament sense girar l'agrupació.`,
          )}
        </P>
      </ProseSection>
      <div className="mt-6">
        <ArrayFigure
          id="array"
          number="06"
          title={t('Uniform linear array', 'Agrupació lineal uniforme')}
        />
      </div>
      <ProseSection
        id="lobes"
        title={t('Spacing and grating lobes', 'Espaiat i lòbuls de difracció')}
        depth={2}
      >
        <P>
          {t(
            tex`Increase the spacing $d$ toward $1\lambda$. Extra full-strength beams (grating lobes) appear whenever the total inter-element phase $\Psi = (2\pi d/\lambda)\cos\psi + \delta$ reaches a non-zero multiple of $2\pi$. Keeping $d \le \lambda/2$ avoids grating lobes for broadside steering, and for isotropic elements at $\delta = 0$ spacing $d = \lambda/2$ gives directivity $D = N$.`,
            tex`Augmenta l'espaiat $d$ cap a $1\lambda$. Apareixen feixos secundaris d'igual amplitud (lòbuls de difracció) quan la fase total entre elements $\Psi = (2\pi d/\lambda)\cos\psi + \delta$ arriba a un múltiple no nul de $2\pi$. Mantenir $d \le \lambda/2$ evita lòbuls de difracció en radiació transversal, i amb elements isòtrops a $\delta = 0$ un espaiat $d = \lambda/2$ dona directivitat $D = N$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Adjacent elements differ in phase by the path difference $(2\pi d/\lambda)\cos\psi$ plus the feed shift $\delta$.`,
            tex`Dos elements adjacents es desfasen per la diferència de camí $(2\pi d/\lambda)\cos\psi$ més el desfasament d'alimentació $\delta$.`,
          )}
          equation={t(
            tex`\Psi = \frac{2\pi d}{\lambda}\cos\psi + \delta \qquad |A(\psi)| = \left|\frac{\sin(N\Psi/2)}{N\sin(\Psi/2)}\right| \qquad t(\psi) = \frac{|A(\psi)|^2}{|A|^2_{\max}} \qquad \cos\psi_{\max} = -\frac{\delta\lambda}{2\pi d}\ \ \text{if}\ |\delta| \le \frac{2\pi d}{\lambda}`,
            tex`\Psi = \frac{2\pi d}{\lambda}\cos\psi + \delta \qquad |A(\psi)| = \left|\frac{\sin(N\Psi/2)}{N\sin(\Psi/2)}\right| \qquad t(\psi) = \frac{|A(\psi)|^2}{|A|^2_{\max}} \qquad \cos\psi_{\max} = -\frac{\delta\lambda}{2\pi d}\ \ \text{si}\ |\delta| \le \frac{2\pi d}{\lambda}`,
          )}
        />
      </ProseSection>

      <ExamNotes
        id="final"
        asked={t(
          tex`About 20 % of final points (June 2023 to June 2026). All eight finals include a noise chain, seven ask for received power, six for a pattern or beamwidth, four for directivity, and three for polarization.`,
          tex`Al voltant del 20 % dels punts del final (juny de 2023 a juny de 2026). Tots vuit finals inclouen una cadena de soroll, set demanen potència rebuda, sis un diagrama o ample de feix, quatre la directivitat i tres la polarització.`,
        )}
        given={[
          t(
            tex`$D$, $A_{ef}$, $\eta_\ell$, the radiated power integral, and the Friis equation with $C_d$ and $C_p$.`,
            tex`$D$, $A_{ef}$, $\eta_\ell$, la integral de potència radiada i la fórmula de Friis amb $C_d$ i $C_p$.`,
          ),
          t(
            tex`Lossy-stage noise temperature, noise factor $F$, Friis cascade formula, and output $S/N$.`,
            tex`Temperatura de soroll d'una etapa amb pèrdues, factor de soroll $F$, fórmula de Friis en cascada i $S/N$ a la sortida.`,
          ),
        ]}
        missing={[
          t(
            tex`Modelling an antenna's ohmic loss as a front-end attenuator $L = 1/\eta_\ell$ at $T_{amb}$.`,
            tex`Modelar les pèrdues òhmiques de l'antena com un atenuador d'entrada $L = 1/\eta_\ell$ a temperatura $T_{amb}$.`,
          ),
          t(
            tex`Output noise power $N_{out} = k(T_a + T_e)B \, G_{total}$, including every gain and loss.`,
            tex`Potència de soroll a la sortida $N_{out} = k(T_a + T_e)B \, G_{total}$, incloent-hi tots els guanys i pèrdues.`,
          ),
          t(
            tex`Electric field from radiated power: $|E|_{ef} = \sqrt{30\,P_{rad}D}/r$.`,
            tex`Camp elèctric a partir de la potència radiada: $|E|_{ef} = \sqrt{30\,P_{rad}D}/r$.`,
          ),
        ]}
        traps={[
          t(
            tex`Counting antenna ohmic loss twice in $S/N$, once inside $T_e$ and again inside the signal.`,
            tex`Comptar les pèrdues òhmiques de l'antena dues vegades a $S/N$, un cop dins de $T_e$ i un altre al senyal.`,
          ),
          t(
            tex`Reading $-3\ \text{dB}$ at $0.5$ on a field pattern instead of $1/\sqrt{2} \approx 0.707$.`,
            tex`Llegir $-3\ \text{dB}$ a $0{,}5$ en un diagrama de camp en lloc d'$1/\sqrt{2} \approx 0{,}707$.`,
          ),
          t(
            tex`Plugging degrees into $4\pi/(\Delta\theta\,\Delta\phi)$: both beamwidths must be in radians.`,
            tex`Substituir graus a $4\pi/(\Delta\theta\,\Delta\phi)$: tots dos amples de feix han d'anar en radians.`,
          ),
          t(
            tex`Using $T_0 = 290\ \text{K}$ for a cable at a different physical temperature $T_{amb}$. $T_0$ applies only to $F$.`,
            tex`Fer servir $T_0 = 290\ \text{K}$ en un cable a una altra temperatura física $T_{amb}$. $T_0$ només s'aplica a $F$.`,
          ),
        ]}
        topics={['pattern', 'directivity', 'polarization', 'link', 'noise']}
      />
    </LessonLayout>
  )
}

export { AntennasPage }
