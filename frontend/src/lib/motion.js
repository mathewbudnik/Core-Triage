import { useReducedMotion } from 'framer-motion'

// Motion tokens from docs/superpowers/specs/2026-12-06-design-language.md.
// Enters ease out, exits ease in and run faster, nothing overshoots except
// the one celebration.

export const EASE = {
  out: [0.22, 1, 0.36, 1],
  in:  [0.4, 0, 1, 1],
}

export const TIMING = {
  instant:  { duration: 0.12, ease: EASE.out },  // colour and opacity changes
  quick:    { duration: 0.18, ease: EASE.out },  // taps, toggles, small reveals
  standard: { duration: 0.24, ease: EASE.out },  // content entering, routes
  exit:     { duration: 0.12, ease: EASE.in },   // anything leaving
  fill:     { duration: 0.5,  ease: EASE.out },  // bars and counters filling to a value
  ring:     { duration: 1.5,  ease: [0.65, 0, 0.35, 1] }, // rings and count-ups
}

// Springs without bounce settle like the iOS sheet. `celebrate` is the one
// moment allowed a little give.
export const SPRING = {
  sheet:     { type: 'spring', duration: 0.4,  bounce: 0 },
  tab:       { type: 'spring', duration: 0.35, bounce: 0 },
  page:      { type: 'spring', duration: 0.35, bounce: 0 },
  celebrate: { type: 'spring', duration: 0.6,  bounce: 0.25 },
  settle:    { type: 'spring', duration: 0.5,  bounce: 0.18 }, // bars, toasts, check marks
}

// Named transitions kept for existing callers.
export const TRANSITIONS = {
  surface_rise: TIMING.standard,
  number_count: TIMING.fill,
  bar_fill:     TIMING.fill,
  chip_tap:     TIMING.quick,
  route:        TIMING.standard,
  dialog_in:    SPRING.sheet,
  celebrate:    SPRING.celebrate,
}

// Page change: slide 24px from the side you came from (d is 1 or -1), no blur.
export const PAGE = {
  enter:  (d) => ({ opacity: 0, x: d * 24 }),
  center: { opacity: 1, x: 0 },
  exit:   (d) => ({ opacity: 0, x: d * -24 }),
}
export const PAGE_TRANSITION = TIMING.standard

export const HOVER_LIFT = { whileHover: { y: -2 }, whileTap: { scale: 0.97 }, transition: SPRING.tab }
export const HOVER_GROW = { whileHover: { scale: 1.03 }, whileTap: { scale: 0.97 }, transition: SPRING.tab }

// Once-per-load entrance, 60ms apart, capped so long lists don't crawl.
export const stagger = (i) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { ...TIMING.standard, delay: Math.min(i, 6) * 0.06 },
})

const INSTANT = { duration: 0 }

/**
 * Returns the given transition, or { duration: 0 } when the user has
 * prefers-reduced-motion: reduce set.
 */
export function useReducedTransition(transition) {
  const shouldReduce = useReducedMotion()
  return shouldReduce ? INSTANT : transition
}
