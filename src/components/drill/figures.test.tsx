import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DrillFigure } from '@/components/drill/DrillFigure.tsx'
import type { Locale } from '@/content/drill-types.ts'
import { getDrills } from '@/content/drills.ts'
import { DrillSessionContext } from '@/lib/drill-session.ts'
import { LocaleContext } from '@/lib/locale-context.ts'

function session(locale: Locale) {
  return {
    locale,
    setLocale: () => undefined,
    mode: 'study' as const,
    setMode: () => undefined,
    outcomes: {},
    record: () => undefined,
    forget: () => undefined,
    reset: () => undefined,
    resets: 0,
  }
}

describe('drill figures', () => {
  for (const locale of ['ca', 'en'] as const) {
    for (const drill of getDrills(locale)) {
      it(`${drill.code} ${drill.visual.kind} renders every part state in ${locale}`, () => {
        const states: {
          preset?: Readonly<Record<string, number>>
          focus?: string
        }[] = [
          {},
          ...drill.parts.map((part) => ({
            ...(part.preset === undefined ? {} : { preset: part.preset }),
            ...(part.focus === undefined ? {} : { focus: part.focus }),
          })),
        ]
        for (const state of states) {
          const html = renderToString(
            <LocaleContext.Provider value={locale}>
              <DrillSessionContext.Provider value={session(locale)}>
                <DrillFigure visual={drill.visual} {...state} />
              </DrillSessionContext.Provider>
            </LocaleContext.Provider>,
          )
          expect(html).not.toMatch(/NaN|undefined|Infinity/)
          expect(html).not.toContain('katex-error')
        }
      })
    }
  }
})
