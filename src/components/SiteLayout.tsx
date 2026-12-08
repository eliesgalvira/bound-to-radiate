import { Outlet } from 'react-router-dom'
import { SiteHeader } from '@/components/SiteHeader.tsx'

function SiteLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-6 text-[13px] text-muted-foreground sm:px-6">
          <span>
            Bound to Radiate. Exam data from the midterms of November 2024 to
            April 2026 and the June 2026 final.
          </span>
          <span>Made by Elies</span>
        </div>
      </footer>
    </div>
  )
}

export { SiteLayout }
