import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { SPRING } from '../lib/motion'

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
 * Phase ladder and seven-day adherence for the Recover page. This shows
 * whether you showed up, never a clinical verdict on recovery.
 *
 * Props:
 *   serverPhase: { phase, day_in_phase, phase_length, days } | null
 *   last7:       { count, days: [bool x7] }  oldest to newest
 *   region:      the injury area, so each plan remembers its own phase
 *
 * The one celebration in the app: when a new phase has started, its segment
 * springs in and a line says so.
 */
export default function RecoverRecoveringStrip({ serverPhase, last7, region }) {
  const advanced = useJustAdvanced(region, serverPhase?.phase)
  if (!serverPhase) return null
  const { phase, day_in_phase } = serverPhase
  const days = last7?.days ?? Array(7).fill(false)
  const count = last7?.count ?? 0

  return (
    <div className="grid grid-cols-2 gap-6 max-w-md">
      <div>
        <p className="text-[13px] text-ink-muted">Phase {phase} of 3, day {day_in_phase}</p>
        <div className="flex gap-1 mt-2" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span key={n} className={`flex-1 h-1.5 rounded-[1px] overflow-hidden ${n < phase || (n === phase && !advanced) ? 'bg-sage' : 'bg-ink/10'}`}>
              {advanced && n === phase && (
                <motion.span
                  className="block h-full bg-sage origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1, transition: { ...SPRING.celebrate, delay: 0.3 } }}
                />
              )}
            </span>
          ))}
        </div>
        {advanced && (
          <motion.p
            className="text-[13px] font-semibold text-sage-deep mt-2"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { ...SPRING.celebrate, delay: 0.5 } }}
          >
            Phase {phase - 1} done. Phase {phase} starts today.
          </motion.p>
        )}
      </div>
      <div>
        <p className="text-[13px] text-ink-muted">
          Exercises done on <span className="text-ink font-semibold ct-tnum">{count}</span> of the last 7 days
        </p>
        <div className="flex gap-1 mt-2" aria-hidden="true">
          {days.map((on, i) => (
            <span key={i} className={`flex-1 h-1.5 rounded-[1px] ${on ? 'bg-sage' : 'bg-ink/10'}`} />
          ))}
        </div>
      </div>
    </div>
  )
}
