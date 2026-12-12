import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { MathText } from '@/components/MathText.tsx'
import { cn } from '@/lib/utils.ts'

export type TocItem = { readonly id: string; readonly title: string }

/** The section the reader is in: the last heading above a line near the top. */
function useActiveSection(items: ReadonlyArray<TocItem>) {
  const [active, setActive] = useState(items[0]?.id ?? '')
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let next = items[0]?.id ?? ''
      for (const item of items) {
        const element = document.getElementById(item.id)
        if (element !== null && element.getBoundingClientRect().top <= 140) {
          next = item.id
        }
      }
      setActive(next)
    }
    const schedule = () => {
      if (frame === 0) {
        frame = requestAnimationFrame(update)
      }
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [items])
  return active
}

function TocLinks({
  items,
  active,
  onNavigate,
}: {
  readonly items: ReadonlyArray<TocItem>
  readonly active: string
  readonly onNavigate?: () => void
}) {
  return (
    <ol className="border-t border-border-strong">
      {items.map((item, index) => (
        <li key={item.id}>
          <a
            href={`#${item.id}`}
            aria-current={item.id === active ? 'location' : undefined}
            onClick={onNavigate}
            className={cn(
              'flex items-baseline gap-3 border-b border-border py-2.5 text-sm leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              item.id === active
                ? 'font-medium text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'font-mono text-xs',
                item.id === active
                  ? 'text-incident-ink'
                  : 'text-muted-foreground',
              )}
            >
              {item.id === active ? '→' : String(index + 1).padStart(2, '0')}
            </span>
            <MathText text={item.title} />
          </a>
        </li>
      ))}
    </ol>
  )
}

/** Sticky table of contents on wide screens. */
function LessonToc({ items }: { readonly items: ReadonlyArray<TocItem> }) {
  const active = useActiveSection(items)
  return (
    <nav aria-label="On this page" className="sticky top-20 hidden xl:block">
      <p className="mb-3 font-mono text-xs uppercase tracking-[0.12em] text-muted-foreground">
        On this page
      </p>
      <TocLinks items={items} active={active} />
    </nav>
  )
}

/** The same list as a bar under the header on narrow screens. */
function LessonTocBar({ items }: { readonly items: ReadonlyArray<TocItem> }) {
  const active = useActiveSection(items)
  const [open, setOpen] = useState(false)
  const current = items.find((item) => item.id === active)
  return (
    <div className="sticky top-14 z-20 -mx-4 border-b border-border bg-background/95 px-4 backdrop-blur sm:-mx-6 sm:px-6 xl:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="toc-bar"
        onClick={() => {
          setOpen((value) => !value)
        }}
        className="flex h-11 w-full items-center gap-3 text-left text-sm text-muted-foreground"
      >
        <span className="min-w-0 flex-1 truncate">
          {open ? 'On this page' : <MathText text={current?.title ?? ''} />}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn('h-4 w-4 transition-transform', open && 'rotate-180')}
        />
      </button>
      {open ? (
        <div id="toc-bar" className="pb-3">
          <TocLinks
            items={items}
            active={active}
            onNavigate={() => {
              setOpen(false)
            }}
          />
        </div>
      ) : null}
    </div>
  )
}

export { LessonToc, LessonTocBar }
