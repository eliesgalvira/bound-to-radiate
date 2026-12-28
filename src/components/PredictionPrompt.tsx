import { useState } from 'react'
import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import { MathText } from '@/components/MathText.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { cn } from '@/lib/utils.ts'

type PredictionPromptProps = {
  readonly id?: string
  readonly eyebrow: string
  readonly question: string
  readonly options: ReadonlyArray<string>
  readonly correct: number
  readonly explanation: string
  /** E.g. a button that loads the case on the workbench. */
  readonly action?: ReactNode
}

function PredictionPrompt({
  id,
  eyebrow,
  question,
  options,
  correct,
  explanation,
  action,
}: PredictionPromptProps) {
  const { t } = useLocale()
  const [chosen, setChosen] = useState<number | null>(null)
  return (
    <section id={id} className="plate my-10 px-4 py-5 sm:px-6">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-incident-ink">
        {eyebrow}
      </p>
      <p className="mt-2 max-w-[64ch] text-pretty font-serif text-[22px] leading-snug">
        <MathText text={question} />
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {options.map((option, index) => {
          const picked = chosen === index
          const right = index === correct
          return (
            <button
              key={option}
              type="button"
              aria-pressed={picked}
              onClick={() => {
                setChosen(index)
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-left text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                picked
                  ? 'border-foreground bg-foreground text-card'
                  : 'border-border-strong hover:border-foreground',
              )}
            >
              {picked ? (
                right ? (
                  <Check
                    className="h-4 w-4"
                    aria-label={t('right', 'correcte')}
                  />
                ) : (
                  <X
                    className="h-4 w-4"
                    aria-label={t('wrong', 'incorrecte')}
                  />
                )
              ) : null}
              <MathText text={option} />
            </button>
          )
        })}
      </div>
      {chosen !== null ? (
        <div className="mt-4 border-t border-border pt-4" aria-live="polite">
          <p className="max-w-[68ch] text-[16px] leading-7">
            <span className="font-medium">
              {chosen === correct
                ? t('Correct. ', 'Correcte. ')
                : t('Not quite. ', 'No del tot. ')}
            </span>
            <MathText text={explanation} />
          </p>
          {action !== undefined ? <div className="mt-3">{action}</div> : null}
        </div>
      ) : null}
    </section>
  )
}

export { PredictionPrompt }
