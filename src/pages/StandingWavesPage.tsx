import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { EquationReveal } from '@/components/EquationReveal.tsx'
import { StandingWaveWorkbench } from '@/components/figures/StandingWaveWorkbench.tsx'
import { LessonLayout, P, ProseSection } from '@/components/LessonLayout.tsx'
import { PredictionPrompt } from '@/components/PredictionPrompt.tsx'
import type { TocItem } from '@/components/toc-rail.ts'
import { defaultLineState, linePresets } from '@/content/line-presets.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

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
  const { t } = useLocale()
  const [request, setRequest] = useState<{
    readonly id: string
    readonly nonce: number
  } | null>(null)
  const load = (id: string) => {
    setRequest((current) => ({ id, nonce: (current?.nonce ?? 0) + 1 }))
    document.getElementById('workbench')?.scrollIntoView({ block: 'start' })
  }

  const toc: ReadonlyArray<TocItem> = [
    { id: 'top', title: t('Overview', 'Resum') },
    {
      id: 'workbench',
      title: t(
        'Polar $\\rho$-plane and envelope',
        'Pla polar $\\rho$ i envolupant',
      ),
      depth: 2,
    },
    {
      id: 'predict',
      title: t(
        'Predict: shorted $\\lambda/4$ line',
        'Predicció: $\\lambda/4$ en curt',
      ),
      depth: 2,
    },
    {
      id: 'rotation',
      title: t(
        'Why $\\rho$ turns at $720^\\circ/\\lambda$',
        'Per què $\\rho$ gira $720^\\circ/\\lambda$',
      ),
    },
    {
      id: 'extrema',
      title: t('Envelope, ROE, and impedance', 'Envolupant, ROE i impedància'),
    },
    {
      id: 'bounces',
      title: t('Generator round trips', 'Anades i tornades al generador'),
    },
    {
      id: 'power',
      title: t(
        'Power with rms and peak phasors',
        'Potència amb fasors eficaços i de pic',
      ),
    },
    {
      id: 'check',
      title: t('Check: changing $R_g$', 'Comprova: canviar $R_g$'),
      depth: 2,
    },
  ]

  return (
    <LessonLayout
      eyebrow={t(
        'Unit 03 / Sinusoidal steady state',
        'Tema 03 / Règim permanent sinusoidal',
      )}
      title={t(
        'Standing waves and the polar $\\rho$-plane',
        'Ones estacionàries i el pla polar $\\rho$',
      )}
      lead={t(
        tex`Two travelling waves moving in opposite directions create fixed voltage peaks and dips along the line. Switch between Peak and Dip below to see how position on the line maps to rotation on the $\rho$-plane.`,
        tex`Dues ones viatgeres en sentits oposats formen màxims i mínims fixos de tensió al llarg de la línia. Alterna entre Màxim i Mínim a sota per veure com la posició a la línia correspon a una rotació al pla $\rho$.`,
      )}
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
        eyebrow={t('Predict first', 'Prediu primer')}
        question={t(
          tex`Short-circuit the far end of a lossless line so $V(0) = 0$. What input impedance does a meter see a quarter wavelength back, at $z = -\lambda/4$?`,
          tex`Curtcircuita l'extrem d'una línia ideal de manera que $V(0) = 0$. Quina impedància d'entrada mesura un instrument un quart de longitud d'ona enrere, a $z = -\lambda/4$?`,
        )}
        options={[
          t('Another short circuit', 'Un altre curtcircuit'),
          t('An open circuit', 'Un circuit obert'),
          t('A matched load', 'Una càrrega adaptada'),
        ]}
        correct={1}
        explanation={t(
          tex`The short reflects an inverted voltage wave ($\rho_L = -1$). Moving $\lambda/4$ toward the generator adds a round-trip path of $\lambda/2$ ($180^\circ$), flipping the reflection again so $\rho(-\lambda/4) = +1$. There the two voltages add while the two currents cancel, making the input behave like an open circuit.`,
          tex`El curtcircuit reflecteix la tensió invertida ($\rho_L = -1$). Desplaçar-se $\lambda/4$ cap al generador afegeix un trajecte d'anada i tornada de $\lambda/2$ ($180^\circ$), que torna a girar el signe fins a $\rho(-\lambda/4) = +1$. Allà les dues tensions se sumen i els dos corrents es cancel·len, de manera que l'entrada es comporta com un circuit obert.`,
        )}
        action={
          <PresetButton
            label={t('Load shorted λ/4 line', 'Carrega línia λ/4 en curt')}
            onClick={() => {
              load('quarter-short')
            }}
          />
        }
      />

      <ProseSection
        id="rotation"
        title={t(
          tex`Why $\rho$ turns at $720^\circ/\lambda$`,
          tex`Per què $\rho$ gira $720^\circ/\lambda$`,
        )}
      >
        <P>
          {t(
            tex`At any point $z$ on the line, the reflection coefficient $\rho(z) = V^-(z)/V^+(z)$ measures the reflected wave relative to the incident wave. On the polar plane, the solid red disc marks $\rho_L$ at the load ($z = 0$) and the red ring marks $\rho(z)$ at the probe.`,
            tex`En qualsevol punt $z$ de la línia, el coeficient de reflexió $\rho(z) = V^-(z)/V^+(z)$ compara l'ona reflectida amb la incident. Al pla polar, el disc vermell marca $\rho_L$ a la càrrega ($z = 0$) i l'anell vermell marca $\rho(z)$ a la sonda.`,
          )}
        </P>
        <P>
          {t(
            tex`Move the probe a distance $d = \lambda/8$ toward the generator. You meet the incident wave $45^\circ$ earlier in its trip, so $V^+$ leads by $+45^\circ$, while the reflected wave has had to travel an extra $45^\circ$ past the load, so $V^-$ lags by $-45^\circ$. Their ratio $V^-/V^+$ therefore loses $90^\circ$ of phase. Every wavelength toward the generator rotates $\rho$ clockwise by $720^\circ$, so one full circle on the $\rho$-plane is $\lambda/2$ of line.`,
            tex`Mou la sonda una distància $d = \lambda/8$ cap al generador. Trobes l'ona incident $45^\circ$ abans en el seu recorregut, així que $V^+$ s'avança $+45^\circ$, mentre que la reflectida ha hagut de recórrer $45^\circ$ més des de la càrrega i $V^-$ es retarda $-45^\circ$. El quocient $V^-/V^+$ perd $90^\circ$ de fase. Cada longitud d'ona cap al generador gira $\rho$ en sentit horari $720^\circ$, i una volta completa al pla $\rho$ equival a $\lambda/2$ de línia.`,
          )}
        </P>
        <P>
          {t(
            tex`Raise the attenuation slider to see a lossy line. A distance $d$ from the load, $V^+$ is stronger by $e^{+\alpha d}$ (it has not suffered those losses yet) while $V^-$ is weaker by $e^{-\alpha d}$. Their ratio shrinks by $e^{-2\alpha d}$, turning the circle into an inward spiral.`,
            tex`Apuja l'atenuació per veure una línia amb pèrdues. A una distància $d$ de la càrrega, $V^+$ és més gran en un factor $e^{+\alpha d}$ (encara no ha patit aquestes pèrdues) i $V^-$ és més petita en $e^{-\alpha d}$. El seu quocient disminueix en $e^{-2\alpha d}$ i el cercle es converteix en una espiral cap a l'origen.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Moving a distance $d$ toward the generator doubles both the attenuation and the phase shift because the two waves travel in opposite directions.`,
            tex`Avançar una distància $d$ cap al generador duplica tant l'atenuació com el desfasament perquè les dues ones viatgen en sentits oposats.`,
          )}
          equation={tex`\rho(-d)=\rho_L\,e^{-2\alpha d}\,e^{-j\,4\pi d/\lambda} \qquad z=-d,\quad \gamma=\alpha+j\beta \qquad \rho(z)=\rho_L\,e^{2\gamma z}`}
        />
      </ProseSection>

      <ProseSection
        id="extrema"
        title={t(
          'Envelope, ROE, and impedance',
          'Envolupant, ROE i impedància',
        )}
      >
        <P>
          {t(
            tex`Factor out the incident wave from the total voltage: $V(z) = V^+(z)[1 + \rho(z)]$. On the polar plane, the copper segment from $-1$ to the origin represents $1$ and the dashed blue arrow from the origin to the ring represents $\rho(z)$. Their vector sum is the dotted segment from $-1$ to the ring, of length $|1 + \rho(z)|$. Multiplying that length by $|V^+(z)|$ gives the height of the black voltage envelope.`,
            tex`Treu factor comú l'ona incident a la tensió total: $V(z) = V^+(z)[1 + \rho(z)]$. Al pla polar, el segment coure de $-1$ a l'origen representa $1$ i la fletxa blava discontínua de l'origen a l'anell representa $\rho(z)$. La seva suma vectorial és el segment puntejat de $-1$ a l'anell, de longitud $|1 + \rho(z)|$. Multiplicar aquesta longitud per $|V^+(z)|$ dona l'alçada de l'envolupant negra de tensió.`,
          )}
        </P>
        <P>
          {t(
            tex`Click Peak and the ring lands on the positive real axis, where the two waves add in phase to $1 + |\rho_L|$. Click Dip and it lands on the negative real axis, where they subtract to $1 - |\rho_L|$. On a lossless line, half a turn on the $\rho$-plane is $\lambda/4$, so a maximum and its neighbouring minimum are $\lambda/4$ apart while consecutive maxima are $\lambda/2$ apart. Press play to watch the instantaneous sinusoid oscillate inside this fixed envelope.`,
            tex`Prem Màxim i l'anell cau al semieix real positiu, on les dues ones se sumen en fase fins a $1 + |\rho_L|$. Prem Mínim i cau al semieix real negatiu, on es resten fins a $1 - |\rho_L|$. En una línia ideal, mitja volta al pla $\rho$ són $\lambda/4$, de manera que un màxim i el mínim veí disten $\lambda/4$ mentre dos màxims consecutius disten $\lambda/2$. Prem reproduir per veure la sinusoide instantània oscil·lant dins d'aquesta envolupant fixa.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`On a lossless line, the ratio between maximum and minimum envelope voltage is the standing-wave ratio (ROE).`,
            tex`En una línia sense pèrdues, el quocient entre la tensió màxima i la mínima de l'envolupant és la relació d'ona estacionària (ROE).`,
          )}
          equation={tex`|V(z)| = |V^+(z)|\,|1+\rho(z)| \qquad \mathrm{ROE} = \frac{|V|_{\max}}{|V|_{\min}} = \frac{1+|\rho_L|}{1-|\rho_L|}`}
        />
        <P>
          {t(
            tex`Click Match load ($Z_L = Z_0$). The reflection vanishes ($\rho_L = 0$), $\mathrm{ROE} = 1$, and on a lossless line the envelope becomes flat.`,
            tex`Prem Adapta càrrega ($Z_L = Z_0$). La reflexió desapareix ($\rho_L = 0$), $\mathrm{ROE} = 1$, i en una línia ideal l'envolupant queda plana.`,
          )}
        </P>
        <P>
          {t(
            tex`For current, the reflected wave flows toward the generator, so $I(z) = (V^+(z)/Z_0)[1 - \rho(z)]$. Dividing voltage by current gives $Z(z) = Z_0(1 + \rho)/(1 - \rho)$. On a lossless line, moving $\lambda/4$ negates $\rho$, swapping numerator and denominator and inverting the normalized impedance; moving $\lambda/2$ restores the exact same impedance.`,
            tex`Pel corrent, l'ona reflectida circula cap al generador, així que $I(z) = (V^+(z)/Z_0)[1 - \rho(z)]$. Dividir tensió per corrent dona $Z(z) = Z_0(1 + \rho)/(1 - \rho)$. En una línia ideal, desplaçar-se $\lambda/4$ canvia el signe de $\rho$, intercanvia numerador i denominador i inverteix la impedància normalitzada; desplaçar-se $\lambda/2$ retorna exactament a la mateixa impedància.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Impedance repeats every $\lambda/2$ and inverts across every $\lambda/4$; at voltage maxima and minima it is purely real.`,
            tex`La impedància es repeteix cada $\lambda/2$ i s'inverteix cada $\lambda/4$; als màxims i mínims de tensió és purament real.`,
          )}
          equation={tex`Z=Z_0\,\frac{1+\rho}{1-\rho} \qquad Z(-\lambda/4)=\frac{Z_0^2}{Z_L} \qquad Z(-\lambda/2)=Z_L \qquad Z_{\max}=Z_0\,\mathrm{ROE} \qquad Z_{\min}=\frac{Z_0}{\mathrm{ROE}}`}
        />
        <p>
          <Link
            to="/exams/june-2026-p3"
            className="inline-flex items-center gap-2 text-[16px] underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
          >
            {t(
              'Worked example: June 2026 P3-P4',
              'Exemple resolt: juny de 2026 P3-P4',
            )}
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </p>
      </ProseSection>

      <ProseSection
        id="bounces"
        title={t('Generator round trips', 'Anades i tornades al generador')}
      >
        <P>
          {t(
            tex`When the generator turns on, the voltage divider of $R_g$ and $Z_0$ launches an initial forward wave $V_g Z_0/(Z_0 + R_g)$. When that wave reflects from the load and returns to the input, it arrives as $\rho_e$ times the outgoing wave. If $R_g \neq Z_0$, the generator reflects a fraction $\rho_g$ of it back down the line.`,
            tex`En engegar el generador, el divisor de tensió entre $R_g$ i $Z_0$ llança una primera ona incident $V_g Z_0/(Z_0 + R_g)$. Quan aquesta ona es reflecteix a la càrrega i torna a l'entrada, arriba multiplicada per $\rho_e$. Si $R_g \neq Z_0$, el generador en torna a reflectir una fracció $\rho_g$ cap a la línia.`,
          )}
        </P>
        <P>
          {t(
            tex`Each subsequent round trip multiplies the wave by the same complex factor $q = \rho_g\rho_e$. Summing every pass in sinusoidal steady state gives the exact incident phasor $V_e^+$ at the line input.`,
            tex`Cada anada i tornada següent multiplica l'ona pel mateix factor complex $q = \rho_g\rho_e$. Sumar tots els passos en règim permanent sinusoidal dona el fasor incident exacte $V_e^+$ a l'entrada de la línia.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`The steady-state incident wave equals the first-pass divider output times the geometric series of all round trips, $1/(1 - \rho_g\rho_e)$.`,
            tex`L'ona incident en règim permanent és la sortida del primer divisor multiplicada per la sèrie geomètrica de totes les anades i tornades, $1/(1 - \rho_g\rho_e)$.`,
          )}
          equation={t(
            tex`\rho_g=\frac{R_g-Z_0}{R_g+Z_0} \qquad V_e^+=\underbrace{V_g\frac{Z_0}{Z_0+R_g}}_{\text{first wave}}\;\underbrace{\frac{1}{1-\rho_g\rho_e}}_{\text{round trips}}`,
            tex`\rho_g=\frac{R_g-Z_0}{R_g+Z_0} \qquad V_e^+=\underbrace{V_g\frac{Z_0}{Z_0+R_g}}_{\text{primera ona}}\;\underbrace{\frac{1}{1-\rho_g\rho_e}}_{\text{anades i tornades}}`,
          )}
        />
        <P>
          {t(
            tex`In November 2025 P4, $R_g = 100\ \Omega$, $Z_0 = 50\ \Omega$, and $\rho_e = -j/2$, so $q = \rho_g\rho_e = -j/6$. The first pass launches $j3.333\ \text{V}$, and summing the round trips divides it by $1 + j/6$ to give $V_e^+ = 0.54 + j3.24\ \text{V}$. Load that preset and switch to a canonical generator ($R_g = Z_0$): $\rho_g$ drops to zero, the returning echo is absorbed at the input, and the round-trip factor becomes $1$.`,
            tex`A novembre de 2025 P4, $R_g = 100\ \Omega$, $Z_0 = 50\ \Omega$ i $\rho_e = -j/2$, de manera que $q = \rho_g\rho_e = -j/6$. El primer pas llança $j3{,}333\ \text{V}$, i sumar totes les anades i tornades ho divideix per $1 + j/6$ fins a $V_e^+ = 0{,}54 + j3{,}24\ \text{V}$. Carrega aquest cas i canvia a generador canònic ($R_g = Z_0$): $\rho_g$ cau a zero, l'eco queda absorbit a l'entrada i el factor de rebots val $1$.`,
          )}
        </P>
        <PresetButton
          label={t('Load Nov 2025 P4-P5', 'Carrega Nov 2025 P4-P5')}
          onClick={() => load('nov-2025-p4')}
        />
      </ProseSection>

      <ProseSection
        id="power"
        title={t(
          'Power with rms and peak phasors',
          'Potència amb fasors eficaços i de pic',
        )}
      >
        <P>
          {t(
            tex`If the reflected voltage has half the amplitude of the incident wave ($|\rho| = 0.5$), the reflected current also halves, so the reflected power is $0.5^2 = 0.25$ of the incident power. The remaining $75\%$ is absorbed by the load.`,
            tex`Si la tensió reflectida té la meitat d'amplitud que la incident ($|\rho| = 0{,}5$), el corrent reflectit també és la meitat, de manera que la potència reflectida és $0{,}5^2 = 0{,}25$ de la incident. El $75\,\%$ restant l'absorbeix la càrrega.`,
          )}
        </P>
        <P>
          {t(
            tex`Check carefully whether an exam statement gives rms or peak phasors. A cosine such as $v_g(t) = 10\cos(\omega t)$ or the phrase "valor de pic" specifies a peak phasor, which adds a factor of $1/2$ to every power formula because the cycle average of $\cos^2(\omega t)$ is $1/2$.`,
            tex`Comprova sempre si l'enunciat dona fasors eficaços o de pic. Un cosinus com $v_g(t) = 10\cos(\omega t)$ o l'expressió "valor de pic" indica un fasor de pic, que afegeix un factor $1/2$ a totes les fórmules de potència perquè la mitjana en un període de $\cos^2(\omega t)$ és $1/2$.`,
          )}
        </P>
        <EquationReveal
          sentence={t(
            tex`Net power at either end is incident minus reflected power; on a lossy line, the difference between input and load heats the cable.`,
            tex`La potència neta a cada extrem és la incident menys la reflectida; en una línia amb pèrdues, la diferència entre entrada i càrrega escalfa el cable.`,
          )}
          equation={t(
            tex`P^+=\frac{|V^+_{\rm rms}|^2}{Z_0}=\frac{|V^+_{\rm peak}|^2}{2Z_0} \qquad P_L=P^+_L(1-|\rho_L|^2) \qquad P_{\rm line}=P^+_e(1-|\rho_e|^2)-P_L`,
            tex`P^+=\frac{|V^+_{\rm ef}|^2}{Z_0}=\frac{|V^+_{\rm pic}|^2}{2Z_0} \qquad P_L=P^+_L(1-|\rho_L|^2) \qquad P_{\rm linia}=P^+_e(1-|\rho_e|^2)-P_L`,
          )}
        />
        <P>
          {t(
            tex`Toggle between rms and peak on the workbench above. Keeping the numerical value of $V_g$ fixed while switching from rms to peak halves the computed power, because a peak amplitude of $10\ \text{V}$ carries only $10/\sqrt{2} \approx 7.07\ \text{V rms}$.`,
            tex`Alterna entre eficaç i pic a la figura de dalt. Mantenir el valor numèric de $V_g$ en passar d'eficaç a pic redueix la potència a la meitat, perquè una amplitud de pic de $10\ \text{V}$ només té un valor eficaç de $10/\sqrt{2} \approx 7{,}07\ \text{V}$.`,
          )}
        </P>
      </ProseSection>

      <PredictionPrompt
        id="check"
        eyebrow={t('Check', 'Comprova')}
        question={t(
          tex`Keep the load and lossless line fixed, and replace a canonical generator ($R_g = Z_0$) with one having $R_g = 3Z_0$. What happens to the ROE on the line?`,
          tex`Mantén fixes la càrrega i la línia ideal, i substitueix un generador canònic ($R_g = Z_0$) per un altre amb $R_g = 3Z_0$. Què passa amb la ROE a la línia?`,
        )}
        options={[
          t('It increases', 'Augmenta'),
          t('It stays the same', 'Es manté igual'),
          t('It decreases', 'Disminueix'),
        ]}
        correct={1}
        explanation={t(
          tex`Changing $R_g$ scales both $V^+$ and $V^-$ by the same factor $V_e^+$. Their ratio $\rho(z) = V^-/V^+$ depends only on the load and line, so $|\rho_L|$ and the ROE are unchanged.`,
          tex`Canviar $R_g$ escala alhora $V^+$ i $V^-$ pel mateix factor $V_e^+$. El seu quocient $\rho(z) = V^-/V^+$ només depèn de la càrrega i la línia, així que $|\rho_L|$ i la ROE no canvien.`,
        )}
      />

      <div className="mt-12 flex flex-wrap gap-3">
        <Link
          to="/exams/june-2026-p3"
          className="inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2.5 text-[15px] text-card hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t(
            'Worked exam: June 2026 P3-P4',
            'Examen resolt: juny de 2026 P3-P4',
          )}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/exams/nov-2025-p4"
          className="inline-flex items-center gap-2 rounded-md border border-border-strong px-4 py-2.5 text-[15px] hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t('Worked exam: Nov 2025 P4-P5', 'Examen resolt: nov de 2025 P4-P5')}
        </Link>
      </div>
    </LessonLayout>
  )
}

export { StandingWavesPage }
