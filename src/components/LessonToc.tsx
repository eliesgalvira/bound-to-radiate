import { useEffect, useRef, useState } from 'react'
import { AlignLeft, ChevronDown } from 'lucide-react'
import { MathText } from '@/components/MathText.tsx'
import {
  buildSteppedPath,
  type RailBox,
  type TocItem,
} from '@/components/toc-rail.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { cn } from '@/lib/utils.ts'

type RailGeometry = {
  readonly width: number
  readonly height: number
  readonly d: string
  readonly bounds: ReadonlyMap<
    string,
    { readonly top: number; readonly bottom: number }
  >
}

function measureRail(
  list: HTMLOListElement,
  items: ReadonlyArray<TocItem>,
): RailGeometry | undefined {
  const listRect = list.getBoundingClientRect()
  if (listRect.height <= 0) return undefined

  const boxes: Array<RailBox> = []
  const bounds = new Map<
    string,
    { readonly top: number; readonly bottom: number }
  >()

  for (const item of items) {
    const anchor = list.querySelector<HTMLAnchorElement>(
      `a[data-toc-id="${item.id}"]`,
    )
    if (anchor === null) continue

    const rect = anchor.getBoundingClientRect()
    const styles = window.getComputedStyle(anchor)
    const padTop = Number.parseFloat(styles.paddingTop) || 0
    const padBottom = Number.parseFloat(styles.paddingBottom) || 0
    const top = Math.max(0, rect.top - listRect.top + padTop)
    const bottom = Math.max(top + 1, rect.bottom - listRect.top - padBottom)
    const depth = item.depth ?? 1

    boxes.push({ top, bottom, depth })
    bounds.set(item.id, { top, bottom })
  }

  const path = buildSteppedPath(boxes)
  if (path === undefined) return undefined
  return {
    width: path.width,
    height: listRect.height,
    d: path.d,
    bounds,
  }
}

function plainTitle(text: string): string {
  return text
    .replace(/\$/g, '')
    .replace(/\\mathrm\{([^}]+)\}/g, '$1')
    .replace(/\\/g, '')
}

function ProgressCircle({
  value,
  total,
}: {
  readonly value: number
  readonly total: number
}) {
  const size = 18
  const strokeWidth = 1.6
  const radius = size / 2 - strokeWidth
  const circumference = 2 * Math.PI * radius
  const progress = (Math.max(0, value) / Math.max(1, total)) * circumference

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      className="size-[18px] shrink-0 text-incident-ink"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        className="stroke-current/25"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        stroke="currentColor"
        strokeDasharray={circumference}
        strokeDashoffset={circumference - progress}
        strokeLinecap="round"
        transform={`rotate(-90 ${String(size / 2)} ${String(size / 2)})`}
        className="transition-all"
      />
    </svg>
  )
}

function TocList({
  items,
  activeId,
  onNavigate,
}: {
  readonly items: ReadonlyArray<TocItem>
  readonly activeId: string
  readonly onNavigate?: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const [rail, setRail] = useState<RailGeometry>()

  useEffect(() => {
    const list = listRef.current
    if (list === null) return

    let frame = 0
    const measure = () => {
      frame = 0
      const next = measureRail(list, items)
      if (next !== undefined) {
        setRail(next)
      }
    }

    const schedule = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(measure)
    }

    const observer = new ResizeObserver(schedule)
    observer.observe(list)
    schedule()
    window.addEventListener('resize', schedule)
    const fonts = document.fonts
    let cancelled = false
    if (fonts !== undefined) {
      fonts.ready.then(() => {
        if (!cancelled) schedule()
      })
    }

    return () => {
      cancelled = true
      if (frame !== 0) {
        window.cancelAnimationFrame(frame)
      }
      observer.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [items])

  useEffect(() => {
    const container = containerRef.current
    const list = listRef.current
    if (container === null || list === null) return

    const active = list.querySelector<HTMLAnchorElement>(
      `a[data-toc-id="${activeId}"]`,
    )
    if (active === null) return

    const activeRect = active.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()
    const activeTop = activeRect.top - containerRect.top + container.scrollTop
    const activeBottom = activeTop + activeRect.height
    const visibleTop = container.scrollTop
    const visibleBottom = visibleTop + container.clientHeight
    const scrollMargin = 28
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    if (
      activeTop < visibleTop + scrollMargin ||
      activeBottom > visibleBottom - scrollMargin
    ) {
      container.scrollTo({
        top: Math.max(
          0,
          activeTop - container.clientHeight / 2 + active.offsetHeight / 2,
        ),
        behavior: reduceMotion ? 'auto' : 'smooth',
      })
    }
  }, [activeId, rail])

  const activeBox = rail?.bounds.get(activeId)

  return (
    <div
      ref={containerRef}
      data-toc-container="true"
      className="relative max-h-[55vh] overflow-y-auto py-2 [scrollbar-width:none] xl:max-h-[calc(100svh-8.5rem)]"
    >
      {rail === undefined ? null : (
        <svg
          data-toc-rail="true"
          aria-hidden="true"
          width={rail.width}
          height={rail.height}
          viewBox={`0 0 ${String(rail.width)} ${String(rail.height)}`}
          className="pointer-events-none absolute left-0 top-2 overflow-visible"
        >
          <path
            d={rail.d}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth={1.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {activeBox === undefined ? null : (
            <path
              data-toc-track="true"
              d={rail.d}
              fill="none"
              stroke="var(--incident)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-[clip-path] duration-200 ease-out"
              style={{
                clipPath: `polygon(-2px ${String(activeBox.top)}px, ${String(rail.width + 2)}px ${String(activeBox.top)}px, ${String(rail.width + 2)}px ${String(activeBox.bottom)}px, -2px ${String(activeBox.bottom)}px)`,
              }}
            />
          )}
        </svg>
      )}
      <ol
        ref={listRef}
        className={cn(
          'relative flex flex-col',
          rail === undefined && 'border-l border-border',
        )}
      >
        {items.map((item) => {
          const active = item.id === activeId
          const nested = item.depth === 2
          return (
            <li key={item.id} className="relative">
              <a
                href={`#${item.id}`}
                data-toc-id={item.id}
                aria-current={active ? 'location' : undefined}
                onClick={onNavigate}
                className={cn(
                  'block py-1.5 pr-2 text-[0.9rem] leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  nested ? 'pl-7' : 'pl-4',
                  active
                    ? 'font-medium text-incident-ink'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <MathText text={item.title} />
              </a>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** Sticky stepped-rail contents on desktop, sticky progress bar + overlay popover on mobile. */
function LessonToc({
  items,
  activeId,
  variant,
}: {
  readonly items: ReadonlyArray<TocItem>
  readonly activeId: string
  readonly variant: 'desktop' | 'mobile'
}) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  const drawerRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (variant !== 'mobile' || !open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        drawerRef.current !== null &&
        !drawerRef.current.contains(event.target)
      ) {
        setOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [variant, open])

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId),
  )
  const onThisPage = t('On this page', 'En aquesta pàgina')
  const activeTitle = items[activeIndex]?.title ?? onThisPage

  if (variant === 'mobile') {
    return (
      <div
        ref={drawerRef}
        className="sticky top-14 z-20 border-b border-border bg-background/95 backdrop-blur xl:hidden"
        onBlur={(event) => {
          if (
            open &&
            event.relatedTarget instanceof Node &&
            !drawerRef.current?.contains(event.relatedTarget)
          ) {
            setOpen(false)
          }
        }}
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="lesson-toc-popover"
            aria-label={t(
              `On this page, section ${String(activeIndex + 1)} of ${String(items.length)}, ${plainTitle(activeTitle)}`,
              `En aquesta pàgina, secció ${String(activeIndex + 1)} de ${String(items.length)}, ${plainTitle(activeTitle)}`,
            )}
            onClick={() => {
              setOpen((value) => !value)
            }}
            className="flex h-11 w-full items-center gap-3 text-left text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ProgressCircle value={activeIndex + 1} total={items.length} />
            <span
              aria-hidden="true"
              className="shrink-0 font-mono text-xs tabular-nums"
            >
              {activeIndex + 1}/{items.length}
            </span>
            <span
              aria-hidden="true"
              className="min-w-0 flex-1 truncate text-foreground"
            >
              {open ? onThisPage : <MathText text={activeTitle} />}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'size-4 shrink-0 transition-transform',
                open && 'rotate-180 text-incident-ink',
              )}
            />
          </button>
        </div>
        {open ? (
          <div
            id="lesson-toc-popover"
            className="absolute inset-x-0 top-full border-b border-border bg-background shadow-[0_12px_28px_rgb(0_0_0/0.16)]"
          >
            <div className="mx-auto max-w-[1280px] px-4 py-1 sm:px-6">
              <TocList
                items={items}
                activeId={activeId}
                onNavigate={() => {
                  setOpen(false)
                }}
              />
            </div>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <nav
      aria-label={onThisPage}
      className="sticky top-20 hidden h-[calc(100svh-6rem)] flex-col py-2 xl:flex"
    >
      <div className="mb-2.5 flex items-center gap-2 text-muted-foreground">
        <AlignLeft className="size-4 shrink-0" aria-hidden="true" />
        <p className="text-sm font-medium">{onThisPage}</p>
      </div>
      <TocList items={items} activeId={activeId} />
    </nav>
  )
}

export { LessonToc }
