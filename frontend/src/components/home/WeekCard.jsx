import { motion } from 'framer-motion'
import { weekBars } from '../../lib/homeStats'
import { TIMING, useReducedTransition } from '../../lib/motion'
import CardLabel from '../ui/CardLabel'

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Monday-to-Sunday bars of training minutes, by each session's own date. */
export default function WeekCard({ logs, today }) {
  const { days, sessions } = weekBars(logs, today)
  const fill = useReducedTransition(TIMING.fill)
  const shown = days.map((d) => (d.isFuture ? { ...d, minutes: 0, hard: false } : d))
  const max = Math.max(0, ...shown.map((d) => d.minutes))
  const summary = shown
    .map((d, i) => `${DAY_NAMES[i]} ${d.minutes ? `${d.minutes} min` : 'none'}`)
    .join(', ')

  return (
    <section className="ct-surface p-5 h-full">
      <div className="flex items-center justify-between">
        <CardLabel as="h2">This week</CardLabel>
        <span className="text-[13px] text-ink-soft ct-tnum">{sessions === 1 ? '1 session' : `${sessions} sessions`}</span>
      </div>
      <div role="img" aria-label={`Training minutes this week: ${summary}`} className="mt-4">
        <div className="flex items-end gap-2 h-20" aria-hidden="true">
          {shown.map((d) => (
            <div key={d.iso} className="flex-1 h-full flex items-end">
              {d.minutes > 0 ? (
                <motion.div
                  className={`w-full rounded-md origin-bottom ${d.hard ? 'bg-orange' : 'bg-primary'}`}
                  style={{ height: `${Math.max(12, (d.minutes / max) * 100)}%` }}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={fill}
                />
              ) : (
                <div className="w-full h-1 rounded-full bg-line" />
              )}
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-2" aria-hidden="true">
          {shown.map((d) => (
            <span
              key={d.iso}
              className={`flex-1 text-center text-[11px] ${d.isToday ? 'font-bold text-ink' : 'text-ink-muted'}`}
            >
              {d.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
