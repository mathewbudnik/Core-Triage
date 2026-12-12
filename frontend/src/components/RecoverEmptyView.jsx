import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { stagger } from '../lib/motion'
import { useMediaQuery } from '../hooks/useIsDesktop'
import CardLabel from './ui/CardLabel'
import RecoverHeader from './recover/RecoverHeader'

const STEPS = [
  ['Point to it', 'Tap the spot on a body map: fingers, elbow, shoulder, and 14 more areas.'],
  ['Answer five questions', 'How it started, what you were doing, how bad it is, and what makes it worse.'],
  ['Get a plan', 'Warning signs to watch for, the likely injuries, and a rehab plan in three phases.'],
]

/**
 * Recover with no active injury: start card, how the check works and any
 * past checks.
 *
 * Props:
 *   pastTriage: Array<{ id, injury_area, created_at }>  (most recent first, max 5)
 */
export default function RecoverEmptyView({ pastTriage = [] }) {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const enter = (i) => (reduce ? {} : stagger(i))

  return (
    <div className="px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink">
      <RecoverHeader title="No active injury" showNewCheck={false} />
      <div className={`grid gap-4 items-start ${isDesktop ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <motion.div {...enter(0)} className={`card p-5 ${isDesktop ? 'col-span-2' : ''}`}>
          <p className="ct-body max-w-2xl">
            When something flares up, the injury check takes about two minutes. It tells you when to stop and see
            someone, and when you can rehab it yourself.
          </p>
          <button type="button" onClick={() => navigate('/triage')} className="btn-primary mt-5">
            Start an injury check
          </button>
        </motion.div>

        <motion.div {...enter(1)} className="card p-5">
          <CardLabel>HOW THE CHECK WORKS</CardLabel>
          <ol className="mt-3 space-y-4">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full [corner-shape:round] bg-tile text-xs font-semibold text-ink-muted">{i + 1}</span>
                <span>
                  <span className="block text-sm font-semibold text-ink">{title}</span>
                  <span className="block ct-body-soft mt-0.5">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </motion.div>

        <motion.div {...enter(2)} className="card p-5">
          <CardLabel>PAST CHECKS</CardLabel>
          {pastTriage.length === 0 ? (
            <p className="ct-body-soft mt-2">Checks you run show up here so you can see how an injury changed.</p>
          ) : (
            <ul className="mt-2">
              {pastTriage.map((t) => (
                <li key={t.id} className="flex items-baseline justify-between gap-3 py-2.5 border-t border-line first:border-t-0">
                  <span className="text-sm font-semibold text-ink">{t.injury_area}</span>
                  <span className="text-xs text-ink-muted ct-tnum">
                    {new Date(t.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </motion.div>
      </div>
    </div>
  )
}
