import { Check } from '../../icons'
import CardLabel from '../ui/CardLabel'
import { planWeekOf, weekStartIso, currentPlanWeek } from '../../lib/trainPlanWeeks'

export default function PlanWeeksCard({ plan, todayIso, selectedDay, onSelectDay }) {
  const total = plan.duration_weeks || 4
  const current = currentPlanWeek(plan, todayIso)
  const selectedWeek = planWeekOf(plan, selectedDay)
  const meta = plan.plan_data?.week_meta || []
  const weeks = Array.from({ length: total }, (_, i) => i + 1)

  const focusFor = (n) => meta[n - 1]?.goal || (n === total ? 'Deload' : '')
  const isPast = (n) => (current ? n < current : todayIso >= weekStartIso(plan, total + 1))

  return (
    <div className="card p-5">
      <CardLabel>{`YOUR ${total}-WEEK PLAN`}</CardLabel>
      <div className="mt-3 flex flex-col gap-1">
        {weeks.map((n) => {
          const focus = focusFor(n)
          const isCurrent = n === current
          const mark = isPast(n)
            ? 'bg-primary text-on-primary'
            : isCurrent ? 'border-2 border-primary text-ink' : 'bg-ink/10 text-ink-muted'
          return (
            <button
              key={n}
              type="button"
              aria-current={n === selectedWeek ? 'true' : undefined}
              onClick={() => onSelectDay(isCurrent ? todayIso : weekStartIso(plan, n))}
              className={`flex items-center gap-3 rounded-xl px-2 py-2 text-left ${n === selectedWeek ? 'bg-ink/[0.04]' : ''}`}
            >
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${mark}`}>
                {isPast(n) ? <Check size={14} aria-hidden="true" /> : n}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">{`Week ${n}`}</span>
                {focus && <span className="block text-xs text-ink-muted">{focus}</span>}
              </span>
              {isCurrent && <span className="text-xs font-semibold text-primary">This week</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
