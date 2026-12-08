/** A round tick step (1, 2, 2.5 or 5 times a power of ten). */
export function niceStep(value: number, divisions = 4): number {
  if (value <= 0 || !Number.isFinite(value)) {
    return 0.25
  }
  const raw = value / divisions
  const power = 10 ** Math.floor(Math.log10(raw))
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (raw <= step * power * 1.0001) {
      return step * power
    }
  }
  return 10 * power
}

export type EnvelopeYScale = {
  readonly yStep: number
  readonly yTop: number
  readonly yMin: number
  readonly yTicks: ReadonlyArray<number>
  readonly yOf: (v: number) => number
}

/**
 * Vertical scale for `EnvelopePlot`. When `symmetric` is true (instantaneous
 * wave mode), the axis spans `[−yTop, +yTop]` with `0` at the vertical centre
 * so `v(z, t)` oscillates between `−|V(z)|` and `+|V(z)|` on the same scale.
 */
export function envelopeYScale(
  vMax: number,
  symmetric: boolean,
  top: number,
  bottom: number,
): EnvelopeYScale {
  const padded = Math.max(vMax * 1.05, 1e-6)
  const yStep = niceStep(padded, symmetric ? 3 : 4)
  const steps = Math.max(1, Math.ceil(padded / yStep))
  const yTop = steps * yStep
  const yMin = symmetric ? -yTop : 0
  const yTicks = symmetric
    ? Array.from(
        { length: 2 * steps + 1 },
        (_, index) => (index - steps) * yStep,
      )
    : Array.from({ length: steps + 1 }, (_, index) => index * yStep)
  const span = yTop - yMin
  const yOf = (v: number) => bottom - ((bottom - top) * (v - yMin)) / span
  return { yStep, yTop, yMin, yTicks, yOf }
}
