import { useState } from 'react'
import { Chip, Segmented, SliderControl } from '@/components/controls.tsx'
import { clamp, presetOr } from '@/components/drill/figures/scale.ts'
import { CoveredReadouts } from '@/components/figures/CoveredReadouts.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { MatchSchematic } from '@/components/figures/MatchSchematic.tsx'
import {
  loadFromPolarDrag,
  planePoint,
  PLANE,
} from '@/components/figures/polar-geometry.ts'
import { PolarPlane } from '@/components/figures/PolarPlane.tsx'
import { SmithGrid } from '@/components/figures/SmithGrid.tsx'
import type { DrillVisual } from '@/content/drill-types.ts'
import {
  type Component,
  componentFromReactance,
  componentFromSusceptance,
} from '@/domain/circuits/phasors.ts'
import {
  abs,
  abs2,
  argDeg,
  complex,
  type Complex,
} from '@/domain/lines/complex.ts'
import {
  designMatch,
  detune,
  type MatchNetwork,
  type MatchStep,
  nodeImpedances,
  reflection,
  stepTrack,
  stubLength,
} from '@/domain/matching/networks.ts'
import { num, siIn, useDrillSession } from '@/lib/drill-session.ts'

type Visual = Extract<DrillVisual, { kind: 'matching' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
  readonly covered?: boolean
  readonly id?: string
  readonly number?: string
}

/** The circle the first step has to reach, or the real axis before a λ/4. */
const TARGET: Record<MatchNetwork, 'z' | 'y' | 'real'> = {
  'shunt-quarter': 'real',
  'series-quarter': 'real',
  'line-quarter': 'real',
  'quarter-shunt': 'y',
  'line-shunt': 'y',
  'l-series-first': 'y',
  'line-series': 'z',
  'l-shunt-first': 'z',
}

const trackPath = (points: readonly Complex[]) =>
  points
    .map((rho, i) => {
      const { x, y } = planePoint(rho)
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join('')

function MatchingFigure({
  visual,
  preset,
  focus,
  covered = false,
  id,
  number,
}: Props) {
  const { t, locale } = useDrillSession()
  const [load, setLoad] = useState({ rl: visual.rl, xl: visual.xl })
  const [network, setNetwork] = useState(visual.network)
  const [picked, setPicked] = useState(presetOr(preset, 'network', 0) !== -1)
  const [solution, setSolution] = useState(presetOr(preset, 'solution', 0))
  const [stage, setStage] = useState(presetOr(preset, 'stage', 2))
  const [ratio, setRatio] = useState(1)
  const [grid, setGrid] = useState(false)
  const { z0, frequencyHz } = visual

  const names: Record<MatchNetwork, string> = {
    'shunt-quarter': t('B, then λ/4', 'B i després λ/4'),
    'series-quarter': t('X, then λ/4', 'X i després λ/4'),
    'quarter-shunt': t('λ/4, then B', 'λ/4 i després B'),
    'line-quarter': t('Line, then λ/4', 'Línia i després λ/4'),
    'line-shunt': t('Line, then B', 'Línia i després B'),
    'line-series': t('Line, then X', 'Línia i després X'),
    'l-shunt-first': t('L, B on the load', 'L, B a la càrrega'),
    'l-series-first': t('L, X on the load', 'L, X a la càrrega'),
  }

  const zL = complex(load.rl / z0, load.xl / z0)
  const rhoL = reflection(zL)
  const design = designMatch(network, zL)
  const options = design.ok && picked ? design.solutions : []
  const chosen = options[Math.min(solution, options.length - 1)]
  const nominal: readonly MatchStep[] = chosen?.steps ?? []
  const steps = nominal.map((step) => detune(step, ratio))
  const nodes = nodeImpedances(zL, steps)
  const shown = Math.min(stage, steps.length)
  const end = nodes[shown] ?? zL
  const rhoEnd = reflection(end)
  const target = picked ? TARGET[network] : 'real'

  const n = (value: number, decimals: number) => num(value, decimals, locale)
  const polar = (rho: Complex) =>
    abs(rho) < 5e-4 ? '0' : `${n(abs(rho), 3)}∠${n(argDeg(rho), 1)}°`
  const rect = (z: Complex, decimals: number) =>
    `${n(z.re, decimals)} ${z.im < -0.5 * 10 ** -decimals ? '−' : '+'} j${n(Math.abs(z.im), decimals)}`
  const partText = (part: Component) =>
    `${part.kind} = ${siIn(part.value, part.kind === 'L' ? 'H' : 'F', locale, 3)}`
  const lossText = (rho: Complex) =>
    abs(rho) < 1e-4
      ? t('no echo', 'sense eco')
      : `RL = ${n(-20 * Math.log10(abs(rho)), 2)} dB`

  const valueOf = (step: MatchStep) =>
    step.kind === 'line'
      ? `${n(step.lengthWl, 3)}λ`
      : step.kind === 'shunt'
        ? `B = ${siIn(step.b / z0, 'S', locale, 3)}`
        : `X = ${n(step.x * z0, 1)} Ω`
  // The steps are already at f, so the part comes out the same at every f.
  const nowHz = frequencyHz === null ? null : frequencyHz * ratio
  const partOf = (step: MatchStep) =>
    step.kind === 'line'
      ? step.zc === 1
        ? ''
        : `${n(step.zc * z0, 1)} Ω`
      : nowHz === null
        ? ''
        : partText(
            step.kind === 'shunt'
              ? componentFromSusceptance(step.b / z0, nowHz)
              : componentFromReactance(step.x * z0, nowHz),
          )

  const stageNames = [
    t('Load', 'Càrrega'),
    ...nominal.map((_, i) =>
      t(`Step ${String(i + 1)}`, `Pas ${String(i + 1)}`),
    ),
  ]
  const failure =
    design.ok || !picked
      ? null
      : design.reason === 'reactive'
        ? t(
            'This load absorbs no power, so no lossless network can match it.',
            'Aquesta càrrega no absorbeix potència i cap xarxa sense pèrdues la pot adaptar.',
          )
        : network === 'l-shunt-first'
          ? t(
              'The load sits inside the circle g = 1. A parallel element moves it along its own circle of constant g, which never meets r = 1. Put X on the load.',
              'La càrrega és dins del cercle g = 1. Un element en paral·lel la mou pel seu cercle de g constant, que no talla mai r = 1. Posa X a la càrrega.',
            )
          : t(
              'The load sits inside the circle r = 1. A series element moves it along its own circle of constant r, which never meets g = 1. Put B on the load.',
              'La càrrega és dins del cercle r = 1. Un element en sèrie la mou pel seu cercle de r constant, que no talla mai g = 1. Posa B a la càrrega.',
            )

  return (
    <FigureShell
      {...(id === undefined ? {} : { id })}
      {...(number === undefined ? {} : { number })}
      title={visual.title}
      aside={
        <Segmented
          label={t('Steps shown', 'Passos dibuixats')}
          value={String(shown)}
          options={stageNames.map((label, i) => ({ value: String(i), label }))}
          onChange={(value) => {
            setStage(Number(value))
          }}
        />
      }
      readouts={
        <CoveredReadouts covered={covered}>
          <Readout
            label={t('Load', 'Càrrega')}
            value={
              <>
                ρ<sub>L</sub> = {polar(rhoL)}
              </>
            }
            detail={
              <>
                Z<sub>L</sub> = {rect(complex(load.rl, load.xl), 1)} Ω,{' '}
                {lossText(rhoL)}
              </>
            }
          />
          {steps.slice(0, shown).map((step, i) => (
            <Readout
              key={`${step.kind}${String(i)}`}
              label={
                step.kind === 'line'
                  ? t(`${String(i + 1)}: line`, `${String(i + 1)}: línia`)
                  : step.kind === 'shunt'
                    ? t(
                        `${String(i + 1)}: in parallel`,
                        `${String(i + 1)}: en paral·lel`,
                      )
                    : t(
                        `${String(i + 1)}: in series`,
                        `${String(i + 1)}: en sèrie`,
                      )
              }
              value={
                step.kind === 'line'
                  ? `ℓ = ${valueOf(step)}${step.zc === 1 ? '' : `, ${partOf(step)}`}`
                  : valueOf(step)
              }
              detail={
                <>
                  {step.kind === 'line' ? '' : partOf(step)}
                  {step.kind === 'shunt' && ratio === 1 ? (
                    <span className="block">
                      {t('or a stub: shorted', 'o un stub: en curt')}{' '}
                      {n(stubLength(step.b, 'short'), 3)}λ, {t('open', 'obert')}{' '}
                      {n(stubLength(step.b, 'open'), 3)}λ
                    </span>
                  ) : null}
                  <span className="block">
                    z = {rect(nodes[i + 1] ?? zL, 2)}
                  </span>
                </>
              }
            />
          ))}
          <Readout
            label={
              shown === 0
                ? t('Power reflected', 'Potència reflectida')
                : t(
                    `What the line sees at ${String(shown)}`,
                    `El que veu la línia a ${String(shown)}`,
                  )
            }
            value={
              shown === 0
                ? `|ρ|² = ${n(abs2(rhoEnd) * 100, 1)} %`
                : `ρ = ${polar(rhoEnd)}`
            }
            detail={
              shown === 0
                ? t(
                    `${n((1 - abs2(rhoEnd)) * 100, 1)} % reaches the load`,
                    `${n((1 - abs2(rhoEnd)) * 100, 1)} % arriba a la càrrega`,
                  )
                : lossText(rhoEnd)
            }
          />
        </CoveredReadouts>
      }
      controls={
        <div className="grid gap-4">
          {visual.networks.length > 1 ? (
            <div
              role="group"
              aria-label={t('Matching network', 'Xarxa adaptadora')}
              className="flex flex-wrap gap-2"
            >
              {visual.networks.map((item) => (
                <Chip
                  key={item}
                  active={picked && item === network}
                  onClick={() => {
                    setNetwork(item)
                    setPicked(true)
                    setStage(2)
                    setSolution(0)
                  }}
                >
                  {names[item]}
                </Chip>
              ))}
            </div>
          ) : null}
          <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <SliderControl
              label={t('Load resistance $R_L$', 'Resistència $R_L$')}
              value={load.rl}
              min={1}
              max={Math.max(300, Math.ceil(load.rl))}
              step={0.5}
              display={`${n(load.rl, 1)} Ω`}
              onChange={(rl) => {
                setLoad((current) => ({ ...current, rl }))
              }}
            />
            <SliderControl
              label={t('Load reactance $X_L$', 'Reactància $X_L$')}
              value={load.xl}
              min={Math.min(-200, Math.floor(load.xl))}
              max={Math.max(200, Math.ceil(load.xl))}
              step={0.5}
              display={`${n(load.xl, 1)} Ω`}
              onChange={(xl) => {
                setLoad((current) => ({ ...current, xl }))
              }}
            />
            {visual.detune ? (
              <SliderControl
                label={t('Frequency $f/f_0$', 'Freqüència $f/f_0$')}
                value={ratio}
                min={0.7}
                max={1.3}
                step={0.01}
                display={n(ratio, 2)}
                onChange={setRatio}
              />
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            {options.length > 1 ? (
              <Segmented
                label={t('Which solution', 'Quina solució')}
                value={String(Math.min(solution, options.length - 1))}
                options={options.map((_, i) => ({
                  value: String(i),
                  label: t(
                    `Solution ${String(i + 1)}`,
                    `Solució ${String(i + 1)}`,
                  ),
                }))}
                onChange={(value) => {
                  setSolution(Number(value))
                }}
              />
            ) : null}
            <Chip
              active={grid}
              onClick={() => {
                setGrid(!grid)
              }}
            >
              {t('Smith chart grid', 'Quadrícula de Smith')}
            </Chip>
          </div>
        </div>
      }
    >
      <div className="@container">
        <div className="grid @[760px]:grid-cols-2">
          <div className="border-b border-border p-3 sm:p-4 @[760px]:border-b-0 @[760px]:border-r">
            <p className="mb-1 text-[13px] text-muted-foreground">
              {t(
                'Drag the disc to change the load. The centre is the match.',
                'Arrossega el disc per canviar la càrrega. El centre és la línia adaptada.',
              )}
            </p>
            <div className="mx-auto max-w-[460px]">
              <PolarPlane
                rhoL={rhoL}
                lengthWl={0}
                alphaPerWl={0}
                probeWl={0}
                showInput={false}
                ariaLabel={t(
                  'Polar plane of the reflection coefficient',
                  'Pla polar del coeficient de reflexió',
                )}
                words={{
                  generator: t('Generator', 'Generador'),
                  clockwise: t('Clockwise', 'Sentit horari'),
                  load: t('Load', 'Càrrega'),
                  counterclockwise: t('Counterclockwise', 'Antihorari'),
                }}
                onLoadChange={(rho) => {
                  const next = loadFromPolarDrag(rho, z0)
                  setLoad({ rl: clamp(next.rl, 1, 5000), xl: next.xl })
                }}
                underlay={
                  target === 'real' ? (
                    <>
                      {grid ? <SmithGrid side="z" grid label="r = 1" /> : null}
                      <line
                        x1={PLANE.CX - PLANE.R}
                        x2={PLANE.CX + PLANE.R}
                        y1={PLANE.CY}
                        y2={PLANE.CY}
                        className="stroke-foreground/70"
                        strokeWidth={2}
                      />
                    </>
                  ) : (
                    <SmithGrid
                      side={target}
                      grid={grid}
                      label={target === 'y' ? 'g = 1' : 'r = 1'}
                    />
                  )
                }
                overlay={
                  <g>
                    {steps.slice(0, shown).map((step, i) => (
                      <path
                        key={`${step.kind}${String(i)}`}
                        d={trackPath(stepTrack(nodes[i] ?? zL, step))}
                        fill="none"
                        className="stroke-reflected"
                        strokeWidth={2.6}
                        strokeDasharray="6 4"
                      />
                    ))}
                    {nodes.slice(1, shown + 1).map((z, i) => {
                      const { x, y } = planePoint(reflection(z))
                      return (
                        <g key={String(i)} className="pointer-events-none">
                          <circle
                            cx={x}
                            cy={y}
                            r={11}
                            className="fill-card stroke-reflected"
                            strokeWidth={1.8}
                          />
                          <text
                            x={x}
                            y={y}
                            dy="0.35em"
                            textAnchor="middle"
                            className="plot-text-xs fill-reflected font-medium"
                          >
                            {i + 1}
                          </text>
                        </g>
                      )
                    })}
                  </g>
                }
              />
            </div>
          </div>
          <div className="flex flex-col justify-center p-3 sm:p-4">
            {failure === null ? (
              <MatchSchematic
                steps={steps}
                shown={shown}
                values={covered ? null : steps.map(valueOf)}
                parts={covered ? null : steps.map(partOf)}
                focus={focus}
              />
            ) : (
              <p className="max-w-[52ch] text-[15px] leading-6">{failure}</p>
            )}
          </div>
        </div>
      </div>
    </FigureShell>
  )
}

export { MatchingFigure }
