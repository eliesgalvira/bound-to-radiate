import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { DrillSessionProvider } from '@/components/drill/DrillSessionProvider.tsx'
import { SiteLayout } from '@/components/SiteLayout.tsx'
import { ExamPage } from '@/pages/ExamPage.tsx'
import { HomePage } from '@/pages/HomePage.tsx'
import { NotFoundPage } from '@/pages/NotFoundPage.tsx'
import { StandingWavesPage } from '@/pages/StandingWavesPage.tsx'
import { TransientsPage } from '@/pages/TransientsPage.tsx'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash !== '') {
      document.getElementById(hash.slice(1))?.scrollIntoView()
      return
    }
    window.scrollTo({ top: 0 })
  }, [pathname, hash])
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
            <Route path="/transients" element={<TransientsPage />} />
            <Route path="/standing-waves" element={<StandingWavesPage />} />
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
