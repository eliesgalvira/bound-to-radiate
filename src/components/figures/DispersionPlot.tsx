import {
  clamp,
  linear,
  niceTicks,
  svgPath,
} from '@/components/drill/figures/scale.ts'
import { Plot } from '@/components/figures/Plot.tsx'
import { Sub } from '@/components/figures/svg-text.tsx'
import {
  type GuideSpec,
  type ModeGroup,
  modes,
  propagation,
} from '@/domain/waveguides/rectangular.ts'
import { num, useDrillSession } from '@/lib/drill-session.ts'
import { useNarrow } from '@/lib/use-narrow.ts'

const W = 460
const H = 400
const TOP = 38
const BOTTOM = 354
const LEFT = 16
const RIGHT = 440

/** Frequency against β, with the decay α of the first mode on the left. */
function DispersionPlot({
  guide,
  drawnModes,
  frequencyHz,
  fMaxHz,
  onFrequency,
  focus,
}: {
  readonly guide: GuideSpec
  readonly drawnModes: number
  readonly frequencyHz: number
  readonly fMaxHz: number
  readonly onFrequency: (hz: number) => void
  readonly focus: string | undefined
}) {
  const { t, locale } = useDrillSession()
  const room = useNarrow() ? 1 : 2
  const list = modes(guide, drawnModes).filter((mode) => mode.cutoffHz < fMaxHz)
  const first = modes(guide, 1)[0]
  const fc1 = first?.cutoffHz ?? 0
  const free = propagation(fMaxHz, 0, guide.epsilonR)
  const betaMax = free.propagates ? free.beta : 1
  // α and β share one scale, so the left side is as wide as α needs at f = 0.
  const x0 = LEFT + 118
  const x = linear([0, betaMax], [x0, RIGHT])
  const y = linear([0, fMaxHz], [BOTTOM, TOP])

  const curve = (mode: ModeGroup) =>
    svgPath(
      Array.from({ length: 61 }, (_, i) => {
        // Even steps in β give a smooth start at the cutoff.
        const u = i / 60
        const top = Math.sqrt(fMaxHz ** 2 - mode.cutoffHz ** 2)
        const f = Math.hypot(mode.cutoffHz, u * top)
        return [x((betaMax * u * top) / fMaxHz), y(f)] as const
      }),
    )
  const alphaScale = (x0 - LEFT - 12) / ((betaMax * fc1) / fMaxHz)
  const decay = svgPath(
    Array.from({ length: 41 }, (_, i) => {
      const angle = ((i / 40) * Math.PI) / 2
      return [
        x0 - alphaScale * ((betaMax * fc1) / fMaxHz) * Math.cos(angle),
        y(fc1 * Math.sin(angle)),
      ] as const
    }),
  )
  const now = propagation(frequencyHz, fc1, guide.epsilonR)
  const fy = y(frequencyHz)
  const dotX = now.propagates ? x(now.beta) : x0 - alphaScale * now.alpha

  // Labels sit left of the axis; two cutoffs closer than a line share a row.
  const rows: { at: number; names: string[] }[] = []
  for (const mode of list) {
    // The decay curve arrives at the first cutoff, so its label moves up.
    const at = y(mode.cutoffHz) - (mode === list[0] ? 12 : 0)
    const name = `${mode.families.join('/')}${String(mode.m)}${String(mode.n)}`
    const last = rows.at(-1)
    if (last !== undefined && last.at - at < 17) {
      last.names.push(name)
    } else {
      rows.push({ at, names: [name] })
    }
  }

  // Tangent (group velocity) and chord (phase velocity) at the TE10 dot.
  const slope = now.propagates
    ? (y(0) - y(frequencyHz)) / (x(now.beta) - x0)
    : 0
  const tangent = now.propagates ? slope * now.fd ** 2 : 0
  const reach = 62
  // Near the top edge the forward half shortens so its label stays inside.
  const ahead = Math.min(reach, (fy - 16) / Math.max(tangent, 1e-6))

  return (
    <Plot
      viewW={W}
      viewH={H}
      ariaLabel={t(
        'Frequency against phase constant for each mode',
        'Freqüència en funció de la constant de fase de cada mode',
      )}
      onPointer={(_px, py) => {
        onFrequency(
          clamp(
            ((BOTTOM - py) / (BOTTOM - TOP)) * fMaxHz,
            fMaxHz * 0.03,
            fMaxHz,
          ),
        )
      }}
    >
      <rect
        x={LEFT}
        y={y(fc1)}
        width={x0 - LEFT}
        height={BOTTOM - y(fc1)}
        className="fill-muted/60"
      />
      <g className="stroke-hardware">
        <line x1={LEFT} x2={RIGHT} y1={BOTTOM} y2={BOTTOM} />
        <line x1={x0} x2={x0} y1={TOP - 6} y2={BOTTOM} />
      </g>
      {niceTicks(0, fMaxHz / 1e9, 5).map((tick) =>
        tick === 0 || Math.abs(y(tick * 1e9) - y(fc1)) < 14 ? null : (
          <g key={tick}>
            <line
              x1={x0}
              x2={x0 + 5}
              y1={y(tick * 1e9)}
              y2={y(tick * 1e9)}
              className="stroke-hardware"
            />
            <text
              x={x0 + 9}
              y={y(tick * 1e9)}
              dy="0.35em"
              className="plot-text-xs fill-muted-foreground"
            >
              {num(tick, tick % 1 === 0 ? 0 : 1, locale)}
            </text>
          </g>
        ),
      )}
      <text
        x={x0 + 8}
        y={TOP - 14}
        className="plot-text-xs fill-muted-foreground"
      >
        f (GHz)
      </text>
      <text
        x={RIGHT}
        y={BOTTOM + 24}
        textAnchor="end"
        className="plot-text-xs fill-muted-foreground"
      >
        {t('phase constant β →', 'constant de fase β →')}
      </text>
      <text
        x={LEFT}
        y={BOTTOM + 24}
        className="plot-text-xs fill-muted-foreground"
      >
        {t('← decay α', '← atenuació α')}
      </text>

      {/* A plane wave in the filling: β = k. */}
      <line
        x1={x0}
        y1={BOTTOM}
        x2={RIGHT}
        y2={TOP}
        className="stroke-hardware"
        strokeDasharray="2 5"
      />
      <text
        x={x(betaMax * 0.6)}
        y={y(fMaxHz * 0.6) + 34}
        className="plot-text-xs plot-halo fill-muted-foreground"
      >
        {t('no walls', 'sense parets')}
      </text>

      {list.map((mode, i) => (
        <path
          key={`${String(mode.m)}${String(mode.n)}`}
          d={curve(mode)}
          fill="none"
          className="stroke-total"
          strokeWidth={i === 0 ? 2.6 : 1.3}
          opacity={i === 0 || mode.cutoffHz < frequencyHz ? 1 : 0.4}
        />
      ))}
      <path
        d={decay}
        fill="none"
        className="stroke-total"
        strokeWidth={2.6}
        strokeDasharray="1 5"
        strokeLinecap="round"
      />
      {rows.map((row) => (
        <text
          key={row.names.join()}
          x={x0 - 8}
          y={row.at}
          dy="0.35em"
          textAnchor="end"
          className={
            focus === 'cutoffs'
              ? 'plot-text-xs plot-halo fill-foreground font-medium'
              : 'plot-text-xs plot-halo fill-foreground'
          }
        >
          {row.names.length > room
            ? `${row.names.slice(0, room).join(', ')}…`
            : row.names.join(', ')}
        </text>
      ))}

      <line
        x1={LEFT}
        x2={RIGHT}
        y1={fy}
        y2={fy}
        className="stroke-cursor"
        strokeWidth={1.4}
      />
      {now.propagates ? (
        <g className="stroke-incident" strokeWidth={1.6}>
          <line x1={x0} y1={BOTTOM} x2={dotX} y2={fy} strokeDasharray="5 4" />
          <line
            x1={dotX - reach}
            y1={fy + reach * tangent}
            x2={dotX + ahead}
            y2={fy - ahead * tangent}
          />
        </g>
      ) : null}
      {now.propagates ? (
        <g className="plot-text-xs plot-halo fill-incident-ink">
          <text x={x0 + (dotX - x0) * 0.5 + 8} y={(BOTTOM + fy) / 2 + 16}>
            v<Sub>p</Sub>
          </text>
          <text
            x={Math.min(RIGHT - 16, dotX + ahead + 5)}
            y={fy - ahead * tangent + (tangent < 0.15 ? 18 : 2)}
          >
            v<Sub>g</Sub>
          </text>
        </g>
      ) : null}
      <circle cx={dotX} cy={fy} r={5} className="fill-total" />
      <circle cx={RIGHT} cy={fy} r={8} className="fill-cursor" />
    </Plot>
  )
}

export { DispersionPlot }
