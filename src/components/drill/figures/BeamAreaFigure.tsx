import { useState } from 'react'
import { SliderControl } from '@/components/controls.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import type { DrillVisual } from '@/content/drill-types.ts'
import { effectiveArea, wavelength } from '@/domain/antennas/link.ts'
import { beamArea } from '@/domain/antennas/patterns.ts'
import { dbIn, num, useDrillSession } from '@/lib/drill-session.ts'
import { useNarrow } from '@/lib/use-narrow.ts'
import { presetOr } from '@/components/drill/figures/scale.ts'

type Visual = Extract<DrillVisual, { kind: 'beam-area' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
}

// 4π sr in square degrees: (180/π)² 4π.
const SPHERE_DEG2 = 4 * Math.PI * (180 / Math.PI) ** 2

function BeamAreaFigure({ visual, preset, focus }: Props) {
  const { t, locale } = useDrillSession()
  const narrow = useNarrow()
  const [a, setA] = useState(presetOr(preset, 'widthADeg', visual.widthADeg))
  const [b, setB] = useState(presetOr(preset, 'widthBDeg', visual.widthBDeg))
  const area = beamArea(a, b)
  const lambda =
    visual.frequencyHz === null ? null : wavelength(visual.frequencyHz)
  const aef =
    visual.frequencyHz === null
      ? null
      : effectiveArea(area.directivity, visual.frequencyHz)

  const sideDeg = Math.sqrt(SPHERE_DEG2)
  const viewW = narrow ? 360 : 640
  const side = narrow ? 260 : 320
  const x0 = (viewW - side) / 2
  const y0 = 44
  // Room under the square for the patch label and then the caption.
  const viewH = y0 + side + (narrow ? 70 : 54)
  const scale = side / sideDeg
  const pw = a * scale
  const ph = b * scale
  // A wide beam leaves no room beside the patch, so its label goes on top.
  const labelWidth = (visual.labelB.length + 7) * 8 * (narrow ? 1.15 : 1)
  const roomBeside = x0 + pw + 6 + labelWidth < viewW - 4
  const dim = (key: string) => (focus === undefined || focus === key ? 1 : 0.4)
  const cols = Math.ceil(side / pw)
  const rows = Math.ceil(side / ph)
  const sq = (v: number) =>
    num(v, 0, locale).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

  return (
    <FigureShell
      title={visual.title}
      readouts={
        <>
          <Readout
            label={t('Beam patch', 'Pedaç del feix')}
            value={`${num(area.solidAngle, 3, locale)} sr`}
            detail={t(
              `${num(100 * area.sphereFraction, 2, locale)} % of the sphere`,
              `${num(100 * area.sphereFraction, 2, locale)} % de l'esfera`,
            )}
          />
          <Readout
            label={t(
              'Directivity, 4π/(Δθ_E Δθ_H)',
              'Directivitat, 4π/(Δθ_E Δθ_H)',
            )}
            value={num(area.directivity, 1, locale)}
            detail={dbIn(area.directivityDb, 2, locale)}
          />
          {lambda !== null && aef !== null ? (
            <Readout
              label={t('Effective area, λ²D/4π', 'Àrea efectiva, λ²D/4π')}
              value={`${num(aef * 1e4, 2, locale)} cm²`}
              detail={t(
                `wavelength ${num(lambda * 100, 3, locale)} cm`,
                `longitud d'ona ${num(lambda * 100, 3, locale)} cm`,
              )}
            />
          ) : null}
        </>
      }
      controls={
        <div className="grid gap-4 sm:grid-cols-2">
          <SliderControl
            label={`Δθ ${visual.labelA}`}
            value={a}
            min={5}
            max={120}
            step={0.5}
            display={`${num(a, 1, locale)}°`}
            onChange={setA}
          />
          <SliderControl
            label={`Δθ ${visual.labelB}`}
            value={b}
            min={5}
            max={120}
            step={0.5}
            display={`${num(b, 1, locale)}°`}
            onChange={setB}
          />
        </div>
      }
    >
      <Plot viewW={viewW} viewH={viewH} ariaLabel={visual.title}>
        <defs>
          <clipPath id="beam-square">
            <rect x={x0} y={y0} width={side} height={side} />
          </clipPath>
        </defs>
        <g clipPath="url(#beam-square)" opacity={dim('directivity')}>
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => (
              <rect
                key={`${String(r)}-${String(c)}`}
                x={x0 + c * pw}
                y={y0 + side - (r + 1) * ph}
                width={pw}
                height={ph}
                fill="none"
                stroke="var(--hardware)"
                strokeOpacity={0.45}
              />
            )),
          )}
        </g>
        <rect
          x={x0}
          y={y0}
          width={side}
          height={side}
          fill="none"
          stroke="var(--total)"
          strokeWidth={focus === 'sphere' ? 2.6 : 1.4}
          opacity={dim('sphere')}
        />
        <text
          x={viewW / 2}
          y={y0 - 10}
          textAnchor="middle"
          className="plot-text-xs font-mono"
          fill="var(--foreground)"
          opacity={dim('sphere')}
        >
          {narrow
            ? t(
                `4π sr = ${sq(SPHERE_DEG2)} deg²`,
                `4π sr = ${sq(SPHERE_DEG2)} graus²`,
              )
            : t(
                `all directions: 4π sr = ${sq(SPHERE_DEG2)} deg²`,
                `totes les direccions: 4π sr = ${sq(SPHERE_DEG2)} graus²`,
              )}
        </text>
        <g opacity={dim('patch')}>
          <rect
            x={x0}
            y={y0 + side - ph}
            width={pw}
            height={ph}
            fill="var(--incident)"
            fillOpacity={0.75}
            stroke="var(--incident-ink)"
            strokeWidth={focus === 'patch' ? 2.4 : 1}
          />
          <text
            x={x0}
            y={y0 + side + 16}
            textAnchor="start"
            className="plot-halo plot-text-xs font-mono"
            fill="var(--incident-ink)"
          >
            {visual.labelA} {num(a, 1, locale)}°
          </text>
          <text
            {...(roomBeside
              ? {
                  x: x0 + pw + 6,
                  y: y0 + side - ph / 2 + 4,
                  textAnchor: 'start',
                }
              : { x: x0, y: y0 + side - ph - 6, textAnchor: 'start' })}
            className="plot-halo plot-text-xs font-mono"
            fill="var(--incident-ink)"
          >
            {visual.labelB} {num(b, 1, locale)}°
          </text>
        </g>
        <text
          x={viewW / 2}
          y={viewH - 10}
          textAnchor="middle"
          className="plot-text-xs font-mono"
          fill="var(--muted-foreground)"
        >
          {narrow ? (
            <>
              <tspan x={viewW / 2} dy="-1.3em">
                {t(
                  'D ≈ patches that fill the square:',
                  'D ≈ pedaços que omplen el quadrat:',
                )}
              </tspan>
              <tspan x={viewW / 2} dy="1.3em">
                {num(area.directivity, 1, locale)}
              </tspan>
            </>
          ) : (
            t(
              `D ≈ number of patches that fill the square: ${num(area.directivity, 1, locale)}`,
              `D ≈ nombre de pedaços que omplen el quadrat: ${num(area.directivity, 1, locale)}`,
            )
          )}
        </text>
      </Plot>
    </FigureShell>
  )
}

export { BeamAreaFigure }
