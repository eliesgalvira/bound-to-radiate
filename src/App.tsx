import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { DrillSessionProvider } from '@/components/drill/DrillSessionProvider.tsx'
import { SiteLayout } from '@/components/SiteLayout.tsx'
import { AntennasPage } from '@/pages/AntennasPage.tsx'
import { ExamPage } from '@/pages/ExamPage.tsx'
import { HomePage } from '@/pages/HomePage.tsx'
import { MatchingPage } from '@/pages/MatchingPage.tsx'
import { NotFoundPage } from '@/pages/NotFoundPage.tsx'
import { PhasorsPage } from '@/pages/PhasorsPage.tsx'
import { StandingWavesPage } from '@/pages/StandingWavesPage.tsx'
import { TransientsPage } from '@/pages/TransientsPage.tsx'
import { WaveguidesPage } from '@/pages/WaveguidesPage.tsx'

function ScrollToTop() {
  // `key` changes on every click, so a repeated link to a section works too.
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    if (hash !== '') {
      document.getElementById(hash.slice(1))?.scrollIntoView()
      return
    }
    window.scrollTo({ top: 0 })
  }, [pathname, hash, key])
  return null
}

function App() {
  return (
    <BrowserRouter>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:bg-card focus:px-4 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>
      <ScrollToTop />
      <DrillSessionProvider>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/phasors" element={<PhasorsPage />} />
            <Route path="/transients" element={<TransientsPage />} />
            <Route path="/standing-waves" element={<StandingWavesPage />} />
            <Route path="/matching" element={<MatchingPage />} />
            <Route path="/waveguides" element={<WaveguidesPage />} />
            <Route path="/antennas" element={<AntennasPage />} />
            <Route path="/exams" element={<ExamPage />} />
            <Route path="/exams/:problemId" element={<ExamPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </DrillSessionProvider>
    </BrowserRouter>
  )
}

export default App
