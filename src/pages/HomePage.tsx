import { ArrowRight } from 'lucide-react'
import { HeroFigure } from '@/components/figures/HeroFigure.tsx'
import { Logo } from '@/components/Logo.tsx'
import { MathText } from '@/components/MathText.tsx'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { unitsFor } from '@/lib/routes.ts'

function HomePage() {
  const { locale, t } = useLocale()
  const units = unitsFor(locale)
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-20 sm:px-6">
      <section className="pt-7 sm:pt-10">
        <h1 className="mx-auto max-w-[840px]">
          <Logo />
        </h1>
        <p className="mt-2 text-center font-serif text-[clamp(18px,5.25vw,30px)] leading-tight tracking-tight sm:mt-3">
          {t(
            'Guide the wave until it breaks free.',
            "Guia l'ona fins que s'alliberi.",
          )}
        </p>
        <div className="mt-6 sm:mt-8">
          <HeroFigure />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 sm:mt-6">
          <p className="max-w-[60ch] text-pretty text-[15px] leading-6 text-muted-foreground sm:text-base sm:leading-7">
            <MathText
              text={t(
                String.raw`Switch between the two dipoles. Matching the antenna to the $300\,\Omega$ line shrinks the dashed blue reflection and sends almost all incident power into radiation.`,
                String.raw`Canvia entre els dos dipols. Adaptar l'antena a la línia de $300\,\Omega$ redueix la reflexió blava discontínua i envia gairebé tota la potència incident a radiació.`,
              )}
            />
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              to="/standing-waves"
              className="inline-flex items-center gap-3 rounded-sm bg-foreground px-4 py-3 text-sm font-medium text-card hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t('Standing waves', 'Ones estacionàries')}{' '}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/exams/june-2026-p3"
              className="inline-flex items-center gap-2 py-2 text-sm font-medium underline decoration-border-strong underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t('Worked exams', 'Exàmens resolts')}
            </Link>
            <Link
              to="/exams"
              className="inline-flex items-center gap-2 py-2 text-sm font-medium underline decoration-border-strong underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t('Practice', 'Pràctica')}
            </Link>
          </div>
        </div>
      </section>
      <section
        id="units"
        className="mt-14 scroll-mt-20 sm:mt-20"
        aria-labelledby="units-heading"
      >
        <h2
          id="units-heading"
          className="font-serif text-[32px] font-semibold tracking-tight sm:text-[38px]"
        >
          {t('Units', 'Temes')}
        </h2>
        <p className="mt-1 text-[15px] leading-6 text-muted-foreground">
          {t(
            'Exam weights are averages across the eight finals from June 2023 to June 2026.',
            "Els pesos d'examen són mitjanes dels vuit finals de juny de 2023 a juny de 2026.",
          )}
        </p>
        <ol className="mt-3 border-t border-foreground">
          {units.map((unit) => (
            <li key={unit.number} className="border-b border-border">
              <Link
                to={unit.path}
                className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 bg-card/65 px-2 py-5 transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:grid-cols-[4rem_minmax(0,1fr)_12rem_8rem] md:px-4"
              >
                <span className="font-mono text-base tabular-nums text-incident-ink">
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
                <span className="inline-flex items-center gap-1 text-[13px] max-md:col-start-2 md:justify-self-end">
                  {t('Open', 'Obre')}{' '}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

export { HomePage }
