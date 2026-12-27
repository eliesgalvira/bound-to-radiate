import { useMemo, useState, type ReactNode } from 'react'
import type { Locale } from '@/content/drill-types.ts'
import {
  DrillSessionContext,
  type DrillMode,
  type PartOutcome,
} from '@/lib/drill-session.ts'

/** Holds the drill language, the mode and every answer of this session. */
function DrillSessionProvider({ children }: { readonly children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('ca')
  const [mode, setMode] = useState<DrillMode>('study')
  const [outcomes, setOutcomes] = useState<
    Readonly<Record<string, PartOutcome>>
  >({})
  const [resets, setResets] = useState(0)
  const value = useMemo(
    () => ({
      locale,
      setLocale,
      mode,
      setMode,
      outcomes,
      record: (key: string, outcome: PartOutcome) => {
        setOutcomes((current) => ({ ...current, [key]: outcome }))
      },
      forget: (key: string) => {
        setOutcomes((current) =>
          Object.fromEntries(
            Object.entries(current).filter(([k]) => k !== key),
          ),
        )
      },
      reset: () => {
        setOutcomes({})
        setResets((count) => count + 1)
      },
      resets,
    }),
    [locale, mode, outcomes, resets],
  )
  return (
    <DrillSessionContext.Provider value={value}>
      {children}
    </DrillSessionContext.Provider>
  )
}

export { DrillSessionProvider }
