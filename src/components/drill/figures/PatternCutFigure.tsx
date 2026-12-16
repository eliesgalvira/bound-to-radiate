import { useState } from 'react'
import { Segmented, SliderControl } from '@/components/controls.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import { MathText } from '@/components/MathText.tsx'
import type { DrillVisual } from '@/content/drill-types.ts'
import {
  cosPowerBeamwidthDeg,
  cosPowerDirectivity,
  cutPeakDeg,
  cutReadout,
  cutValue,
  directivityFromBeamwidths,
} from '@/domain/antennas/patterns.ts'
import { dbIn, num, useDrillSession } from '@/lib/drill-session.ts'
import { useNarrow } from '@/lib/use-narrow.ts'
import { clamp, presetOr } from '@/components/drill/figures/scale.ts'

type Visual = Extract<DrillVisual, { kind: 'pattern-cut' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
}

const RAD = Math.PI / 180

function PatternCutFigure({ visual, preset, focus }: Props) {
  const { t, locale } = useDrillSession()
  const narrow = useNarrow()
  const [cutIndex, setCutIndex] = useState(
    clamp(
      Math.round(presetOr(preset, 'cut', visual.cut)),
      0,
      visual.cuts.length - 1,
    ),
  )
  const [n, setN] = useState(Math.round(presetOr(preset, 'n', visual.n)))
  const [probeDeg, setProbeDeg] = useState(
    presetOr(preset, 'probeDeg', visual.probeDeg),
  )
  const cut = visual.cuts[cutIndex] ?? visual.cuts[0]
  if (cut === undefined) {
    return null
  }
  const readout = cutReadout(cut.shape, n, probeDeg)
  const beam = readout.beam
  const peakDeg = cutPeakDeg(cut.shape)
  const showD = visual.showDirectivity && cut.shape === 'cos-n'
  const exactD = cosPowerDirectivity(n)
  const approxD = directivityFromBeamwidths(
    cosPowerBeamwidthDeg(n),
    cosPowerBeamwidthDeg(n),
  )

  const viewW = narrow ? 360 : 640
  const viewH = narrow ? 380 : 440
  const cx = viewW / 2
  const cy = viewH / 2 + 4
  const radius = narrow ? 118 : 170
  // ψ = 0 points up, ψ grows clockwise toward the quarter axis.
  const at = (psiDeg: number, r: number): [number, number] => [
    cx + r * radius * Math.sin(psiDeg * RAD),
    cy - r * radius * Math.cos(psiDeg * RAD),
  ]
  const curve = Array.from({ length: 721 }, (_, i) => {
    const psi = -180 + i / 2
    const [x, y] = at(psi, cutValue(cut.shape, psi, n))
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
  }).join(' ')
  const dim = (key: string) => (focus === undefined || focus === key ? 1 : 0.4)
  const deg = (v: number) => `${num(v, 1, locale)}°`
  const sym = cut.angleSymbol

  const snap = (raw: number) => {
    if (beam === null) return raw
    for (const edge of [beam.lowerDeg, beam.upperDeg]) {
      if (Math.abs(raw - edge) < 1) return edge
    }
    return raw
  }

  const arcPath = (from: number, to: number, r: number) => {
    const [x0, y0] = at(from, r)
    const [x1, y1] = at(to, r)
    const large = to - from > 180 ? 1 : 0
    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${(r * radius).toFixed(1)} ${(r * radius).toFixed(1)} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }

  const [probeX, probeY] = at(probeDeg, readout.value)
  const [peakX, peakY] = at(peakDeg, 1)
  // The probe label sits above a flat ray and inward of a steep one, so the
  // label of the maximum goes on the other side of its own ray.
  const flatPeak = Math.abs(peakY - cy) < Math.abs(peakX - cx)
  const probeOutward = Math.sin(probeDeg * RAD) > 0
  const maxAnchor: 'start' | 'middle' | 'end' = flatPeak
    ? 'middle'
    : probeOutward
      ? 'start'
      : 'end'
  const maxLabel = {
    x: cx + (peakX - cx) * 0.5 + (flatPeak ? 0 : probeOutward ? 8 : -8),
    y: cy + (peakY - cy) * 0.5 + (flatPeak ? 18 : 4),
    textAnchor: maxAnchor,
  }

  return (
    <FigureShell
      title={visual.title}
      aside={
        visual.cuts.length > 1 ? (
          <Segmented
            label={t('Cut', 'Tall')}
            value={String(cutIndex)}
            onChange={(v) => {
              setCutIndex(Number(v))
            }}
            options={visual.cuts.map((c, i) => ({
              value: String(i),
              label: <MathText text={c.label} />,
            }))}
          />
        ) : undefined
      }
      readouts={
        <>
          <Readout
            label={t('t at the probe', 't a la sonda')}
            value={num(readout.value, 3, locale)}
            detail={dbIn(readout.valueDb, 2, locale)}
          />
          <Readout
            label={t('−3 dB beamwidth', 'Ample de feix a −3 dB')}
            value={
              beam === null
                ? t('none', 'cap')
                : `Δ${sym} = ${deg(beam.widthDeg)}`
            }
            detail={
              beam === null
                ? t(
                    'no −3 dB points, since t = 1 everywhere',
                    'sense punts a −3 dB: t = 1 a tot arreu',
                  )
                : `${deg(beam.lowerDeg)} … ${deg(beam.upperDeg)}`
            }
          />
          {showD ? (
            <Readout
              label={t(
                'Exact 2(n + 1) and from beamwidth 4π/Δθ²',
                'Exacta 2(n + 1) i per ample de feix 4π/Δθ²',
              )}
              value={`${num(exactD, 2, locale)} / ${num(approxD, 2, locale)}`}
              detail={`${dbIn(10 * Math.log10(exactD), 2, locale)} / ${dbIn(10 * Math.log10(approxD), 2, locale)}`}
            />
          ) : (
            <Readout
              label={t('Formula of this cut', "Fórmula d'aquest tall")}
              value={<MathText text={`$${cut.formula}$`} />}
            />
          )}
        </>
      }
      controls={
        <div className="grid gap-4 sm:grid-cols-2">
          <SliderControl
            label={t(`Probe angle $${sym}$`, `Angle de la sonda $${sym}$`)}
            value={probeDeg}
            min={-180}
            max={180}
            step={1}
            display={deg(probeDeg)}
            onChange={(v) => {
              setProbeDeg(snap(v))
            }}
          />
          {cut.shape === 'cos-n' ? (
            <SliderControl
              label={t(
                'Exponent $n$ of $\\cos^n$',
                'Exponent $n$ de $\\cos^n$',
              )}
              value={n}
              min={1}
              max={16}
              step={1}
              display={String(n)}
              onChange={setN}
            />
          ) : null}
        </div>
      }
    >
      <Plot
        viewW={viewW}
        viewH={viewH}
        ariaLabel={visual.title}
        onPointer={(x, y) => {
          const psi = Math.atan2(x - cx, cy - y) / RAD
          setProbeDeg(snap(Math.round(psi)))
        }}
      >
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <circle
            key={r}
            cx={cx}
            cy={cy}
            r={r * radius}
            fill="none"
            stroke={r === 0.5 ? 'var(--reflected)' : 'var(--border)'}
            strokeDasharray={r === 0.5 ? '5 4' : undefined}
            strokeWidth={r === 0.5 && focus === 'half-power' ? 2.2 : 1}
            opacity={r === 0.5 ? dim('half-power') : 1}
          />
        ))}
        {Array.from({ length: 12 }, (_, i) => i * 30).map((a) => {
          const [x1, y1] = at(a, 1)
          const [tx, ty] = at(a, 1.12)
          return (
            <g key={a}>
              <line x1={cx} y1={cy} x2={x1} y2={y1} stroke="var(--border)" />
              <text
                x={tx}
                y={ty + 4}
                textAnchor="middle"
                className="plot-text-xs font-mono"
                fill="var(--muted-foreground)"
              >
                {a > 180 ? a - 360 : a}°
              </text>
            </g>
          )
        })}
        <text
          x={cx + 6}
          y={cy - radius - 26}
          className="plot-text-sm font-mono font-semibold"
          fill="var(--foreground)"
        >
          {cut.zeroAxis}
        </text>
        <text
          x={cx + radius + 30}
          y={cy - 6}
          className="plot-text-sm font-mono font-semibold"
          fill="var(--foreground)"
        >
          {cut.quarterAxis}
        </text>
        <text
          x={viewW - 8}
          y={viewH - 8}
          textAnchor="end"
          className="plot-halo plot-text-xs font-mono"
          fill="var(--reflected)"
          opacity={dim('half-power')}
        >
          −3 dB (t = {num(0.5, 1, locale)})
        </text>

        {beam !== null ? (
          <g opacity={dim('beamwidth')}>
            {[beam.lowerDeg, beam.upperDeg].map((edge) => {
              const [x, y] = at(edge, 1)
              return (
                <line
                  key={edge}
                  x1={cx}
                  y1={cy}
                  x2={x}
                  y2={y}
                  stroke="var(--incident)"
                  strokeWidth={focus === 'beamwidth' ? 2.2 : 1.3}
                />
              )
            })}
            <path
              d={arcPath(beam.lowerDeg, beam.upperDeg, 1.04)}
              fill="none"
              stroke="var(--incident)"
              strokeWidth={1.6}
            />
            {(() => {
              // In a corner, clear of the angle ticks around the circle.
              return (
                <text
                  x={8}
                  y={18}
                  textAnchor="start"
                  className="plot-halo plot-text-xs font-mono font-semibold"
                  fill="var(--incident-ink)"
                >
                  Δ{sym} = {deg(beam.widthDeg)}
                </text>
              )
            })()}
            {[beam.lowerDeg, beam.upperDeg].map((edge) => {
              const [x, y] = at(edge, 0.5)
              return (
                <circle
                  key={`d${String(edge)}`}
                  cx={x}
                  cy={y}
                  r={4}
                  fill="var(--reflected)"
                  opacity={dim('half-power')}
                />
              )
            })}
          </g>
        ) : null}

        <path
          d={curve}
          fill="color-mix(in srgb, var(--incident) 10%, transparent)"
          stroke="var(--total)"
          strokeWidth={2.2}
        />

        <g opacity={dim('maximum')}>
          <line
            x1={cx}
            y1={cy}
            x2={peakX}
            y2={peakY}
            stroke="var(--total)"
            strokeWidth={focus === 'maximum' ? 2.4 : 1}
            strokeDasharray="2 3"
          />
          {focus === 'maximum' ? (
            <text
              {...maxLabel}
              className="plot-halo plot-text-xs font-mono font-semibold"
              fill="var(--total)"
            >
              {t('maximum', 'màxim')}
            </text>
          ) : null}
        </g>

        <g opacity={focus === undefined || focus === 'probe' ? 1 : 0.55}>
          <line
            x1={cx}
            y1={cy}
            x2={at(probeDeg, 1)[0]}
            y2={at(probeDeg, 1)[1]}
            stroke="var(--cursor)"
            strokeWidth={1.2}
            strokeDasharray="4 3"
          />
          <circle
            cx={probeX}
            cy={probeY}
            r={7}
            fill="var(--card)"
            stroke="var(--cursor)"
            strokeWidth={2.4}
          />
          <text
            x={at(probeDeg, 0.7)[0] + (Math.sin(probeDeg * RAD) > 0 ? -8 : 8)}
            y={at(probeDeg, 0.7)[1] - 8}
            textAnchor={Math.sin(probeDeg * RAD) > 0 ? 'end' : 'start'}
            className="plot-halo plot-text-xs font-mono"
            fill="var(--cursor)"
          >
            {sym} = {deg(probeDeg)}
          </text>
        </g>
        <text
          x={8}
          y={viewH - 8}
          className="plot-text-xs font-mono"
          fill="var(--muted-foreground)"
        >
          {t('t = ℘/℘max (linear)', 't = ℘/℘màx (lineal)')}
        </text>
      </Plot>
    </FigureShell>
  )
}

export { PatternCutFigure }
