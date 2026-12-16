export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'theme'

/** Reads the active theme from the DOM attribute or persisted storage. */
export function readTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.theme
    if (attr === 'light' || attr === 'dark') {
      return attr
    }
  }
  if (typeof window !== 'undefined') {
    try {
      // eslint-disable-next-line local/no-localstorage -- Typed persistence boundary paired with index.html anti-flash script.
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (stored === 'light' || stored === 'dark') {
        return stored
      }
    } catch {
      return 'dark'
    }
  }
  return 'dark'
}

/** Applies the theme to <html> and persists it for the next page load. */
export function applyTheme(theme: Theme): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme
  }
  if (typeof window !== 'undefined') {
    try {
      // eslint-disable-next-line local/no-localstorage -- Typed persistence boundary paired with index.html anti-flash script.
      window.localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  }
}
