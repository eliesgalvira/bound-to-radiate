import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { HeroFigure } from '@/components/figures/HeroFigure.tsx'
import { Logo } from '@/components/Logo.tsx'
import { MathText } from '@/components/MathText.tsx'
import { units } from '@/lib/routes.ts'
import { cn } from '@/lib/utils.ts'

function HomePage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-20 sm:px-6">
      <section className="pt-7 sm:pt-10">
        <h1 className="mx-auto max-w-[840px]">
          <Logo />
        </h1>
        <p className="mt-2 text-center font-serif text-[clamp(18px,5.25vw,30px)] leading-tight tracking-tight sm:mt-3">
          Guide the wave until it breaks free.
        </p>
        <div className="mt-6 sm:mt-8">
          <HeroFigure />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 sm:mt-6">
          <p className="max-w-[63ch] text-pretty text-[15px] leading-6 sm:text-base sm:leading-7">
            Swap the dipoles. The closer the match to the{' '}
            <MathText text={String.raw`$300\,\Omega$`} /> line, the smaller the
            dashed blue echo. An ideal antenna radiates the rest of the power.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              to="/standing-waves"
              className="inline-flex items-center gap-3 rounded-sm bg-foreground px-4 py-3 text-sm font-medium text-card hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Standing waves{' '}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/exams/june-2026-p3"
              className="inline-flex items-center gap-2 py-2 text-sm font-medium underline decoration-border-strong underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Worked exams
            </Link>
            <Link
              to="/exams"
              className="inline-flex items-center gap-2 py-2 text-sm font-medium underline decoration-border-strong underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Antenna drill
            </Link>
          </div>
        </div>
      </section>
      <section className="mt-14 sm:mt-20" aria-labelledby="units-heading">
        <h2
          id="units-heading"
          className="font-serif text-[32px] font-semibold tracking-tight sm:text-[38px]"
        >
          Unit index
        </h2>
        <ol className="mt-3 border-t border-foreground">
          {units.map((unit) => {
            const body = (
              <>
                <span
                  className={cn(
                    'font-mono text-base tabular-nums',
                    unit.path === null
                      ? 'text-muted-foreground'
                      : 'text-incident-ink',
                  )}
                >
                  {unit.number}
                </span>
                <span className="min-w-0">
                  <span className="block font-serif text-[22px] font-semibold leading-snug sm:text-[24px]">
                    <MathText text={unit.title} />
                  </span>
                  <span className="mt-0.5 block text-[15px] leading-6 text-muted-foreground">
                    <MathText text={unit.tagline} />
                  </span>
                </span>
                <span className="text-[13px] leading-5 text-muted-foreground max-md:col-start-2 md:text-right">
                  {unit.tema}
                  <br className="max-md:hidden" /> {unit.weight}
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
                      Open unit{' '}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : (
                    'Planned'
                  )}
                </span>
              </>
            )
            const row =
              'grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 px-2 py-5 md:px-4 md:grid-cols-[4rem_minmax(0,1fr)_12rem_8rem]'
            return (
              <li key={unit.number} className="border-b border-border">
                {unit.path !== null ? (
                  <Link
                    to={unit.path}
                    className={cn(
                      row,
                      'bg-card/65 transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    )}
                  >
                    {body}
                  </Link>
                ) : (
                  <div className={cn(row, 'text-muted-foreground')}>{body}</div>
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
