import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { HeroFigure } from '@/components/figures/HeroFigure.tsx'
import { Logo } from '@/components/Logo.tsx'
import { MathText } from '@/components/MathText.tsx'
import { units } from '@/lib/routes.ts'
import { cn } from '@/lib/utils.ts'

function HomePage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-20 sm:px-6">
      <section className="pt-10 sm:pt-14">
        <h1 className="max-w-[1040px]">
          <Logo />
        </h1>
        <div className="mt-6 grid items-end gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="max-w-[62ch]">
            <p className="font-serif text-[28px] leading-tight sm:text-[32px]">
              Guide the wave until it breaks free.
            </p>
            <p className="mt-3 text-[17px] leading-7 text-foreground/90">
              A wave travels bound to the two conductors of a line. When the
              antenna at the end does not match the line impedance, part of the
              wave turns back and forms a standing wave. Match the two, and the
              wave leaves as radiation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/standing-waves"
              className="inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2.5 text-[15px] text-card hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Open the standing-wave workbench
            </Link>
            <Link
              to="/exams/june-2026-p3"
              className="inline-flex items-center gap-2 rounded-md border border-border-strong px-4 py-2.5 text-[15px] hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Work an exam problem
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <HeroFigure />
      </section>

      <section className="mt-16" aria-labelledby="units-heading">
        <h2
          id="units-heading"
          className="font-serif text-2xl font-semibold sm:text-[28px]"
        >
          Six units, in syllabus order
        </h2>
        <ol className="mt-5 border-t border-border">
          {units.map((unit) => {
            const body = (
              <>
                <span className="font-mono text-sm tabular-nums text-muted-foreground">
                  {unit.number}
                </span>
                <span className="min-w-0">
                  <span className="block font-serif text-xl font-semibold leading-snug">
                    <MathText text={unit.title} />
                  </span>
                  <span className="mt-1 block text-[15px] leading-6 text-muted-foreground">
                    <MathText text={unit.tagline} />
                  </span>
                </span>
                <span className="text-[13px] leading-5 text-muted-foreground max-md:col-start-2 md:text-right">
                  {unit.tema}
                  <br />
                  {unit.weight}
                </span>
                <span
                  className={cn(
                    'text-[13px] max-md:col-start-2 md:text-right',
                    unit.path !== null
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                  )}
                >
                  {unit.path !== null ? (
                    <span className="inline-flex items-center gap-1">
                      Open{' '}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : (
                    'Not written yet'
                  )}
                </span>
              </>
            )
            const row =
              'grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2 py-5 md:grid-cols-[3rem_minmax(0,1fr)_12rem_7rem]'
            return (
              <li key={unit.number} className="border-b border-border">
                {unit.path !== null ? (
                  <Link
                    to={unit.path}
                    className={cn(
                      row,
                      'rounded-sm transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    )}
                  >
                    {body}
                  </Link>
                ) : (
                  <div className={row}>{body}</div>
                )}
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}

export { HomePage }
