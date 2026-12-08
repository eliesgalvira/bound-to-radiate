import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { SliderControl } from '@/components/controls.tsx'
import { EnvelopePlot } from '@/components/figures/EnvelopePlot.tsx'
import { PlaneMarks } from '@/components/figures/PlaneMarks.tsx'
import { PolarPlane } from '@/components/figures/PolarPlane.tsx'
import { MathBlock, MathText } from '@/components/MathText.tsx'
import { type WorkedProblem, workedProblems } from '@/content/problems.ts'
import { solveLine } from '@/domain/lines/sinusoidal.ts'
import { fixed } from '@/lib/format.ts'
import { cn } from '@/lib/utils.ts'
import { NotFoundPage } from '@/pages/NotFoundPage.tsx'

function ExamPage() {
  const { problemId } = useParams()
  const problem = workedProblems.find((p) => p.id === problemId)
  if (problem === undefined) {
    return <NotFoundPage />
  }
  // A new problem starts at its first step.
  return <ProblemView key={problem.id} problem={problem} />
}

function ProblemView({ problem }: { readonly problem: WorkedProblem }) {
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
          <nav aria-label="Worked problems" className="flex flex-wrap gap-2">
            {workedProblems.map((p) => (
              <Link
                key={p.id}
                to={`/exams/${p.id}`}
                aria-current={p.id === problem.id ? 'page' : undefined}
                className={cn(
                  'rounded-full border px-3 py-1 text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  p.id === problem.id
                    ? 'border-foreground bg-foreground text-card'
                    : 'border-border-strong hover:border-foreground',
                )}
              >
                {p.exam.split(', problems')[0]}
              </Link>
            ))}
          </nav>
        </div>
        <h1 className="mt-2 font-serif text-[30px] font-semibold leading-tight sm:text-[36px]">
          {problem.title}
        </h1>
      </div>

      {/* The statement stays in view while the steps change. */}
      <section
        aria-label="Statement"
        className="z-10 -mx-4 mt-5 sm:sticky sm:top-14 border-y border-border bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-lg sm:border sm:bg-card/95 sm:px-5"
      >
        <p className="text-[15px] leading-7">
          <MathText text={`$${problem.givens}$`} />
        </p>
        {step.answers !== undefined ? (
          <p lang="ca" className="mt-1 text-[15px] leading-6">
            <MathText text={problem.statement[step.answers] ?? ''} />
          </p>
        ) : null}
        <details className="mt-1">
          <summary className="cursor-pointer text-[13px] text-muted-foreground hover:text-foreground">
            Full statement
          </summary>
          <p
            lang="ca"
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

      <ol className="mt-6 flex flex-wrap gap-2" aria-label="Steps">
        {problem.steps.map((s, index) => (
          <li key={s.title}>
            <button
              type="button"
              aria-current={index === stepIndex ? 'step' : undefined}
              onClick={() => {
                setStepIndex(index)
              }}
              className={cn(
                'rounded-md border px-3 py-1.5 text-left text-[13.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                index === stepIndex
                  ? 'border-foreground bg-foreground text-card'
                  : 'border-border-strong hover:border-foreground',
              )}
            >
              <span className="font-mono tabular-nums">{index + 1}</span>{' '}
              {s.title}
            </button>
          </li>
        ))}
      </ol>

      <section
        aria-live="polite"
        className="mt-5 rounded-lg border border-border bg-card px-4 py-5 sm:px-6"
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          Step {stepIndex + 1} of {problem.steps.length}
        </p>
        <h2 className="mt-1 font-serif text-2xl font-semibold">{step.title}</h2>
        <p className="mt-3 max-w-[70ch] text-[17px] leading-[1.75]">
          <MathText text={step.body} />
        </p>
        {step.equation !== undefined ? (
          <MathBlock latex={step.equation} className="mt-3" />
        ) : null}
        {step.result !== undefined ? (
          <MathBlock latex={step.result} boxed className="mt-3" />
        ) : null}
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => {
              setStepIndex((index) => Math.max(0, index - 1))
            }}
            className="inline-flex items-center gap-2 rounded-md border border-border-strong px-3 py-1.5 text-[14px] enabled:hover:border-foreground disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </button>
          <button
            type="button"
            disabled={stepIndex === last}
            onClick={() => {
              setStepIndex((index) => Math.min(last, index + 1))
            }}
            className="inline-flex items-center gap-2 rounded-md bg-foreground px-3 py-1.5 text-[14px] text-card enabled:hover:bg-foreground/90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Next step
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      <figure className="mt-5 overflow-hidden rounded-lg border border-border bg-card">
        <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="border-b border-border p-3 sm:p-4 lg:border-b-0 lg:border-r">
            <p className="mb-1 font-mono text-[12px] text-muted-foreground">
              Polar ρ-plane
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
                overlay={<PlaneMarks marks={step.marks} rhoL={solution.rhoL} />}
              />
            </div>
          </div>
          <div className="p-3 sm:p-4">
            <p className="mb-1 font-mono text-[12px] text-muted-foreground">
              Voltage along the line, |V(z)|
            </p>
            <EnvelopePlot
              solution={solution}
              probeWl={probeWl}
              onProbeChange={(wl) => {
                setProbe({ step: stepIndex, wl })
              }}
              omegaT={null}
              unit={problem.circuit.amplitude === 'rms' ? 'V rms' : 'V peak'}
              generatorLabel={problem.generatorLabel}
              loadLabel="load, z = 0"
            />
          </div>
        </div>
        <div className="border-t border-border px-4 py-4 sm:px-5">
          <div className="max-w-md">
            <SliderControl
              label="Probe position $z$"
              value={probeWl}
              min={0}
              max={problem.circuit.lengthWl}
              step={0.0025}
              display={probeWl < 1e-9 ? '0' : `−${fixed(probeWl, 3)}λ`}
              onChange={(wl) => {
                setProbe({ step: stepIndex, wl })
              }}
            />
          </div>
        </div>
      </figure>
    </div>
  )
}

export { ExamPage }
