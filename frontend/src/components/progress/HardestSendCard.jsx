import { AnimatePresence, motion } from 'framer-motion'
import CardLabel from '../ui/CardLabel'
import { TIMING, useReducedTransition } from '../../lib/motion'
import { windowTotal } from '../../lib/progressStats'

const sendsText = (n) => `${n} ${n === 1 ? 'send' : 'sends'}`

/** The top grade sent in the window, large, with the count at that grade. */
export default function HardestSendCard({ rows, otherHardest, discipline }) {
  const transition = useReducedTransition(TIMING.standard)
  const grade = rows[0]?.grade
  const other = discipline === 'boulder' ? 'route' : 'boulder'
  const line = grade
    ? `${sendsText(rows[0].total)} at your top grade, ${windowTotal(rows)} in 12 weeks.` +
      (otherHardest ? ` Hardest ${other} ${otherHardest}.` : '')
    : `Log a ${discipline === 'boulder' ? 'bouldering' : 'route'} session and your top grade shows here.`
  return (
    <div className="card p-5">
      <CardLabel>HARDEST SEND</CardLabel>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={discipline + (grade || '')}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={transition}
          className={
            grade
              ? `mt-2 whitespace-nowrap font-bold leading-none text-primary ${
                  grade.length > 3 ? 'text-[56px] xl:text-[64px]' : 'text-[72px] xl:text-[88px]'
                }`
              : 'mt-2 text-[40px] font-bold leading-none text-ink-muted'
          }
        >
          {grade || 'None yet'}
        </motion.p>
      </AnimatePresence>
      <p className="mt-3 text-[15px] text-ink-soft">{line}</p>
    </div>
  )
}
