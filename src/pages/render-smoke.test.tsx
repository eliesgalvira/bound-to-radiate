import { renderToString } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { DrillSessionProvider } from '@/components/drill/DrillSessionProvider.tsx'
import { MathBlock, MathText } from '@/components/MathText.tsx'
import { SiteHeader } from '@/components/SiteHeader.tsx'
import type { Locale } from '@/content/drill-types.ts'
import { getDrills } from '@/content/drills.ts'
import { asked } from '@/content/finals.ts'
import { workedProblemsFor } from '@/content/problems.ts'
import { LocaleProvider } from '@/lib/locale.tsx'
import { localizedPath } from '@/lib/locale-context.ts'
import { unitsFor } from '@/lib/routes.ts'
import { AntennasPage } from '@/pages/AntennasPage.tsx'
import { ExamPage } from '@/pages/ExamPage.tsx'
import { HomePage } from '@/pages/HomePage.tsx'
import { MatchingPage } from '@/pages/MatchingPage.tsx'
import { PhasorsPage } from '@/pages/PhasorsPage.tsx'
import { StandingWavesPage } from '@/pages/StandingWavesPage.tsx'
import { TransientsPage } from '@/pages/TransientsPage.tsx'
import { WaveguidesPage } from '@/pages/WaveguidesPage.tsx'

function render(path: string, locale: Locale = 'ca') {
  return renderToString(
    <MemoryRouter initialEntries={[localizedPath(path, locale)]}>
      <LocaleProvider>
        <DrillSessionProvider>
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
        </DrillSessionProvider>
      </LocaleProvider>
    </MemoryRouter>,
  )
}

function renderHeader(path: string, locale: Locale = 'ca') {
  return renderToString(
    <MemoryRouter initialEntries={[localizedPath(path, locale)]}>
      <LocaleProvider>
        <SiteHeader />
      </LocaleProvider>
    </MemoryRouter>,
  )
}

describe('localizedPath preserves routes, hashes, and query language', () => {
  it('omits lang for default Catalan and sets ?lang=en for English', () => {
    expect(localizedPath('/matching', 'ca')).toBe('/matching')
    expect(localizedPath('/matching', 'en')).toBe('/matching?lang=en')
    expect(localizedPath('/matching#quarter', 'en')).toBe(
      '/matching?lang=en#quarter',
    )
    expect(localizedPath('/matching?lang=en#quarter', 'ca')).toBe(
      '/matching#quarter',
    )
    expect(localizedPath('/#units', 'en')).toBe('/?lang=en#units')
  })
})

describe('every page renders with its figure in ca and en', () => {
  it('home in ca: wordmark, hero figure, Catalan slogan, clean links', () => {
    const html = render('/', 'ca')
    expect(html).toContain('aria-label="Bound to Radiate"')
    expect(html).toContain('aria-label="Antena"')
    expect(html).toContain('Guia l&#x27;ona fins que s&#x27;alliberi.')
    expect(html).toContain('href="/transients"')
    expect(html).toContain('href="/standing-waves"')
    expect(html).not.toContain('?lang=en')
  })

  it('home in en: wordmark, hero figure, English slogan, ?lang=en links', () => {
    const html = render('/', 'en')
    expect(html).toContain('aria-label="Bound to Radiate"')
    expect(html).toContain('aria-label="Antenna"')
    expect(html).toContain('Guide the wave until it breaks free.')
    expect(html).toContain('href="/transients?lang=en"')
    expect(html).toContain('href="/standing-waves?lang=en"')
  })

  it('header renders CA | EN switcher and localized labels', () => {
    const caHtml = renderHeader('/matching', 'ca')
    expect(caHtml).toContain('aria-label="Canvia al tema clar"')
    expect(caHtml).toContain('lang="ca" aria-current="true"')
    expect(caHtml).toContain('href="/matching?lang=en"')

    const enHtml = renderHeader('/matching', 'en')
    expect(enHtml).toContain('aria-label="Switch to light theme"')
    expect(enHtml).toContain('lang="en" aria-current="true"')
    expect(enHtml).toContain('href="/exams?lang=en"')
  })

  it('standing waves renders localized polar plane and envelope', () => {
    const caHtml = render('/standing-waves', 'ca')
    expect(caHtml).toContain('Pla polar del coeficient de reflexió')
    expect(caHtml).toContain('Amplitud de tensió al llarg de la línia')

    const enHtml = render('/standing-waves', 'en')
    expect(enHtml).toContain('Polar plane of the reflection coefficient')
    expect(enHtml).toContain('Voltage amplitude along the line')
  })

  it('transients renders localized bounce diagram', () => {
    expect(render('/transients', 'ca')).toContain('Diagrama de rebots')
    expect(render('/transients', 'en')).toContain('Bounce diagram')
  })

  for (const locale of ['ca', 'en'] as const) {
    it.each(workedProblemsFor(locale).map((p) => [p.id, p] as const))(
      `worked problem %s opens on its first step in ${locale}`,
      (id, problem) => {
        const html = render(`/exams/${id}`, locale)
        expect(html).toContain(problem.steps[0]?.title ?? '?')
        expect(html).toContain(`lang="${problem.statementLang}"`)
        expect(html).toContain('type="range"')
        expect(html).not.toContain('katex-error')
        expect(visibleText(html)).not.toMatch(BANNED)
      },
    )
  }
})

describe('the unit pages in ca and en', () => {
  const unitPaths = unitsFor('ca').map((unit) => unit.path)

  for (const locale of ['ca', 'en'] as const) {
    it.each(unitPaths)(
      `%s renders cleanly in ${locale} with valid TOC and KaTeX`,
      (path) => {
        const html = render(path, locale)
        expect(html).toContain('<h1')
        expect(html).not.toContain('katex-error')
        const text = visibleText(html)
        expect(text).not.toMatch(/\$/)
        expect(text).not.toMatch(BANNED)

        const anchors = [...html.matchAll(/href="#([\w-]+)"/g)].map((m) => m[1])
        expect(anchors.length).toBeGreaterThan(4)
        for (const id of anchors) {
          expect(html).toContain(`id="${id ?? ''}"`)
        }

        if (locale === 'ca') {
          expect(text).toContain('En aquesta pàgina')
          expect(text).not.toMatch(
            /On this page|Show formula|Predict first|Exam reference|Exam presets/,
          )
        } else {
          expect(text).toContain('On this page')
          expect(text).not.toMatch(
            /En aquesta pàgina|Mostra la fórmula|Prediu primer|Referència d'examen/,
          )
        }
      },
    )
  }

  it.each(['/phasors', '/matching', '/waveguides', '/antennas'])(
    '%s links to its drills preserving ?lang=',
    (path) => {
      expect(render(path, 'ca')).toContain('href="/exams/')
      expect(render(path, 'en')).toMatch(/href="\/exams\/[^"]+\?lang=en"/)
    },
  )

  it('sends every row of the finals table to a section that exists', () => {
    for (const row of asked) {
      const [path, hash] = row.to.split('#')
      const html = render(path ?? '/', 'ca')
      if (hash !== undefined) {
        expect(html, row.to).toContain(`id="${hash}"`)
      }
    }
  })
})

describe('worked problems stay on their line', () => {
  for (const locale of ['ca', 'en'] as const) {
    it.each(workedProblemsFor(locale).map((p) => [p.id, p] as const))(
      `%s (${locale}): every probe sits between the load and the input`,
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
  }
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

describe('exam drills in ca and en', () => {
  it.each([
    ['ca', "Problemes d'examen, apartat per apartat"],
    ['en', 'Exam problems, one part at a time'],
  ] as const)('hub in %s lists every drill', (locale, heading) => {
    const html = render('/exams', locale)
    const text = visibleText(html)
    expect(text).toContain(heading)
    for (const drill of getDrills(locale)) {
      expect(text).toContain(drill.title)
    }
    if (locale === 'en') {
      expect(html).toMatch(/href="\/exams\/[^"]+\?lang=en"/)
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
