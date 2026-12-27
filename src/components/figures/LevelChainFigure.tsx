import { useState } from 'react'
import { SliderControl } from '@/components/controls.tsx'
import {
  linear,
  niceTicks,
  presetOr,
} from '@/components/drill/figures/scale.ts'
import { CoveredReadouts } from '@/components/figures/CoveredReadouts.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import type { DrillVisual } from '@/content/drill-types.ts'
import {
  cableLossDb,
  type ChainStage,
  dbmToDbuv,
  levelChain,
} from '@/domain/circuits/levels.ts'
import { dbIn, num, siIn, useDrillSession } from '@/lib/drill-session.ts'
import { useNarrow } from '@/lib/use-narrow.ts'

type Visual = Extract<DrillVisual, { kind: 'level-chain' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
  readonly covered?: boolean
  readonly id?: string
  readonly number?: string
}

/** A chain of cables and amplifiers as a staircase of levels in dBm. */
function LevelChainFigure({
  visual,
  preset,
  focus,
  covered = false,
  id,
  number,
}: Props) {
  const { t, locale } = useDrillSession()
  const narrow = useNarrow()
  const firstCable = visual.stages.find((stage) => stage.kind === 'cable')
  const firstAmp = visual.stages.find((stage) => stage.kind === 'amplifier')
  const [inputDbm, setInputDbm] = useState(visual.inputDbm)
  const [metres, setMetres] = useState(
    presetOr(preset, 'metres', firstCable?.metres ?? 0),
  )
  const [gainDb, setGainDb] = useState(
    presetOr(preset, 'gainDb', firstAmp?.gainDb ?? 0),
  )
  const n = (value: number, decimals: number) => num(value, decimals, locale)

  const stages: readonly ChainStage[] = visual.stages.map((stage) =>
    stage.kind === 'cable'
      ? {
          id: stage.id,
          gainDb: -cableLossDb(
            stage.dbPerMetre,
            stage === firstCable ? metres : stage.metres,
          ),
        }
      : { id: stage.id, gainDb: stage === firstAmp ? gainDb : stage.gainDb },
  )
  const rows = levelChain(inputDbm, stages)
  const output = rows.at(-1)
  const outDbm = output?.outDbm ?? inputDbm

  const W = narrow ? 400 : 640
  const H = 300
  const top = 40
  const bottom = 236
  const left = 52
  const levels = [inputDbm, ...rows.map((row) => row.outDbm)]
  const lo = Math.min(...levels) - 6
  const hi = Math.max(...levels) + 6
  const y = linear([lo, hi], [bottom, top])
  const column = (W - left - 8) / (rows.length + 1)
  const shown = (stage: string) => !covered || focus !== stage

  return (
    <FigureShell
      {...(id === undefined ? {} : { id })}
      {...(number === undefined ? {} : { number })}
      title={visual.title}
      readouts={
        <CoveredReadouts covered={covered}>
          <Readout
            label={t('Output', 'Sortida')}
            value={dbIn(outDbm, 2, locale, 'dBm')}
            detail={`${siIn(output?.outW ?? 0, 'W', locale)}, ${dbIn(dbmToDbuv(outDbm, visual.z0), 1, locale, 'dBµV')}`}
          />
          <Readout
            label={t('Total gain', 'Guany total')}
            value={dbIn(outDbm - inputDbm, 2, locale)}
            detail={`× ${n(10 ** ((outDbm - inputDbm) / 10), 2)}`}
          />
          {rows.map((row, i) =>
            row.heatW > 0 ? (
              <Readout
                key={row.id}
                label={t(
                  `Heat in ${visual.stages[i]?.label ?? ''}`,
                  `Calor a ${visual.stages[i]?.label ?? ''}`,
                )}
                value={siIn(row.heatW, 'W', locale)}
                detail={`${siIn(row.inW, 'W', locale, 3)} − ${siIn(row.outW, 'W', locale, 3)}`}
              />
            ) : null,
          )}
        </CoveredReadouts>
      }
      controls={
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <SliderControl
            label={t('Input level', "Nivell d'entrada")}
            value={inputDbm}
            min={visual.inputDbm - 20}
            max={visual.inputDbm + 20}
            step={0.1}
            display={dbIn(inputDbm, 1, locale, 'dBm')}
            onChange={setInputDbm}
          />
          {firstCable === undefined ? null : (
            <SliderControl
              label={t(
                `Length of ${firstCable.label}`,
                `Longitud de ${firstCable.label}`,
              )}
              value={metres}
              min={0}
              max={firstCable.metres * 2.5}
              step={firstCable.metres / 100}
              display={`${n(metres, 1)} m`}
              onChange={setMetres}
            />
          )}
          {firstAmp === undefined ? null : (
            <SliderControl
              label={t(
                `Gain of ${firstAmp.label}`,
                `Guany de ${firstAmp.label}`,
              )}
              value={gainDb}
              min={0}
              max={40}
              step={0.1}
              display={dbIn(gainDb, 1, locale)}
              onChange={setGainDb}
            />
          )}
        </div>
      }
    >
      <Plot
        viewW={W}
        viewH={H}
        ariaLabel={t(
          'Level after each stage, in dBm',
          'Nivell després de cada etapa, en dBm',
        )}
      >
        {niceTicks(lo, hi, 5).map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={W - 8}
              y1={y(tick)}
              y2={y(tick)}
              className="stroke-border"
            />
            <text
              x={left - 8}
              y={y(tick)}
              dy="0.35em"
              textAnchor="end"
              className="plot-text-xs fill-muted-foreground"
            >
              {n(tick, 0)}
            </text>
          </g>
        ))}
        <text x={8} y={18} className="plot-text-xs fill-muted-foreground">
          dBm
        </text>
        {levels.map((level, i) => {
          const x0 = left + column * i
          const previous = levels[i - 1]
          const stage = visual.stages[i - 1]
          const change = stages[i - 1]?.gainDb ?? 0
          const name = stage?.id ?? 'input'
          return (
            <g key={name}>
              {previous === undefined ? null : (
                <line
                  x1={x0}
                  x2={x0}
                  y1={y(previous)}
                  y2={y(level)}
                  className="stroke-hardware"
                  strokeWidth={1.6}
                  strokeDasharray="3 3"
                />
              )}
              <line
                x1={x0}
                x2={x0 + column}
                y1={y(level)}
                y2={y(level)}
                className="stroke-incident"
                strokeWidth={focus === name ? 5 : 3.4}
              />
              <text
                x={x0 + column / 2}
                y={y(level) - 12}
                textAnchor="middle"
                className="plot-text-sm plot-halo fill-foreground font-medium"
              >
                {shown(name) ? n(level, 1) : '?'}
              </text>
              <text
                x={x0 + column / 2}
                y={bottom + 26}
                textAnchor="middle"
                className="plot-text-xs fill-foreground"
              >
                {stage?.label ?? t('input', 'entrada')}
              </text>
              {stage === undefined || !shown(name) ? null : (
                <text
                  x={x0 + column / 2}
                  y={bottom + 48}
                  textAnchor="middle"
                  className="plot-text-xs fill-muted-foreground"
                >
                  {change >= 0 ? '+' : ''}
                  {dbIn(change, 1, locale)}
                </text>
              )}
            </g>
          )
        })}
      </Plot>
    </FigureShell>
  )
}

export { LevelChainFigure }
