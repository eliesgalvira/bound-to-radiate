import { useId, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Eye, Lightbulb, RotateCcw, X } from 'lucide-react'
import { MathBlock, MathText } from '@/components/MathText.tsx'
import type { DrillPart } from '@/content/drill-types.ts'
import {
  grade,
  partKey,
  useDrillSession,
  type PartOutcome,
} from '@/lib/drill-session.ts'
import { cn } from '@/lib/utils.ts'

type Props = {
  readonly drillId: string
  readonly part: DrillPart
  readonly active: boolean
  readonly onActivate: () => void
  /** Label of the part to check first, when this question gives it away. */
  readonly waitsFor?: string | undefined
  /** The figure, shown inside the card on narrow screens. */
  readonly figure?: ReactNode
}

function StatusMark({
  outcome,
}: {
  readonly outcome: PartOutcome | undefined
}) {
  const { t } = useDrillSession()
  if (outcome === undefined) {
    return null
  }
  if (outcome.status === 'revealed') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11.5px] text-muted-foreground">
        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        {t('viewed', 'vista')}
      </span>
    )
  }
  return outcome.status === 'correct' ? (
    <span className="inline-flex items-center gap-1 font-mono text-[11.5px] text-reflected">
      <Check className="h-3.5 w-3.5" aria-hidden="true" />
      {t('right', 'correcte')}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 font-mono text-[11.5px] text-cursor">
      <X className="h-3.5 w-3.5" aria-hidden="true" />
      {t('wrong', 'incorrecte')}
    </span>
  )
}

function DrillPartCard({
  drillId,
  part,
  active,
  onActivate,
  waitsFor,
  figure,
}: Props) {
  const { t, locale, mode, outcomes, record, forget } = useDrillSession()
  const key = partKey(drillId, part.id)
  const outcome = outcomes[key]
  const [input, setInput] = useState('')
  const [unreadable, setUnreadable] = useState(false)
  const [hintOpen, setHintOpen] = useState(false)
  const inputId = useId()
  const panelId = useId()

  if (waitsFor !== undefined) {
    return (
      <li className="flex items-start gap-3 rounded-lg border border-dashed border-border-strong px-4 py-3.5 sm:px-5">
        <span className="mt-0.5 font-mono text-[13px] font-semibold text-muted-foreground">
          {part.label}
        </span>
        <span className="text-[15px] leading-7 text-muted-foreground">
          {t(
            `Opens after part ${waitsFor}, because it gives that answer away.`,
            `S'obre després de l'apartat ${waitsFor}, perquè en revela la resposta.`,
          )}
        </span>
      </li>
    )
  }

  const commit = () => {
    const verdict = grade(part.check, input, locale)
    if (verdict === null) {
      setUnreadable(true)
      return
    }
    setUnreadable(false)
    const answer =
      part.check.kind === 'choice'
        ? (part.check.options[Number(input)] ?? input)
        : input
    record(key, { status: verdict, answer })
  }

  return (
    <li
      className={cn(
        'rounded-lg border bg-card transition-colors',
        active ? 'border-foreground' : 'border-border',
      )}
    >
      <button
        type="button"
        aria-expanded={active}
        aria-controls={panelId}
        onClick={onActivate}
        className="flex w-full items-start gap-3 px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-5"
      >
        <span className="mt-0.5 font-mono text-[13px] font-semibold text-reflected">
          {part.label}
        </span>
        <span className="min-w-0 flex-1 text-[16px] leading-7">
          <MathText text={part.question} />
        </span>
        <span className="mt-1 flex shrink-0 items-center gap-2">
          <StatusMark outcome={outcome} />
          <ChevronDown
            className={cn(
              'h-4 w-4 text-muted-foreground transition-transform',
              active && 'rotate-180',
            )}
            aria-hidden="true"
          />
        </span>
      </button>

      {active ? (
        <div
          id={panelId}
          className="border-t border-border px-4 pb-5 pt-4 sm:px-5"
        >
          {figure !== undefined ? <div className="mb-5">{figure}</div> : null}

          {outcome === undefined ? (
            <div>
              {part.check.kind === 'numeric' ? (
                <form
                  className="flex flex-wrap items-end gap-2"
                  onSubmit={(event) => {
                    event.preventDefault()
                    commit()
                  }}
                >
                  <label
                    htmlFor={inputId}
                    className="w-full text-[13px] text-muted-foreground"
                  >
                    {t('Your answer', 'La teva resposta')}
                  </label>
                  <input
                    id={inputId}
                    inputMode="decimal"
                    autoComplete="off"
                    value={input}
                    onChange={(event) => {
                      setInput(event.target.value)
                      setUnreadable(false)
                    }}
                    className="w-40 rounded-md border border-border-strong bg-background px-3 py-1.5 font-mono text-[15px] text-foreground tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  />
                  {part.check.unit.length > 0 ? (
                    <span className="pb-1.5 font-mono text-[14px] text-muted-foreground">
                      <MathText text={part.check.unit} />
                    </span>
                  ) : null}
                  <button
                    type="submit"
                    className="rounded-md bg-foreground px-3.5 py-1.5 text-[14px] text-card hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {t('Check', 'Comprova')}
                  </button>
                </form>
              ) : (
                <div>
                  <p className="text-[13px] text-muted-foreground">
                    {t('Pick one option', 'Tria una opció')}
                  </p>
                  <div className="mt-2 grid gap-2">
                    {part.check.options.map((option, index) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={input === String(index)}
                        onClick={() => {
                          setInput(String(index))
                        }}
                        className={cn(
                          'flex items-start gap-3 rounded-md border px-3.5 py-2.5 text-left text-[15px] leading-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                          input === String(index)
                            ? 'border-foreground bg-foreground text-card'
                            : 'border-border bg-background hover:border-foreground',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="w-4 shrink-0 font-mono text-[13px] opacity-70"
                        >
                          {String.fromCharCode(65 + index)}
                        </span>
                        <MathText text={option} />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={input === ''}
                    onClick={commit}
                    className="mt-3 rounded-md bg-foreground px-3.5 py-1.5 text-[14px] text-card enabled:hover:bg-foreground/90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {t('Check', 'Comprova')}
                  </button>
                </div>
              )}
              {unreadable ? (
                <p className="mt-2 text-[13.5px] text-cursor" role="alert">
                  {t(
                    'That is not a number I can read. Type digits only, with a decimal point if needed.',
                    'No entenc aquest nombre. Escriu només xifres, amb coma decimal si cal.',
                  )}
                </p>
              ) : null}

              {mode === 'study' ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-expanded={hintOpen}
                    onClick={() => {
                      setHintOpen((open) => !open)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border-strong px-3 py-1.5 text-[13.5px] hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    {hintOpen
                      ? t('Hide hint', 'Amaga la pista')
                      : t('Hint', 'Pista')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      record(key, { status: 'revealed' })
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border-strong px-3 py-1.5 text-[13.5px] hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {t(
                      'Show solution, no score',
                      'Mostra la solució sense puntuar',
                    )}
                  </button>
                </div>
              ) : (
                <p className="mt-4 text-[13px] text-muted-foreground">
                  {t(
                    'Exam mode hides the hints and opens the solution when you check.',
                    "Mode examen: sense pistes, la solució s'obre en comprovar.",
                  )}
                </p>
              )}
              {mode === 'study' && hintOpen ? (
                <p className="mt-3 rounded-md border border-border bg-muted/60 px-3.5 py-2.5 text-[15px] leading-6">
                  <MathText text={part.hint} />
                </p>
              ) : null}
            </div>
          ) : (
            <div aria-live="polite">
              {outcome.status !== 'revealed' ? (
                <p
                  className={cn(
                    'text-[16px] font-medium',
                    outcome.status === 'correct'
                      ? 'text-reflected'
                      : 'text-cursor',
                  )}
                >
                  {outcome.status === 'correct'
                    ? t('Right.', 'Correcte.')
                    : t('Not quite.', 'Incorrecte.')}{' '}
                  <span className="font-normal text-foreground">
                    {t('Your answer:', 'La teva resposta:')}{' '}
                    <span className="font-mono">
                      <MathText text={outcome.answer} />
                    </span>
                  </span>
                </p>
              ) : null}
              <div className="mt-3 rounded-md border border-border bg-muted/60 px-4 py-3">
                <p className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-muted-foreground">
                  {t('Solution', 'Solució')}
                </p>
                <MathBlock latex={part.result} className="mt-1" />
              </div>
              <p className="mt-4 max-w-[70ch] text-[16.5px] leading-[1.75]">
                <MathText text={part.why} />
              </p>
              <MathBlock latex={part.equation} className="mt-3" />
              {part.trap !== undefined ? (
                <p className="mt-4 rounded-md border border-cursor/60 bg-card px-4 py-2.5 text-[15px] leading-6">
                  <span className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-cursor">
                    {t('Exam trap', "Parany d'examen")}
                  </span>
                  <br />
                  <MathText text={part.trap} />
                </p>
              ) : null}
              {mode === 'study' ? (
                <button
                  type="button"
                  onClick={() => {
                    forget(key)
                    setInput('')
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Try again', 'Torna-ho a provar')}
                </button>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </li>
  )
}

export { DrillPartCard }
