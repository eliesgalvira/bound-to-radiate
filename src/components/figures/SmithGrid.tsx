import { PLANE } from '@/components/figures/polar-geometry.ts'

const { CX, CY, R } = PLANE

/** Circle r = const of the plane: centre r/(1+r), radius 1/(1+r). */
const resistanceCircle = (r: number) => ({
  cx: CX + (R * r) / (1 + r),
  rad: R / (1 + r),
})

/**
 * Constant r and x of the normalized impedance, or the same grid turned half
 * a turn for g and b. Drawn from the definition of ρ, clipped to |ρ| ≤ 1.
 */
function SmithGrid({
  side,
  grid,
  label,
}: {
  readonly side: 'z' | 'y'
  /** The full chart, or only the circle that matters for the match. */
  readonly grid: boolean
  readonly label: string
}) {
  const one = resistanceCircle(1)
  const turn = side === 'y' ? `rotate(180 ${String(CX)} ${String(CY)})` : ''
  return (
    <g>
      <defs>
        <clipPath id="unit-disc">
          <circle cx={CX} cy={CY} r={R} />
        </clipPath>
      </defs>
      <g transform={turn} clipPath="url(#unit-disc)">
        {grid
          ? [0.2, 0.5, 2, 5].map((r) => {
              const c = resistanceCircle(r)
              return (
                <circle
                  key={r}
                  cx={c.cx}
                  cy={CY}
                  r={c.rad}
                  fill="none"
                  className="stroke-hardware/50"
                />
              )
            })
          : null}
        {grid
          ? [0.2, 0.5, 1, 2, 5].flatMap((x) =>
              [1, -1].map((sign) => (
                <circle
                  key={x * sign}
                  cx={CX + R}
                  cy={CY - (sign * R) / x}
                  r={R / x}
                  fill="none"
                  className="stroke-hardware/50"
                />
              )),
            )
          : null}
      </g>
      <circle
        cx={side === 'y' ? 2 * CX - one.cx : one.cx}
        cy={CY}
        r={one.rad}
        className="fill-none stroke-foreground/70"
        strokeWidth={1.3}
      />
      <text
        x={side === 'y' ? CX - R * 0.5 : CX + R * 0.5}
        y={CY - 9}
        textAnchor="middle"
        className="plot-text-xs plot-halo fill-foreground"
      >
        {label}
      </text>
    </g>
  )
}

export { SmithGrid }
