import { AnimatePresence, motion } from 'framer-motion'
import { TIMING } from '../../lib/motion'

/**
 * A count that rolls to its new value: the old number lifts out and the new
 * one rises in from below.
 */
export default function TickNumber({ value }) {
  return (
    <span className="relative inline-flex overflow-hidden align-bottom">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1, transition: TIMING.quick }}
          exit={{ y: '-100%', opacity: 0, transition: TIMING.exit }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
