import { useEffect, useRef } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { DrillSessionProvider } from '@/components/drill/DrillSessionProvider.tsx'
import { SiteLayout } from '@/components/SiteLayout.tsx'
import { LocaleProvider } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'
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
  // Keep scroll position when only `?lang=` changes; scroll on mount, route, or hash navigation.
  const { pathname, search, hash, key } = useLocation()
  const prev = useRef<{
    pathname: string
    search: string
    hash: string
  } | null>(null)
  useEffect(() => {
    const previous = prev.current
    prev.current = { pathname, search, hash }
    const localeOnly =
      previous !== null &&
      previous.pathname === pathname &&
      previous.hash === hash &&
      previous.search !== search
    if (localeOnly) {
      return
    }
    if (hash !== '') {
      document.getElementById(hash.slice(1))?.scrollIntoView()
      return
    }
    window.scrollTo({ top: 0 })
  }, [pathname, search, hash, key])
  return null
}

function SkipLink() {
  const { t } = useLocale()
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:bg-card focus:px-4 focus:py-2 focus:text-sm"
    >
      {t('Skip to content', 'Vés al contingut')}
    </a>
  )
}

function App() {
  return (
    <BrowserRouter>
      <LocaleProvider>
        <SkipLink />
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
      </LocaleProvider>
    </BrowserRouter>
  )
}

export default App
