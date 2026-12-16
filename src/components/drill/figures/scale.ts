/** Linear map from a data interval to a pixel interval. */
export function linear(
  domain: readonly [number, number],
  range: readonly [number, number],
) {
  const [d0, d1] = domain
  const [r0, r1] = range
  const span = d1 - d0 === 0 ? 1 : d1 - d0
  return (value: number) => r0 + ((value - d0) / span) * (r1 - r0)
}

/** Evenly spaced round ticks covering [lo, hi] with about `count` steps. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  const span = Math.max(hi - lo, 1e-9)
  const raw = span / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? 10 * power
  const ticks: number[] = []
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) {
    ticks.push(Math.round(v / step) * step)
  }
  return ticks
}

export function clamp(value: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, value))
}

/** Reads a numeric override from a part preset, else the drill default. */
export function presetOr(
  preset: Readonly<Record<string, number>> | undefined,
  key: string,
  fallback: number,
) {
  const value = preset?.[key]
  return value === undefined || !Number.isFinite(value) ? fallback : value
}

export function svgPath(points: readonly (readonly [number, number])[]) {
  return points
    .map(
      ([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`,
    )
    .join(' ')
}
