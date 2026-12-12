import type { ReactNode } from 'react'
import { MathText } from '@/components/MathText.tsx'
import { cn } from '@/lib/utils.ts'

type FigureShellProps = {
  readonly id?: string
  readonly title?: string
  readonly number?: string
  /** Right of the title: a mode switch or a short instruction. */
  readonly aside?: ReactNode
  readonly children: ReactNode
  readonly readouts?: ReactNode
  readonly controls?: ReactNode
  readonly className?: string
}

/**
 * Frame for every interactive figure: the drawing takes the full width,
 * computed readouts sit right under it, and the controls under those.
 */
function FigureShell({
  id,
  title,
  number,
  aside,
  children,
  readouts,
  controls,
  className,
}: FigureShellProps) {
  return (
    <figure
      id={id}
      className={cn(
        'plate scroll-mt-28 overflow-hidden xl:scroll-mt-16',
        className,
      )}
    >
      {title !== undefined || aside !== undefined ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-border px-3.5 py-3.5 sm:px-5">
          {title !== undefined ? (
            <h2 className="flex items-center gap-4 font-serif text-[20px] font-semibold leading-tight sm:text-[23px]">
              {number !== undefined ? (
                <span className="shrink-0 font-mono text-xs font-medium tracking-wider text-incident-ink max-sm:hidden">
                  FIG. {number}
                </span>
              ) : null}
              <MathText text={title} />
            </h2>
          ) : null}
          {aside}
        </div>
      ) : null}
      <div className="plot-paper min-w-0">{children}</div>
      {readouts !== undefined ? (
        <dl className="grid grid-cols-1 border-t border-border bg-background/50 min-[560px]:grid-cols-2 lg:grid-cols-3">
          {readouts}
        </dl>
      ) : null}
      {controls !== undefined ? (
        <div className="border-t border-border px-4 py-4 sm:px-5">
          {controls}
        </div>
      ) : null}
    </figure>
  )
}

type ReadoutProps = {
  readonly label: string
  readonly value: ReactNode
  readonly detail?: ReactNode
}

/** One computed number: what it is, its value, and how it was reached. */
function Readout({ label, value, detail }: ReadoutProps) {
  return (
    <div className="-mb-px -mr-px border-b border-r border-border px-4 py-3 sm:px-5">
      <dt className="font-mono text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-mono text-base font-medium tabular-nums leading-snug text-foreground">
        {value}
      </dd>
      {detail !== undefined ? (
        <dd className="mt-0.5 font-mono text-[12.5px] tabular-nums leading-5 text-muted-foreground">
          {detail}
        </dd>
      ) : null}
    </div>
  )
}

export { FigureShell, Readout }
