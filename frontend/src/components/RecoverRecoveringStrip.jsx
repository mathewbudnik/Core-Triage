/**
 * Phase ladder and seven-day adherence for the Recover page. This shows
 * whether you showed up, never a clinical verdict on recovery.
 *
 * Props:
 *   serverPhase: { phase, day_in_phase, phase_length, days } | null
 *   last7:       { count, days: [bool x7] }  oldest to newest
 */
export default function RecoverRecoveringStrip({ serverPhase, last7 }) {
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
            <span
              key={n}
              className={`flex-1 h-1.5 rounded-[1px] ${n <= phase ? 'bg-sage' : 'bg-ink/10'}`}
            />
          ))}
        </div>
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
