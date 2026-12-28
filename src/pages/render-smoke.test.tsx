import { renderToString } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { MathBlock, MathText } from '@/components/MathText.tsx'
import type { Locale } from '@/content/drill-types.ts'
import { getDrills } from '@/content/drills.ts'
import { workedProblems } from '@/content/problems.ts'
import { DrillSessionContext } from '@/lib/drill-session.ts'
import { SiteHeader } from '@/components/SiteHeader.tsx'
import { AntennasPage } from '@/pages/AntennasPage.tsx'
import { ExamPage } from '@/pages/ExamPage.tsx'
import { HomePage } from '@/pages/HomePage.tsx'
import { MatchingPage } from '@/pages/MatchingPage.tsx'
import { PhasorsPage } from '@/pages/PhasorsPage.tsx'
import { StandingWavesPage } from '@/pages/StandingWavesPage.tsx'
import { TransientsPage } from '@/pages/TransientsPage.tsx'
import { WaveguidesPage } from '@/pages/WaveguidesPage.tsx'
import { asked } from '@/content/finals.ts'
import { units } from '@/lib/routes.ts'

function render(path: string, locale: Locale = 'ca') {
  return renderToString(
    <DrillSessionContext.Provider
      value={{
        locale,
        setLocale: () => undefined,
        mode: 'study',
        setMode: () => undefined,
        outcomes: {},
        record: () => undefined,
        forget: () => undefined,
        reset: () => undefined,
        resets: 0,
      }}
    >
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/phasors" element={<PhasorsPage />} />
          <Route path="/matching" element={<MatchingPage />} />
          <Route path="/waveguides" element={<WaveguidesPage />} />
          <Route path="/antennas" element={<AntennasPage />} />
          <Route path="/transients" element={<TransientsPage />} />
          <Route path="/standing-waves" element={<StandingWavesPage />} />
          <Route path="/exams" element={<ExamPage />} />
          <Route path="/exams/:problemId" element={<ExamPage />} />
        </Routes>
      </MemoryRouter>
    </DrillSessionContext.Provider>,
  )
}

describe('every page renders with its figure', () => {
  it('home: wordmark, hero figure and the unit index', () => {
    const html = render('/')
    expect(html).toContain('aria-label="Bound to Radiate"')
    expect(html).toContain('aria-label="Antenna"')
    expect(html).toContain('href="/transients"')
    expect(html).toContain('href="/standing-waves"')
  })

  it('header renders navigation and theme toggle', () => {
    const html = renderToString(
      <MemoryRouter initialEntries={['/']}>
        <SiteHeader />
      </MemoryRouter>,
    )
    expect(html).toContain('aria-label="Switch to light theme"')
  })

  it('standing waves: the polar plane and the envelope', () => {
    const html = render('/standing-waves')
    expect(html).toContain('Polar plane of the reflection coefficient')
    expect(html).toContain('Voltage amplitude along the line')
  })

  it('transients: the bounce diagram', () => {
    expect(render('/transients')).toContain('Bounce diagram')
  })

  it.each(workedProblems.map((p) => [p.id, p] as const))(
    'worked problem %s opens on its first step',
    (id, problem) => {
      const html = render(`/exams/${id}`)
      expect(html).toContain(problem.steps[0]?.title ?? '?')
      expect(html).toContain('lang="ca"')
      expect(html).toContain('type="range"')
    },
  )
})

describe('the unit pages', () => {
  it.each(units.map((unit) => [unit.path, unit] as const))(
    '%s renders in English whatever the drill language is',
    (path) => {
      const html = render(path, 'ca')
      expect(html).toContain('<h1')
      expect(html).not.toContain('katex-error')
      const text = visibleText(html)
      expect(text).not.toMatch(/\$/)
      expect(text).not.toMatch(/NaN|undefined|Infinity/)
      expect(text).not.toMatch(/Càrrega|Freqüència|Guany/)
    },
  )

  it.each(units.map((unit) => unit.path))(
    '%s: every entry of its contents exists, and typography is clean',
    (path) => {
      const html = render(path)
      const anchors = [...html.matchAll(/href="#([\w-]+)"/g)].map((m) => m[1])
      expect(anchors.length).toBeGreaterThan(4)
      for (const id of anchors) {
        expect(html).toContain(`id="${id ?? ''}"`)
      }
      expect(visibleText(html)).not.toMatch(BANNED)
    },
  )

  it.each(['/phasors', '/matching', '/waveguides', '/antennas'])(
    '%s links to its drills',
    (path) => {
      expect(render(path)).toContain('href="/exams/')
    },
  )

  it('sends every row of the finals table to a section that exists', () => {
    for (const row of asked) {
      const [path, hash] = row.to.split('#')
      const html = render(path ?? '/')
      if (hash !== undefined) {
        expect(html, row.to).toContain(`id="${hash}"`)
      }
    }
  })
})

describe('worked problems stay on their line', () => {
  it.each(workedProblems.map((p) => [p.id, p] as const))(
    '%s: every probe sits between the load and the input',
    (_id, problem) => {
      for (const step of problem.steps) {
        expect(step.probeWl).toBeGreaterThanOrEqual(0)
        expect(step.probeWl).toBeLessThanOrEqual(problem.circuit.lengthWl)
        if (step.answers !== undefined) {
          expect(problem.statement[step.answers]).toBeDefined()
        }
      }
    },
  )
})

/** Visible HTML text only: KaTeX MathML annotations and markup stripped. */
function visibleText(html: string): string {
  return html
    .replace(/<annotation[^>]*>[\s\S]*?<\/annotation>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

const BANNED = /[\u2014\u2013\u2018\u2019\u201c\u201d]|NaN|undefined|Infinity/

describe('antenna drill', () => {
  it.each([
    ['ca', "Problemes d'examen, apartat per apartat"],
    ['en', 'Exam problems, one part at a time'],
  ] as const)('hub in %s lists every drill', (locale, heading) => {
    const text = visibleText(render('/exams', locale))
    expect(text).toContain(heading)
    for (const drill of getDrills(locale)) {
      expect(text).toContain(drill.title)
    }
  })

  for (const locale of ['ca', 'en'] as const) {
    it.each(getDrills(locale).map((d) => [d.id, d] as const))(
      `drill %s opens in ${locale} with its first part and figure`,
      (id, drill) => {
        const html = render(`/exams/${id}`, locale)
        const text = visibleText(html)
        expect(text).toContain(drill.title)
        expect(text).toContain(
          drill.parts[0]?.question
            .replace(/\$[^$]*\$/g, '')
            .trim()
            .slice(0, 12) ?? '?',
        )
        expect(html).toContain(`lang="${drill.statementLang}"`)
        expect(html).not.toContain('katex-error')
        expect(text).not.toMatch(/\$/)
        expect(text).not.toMatch(BANNED)
      },
    )
  }

  it.each(['ca', 'en'] as const)(
    'every drill string in %s renders as clean math and prose',
    (locale) => {
      const drills = getDrills(locale)
      expect(drills.length).toBeGreaterThanOrEqual(8)
      for (const drill of drills) {
        const html = renderToString(
          <>
            <MathText text={drill.title} />
            <MathText text={drill.scene} />
            <MathText text={drill.source.detail} />
            {drill.statement.map((s) => (
              <MathText key={s} text={s} />
            ))}
            {drill.givens.map((g) => (
              <div key={g.label}>
                <MathText text={g.label} />
                <MathText text={g.value} />
              </div>
            ))}
            {drill.parts.map((p) => (
              <div key={p.id}>
                <MathText text={p.question} />
                <MathText text={p.hint} />
                <MathText text={p.why} />
                <MathBlock latex={p.equation} />
                <MathBlock latex={p.result} />
                {p.trap === undefined ? null : <MathText text={p.trap} />}
                {p.check.kind === 'choice'
                  ? p.check.options.map((o) => <MathText key={o} text={o} />)
                  : null}
              </div>
            ))}
          </>,
        )
        expect(html, drill.id).not.toContain('katex-error')
        const text = visibleText(html)
        expect(text, drill.id).not.toMatch(/\$/)
        expect(text, drill.id).not.toMatch(BANNED)
      }
    },
  )
})
