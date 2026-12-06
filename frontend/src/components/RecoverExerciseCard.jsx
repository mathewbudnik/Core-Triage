import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { TIMING } from '../lib/motion'
import { Check, ChevronDown } from '../icons'
import { buildExerciseVideoUrl } from '../data/exercises'
import { exerciseParts } from '../data/exerciseRegions'
import BodyHighlight from './BodyHighlight'

/**
 * One rehab exercise as a ruled row. The checkbox marks it done for today;
 * the rest of the row opens the details (what it should feel like, when to
 * stop, when to progress, and a demo video).
 *
 * Props:
 *   exercise: { name, area, sets, reps, frequency, feel, red_flags, progression_trigger }
 *   region:   triage area the plan is for, used when `area` names no body part
 *   checked:  boolean
 *   onToggle: () => void
 */
export default function RecoverExerciseCard({ exercise, region, checked, onToggle }) {
  const [open, setOpen] = useState(false)
  const parts = useMemo(() => exerciseParts(exercise, region), [exercise, region])
  const dose = `${exercise.sets} sets of ${exercise.reps}${exercise.frequency ? `, ${exercise.frequency}` : ''}`

  return (
    <div className="border-b border-line">
      <div className="flex items-start gap-3 py-3">
        <motion.button
          type="button"
          onClick={onToggle}
          whileTap={{ scale: 0.9 }}
          transition={TIMING.quick}
          aria-label={checked ? `Mark ${exercise.name} as not done` : `Mark ${exercise.name} as done`}
          aria-pressed={checked}
          className={`relative mt-0.5 w-6 h-6 shrink-0 rounded-[4px] border-[1.5px] flex items-center justify-center overflow-hidden transition-colors ${
            checked ? 'border-sage' : 'border-ink/35 hover:border-ink'
          }`}
        >
          {/* Checking fills the box from its centre, then the tick lands. */}
          <AnimatePresence initial={false}>
            {checked && (
              <motion.span
                key="fill"
                className="absolute inset-0 bg-sage flex items-center justify-center"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1, transition: TIMING.quick }}
                exit={{ opacity: 0, transition: TIMING.exit }}
              >
                <motion.span
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, transition: { ...TIMING.quick, delay: 0.08 } }}
                  className="flex"
                >
                  <Check size={14} strokeWidth={3} className="text-cream" />
                </motion.span>
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex-1 min-w-0 flex items-start justify-between gap-3 text-left"
        >
          <span className="min-w-0">
            <span className={`block text-[15px] font-medium leading-snug transition-colors duration-standard ${checked ? 'text-ink-muted line-through' : 'text-ink'}`}>
              {exercise.name}
            </span>
            <span className="block text-[13px] text-ink-muted mt-0.5">{dose}</span>
          </span>
          <ChevronDown
            size={16}
            className={`mt-1 shrink-0 text-ink-muted transition-transform duration-quick ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open && (
        <dl className="pl-9 pb-4 space-y-2 text-[14px] leading-relaxed">
          <div className="flex items-center gap-4 pb-1">
            <BodyHighlight parts={parts} className="h-28 shrink-0" />
            {exercise.area && (
              <div>
                <dt className="font-semibold text-ink">Works</dt>
                <dd className="text-ink-soft">{exercise.area}</dd>
              </div>
            )}
          </div>
          {exercise.feel && (
            <div>
              <dt className="font-semibold text-sage-deep">Should feel</dt>
              <dd className="text-ink-soft">{exercise.feel}</dd>
            </div>
          )}
          {exercise.red_flags && (
            <div>
              <dt className="font-semibold text-danger">Stop if</dt>
              <dd className="text-ink-soft">{exercise.red_flags}</dd>
            </div>
          )}
          {exercise.progression_trigger && (
            <div>
              <dt className="font-semibold text-ink">Move on when</dt>
              <dd className="text-ink-soft">{exercise.progression_trigger}</dd>
            </div>
          )}
          <a
            href={buildExerciseVideoUrl(exercise)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-[14px] font-medium text-accent underline underline-offset-4"
          >
            Watch a demo
          </a>
        </dl>
      )}
    </div>
  )
}
