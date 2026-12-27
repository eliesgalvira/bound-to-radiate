import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
import { LogoMark } from '@/components/Logo.tsx'
import { unitLinks } from '@/lib/routes.ts'
import { applyTheme, readTheme, type Theme } from '@/lib/theme.ts'
import { cn } from '@/lib/utils.ts'

const navItem =
  '-mb-px flex items-center border-b-2 px-3 text-[14px] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring xl:px-3.5'
const here = 'border-incident font-medium text-foreground'
const elsewhere =
  'border-transparent text-muted-foreground hover:text-foreground'

function SiteHeader() {
  const [theme, setTheme] = useState<Theme>(readTheme)
  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark'
  const toggleLabel =
    nextTheme === 'light' ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-1 px-4 sm:px-6">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <LogoMark className="h-[22px] w-[34px]" />
          <span className="font-serif text-[18px] font-semibold max-[540px]:sr-only">
            Bound to Radiate
          </span>
        </Link>
        <nav aria-label="Main" className="ml-auto flex h-full items-stretch">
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
            Units
          </Link>
          <NavLink
            to="/exams"
            className={({ isActive }) =>
              cn(navItem, isActive ? here : elsewhere)
            }
          >
            Practice
          </NavLink>
        </nav>
        <button
          type="button"
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={() => {
            applyTheme(nextTheme)
            setTheme(nextTheme)
          }}
          className="ml-1.5 flex size-9 shrink-0 items-center justify-center rounded-sm border border-border-strong bg-card text-foreground transition-colors hover:border-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:ml-2.5"
        >
          {theme === 'dark' ? (
            <Sun className="size-4" aria-hidden="true" />
          ) : (
            <Moon className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  )
}

export { SiteHeader }
