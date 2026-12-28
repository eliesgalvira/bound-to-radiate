import { PLANE, planePoint } from '@/components/figures/polar-geometry.ts'
import type { PlaneMark } from '@/content/problems.ts'
import { type Complex, complex, polarDeg } from '@/domain/lines/complex.ts'
import { fixed } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'

type PlaneMarksProps = {
  readonly marks: ReadonlyArray<PlaneMark>
  readonly rhoL: Complex
}

function arcPoints(radius: number, fromDeg: number, toDeg: number) {
  const steps = Math.max(8, Math.ceil(Math.abs(toDeg - fromDeg) / 3))
  return Array.from({ length: steps + 1 }, (_, index) =>
    planePoint(polarDeg(radius, fromDeg + ((toDeg - fromDeg) * index) / steps)),
  )
}

/** Step annotations drawn on top of the polar plane. */
function PlaneMarks({ marks, rhoL }: PlaneMarksProps) {
  const { locale } = useLocale()
  return (
    <g>
      <defs>
        <marker
          id="mark-head"
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0,1 L9,5 L0,9 z" className="fill-total" />
        </marker>
      </defs>
      {marks.map((mark, index) => {
        const key = `${mark.kind}-${String(index)}`
        if (mark.kind === 'arc') {
          // Just outside the circle ρ travels on, with the label further out.
          const points = arcPoints(mark.radius + 0.12, mark.fromDeg, mark.toDeg)
          const anchor = planePoint(
            polarDeg(mark.radius + 0.3, (mark.fromDeg + mark.toDeg) / 2),
          )
          const mid = {
            x: Math.min(PLANE.W - 80, Math.max(80, anchor.x)),
            y: anchor.y,
          }
          return (
            <g key={key}>
              <path
                d={`M${points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}`}
                fill="none"
                className="stroke-total"
                strokeWidth={1.6}
                markerEnd="url(#mark-head)"
              />
              <text
                x={mid.x}
                y={mid.y + 4}
                textAnchor="middle"
                className="plot-text-xs plot-halo fill-total font-medium"
              >
                {mark.label}
              </text>
            </g>
          )
        }
        if (mark.kind === 'point') {
          const p = planePoint(mark.rho)
          return (
            <g key={key}>
              <circle cx={p.x} cy={p.y} r={5} className="fill-total" />
              <text
                x={p.x + (mark.rho.re >= 0 ? 9 : -9)}
                y={p.y - 9}
                textAnchor={mark.rho.re >= 0 ? 'start' : 'end'}
                className="plot-text-xs plot-halo fill-total"
              >
                {mark.label}
              </text>
            </g>
          )
        }
        if (mark.kind === 'circle') {
          const plus = planePoint(complex(mark.radius))
          const minus = planePoint(complex(-mark.radius))
          return (
            <g key={key}>
              <circle cx={plus.x} cy={plus.y} r={4.5} className="fill-total" />
              <circle
                cx={minus.x}
                cy={minus.y}
                r={4.5}
                className="fill-total"
              />
              <text
                x={plus.x - 4}
                y={plus.y - 10}
                textAnchor="end"
                className="plot-text-xs plot-halo fill-total"
              >
                |1 + ρ| = {fixed(1 + mark.radius, 1, locale)}
              </text>
              <text
                x={minus.x + 4}
                y={minus.y + 18}
                className="plot-text-xs plot-halo fill-total"
              >
                |1 + ρ| = {fixed(1 - mark.radius, 1, locale)}
              </text>
            </g>
          )
        }
        // The two arrows whose ratio is Z/Z₀.
        const minusOne = planePoint(complex(-1))
        const plusOne = planePoint(complex(1))
        const load = planePoint(rhoL)
        return (
          <g key={key}>
            <line
              x1={minusOne.x}
              y1={minusOne.y}
              x2={load.x}
              y2={load.y}
              className="stroke-total"
              strokeWidth={1.6}
              markerEnd="url(#mark-head)"
            />
            <line
              x1={load.x}
              y1={load.y}
              x2={plusOne.x}
              y2={plusOne.y}
              className="stroke-total"
              strokeWidth={1.6}
              strokeDasharray="5 3"
              markerEnd="url(#mark-head)"
            />
            <text
              x={(minusOne.x + load.x) / 2}
              y={(minusOne.y + load.y) / 2 + 18}
              textAnchor="middle"
              className="plot-text-xs plot-halo fill-total"
            >
              1 + ρL
            </text>
            <text
              x={(plusOne.x + load.x) / 2}
              y={(plusOne.y + load.y) / 2 + 18}
              textAnchor="middle"
              className="plot-text-xs plot-halo fill-total"
            >
              1 − ρL
            </text>
          </g>
        )
      })}
    </g>
  )
}

export { PlaneMarks }
