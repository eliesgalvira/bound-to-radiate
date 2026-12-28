import { useState } from 'react'
import { Link as LanguageLink, useLocation } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
import { LogoMark } from '@/components/Logo.tsx'
import {
  LocalizedLink as Link,
  LocalizedNavLink as NavLink,
} from '@/lib/locale.tsx'
import { LOCALES, localizedPath, useLocale } from '@/lib/locale-context.ts'
import { unitLinksFor } from '@/lib/routes.ts'
import { applyTheme, readTheme, type Theme } from '@/lib/theme.ts'
import { cn } from '@/lib/utils.ts'

const navItem =
  '-mb-px flex items-center whitespace-nowrap border-b-2 px-2 text-[14px] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-3 lg:px-2.5 xl:px-3.5'
const here = 'border-incident font-medium text-foreground'
const elsewhere =
  'border-transparent text-muted-foreground hover:text-foreground'

function SiteHeader() {
  const { locale, t } = useLocale()
  const location = useLocation()
  const unitLinks = unitLinksFor(locale)
  const [theme, setTheme] = useState<Theme>(readTheme)
  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark'
  const toggleLabel =
    nextTheme === 'light'
      ? t('Switch to light theme', 'Canvia al tema clar')
      : t('Switch to dark theme', 'Canvia al tema fosc')

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-1 px-3 sm:px-6">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <LogoMark className="h-[22px] w-[34px]" />
          <span className="font-serif text-[18px] font-semibold max-[540px]:sr-only">
            Bound to Radiate
          </span>
        </Link>
        <nav
          aria-label={t('Main', 'Principal')}
          className="ml-auto flex h-full items-stretch"
        >
          {unitLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(navItem, 'max-lg:hidden', isActive ? here : elsewhere)
              }
            >
              {link.label}
            </NavLink>
          ))}
          <Link to="/#units" className={cn(navItem, 'lg:hidden', elsewhere)}>
            {t('Units', 'Temes')}
          </Link>
          <NavLink
            to="/exams"
            className={({ isActive }) =>
              cn(navItem, isActive ? here : elsewhere)
            }
          >
            {t('Practice', 'Pràctica')}
          </NavLink>
        </nav>
        <div className="ml-1.5 flex shrink-0 items-center gap-1.5 sm:ml-2.5 sm:gap-2">
          <div
            className="flex h-9 shrink-0 items-stretch overflow-hidden rounded-sm border border-border-strong bg-card font-mono text-xs"
            role="group"
            aria-label={t('Language', 'Idioma')}
          >
            {LOCALES.map((language) => (
              <LanguageLink
                key={language}
                to={localizedPath(location, language)}
                lang={language}
                aria-current={language === locale ? 'true' : undefined}
                className={cn(
                  'inline-flex items-center px-2 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-2.5',
                  language === locale
                    ? 'bg-foreground text-card'
                    : 'text-foreground hover:bg-muted',
                )}
              >
                {language.toUpperCase()}
              </LanguageLink>
            ))}
          </div>
          <button
            type="button"
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={() => {
              applyTheme(nextTheme)
              setTheme(nextTheme)
            }}
            className="flex size-9 shrink-0 items-center justify-center rounded-sm border border-border-strong bg-card text-foreground transition-colors hover:border-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {theme === 'dark' ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  )
}

export { SiteHeader }
