import { Plot } from '@/components/figures/Plot.tsx'
import { Sub } from '@/components/figures/svg-text.tsx'
import type { MatchStep } from '@/domain/matching/networks.ts'
import { useDrillSession } from '@/lib/drill-session.ts'
import { useNarrow } from '@/lib/use-narrow.ts'

const TOP = 58
const BOTTOM = 118

/**
 * The network as a circuit: load on the right, generator on the left, and a
 * numbered plane after each step that matches the points on the ρ-plane.
 */
function MatchSchematic({
  steps,
  shown,
  values,
  parts,
  focus,
}: {
  readonly steps: readonly MatchStep[]
  /** How many steps are drawn; the rest are left as plain line. */
  readonly shown: number
  /** Printed over each step, or null to leave only the symbol. */
  readonly values: readonly string[] | null
  /** The lumped part under an element, or an empty string. */
  readonly parts: readonly string[] | null
  readonly focus?: string | undefined
}) {
  const { t } = useDrillSession()
  const narrow = useNarrow()
  const W = narrow ? 380 : 640
  const loadX = W - (narrow ? 42 : 58)
  const left = narrow ? 34 : 64
  const span = (loadX - 26 - left) / Math.max(steps.length, 1)

  return (
    <Plot
      viewW={W}
      viewH={160}
      ariaLabel={t(
        'Matching network, load on the right',
        'Xarxa adaptadora, càrrega a la dreta',
      )}
    >
      <g className="stroke-hardware" strokeWidth={2}>
        <line x1={left - 18} x2={loadX} y1={TOP} y2={TOP} />
        <line x1={left - 18} x2={loadX} y1={BOTTOM} y2={BOTTOM} />
        <line x1={loadX} x2={loadX} y1={TOP} y2={BOTTOM} />
      </g>
      <rect
        x={loadX - 9}
        y={TOP + 12}
        width={18}
        height={BOTTOM - TOP - 24}
        className="fill-card stroke-total"
        strokeWidth={focus === 'load' ? 3 : 1.6}
      />
      <text
        x={loadX}
        y={BOTTOM + 26}
        textAnchor="middle"
        className="plot-text-sm fill-foreground font-medium"
      >
        Z<Sub>L</Sub>
      </text>
      <text
        x={left - 18}
        y={(TOP + BOTTOM) / 2 + 4}
        className="plot-text-sm fill-muted-foreground"
      >
        Z<Sub>0</Sub>
      </text>
      {steps.map((step, i) => {
        if (i >= shown) return null
        const right = loadX - 26 - span * i
        const centre = right - span / 2
        const plane = right - span + (i === steps.length - 1 ? 6 : 0)
        const active =
          (focus === 'first' && i === 0) || (focus === 'second' && i === 1)
        const stroke = active ? 3 : 1.6
        const symbol =
          step.kind === 'shunt' ? 'B' : step.kind === 'series' ? 'X' : ''
        const value = values?.[i]
        const part = parts?.[i] ?? ''
        const half = span * 0.36
        return (
          <g key={`${step.kind}${String(i)}`}>
            {step.kind === 'line' ? (
              <g>
                {[TOP, BOTTOM].map((y) => (
                  <rect
                    key={y}
                    x={centre - half}
                    y={y - 5}
                    width={half * 2}
                    height={10}
                    className="fill-muted stroke-total"
                    strokeWidth={stroke}
                  />
                ))}
                <text
                  x={centre}
                  y={(TOP + BOTTOM) / 2 + 4}
                  textAnchor="middle"
                  className="plot-text-sm fill-foreground"
                >
                  {step.zc === 1 ? (
                    <>
                      Z<Sub>0</Sub>
                    </>
                  ) : part === '' ? (
                    <>
                      Z<Sub>0</Sub>′
                    </>
                  ) : (
                    part
                  )}
                </text>
              </g>
            ) : step.kind === 'shunt' ? (
              <g>
                <line
                  x1={centre}
                  x2={centre}
                  y1={TOP}
                  y2={BOTTOM}
                  className="stroke-hardware"
                  strokeWidth={2}
                />
                <rect
                  x={centre - 9}
                  y={TOP + 14}
                  width={18}
                  height={BOTTOM - TOP - 28}
                  className="fill-card stroke-total"
                  strokeWidth={stroke}
                />
              </g>
            ) : (
              <rect
                x={centre - 20}
                y={TOP - 9}
                width={40}
                height={18}
                className="fill-card stroke-total"
                strokeWidth={stroke}
              />
            )}
            <text
              x={centre}
              y={TOP - 20}
              textAnchor="middle"
              className="plot-text-sm fill-foreground"
            >
              {value ?? (step.kind === 'line' ? 'ℓ' : symbol)}
            </text>
            {step.kind !== 'line' && part !== '' ? (
              <text
                x={centre}
                y={BOTTOM + 26}
                textAnchor="middle"
                className="plot-text-xs fill-muted-foreground"
              >
                {part}
              </text>
            ) : null}
            <line
              x1={plane}
              x2={plane}
              y1={TOP - 14}
              y2={BOTTOM + 10}
              className="stroke-reflected"
              strokeDasharray="4 4"
            />
            <text
              x={plane}
              y={BOTTOM + 26}
              textAnchor="middle"
              className="plot-text-sm fill-reflected font-medium"
            >
              {i + 1}
            </text>
          </g>
        )
      })}
    </Plot>
  )
}

export { MatchSchematic }
