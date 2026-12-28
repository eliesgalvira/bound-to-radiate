import { useMemo, useRef } from 'react'
import { useAnimationPhase } from '@/lib/use-animation-phase.ts'
import { envelopeYScale } from '@/components/figures/envelope-geometry.ts'
import { Plot } from '@/components/figures/Plot.tsx'
import { Sub, Sup } from '@/components/figures/svg-text.tsx'
import { abs } from '@/domain/lines/complex.ts'
import {
  envelope,
  extremaPositions,
  instantaneous,
  type LineSolution,
  pointAt,
} from '@/domain/lines/sinusoidal.ts'
import { fixed, sig } from '@/lib/format.ts'
import { useLocale, type Locale } from '@/lib/locale-context.ts'
import { useNarrow } from '@/lib/use-narrow.ts'

const TOP = 70
const BOTTOM = 268
const LINE_Y = 336

type EnvelopePlotProps = {
  readonly solution: LineSolution
  readonly probeWl: number
  readonly onProbeChange?: (dWl: number) => void
  readonly playing?: boolean
  /** "V rms" or "V peak". */
  readonly unit: string
  readonly generatorLabel: string
  readonly loadLabel: string
}

/** A wavelength fraction as a label: −λ/4, −3λ/2, −0.35λ. */
function wavelengthLabel(dWl: number, locale: Locale) {
  if (Math.abs(dWl) < 1e-9) {
    return '0'
  }
  const quarters = Math.round(dWl * 4)
  if (Math.abs(quarters - dWl * 4) < 1e-6) {
    const g = quarters % 2 === 0 ? (quarters % 4 === 0 ? 4 : 2) : 1
    const num = quarters / g
    const den = 4 / g
    const top = num === 1 ? 'λ' : `${String(num)}λ`
    return den === 1 ? `−${top}` : `−${top}/${String(den)}`
  }
  return `−${fixed(dWl, 2, locale)}λ`
}

function EnvelopePlot({
  solution,
  probeWl,
  onProbeChange,
  playing = false,
  unit,
  generatorLabel,
  loadLabel,
}: EnvelopePlotProps) {
  const { locale, t } = useLocale()
  // Phones get a narrower viewBox, so the labels keep room at the same size.
  const narrow = useNarrow()
  const W = narrow ? 430 : 640
  const H = narrow ? 420 : 386
  const PAD_L = narrow ? 54 : 48
  const PAD_R = narrow ? 88 : 108
  const lengthWl = Math.max(solution.circuit.lengthWl, 1e-6)
  const samples = Math.max(120, Math.ceil(lengthWl * 240))
  const points = useMemo(() => envelope(solution, samples), [solution, samples])
  const omegaT = useAnimationPhase(playing, 2200)
  const vMax = Math.max(...points.map((p) => Math.max(abs(p.v), abs(p.vPlus))))
  const symmetric = playing
  const { yTicks, yOf } = envelopeYScale(vMax, symmetric, TOP, BOTTOM)
  const zeroY = yOf(0)
  const xOf = (dWl: number) =>
    PAD_L + (W - PAD_L - PAD_R) * (1 - dWl / lengthWl)
  const dOf = (x: number) =>
    Math.min(
      lengthWl,
      Math.max(0, (1 - (x - PAD_L) / (W - PAD_L - PAD_R)) * lengthWl),
    )
  const path = (pick: (index: number) => number) =>
    `M${points
      .map(
        (p, index) => `${xOf(p.dWl).toFixed(2)},${yOf(pick(index)).toFixed(2)}`,
      )
      .join('L')}`

  const total = path((i) => abs(points[i]?.v ?? { re: 0, im: 0 }))
  const mirrorTotal = symmetric
    ? path((i) => -abs(points[i]?.v ?? { re: 0, im: 0 }))
    : null
  const incident = path((i) => abs(points[i]?.vPlus ?? { re: 0, im: 0 }))
  const reflected = path((i) => abs(points[i]?.vMinus ?? { re: 0, im: 0 }))
  const area = symmetric
    ? `${total}L${[...points]
        .reverse()
        .map((p) => `${xOf(p.dWl).toFixed(2)},${yOf(-abs(p.v)).toFixed(2)}`)
        .join('L')}Z`
    : `${total}L${xOf(lengthWl)},${zeroY}L${xOf(0)},${zeroY}Z`
  const wave = !playing
    ? null
    : path((i) => instantaneous(points[i]?.v ?? { re: 0, im: 0 }, omegaT))

  const probe = pointAt(solution, probeWl)
  const probeX = xOf(probeWl)
  const probeY = yOf(abs(probe.v))

  // Spacing brackets: two maxima λ/2 apart, a maximum to the next minimum λ/4.
  const { maxima, minima } = extremaPositions(solution.rhoL, lengthWl)
  const hasRipple =
    solution.circuit.alphaPerWl === 0 && abs(solution.rhoL) > 0.02
  const maxA = maxima[0]
  const maxB = maxima[1]
  const minAfter = maxA === undefined ? undefined : minima.find((d) => d > maxA)

  const quarterTicks = Array.from(
    { length: Math.floor(lengthWl * 4 + 1e-6) + 1 },
    (_, index) => index / 4,
  )

  const drag = useRef(false)
  const interactive = onProbeChange !== undefined

  const bracket = (from: number, to: number, y: number, label: string) => {
    const x1 = xOf(Math.max(from, to))
    const x2 = xOf(Math.min(from, to))
    return (
      <g>
        <line x1={x1} x2={x2} y1={y} y2={y} className="stroke-foreground" />
        <line
          x1={x1}
          x2={x1}
          y1={y - 4}
          y2={y + 4}
          className="stroke-foreground"
        />
        <line
          x1={x2}
          x2={x2}
          y1={y - 4}
          y2={y + 4}
          className="stroke-foreground"
        />
        <line
          x1={x1}
          x2={x1}
          y1={y + 4}
          y2={zeroY}
          className="stroke-border-strong"
          strokeDasharray="2 3"
        />
        <line
          x1={x2}
          x2={x2}
          y1={y + 4}
          y2={zeroY}
          className="stroke-border-strong"
          strokeDasharray="2 3"
        />
        <text
          x={(x1 + x2) / 2}
          y={y - 5}
          textAnchor="middle"
          className="plot-text-xs plot-halo fill-foreground"
        >
          {label}
        </text>
      </g>
    )
  }

  return (
    <Plot
      viewW={W}
      viewH={H}
      ariaLabel={t(
        'Voltage amplitude along the line, from the generator on the left to the load on the right',
        "Amplitud de tensió al llarg de la línia, del generador a l'esquerra fins a la càrrega a la dreta",
      )}
      {...(interactive
        ? {
            onPointer: (x: number, _y: number, phase: 'start' | 'move') => {
              if (phase === 'start') {
                drag.current = true
              }
              if (drag.current) {
                onProbeChange(dOf(x))
              }
            },
          }
        : {})}
    >
      {/* Grid and axes. */}
      {yTicks.map((v) => (
        <g key={v}>
          <line
            x1={PAD_L}
            x2={W - PAD_R}
            y1={yOf(v)}
            y2={yOf(v)}
            className={v === 0 ? 'stroke-hardware' : 'stroke-border'}
            strokeWidth={v === 0 ? 1.2 : 0.8}
          />
          <text
            x={PAD_L - 6}
            y={yOf(v) + 4}
            textAnchor="end"
            className="plot-text-xs fill-muted-foreground"
          >
            {sig(v, 2, locale)}
          </text>
        </g>
      ))}
      <text
        x={4}
        y={TOP - 24}
        textAnchor="start"
        className="plot-text-xs fill-muted-foreground"
      >
        {unit}
      </text>
      {quarterTicks
        .filter((_, index) => !narrow || lengthWl < 1 || index % 2 === 0)
        .map((d) => (
          <g key={d}>
            <line
              x1={xOf(d)}
              x2={xOf(d)}
              y1={BOTTOM}
              y2={BOTTOM + 5}
              className="stroke-hardware"
            />
            <text
              x={xOf(d)}
              y={BOTTOM + (narrow ? 25 : 21)}
              textAnchor="middle"
              className="plot-text-xs fill-muted-foreground"
            >
              {wavelengthLabel(d, locale)}
            </text>
          </g>
        ))}

      {/* The standing wave and the two travelling waves it is made of. */}
      <path d={area} className="fill-reflected/[0.08]" />
      {mirrorTotal !== null ? (
        <path
          d={mirrorTotal}
          fill="none"
          className="stroke-total/35"
          strokeWidth={1.3}
          strokeDasharray="4 3"
        />
      ) : null}
      {wave !== null ? (
        <path
          d={wave}
          fill="none"
          className="stroke-total/70"
          strokeWidth={1.5}
        />
      ) : null}
      <path
        d={incident}
        fill="none"
        className="stroke-incident"
        strokeWidth={2}
      />
      <path
        d={reflected}
        fill="none"
        className="stroke-reflected"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <path d={total} fill="none" className="stroke-total" strokeWidth={3} />

      {/* Direct labels at the load end of each curve. */}
      {(() => {
        const end = points[0]
        if (end === undefined) {
          return null
        }
        const labels = [
          {
            key: 'v',
            y: yOf(abs(end.v)),
            cls: 'fill-total',
            text: <>{symmetric ? '+|V|' : '|V|'}</>,
          },
          {
            key: 'p',
            y: yOf(abs(end.vPlus)),
            cls: 'fill-incident-ink',
            text: (
              <>
                |V<Sup>+</Sup>|{narrow ? '' : t(' incident', ' incident')}
              </>
            ),
          },
          {
            key: 'm',
            y: yOf(abs(end.vMinus)),
            cls: 'fill-reflected',
            text: (
              <>
                |V<Sup>−</Sup>|{narrow ? '' : t(' reflected', ' reflectida')}
              </>
            ),
          },
          ...(symmetric
            ? [
                {
                  key: 'mv',
                  y: yOf(-abs(end.v)),
                  cls: 'fill-muted-foreground',
                  text: <>−|V|</>,
                },
              ]
            : []),
        ].sort((a, b) => a.y - b.y)
        // Leave room for the superscripts, including coincident wave amplitudes.
        const minGap = narrow ? 32 : 22
        for (let index = 1; index < labels.length; index += 1) {
          const previous = labels[index - 1]
          const current = labels[index]
          if (previous !== undefined && current !== undefined) {
            current.y = Math.max(current.y, previous.y + minGap)
          }
        }
        return labels.map((label) => (
          <text
            key={label.key}
            x={W - PAD_R + 6}
            y={label.y + 4}
            className={`plot-text-xs ${label.cls}`}
          >
            {label.text}
          </text>
        ))
      })()}

      {hasRipple && maxA !== undefined && maxB !== undefined
        ? bracket(
            maxA,
            maxB,
            24,
            narrow ? 'λ/2' : t('λ/2 between peaks', 'λ/2 entre màxims'),
          )
        : null}
      {hasRipple && maxA !== undefined && minAfter !== undefined
        ? bracket(
            maxA,
            minAfter,
            50,
            narrow ? 'λ/4' : t('λ/4 to dip', 'λ/4 fins al mínim'),
          )
        : null}

      {/* The probe, which the student drags. */}
      <line
        x1={probeX}
        x2={probeX}
        y1={TOP - 6}
        y2={LINE_Y}
        className="stroke-cursor"
        strokeWidth={2}
      />
      <circle
        cx={probeX}
        cy={probeY}
        r={8}
        className="fill-card stroke-cursor"
        strokeWidth={2.6}
      />
      <text
        x={probeX + (probeX > W / 2 ? -10 : 10)}
        y={Math.max(TOP + 4, probeY - 12)}
        textAnchor={probeX > W / 2 ? 'end' : 'start'}
        className="plot-text plot-halo fill-total font-medium"
      >
        |V| = {sig(abs(probe.v), 3, locale)} V
      </text>

      {/* The circuit: generator at z = −ℓ, load at z = 0. */}
      <line
        x1={xOf(lengthWl)}
        x2={xOf(0)}
        y1={LINE_Y - 7}
        y2={LINE_Y - 7}
        className="stroke-hardware"
        strokeWidth={2}
      />
      <line
        x1={xOf(lengthWl)}
        x2={xOf(0)}
        y1={LINE_Y + 7}
        y2={LINE_Y + 7}
        className="stroke-hardware"
        strokeWidth={2}
      />
      <circle
        cx={xOf(lengthWl) - 14}
        cy={LINE_Y}
        r={11}
        className="fill-card stroke-foreground"
        strokeWidth={1.4}
      />
      <path
        d={`M${xOf(lengthWl) - 21},${LINE_Y} q3.5,-6 7,0 t7,0`}
        fill="none"
        className="stroke-foreground"
        strokeWidth={1.4}
      />
      <rect
        x={xOf(0) + 2}
        y={LINE_Y - 12}
        width={12}
        height={24}
        className="fill-card stroke-foreground"
        strokeWidth={1.4}
      />
      <text
        x={xOf(lengthWl) - 26}
        y={LINE_Y + (narrow ? 38 : 32)}
        className="plot-text-xs fill-muted-foreground"
      >
        {generatorLabel}
      </text>
      <text
        x={xOf(0) + 14}
        y={LINE_Y + (narrow ? 38 : 32)}
        textAnchor="end"
        className="plot-text-xs fill-muted-foreground"
      >
        {loadLabel}
      </text>
      <text
        x={Math.max(72, probeX)}
        y={LINE_Y - 15}
        textAnchor="middle"
        className="plot-text-xs plot-halo fill-cursor"
      >
        z = {probeWl < 1e-9 ? '0' : `−${fixed(probeWl, 3, locale)}λ`}
      </text>
      <text
        x={(xOf(lengthWl) + xOf(0)) / 2}
        y={LINE_Y + (narrow ? 68 : 32)}
        textAnchor="middle"
        className="plot-text-xs fill-muted-foreground"
      >
        <tspan>Z</tspan>
        <Sub>0</Sub>
        <tspan> = {fixed(solution.circuit.z0, 0, locale)} Ω</tspan>
      </text>
    </Plot>
  )
}

export { EnvelopePlot }
