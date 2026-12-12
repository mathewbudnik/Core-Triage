import { useEffect, useState } from 'react'

/**
 * True when the viewport is at or above Tailwind's `md` breakpoint (768px).
 * Used by sheets that switch between a bottom-anchored mobile layout and a
 * centered-modal desktop layout. Listens to matchMedia changes so a window
 * resize re-renders dependents.
 */
export function useIsDesktop() {
  return useMediaQuery('(min-width: 768px)')
}

/** Live-updating result of a media query. */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia?.(query).matches || false
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia(query)
    const onChange = (e) => setMatches(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [query])

  return matches
}
