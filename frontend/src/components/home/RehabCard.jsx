import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { SPRING, TIMING, useReducedTransition } from '../../lib/motion'
import { COLORS } from '../../styles/tokens'
import CardLabel from '../ui/CardLabel'

/** Active rehab plan: day, phase bars, today's exercise count. Opens Recover. */
export default function RehabCard({ rehab }) {
  const reduce = useReducedMotion()
  const fill = useReducedTransition(TIMING.fill)
  const footer = `Phase ${rehab.phase} of 3${rehab.exercises ? ` · ${rehab.exercises} exercises today` : ''}`
  return (
    <motion.div whileHover={reduce ? undefined : { y: -2 }} transition={SPRING.tab} className="h-full">
      <Link to="/recover" className="ct-surface p-5 h-full block">
        <div className="flex items-center justify-between">
          <CardLabel as="h2" color={COLORS.accent}>Rehab</CardLabel>
          <span className="text-[13px] text-ink-soft ct-tnum">{`Day ${rehab.day}`}</span>
        </div>
        <p className="text-[17px] font-bold text-ink mt-2">{rehab.title}</p>
        <div className="flex gap-2 mt-4" aria-hidden="true">
          {rehab.segments.map((frac, i) => (
            <div key={i} className="flex-1 h-1.5 rounded-full bg-line overflow-hidden">
              <motion.div
                className="h-full w-full bg-orange rounded-full origin-left"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: frac }}
                transition={fill}
              />
            </div>
          ))}
        </div>
        <p className="text-[13px] text-ink-soft mt-3">{footer}</p>
      </Link>
    </motion.div>
  )
}
