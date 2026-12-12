import { motion } from 'framer-motion'
import Ring from '../ui/Ring'
import CardLabel from '../ui/CardLabel'
import { Check } from '../../icons'
import { COLORS } from '../../styles/tokens'
import { SPRING, useReducedTransition } from '../../lib/motion'
import { PHASES } from './phases'
import ExerciseRow from './ExerciseRow'

/**
 * Today's rehab checklist. Mirrors Train's SessionCard: label, title, a
 * progress ring and ruled rows. Renders nothing when the phase has no
 * exercises.
 *
 * Props:
 *   phase:     1 | 2 | 3
 *   exercises: items carrying `_key`
 *   checked:   Set of exercise keys done today
 *   onToggle:  (exercise) => void
 */
export default function TodayCard({ phase, exercises, checked, region, onToggle }) {
  const checkT = useReducedTransition(SPRING.celebrate)
  if (!exercises || exercises.length === 0) return null
  const total = exercises.length
  const done = exercises.filter((e) => checked.has(e._key)).length
  const all = done === total
  const name = PHASES.find((p) => p.n === phase)?.name ?? `Phase ${phase}`

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <CardLabel color={COLORS.primary}>TODAY</CardLabel>
          <h2 className="mt-1 text-[22px] md:text-2xl font-bold -tracking-[0.02em] text-ink">{name}</h2>
          <p className="ct-body-soft mt-0.5">
            {`${total} ${total === 1 ? 'exercise' : 'exercises'}. Keep pain at 3 out of 10 or lower.`}
          </p>
        </div>
        <Ring size={56} stroke={6} pct={(done / total) * 100} color={all ? COLORS.primary : COLORS.accent} aria-label={`${done} of ${total} exercises done`}>
          {all ? (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={checkT} className="flex text-primary">
              <Check size={22} strokeWidth={3} />
            </motion.span>
          ) : (
            <span className="text-sm font-semibold text-ink">{`${done}/${total}`}</span>
          )}
        </Ring>
      </div>
      <ul className="mt-3">
        {exercises.map((ex) => (
          <ExerciseRow
            key={ex._key}
            exercise={ex}
            region={region}
            checked={checked.has(ex._key)}
            onToggle={() => onToggle(ex)}
          />
        ))}
      </ul>
    </div>
  )
}
