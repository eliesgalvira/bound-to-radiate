import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import { Segmented } from '@/components/controls.tsx'
import { DrillFigure } from '@/components/drill/DrillFigure.tsx'
import { DrillPartCard } from '@/components/drill/DrillPartCard.tsx'
import { MathText } from '@/components/MathText.tsx'
import type {
  Drill,
  DrillPart,
  DrillSource,
  DrillTopic,
  Locale,
} from '@/content/drill-types.ts'
import { getDrills } from '@/content/drills.ts'
import { asked, FINALS } from '@/content/finals.ts'
import { workedProblems } from '@/content/problems.ts'
import {
  partKey,
  tally,
  useDrillSession,
  type DrillMode,
  type ScoreTally,
} from '@/lib/drill-session.ts'
import { useWide } from '@/lib/use-wide.ts'
import { cn } from '@/lib/utils.ts'

const TOPICS: readonly DrillTopic[] = [
  'circuits',
  'matching',
  'guides',
  'pattern',
  'directivity',
  'polarization',
  'link',
  'noise',
]

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

function useTopicLabel() {
  const { t } = useDrillSession()
  return (topic: DrillTopic) =>
    ({
      circuits: t('Phasors and decibels', 'Fasors i decibels'),
      matching: t('Impedance matching', "Adaptació d'impedàncies"),
      guides: t('Waveguides', "Guies d'ona"),
      pattern: t('Radiation pattern', 'Diagrama de radiació'),
      directivity: t('Directivity and area', 'Directivitat i àrea'),
      polarization: t('Polarization', 'Polarització'),
      link: t('Link budget', "Balanç d'enllaç"),
      noise: t('Noise', 'Soroll'),
    })[topic]
}

function SourceBadge({ source }: { readonly source: DrillSource }) {
  const { t } = useDrillSession()
  const text =
    source.kind === 'exam-style'
      ? t('Original problem, exam style', "Problema original, estil d'examen")
      : source.label
  return (
    <div className="flex flex-col gap-1">
      <span
        className={cn(
          'inline-flex w-fit items-center rounded-sm border px-2 py-0.5 font-mono text-[12px]',
          source.kind === 'past-exam'
            ? 'border-incident text-incident-ink'
            : source.kind === 'exam-style'
              ? 'border-reflected text-reflected'
              : 'border-border-strong text-foreground',
        )}
      >
        {text}
      </span>
      <span className="text-[13px] leading-5 text-muted-foreground">
        <MathText text={source.detail} />
      </span>
    </div>
  )
}

function ScoreLine({
  score,
  label,
}: {
  readonly score: ScoreTally
  readonly label: string
}) {
  const { t } = useDrillSession()
  return (
    <span className="font-mono text-[12.5px] tabular-nums text-muted-foreground">
      {label}{' '}
      <span className="text-foreground">
        {score.correct}/{score.attempted}
      </span>{' '}
      {t('right', 'correctes')}
      {score.revealed > 0
        ? t(
            `, ${String(score.revealed)} viewed`,
            `, ${String(score.revealed)} vistes`,
          )
        : ''}
      {t(`, of ${String(score.total)}`, `, de ${String(score.total)}`)}
    </span>
  )
}

function LanguageToggle() {
  const { locale, setLocale } = useDrillSession()
  return (
    <Segmented<Locale>
      label="Language / Idioma"
      value={locale}
      onChange={setLocale}
      size="sm"
      options={[
        { value: 'en', label: 'EN' },
        { value: 'ca', label: 'CA' },
      ]}
    />
  )
}

function ModeBar({ drills }: { readonly drills: readonly Drill[] }) {
  const { t, mode, setMode, outcomes, reset } = useDrillSession()
  const keys = drills.flatMap((d) => d.parts.map((p) => partKey(d.id, p.id)))
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-lg border border-border bg-card px-4 py-3">
      <Segmented<DrillMode>
        label={t('Mode', 'Mode')}
        value={mode}
        onChange={setMode}
        size="sm"
        options={[
          { value: 'study', label: t('Study', 'Estudi') },
          { value: 'exam', label: t('Exam', 'Examen') },
        ]}
      />
      <ScoreLine
        score={tally(outcomes, keys)}
        label={t('Session:', 'Sessió:')}
      />
      <button
        type="button"
        onClick={reset}
        className={cn(
          'ml-auto inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground',
          focusRing,
        )}
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        {t('Reset session', 'Reinicia la sessió')}
      </button>
    </div>
  )
}

function DrillHub() {
  const { t, locale, outcomes } = useDrillSession()
  const topicLabel = useTopicLabel()
  const drills = getDrills(locale)
  return (
    <div
      lang={locale}
      className="mx-auto max-w-[1120px] px-4 pb-24 pt-8 sm:px-6 sm:pt-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11.5px] uppercase tracking-[0.09em] text-muted-foreground">
          {t('Exam drill', "Simulacre d'examen")}
        </p>
        <LanguageToggle />
      </div>
      <h1 className="mt-1.5 font-serif text-[30px] font-semibold leading-tight sm:text-[38px]">
        {t(
          'Exam problems, one part at a time',
          "Problemes d'examen, apartat per apartat",
        )}
      </h1>
      <p className="mt-3 max-w-[68ch] font-serif text-[18px] leading-7 text-muted-foreground sm:text-[20px] sm:leading-8">
        {t(
          'Each part asks for a number or a choice before it shows the solution, the reason and the trap. Exam mode hides hints and keeps score for the session.',
          'Cada apartat demana un número o una opció abans de mostrar la solució, el perquè i el parany. En mode examen no hi ha pistes i la sessió porta el compte.',
        )}
      </p>
      <div className="mt-6">
        <ModeBar drills={drills} />
      </div>
      {TOPICS.map((topic) => {
        const group = drills.filter((d) => d.topic === topic)
        if (group.length === 0) return null
        return (
          <section key={topic} className="mt-10">
            <h2 className="font-serif text-[22px] font-semibold">
              {topicLabel(topic)}
            </h2>
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {group.map((drill) => (
                <li key={drill.id}>
                  <Link
                    to={`/exams/${drill.id}`}
                    className={cn(
                      'flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3.5 hover:bg-card/70',
                      focusRing,
                    )}
                  >
                    <span className="w-9 font-mono text-[13px] font-semibold text-incident-ink">
                      {drill.code}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16.5px] font-medium">
                        {drill.title}
                      </span>
                      <span className="block text-[14.5px] leading-6 text-muted-foreground">
                        <MathText text={drill.scene} />
                      </span>
                    </span>
                    <ScoreLine
                      score={tally(
                        outcomes,
                        drill.parts.map((p) => partKey(drill.id, p.id)),
                      )}
                      label=""
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      <WorkedOnTheLine />
      <AskedInFinals />
    </div>
  )
}

/** Question types by how many finals ask them, each with its lesson. */
function AskedInFinals() {
  const { t } = useDrillSession()
  return (
    <section className="mt-12">
      <h2 className="font-serif text-[22px] font-semibold">
        {t('What the finals ask', 'Què demanen els finals')}
      </h2>
      <p className="mt-1 text-[14.5px] leading-6 text-muted-foreground">
        {t(
          'Number of finals with each question, out of the eight from June 2023 to June 2026. Every line opens its lesson.',
          'En quants finals surt cada pregunta, dels vuit de juny de 2023 a juny de 2026. Cada línia obre la seva lliçó (en anglès).',
        )}
      </p>
      <ul className="mt-3 border-t border-border sm:columns-2 sm:gap-10">
        {asked.map((row) => (
          <li key={row.en} className="break-inside-avoid">
            <Link
              to={row.to}
              className={cn(
                'flex items-baseline gap-4 border-b border-border py-2.5 text-[15px] hover:bg-card/70',
                focusRing,
              )}
            >
              <span className="w-12 shrink-0 font-mono text-[13px] tabular-nums text-incident-ink">
                {row.finals} / {FINALS}
              </span>
              <span className="min-w-0">{t(row.en, row.ca)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function WorkedOnTheLine() {
  const { t } = useDrillSession()
  return (
    <section className="mt-10">
      <h2 className="font-serif text-[22px] font-semibold">
        {t('Worked on the line', 'Resolts sobre la línia')}
      </h2>
      <ul className="mt-3 divide-y divide-border border-y border-border">
        {workedProblems.map((problem) => (
          <li key={problem.id}>
            <Link
              to={`/exams/${problem.id}`}
              lang="en"
              className={cn('block py-3.5 hover:bg-card/70', focusRing)}
            >
              <span className="block text-[16.5px] font-medium">
                {problem.title}
              </span>
              <span className="block text-[14.5px] leading-6 text-muted-foreground">
                {problem.exam}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function DrillView({ drill }: { readonly drill: Drill }) {
  const { t, locale, mode, outcomes, resets } = useDrillSession()
  const wide = useWide()
  const topicLabel = useTopicLabel()
  const drills = getDrills(locale)
  const firstOpen = drill.parts.findIndex(
    (p) => outcomes[partKey(drill.id, p.id)] === undefined,
  )
  const [activeIndex, setActiveIndex] = useState(Math.max(0, firstOpen))
  const active = drill.parts[activeIndex]
  const index = drills.findIndex((d) => d.id === drill.id)
  const next = drills[(index + 1) % drills.length]
  const prev = drills[(index - 1 + drills.length) % drills.length]

  const isOpen = (id: string) => outcomes[partKey(drill.id, id)] === undefined
  const waitsFor = (part: DrillPart) =>
    part.after !== undefined && isOpen(part.after)
      ? drill.parts.find((p) => p.id === part.after)?.label
      : undefined

  // The figure computes the answers, so an exam is done without it.
  const figure =
    mode === 'exam' && drill.parts.some((p) => isOpen(p.id)) ? (
      <p className="rounded-lg border border-dashed border-border-strong px-4 py-3.5 text-[15px] leading-7 text-muted-foreground sm:px-5">
        {t(
          'Exam mode: the interactive figure can compute the answers, so it opens when every part is checked.',
          "Mode examen: la figura interactiva pot calcular les respostes i s'obre quan has comprovat tots els apartats.",
        )}
      </p>
    ) : (
      <DrillFigure
        key={`${drill.id}/${active?.id ?? ''}/${locale}/${mode}/${String(resets)}`}
        visual={drill.visual}
        {...(active?.preset === undefined ? {} : { preset: active.preset })}
        {...(active?.focus === undefined ? {} : { focus: active.focus })}
      />
    )

  return (
    <div lang={locale} className="mx-auto max-w-[1280px] px-4 pb-24 sm:px-6">
      <div className="pt-8 sm:pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label={t('Breadcrumb', 'Ruta')}
            className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-muted-foreground"
          >
            <Link to="/" className={cn('hover:text-foreground', focusRing)}>
              {t('Home', 'Inici')}
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to="/exams"
              className={cn('hover:text-foreground', focusRing)}
            >
              {t('Drill', 'Simulacre')}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">{drill.code}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <nav
              aria-label={t('Problems', 'Problemes')}
              className="flex flex-wrap items-center gap-1.5"
            >
              {drills.map((item) => (
                <Link
                  key={item.id}
                  to={`/exams/${item.id}`}
                  aria-current={item.id === drill.id ? 'page' : undefined}
                  title={item.title}
                  className={cn(
                    'rounded-md border px-2 py-0.5 font-mono text-[12px] transition-colors',
                    focusRing,
                    item.id === drill.id
                      ? 'border-foreground bg-foreground text-card'
                      : 'border-border-strong bg-card text-foreground hover:border-foreground',
                  )}
                >
                  {item.code}
                </Link>
              ))}
            </nav>
            <LanguageToggle />
          </div>
        </div>

        <p className="mt-6 font-mono text-[11.5px] uppercase tracking-[0.09em] text-muted-foreground">
          {drill.code} {topicLabel(drill.topic)}
        </p>
        <h1 className="mt-1.5 font-serif text-[28px] font-semibold leading-tight sm:text-[36px]">
          {drill.title}
        </h1>
        <p className="mt-3 max-w-[68ch] font-serif text-[18px] leading-7 text-muted-foreground sm:text-[20px] sm:leading-8">
          <MathText text={drill.scene} />
        </p>
        <div className="mt-4">
          <SourceBadge source={drill.source} />
        </div>
        <div className="mt-5">
          <ModeBar drills={[drill]} />
        </div>
      </div>

      <section
        aria-label={t('Statement', 'Enunciat')}
        className="mt-5 rounded-lg border border-border bg-card"
      >
        <div
          lang={drill.statementLang}
          className="space-y-2.5 px-4 py-4 text-[15.5px] leading-[1.7] sm:px-5"
        >
          {drill.statement.map((paragraph) => (
            <p key={paragraph} className="max-w-[80ch] overflow-x-auto">
              <MathText text={paragraph} />
            </p>
          ))}
        </div>
        <dl className="grid grid-cols-2 border-t border-border md:grid-cols-3 lg:grid-cols-6">
          {drill.givens.map((given) => (
            <div
              key={given.label}
              className="-mb-px -mr-px border-b border-r border-border px-3 py-2.5"
            >
              <dt className="text-[11.5px] leading-4 text-muted-foreground">
                <MathText text={given.label} />
              </dt>
              <dd className="mt-0.5 font-mono text-[13px] font-medium tabular-nums">
                <MathText text={given.value} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        <ol className="space-y-3" aria-label={t('Parts', 'Apartats')}>
          {drill.parts.map((part, i) => (
            <DrillPartCard
              key={`${part.id}/${locale}`}
              drillId={drill.id}
              part={part}
              waitsFor={waitsFor(part)}
              active={i === activeIndex}
              onActivate={() => {
                setActiveIndex(i)
              }}
              {...(!wide && i === activeIndex ? { figure } : {})}
            />
          ))}
        </ol>
        {wide ? (
          <div className="lg:sticky lg:top-16 lg:self-start">{figure}</div>
        ) : null}
      </div>

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        {prev !== undefined ? (
          <Link
            to={`/exams/${prev.id}`}
            className={cn(
              'inline-flex items-center gap-2 rounded-md border border-border-strong bg-card px-4 py-2 text-[14px] hover:border-foreground',
              focusRing,
            )}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono">{prev.code}</span> {prev.title}
          </Link>
        ) : null}
        <Link
          to="/exams"
          className={cn(
            'text-[14px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline',
            focusRing,
          )}
        >
          {t('All drills', 'Tots els problemes')}
        </Link>
        {next !== undefined ? (
          <Link
            to={`/exams/${next.id}`}
            className={cn(
              'inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2 text-[14px] text-card hover:bg-foreground/90',
              focusRing,
            )}
          >
            <span className="font-mono">{next.code}</span> {next.title}
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        ) : null}
      </footer>
    </div>
  )
}

export { DrillHub, DrillView }
