import { createContext, useContext } from 'react'
import { createPath, parsePath, type To } from 'react-router-dom'
import type { Locale } from '@/content/drill-types.ts'

export type { Locale }
export const LOCALES: readonly Locale[] = ['ca', 'en']
export const LocaleContext = createContext<Locale>('ca')

/** Project-wide translator: `t(en, ca)` matches the drill and figure convention. */
export function translator(locale: Locale) {
  return (en: string, ca: string) => (locale === 'en' ? en : ca)
}

export function useLocale() {
  const locale = useContext(LocaleContext)
  return { locale, t: translator(locale) }
}

export function localizedPath(to: To, locale: Locale) {
  const { pathname, search, hash } = typeof to === 'string' ? parsePath(to) : to
  const params = new URLSearchParams(search)
  if (locale === 'ca') {
    params.delete('lang')
  } else {
    params.set('lang', locale)
  }
  return createPath({
    pathname: pathname ?? '',
    search: params.toString(),
    hash: hash ?? '',
  })
}
