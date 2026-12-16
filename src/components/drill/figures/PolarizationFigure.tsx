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
import { useNarrow } from '@/lib/use-narrow.ts'
import { linear, presetOr, svgPath } from '@/components/drill/figures/scale.ts'

type Visual = Extract<DrillVisual, { kind: 'polarization' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
}

const RAD = Math.PI / 180

function PolarizationFigure({ visual, preset, focus }: Props) {
  const { t, locale } = useDrillSession()
  const narrow = useNarrow()
  const [alpha, setAlpha] = useState(
    presetOr(preset, 'alphaDeg', visual.alphaDeg),
  )
  const cp = polarizationCoefficient(alpha)
  const volts = detectorVoltage(visual.vMaxMv, cp, visual.kappaMvPerDb)
  const valid = detectorInRange(volts)
  const dim = (key: string) => (focus === undefined || focus === key ? 1 : 0.4)

  const viewW = narrow ? 420 : 640
  const viewH = narrow ? 400 : 330
  // Panel 1: projection.
  const pcx = narrow ? 110 : 104
  const pcy = narrow ? 140 : 140
  const len = 90
  const ux = Math.sin(alpha * RAD)
  const uy = -Math.cos(alpha * RAD)
  const proj = Math.cos(alpha * RAD) * len
  const footX = pcx + ux * proj
  const footY = pcy + uy * proj
  // Panel 2: curve.
  const cLeft = narrow ? 250 : 236
  const cRight = narrow ? 400 : 420
  const cTop = narrow ? 40 : 40
  const cBottom = narrow ? 210 : 250
  const cx = linear([-90, 90], [cLeft, cRight])
  const cy = linear([0, 1], [cBottom, cTop])
  const curve = svgPath(
    Array.from({ length: 181 }, (_, i) => [
      cx(i - 90),
      cy(polarizationCoefficient(i - 90)),
    ]),
  )
  // Panel 3: detector scale, horizontal on narrow and vertical on wide.
  const vLo = 800
  const vHi = 2000
  const dLeft = narrow ? 40 : 540
  const dTop = narrow ? 330 : 40
  const dLen = narrow ? 340 : 230
  const pos = linear(
    [vLo, vHi],
    narrow ? [dLeft, dLeft + dLen] : [dTop + dLen, dTop],
  )
  const shown = Math.max(vLo, Math.min(vHi, volts))
  const along = (v: number) =>
    narrow ? { x: pos(v), y: dTop } : { x: dLeft, y: pos(v) }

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
                : t(
                    'below 0.9 V the conversion no longer holds',
                    'per sota de 0,9 V: la conversió ja no val',
                  )
            }
          />
        </>
      }
      controls={
        <SliderControl
          label={t(
            'Rotation $\\alpha$ between the antennas',
            'Rotació $\\alpha$ entre les antenes',
          )}
          value={alpha}
          min={-90}
          max={90}
          step={0.1}
          display={`${num(alpha, 1, locale)}°`}
          onChange={setAlpha}
        />
      }
    >
      <Plot viewW={viewW} viewH={viewH} ariaLabel={visual.title}>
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
            x={pcx - 10}
            y={pcy - len + 4}
            textAnchor="end"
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
            x={pcx + ux * (len + 24)}
            y={pcy + uy * (len + 24) - 6}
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
            x={footX + 10}
            y={footY + 14}
            className="plot-halo plot-text-xs font-mono font-semibold"
            fill="var(--total)"
          >
            E cos α
          </text>
          <text
            x={pcx + 6}
            y={pcy - 22}
            textAnchor="end"
            className="plot-halo plot-text-xs font-mono"
            fill="var(--foreground)"
          >
            α
          </text>
          <text
            x={narrow ? 8 : pcx}
            y={pcy + len + 28}
            textAnchor={narrow ? 'start' : 'middle'}
            className="plot-text-xs font-mono"
            fill="var(--muted-foreground)"
          >
            {t('seen along the link', "vist al llarg de l'enllaç")}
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
          {(narrow ? [-90, 0, 90] : [-90, -60, -30, 0, 30, 60, 90]).map((a) => (
            <text
              key={a}
              x={cx(a)}
              y={cBottom + 16}
              textAnchor="middle"
              className="plot-text-xs font-mono"
              fill="var(--muted-foreground)"
            >
              {a}
            </text>
          ))}
          <text
            x={(cLeft + cRight) / 2}
            y={cBottom + 32}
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
          {(() => {
            const a = along(DETECTOR_RANGE_MV.min)
            const b = along(DETECTOR_RANGE_MV.max)
            return narrow ? (
              <rect
                x={a.x}
                y={dTop - 10}
                width={b.x - a.x}
                height={20}
                fill="var(--reflected)"
                fillOpacity={focus === 'range' ? 0.25 : 0.12}
              />
            ) : (
              <rect
                x={dLeft - 10}
                y={b.y}
                width={20}
                height={a.y - b.y}
                fill="var(--reflected)"
                fillOpacity={focus === 'range' ? 0.25 : 0.12}
              />
            )
          })()}
          {narrow ? (
            <line
              x1={dLeft}
              x2={dLeft + dLen}
              y1={dTop}
              y2={dTop}
              stroke="var(--hardware)"
              strokeWidth={1.5}
            />
          ) : (
            <line
              x1={dLeft}
              x2={dLeft}
              y1={dTop}
              y2={dTop + dLen}
              stroke="var(--hardware)"
              strokeWidth={1.5}
            />
          )}
          {[900, 1200, 1500, 1900].map((v) => {
            const p = along(v)
            return (
              <text
                key={v}
                x={narrow ? p.x : p.x - 16}
                y={narrow ? p.y + 26 : p.y + 4}
                textAnchor={narrow ? 'middle' : 'end'}
                className="plot-text-xs font-mono"
                fill="var(--muted-foreground)"
              >
                {num(v / 1000, 1, locale)} V
              </text>
            )
          })}
          {(() => {
            const p = along(visual.vMaxMv)
            return (
              <text
                x={narrow ? p.x : p.x + 16}
                y={narrow ? p.y - 16 : p.y + 4}
                textAnchor={narrow ? 'middle' : 'start'}
                className="plot-halo plot-text-xs font-mono"
                fill="var(--incident-ink)"
              >
                {t('V_max', 'V_màx')}
              </text>
            )
          })()}
          {(() => {
            const p = along(shown)
            return (
              <g>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={6}
                  fill={valid ? 'var(--cursor)' : 'var(--card)'}
                  stroke="var(--cursor)"
                  strokeWidth={2.2}
                />
                <text
                  x={narrow ? p.x : p.x + 16}
                  y={
                    narrow
                      ? p.y + 44
                      : Math.abs(p.y - along(visual.vMaxMv).y) < 20
                        ? p.y + 22
                        : p.y + 4
                  }
                  textAnchor={narrow ? 'middle' : 'start'}
                  className="plot-halo plot-text-xs font-mono font-semibold"
                  fill="var(--cursor)"
                >
                  {valid
                    ? `${num(volts, 1, locale)} mV`
                    : t('< 0.9 V', '< 0,9 V')}
                </text>
              </g>
            )
          })()}
          <text
            x={narrow ? dLeft : dLeft}
            y={narrow ? dTop - 22 : dTop - 16}
            textAnchor={narrow ? 'start' : 'middle'}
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
    </FigureShell>
  )
}

export { PolarizationFigure }
