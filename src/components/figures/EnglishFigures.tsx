import { useContext, useMemo, type ReactNode } from 'react'
import { DrillSessionContext } from '@/lib/drill-session.ts'

/** Lessons are in English whatever language the drills are set to. */
function EnglishFigures({ children }: { readonly children: ReactNode }) {
  const session = useContext(DrillSessionContext)
  const value = useMemo(
    () => ({ ...session, locale: 'en' as const }),
    [session],
  )
  return (
    <DrillSessionContext.Provider value={value}>
      {children}
    </DrillSessionContext.Provider>
  )
}

export { EnglishFigures }
