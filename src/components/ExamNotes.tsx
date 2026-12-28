import { ProseSection } from '@/components/LessonLayout.tsx'
import { MathText } from '@/components/MathText.tsx'
import type { DrillTopic } from '@/content/drill-types.ts'
import { getDrills } from '@/content/drills.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'

type Props = {
  readonly id: string
  /** How often the finals ask for this. */
  readonly asked: string
  readonly given: readonly string[]
  readonly missing: readonly string[]
  readonly traps: readonly string[]
  readonly topics: readonly DrillTopic[]
}

function Notes({
  title,
  items,
}: {
  readonly title: string
  readonly items: readonly string[]
}) {
  return (
    <div>
      <h3 className="font-serif text-xl font-semibold">{title}</h3>
      <ul className="mt-2 list-disc space-y-2 pl-5 marker:text-muted-foreground">
        {items.map((item) => (
          <li key={item}>
            <MathText text={item} />
          </li>
        ))}
      </ul>
    </div>
  )
}

/** What the final asks, what its formula sheet gives, and the practice. */
function ExamNotes({ id, asked, given, missing, traps, topics }: Props) {
  const { locale, t } = useLocale()
  const drills = getDrills(locale).filter((drill) =>
    topics.includes(drill.topic),
  )
  return (
    <ProseSection id={id} title={t('Exam reference', "Referència d'examen")}>
      <p>
        <MathText text={asked} />
      </p>
      <div className="space-y-7 text-[16px] leading-7">
        <Notes
          title={t('On the formula sheet', 'Al formulari')}
          items={given}
        />
        <Notes
          title={t('Not on the sheet', 'Fora del formulari')}
          items={missing}
        />
        <Notes title={t('Common mistakes', 'Errors freqüents')} items={traps} />
        <div>
          <h3 className="font-serif text-xl font-semibold">
            {t('Practice', 'Pràctica')}
          </h3>
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {drills.map((drill) => (
              <li key={drill.id}>
                <Link
                  to={`/exams/${drill.id}`}
                  className="flex items-baseline gap-4 py-2.5 hover:bg-card/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="w-9 shrink-0 font-mono text-[13px] font-medium text-incident-ink">
                    {drill.code}
                  </span>
                  <span className="min-w-0">{drill.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ProseSection>
  )
}

export { ExamNotes }
