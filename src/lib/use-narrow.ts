import { useSyncExternalStore } from 'react'

const NARROW = '(max-width: 639px)'

/** True on phones. Figures use it to pick a viewBox their labels fit in. */
export function useNarrow(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(NARROW)
      query.addEventListener('change', onChange)
      return () => {
        query.removeEventListener('change', onChange)
      }
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  )
}
