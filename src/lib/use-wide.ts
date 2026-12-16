import { useSyncExternalStore } from 'react'

const WIDE = '(min-width: 1024px)'

/** True on screens wide enough for a sticky figure beside the text. */
export function useWide(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(WIDE)
      query.addEventListener('change', onChange)
      return () => {
        query.removeEventListener('change', onChange)
      }
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  )
}
