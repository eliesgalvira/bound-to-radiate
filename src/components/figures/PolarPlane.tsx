import { useRef } from 'react'
import type { ReactNode } from 'react'
import { Plot } from '@/components/figures/Plot.tsx'
import { PLANE, planePoint } from '@/components/figures/polar-geometry.ts'
import { Sub } from '@/components/figures/svg-text.tsx'
import { abs, arg, complex, type Complex } from '@/domain/lines/complex.ts'
import { reflectionAt } from '@/domain/lines/sinusoidal.ts'

const { W, H, CX, CY, R } = PLANE

const toX = (rho: Complex) => planePoint(rho).x
const toY = (rho: Complex) => planePoint(rho).y

type PolarPlaneProps = {
  readonly rhoL: Complex
  readonly lengthWl: number
  readonly alphaPerWl: number
  /** Probe distance from the load, wavelengths. */
  readonly probeWl: number
  readonly onLoadChange?: (rho: Complex) => void
  readonly onProbeChange?: (dWl: number) => void
  /** Draw the input point ρ_e. */
  readonly showInput?: boolean
  /** Extra drawing on top, in plane coordinates (see `planePoint`). */
  readonly overlay?: ReactNode
  readonly ariaLabel?: string
}

/** Polyline through ρ(d) from the load to d = ℓ. */
function locusPath(rhoL: Complex, lengthWl: number, alphaPerWl: number) {
  const steps = Math.max(24, Math.ceil(lengthWl * 360))
  const points: Array<string> = []
  for (let index = 0; index <= steps; index += 1) {
    const rho = reflectionAt(rhoL, (lengthWl * index) / steps, alphaPerWl)
    points.push(`${toX(rho).toFixed(2)},${toY(rho).toFixed(2)}`)
  }
  return `M${points.join('L')}`
}

/** Arc of radius r from angle a0 to a1 (math angles, degrees). */
function arcPath(r: number, a0: number, a1: number) {
  const p = (a: number) => {
    const t = (a * Math.PI) / 180
    return `${(CX + r * Math.cos(t)).toFixed(2)},${(CY - r * Math.sin(t)).toFixed(2)}`
  }
  const sweep = a1 < a0 ? 1 : 0
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0
  return `M${p(a0)}A${r},${r} 0 ${large} ${sweep} ${p(a1)}`
}

function PolarPlane({
  rhoL,
  lengthWl,
  alphaPerWl,
  probeWl,
  onLoadChange,
  onProbeChange,
  showInput = true,
  overlay,
  ariaLabel = 'Polar plane of the reflection coefficient',
}: PolarPlaneProps) {
  const drag = useRef<{ target: 'load' | 'probe'; angle: number } | null>(null)
  const rhoProbe = reflectionAt(rhoL, probeWl, alphaPerWl)
  const rhoE = reflectionAt(rhoL, lengthWl, alphaPerWl)
  const loadMag = abs(rhoL)

  const handlePointer = (x: number, y: number, phase: 'start' | 'move') => {
    const point = complex((x - CX) / R, -(y - CY) / R)
    const angle = arg(complex(point.re - 0, point.im))
    if (phase === 'start') {
      const toLoad = abs(complex(point.re - rhoL.re, point.im - rhoL.im))
      const toProbe = abs(
        complex(point.re - rhoProbe.re, point.im - rhoProbe.im),
      )
      const canLoad = onLoadChange !== undefined
      const canProbe = onProbeChange !== undefined && loadMag > 0.02
      const target =
        canLoad && (!canProbe || toLoad <= toProbe)
          ? 'load'
          : canProbe
            ? 'probe'
            : null
      drag.current = target === null ? null : { target, angle }
    }
    const current = drag.current
    if (current === null) {
      return
    }
    if (current.target === 'load' && onLoadChange !== undefined) {
      const magnitude = Math.min(1, abs(point))
      onLoadChange(
        magnitude < 0.02
          ? complex(0)
          : complex(
              (point.re / abs(point)) * magnitude,
              (point.im / abs(point)) * magnitude,
            ),
      )
    } else if (current.target === 'probe' && onProbeChange !== undefined) {
      // Turning the pointer clockwise walks toward the generator: 720° per λ.
      let delta = angle - current.angle
      if (delta > Math.PI) delta -= 2 * Math.PI
      if (delta < -Math.PI) delta += 2 * Math.PI
      current.angle = angle
      if (phase === 'move') {
        const next = probeWl - delta / (4 * Math.PI)
        onProbeChange(Math.min(lengthWl, Math.max(0, next)))
      }
    }
  }

  const ticks = Array.from({ length: 12 }, (_, index) => index * 30)
  const interactive = onLoadChange !== undefined || onProbeChange !== undefined

  return (
    <Plot
      viewW={W}
      viewH={H}
      ariaLabel={ariaLabel}
      {...(interactive ? { onPointer: handlePointer } : {})}
    >
      {/* Reference rings and axes: hardware, never data. */}
      {[0.25, 0.5, 0.75].map((r) => (
        <circle
          key={r}
          cx={CX}
          cy={CY}
          r={R * r}
          fill="none"
          className="stroke-border"
          strokeWidth={1}
        />
      ))}
      <line x1={CX - R} x2={CX + R} y1={CY} y2={CY} className="stroke-border" />
      <line x1={CX} x2={CX} y1={CY - R} y2={CY + R} className="stroke-border" />
      <circle
        cx={CX}
        cy={CY}
        r={R}
        fill="none"
        className="stroke-hardware"
        strokeWidth={1.4}
      />
      {ticks.map((a) => {
        const t = (a * Math.PI) / 180
        return (
          <line
            key={a}
            x1={CX + R * Math.cos(t)}
            y1={CY - R * Math.sin(t)}
            x2={CX + (R + 6) * Math.cos(t)}
            y2={CY - (R + 6) * Math.sin(t)}
            className="stroke-hardware"
          />
        )
      })}
      <text
        x={CX + R * 0.72}
        y={CY + R * 0.72 + 18}
        className="plot-text-xs fill-muted-foreground"
      >
        |ρ| = 1
      </text>
      <text
        x={CX}
        y={CY - R - 12}
        textAnchor="middle"
        className="plot-text-xs fill-muted-foreground"
      >
        90°
      </text>
      <text
        x={CX}
        y={CY + R + 22}
        textAnchor="middle"
        className="plot-text-xs fill-muted-foreground"
      >
        −90°
      </text>

      {/* Real axis ends: where ρ is real, the line has a maximum or minimum. */}
      <g className="plot-text-xs fill-foreground">
        <text x={CX + R + 10} y={CY - 6}>
          0°
        </text>
        <text x={CX + R + 10} y={CY + 12}>
          |V| max
        </text>
        <text x={CX + R + 10} y={CY + 26}>
          Z max
        </text>
        <text x={CX - R - 10} y={CY - 6} textAnchor="end">
          180°
        </text>
        <text x={CX - R - 10} y={CY + 12} textAnchor="end">
          |V| min
        </text>
        <text x={CX - R - 10} y={CY + 26} textAnchor="end">
          Z min
        </text>
      </g>

      {/* Direction of travel. */}
      <defs>
        <marker
          id="cw-head"
          viewBox="0 0 10 10"
          refX="6"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0,1 L9,5 L0,9 z" className="fill-foreground" />
        </marker>
      </defs>
      <path
        d={arcPath(R + 22, 78, 32)}
        fill="none"
        className="stroke-foreground"
        strokeWidth={1.2}
        markerEnd="url(#cw-head)"
      />
      <text
        x={W - 8}
        y={26}
        textAnchor="end"
        className="plot-text-xs fill-foreground"
      >
        toward the generator
      </text>
      <text
        x={W - 8}
        y={42}
        textAnchor="end"
        className="plot-text-xs fill-muted-foreground"
      >
        clockwise, 720° per λ
      </text>
      <path
        d={arcPath(R + 22, 102, 148)}
        fill="none"
        className="stroke-muted-foreground"
        strokeWidth={1}
        markerEnd="url(#cw-head)"
      />
      <text x={8} y={26} className="plot-text-xs fill-muted-foreground">
        toward the load
      </text>
      <text x={8} y={42} className="plot-text-xs fill-muted-foreground">
        counterclockwise
      </text>

      {/* The path ρ(d) takes from the load to the input. */}
      {loadMag > 0.005 ? (
        <path
          d={locusPath(rhoL, lengthWl, alphaPerWl)}
          fill="none"
          className="stroke-reflected"
          strokeWidth={1.6}
          strokeDasharray="5 4"
        />
      ) : null}

      {/* |1 + ρ|: the distance from −1, which sets |V| at the probe. */}
      {onProbeChange !== undefined && loadMag > 0.005 ? (
        <g>
          <line
            x1={CX - R}
            y1={CY}
            x2={toX(rhoProbe)}
            y2={toY(rhoProbe)}
            className="stroke-total"
            strokeWidth={1.2}
            strokeDasharray="2 3"
          />
          <circle cx={CX - R} cy={CY} r={3} className="fill-total" />
        </g>
      ) : null}

      {/* ρ_L as an arrow from the centre, with the handle at its tip. */}
      <line
        x1={CX}
        y1={CY}
        x2={toX(rhoL)}
        y2={toY(rhoL)}
        className="stroke-reflected"
        strokeWidth={2}
      />
      <circle cx={CX} cy={CY} r={2.5} className="fill-foreground" />

      {showInput && lengthWl > 0 && loadMag > 0.005 ? (
        <g>
          <rect
            x={toX(rhoE) - 5}
            y={toY(rhoE) - 5}
            width={10}
            height={10}
            className="fill-card stroke-total"
            strokeWidth={1.6}
          />
          {/* Where the input lands on the load, the load label covers both. */}
          {abs(complex(rhoE.re - rhoL.re, rhoE.im - rhoL.im)) < 0.03 ? null : (
            <text
              x={toX(rhoE) + (rhoE.re >= 0 ? -9 : 9)}
              y={toY(rhoE) + (rhoE.im >= 0 ? 20 : -10)}
              textAnchor={rhoE.re >= 0 ? 'end' : 'start'}
              className="plot-text-xs plot-halo fill-foreground"
            >
              ρ<Sub>e</Sub>, input
            </text>
          )}
        </g>
      ) : null}

      {onProbeChange !== undefined && loadMag > 0.005 ? (
        <circle
          cx={toX(rhoProbe)}
          cy={toY(rhoProbe)}
          r={7}
          className="fill-card stroke-cursor"
          strokeWidth={2.6}
        />
      ) : null}

      <circle
        cx={toX(rhoL)}
        cy={toY(rhoL)}
        r={onLoadChange !== undefined ? 7.5 : 5}
        className={
          onLoadChange !== undefined ? 'fill-cursor' : 'fill-reflected'
        }
      />
      <text
        x={toX(rhoL) + (rhoL.re >= 0 ? 11 : -11)}
        y={toY(rhoL) + (rhoL.im >= 0 ? -9 : 18)}
        textAnchor={rhoL.re >= 0 ? 'start' : 'end'}
        className="plot-text-sm plot-halo fill-reflected font-medium"
      >
        ρ<Sub>L</Sub>
        {showInput &&
        lengthWl > 0 &&
        abs(complex(rhoE.re - rhoL.re, rhoE.im - rhoL.im)) < 0.03 ? (
          <>
            {' = ρ'}
            <Sub>e</Sub>
          </>
        ) : null}
      </text>

      {overlay}
    </Plot>
  )
}

export { PolarPlane }
