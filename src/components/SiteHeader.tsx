import { Link, NavLink } from 'react-router-dom'
import { LogoMark } from '@/components/Logo.tsx'
import { navLinks } from '@/lib/routes.ts'
import { cn } from '@/lib/utils.ts'

function SiteHeader() {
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
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  '-mb-px flex items-center border-b-2 px-1.5 text-[13px] min-[370px]:px-2.5 min-[370px]:text-[14px] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-3.5',
                  isActive
                    ? 'border-incident font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}

export { SiteHeader }
