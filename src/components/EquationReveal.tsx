import { useState } from 'react'
import { MathBlock, MathText } from '@/components/MathText.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { cn } from '@/lib/utils.ts'

type EquationRevealProps = {
  /** What the equation says, in words, shown first. */
  readonly sentence: string
  readonly equation: string
  readonly className?: string
}

/** The meaning first; the symbols on request. */
function EquationReveal({
  sentence,
  equation,
  className,
}: EquationRevealProps) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  return (
    <div
      className={cn(
        'my-6 border-y border-border-strong bg-card/60 px-4 py-4 sm:px-5',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <p className="min-w-0 flex-1 basis-72 text-[17px] leading-7">
          <MathText text={sentence} />
        </p>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen((value) => !value)
          }}
          className="shrink-0 rounded-sm border border-border-strong bg-card px-3 py-2 text-[13px] text-foreground hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {open
            ? t('Hide formula', 'Amaga la fórmula')
            : t('Show formula', 'Mostra la fórmula')}
        </button>
      </div>
      {open ? (
        <MathBlock
          latex={equation}
          className="mt-3 border-t border-border pt-3"
        />
      ) : null}
    </div>
  )
}

export { EquationReveal }
