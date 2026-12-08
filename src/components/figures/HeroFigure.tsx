import { useEffect, useMemo, useState } from 'react'
import { Segmented } from '@/components/controls.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import { abs, complex } from '@/domain/lines/complex.ts'
import {
  envelope,
  instantaneous,
  solveLine,
} from '@/domain/lines/sinusoidal.ts'
import { fixed, sig } from '@/lib/format.ts'
import { useNarrow } from '@/lib/use-narrow.ts'

const H = 300
const X0 = 70
const CY = 150
const AMP = 62

type Antenna = 'dipole' | 'folded'

const ANTENNA_OHMS: Readonly<Record<Antenna, number>> = {
  dipole: 73,
  folded: 292,
}

function usePrefersReducedMotion() {
  const [reduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  return reduced
}

/**
 * A 300 Ω twin-lead feeding an antenna. The half-wave dipole (73 Ω) sends
 * part of the wave back; the folded dipole (about 4 × 73 = 292 Ω) takes
 * almost all of it and radiates it.
 */
function HeroFigure() {
  const reduced = usePrefersReducedMotion()
  const narrow = useNarrow()
  const W = narrow ? 600 : 1000
  const X1 = narrow ? 380 : 640
  const LENGTH_WL = narrow ? 1.25 : 2.25
  const [antenna, setAntenna] = useState<Antenna>('dipole')
  const [playing, setPlaying] = useState(!reduced)
  const [omegaT, setOmegaT] = useState(0.6)

  useEffect(() => {
    if (!playing) {
      return
    }
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      setOmegaT((phase) => phase + ((now - last) / 2200) * 2 * Math.PI)
      last = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [playing])

  const solution = useMemo(
    () =>
      solveLine({
        z0: 300,
        zLoad: complex(ANTENNA_OHMS[antenna]),
        lengthWl: LENGTH_WL,
        alphaPerWl: 0,
        vg: complex(2),
        zg: complex(300),
        amplitude: 'rms',
      }),
    [antenna, LENGTH_WL],
  )
  const points = useMemo(() => envelope(solution, 540), [solution])
  const rho = abs(solution.rhoL)
  const radiated = 1 - rho * rho
  const scale = AMP / Math.max(...points.map((p) => abs(p.v)))
  const xOf = (dWl: number) => X1 - ((X1 - X0) * dWl) / LENGTH_WL

  const band = (sign: 1 | -1) =>
    points
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'}${xOf(p.dWl).toFixed(1)},${(CY - sign * scale * abs(p.v)).toFixed(1)}`,
      )
      .join('')
  const upper = band(1)
  const lowerReversed = [...points]
    .reverse()
    .map(
      (p) => `L${xOf(p.dWl).toFixed(1)},${(CY + scale * abs(p.v)).toFixed(1)}`,
    )
    .join('')
  const wave = points
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'}${xOf(p.dWl).toFixed(1)},${(CY - scale * instantaneous(p.v, omegaT)).toFixed(1)}`,
    )
    .join('')

  // Wavefronts leave the antenna once per period; their strength is the
  // fraction of the incident power that was not reflected.
  const spacing = 64
  const drift = (((omegaT / (2 * Math.PI)) % 1) + 1) % 1
  const fronts = Array.from(
    { length: narrow ? 3 : 5 },
    (_, k) => 30 + (k + drift) * spacing,
  )

  return (
    <FigureShell
      title="What happens at the end of the line?"
      aside={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Antenna at the end of the line"
            value={antenna}
            options={[
              { value: 'dipole', label: '73 Ω dipole' },
              { value: 'folded', label: '292 Ω folded dipole' },
            ]}
            onChange={setAntenna}
          />
          <button
            type="button"
            aria-pressed={playing}
            onClick={() => {
              setPlaying((value) => !value)
            }}
            className="rounded-md border border-border-strong px-3 py-1.5 text-[13px] text-foreground hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {playing ? 'Pause' : 'Play'}
          </button>
        </div>
      }
      readouts={
        <>
          <Readout
            label="Reflection at the antenna"
            value={<>|ρ| = {fixed(rho, 3)}</>}
            detail={
              <>
                |({ANTENNA_OHMS[antenna]} − 300)/({ANTENNA_OHMS[antenna]} +
                300)|
              </>
            }
          />
          <Readout
            label="Standing-wave ratio"
            value={<>ROE = {sig(solution.vswrLoad, 3)}</>}
            detail={<>|V|max / |V|min along the line</>}
          />
          <Readout
            label="Power radiated"
            value={<>{fixed(radiated * 100, 1)} % of P⁺</>}
            detail={<>{fixed(rho * rho * 100, 1)} % reflected back, |ρ|²</>}
          />
        </>
      }
    >
      <div className="px-2 py-3 sm:px-4">
        <Plot
          viewW={W}
          viewH={H}
          ariaLabel={`A 300 ohm line feeding a ${String(ANTENNA_OHMS[antenna])} ohm antenna. ${fixed(radiated * 100, 1)} percent of the incident power is radiated.`}
        >
          {/* Conductors. */}
          <line
            x1={X0}
            x2={X1}
            y1={CY - AMP - 16}
            y2={CY - AMP - 16}
            className="stroke-hardware"
            strokeWidth={2}
          />
          <line
            x1={X0}
            x2={X1}
            y1={CY + AMP + 16}
            y2={CY + AMP + 16}
            className="stroke-hardware"
            strokeWidth={2}
          />
          <circle
            cx={X0 - 22}
            cy={CY}
            r={14}
            className="fill-card stroke-foreground"
            strokeWidth={1.4}
          />
          <path
            d={`M${X0 - 31},${CY} q4.5,-8 9,0 t9,0`}
            fill="none"
            className="stroke-foreground"
            strokeWidth={1.4}
          />
          <line
            x1={X0 - 22}
            x2={X0 - 22}
            y1={CY - 14}
            y2={CY - AMP - 16}
            className="stroke-hardware"
            strokeWidth={2}
          />
          <line
            x1={X0 - 22}
            x2={X0 - 22}
            y1={CY + 14}
            y2={CY + AMP + 16}
            className="stroke-hardware"
            strokeWidth={2}
          />
          <line
            x1={X0 - 22}
            x2={X0}
            y1={CY - AMP - 16}
            y2={CY - AMP - 16}
            className="stroke-hardware"
            strokeWidth={2}
          />
          <line
            x1={X0 - 22}
            x2={X0}
            y1={CY + AMP + 16}
            y2={CY + AMP + 16}
            className="stroke-hardware"
            strokeWidth={2}
          />

          {/* Envelope band and the wave inside it. */}
          <path d={`${upper}${lowerReversed}Z`} className="fill-total/[0.06]" />
          <path
            d={upper}
            fill="none"
            className="stroke-total/50"
            strokeWidth={1}
          />
          <path
            d={band(-1)}
            fill="none"
            className="stroke-total/50"
            strokeWidth={1}
          />
          <path d={wave} fill="none" className="stroke-total" strokeWidth={2} />

          {/* The antenna: two arms fed at the gap. */}
          <line
            x1={X1}
            x2={X1 + 26}
            y1={CY - AMP - 16}
            y2={CY - AMP - 16}
            className="stroke-hardware"
            strokeWidth={2}
          />
          <line
            x1={X1}
            x2={X1 + 26}
            y1={CY + AMP + 16}
            y2={CY + AMP + 16}
            className="stroke-hardware"
            strokeWidth={2}
          />
          <line
            x1={X1 + 26}
            x2={X1 + 26}
            y1={CY - AMP - 16}
            y2={18}
            className="stroke-foreground"
            strokeWidth={4}
          />
          <line
            x1={X1 + 26}
            x2={X1 + 26}
            y1={CY + AMP + 16}
            y2={H - 18}
            className="stroke-foreground"
            strokeWidth={4}
          />
          {antenna === 'folded' ? (
            <path
              d={`M${X1 + 26},18 h14 V${H - 18} h-14`}
              fill="none"
              className="stroke-foreground"
              strokeWidth={4}
            />
          ) : null}

          {/* Wavefronts leaving the antenna. */}
          {fronts.map((r) => (
            <path
              key={r.toFixed(3)}
              d={`M${X1 + 40 + r * 0.5},${CY - r * 1.3} Q${X1 + 40 + r * 1.25},${CY} ${X1 + 40 + r * 0.5},${CY + r * 1.3}`}
              fill="none"
              className="stroke-incident"
              strokeWidth={2.2}
              opacity={
                radiated * Math.max(0, 1 - r / ((narrow ? 3.2 : 5.2) * spacing))
              }
            />
          ))}

          <text
            x={(X0 + X1) / 2}
            y={H - 8}
            textAnchor="middle"
            className="plot-text-xs fill-muted-foreground"
          >
            300 Ω twin-lead, {LENGTH_WL}λ
          </text>
          <text
            x={X0}
            y={CY - AMP - 26}
            className="plot-text-xs fill-muted-foreground"
          >
            generator, matched to the line
          </text>
          <text
            x={X1 + 14}
            y={22}
            textAnchor="end"
            className="plot-text-xs plot-halo fill-foreground"
          >
            {antenna === 'folded'
              ? '292 Ω folded dipole'
              : '73 Ω half-wave dipole'}
          </text>
        </Plot>
      </div>
    </FigureShell>
  )
}

export { HeroFigure }
