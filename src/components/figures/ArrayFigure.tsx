import { useState } from 'react'
import { SliderControl } from '@/components/controls.tsx'
import { clamp, svgPath } from '@/components/drill/figures/scale.ts'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import {
  arrayDirectivity,
  arrayFactor,
  arrayPeak,
} from '@/domain/antennas/arrays.ts'
import { toDb } from '@/domain/antennas/decibels.ts'
import { fixed } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'

const W = 460
const CX = 230
const CY = 200
const R = 150

/** The array factor of N equal elements on a horizontal row. */
function ArrayFigure({
  id,
  number,
  title,
}: {
  readonly id: string
  readonly number: string
  readonly title: string
}) {
  const { locale, t } = useLocale()
  const [n, setN] = useState(4)
  const [spacingWl, setSpacing] = useState(0.5)
  const [phaseDeg, setPhase] = useState(0)
  const array = { n, spacingWl, phaseRad: (phaseDeg * Math.PI) / 180 }
  const peak = arrayPeak(array)
  const directivity = arrayDirectivity(array)
  const cosine = -phaseDeg / (360 * spacingWl)
  // Slack for rounding, so 162° at 0.55λ counts as the exact onset it is.
  const aimed = Math.abs(cosine) <= 1 + 1e-9
  const grating = spacingWl * (1 + Math.min(1, Math.abs(cosine))) >= 1 - 1e-9
  const pattern = `${svgPath(
    Array.from({ length: 721 }, (_, i) => {
      const psi = (i * Math.PI) / 360
      const t = arrayFactor(array, psi) / peak
      return [CX + R * t * Math.cos(psi), CY - R * t * Math.sin(psi)] as const
    }),
  )}Z`
  const pitch = Math.min(38, (300 / Math.max(1, n - 1)) * 1)

  return (
    <FigureShell
      id={id}
      number={number}
      title={title}
      readouts={
        <>
          <Readout
            label={t('Main direction', 'Direcció principal')}
            value={
              aimed
                ? `ψ = ${fixed((Math.acos(clamp(cosine, -1, 1)) * 180) / Math.PI, 1, locale)}°`
                : t('none in phase', 'cap en fase')
            }
            detail={t(
              'cosψ = −δ/(2πd/λ), from the row',
              'cosψ = −δ/(2πd/λ), des de la fila',
            )}
          />
          <Readout
            label={t('Directivity (isotropic)', 'Directivitat (isòtropa)')}
            value={`D = ${fixed(directivity, 2, locale)}`}
            detail={`${fixed(toDb(directivity), 2, locale)} dB`}
          />
          <Readout
            label={t('Grating lobes', 'Lòbuls de difracció')}
            value={grating ? t('yes', 'sí') : t('none', 'cap')}
            detail={t(
              'none while d < λ/(1 + |cosψ|)',
              'cap mentre d < λ/(1 + |cosψ|)',
            )}
          />
        </>
      }
      controls={
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-3">
          <SliderControl
            label={t('Elements $N$', 'Elements $N$')}
            value={n}
            min={2}
            max={12}
            step={1}
            display={String(n)}
            onChange={setN}
          />
          <SliderControl
            label={t('Spacing $d$', 'Espaiat $d$')}
            value={spacingWl}
            min={0.1}
            max={1.5}
            step={0.01}
            display={`${fixed(spacingWl, 2, locale)}λ`}
            onChange={setSpacing}
          />
          <SliderControl
            label={t('Phase step $\\delta$', 'Desfasament $\\delta$')}
            value={phaseDeg}
            min={-180}
            max={180}
            step={1}
            display={`${fixed(phaseDeg, 0, locale)}°`}
            onChange={setPhase}
          />
        </div>
      }
    >
      <div className="mx-auto max-w-[520px] p-3 sm:p-4">
        <Plot
          viewW={W}
          viewH={410}
          ariaLabel={t(
            'Power pattern of the array',
            "Diagrama de potència de l'agrupació",
          )}
        >
          {[0.5, 1].map((r) => (
            <circle
              key={r}
              cx={CX}
              cy={CY}
              r={R * r}
              fill="none"
              className="stroke-border"
            />
          ))}
          <line
            x1={CX - R - 14}
            x2={CX + R + 14}
            y1={CY}
            y2={CY}
            className="stroke-hardware"
          />
          <path
            d={pattern}
            className="fill-incident/10 stroke-incident"
            strokeWidth={2.2}
          />
          {Array.from({ length: n }, (_, i) => (
            <circle
              key={i}
              cx={CX + (i - (n - 1) / 2) * pitch}
              cy={CY + R + 32}
              r={4.5}
              className="fill-total"
            />
          ))}
          <text
            x={CX + R + 20}
            y={CY}
            dy="0.35em"
            className="plot-text-xs fill-muted-foreground"
          >
            ψ = 0°
          </text>
          <text
            x={CX}
            y={CY - R - 12}
            textAnchor="middle"
            className="plot-text-xs fill-muted-foreground"
          >
            90°
          </text>
          <text
            x={CX}
            y={CY + R + 54}
            textAnchor="middle"
            className="plot-text-xs fill-muted-foreground"
          >
            {t('array elements', "elements de l'agrupació")}
          </text>
        </Plot>
      </div>
    </FigureShell>
  )
}

export { ArrayFigure }
