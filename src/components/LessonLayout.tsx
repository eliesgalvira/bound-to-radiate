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
          <header id={toc[0]?.id} className="scroll-mt-24 pt-8 sm:pt-12">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.09em] text-muted-foreground">
              {eyebrow}
            </p>
            <h1 className="mt-2 font-serif text-[32px] font-semibold leading-tight sm:text-[40px]">
              <MathText text={title} />
            </h1>
            <p className="mt-4 max-w-[68ch] font-serif text-[19px] leading-8 sm:text-[21px]">
              <MathText text={lead} />
            </p>
          </header>
          <div className="mt-8">{children}</div>
        </article>
        <aside className="pt-12">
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
    <section id={id} className="mt-14 max-w-[70ch] scroll-mt-24">
      <h2 className="font-serif text-[26px] font-semibold leading-snug">
        <MathText text={title} />
      </h2>
      <div className="mt-3 space-y-4 text-[17px] leading-[1.75]">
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
