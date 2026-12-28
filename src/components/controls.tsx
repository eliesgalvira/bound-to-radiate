import { useId } from 'react'
import { Pause, Play } from 'lucide-react'
import type { ReactNode } from 'react'
import { MathText } from '@/components/MathText.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { cn } from '@/lib/utils.ts'

type SliderControlProps = {
  /** The quantity, with inline math: "Load resistance $R_L$". */
  readonly label: string
  readonly value: number
  readonly min: number
  readonly max: number
  readonly step: number
  /** The value as shown, with its unit. */
  readonly display: string
  readonly onChange: (value: number) => void
  readonly hint?: string
  readonly disabled?: boolean
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  hint,
  disabled = false,
}: SliderControlProps) {
  const id = useId()
  const clamped = Math.min(max, Math.max(min, value))
  return (
    <div className={cn('min-w-0', disabled && 'opacity-45')}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm text-foreground">
          <MathText text={label} />
        </label>
        <output
          htmlFor={id}
          className="shrink-0 font-mono text-sm tabular-nums text-foreground"
        >
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={clamped}
        disabled={disabled}
        aria-valuetext={display}
        onChange={(event) => {
          onChange(Number(event.target.value))
        }}
      />
      {hint !== undefined ? (
        <p className="text-[13px] leading-5 text-muted-foreground">
          <MathText text={hint} />
        </p>
      ) : null}
    </div>
  )
}

type SegmentedProps<T extends string> = {
  readonly label: string
  readonly value: T
  readonly options: ReadonlyArray<{
    readonly value: T
    readonly label: ReactNode
  }>
  readonly onChange: (value: T) => void
  readonly size?: 'sm' | 'md'
}

/** A small set of exclusive choices, drawn in ink. */
function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  size = 'sm',
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex max-w-full items-stretch rounded-md border border-border-strong bg-background p-0.5"
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => {
              onChange(option.value)
            }}
            className={cn(
              'flex min-h-9 items-center justify-center gap-1.5 rounded-sm font-medium leading-tight transition-colors focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              size === 'sm'
                ? 'px-2 py-1.5 text-[13px] sm:px-3 sm:text-sm'
                : 'px-3.5 py-2 text-sm',
              active
                ? 'bg-foreground text-card'
                : 'text-foreground hover:bg-muted',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

type ChipProps = {
  readonly children: ReactNode
  readonly active: boolean
  readonly onClick: () => void
}

/** An exam preset. Pressed when the figure still matches it. */
function Chip({ children, active, onClick }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'min-h-9 rounded-sm border px-3 py-1 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        active
          ? 'border-foreground bg-foreground text-card'
          : 'border-border-strong text-foreground hover:border-foreground',
      )}
    >
      {children}
    </button>
  )
}

function PlayButton({
  playing,
  onToggle,
  label,
}: {
  readonly playing: boolean
  readonly onToggle: () => void
  readonly label: string
}) {
  const { t } = useLocale()
  const Icon = playing ? Pause : Play
  const action = playing ? t('Pause', 'Pausa') : t('Play', 'Reprodueix')
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={action + ' ' + label}
      title={action + ' ' + label}
      className="flex size-[42px] shrink-0 items-center justify-center rounded-full border border-border-strong bg-card transition-colors hover:border-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Icon aria-hidden="true" className="size-4 fill-current" />
    </button>
  )
}

export { Chip, PlayButton, Segmented, SliderControl }
