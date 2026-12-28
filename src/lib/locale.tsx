import { useEffect, type ReactNode } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  useLocation,
  type LinkProps,
  type NavLinkProps,
} from 'react-router-dom'
import {
  LocaleContext,
  localizedPath,
  useLocale,
  type Locale,
} from '@/lib/locale-context.ts'

function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const location = useLocation()
  const lang = new URLSearchParams(location.search).get('lang')
  const locale: Locale = lang === 'en' ? 'en' : 'ca'
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  return (
    <LocaleContext value={locale}>
      {lang !== null && lang !== 'en' ? (
        <Navigate replace to={localizedPath(location, locale)} />
      ) : (
        children
      )}
    </LocaleContext>
  )
}

function LocalizedLink({ to, ...props }: LinkProps) {
  const { locale } = useLocale()
  return <Link {...props} to={localizedPath(to, locale)} />
}

function LocalizedNavLink({ to, ...props }: NavLinkProps) {
  const { locale } = useLocale()
  return <NavLink {...props} to={localizedPath(to, locale)} />
}

export { LocaleProvider, LocalizedLink, LocalizedNavLink }
