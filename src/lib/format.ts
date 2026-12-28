import type { Locale } from '@/content/drill-types.ts'
import { abs, argDeg, type Complex } from '@/domain/lines/complex.ts'

const MINUS = '−'

/** Fixed decimals with a true minus sign and no "−0". */
export function fixed(
  value: number,
  decimals: number,
  locale: Locale = 'en',
): string {
  if (!Number.isFinite(value)) {
    return '∞'
  }
  const text = value.toFixed(decimals)
  const clean =
    Number(text) === 0 ? (0).toFixed(decimals) : text.replace('-', MINUS)
  return locale === 'ca' ? clean.replace('.', ',') : clean
}

/** Enough decimals for about `significant` digits, capped at 4 decimals. */
export function sig(
  value: number,
  significant = 4,
  locale: Locale = 'en',
): string {
  if (!Number.isFinite(value)) {
    return '∞'
  }
  if (value === 0) {
    return '0'
  }
  const magnitude = Math.floor(Math.log10(Math.abs(value)))
  const decimals = Math.min(4, Math.max(0, significant - 1 - magnitude))
  return fixed(value, decimals, locale)
}

/** R + jX, the way the course writes impedances. */
export function rectangular(
  z: Complex,
  decimals = 2,
  locale: Locale = 'en',
): string {
  // An open circuit: ρ = 1 up to rounding gives a huge, meaningless Z.
  if (!(Math.hypot(z.re, z.im) < 1e7)) {
    return '∞'
  }
  const sign = z.im < 0 && Number(z.im.toFixed(decimals)) !== 0 ? MINUS : '+'
  return `${fixed(z.re, decimals, locale)} ${sign} j${fixed(Math.abs(z.im), decimals, locale)}`
}

/** |a|∠φ° with the angle in (−180°, 180°]. */
export function polarText(
  z: Complex,
  magnitudeDecimals = 3,
  angleDecimals = 1,
  locale: Locale = 'en',
): string {
  const magnitude = abs(z)
  if (magnitude < 0.5 * 10 ** -magnitudeDecimals) {
    return fixed(0, magnitudeDecimals, locale)
  }
  return `${fixed(magnitude, magnitudeDecimals, locale)}∠${fixed(argDeg(z), angleDecimals, locale)}°`
}

/** A value in SI with a prefix chosen for 1 to 999. */
export function si(
  value: number,
  unit: string,
  significant = 4,
  locale: Locale = 'en',
): string {
  if (!Number.isFinite(value)) {
    return `∞ ${unit}`
  }
  const prefixes: ReadonlyArray<readonly [number, string]> = [
    [1e9, 'G'],
    [1e6, 'M'],
    [1e3, 'k'],
    [1, ''],
    [1e-3, 'm'],
    [1e-6, 'µ'],
    [1e-9, 'n'],
    [1e-12, 'p'],
  ]
  const size = Math.abs(value)
  if (size === 0) {
    return `0 ${unit}`
  }
  const [factor, prefix] = prefixes.find(([f]) => size >= f * 0.9995) ?? [
    1e-12,
    'p',
  ]
  return `${sig(value / factor, significant, locale)} ${prefix}${unit}`
}
