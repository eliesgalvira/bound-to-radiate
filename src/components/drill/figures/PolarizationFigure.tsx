import { useState } from 'react'
import { SliderControl } from '@/components/controls.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import type { DrillVisual } from '@/content/drill-types.ts'
import { toDb } from '@/domain/antennas/decibels.ts'
import {
  DETECTOR_RANGE_MV,
  detectorInRange,
  detectorVoltage,
  polarizationCoefficient,
} from '@/domain/antennas/polarization.ts'
import { dbIn, num, useDrillSession } from '@/lib/drill-session.ts'
import {
  clamp,
  linear,
  presetOr,
  svgPath,
} from '@/components/drill/figures/scale.ts'

type Visual = Extract<DrillVisual, { kind: 'polarization' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
}

const RAD = Math.PI / 180

function PolarizationFigure({ visual, preset, focus }: Props) {
  const { t, locale } = useDrillSession()
  const [alpha, setAlpha] = useState(
    presetOr(preset, 'alphaDeg', visual.alphaDeg),
  )
  const cp = polarizationCoefficient(alpha)
  const volts = detectorVoltage(visual.vMaxMv, cp, visual.kappaMvPerDb)
  const valid = detectorInRange(volts)
  const dim = (key: string) => (focus === undefined || focus === key ? 1 : 0.4)

  // One stacked layout. It fits a phone and half of a wide page alike.
  const viewW = 420
  const viewH = 400
  // Panel 1: projection.
  const pcx = 96
  const pcy = 140
  const len = 66
  const ux = Math.sin(alpha * RAD)
  const uy = -Math.cos(alpha * RAD)
  const proj = Math.cos(alpha * RAD) * len
  const footX = pcx + ux * proj
  const footY = pcy + uy * proj
  // Past 60° the top end of the receiver line runs into the angle mark.
  const end = Math.abs(alpha) > 60 ? -1 : 1
  // Panel 2: curve.
  const cLeft = 250
  const cRight = 400
  const cTop = 40
  const cBottom = 210
  const cx = linear([-90, 90], [cLeft, cRight])
  const cy = linear([0, 1], [cBottom, cTop])
  const curve = svgPath(
    Array.from({ length: 181 }, (_, i) => [
      cx(i - 90),
      cy(polarizationCoefficient(i - 90)),
    ]),
  )
  // Panel 3: detector scale, under the other two.
  const vLo = 800
  const vHi = 2000
  const dLeft = 40
  const dTop = 330
  const dLen = 340
  const pos = linear([vLo, vHi], [dLeft, dLeft + dLen])
  const shown = Math.max(vLo, Math.min(vHi, volts))

  return (
    <FigureShell
      title={visual.title}
      readouts={
        <>
          <Readout label="α" value={`${num(alpha, 1, locale)}°`} />
          <Readout
            label="C_p = cos²α"
            value={num(cp, 4, locale)}
            detail={`10 log C_p = ${dbIn(toDb(cp), 3, locale)}`}
          />
          <Readout
            label={t('Detector reading', 'Lectura del detector')}
            value={
              valid
                ? `${num(volts, 1, locale)} mV`
                : t('out of range', 'fora de marge')
            }
            detail={
              valid
                ? `V_max = ${num(visual.vMaxMv, 0, locale)} mV, κ = ${num(visual.kappaMvPerDb, 1, locale)} mV/dB`
                : t('below 0.9 V linear range', 'per sota de 0,9 V')
            }
          />
        </>
      }
      controls={
        <SliderControl
          label={t('Polarization angle $\\alpha$', 'Angle $\\alpha$')}
          value={alpha}
          min={-90}
          max={90}
          step={0.1}
          display={`${num(alpha, 1, locale)}°`}
          onChange={setAlpha}
        />
      }
    >
      <div className="mx-auto max-w-[560px]">
        <Plot
          viewW={viewW}
          viewH={viewH}
          ariaLabel={t(
            'Linear polarization projection, cos²α curve, and detector voltage',
            'Projecció de polarització lineal, corba cos²α i tensió del detector',
          )}
        >
          <g opacity={dim('projection') === 1 || focus === 'aligned' ? 1 : 0.4}>
            <line
              x1={pcx}
              y1={pcy + len}
              x2={pcx}
              y2={pcy - len}
              stroke="var(--incident)"
              strokeWidth={focus === 'aligned' ? 3 : 2}
            />
            <polygon
              points={`${pcx - 6},${pcy - len + 10} ${pcx + 6},${pcy - len + 10} ${pcx},${pcy - len}`}
              fill="var(--incident)"
            />
            <text
              x={alpha < 0 ? pcx + 10 : pcx - 10}
              y={pcy - len + 4}
              textAnchor={alpha < 0 ? 'start' : 'end'}
              className="plot-text-sm font-mono font-semibold"
              fill="var(--incident-ink)"
            >
              E
            </text>
            <line
              x1={pcx - ux * (len + 20)}
              y1={pcy - uy * (len + 20)}
              x2={pcx + ux * (len + 20)}
              y2={pcy + uy * (len + 20)}
              stroke="var(--reflected)"
              strokeWidth={1.4}
              strokeDasharray="6 4"
            />
            <text
              x={clamp(pcx + end * ux * (len + 24), 46, cLeft - 84)}
              y={pcy + end * uy * (len + 24) + (end > 0 ? -6 : 18)}
              textAnchor="middle"
              className="plot-halo plot-text-xs font-mono"
              fill="var(--reflected)"
            >
              {t('receiver', 'receptora')}
            </text>
            <line
              x1={pcx}
              y1={pcy}
              x2={footX}
              y2={footY}
              stroke="var(--total)"
              strokeWidth={focus === 'projection' ? 5 : 4}
            />
            <line
              x1={pcx}
              y1={pcy - len}
              x2={footX}
              y2={footY}
              stroke="var(--hardware)"
              strokeDasharray="3 3"
            />
            <text
              x={alpha < 0 ? pcx - 10 : footX + 10}
              y={alpha < 0 ? pcy + 26 : footY + 14}
              textAnchor={alpha < 0 ? 'end' : 'start'}
              className="plot-halo plot-text-xs font-mono font-semibold"
              fill="var(--total)"
            >
              E cos α
            </text>
            <text
              x={pcx + Math.sin((alpha * RAD) / 2) * 36}
              y={pcy - Math.cos((alpha * RAD) / 2) * 36 + 4}
              textAnchor="middle"
              className="plot-halo plot-text-xs font-mono"
              fill="var(--foreground)"
            >
              α
            </text>
            <text
              x={8}
              y={pcy + len + 28}
              textAnchor="start"
              className="plot-text-xs font-mono"
              fill="var(--muted-foreground)"
            >
              {t('seen end on', 'vist de front')}
            </text>
          </g>

          <g opacity={dim('curve')}>
            {[0, 0.25, 0.5, 0.75, 1].map((v) => (
              <g key={v}>
                <line
                  x1={cLeft}
                  x2={cRight}
                  y1={cy(v)}
                  y2={cy(v)}
                  stroke="var(--border)"
                />
                <text
                  x={cLeft - 6}
                  y={cy(v) + 4}
                  textAnchor="end"
                  className="plot-text-xs font-mono"
                  fill="var(--muted-foreground)"
                >
                  {num(v, 2, locale)}
                </text>
              </g>
            ))}
            {[-90, 0, 90].map((a) => (
              <text
                key={a}
                x={cx(a)}
                y={cBottom + 22}
                textAnchor="middle"
                className="plot-text-xs font-mono"
                fill="var(--muted-foreground)"
              >
                {a}
              </text>
            ))}
            <text
              x={(cLeft + cRight) / 2}
              y={cBottom + 40}
              textAnchor="middle"
              className="plot-text-xs font-mono"
              fill="var(--muted-foreground)"
            >
              α (°)
            </text>
            <text
              x={cLeft}
              y={cTop - 14}
              className="plot-text-xs font-mono"
              fill="var(--muted-foreground)"
            >
              {t('C_p = P/P_max', 'C_p = P/P_màx')}
            </text>
            <path d={curve} fill="none" stroke="var(--total)" strokeWidth={2} />
            <circle
              cx={cx(alpha)}
              cy={cy(cp)}
              r={6}
              fill="var(--card)"
              stroke="var(--cursor)"
              strokeWidth={2.4}
            />
          </g>

          <g
            opacity={
              focus === undefined ||
              focus === 'detector' ||
              focus === 'range' ||
              focus === 'aligned'
                ? 1
                : 0.4
            }
          >
            <rect
              x={pos(DETECTOR_RANGE_MV.min)}
              y={dTop - 10}
              width={pos(DETECTOR_RANGE_MV.max) - pos(DETECTOR_RANGE_MV.min)}
              height={20}
              fill="var(--reflected)"
              fillOpacity={focus === 'range' ? 0.25 : 0.12}
            />
            <line
              x1={dLeft}
              x2={dLeft + dLen}
              y1={dTop}
              y2={dTop}
              stroke="var(--hardware)"
              strokeWidth={1.5}
            />
            {[900, 1200, 1500, 1900].map((v) => (
              <text
                key={v}
                x={pos(v)}
                y={dTop + 26}
                textAnchor="middle"
                className="plot-text-xs font-mono"
                fill="var(--muted-foreground)"
              >
                {num(v / 1000, 1, locale)} V
              </text>
            ))}
            <text
              x={pos(visual.vMaxMv)}
              y={dTop - 16}
              textAnchor="middle"
              className="plot-halo plot-text-xs font-mono"
              fill="var(--incident-ink)"
            >
              {t('V_max', 'V_màx')}
            </text>
            <circle
              cx={pos(shown)}
              cy={dTop}
              r={6}
              fill={valid ? 'var(--cursor)' : 'var(--card)'}
              stroke="var(--cursor)"
              strokeWidth={2.2}
            />
            <text
              x={pos(shown)}
              y={dTop + 48}
              textAnchor="middle"
              className="plot-halo plot-text-xs font-mono font-semibold"
              fill="var(--cursor)"
            >
              {valid ? `${num(volts, 1, locale)} mV` : t('< 0.9 V', '< 0,9 V')}
            </text>
            <text
              x={dLeft}
              y={dTop - 22}
              textAnchor="start"
              className="plot-text-xs font-mono"
              fill="var(--muted-foreground)"
            >
              {t(
                `detector: ${num(visual.kappaMvPerDb, 1, locale)} mV/dB`,
                `detector: ${num(visual.kappaMvPerDb, 1, locale)} mV/dB`,
              )}
            </text>
          </g>
        </Plot>
      </div>
    </FigureShell>
  )
}

export { PolarizationFigure }
