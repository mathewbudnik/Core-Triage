import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import CardLabel from '../ui/CardLabel'
import { Check } from '../../icons'
import { SPRING, TIMING, useReducedTransition } from '../../lib/motion'
import { PHASES } from './phases'

/**
 * True on the first visit after the rehab plan moves into a new phase. The
 * last phase seen per region lives in localStorage; a first visit records
 * the phase without celebrating.
 */
function useJustAdvanced(region, phase) {
  const key = `ct_seen_phase:${region}`
  const [advanced] = useState(() => {
    try {
      const seen = Number(localStorage.getItem(key))
      return Boolean(phase && seen && phase > seen)
    } catch { return false }
  })
  useEffect(() => {
    if (!phase) return
    try { localStorage.setItem(key, String(phase)) } catch { /* storage blocked */ }
  }, [key, phase])
  return advanced
}

/**
 * The three rehab phases as steps: done, current (with a day count and
 * progress bar) and next. Phase 3 has no end, so its bar caps at full.
 *
 * The one celebration in the app: on the first visit after a new phase
 * starts, the current bar springs in and a line says so.
 */
export default function RehabPhasesCard({ phase, dayInPhase, phaseLength, region }) {
  const advanced = useJustAdvanced(region, phase)
  const celebrateBar = useReducedTransition({ ...SPRING.celebrate, delay: 0.3 })
  const celebrateLine = useReducedTransition({ ...SPRING.celebrate, delay: 0.5 })
  const fillBar = useReducedTransition({ ...TIMING.fill, delay: 0.1 })
  const len = phaseLength || 28
  const pct = Math.min(1, dayInPhase / len)
  const dayLabel = phase === 3 && dayInPhase > 28 ? `Day ${dayInPhase}` : `Day ${dayInPhase} of ${len}`

  return (
    <div className="card p-5">
      <CardLabel>YOUR REHAB</CardLabel>
      <ol className="mt-3 space-y-4">
        {PHASES.map((p) => {
          const state = p.n < phase ? 'done' : p.n === phase ? 'current' : 'next'
          return (
            <li key={p.n} data-testid={`phase-${p.n}`} data-state={state} className="flex items-start gap-3">
              {state === 'done' && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full [corner-shape:round] bg-primary text-on-primary">
                  <Check size={14} strokeWidth={3} />
                </span>
              )}
              {state === 'current' && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full [corner-shape:round] border-[1.5px] border-primary text-xs font-semibold text-primary">{p.n}</span>
              )}
              {state === 'next' && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full [corner-shape:round] bg-tile text-xs font-semibold text-ink-muted">{p.n}</span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className={`text-sm font-semibold ${state === 'next' ? 'text-ink-muted' : 'text-ink'}`}>{p.name}</p>
                  {state === 'current' && <p className="text-xs font-semibold text-primary ct-tnum">{dayLabel}</p>}
                </div>
                <p className="text-xs text-ink-muted">{p.weeks}</p>
                {state === 'current' && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-tile" aria-hidden="true">
                    <motion.div
                      data-testid="phase-bar"
                      className="h-full origin-left rounded-full bg-primary"
                      style={{ width: `${pct * 100}%` }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1, transition: advanced ? celebrateBar : fillBar }}
                    />
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {advanced && (
        <motion.p
          className="mt-4 text-sm font-semibold text-primary"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0, transition: celebrateLine }}
        >
          Phase {phase - 1} done. Phase {phase} starts today.
        </motion.p>
      )}
    </div>
  )
}
