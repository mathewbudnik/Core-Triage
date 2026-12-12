import { useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { PAGE, PAGE_TRANSITION, TIMING } from '../../lib/motion'

const NAV_ORDER = ['home', 'train', 'progress', 'coach', 'recover']

/** 1 when `next` sits later in the nav than `prev` (or either is off-nav), else -1. */
export function routeDirection(prev, next) {
  const a = NAV_ORDER.indexOf(prev)
  const b = NAV_ORDER.indexOf(next)
  if (a === -1 || b === -1) return 1
  return b >= a ? 1 : -1
}

// Reduced motion: keep the fade, drop the slide.
export const FADE = {
  enter: { opacity: 0 },
  center: PAGE.center,
  exit: { opacity: 0, transition: TIMING.exit },
}

// Exits ease in and run faster than enters; with mode="wait" they gate the next page.
export const SLIDE = {
  ...PAGE,
  exit: (d) => ({ ...PAGE.exit(d), transition: TIMING.exit }),
}

/**
 * Slides each page in from the side of the tab you came from. The children
 * (a <Routes location={location}>) stay inside so the exiting page keeps
 * rendering its old route.
 */
export default function RouteTransition({ routeKey, children }) {
  const reduce = useReducedMotion()
  const prevKey = useRef(routeKey)
  const dirRef = useRef(1)
  if (prevKey.current !== routeKey) {
    dirRef.current = routeDirection(prevKey.current, routeKey)
    prevKey.current = routeKey
  }

  return (
    <AnimatePresence mode="wait" initial={false} custom={dirRef.current}>
      <motion.div
        key={routeKey}
        custom={dirRef.current}
        variants={reduce ? FADE : SLIDE}
        initial="enter"
        animate="center"
        exit="exit"
        transition={PAGE_TRANSITION}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
