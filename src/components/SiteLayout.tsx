import { Outlet } from 'react-router-dom'
import { SiteHeader } from '@/components/SiteHeader.tsx'
import { useLocale } from '@/lib/locale-context.ts'

function SiteLayout() {
  const { t } = useLocale()
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-6 text-[13px] text-muted-foreground sm:px-6">
          <span>
            {t(
              'Bound to Radiate. Exam shares from the eight finals of June 2023 to June 2026.',
              "Bound to Radiate. Pesos d'examen dels vuit finals de juny de 2023 a juny de 2026.",
            )}
          </span>
          <span>{t('Made by Elies', 'Fet per Elies')}</span>
        </div>
      </footer>
    </div>
  )
}

export { SiteLayout }
