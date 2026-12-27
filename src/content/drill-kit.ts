import type { DrillCheck, Locale } from '@/content/drill-types.ts'

/** Helpers shared by the drill builders. */

export const tex = String.raw

type Translate = (en: string, ca: string) => string

export interface Kit {
  readonly t: Translate
  /** A number for TeX: fixed decimals, decimal comma in Catalan. */
  readonly n: (value: number, decimals: number) => string
}

export function kit(locale: Locale): Kit {
  return {
    t: (en, ca) => (locale === 'en' ? en : ca),
    n: (value, decimals) => {
      const text = value.toFixed(decimals)
      const clean = Number(text) === 0 ? (0).toFixed(decimals) : text
      return locale === 'ca' ? clean.replace('.', '{,}') : clean
    },
  }
}

export const numeric = (
  answer: number,
  tolerance: number,
  unit: string,
): DrillCheck => ({ kind: 'numeric', answer, tolerance, unit })

/**
 * A choice check. The first option is the right one; `position` is where
 * it is shown, so the right answer does not always sit on the same button.
 */
export function choice(
  options: readonly [string, ...string[]],
  position: number,
): DrillCheck {
  const [right, ...wrong] = options
  return {
    kind: 'choice',
    options: [...wrong.slice(0, position), right, ...wrong.slice(position)],
    correct: position,
  }
}
