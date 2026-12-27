import { useState } from 'react'
import type { ReactNode } from 'react'
import { useDrillSession } from '@/lib/drill-session.ts'

/**
 * In a drill the figure can compute the answer being asked for, so its
 * numbers wait behind a button.
 */
function CoveredReadouts({
  covered,
  onOpen,
  children,
}: {
  readonly covered: boolean
  /** For figures that also print the numbers in the drawing. */
  readonly onOpen?: () => void
  readonly children: ReactNode
}) {
  const { t } = useDrillSession()
  const [open, setOpen] = useState(!covered)
  if (open) {
    return children
  }
  return (
    <div className="col-span-full px-4 py-3 sm:px-5">
      <dt className="sr-only">{t('Computed values', 'Valors calculats')}</dt>
      <dd>
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            onOpen?.()
          }}
          className="rounded-sm border border-border-strong bg-card px-3 py-2 text-[13px] hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t('Show the computed values', 'Mostra els valors calculats')}
        </button>
      </dd>
    </div>
  )
}

export { CoveredReadouts }
