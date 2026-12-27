import { Plot } from '@/components/figures/Plot.tsx'
import { Sub } from '@/components/figures/svg-text.tsx'
import type { GuideSpec, Propagation } from '@/domain/waveguides/rectangular.ts'
import { useDrillSession } from '@/lib/drill-session.ts'

const W = 460
const X0 = 14
/** Drawn length of guide, in units of a. */
const LENGTH_A = 4
const TALL = (W - 2 * X0) / LENGTH_A
const Y0 = 36

/**
 * TE10 seen from above, to scale. Dots point out of the page and crosses
 * into it; their size is the field. The two arrows are the plane waves that
 * bounce between the side walls and add up to that field.
 */
function GuideTopView({
  guide,
  wave,
  phase,
}: {
  readonly guide: GuideSpec
  readonly wave: Propagation
  readonly phase: number
}) {
  const { t } = useDrillSession()
  const length = LENGTH_A * guide.aM
  const px = (zM: number) => X0 + (zM / length) * (W - 2 * X0)
  // Six samples for each λg at least, so a short wave is not drawn as a long one.
  const waves = wave.propagates ? length / wave.lambdaG : 0
  const columns = Math.max(25, Math.ceil(6 * waves))
  const largest = Math.min(5.6, (0.46 * (W - 2 * X0)) / columns)
  const rowsAt = [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6]

  // The ray meets the axis at ψ with cosψ = √(1 − (fc/f)²).
  const run = wave.propagates
    ? (guide.aM * wave.fd) / Math.sqrt(Math.max(1e-9, 1 - wave.fd ** 2))
    : 0
  // At cutoff the legs pile up; one per drawn unit already fills the guide.
  const step = Math.max(run, length / (W - 2 * X0))
  const legCount = wave.propagates ? Math.ceil(length / step) : 0
  const legs = Array.from({ length: legCount }, (_, i) => ({
    from: i * step,
    to: (i + 1) * step,
    up: i % 2 === 0,
  }))
  const legWidth = Math.min(2, Math.max(0.5, (px(step) - X0) * 0.3))

  return (
    <Plot
      viewW={W}
      viewH={TALL + 100}
      ariaLabel={t(
        'Electric field of the TE10 mode seen from above',
        'Camp elèctric del mode TE10 vist des de dalt',
      )}
    >
      <text x={X0} y={22} className="plot-text-xs fill-muted-foreground">
        {t('From above, TE', 'Des de dalt, TE')}
        <Sub>10</Sub>
      </text>
      <clipPath id="guide-top">
        <rect x={X0} y={Y0} width={W - 2 * X0} height={TALL} />
      </clipPath>
      <g clipPath="url(#guide-top)">
        {Array.from({ length: columns }, (_, c) => {
          const z = ((c + 0.5) / columns) * length
          const along = wave.propagates
            ? Math.cos(phase - wave.beta * z)
            : Math.exp(-wave.alpha * z) * Math.cos(phase)
          return rowsAt.map((share) => {
            const e = Math.sin(Math.PI * share) * along
            const r = largest * Math.abs(e)
            if (r < 0.07 * largest) return null
            const cx = px(z)
            const cy = Y0 + share * TALL
            return e > 0 ? (
              <circle
                key={`${String(c)}/${String(share)}`}
                cx={cx}
                cy={cy}
                r={r}
                className="fill-total/75"
              />
            ) : (
              <g
                key={`${String(c)}/${String(share)}`}
                className="stroke-total/75"
              >
                <circle cx={cx} cy={cy} r={r} fill="none" />
                {r < 2 ? null : (
                  <path
                    d={`M${String(cx - r * 0.7)},${String(cy - r * 0.7)}l${String(r * 1.4)},${String(r * 1.4)}m0,${String(-r * 1.4)}l${String(-r * 1.4)},${String(r * 1.4)}`}
                  />
                )}
              </g>
            )
          })
        })}
        {legs.map((leg) => (
          <line
            key={leg.from}
            x1={px(leg.from)}
            y1={leg.up ? Y0 + TALL : Y0}
            x2={px(leg.to)}
            y2={leg.up ? Y0 : Y0 + TALL}
            className={leg.up ? 'stroke-incident' : 'stroke-reflected'}
            strokeWidth={legWidth}
            {...(leg.up ? {} : { strokeDasharray: '6 4' })}
          />
        ))}
      </g>
      <g className="stroke-hardware" strokeWidth={3}>
        <line x1={X0} x2={W - X0} y1={Y0} y2={Y0} />
        <line x1={X0} x2={W - X0} y1={Y0 + TALL} y2={Y0 + TALL} />
      </g>
      {wave.propagates && wave.lambdaG <= length ? (
        <g>
          <path
            d={`M${String(X0)},${String(Y0 + TALL + 12)}v10h${String(px(wave.lambdaG) - X0)}v-10`}
            fill="none"
            className="stroke-total"
          />
          <text
            x={(X0 + px(wave.lambdaG)) / 2}
            y={Y0 + TALL + 42}
            textAnchor="middle"
            className="plot-text-sm fill-foreground"
          >
            λ<Sub>g</Sub>
          </text>
        </g>
      ) : (
        <text
          x={X0}
          y={Y0 + TALL + 34}
          className="plot-text-xs fill-muted-foreground"
        >
          {wave.propagates
            ? t(
                'Near cutoff, λg is longer than the drawing.',
                'Prop del tall, λg no cap al dibuix.',
              )
            : wave.alpha === 0
              ? t(
                  'At cutoff the field is the same all along.',
                  'Al tall, el camp és igual a tot arreu.',
                )
              : t(
                  'Below cutoff the field only fades.',
                  'Per sota del tall, el camp decau.',
                )}
        </text>
      )}
    </Plot>
  )
}

/** The E arrows across the section, sin(πx/a) long. */
function GuideSection({ guide }: { readonly guide: GuideSpec }) {
  const { t } = useDrillSession()
  const wide = 190
  const tall = Math.min(110, Math.max(24, (wide * guide.bM) / guide.aM))
  const left = 46
  const top = 36
  return (
    <Plot
      viewW={W}
      viewH={top + tall + 34}
      ariaLabel={t(
        'Electric field across the section of the guide',
        'Camp elèctric a la secció de la guia',
      )}
    >
      <defs>
        <marker
          id="e-head"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M0,1 L9,5 L0,9 z" className="fill-total" />
        </marker>
      </defs>
      <rect
        x={left}
        y={top}
        width={wide}
        height={tall}
        fill="none"
        className="stroke-hardware"
        strokeWidth={3}
      />
      {Array.from({ length: 9 }, (_, i) => {
        const share = (i + 1) / 10
        const size = (tall - 8) * Math.sin(Math.PI * share)
        const x = left + share * wide
        return (
          <line
            key={share}
            x1={x}
            x2={x}
            y1={top + tall / 2 + size / 2}
            y2={top + tall / 2 - size / 2}
            className="stroke-total"
            strokeWidth={1.6}
            {...(size > 14 ? { markerEnd: 'url(#e-head)' } : {})}
          />
        )
      })}
      <text x={14} y={22} className="plot-text-xs fill-muted-foreground">
        {t('End on, E across the section', 'De front, E a la secció')}
      </text>
      <text
        x={left + wide / 2}
        y={top + tall + 24}
        textAnchor="middle"
        className="plot-text-sm fill-foreground"
      >
        a
      </text>
      <text
        x={left - 14}
        y={top + tall / 2}
        dy="0.35em"
        textAnchor="middle"
        className="plot-text-sm fill-foreground"
      >
        b
      </text>
      <text
        x={left + wide + 20}
        y={top + tall / 2}
        dy="0.35em"
        className="plot-text-sm fill-foreground"
      >
        E = E<Sub>0</Sub> sin(πx/a)
      </text>
    </Plot>
  )
}

export { GuideSection, GuideTopView }
