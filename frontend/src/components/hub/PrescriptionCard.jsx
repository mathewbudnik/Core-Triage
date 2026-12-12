import { Check, Loader2 } from '../../icons'
import { skillColor, skillLabel } from '../../lib/skills'
import { COLORS } from '../../styles/tokens'

/**
 * This week's focus block on Home: your weakest skill and three drills to
 * check off. Sits inside a ruled page section, so it draws no box of its own.
 *
 * States:
 *   - active block: the gap, three drill rows you check off, block progress
 *   - balanced:     a pentagon with no real gap, so no drills
 *   - empty:        no sends yet
 *
 * Props:
 *   prescription: { id, axis, status, drills[{key,name,sets,reps,target,done}], progress } | null
 *   gapAxis:      canonical axis key | null
 *   hasSends:     whether the climber has any pentagon at all
 *   onCheck:      (drillKey) => void
 *   checkingKey:  drill currently posting (shows a spinner)
 */
export default function PrescriptionCard({ prescription, hasSends, onCheck, checkingKey = null }) {
  if (!hasSends) {
    return (
      <div>
        <p className="text-[15px] font-semibold text-ink">Log a few sends to get your first focus block.</p>
        <p className="ct-body-soft mt-1">Your weakest skill becomes three drills to work on this week.</p>
      </div>
    )
  }

  if (!prescription) {
    return (
      <div>
        <p className="text-[15px] font-semibold text-ink">Well-rounded right now.</p>
        <p className="ct-body-soft mt-1">
          Your five skills are even, so there&apos;s no block this week. A gap shows up as you push grades.
        </p>
      </div>
    )
  }

  const color = skillColor(prescription.axis)
  const label = skillLabel(prescription.axis)
  const { current, total, pct } = prescription.progress

  return (
    <div>
      <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
        <span className="w-2.5 h-2.5 rounded-[2px]" style={{ background: color }} aria-hidden="true" />
        {label} is your gap
      </p>
      <p className="ct-body-soft mt-1">Three drills for this week. Tap one each time you do it.</p>

      <ul className="mt-3 border-t border-line">
        {prescription.drills.map((d) => {
          const complete = d.done >= d.target
          const busy = checkingKey === d.key
          return (
            <li key={d.key} className="border-b border-line">
              <button
                type="button"
                onClick={() => !complete && !busy && onCheck(d.key)}
                disabled={complete}
                className="w-full flex items-center gap-3 py-3 text-left disabled:cursor-default"
              >
                <span
                  className="flex-none w-5 h-5 rounded-[4px] border-[1.5px] flex items-center justify-center"
                  style={{ borderColor: complete ? color : COLORS.faint, background: complete ? color : 'transparent' }}
                >
                  {busy ? <Loader2 size={12} className="animate-spin text-ink-muted" />
                        : complete ? <Check size={13} strokeWidth={3} className="text-cream" /> : null}
                </span>
                <span className="flex-1 min-w-0">
                  <span className={`block text-[15px] font-medium leading-tight ${complete ? 'text-ink-muted line-through' : 'text-ink'}`}>
                    {d.name}
                  </span>
                  <span className="block text-[13px] text-ink-muted mt-0.5">{d.sets} × {d.reps}</span>
                </span>
                <span className="flex-none text-[13px] text-ink-muted ct-tnum">{d.done} of {d.target}</span>
              </button>
            </li>
          )
        })}
      </ul>

      <div className="mt-4 flex items-center gap-3">
        <div className="flex-1 h-1.5 rounded-full bg-ink/10 overflow-hidden">
          <div className="h-full transition-[width] duration-quick" style={{ width: `${pct}%`, background: color }} />
        </div>
        <span className="text-[13px] text-ink-soft ct-tnum">{current} of {total} done</span>
      </div>
    </div>
  )
}
