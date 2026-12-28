import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Locale } from '@/content/drill-types.ts'
import {
  DrillSessionContext,
  type DrillMode,
  type PartOutcome,
} from '@/lib/drill-session.ts'
import { localizedPath, useLocale } from '@/lib/locale-context.ts'

/** Holds the drill mode and every answer of this session, backed by the global URL locale. */
function DrillSessionProvider({ children }: { readonly children: ReactNode }) {
  const { locale } = useLocale()
  const location = useLocation()
  const navigate = useNavigate()
  const [mode, setMode] = useState<DrillMode>('study')
  const [outcomes, setOutcomes] = useState<
    Readonly<Record<string, PartOutcome>>
  >({})
  const [resets, setResets] = useState(0)

  const setLocale = useCallback(
    (next: Locale) => {
      navigate(localizedPath(location, next), { replace: true })
    },
    [location, navigate],
  )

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
    [locale, setLocale, mode, outcomes, resets],
  )
  return (
    <DrillSessionContext.Provider value={value}>
      {children}
    </DrillSessionContext.Provider>
  )
}

export { DrillSessionProvider }
