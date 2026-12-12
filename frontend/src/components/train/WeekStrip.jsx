import { motion } from 'framer-motion'
import { SPRING, useReducedTransition } from '../../lib/motion'
import { sessionForDay } from '../../lib/trainSessions'

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function labelFor(iso) {
  const d = new Date(iso + 'T00:00:00')
  return `${DAY_NAMES[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export default function WeekStrip({ weekDates, plan, loggedDates, selectedDay, todayIso, onSelectDay }) {
  const pillTransition = useReducedTransition(SPRING.sheet)
  return (
    <div className="card grid grid-cols-7 gap-1 p-2">
      {weekDates.map((iso, i) => {
        const selected = iso === selectedDay
        const logged = loggedDates?.has(iso)
        const planned = !logged && !!sessionForDay(plan, iso)
        const numColor = selected ? 'text-on-primary' : iso === todayIso ? 'text-primary' : 'text-ink'
        return (
          <button
            key={iso}
            type="button"
            aria-label={labelFor(iso)}
            aria-pressed={selected}
            onClick={() => onSelectDay(iso)}
            className="relative flex flex-col items-center gap-1 rounded-xl py-2"
          >
            {selected && (
              <motion.span
                layoutId="train-day-pill"
                transition={pillTransition}
                className="absolute inset-0 rounded-xl bg-primary"
              />
            )}
            <span className={`relative text-xs ${selected ? 'text-on-primary' : 'text-ink-muted'}`}>{LETTERS[i]}</span>
            <span className={`relative text-base font-semibold ${numColor}`}>{new Date(iso + 'T00:00:00').getDate()}</span>
            <span className="relative h-1.5 w-1.5">
              {logged && <span data-dot="logged" className={`block h-1.5 w-1.5 rounded-full ${selected ? 'bg-on-primary' : 'bg-primary'}`} />}
              {planned && <span data-dot="planned" className={`block h-1.5 w-1.5 rounded-full border ${selected ? 'border-on-primary' : 'border-line-strong'}`} />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
