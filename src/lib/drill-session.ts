import { createContext, useContext } from 'react'
import type { DrillCheck, Locale } from '@/content/drill-types.ts'

export type DrillMode = 'study' | 'exam'

/**
 * One part after the student acted on it. `revealed` means the solution was
 * opened without an answer (study mode only) and does not score.
 */
export type PartOutcome =
  | { readonly status: 'correct'; readonly answer: string }
  | { readonly status: 'wrong'; readonly answer: string }
  | { readonly status: 'revealed' }

export interface DrillSessionValue {
  readonly locale: Locale
  readonly setLocale: (locale: Locale) => void
  readonly mode: DrillMode
  readonly setMode: (mode: DrillMode) => void
  readonly outcomes: Readonly<Record<string, PartOutcome>>
  readonly record: (key: string, outcome: PartOutcome) => void
  readonly forget: (key: string) => void
  readonly reset: () => void
  /** Grows with each reset, so figures can start again too. */
  readonly resets: number
}

export const DrillSessionContext = createContext<DrillSessionValue>({
  locale: 'ca',
  setLocale: () => undefined,
  mode: 'study',
  setMode: () => undefined,
  outcomes: {},
  record: () => undefined,
  forget: () => undefined,
  reset: () => undefined,
  resets: 0,
})

export function translator(locale: Locale) {
  return (en: string, ca: string) => (locale === 'en' ? en : ca)
}

/** Session state plus the drill language, with `t(en, ca)`. */
export function useDrillSession() {
  const session = useContext(DrillSessionContext)
  return { ...session, t: translator(session.locale) }
}

export function partKey(drillId: string, partId: string) {
  return `${drillId}/${partId}`
}

/** Fixed decimals with a true minus sign; Catalan uses a decimal comma. */
export function num(value: number, decimals: number, locale: Locale): string {
  if (!Number.isFinite(value)) {
    return '∞'
  }
  const text = value.toFixed(decimals)
  const clean =
    Number(text) === 0 ? (0).toFixed(decimals) : text.replace('-', '−')
  return locale === 'ca' ? clean.replace('.', ',') : clean
}

/**
 * Reads a number typed in either language: `2 520`, `2.520` (Catalan
 * thousands), `2,5` (Catalan decimal), `2,520` (English thousands), `1e5`.
 */
export function parseNumber(raw: string, locale: Locale): number | null {
  let text = raw
    .trim()
    .replace(/[\s\u00a0\u202f]/g, '')
    .replace('−', '-')
  if (text.length === 0) {
    return null
  }
  if (locale === 'ca') {
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) {
      text = text.replace(/\./g, '')
    }
    text = text.replace(',', '.')
  } else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) {
    text = text.replace(/,/g, '')
  } else {
    text = text.replace(',', '.')
  }
  if (!/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(text)) {
    return null
  }
  const value = Number(text)
  return Number.isFinite(value) ? value : null
}

export function isWithin(value: number, answer: number, tolerance: number) {
  if (answer === 0) {
    return Math.abs(value) <= tolerance
  }
  return Math.abs(value - answer) <= tolerance * Math.abs(answer)
}

/** Null when the input cannot be read (no attempt is recorded then). */
export function grade(
  check: DrillCheck,
  input: string,
  locale: Locale,
): 'correct' | 'wrong' | null {
  if (check.kind === 'choice') {
    const index = Number(input)
    if (!Number.isInteger(index) || index < 0) {
      return null
    }
    return index === check.correct ? 'correct' : 'wrong'
  }
  const value = parseNumber(input, locale)
  if (value === null) {
    return null
  }
  return isWithin(value, check.answer, check.tolerance) ? 'correct' : 'wrong'
}

export interface ScoreTally {
  readonly correct: number
  readonly attempted: number
  readonly revealed: number
  readonly total: number
}

export function tally(
  outcomes: Readonly<Record<string, PartOutcome>>,
  keys: readonly string[],
): ScoreTally {
  let correct = 0
  let attempted = 0
  let revealed = 0
  for (const key of keys) {
    const outcome = outcomes[key]
    if (outcome === undefined) continue
    if (outcome.status === 'revealed') {
      revealed++
    } else {
      attempted++
      if (outcome.status === 'correct') correct++
    }
  }
  return { correct, attempted, revealed, total: keys.length }
}

/** An SI value with prefix, with the decimal comma in Catalan. */
export function siIn(
  value: number,
  unit: string,
  locale: Locale,
  significant = 4,
) {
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
    [1e-15, 'f'],
  ]
  const size = Math.abs(value)
  if (size === 0) {
    return `0 ${unit}`
  }
  const [factor, prefix] = prefixes.find(([f]) => size >= f * 0.9995) ?? [
    1e-15,
    'f',
  ]
  const scaled = value / factor
  const decimals = Math.max(
    0,
    significant - 1 - Math.floor(Math.log10(Math.abs(scaled))),
  )
  return `${num(scaled, Math.min(decimals, 4), locale)} ${prefix}${unit}`
}

/** A level in dB, or −∞ dB at a null. */
export function dbIn(
  value: number,
  decimals: number,
  locale: Locale,
  unit = 'dB',
) {
  return Number.isFinite(value)
    ? `${num(value, decimals, locale)} ${unit}`
    : `−∞ ${unit}`
}
