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
import { abs, argDeg, type Complex } from '@/domain/lines/complex.ts'
import {
  impedanceFromReflection,
  reflectionAt,
} from '@/domain/lines/sinusoidal.ts'
import {
  cutoff,
  powerFromField,
  propagation,
  reflectionFromMinimum,
} from '@/domain/waveguides/rectangular.ts'
import { num, siIn, useDrillSession } from '@/lib/drill-session.ts'
import { useNarrow } from '@/lib/use-narrow.ts'

type Visual = Extract<DrillVisual, { kind: 'slotted-line' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
  readonly covered?: boolean
  readonly id?: string
  readonly number?: string
}

const TOP = 34
const FLOOR = 214

/**
 * What a probe reads along the guide, first with a metal plate on the flange
 * and then with the load. The plate marks where the flange is, modulo λg/2.
 */
function SlottedLineFigure({
  visual,
  preset,
  focus,
  covered = false,
  id,
  number,
}: Props) {
  const { t, locale } = useDrillSession()
  const narrow = useNarrow()
  const [shiftMm, setShiftMm] = useState(
    presetOr(preset, 'shiftMm', visual.shiftMm),
  )
  const [roe, setRoe] = useState(presetOr(preset, 'roe', visual.roe))
  const W = narrow ? 400 : 640
  const guide = {
    aM: visual.aMm / 1000,
    bM: visual.bMm / 1000,
    epsilonR: visual.epsilonR,
  }
  const wave = propagation(
    visual.frequencyGhz * 1e9,
    cutoff(guide, 1, 0),
    guide.epsilonR,
  )
  if (!wave.propagates) {
    return null
  }
  const lambdaMm = wave.lambdaG * 1000
  const half = lambdaMm / 2
  const shift = Math.min(shiftMm, half)
  const rho = reflectionFromMinimum(roe, shift, lambdaMm)
  const z = impedanceFromReflection(rho, 1)
  const spanMm = lambdaMm * 1.3
  const flange = W - 46
  const x = linear([0, spanMm], [flange, 24])
  const n = (value: number, decimals: number) => num(value, decimals, locale)

  // Both curves at the same incident wave: |1 + ρ(d)|, at most 2.
  const curve = (load: Complex) =>
    svgPath(
      Array.from({ length: 181 }, (_, i) => {
        const d = (i / 180) * spanMm
        const at = reflectionAt(load, d / lambdaMm)
        const size = Math.hypot(1 + at.re, at.im)
        return [x(d), FLOOR - (size / 2) * (FLOOR - TOP)] as const
      }),
    )
  const flat = roe < 1.005
  const dips = (first: number) =>
    [0, 1, 2, 3].map((i) => first + i * half).filter((d) => d <= spanMm)
  const strong = (name: string) => (focus === name ? 2.6 : 1.4)
  const powerIncident =
    visual.eMax === null
      ? null
      : powerFromField(visual.eMax / (1 + abs(rho)), guide, wave.zTe)

  return (
    <FigureShell
      {...(id === undefined ? {} : { id })}
      {...(number === undefined ? {} : { number })}
      title={visual.title}
      readouts={
        <CoveredReadouts covered={covered}>
          <Readout
            label={t('Two plate minima', 'Dos mínims amb la placa')}
            value={`${n(half, 2)} mm`}
            detail={
              <>
                λ<sub>g</sub> = {n(lambdaMm, 2)} mm, f ={' '}
                {n(visual.frequencyGhz, 3)} GHz
              </>
            }
          />
          <Readout
            label={t('Load', 'Càrrega')}
            value={
              <>
                ρ<sub>L</sub> ={' '}
                {flat ? '0' : `${n(abs(rho), 3)}∠${n(argDeg(rho), 1)}°`}
              </>
            }
            detail={
              flat
                ? t(
                    'z = 1, a flat field has no minimum',
                    'z = 1, un camp pla no té cap mínim',
                  )
                : Math.hypot(z.re, z.im) > 1e6
                  ? 'z = ∞'
                  : `z = ${n(z.re, 3)} ${z.im < 0 ? '−' : '+'} j${n(Math.abs(z.im), 3)}`
            }
          />
          <Readout
            label={t('Echo', 'Eco')}
            value={
              flat
                ? t('no echo', 'sense eco')
                : `RL = ${n(-20 * Math.log10(abs(rho)), 2)} dB`
            }
            detail={`ROE = ${n(roe, 2)}`}
          />
          {powerIncident === null || visual.eMax === null ? null : (
            <Readout
              label={t('Power', 'Potència')}
              value={
                <>
                  P<sub>L</sub> ={' '}
                  {siIn(powerIncident * (1 - abs(rho) ** 2), 'W', locale)}
                </>
              }
              detail={
                <>
                  P<sup>+</sup> = {siIn(powerIncident, 'W', locale)}, |E|
                  <sub>max</sub> = {siIn(visual.eMax, 'V/m', locale)}
                </>
              }
            />
          )}
        </CoveredReadouts>
      }
      controls={
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <SliderControl
            label={t(
              'Shift of the minimum toward the generator $d$',
              'Desplaçament del mínim cap al generador $d$',
            )}
            value={shift}
            min={0}
            max={half}
            step={0.01}
            display={`${n(shift, 2)} mm`}
            onChange={setShiftMm}
          />
          <SliderControl
            label="ROE"
            value={roe}
            min={1}
            max={8}
            step={0.01}
            display={n(roe, 2)}
            onChange={setRoe}
          />
        </div>
      }
    >
      <p className="px-4 pt-3 text-[13px] text-muted-foreground sm:px-5">
        {t(
          'Drag the red minimum along the guide.',
          'Arrossega el mínim vermell per la guia.',
        )}
      </p>
      <Plot
        viewW={W}
        viewH={316}
        ariaLabel={t(
          'Field along the guide with a metal plate and with the load',
          'Camp al llarg de la guia amb una placa metàl·lica i amb la càrrega',
        )}
        onPointer={(px) => {
          const d = ((flange - px) / (flange - 24)) * spanMm
          // Any dip can be dragged. The small slack lets one rest at λg/2.
          const turns = Math.max(0, Math.floor(d / half - 0.02))
          setShiftMm(clamp(d - turns * half, 0, half))
        }}
      >
        <line
          x1={16}
          x2={flange}
          y1={FLOOR}
          y2={FLOOR}
          className="stroke-hardware"
        />
        <line
          x1={flange}
          x2={flange}
          y1={TOP - 12}
          y2={FLOOR + 10}
          className="stroke-hardware"
          strokeWidth={4}
        />
        <text
          x={flange + 8}
          y={TOP + 4}
          className="plot-text-xs fill-muted-foreground"
        >
          {t('load', 'càrr.')}
        </text>
        <path
          d={curve({ re: -1, im: 0 })}
          fill="none"
          className="stroke-hardware"
          strokeWidth={strong('spacing')}
          strokeDasharray="3 4"
        />
        <path
          d={curve(rho)}
          fill="none"
          className="stroke-total"
          strokeWidth={focus === 'ratio' ? 3.4 : 2.4}
        />
        <text
          x={x(half / 2)}
          y={TOP - 12}
          textAnchor="middle"
          className="plot-text-xs fill-muted-foreground"
        >
          {t('metal plate', 'placa metàl·lica')}
        </text>

        {dips(0).map((d) => (
          <line
            key={d}
            x1={x(d)}
            x2={x(d)}
            y1={FLOOR}
            y2={FLOOR + 14}
            className="stroke-hardware"
            strokeWidth={2}
          />
        ))}
        {x(half) > 24 ? (
          <g>
            <path
              d={`M${String(x(0))},${String(FLOOR + 62)}H${String(x(half))}`}
              className="stroke-total"
              strokeWidth={strong('spacing')}
            />
            {[0, half].map((d) => (
              <line
                key={d}
                x1={x(d)}
                x2={x(d)}
                y1={FLOOR + 56}
                y2={FLOOR + 68}
                className="stroke-total"
              />
            ))}
            <text
              x={x(half / 2)}
              y={FLOOR + 82}
              textAnchor="middle"
              className="plot-text-sm fill-foreground"
            >
              λ<Sub>g</Sub>/2
            </text>
          </g>
        ) : null}
        {flat ? null : (
          <line
            x1={x(half)}
            x2={x(half + shift)}
            y1={FLOOR + 26}
            y2={FLOOR + 26}
            className="stroke-cursor"
            strokeWidth={strong('shift')}
          />
        )}
        {!flat && shift > half * 0.03 ? (
          <text
            x={x(half + shift / 2)}
            y={FLOOR + 46}
            textAnchor="middle"
            className="plot-text-sm fill-cursor"
          >
            d
          </text>
        ) : null}
        {(flat ? [] : dips(shift)).map((d) => {
          const y = FLOOR - ((1 - abs(rho)) / 2) * (FLOOR - TOP)
          return (
            <circle key={d} cx={x(d)} cy={y} r={7} className="fill-cursor" />
          )
        })}
      </Plot>
    </FigureShell>
  )
}

export { SlottedLineFigure }
