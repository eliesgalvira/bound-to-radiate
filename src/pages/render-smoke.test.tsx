import { renderToString } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { workedProblems } from '@/content/problems.ts'
import { ExamPage } from '@/pages/ExamPage.tsx'
import { HomePage } from '@/pages/HomePage.tsx'
import { StandingWavesPage } from '@/pages/StandingWavesPage.tsx'
import { TransientsPage } from '@/pages/TransientsPage.tsx'

function render(path: string) {
  return renderToString(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/transients" element={<TransientsPage />} />
        <Route path="/standing-waves" element={<StandingWavesPage />} />
        <Route path="/exams/:problemId" element={<ExamPage />} />
      </Routes>
    </MemoryRouter>,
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
