import type { ReactNode } from 'react'
import {
  LessonToc,
  LessonTocBar,
  type TocItem,
} from '@/components/LessonToc.tsx'
import { MathText } from '@/components/MathText.tsx'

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
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-24 sm:px-6">
      <LessonTocBar items={toc} />
      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_14rem]">
        <article className="min-w-0">
          <header
            id={toc[0]?.id}
            className="scroll-mt-28 pt-7 sm:pt-10 xl:scroll-mt-16"
          >
            <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-incident-ink">
              {eyebrow}
            </p>
            <h1 className="mt-2 text-balance font-serif text-[36px] font-semibold leading-[1.12] tracking-tight sm:text-[48px]">
              <MathText text={title} />
            </h1>
            <p className="mt-5 max-w-[68ch] text-pretty font-serif text-xl leading-[1.45] sm:text-[23px]">
              <MathText text={lead} />
            </p>
          </header>
          <div className="mt-6">{children}</div>
        </article>
        <aside className="hidden pt-10 xl:block">
          <LessonToc items={toc} />
        </aside>
      </div>
    </div>
  )
}

type ProseProps = {
  readonly id: string
  readonly title: string
  readonly children: ReactNode
}

/** A titled run of prose in the narrative column. */
function ProseSection({ id, title, children }: ProseProps) {
  return (
    <section
      id={id}
      className="mt-14 max-w-[70ch] scroll-mt-28 xl:scroll-mt-16"
    >
      <h2 className="font-serif text-[30px] font-semibold leading-tight tracking-tight">
        <MathText text={title} />
      </h2>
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
