import { motion } from 'framer-motion'
import { Check } from '../../icons'
import { SPRING } from '../../lib/motion'
import { sessionForDay } from '../../lib/trainSessions'
import { getSessionTypeLabel, getSessionTypeColor } from '../../lib/sessionType'
import { localTodayIso } from '../../lib/localDate'
import { COLORS } from '../../styles/tokens'

// hex → rgba with the given alpha, for subtle per-session tile tinting.
function tint(hex, a) {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${a})`
}

const DAY_LETTER = ['M','T','W','T','F','S','S']
const DAY_LONG = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']

function formatLongDate(iso) {
  // 'Wednesday May 14' — friendly to screen readers
  const d = new Date(iso + 'T00:00:00')
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December']
  return `${DAY_LONG[((d.getDay() + 6) % 7)]} ${months[d.getMonth()]} ${d.getDate()}`
}

function isToday(iso) {
  return iso === localTodayIso()
}

function isPast(iso) {
  return iso < localTodayIso()
}

/**
 * Monday-Sunday strip of seven day tiles. Tap a tile to call onSelectDay.
 *
 * Props:
 *   weekDates:   string[7]                 — ISO dates Mon..Sun for this week
 *   plan:        object | null             — used to know if a day has a session
 *   loggedDates: Set<string>               — ISO dates user has training_logs for
 *   selectedDay: string                    — the day currently in the hero
 *   onSelectDay: (iso: string) => void
 */
export default function TrainWeekStrip({ weekDates, plan, loggedDates, selectedDay, onSelectDay }) {
  return (
    <div className="grid grid-cols-7 gap-1.5 mt-1">
      {weekDates.map((iso, i) => {
        const today    = isToday(iso)
        const past     = isPast(iso)
        const session  = sessionForDay(plan, iso)
        const hasSess  = !!session
        const logged   = loggedDates?.has(iso)
        const active   = iso === selectedDay
        const isRest   = !hasSess && !logged
        const sessColor = hasSess ? getSessionTypeColor(session?.type || session?.session_type).c : null

        const dayNumClass =
          active ? 'text-ink' :
          today  ? 'text-ink' :
          past   ? 'text-ink-soft' :
          isRest ? 'text-ink-muted' :
                   'text-ink-soft'

        // Tile border + bg by state. Active wins the clay gradient; today
        // keeps a clay glow; an unselected scheduled day gets a subtle wash
        // in its own session color so the week reads chromatically at a glance.
        const tileClass = [
          'flex flex-col items-center gap-1.5 py-2.5 rounded-md',
          'border transition-colors min-h-[56px] relative',
          today && !active ? 'border-accent/50' : 'border-transparent',
        ].join(' ')

        // The selected day's wash is a separate marker that slides between
        // tiles, so the tile itself stays clear when active.
        const tileBg = active
          ? {}
          : today
            ? {}
            : (hasSess && sessColor && !isRest)
              ? { background: tint(sessColor, 0.10) }
              : {}

        const dayLetterClass = (today || active)
          ? 'font-bold' : 'font-semibold'
        const dayLetterStyle = (today || active)
          ? { color: COLORS.primary }
          : { color: COLORS.muted }

        const typeLabel = getSessionTypeLabel(session?.type || session?.session_type)
        const ariaLabel = [
          formatLongDate(iso),
          today ? 'today' : null,
          typeLabel ? `${typeLabel} session` : (isRest ? 'rest day' : null),
        ].filter(Boolean).join(', ')

        // Indicator: Check icon when the day's session was logged, hollow ring
        // when a session is upcoming, faint dot for past rest days, filled
        // dot when this tile is the selected one. Width reserved so the
        // baseline doesn't shift between states.
        const indicator = (() => {
          if (logged) {
            return (
              <Check size={12} strokeWidth={3} className="text-sage-deep" />
            )
          }
          if (active) {
            return (
              <span className="w-2 h-2 rounded-full" style={{ background: COLORS.primary }} />
            )
          }
          if (!isRest) {
            // Future-or-today scheduled session that hasn't been logged yet —
            // ring carries the session-type color.
            return (
              <span className="w-2 h-2 rounded-full border-[1.5px]"
                    style={{ borderColor: sessColor || COLORS.primary }} />
            )
          }
          if (past && isRest) {
            return <span className="w-1 h-1 rounded-full" style={{ background: COLORS.faint }} />
          }
          // Future rest: no indicator
          return <span className="w-2 h-2" />
        })()

        return (
          <button
            key={iso}
            type="button"
            onClick={() => onSelectDay(iso)}
            aria-label={ariaLabel}
            className={tileClass}
            style={tileBg}
          >
            {active && (
              <motion.span
                layoutId="train-week-selection"
                transition={SPRING.tab}
                aria-hidden="true"
                className="absolute -inset-px rounded-md border border-accent/45 pointer-events-none"
                style={{ background: 'rgb(var(--ct-primary) / 0.12)' }}
              />
            )}
            <span className={`relative text-[12px] tracking-[0.05em] ${dayLetterClass}`} style={dayLetterStyle}>
              {DAY_LETTER[i]}
            </span>
            <span className={`relative text-[15px] font-extrabold leading-none tabular-nums ${dayNumClass}`}>
              {iso.slice(8, 10).replace(/^0/, '')}
            </span>
            <span className="relative h-3 flex items-center justify-center">
              {indicator}
            </span>
          </button>
        )
      })}
    </div>
  )
}
