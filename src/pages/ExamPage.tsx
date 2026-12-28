import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { SliderControl } from '@/components/controls.tsx'
import { EnvelopePlot } from '@/components/figures/EnvelopePlot.tsx'
import { PlaneMarks } from '@/components/figures/PlaneMarks.tsx'
import { PolarPlane } from '@/components/figures/PolarPlane.tsx'
import { DrillHub, DrillView } from '@/components/drill/DrillViews.tsx'
import { MathBlock, MathText } from '@/components/MathText.tsx'
import { getDrill } from '@/content/drills.ts'
import {
  type ProblemStep,
  type WorkedProblem,
  workedProblemsFor,
} from '@/content/problems.ts'
import { solveLine } from '@/domain/lines/sinusoidal.ts'
import { fixed } from '@/lib/format.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { cn } from '@/lib/utils.ts'
import { NotFoundPage } from '@/pages/NotFoundPage.tsx'

function ExamPage() {
  const { problemId } = useParams()
  const { locale } = useLocale()
  if (problemId === undefined) {
    return <DrillHub />
  }
  const problems = workedProblemsFor(locale)
  const problem = problems.find((p) => p.id === problemId)
  if (problem !== undefined) {
    // A new problem starts at its first step.
    return (
      <ProblemView key={problem.id} problem={problem} problems={problems} />
    )
  }
  const drill = getDrill(problemId, locale)
  if (drill === undefined) {
    return <NotFoundPage />
  }
  return <DrillView key={drill.id} drill={drill} />
}

function ProblemView({
  problem,
  problems,
}: {
  readonly problem: WorkedProblem
  readonly problems: ReadonlyArray<WorkedProblem>
}) {
  const { locale, t } = useLocale()
  const [stepIndex, setStepIndex] = useState(0)
  const step = problem.steps[stepIndex] ?? problem.steps[0]
  const [probe, setProbe] = useState<{ step: number; wl: number } | null>(null)
  const probeWl =
    probe !== null && probe.step === stepIndex ? probe.wl : (step?.probeWl ?? 0)
  const solution = useMemo(() => solveLine(problem.circuit), [problem])

  if (step === undefined) {
    return null
  }
  const last = problem.steps.length - 1

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-24 sm:px-6">
      <div className="pt-8 sm:pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[11.5px] uppercase tracking-[0.09em] text-muted-foreground">
            {problem.exam}
          </p>
          <nav
            aria-label={t('Worked problems', 'Problemes resolts')}
            className="flex flex-wrap gap-2"
          >
            {problems.map((p) => (
              <Link
                key={p.id}
                to={`/exams/${p.id}`}
                aria-current={p.id === problem.id ? 'page' : undefined}
                className={cn(
                  'rounded-sm border px-3 py-2 text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  p.id === problem.id
                    ? 'border-foreground bg-foreground text-card'
                    : 'border-border-strong hover:border-foreground',
                )}
              >
                {p.shortExam}
              </Link>
            ))}
          </nav>
        </div>
        <h1 className="mt-3 text-balance font-serif text-[32px] font-semibold leading-tight tracking-tight sm:text-[40px]">
          {problem.title}
        </h1>
      </div>

      {/* The statement stays in view while the steps change. */}
      <section
        aria-label={t('Statement', 'Enunciat')}
        className="z-10 -mx-4 mt-5 sm:sticky sm:top-14 border-y border-border bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-sm sm:border sm:bg-card/95 sm:px-5"
      >
        <p className="text-[15px] leading-7">
          <MathText text={`$${problem.givens}$`} />
        </p>
        {step.answers !== undefined ? (
          <p
            lang={problem.statementLang}
            className="mt-1 text-[15px] leading-6"
          >
            <MathText text={problem.statement[step.answers] ?? ''} />
          </p>
        ) : null}
        <details className="mt-1">
          <summary className="cursor-pointer text-[13px] text-muted-foreground hover:text-foreground">
            {t('Full statement', 'Enunciat complet')}
          </summary>
          <p
            lang={problem.statementLang}
            className="mt-2 max-h-[30svh] overflow-y-auto text-[15px] leading-6"
          >
            {problem.statement.map((sentence, index) => (
              <span
                key={sentence}
                className={cn(
                  index === step.answers &&
                    'rounded-sm bg-incident/10 box-decoration-clone',
                )}
              >
                <MathText text={sentence} />{' '}
              </span>
            ))}
          </p>
        </details>
      </section>

      <section className="plate mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1 basis-64">
            <label
              htmlFor="exam-step"
              className="font-mono text-xs font-medium uppercase tracking-wider text-incident-ink"
            >
              {t(
                `Step ${String(stepIndex + 1)} of ${String(problem.steps.length)}`,
                `Pas ${String(stepIndex + 1)} de ${String(problem.steps.length)}`,
              )}
            </label>
            <select
              id="exam-step"
              className="block w-full max-w-[26rem] cursor-pointer bg-transparent py-1 font-serif text-lg font-semibold sm:text-[22px]"
              value={stepIndex}
              onChange={(event) => setStepIndex(Number(event.target.value))}
            >
              {problem.steps.map((item, index) => (
                <option
                  key={item.title}
                  value={index}
                  className="bg-card text-foreground"
                >
                  {item.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex(stepIndex - 1)}
              className="inline-flex items-center gap-2 rounded-sm border border-border-strong px-3 py-2 text-sm enabled:hover:border-foreground disabled:opacity-40 focus-visible:outline-ring"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />{' '}
              {t('Previous', 'Anterior')}
            </button>
            <button
              type="button"
              disabled={stepIndex === last}
              onClick={() => setStepIndex(stepIndex + 1)}
              className="inline-flex items-center gap-2 rounded-sm bg-foreground px-3 py-2 text-sm text-card enabled:hover:bg-foreground/90 disabled:opacity-40 focus-visible:outline-ring"
            >
              {t('Next step', 'Pas següent')}{' '}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div
          key={stepIndex}
          className="border-b border-border px-4 py-4 sm:px-5"
        >
          <p
            aria-live="polite"
            className="max-w-[68ch] text-pretty font-serif text-[21px] leading-snug"
          >
            <MathText text={step.prompt} />
          </p>
          <Calculation step={step} />
        </div>
        <figure className="plot-paper">
          <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="border-b border-border p-3 sm:p-4 lg:border-b-0 lg:border-r">
              <p className="mb-1 font-mono text-[12px] text-muted-foreground">
                {t('Polar ρ-plane', 'Pla polar ρ')}
              </p>
              <div className="mx-auto max-w-[460px]">
                <PolarPlane
                  rhoL={solution.rhoL}
                  lengthWl={problem.circuit.lengthWl}
                  alphaPerWl={0}
                  probeWl={probeWl}
                  onProbeChange={(wl) => {
                    setProbe({ step: stepIndex, wl })
                  }}
                  overlay={
                    <PlaneMarks marks={step.marks} rhoL={solution.rhoL} />
                  }
                />
              </div>
            </div>
            <div className="p-3 sm:p-4">
              <p className="mb-1 font-mono text-[12px] text-muted-foreground">
                {t(
                  'Voltage along the line, |V(z)|',
                  'Tensió al llarg de la línia, |V(z)|',
                )}
              </p>
              <EnvelopePlot
                solution={solution}
                probeWl={probeWl}
                onProbeChange={(wl) => {
                  setProbe({ step: stepIndex, wl })
                }}
                unit={
                  problem.circuit.amplitude === 'rms'
                    ? t('V rms', 'V ef.')
                    : t('V peak', 'V pic')
                }
                generatorLabel={problem.generatorLabel}
                loadLabel={t('load, z = 0', 'càrrega, z = 0')}
              />
            </div>
          </div>
          <div className="border-t border-border bg-muted/75 px-4 py-3 sm:px-5">
            <div>
              <SliderControl
                label={t('Probe position $z$', 'Posició de la sonda $z$')}
                value={probeWl}
                min={0}
                max={problem.circuit.lengthWl}
                step={0.0025}
                display={
                  probeWl < 1e-9 ? '0' : `−${fixed(probeWl, 3, locale)}λ`
                }
                onChange={(wl) => {
                  setProbe({ step: stepIndex, wl })
                }}
              />
            </div>
          </div>
        </figure>
      </section>
    </div>
  )
}

function Calculation({ step }: { readonly step: ProblemStep }) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="mt-2 py-1 text-sm font-medium underline decoration-border-strong underline-offset-4 hover:decoration-foreground focus-visible:outline-ring"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open
          ? t('Hide calculation', 'Amaga el càlcul')
          : t('Show calculation and answer', 'Mostra el càlcul i la resposta')}
      </button>
      {open && (
        <>
          <p className="mt-3 max-w-[70ch] text-[17px] leading-[1.75]">
            <MathText text={step.body} />
          </p>
          {step.equation !== undefined ? (
            <MathBlock latex={step.equation} className="mt-3" />
          ) : null}
          {step.result !== undefined ? (
            <MathBlock latex={step.result} boxed className="mt-3" />
          ) : null}
        </>
      )}
    </>
  )
}
export { ExamPage }
