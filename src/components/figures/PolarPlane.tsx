import { useRef } from 'react'
import type { ReactNode } from 'react'
import { Plot } from '@/components/figures/Plot.tsx'
import {
  clampDragRho,
  PLANE,
  planePoint,
} from '@/components/figures/polar-geometry.ts'
import { Sub } from '@/components/figures/svg-text.tsx'
import { abs, arg, complex, type Complex } from '@/domain/lines/complex.ts'
import { reflectionAt } from '@/domain/lines/sinusoidal.ts'
import { useLocale } from '@/lib/locale-context.ts'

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
  /** Extra drawing under the axes and the data. */
  readonly underlay?: ReactNode
  readonly ariaLabel?: string
  readonly words?: PlaneWords
}

/** The four words printed around the plane. */
type PlaneWords = {
  readonly generator: string
  readonly clockwise: string
  readonly load: string
  readonly counterclockwise: string
}

const ENGLISH: PlaneWords = {
  generator: 'Generator',
  clockwise: 'Clockwise',
  load: 'Load',
  counterclockwise: 'Counterclockwise',
}

const CATALAN: PlaneWords = {
  generator: 'Generador',
  clockwise: 'Sentit horari',
  load: 'Càrrega',
  counterclockwise: 'Antihorari',
}

/** Polyline through ρ(d) from the load to d = ℓ. */
function locusPath(rhoL: Complex, lengthWl: number, alphaPerWl: number) {
  // A second pass over a lossless circle would fill in its dashes.
  const extent = alphaPerWl === 0 ? Math.min(lengthWl, 0.5) : lengthWl
  const steps = Math.max(24, Math.ceil(extent * 360))
  const points: Array<string> = []
  for (let index = 0; index <= steps; index += 1) {
    const rho = reflectionAt(rhoL, (extent * index) / steps, alphaPerWl)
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
  underlay,
  ariaLabel,
  words,
}: PolarPlaneProps) {
  const { locale, t } = useLocale()
  const resolvedAriaLabel =
    ariaLabel ??
    t(
      'Polar plane of the reflection coefficient',
      'Pla polar del coeficient de reflexió',
    )
  const resolvedWords = words ?? (locale === 'en' ? ENGLISH : CATALAN)
  const drag = useRef<{ target: 'load' | 'probe'; angle: number } | null>(null)
  const rhoProbe = reflectionAt(rhoL, probeWl, alphaPerWl)
  const rhoE = reflectionAt(rhoL, lengthWl, alphaPerWl)
  const loadMag = abs(rhoL)

  const handlePointer = (x: number, y: number, phase: 'start' | 'move') => {
    const point = complex((x - CX) / R, -(y - CY) / R)
    const angle = arg(point)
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
      onLoadChange(clampDragRho(point))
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
      ariaLabel={resolvedAriaLabel}
      {...(interactive ? { onPointer: handlePointer } : {})}
    >
      <circle cx={CX} cy={CY} r={R} className="fill-card" />
      {alphaPerWl === 0 && loadMag > 0.005 && (
        <circle
          cx={CX}
          cy={CY}
          r={R * loadMag}
          className="fill-reflected/[0.065]"
        />
      )}
      {underlay}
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
        x={CX + R}
        y={CY + R}
        textAnchor="middle"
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

      <g className="plot-text-sm fill-foreground font-medium">
        <text x={CX + R + 14} y={CY - 5}>
          +1
        </text>
        <text x={CX + R + 14} y={CY + 20} className="fill-muted-foreground">
          0°
        </text>
        <text x={CX - R - 14} y={CY - 5} textAnchor="end">
          −1
        </text>
        <text
          x={CX - R - 14}
          y={CY + 20}
          textAnchor="end"
          className="fill-muted-foreground"
        >
          180°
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
        y={22}
        textAnchor="end"
        className="plot-text-xs fill-foreground"
      >
        {resolvedWords.generator}
      </text>
      <text
        x={W - 8}
        y={47}
        textAnchor="end"
        className="plot-text-xs fill-muted-foreground"
      >
        {resolvedWords.clockwise}
      </text>
      <path
        d={arcPath(R + 22, 102, 148)}
        fill="none"
        className="stroke-muted-foreground"
        strokeWidth={1}
        markerEnd="url(#cw-head)"
      />
      <text x={8} y={22} className="plot-text-xs fill-muted-foreground">
        {resolvedWords.load}
      </text>
      <text x={8} y={47} className="plot-text-xs fill-muted-foreground">
        {resolvedWords.counterclockwise}
      </text>

      {/* The path ρ(d) takes from the load to the input. */}
      {loadMag > 0.005 ? (
        <path
          d={locusPath(rhoL, lengthWl, alphaPerWl)}
          fill="none"
          className="stroke-reflected"
          strokeWidth={2.2}
          strokeDasharray="6 4"
        />
      ) : null}

      {/* |1 + ρ|: the distance from −1, which sets |V| at the probe. */}
      {onProbeChange !== undefined && loadMag > 0.005 ? (
        <g>
          <path
            d={`M${CX - R},${CY} H${CX} L${toX(rhoProbe)},${toY(rhoProbe)}Z`}
            className="fill-incident/10"
          />
          <line
            x1={CX - R}
            y1={CY}
            x2={CX}
            y2={CY}
            className="stroke-incident"
            strokeWidth={2.4}
          />
          <line
            x1={CX}
            y1={CY}
            x2={toX(rhoProbe)}
            y2={toY(rhoProbe)}
            className="stroke-reflected"
            strokeDasharray="6 4"
            strokeWidth={2.4}
          />
          <line
            x1={CX - R}
            y1={CY}
            x2={toX(rhoProbe)}
            y2={toY(rhoProbe)}
            className="stroke-total"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeDasharray="1 6"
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
        className="stroke-reflected/60"
        strokeWidth={1.4}
      />
      <circle cx={CX} cy={CY} r={2.5} className="fill-foreground" />

      {showInput && lengthWl > 0 && loadMag > 0.005 ? (
        <g>
          <rect
            x={toX(rhoE) - 6}
            y={toY(rhoE) - 6}
            width={12}
            height={12}
            className="fill-card stroke-total"
            strokeWidth={1.6}
          />
          {/* Where the input lands on the load, the load label covers both. */}
          {abs(complex(rhoE.re - rhoL.re, rhoE.im - rhoL.im)) < 0.03 ? null : (
            <text
              x={toX(rhoE) + (rhoE.re >= 0 ? -9 : 9)}
              y={toY(rhoE) + (rhoE.im >= 0 ? -10 : 20)}
              textAnchor={rhoE.re >= 0 ? 'end' : 'start'}
              className="plot-text-xs plot-halo fill-foreground"
            >
              ρ<Sub>e</Sub>
            </text>
          )}
        </g>
      ) : null}

      {onProbeChange !== undefined && loadMag > 0.005 ? (
        <circle
          cx={toX(rhoProbe)}
          cy={toY(rhoProbe)}
          r={10}
          className={
            abs(complex(rhoE.re - rhoProbe.re, rhoE.im - rhoProbe.im)) < 0.06
              ? 'fill-none stroke-cursor'
              : 'fill-card stroke-cursor'
          }
          strokeWidth={2.6}
        />
      ) : null}

      <circle
        cx={toX(rhoL)}
        cy={toY(rhoL)}
        r={onLoadChange !== undefined ? 7 : 5}
        className={
          onLoadChange !== undefined ? 'fill-cursor' : 'fill-reflected'
        }
      />
      <text
        x={toX(rhoL) + (rhoL.re >= 0 ? -12 : 12)}
        y={
          toY(rhoL) +
          (Math.abs(rhoL.im) > 0.72
            ? rhoL.im > 0
              ? 22
              : -15
            : rhoL.im >= 0
              ? -15
              : 34)
        }
        textAnchor={rhoL.re >= 0 ? 'end' : 'start'}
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
