import { useState } from 'react'
import { SliderControl } from '@/components/controls.tsx'
import { CoveredReadouts } from '@/components/figures/CoveredReadouts.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import type { DrillVisual } from '@/content/drill-types.ts'
import { linkLadder, type LinkStepId } from '@/domain/antennas/link.ts'
import { dbIn, num, siIn, useDrillSession } from '@/lib/drill-session.ts'
import { useNarrow } from '@/lib/use-narrow.ts'
import { clamp, linear, presetOr } from '@/components/drill/figures/scale.ts'
import { cn } from '@/lib/utils.ts'

type Visual = Extract<DrillVisual, { kind: 'link-ladder' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
  readonly covered?: boolean
}

function LinkLadderFigure({ visual, preset, focus, covered = false }: Props) {
  const [open, setOpen] = useState(!covered)
  const { t, locale } = useDrillSession()
  const narrowScreen = useNarrow()
  const base = visual.link
  const [logDistance, setLogDistance] = useState(
    Math.log10(presetOr(preset, 'distanceM', base.distanceM)),
  )
  const [patternDb, setPatternDb] = useState(
    presetOr(preset, 'patternDb', base.patternDb),
  )
  const [polDeg, setPolDeg] = useState(
    presetOr(preset, 'polarizationDeg', base.polarizationDeg),
  )
  const distanceM = 10 ** logDistance
  const ladder = linkLadder({
    ...base,
    distanceM,
    patternDb,
    polarizationDeg: polDeg,
  })

  const names: Record<LinkStepId, [string, string, string]> = {
    available: [t('Available', 'Disponible'), '', ''],
    delivered: [t('Into the antenna', "Entra a l'antena"), '× (1 − |ρ|²)', ''],
    radiated: [t('Radiated', 'Radiada'), '× η', ''],
    eirp: [t('Times D (EIRP)', 'Per D (PIRE)'), '× D', ''],
    toward: [t('Toward the receiver', 'Cap al receptor'), '× t(θ, φ)', ''],
    density: [t('Power density', 'Densitat de potència'), '÷ 4πr²', ''],
    captured: [t('Captured, ideal', 'Captada, ideal'), '× A_ef', ''],
    polarized: [
      t('After polarization', 'Després de la polarització'),
      '× cos²α',
      '',
    ],
    ohmic: [t('After ohmic losses', 'Després de les pèrdues'), '× η', ''],
    received: [t('Into the receiver', 'Entra al receptor'), '× (1 − |ρ|²)', ''],
  }

  const steps = ladder.steps
  // More than six rungs do not fit side by side in the figure column, so
  // long chains use the list on every screen.
  const narrow = narrowScreen || steps.length > 6
  const groupOf = (i: number) => {
    const densityAt = steps.findIndex((s) => s.id === 'density')
    return i < densityAt ? 0 : i === densityAt ? 1 : 2
  }
  const viewW = narrow ? 420 : 860
  const colW = (viewW - 40) / Math.max(steps.length, 1)
  const rowH = narrow ? 70 : 0
  const viewH = narrow ? 60 + steps.length * rowH : 270
  const top = 40
  const bottom = narrow ? 0 : 250

  const ranges = [0, 1, 2].map((g) => {
    const levels = steps
      .filter((_, i) => groupOf(i) === g)
      .map((s) => s.levelDb)
      .filter(Number.isFinite)
    if (levels.length === 0) return [0, 1] as const
    const lo = Math.min(...levels)
    const hi = Math.max(...levels)
    const pad = Math.max(3, (hi - lo) * 0.12)
    return [lo - pad, hi + pad] as const
  })
  const yOf = (i: number, level: number) => {
    const [lo, hi] = ranges[groupOf(i)] ?? [0, 1]
    const y = linear([lo, hi], [bottom, top])
    return Number.isFinite(level) ? y(level) : bottom
  }
  const levelShare = (i: number, level: number) => {
    const [lo, hi] = ranges[groupOf(i)] ?? [0, 1]
    return Number.isFinite(level) ? clamp((level - lo) / (hi - lo), 0, 1) : 0
  }
  const dim = (id: string) => (focus === undefined || focus === id ? 1 : 0.45)
  // One power reference all the way, so the printed steps add up.
  const level = (step: (typeof steps)[number], decimals: number) =>
    dbIn(
      step.levelDb + 30,
      decimals,
      locale,
      step.unit === 'dBW' ? 'dBm' : 'dBm/m²',
    )
  const natural = (id: LinkStepId, value: number) =>
    id === 'density' ? siIn(value, 'W/m²', locale) : siIn(value, 'W', locale)

  return (
    <FigureShell
      title={visual.title}
      readouts={
        <CoveredReadouts
          covered={covered}
          onOpen={() => {
            setOpen(true)
          }}
        >
          <Readout
            label={t(
              'Power density at the receiver',
              'Densitat de potència al receptor',
            )}
            value={siIn(ladder.densityWm2, 'W/m²', locale)}
            detail={dbIn(
              10 * Math.log10(ladder.densityWm2) + 30,
              2,
              locale,
              'dBm/m²',
            )}
          />
          <Readout
            label={t('Rms field there', 'Camp eficaç allà')}
            value={siIn(ladder.fieldRms, 'V/m', locale)}
            detail="|E_ef| = √(120π ℘)"
          />
          {ladder.receivedW !== null ? (
            <Readout
              label={t('Into the receiver', 'Entra al receptor')}
              value={siIn(ladder.receivedW, 'W', locale)}
              detail={dbIn(
                10 * Math.log10(ladder.receivedW) + 30,
                2,
                locale,
                'dBm',
              )}
            />
          ) : null}
        </CoveredReadouts>
      }
      controls={
        visual.sliders.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {visual.sliders.includes('distanceM') ? (
              <SliderControl
                label={t('Distance $r$', 'Distància $r$')}
                value={logDistance}
                min={Math.log10(base.distanceM) - 1}
                max={Math.log10(base.distanceM) + 1}
                step={0.001}
                display={siIn(distanceM, 'm', locale)}
                onChange={setLogDistance}
              />
            ) : null}
            {visual.sliders.includes('patternDb') ? (
              <SliderControl
                label={t(
                  'Pattern toward the receiver, $10\\log t$',
                  'Diagrama cap al receptor, $10\\log t$',
                )}
                value={patternDb}
                min={-20}
                max={0}
                step={0.01}
                display={dbIn(patternDb, 2, locale)}
                onChange={setPatternDb}
              />
            ) : null}
            {visual.sliders.includes('polarizationDeg') ? (
              <SliderControl
                label={t(
                  'Polarization rotation $\\alpha$',
                  'Rotació de polarització $\\alpha$',
                )}
                value={polDeg}
                min={0}
                max={90}
                step={1}
                display={`${num(polDeg, 0, locale)}°`}
                onChange={setPolDeg}
              />
            ) : null}
          </div>
        ) : undefined
      }
    >
      <p className="px-4 pt-3 font-mono text-[12px] leading-5 text-muted-foreground sm:px-5">
        {narrow
          ? t(
              'Each step is one factor, so in dB it is one addition. The bar shows the level within its unit.',
              'Cada pas és un factor: en dB és una suma. La barra mostra el nivell dins de la seva unitat.',
            )
          : t(
              'Each rung is one factor, so in dB each step is one addition. Breaks mark a change of unit.',
              "Cada graó és un factor: en dB cada pas és una suma. Els talls marquen un canvi d'unitat.",
            )}
      </p>
      {narrow ? (
        <ol className="divide-y divide-border px-4 py-3">
          {steps.map((step, i) => (
            <li
              key={step.id}
              className="flex items-center justify-between gap-3 py-2"
            >
              <span className="text-[14px]">
                <span className="font-mono text-[12px] text-muted-foreground">
                  {names[step.id][1]}{' '}
                </span>
                {names[step.id][0]}
              </span>
              <span
                aria-hidden="true"
                style={{
                  opacity: dim(
                    step.id === 'density' && focus === 'field'
                      ? 'field'
                      : step.id,
                  ),
                }}
                className="relative ml-auto h-1.5 w-14 shrink-0 rounded-full bg-border sm:w-24"
              >
                <span
                  className={cn(
                    'absolute -top-1 h-3.5 w-1.5 -translate-x-1/2 rounded-sm',
                    step.unit === 'dBW' ? 'bg-incident' : 'bg-reflected',
                  )}
                  style={{
                    left: `${String(levelShare(i, step.levelDb) * 100)}%`,
                  }}
                />
              </span>
              {open ? (
                <span className="text-right font-mono text-[13px] tabular-nums">
                  {natural(step.id, step.value)}
                  <br />
                  <span className="text-muted-foreground">
                    {level(step, 2)}
                    {step.changeDb !== null
                      ? ` (${step.changeDb >= 0 ? '+' : ''}${dbIn(step.changeDb, 2, locale)})`
                      : ''}
                  </span>
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <Plot viewW={viewW} viewH={viewH} ariaLabel={visual.title}>
          {steps.map((step, i) => {
            const x = 20 + colW * i + colW / 2
            const y = yOf(i, step.levelDb)
            const prev = steps[i - 1]
            const sameGroup =
              prev !== undefined && groupOf(i - 1) === groupOf(i)
            const px = 20 + colW * (i - 1) + colW / 2
            const highlight =
              focus === step.id || (focus === 'field' && step.id === 'density')
            return (
              <g key={step.id}>
                <g opacity={dim(highlight ? (focus ?? step.id) : step.id)}>
                  {prev !== undefined && sameGroup ? (
                    <line
                      x1={px + colW * 0.32}
                      y1={yOf(i - 1, prev.levelDb)}
                      x2={x - colW * 0.32}
                      y2={y}
                      stroke="var(--hardware)"
                      strokeWidth={1.2}
                    />
                  ) : null}
                  {prev !== undefined && !sameGroup ? (
                    <g>
                      <line
                        x1={x - colW / 2}
                        x2={x - colW / 2}
                        y1={top}
                        y2={bottom}
                        stroke="var(--border-strong)"
                        strokeDasharray="2 4"
                      />
                    </g>
                  ) : null}
                  <line
                    x1={x - colW * 0.32}
                    x2={x + colW * 0.32}
                    y1={y}
                    y2={y}
                    stroke={
                      step.unit === 'dBW'
                        ? 'var(--incident)'
                        : 'var(--reflected)'
                    }
                    strokeWidth={highlight ? 5 : 3.5}
                  />
                </g>
                {step.changeDb !== null ? (
                  <text
                    x={x}
                    y={Math.max(top + 24, y - 24)}
                    textAnchor="middle"
                    className="plot-halo plot-text-xs font-mono"
                    fill="var(--foreground)"
                  >
                    <tspan x={x}>{names[step.id][1]}</tspan>
                    <tspan x={x} dy="1.2em">
                      {open
                        ? `${step.changeDb >= 0 ? '+' : ''}${dbIn(step.changeDb, 2, locale)}`
                        : ''}
                    </tspan>
                  </text>
                ) : null}
              </g>
            )
          })}
        </Plot>
      )}
      {!narrow ? (
        <div
          className="grid border-t border-border pb-3 pt-2"
          style={{
            gridTemplateColumns: `repeat(${String(steps.length)}, minmax(0, 1fr))`,
            marginInline: `${String((20 / viewW) * 100)}%`,
          }}
        >
          {steps.map((step) => (
            <div key={step.id} className="px-1 text-center">
              <p className="text-[12.5px] leading-4">{names[step.id][0]}</p>
              {open ? (
                <>
                  <p className="mt-1 font-mono text-[11.5px] tabular-nums text-muted-foreground">
                    {natural(step.id, step.value)}
                  </p>
                  <p className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
                    {level(step, 2)}
                  </p>
                </>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </FigureShell>
  )
}

export { LinkLadderFigure }
