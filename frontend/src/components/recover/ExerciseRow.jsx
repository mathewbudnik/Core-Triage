import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { TIMING, useReducedTransition } from '../../lib/motion'
import { Check, ChevronDown } from '../../icons'
import { buildExerciseVideoUrl } from '../../data/exercises'
import { exerciseParts } from '../../data/exerciseRegions'
import { shortDose, fullDose } from '../../lib/dose'
import BodyHighlight from '../BodyHighlight'

/**
 * One rehab exercise as a row: a round check, the name, the short dose and a
 * chevron. The check marks it done for today; the rest of the row opens the
 * details (what it should feel like, when to stop, when to progress, a demo).
 *
 * Props:
 *   exercise: { name, area, sets, reps, frequency, feel, red_flags, progression_trigger }
 *   region:   triage area the plan is for, used when `area` names no body part
 *   checked:  boolean
 *   onToggle: () => void
 */
export default function ExerciseRow({ exercise, region, checked, onToggle }) {
  const [open, setOpen] = useState(false)
  const parts = useMemo(() => exerciseParts(exercise, region), [exercise, region])
  const dose = shortDose(exercise)
  const quick = useReducedTransition(TIMING.quick)
  const tickT = useReducedTransition({ ...TIMING.quick, delay: 0.08 })
  const exit = useReducedTransition(TIMING.exit)
  const standard = useReducedTransition(TIMING.standard)

  return (
    <li className="border-t border-line first:border-t-0">
      <div className="flex items-center gap-3 py-2.5">
        <motion.button
          type="button"
          onClick={onToggle}
          whileTap={{ scale: 0.9 }}
          transition={quick}
          aria-label={checked ? `Mark ${exercise.name} as not done` : `Mark ${exercise.name} as done`}
          aria-pressed={checked}
          className={`relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] [corner-shape:round] transition-colors ${
            checked ? 'border-primary' : 'border-line-strong hover:border-ink-soft'
          }`}
        >
          {/* Checking fills the circle from its centre, then the tick lands. */}
          <AnimatePresence initial={false}>
            {checked && (
              <motion.span
                key="fill"
                className="absolute inset-0 flex items-center justify-center bg-primary text-on-primary"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1, transition: quick }}
                exit={{ opacity: 0, transition: exit }}
              >
                <motion.span
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, transition: tickT }}
                  className="flex"
                >
                  <Check size={14} strokeWidth={3} />
                </motion.span>
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className={`min-w-0 flex-1 text-sm font-semibold transition-colors duration-standard ${checked ? 'text-ink-muted line-through' : 'text-ink'}`}>
            {exercise.name}
          </span>
          {dose && <span className="shrink-0 text-xs text-ink-muted ct-tnum">{dose}</span>}
          <ChevronDown size={16} className={`shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1, transition: standard }}
            exit={{ height: 0, opacity: 0, transition: exit }}
            className="overflow-hidden pl-9 text-sm leading-relaxed"
          >
            <div className="flex items-center gap-4 pb-1 pt-1">
              <BodyHighlight parts={parts} className="h-28 shrink-0" />
              {exercise.area && (
                <dl>
                  <dt className="font-semibold text-ink">Works</dt>
                  <dd className="text-ink-soft">{exercise.area}</dd>
                </dl>
              )}
            </div>
            <dl className="space-y-2">
              {exercise.feel && (
                <div>
                  <dt className="font-semibold text-primary">Should feel</dt>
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
            </dl>
            <p className="mt-2 text-ink-muted">{fullDose(exercise)}</p>
            <a
              href={buildExerciseVideoUrl(exercise)}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-3 inline-block font-medium text-primary underline underline-offset-4"
            >
              Watch a demo
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}
