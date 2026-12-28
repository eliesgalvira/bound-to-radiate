import { useMemo, useState } from 'react'
import { PlayButton, Segmented } from '@/components/controls.tsx'
import { MathText } from '@/components/MathText.tsx'
import { FigureShell } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import { abs, complex } from '@/domain/lines/complex.ts'
import {
  envelope,
  instantaneous,
  solveLine,
  type LineSolution,
} from '@/domain/lines/sinusoidal.ts'
import { fixed, sig } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { useAnimationPhase } from '@/lib/use-animation-phase.ts'
import { useNarrow } from '@/lib/use-narrow.ts'

const tex = String.raw
const antennaOhms = { dipole: 73, folded: 292 }
type Antenna = keyof typeof antennaOhms

/** A section through the outgoing fronts. The fine lines show the phase between crests. */
function Wavefronts({
  phase,
  power,
  width,
  height,
  count,
}: {
  readonly phase: number
  readonly power: number
  readonly width: number
  readonly height: number
  readonly count: number
}) {
  const spacing = width / count
  const divisions = 8
  return (
    <g fill="none" stroke="url(#field)" opacity={Math.sqrt(power)}>
      <defs>
        <linearGradient
          id="field"
          x1="0"
          x2="0"
          y1={-height / 2}
          y2={height / 2}
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="var(--incident)" stopOpacity={0} />
          <stop offset="0.35" stopColor="var(--incident)" />
          <stop offset="0.65" stopColor="var(--incident)" />
          <stop offset="1" stopColor="var(--incident)" stopOpacity={0} />
        </linearGradient>
      </defs>
      {Array.from({ length: count * divisions }, (_, index) => {
        const cycles = (index / divisions + phase / (2 * Math.PI)) % count
        const r = spacing * cycles
        const crest = index % divisions === 0
        const strength = Math.min(1, cycles) * (1 - cycles / count)
        return (
          <path
            key={index}
            d={`M${r * 0.5},${-r * 1.35} Q${r * 1.5},0 ${r * 0.5},${r * 1.35}`}
            strokeWidth={crest ? 2.4 : 0.9}
            opacity={strength * (crest ? 1 : 0.36)}
          />
        )
      })}
    </g>
  )
}

function TransmissionLine({
  solution,
  playing,
  folded,
}: {
  readonly solution: LineSolution
  readonly playing: boolean
  readonly folded: boolean
}) {
  const { locale, t } = useLocale()
  const narrow = useNarrow()
  const phase = useAnimationPhase(playing, 3200)
  const width = narrow ? 420 : 1000
  const height = narrow ? 246 : 264
  const start = narrow ? 48 : 76
  const end = narrow ? 282 : 658
  const cy = height / 2
  const rail = 72
  const source = start - 22
  const span = end - start
  const points = useMemo(() => envelope(solution, 320), [solution])
  // Keep the scale fixed when the antenna changes. All three waves share it.
  const path = (value: 'v' | 'vPlus' | 'vMinus' | 'limit', sign = 1) =>
    points
      .map((point, index) => {
        const y =
          value === 'limit'
            ? sign * abs(point.v)
            : instantaneous(point[value], phase)
        return `${index === 0 ? 'M' : 'L'}${(end - (span * index) / (points.length - 1)).toFixed(1)},${(cy - 38 * y).toFixed(1)}`
      })
      .join('')
  const reflected = solution.power.reflectedLoad / solution.power.incidentLoad
  const upper = path('limit')
  const lower = path('limit', -1)
  const arm = end + 16
  const gap = 9
  return (
    <Plot
      viewW={width}
      viewH={height}
      ariaLabel={t(
        `A matched generator drives a 300 ohm line. The black voltage is the sum of the incident wave and the dashed returning wave. ${fixed(100 * reflected, 2, locale)} percent of the power returns.`,
        `Un generador adaptat alimenta una línia de 300 ohms. La tensió negra és la suma de l'ona incident i l'ona reflectida discontínua. Un ${fixed(100 * reflected, 2, locale)} per cent de la potència torna.`,
      )}
    >
      <defs>
        <pattern
          id="engraving"
          width="4"
          height="4"
          patternTransform="rotate(32)"
          patternUnits="userSpaceOnUse"
        >
          <line y2="4" className="stroke-reflected/25" strokeWidth="1.1" />
        </pattern>
      </defs>
      <g transform={`translate(${arm + 14} ${cy})`}>
        <Wavefronts
          phase={phase}
          power={1 - reflected}
          width={width - arm - 12}
          height={height}
          count={narrow ? 4 : 6}
        />
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[-1, 1].map((sign) => (
          <g key={sign} transform={`translate(0 ${cy}) scale(1 ${sign})`}>
            <path
              d={`M${source},15 V${rail} H${end} L${arm},${gap}`}
              className="stroke-hardware"
              strokeWidth={2}
            />
            <path
              d={`M${arm},${gap} V${cy - 15} ${folded ? 'h12 V0' : ''}`}
              className="stroke-total"
              strokeWidth={4.5}
            />
            <circle
              cx={arm}
              cy={gap}
              r={3.5}
              className="fill-card stroke-total"
              strokeWidth={2}
            />
          </g>
        ))}
        <circle
          cx={source}
          cy={cy}
          r={15}
          strokeWidth={1.8}
          className="stroke-total fill-card"
        />
        <path
          d={`M${source - 9},${cy} q4.5,-11 9,0 t9,0`}
          className="stroke-total"
          strokeWidth={1.8}
        />
        <path
          d={`M${start},${cy} H${end}`}
          className="stroke-hardware/60"
          strokeDasharray="2 4"
        />
        {[upper, lower].map((d) => (
          <path key={d} d={`${d} V${cy} H${end} Z`} fill="url(#engraving)" />
        ))}
        <path d={upper + lower} className="stroke-total/45" strokeWidth={1} />
        <path d={path('vPlus')} className="stroke-incident" strokeWidth={2.2} />
        <path
          d={path('vMinus')}
          className="stroke-reflected"
          strokeDasharray="6 5"
          strokeWidth={2.2}
        />
        <path d={path('v')} className="stroke-total" strokeWidth={2.8} />
      </g>
      <g className="plot-text font-medium">
        <text x={source} y={cy - rail - 16} className="fill-incident-ink">
          {t('Incident →', 'Incident →')}
        </text>
        <text
          x={end - 6}
          y={cy - rail - 16}
          textAnchor="end"
          className="fill-reflected"
        >
          {t('← Reflected', '← Reflectida')}
        </text>
        <text x={source} y={cy + rail + 28} className="fill-total">
          {narrow ? 'Total' : t('Total voltage', 'Tensió total')}
        </text>
        <text
          x={end - 6}
          y={cy + rail + 28}
          className="fill-muted-foreground"
          textAnchor="end"
        >
          {t('300 Ω twin-lead', 'Línia bifilar 300 Ω')}
        </text>
        <text
          x={(width + arm) / 2}
          y={cy - rail - 16}
          textAnchor="middle"
          className="plot-halo fill-incident-ink"
        >
          {narrow ? t('Radiation', 'Radiació') : t('Radiation →', 'Radiació →')}
        </text>
      </g>
    </Plot>
  )
}

function HeroFigure() {
  const { locale, t } = useLocale()
  const [antenna, setAntenna] = useState<Antenna>('dipole')
  const [playing, setPlaying] = useState(
    () =>
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const solution = useMemo(
    () =>
      solveLine({
        z0: 300,
        zLoad: complex(antennaOhms[antenna]),
        lengthWl: 2.25,
        alphaPerWl: 0,
        vg: complex(2),
        zg: complex(300),
        amplitude: 'peak',
      }),
    [antenna],
  )
  // Ideal radiators: all accepted power is radiated.
  const { power } = solution
  const radiated = (100 * power.load) / power.incidentLoad
  const reflected = (100 * power.reflectedLoad) / power.incidentLoad
  const precision = reflected < 1 ? 2 : 1
  return (
    <FigureShell
      title={t('Which antenna radiates more?', 'Quina antena radia més?')}
      number="01"
      aside={
        <div className="flex items-center justify-between gap-2 sm:gap-4 max-sm:w-full">
          <Segmented
            label={t('Antenna', 'Antena')}
            value={antenna}
            options={[
              {
                value: 'dipole',
                label: (
                  <>
                    {t('Dipole', 'Dipol')}{' '}
                    <span className="whitespace-nowrap font-mono text-xs">
                      {antennaOhms.dipole} Ω
                    </span>
                  </>
                ),
              },
              {
                value: 'folded',
                label: (
                  <>
                    {t('Folded dipole', 'Dipol plegat')}{' '}
                    <span className="whitespace-nowrap font-mono text-xs">
                      {antennaOhms.folded} Ω
                    </span>
                  </>
                ),
              },
            ]}
            onChange={setAntenna}
          />
          <PlayButton
            label={t('wave', 'ona')}
            playing={playing}
            onToggle={() => setPlaying(!playing)}
          />
        </div>
      }
    >
      <TransmissionLine
        solution={solution}
        playing={playing}
        folded={antenna === 'folded'}
      />
      <div
        aria-live="polite"
        className="grid grid-cols-[0.92fr_1.08fr] items-center border-t border-border bg-background/80 md:grid-cols-[1fr_1.2fr_2.4fr]"
      >
        <div className="px-3 py-3 sm:px-6 sm:py-4">
          <p className="text-[13px] text-muted-foreground">
            {t('Reflection', 'Reflexió')}
          </p>
          <p className="mt-1 font-mono text-lg font-medium">
            <MathText text={tex`$|\rho|$`} /> ={' '}
            {fixed(abs(solution.rhoL), 3, locale)}
          </p>
        </div>
        <div className="border-l border-border px-3 py-3 sm:px-6 sm:py-4">
          <p className="text-[13px] text-muted-foreground">
            {t('Standing-wave ratio', "Relació d'ona estacionària")}
          </p>
          <p className="mt-1 font-mono text-lg font-medium">
            ROE = {sig(solution.vswrLoad, 3, locale)}
          </p>
        </div>
        <div className="border-border px-4 py-3 max-md:col-span-2 max-md:border-t md:border-l sm:px-6 sm:py-5">
          <div className="flex justify-between gap-2 text-[13px] sm:text-sm">
            <span className="text-incident-ink">
              <span className="font-mono text-base font-medium sm:text-lg">
                {fixed(radiated, precision, locale)}%
              </span>{' '}
              {t('radiated', 'radiat')}
            </span>
            <span className="text-right text-reflected">
              <span className="font-mono text-base font-medium sm:text-lg">
                {fixed(reflected, precision, locale)}%
              </span>{' '}
              {t('reflected', 'reflectit')}
            </span>
          </div>
          <div
            className="mt-2 flex h-2 overflow-hidden rounded-xs bg-reflected"
            aria-hidden="true"
          >
            <div
              className="bg-incident transition-[width] duration-500"
              style={{ width: `${radiated}%` }}
            />
            <div className="flex-1 bg-[repeating-linear-gradient(-45deg,transparent_0_3px,var(--card)_3px_4px)]" />
          </div>
        </div>
      </div>
    </FigureShell>
  )
}

export { HeroFigure }
