import { useEffect, useState, type ReactNode } from 'react'
import { LessonToc } from '@/components/LessonToc.tsx'
import { MathText } from '@/components/MathText.tsx'
import type { TocItem } from '@/components/toc-rail.ts'
import { cn } from '@/lib/utils.ts'

/** The section whose heading was last scrolled past. */
function useActiveSection(items: ReadonlyArray<TocItem>): string {
  const [active, setActive] = useState(items[0]?.id ?? '')

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const pad = Number.parseFloat(
        window.getComputedStyle(document.documentElement).scrollPaddingTop,
      )
      const offset = Number.isFinite(pad) && pad > 0 ? pad + 8 : 128
      const line = window.scrollY + offset
      let next = items[0]?.id ?? ''

      for (const item of items) {
        const element = document.getElementById(item.id)
        if (element === null) continue
        if (element.getBoundingClientRect().top + window.scrollY <= line) {
          next = item.id
        } else {
          break
        }
      }

      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      ) {
        next = items[items.length - 1]?.id ?? next
      }

      setActive((current) => (current === next ? current : next))
    }

    const schedule = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(update)
      }
    }

    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('hashchange', schedule)
    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame)
      }
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('hashchange', schedule)
    }
  }, [items])

  return active
}

type LessonLayoutProps = {
  readonly eyebrow: string
  readonly title: string
  readonly lead: string
  readonly toc: ReadonlyArray<TocItem>
  readonly children: ReactNode
}

function LessonLayout({
  eyebrow,
  title,
  lead,
  toc,
  children,
}: LessonLayoutProps) {
  const activeId = useActiveSection(toc)

  return (
    <>
      <LessonToc items={toc} activeId={activeId} variant="mobile" />
      <div className="mx-auto max-w-[1280px] px-4 pb-24 sm:px-6">
        <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_15.5rem]">
          <article className="min-w-0">
            <header id={toc[0]?.id} className="pt-7 sm:pt-10">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-incident-ink">
                {eyebrow}
              </p>
              <h1 className="mt-2 text-balance font-serif text-[36px] font-semibold leading-[1.12] tracking-tight sm:text-[48px]">
                <MathText text={title} />
              </h1>
              <p className="mt-4 max-w-[66ch] text-pretty text-[18px] leading-[1.6] text-muted-foreground sm:text-[20px]">
                <MathText text={lead} />
              </p>
            </header>
            <div className="mt-6">{children}</div>
          </article>
          <aside className="hidden pt-10 xl:block">
            <LessonToc items={toc} activeId={activeId} variant="desktop" />
          </aside>
        </div>
      </div>
    </>
  )
}

type ProseProps = {
  readonly id: string
  readonly title: string
  readonly depth?: 1 | 2
  readonly children: ReactNode
}

/** A titled run of prose in the narrative column. */
function ProseSection({ id, title, depth = 1, children }: ProseProps) {
  return (
    <section
      id={id}
      className={cn('max-w-[70ch]', depth === 2 ? 'mt-9' : 'mt-14')}
    >
      {depth === 2 ? (
        <h3 className="font-serif text-[23px] font-semibold leading-snug tracking-tight">
          <MathText text={title} />
        </h3>
      ) : (
        <h2 className="font-serif text-[30px] font-semibold leading-tight tracking-tight">
          <MathText text={title} />
        </h2>
      )}
      <div className="mt-3 space-y-4 text-pretty text-[17px] leading-[1.75]">
        {children}
      </div>
    </section>
  )
}

/** A paragraph of prose with inline math. */
function P({ children }: { readonly children: string }) {
  return (
    <p>
      <MathText text={children} />
    </p>
  )
}

export { LessonLayout, P, ProseSection }
