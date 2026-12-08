import { BOUND, RADIATE, TO } from '@/components/wordmark-paths.ts'
import { cn } from '@/lib/utils.ts'

/*
 * The wordmark is one wave's trip, left to right. Two copper rails hold
 * BOUND with a standing wave under it, the rails open into a horn across TO,
 * and the same blue wave leaves RADIATE as wavefronts in free space.
 *
 * Coordinates are font units: baseline at y = 0, cap height 660.
 */
const GAP = 290
const TO_X = BOUND.width + GAP
const RADIATE_X = TO_X + TO.width + GAP
const END_X = RADIATE_X + RADIATE.width
const RAIL_TOP = -800
const RAIL_BOTTOM = 250
const HORN_START = BOUND.width + 60
const HORN_END = TO_X + TO.width + 120

/** |cos| lobes under BOUND: a standing wave with nodes every λ/2. */
function standingWave() {
  const y0 = 128
  const amplitude = 64
  const halfWave = 780
  const top: Array<string> = []
  const bottom: Array<string> = []
  for (let x = 40; x <= BOUND.width - 40; x += 20) {
    const a = amplitude * Math.abs(Math.cos((Math.PI * (x - 40)) / halfWave))
    top.push(`${x},${(y0 - a).toFixed(1)}`)
    bottom.push(`${x},${(y0 + a).toFixed(1)}`)
  }
  return `M${top.join('L')}M${bottom.join('L')}`
}

const HORN_TOP = `M-60,${RAIL_TOP}H${HORN_START}C${HORN_START + 700},${RAIL_TOP} ${HORN_END - 500},${RAIL_TOP - 240} ${HORN_END},${RAIL_TOP - 330}`
const HORN_BOTTOM = `M-60,${RAIL_BOTTOM}H${HORN_START}C${HORN_START + 700},${RAIL_BOTTOM} ${HORN_END - 500},${RAIL_BOTTOM + 240} ${HORN_END},${RAIL_BOTTOM + 330}`

/** Wavefronts centred on the horn mouth, drawn only past the last letter. */
function wavefronts() {
  const cx = HORN_END - 200
  const cy = -330
  return [0, 1, 2].map((k) => {
    const x = END_X + 170 + k * 230
    const r = x - cx
    const half = Math.asin(Math.min(0.95, (720 - k * 40) / r))
    const y1 = cy - r * Math.sin(half)
    const y2 = cy + r * Math.sin(half)
    const xEnd = cx + r * Math.cos(half)
    return {
      d: `M${xEnd.toFixed(1)},${y1.toFixed(1)}A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${xEnd.toFixed(1)},${y2.toFixed(1)}`,
      opacity: 1 - k * 0.28,
    }
  })
}

const VIEW_X = -90
const VIEW_Y = -1180
const VIEW_W = END_X + 900 - VIEW_X
const VIEW_H = 1820

function Logo({ className }: { readonly className?: string }) {
  return (
    <svg
      viewBox={`${VIEW_X} ${VIEW_Y} ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label="Bound to Radiate"
      className={cn('block h-auto w-full', className)}
    >
      <path
        d={HORN_TOP}
        fill="none"
        stroke="var(--incident)"
        strokeWidth={36}
        strokeLinecap="round"
      />
      <path
        d={HORN_BOTTOM}
        fill="none"
        stroke="var(--incident)"
        strokeWidth={36}
        strokeLinecap="round"
      />
      <path
        d={standingWave()}
        fill="none"
        stroke="var(--reflected)"
        strokeWidth={18}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={BOUND.d} fill="var(--foreground)" />
      <path
        d={TO.d}
        transform={`translate(${TO_X} 0)`}
        fill="var(--foreground)"
      />
      <path
        d={RADIATE.d}
        transform={`translate(${RADIATE_X} 0)`}
        fill="var(--foreground)"
      />
      {wavefronts().map((front) => (
        <path
          key={front.d}
          d={front.d}
          fill="none"
          stroke="var(--reflected)"
          strokeWidth={30}
          strokeLinecap="round"
          opacity={front.opacity}
        />
      ))}
    </svg>
  )
}

/** Compact mark: two rails that open and two wavefronts. */
function LogoMark({ className }: { readonly className?: string }) {
  return (
    <svg
      viewBox="0 0 34 22"
      fill="none"
      strokeLinecap="round"
      aria-hidden="true"
      className={cn('block', className)}
    >
      <path
        d="M1 7H12C16 7 18 5 20 2M1 15H12C16 15 18 17 20 20"
        stroke="var(--incident)"
        strokeWidth={2}
      />
      <path
        d="M24 6a8 8 0 0 1 0 10M28 3.5a12 12 0 0 1 0 15"
        stroke="var(--reflected)"
        strokeWidth={1.8}
      />
    </svg>
  )
}

export { Logo, LogoMark }
