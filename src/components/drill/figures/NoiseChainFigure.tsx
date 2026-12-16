import { useState } from 'react'
import { SliderControl } from '@/components/controls.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'

import { toDb } from '@/domain/antennas/decibels.ts'
import {
  noiseChain,
  signalToNoiseLoss,
  type NoiseStageSpec,
} from '@/domain/antennas/noise.ts'
import type { DrillVisual, Locale } from '@/content/drill-types.ts'
import { dbIn, num, siIn, useDrillSession } from '@/lib/drill-session.ts'
import { useNarrow } from '@/lib/use-narrow.ts'
import { presetOr } from '@/components/drill/figures/scale.ts'

type Visual = Extract<DrillVisual, { kind: 'noise-chain' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
}

/** Kelvin with as many decimals as the size of the number asks for. */
function kelvin(value: number, locale: Locale) {
  if (!Number.isFinite(value)) {
    return '∞ K'
  }
  if (value >= 100) {
    return `${num(value, 1, locale)} K`
  }
  if (value >= 1 || value === 0) {
    return `${num(value, 2, locale)} K`
  }
  const decimals = Math.min(6, 1 - Math.floor(Math.log10(value)))
  return `${num(value, decimals, locale)} K`
}

/** A gain as a plain factor: `×85 000`, `×0.85`. */
function factor(value: number, locale: Locale) {
  if (value >= 1000) {
    const digits = Math.round(value).toString()
    return `×${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}`
  }
  if (value >= 10) {
    return `×${num(value, 1, locale)}`
  }
  return `×${num(value, value >= 1 ? 2 : 3, locale)}`
}

const SEGMENT_COLORS: Record<NoiseStageSpec['kind'], string> = {
  'antenna-loss': 'var(--hardware)',
  line: 'var(--incident)',
  amplifier: 'var(--total)',
}

function NoiseChainFigure({ visual, preset, focus }: Props) {
  const { t, locale } = useDrillSession()
  const narrow = useNarrow()
  const firstAmp = visual.stages.find((stage) => stage.kind === 'amplifier')
  const firstLine = visual.stages.find((stage) => stage.kind === 'line')
  const [ta, setTa] = useState(
    presetOr(preset, 'antennaTemperatureK', visual.antennaTemperatureK),
  )
  const [gainDb, setGainDb] = useState(
    presetOr(
      preset,
      'gainDb',
      firstAmp?.kind === 'amplifier' ? firstAmp.gainDb : 0,
    ),
  )
  const [lossDb, setLossDb] = useState(
    presetOr(
      preset,
      'lossDb',
      firstLine?.kind === 'line' ? firstLine.lossDb : 0,
    ),
  )

  const stages = visual.stages.map((stage) => {
    if (stage.kind === 'amplifier' && stage.id === firstAmp?.id) {
      return { ...stage, gainDb }
    }
    if (stage.kind === 'line' && stage.id === firstLine?.id) {
      return { ...stage, lossDb }
    }
    return stage
  })
  const result = noiseChain({
    antennaTemperatureK: ta,
    stages,
    bandwidthHz: visual.bandwidthHz,
    signalW: visual.signalW,
  })
  const amplifiers = stages.filter((stage) => stage.kind === 'amplifier')
  const lastStage = stages.at(-1)
  const snLoss =
    visual.signalW !== null &&
    amplifiers.length >= 2 &&
    firstAmp !== undefined &&
    lastStage !== undefined
      ? signalToNoiseLoss(result, firstAmp.id, lastStage.id)
      : null

  const on = (key: string) =>
    focus === undefined || focus === key || focus === 'total'
  const lit = (key: string) => focus === key

  const describe = (stage: (typeof stages)[number]) => {
    switch (stage.kind) {
      case 'antenna-loss':
        return `η = ${num(stage.efficiency, 2, locale)}, ${num(stage.physicalK, 0, locale)} K`
      case 'line':
        return `L = ${num(stage.lossDb, 2, locale)} dB, ${num(stage.physicalK, 0, locale)} K`
      case 'amplifier':
        return `G = ${num(stage.gainDb, 0, locale)} dB, F = ${num(stage.figureDb, 2, locale)} dB`
    }
  }

  // One vertical layout at every width: the chain top to bottom, then the
  // bar in kelvin and its legend. Only the width of the view changes.
  const viewW = narrow ? 340 : 560
  const right = viewW - 16
  const rowH = narrow ? 76 : 62
  const chainTop = 92
  const boxH = narrow ? 64 : 46
  const boxX = narrow ? 16 : 40
  const boxW = narrow ? viewW - 32 : 250
  const n = stages.length
  const chainX = narrow ? 40 : boxX + boxW / 2
  const sideX = boxX + boxW + 14
  const chainEnd = chainTop + n * rowH
  const barTop = chainEnd + (narrow ? 84 : 70)
  const barH = 30
  const barLeft = 16
  const barRight = right

  // Segments: T_a first, then every stage at the antenna. Anything below
  // 2 px gets a minimum width so it stays visible, marked not to scale.
  const values = [ta, ...result.rows.map((row) => row.referredK)]
  const minW = 6
  const width = barRight - barLeft
  const total = values.reduce((sum, v) => sum + v, 0)
  const tiny = values.map((v) => v > 0 && total > 0 && (v / total) * width < 2)
  const squeezed = tiny.filter(Boolean).length * minW
  const normalSum = values.reduce(
    (sum, v, i) => (tiny[i] === true ? sum : sum + v),
    0,
  )
  const scale = normalSum > 0 ? (width - squeezed) / normalSum : 0
  const widths = values.map((v, i) => (tiny[i] === true ? minW : v * scale))
  const starts = widths.map(
    (_, i) => barLeft + widths.slice(0, i).reduce((s, w) => s + w, 0),
  )
  const segKeys = ['sky', ...stages.map((stage) => stage.id)]
  const segColor = (i: number) => {
    const stage = stages[i - 1]
    return i === 0 || stage === undefined
      ? 'var(--reflected)'
      : SEGMENT_COLORS[stage.kind]
  }
  const segName = (i: number) =>
    i === 0 ? 'T_a' : (stages[i - 1]?.label ?? '')
  const share = (i: number) => {
    const v = values[i] ?? 0
    return i === 0 || result.equivalentK <= 0 ? null : v / result.equivalentK
  }
  const segLit = (i: number) =>
    focus === undefined || focus === 'total' || focus === segKeys[i]

  const teqStart = (starts[0] ?? barLeft) + (widths[0] ?? 0)
  const bracketY = barTop - 10
  const legendTop = barTop + barH + 46
  const legendStep = narrow ? 38 : 22
  const rowsEnd = legendTop + values.length * legendStep
  const viewH = rowsEnd + (tiny.some(Boolean) ? 52 : 34)

  return (
    <FigureShell
      title={visual.title}
      readouts={
        <>
          <Readout
            label={t('T_eq at the antenna', "T_eq a l'antena")}
            value={kelvin(result.equivalentK, locale)}
          />
          <Readout
            label={t(
              'System temperature, T_a + T_eq',
              'Temperatura de sistema, T_a + T_eq',
            )}
            value={kelvin(result.systemK, locale)}
          />
          <Readout
            label={t('Gain of the whole chain', 'Guany de tota la cadena')}
            value={factor(result.totalGain, locale)}
            detail={dbIn(toDb(result.totalGain), 2, locale)}
          />
          {result.noiseOutW !== null ? (
            <Readout
              label={t(
                'Noise at the output, k (T_a + T_eq) B × gain',
                'Soroll a la sortida, k (T_a + T_eq) B × guany',
              )}
              value={siIn(result.noiseOutW, 'W', locale)}
              detail={dbIn(toDb(result.noiseOutW) + 30, 2, locale, 'dBm')}
            />
          ) : null}
          {result.signalOutW !== null && result.signalToNoise !== null ? (
            <>
              <Readout
                label={t('Signal at the output', 'Senyal a la sortida')}
                value={siIn(result.signalOutW, 'W', locale)}
                detail={dbIn(toDb(result.signalOutW) + 30, 2, locale, 'dBm')}
              />
              <Readout
                label={t(
                  'S/N, the same at the mark and at the output',
                  'S/N, la mateixa a la marca i a la sortida',
                )}
                value={num(result.signalToNoise, 1, locale)}
                detail={dbIn(toDb(result.signalToNoise), 2, locale)}
              />
            </>
          ) : null}
          {snLoss !== null ? (
            <Readout
              label={t(
                'S/N after the last stage against after the first amplifier',
                "S/N després de l'última etapa respecte de després del primer amplificador",
              )}
              value={num(snLoss, 4, locale)}
              detail={dbIn(toDb(snLoss), 3, locale)}
            />
          ) : null}
        </>
      }
      controls={
        <>
          {visual.sliders.includes('antennaTemperatureK') ? (
            <SliderControl
              label={t(
                'Antenna temperature $T_a$',
                "Temperatura d'antena $T_a$",
              )}
              value={ta}
              min={0}
              max={1000}
              step={1}
              display={`${num(ta, 0, locale)} K`}
              onChange={setTa}
            />
          ) : null}
          {visual.sliders.includes('gainDb') && firstAmp !== undefined ? (
            <SliderControl
              label={t(
                `Gain of the ${firstAmp.label.toLowerCase()}`,
                `Guany: ${firstAmp.label.toLowerCase()}`,
              )}
              value={gainDb}
              min={0}
              max={60}
              step={1}
              display={`${num(gainDb, 0, locale)} dB`}
              onChange={setGainDb}
            />
          ) : null}
          {visual.sliders.includes('lossDb') && firstLine !== undefined ? (
            <SliderControl
              label={t(
                `Loss of the ${firstLine.label.toLowerCase()}`,
                `Pèrdues: ${firstLine.label.toLowerCase()}`,
              )}
              value={lossDb}
              min={0}
              max={20}
              step={0.01}
              display={`${num(lossDb, 2, locale)} dB`}
              onChange={setLossDb}
            />
          ) : null}
        </>
      }
    >
      <Plot viewW={viewW} viewH={viewH} ariaLabel={visual.title}>
        {/* Antenna, and the reference plane where everything is added. */}
        <g opacity={on('sky') ? 1 : 0.4}>
          <path
            d={`M ${chainX - 12} 22 L ${chainX} 46 L ${chainX + 12} 22`}
            fill="none"
            stroke="var(--reflected)"
            strokeWidth={lit('sky') ? 3 : 2}
          />
          <text
            x={chainX + 22}
            y={38}
            className="plot-halo plot-text-sm font-mono font-semibold"
            fill="var(--reflected)"
          >
            T_a = {num(ta, 0, locale)} K
          </text>
        </g>
        <line
          x1={16}
          x2={right}
          y1={70}
          y2={70}
          stroke="var(--foreground)"
          strokeDasharray="5 4"
        />
        <text
          x={right}
          y={63}
          textAnchor="end"
          className="plot-halo plot-text-xs font-mono"
          fill="var(--foreground)"
        >
          {t('everything is added here', 'tot se suma aquí')}
        </text>

        {/* The chain, top to bottom, ending at the output. */}
        {/* Drawn between the boxes only, so it never shows through one. */}
        {[46, ...stages.map((_, i) => chainTop + i * rowH + boxH)].map(
          (from, i) => (
            <line
              key={from}
              x1={chainX}
              x2={chainX}
              y1={from}
              y2={i < stages.length ? chainTop + i * rowH : chainEnd + 6}
              stroke="var(--hardware)"
              strokeWidth={1.4}
            />
          ),
        )}
        <g opacity={focus === undefined || focus === 'output' ? 1 : 0.4}>
          <polygon
            points={`${chainX - 6},${chainEnd + 4} ${chainX + 6},${chainEnd + 4} ${chainX},${chainEnd + 16}`}
            fill={lit('output') ? 'var(--cursor)' : 'var(--hardware)'}
          />
          <text
            x={chainX + 14}
            y={chainEnd + 14}
            className="plot-text-xs font-mono"
            fill={lit('output') ? 'var(--cursor)' : 'var(--muted-foreground)'}
          >
            {t('output', 'sortida')}
          </text>
        </g>
        {stages.map((stage, i) => {
          const row = result.rows[i]
          const y = chainTop + i * rowH
          const hot = lit(stage.id)
          return (
            <g key={stage.id} opacity={on(stage.id) ? 1 : 0.4}>
              <rect
                x={boxX}
                y={y}
                width={boxW}
                height={boxH}
                rx={4}
                fill="var(--card)"
                stroke={hot ? 'var(--cursor)' : 'var(--border-strong)'}
                strokeWidth={hot ? 2.4 : 1.2}
              />
              <rect
                x={boxX}
                y={y}
                width={6}
                height={boxH}
                fill={SEGMENT_COLORS[stage.kind]}
                opacity={0.85}
              />
              <text
                x={boxX + 16}
                y={y + 19}
                className="plot-text-sm font-semibold"
                fill="var(--foreground)"
              >
                {stage.label}
              </text>
              <text
                x={boxX + 16}
                y={y + 37}
                className="plot-text-xs font-mono"
                fill="var(--muted-foreground)"
              >
                {describe(stage)}
              </text>
              {row !== undefined ? (
                narrow ? (
                  <text
                    x={boxX + 16}
                    y={y + 55}
                    className="plot-text-xs font-mono"
                    fill="var(--foreground)"
                  >
                    {t('own ', 'propi ')}
                    {kelvin(row.ownK, locale)}
                    <tspan fill="var(--muted-foreground)">
                      {t(', in front ', ', davant ')}
                      {factor(row.gainBefore, locale)}
                    </tspan>
                  </text>
                ) : (
                  <text
                    x={sideX}
                    y={y + 19}
                    className="plot-text-xs font-mono"
                    fill="var(--foreground)"
                  >
                    <tspan x={sideX}>
                      {t('own: ', 'propi: ')}
                      {kelvin(row.ownK, locale)}
                    </tspan>
                    <tspan x={sideX} dy="1.45em" fill="var(--muted-foreground)">
                      {t('gain in front: ', 'guany al davant: ')}
                      {factor(row.gainBefore, locale)}
                    </tspan>
                  </text>
                )
              ) : null}
            </g>
          )
        })}

        {/* The stacked bar, in kelvin at the mark. */}
        <text
          x={16}
          y={narrow ? barTop - 50 : barTop - 34}
          className="plot-text-xs font-mono"
          fill="var(--muted-foreground)"
        >
          {narrow ? (
            <>
              <tspan x={16}>
                {t('At the mark, each block is', 'A la marca, cada bloc val')}
              </tspan>
              <tspan x={16} dy="1.35em">
                {t('own ÷ gain in front', 'propi ÷ guany al davant')}
              </tspan>
            </>
          ) : (
            t(
              'At the mark, each block is own ÷ gain in front',
              'A la marca, cada bloc val propi ÷ guany al davant',
            )
          )}
        </text>
        {result.equivalentK > 0 ? (
          <g opacity={focus === undefined || focus !== 'sky' ? 1 : 0.4}>
            <path
              d={`M ${teqStart} ${bracketY + 6} V ${bracketY} H ${barRight} V ${bracketY + 6}`}
              fill="none"
              stroke="var(--foreground)"
              strokeWidth={1.2}
            />
            <text
              x={barRight}
              y={bracketY - 5}
              textAnchor="end"
              className="plot-halo plot-text-xs font-mono"
              fill="var(--foreground)"
            >
              T_eq = {kelvin(result.equivalentK, locale)}
            </text>
          </g>
        ) : null}
        {values.map((v, i) =>
          v > 0 ? (
            <rect
              key={segKeys[i]}
              x={starts[i]}
              y={barTop}
              width={widths[i]}
              height={barH}
              fill={segColor(i)}
              fillOpacity={segLit(i) ? 0.85 : 0.3}
              stroke={focus === segKeys[i] ? 'var(--cursor)' : 'var(--card)'}
              strokeWidth={focus === segKeys[i] ? 2 : 1}
            />
          ) : null,
        )}
        {lit('total') ? (
          <rect
            x={barLeft}
            y={barTop - 3}
            width={barRight - barLeft}
            height={barH + 6}
            fill="none"
            stroke="var(--cursor)"
            strokeWidth={2}
          />
        ) : null}
        <text
          x={16}
          y={barTop + barH + 18}
          className="plot-text-xs font-mono"
          fill="var(--muted-foreground)"
        >
          {narrow
            ? t(
                'Noise temperature at the antenna (K)',
                "Temperatura de soroll a l'antena (K)",
              )
            : t(
                'Noise temperature referred to the antenna (K)',
                "Temperatura de soroll referida a l'antena (K)",
              )}
        </text>

        {values.map((v, i) => {
          const y = legendTop + i * legendStep
          const pct = share(i)
          return (
            <g key={segKeys[i]} opacity={segLit(i) ? 1 : 0.45}>
              <rect
                x={16}
                y={y - 10}
                width={12}
                height={12}
                fill={segColor(i)}
                fillOpacity={0.85}
              />
              <text
                x={36}
                y={y}
                className="plot-text-xs"
                fill="var(--foreground)"
              >
                {segName(i)}
              </text>
              <text
                x={narrow ? 36 : right}
                y={narrow ? y + 16 : y}
                textAnchor={narrow ? 'start' : 'end'}
                className="plot-text-xs font-mono"
                fill="var(--foreground)"
              >
                {kelvin(v, locale)}
                {pct === null
                  ? ''
                  : `, ${num(pct * 100, 1, locale)} % ${t('of', 'de')} T_eq`}
                {tiny[i] === true ? ' *' : ''}
              </text>
            </g>
          )
        })}
        <line
          x1={16}
          x2={right}
          y1={rowsEnd - 12}
          y2={rowsEnd - 12}
          stroke="var(--border)"
        />
        <text
          x={right}
          y={rowsEnd + 6}
          textAnchor="end"
          className="plot-text-xs font-mono font-semibold"
          fill={lit('total') ? 'var(--cursor)' : 'var(--foreground)'}
        >
          T_a + T_eq = {kelvin(result.systemK, locale)}
        </text>
        {tiny.some(Boolean) ? (
          <text
            x={16}
            y={rowsEnd + 30}
            className="plot-text-xs font-mono"
            fill="var(--muted-foreground)"
          >
            {t(
              '* drawn wider than to scale',
              '* dibuixat més ample que a escala',
            )}
          </text>
        ) : null}
      </Plot>
    </FigureShell>
  )
}

export { NoiseChainFigure }
