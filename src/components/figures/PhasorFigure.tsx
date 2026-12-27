import { useState } from 'react'
import { SliderControl } from '@/components/controls.tsx'
import {
  clamp,
  linear,
  presetOr,
  svgPath,
} from '@/components/drill/figures/scale.ts'
import { CoveredReadouts } from '@/components/figures/CoveredReadouts.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import { Sub } from '@/components/figures/svg-text.tsx'
import type { DrillVisual } from '@/content/drill-types.ts'
import {
  admittanceFromScope,
  componentFromReactance,
  componentFromSusceptance,
} from '@/domain/circuits/phasors.ts'
import { div, ONE } from '@/domain/lines/complex.ts'
import { powerFactor } from '@/domain/lines/sinusoidal.ts'
import { num, siIn, useDrillSession } from '@/lib/drill-session.ts'

type Visual = Extract<DrillVisual, { kind: 'phasor-circuit' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
  readonly covered?: boolean
  readonly id?: string
  readonly number?: string
}

const W = 460
const PLANE_X = 40
const PLANE_W = 330

/**
 * The generator and load voltages of a divider, as arrows and as the two
 * scope traces. The tip of V_L stays inside the circle whose diameter is
 * V_g: on it the load is lossless, and outside it would have to give power.
 */
function PhasorFigure({
  visual,
  preset,
  focus,
  covered = false,
  id,
  number,
}: Props) {
  const { t, locale } = useDrillSession()
  const { vg, rg, frequencyHz, amplitude } = visual
  const periodNs = 1e9 / frequencyHz
  const [magnitude, setMagnitude] = useState(
    presetOr(preset, 'vMagnitude', visual.vMagnitude),
  )
  const [delayNs, setDelayNs] = useState(
    presetOr(preset, 'delayNs', visual.delayNs),
  )
  const n = (value: number, decimals: number) => num(value, decimals, locale)

  const angle = (-2 * Math.PI * delayNs) / periodNs
  const y = admittanceFromScope(vg, magnitude, delayNs / 1e9, frequencyHz, rg)
  const z = div(ONE, y)
  const k = powerFactor(amplitude)
  const power = Math.max(0, k * magnitude ** 2 * y.re)
  const available = (k * vg ** 2) / (4 * rg)
  const lossless = Math.abs(y.re) * rg < 1e-6
  const reactance = componentFromReactance(z.im, frequencyHz)
  const susceptance = componentFromSusceptance(y.im, frequencyHz)
  const part = (item: typeof reactance) =>
    `${item.kind} = ${siIn(item.value, item.kind === 'L' ? 'H' : 'F', locale, 3)}`

  /** A passive load keeps |V_L| ≤ V_g cosφ. */
  const place = (nextMagnitude: number, nextAngle: number) => {
    const phi = clamp(nextAngle, -1.45, 1.45)
    const size = clamp(nextMagnitude, vg * 0.03, vg * Math.cos(phi))
    setMagnitude(size)
    setDelayNs((-phi * periodNs) / (2 * Math.PI))
  }

  const scale = PLANE_W / vg
  const cy = 210
  const tip = {
    x: PLANE_X + scale * magnitude * Math.cos(angle),
    y: cy - scale * magnitude * Math.sin(angle),
  }
  const end = PLANE_X + PLANE_W
  const strong = (name: string) => (focus === name ? 3.6 : 2.6)

  const scopeH = 300
  const time = linear([-0.15, 1.35], [20, W - 12])
  const volt = linear([-vg, vg], [scopeH - 52, 34])
  const trace = (size: number, shift: number) =>
    svgPath(
      Array.from({ length: 121 }, (_, i) => {
        const at = -0.15 + (i / 120) * 1.5
        return [
          time(at),
          volt(size * Math.cos(2 * Math.PI * at + shift)),
        ] as const
      }),
    )
  // Mark the crest with room on both sides.
  const crest = delayNs / periodNs
  const crestBase = crest < -0.1 ? 1 : 0

  return (
    <FigureShell
      {...(id === undefined ? {} : { id })}
      {...(number === undefined ? {} : { number })}
      title={visual.title}
      readouts={
        <CoveredReadouts covered={covered}>
          <Readout
            label={t('Load voltage', 'Tensió a la càrrega')}
            value={
              <>
                V<sub>L</sub> = {n(magnitude, 2)}∠
                {n((angle * 180) / Math.PI, 1)}° V
              </>
            }
            detail={`τ = ${n(delayNs, 2)} ns, T = ${n(periodNs, 2)} ns`}
          />
          <Readout
            label={t('Load as a series pair', 'Càrrega en sèrie')}
            value={`Z = ${n(z.re, 1)} ${z.im < 0 ? '−' : '+'} j${n(Math.abs(z.im), 1)} Ω`}
            detail={
              Math.abs(z.im) < 0.05
                ? `R = ${n(z.re, 1)} Ω`
                : `R = ${n(z.re, 1)} Ω, ${part(reactance)}`
            }
          />
          <Readout
            label={t('Load as a parallel pair', 'Càrrega en paral·lel')}
            value={`Y = ${n(y.re * 1000, 2)} ${y.im < 0 ? '−' : '+'} j${n(Math.abs(y.im * 1000), 2)} mS`}
            detail={
              lossless
                ? part(susceptance)
                : Math.abs(y.im * rg) < 5e-4
                  ? `R = ${n(1 / y.re, 1)} Ω`
                  : `R = ${n(1 / y.re, 1)} Ω, ${part(susceptance)}`
            }
          />
          <Readout
            label={t('Power in the load', 'Potència a la càrrega')}
            value={siIn(power, 'W', locale)}
            detail={t(
              `${n((power / available) * 100, 1)} % of the available ${siIn(available, 'W', locale)}`,
              `${n((power / available) * 100, 1)} % de la disponible, ${siIn(available, 'W', locale)}`,
            )}
          />
        </CoveredReadouts>
      }
      controls={
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <SliderControl
            label={t(
              'Amplitude on the scope $|V_L|$',
              "Amplitud a l'oscil·loscopi $|V_L|$",
            )}
            value={magnitude}
            min={vg * 0.03}
            max={vg}
            step={vg / 1000}
            display={`${n(magnitude, 2)} V`}
            onChange={(value) => {
              place(Math.min(value, vg * Math.cos(angle)), angle)
            }}
          />
          <SliderControl
            label={t('Delay $\\tau$', 'Retard $\\tau$')}
            value={delayNs}
            min={-0.23 * periodNs}
            max={0.23 * periodNs}
            step={periodNs / 2000}
            display={`${n(delayNs, 2)} ns`}
            onChange={(value) => {
              place(magnitude, (-2 * Math.PI * value) / periodNs)
            }}
          />
        </div>
      }
    >
      <div className="@container">
        <div className="grid @[760px]:grid-cols-2">
          <div className="border-b border-border p-3 sm:p-4 @[760px]:border-b-0 @[760px]:border-r">
            <p className="mb-1 text-[13px] text-muted-foreground">
              {t(
                'Drag the tip of the load voltage.',
                'Arrossega la punta de la tensió de la càrrega.',
              )}
            </p>
            <div className="mx-auto max-w-[500px]">
              <Plot
                viewW={W}
                viewH={420}
                ariaLabel={t(
                  'Phasors of the generator, the load and the resistance between them',
                  'Fasors del generador, de la càrrega i de la resistència intermèdia',
                )}
                onPointer={(px, py) => {
                  const re = (px - PLANE_X) / scale
                  const im = (cy - py) / scale
                  place(Math.hypot(re, im), Math.atan2(im, Math.max(re, 1e-6)))
                }}
              >
                <defs>
                  {(
                    [
                      ['vg', 'fill-incident'],
                      ['vl', 'fill-total'],
                      ['vr', 'fill-hardware'],
                    ] as const
                  ).map(([name, fill]) => (
                    <marker
                      key={name}
                      id={`phasor-${name}`}
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto"
                    >
                      <path d="M0,0.5 L10,5 L0,9.5 z" className={fill} />
                    </marker>
                  ))}
                </defs>
                <circle
                  cx={PLANE_X + PLANE_W / 2}
                  cy={cy}
                  r={PLANE_W / 2}
                  className="fill-card stroke-hardware"
                  strokeDasharray="3 4"
                />
                <line
                  x1={PLANE_X}
                  x2={PLANE_X}
                  y1={cy - 175}
                  y2={cy + 175}
                  className="stroke-border"
                />
                <text
                  x={PLANE_X + PLANE_W / 2}
                  y={cy - PLANE_W / 2 - 14}
                  textAnchor="middle"
                  className="plot-text-xs fill-muted-foreground"
                >
                  {t(
                    'lossless loads, coils above',
                    'càrregues sense pèrdues, bobines a dalt',
                  )}
                </text>
                <text
                  x={PLANE_X + PLANE_W / 2}
                  y={cy + PLANE_W / 2 + 26}
                  textAnchor="middle"
                  className="plot-text-xs fill-muted-foreground"
                >
                  {t('capacitors below', 'condensadors a baix')}
                </text>
                <line
                  x1={PLANE_X}
                  y1={cy}
                  x2={end}
                  y2={cy}
                  className="stroke-incident"
                  strokeWidth={2.6}
                  markerEnd="url(#phasor-vg)"
                />
                <line
                  x1={tip.x}
                  y1={tip.y}
                  x2={end}
                  y2={cy}
                  className="stroke-hardware"
                  strokeWidth={2.2}
                  markerEnd="url(#phasor-vr)"
                />
                <line
                  x1={PLANE_X}
                  y1={cy}
                  x2={tip.x}
                  y2={tip.y}
                  className="stroke-total"
                  strokeWidth={strong('phasors')}
                  markerEnd="url(#phasor-vl)"
                />
                <circle cx={tip.x} cy={tip.y} r={8} className="fill-cursor" />
                <g className="plot-text-sm plot-halo font-medium">
                  <text
                    x={end + 10}
                    y={cy}
                    dy="0.35em"
                    className="fill-incident-ink"
                  >
                    V<Sub>g</Sub>
                  </text>
                  <text
                    x={PLANE_X + (tip.x - PLANE_X) * 0.5 - 6}
                    y={cy + (tip.y - cy) * 0.5 + (tip.y <= cy ? -14 : 28)}
                    textAnchor="end"
                    className="fill-foreground"
                  >
                    V<Sub>L</Sub>
                  </text>
                  <text
                    x={(tip.x + end) / 2 + 10}
                    y={(tip.y + cy) / 2 + (tip.y <= cy ? -10 : 24)}
                    className="fill-muted-foreground"
                  >
                    R<Sub>g</Sub>I
                  </text>
                </g>
              </Plot>
            </div>
          </div>
          <div className="flex flex-col justify-center p-3 sm:p-4">
            <p className="mb-1 text-[13px] text-muted-foreground">
              {t(
                'The same two voltages on the scope.',
                "Les mateixes dues tensions a l'oscil·loscopi.",
              )}
            </p>
            <Plot
              viewW={W}
              viewH={scopeH}
              ariaLabel={t(
                'Generator and load voltage against time',
                'Tensió del generador i de la càrrega en funció del temps',
              )}
            >
              <line
                x1={20}
                x2={W - 12}
                y1={volt(0)}
                y2={volt(0)}
                className="stroke-hardware"
              />
              <path
                d={trace(vg, 0)}
                fill="none"
                className="stroke-incident"
                strokeWidth={2.2}
              />
              <path
                d={trace(magnitude, angle)}
                fill="none"
                className="stroke-total"
                strokeWidth={strong('delay')}
              />
              <g strokeWidth={1.2}>
                <line
                  x1={time(crestBase)}
                  x2={time(crestBase)}
                  y1={volt(vg)}
                  y2={volt(vg) - 16}
                  className="stroke-incident"
                />
                <line
                  x1={time(crestBase + crest)}
                  x2={time(crestBase + crest)}
                  y1={volt(magnitude)}
                  y2={volt(vg) - 16}
                  className="stroke-cursor"
                />
                <line
                  x1={time(crestBase)}
                  x2={time(crestBase + crest)}
                  y1={volt(vg) - 12}
                  y2={volt(vg) - 12}
                  className="stroke-cursor"
                  strokeWidth={2.4}
                />
              </g>
              <text
                x={Math.max(time(crestBase), time(crestBase + crest)) + 8}
                y={volt(vg) - 6}
                className="plot-text-sm fill-cursor font-medium"
              >
                τ
              </text>
              <path
                d={`M${String(time(0))},${String(scopeH - 38)}H${String(time(1))}M${String(time(0))},${String(scopeH - 44)}v12M${String(time(1))},${String(scopeH - 44)}v12`}
                className="stroke-hardware"
              />
              <text
                x={time(0.5)}
                y={scopeH - 14}
                textAnchor="middle"
                className="plot-text-xs fill-muted-foreground"
              >
                {t('one period T', 'un període T')}
              </text>
            </Plot>
          </div>
        </div>
      </div>
    </FigureShell>
  )
}

export { PhasorFigure }
