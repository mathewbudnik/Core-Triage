/**
 * Train page heading: today's date and, when there's a plan, which week of
 * it you're in. The plan button opens the plan arc sheet to jump weeks.
 *
 * Props:
 *   plan:        object | null   plan.phase and plan.duration_weeks are read here
 *   currentWeek: number | null   1-based current plan week
 *   onOpenPlan:  () => void
 */
export default function TrainHeader({ plan, currentWeek, onOpenPlan }) {
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const totalWeeks = plan?.duration_weeks || 0
  const phase = plan?.phase ? `${plan.phase[0].toUpperCase()}${plan.phase.slice(1)} phase` : null

  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="ct-display">{today}</h1>
        {totalWeeks > 0 && (
          <p className="ct-body-soft mt-2">Week {currentWeek} of {totalWeeks}{phase ? `, ${phase.toLowerCase()}` : ''}</p>
        )}
      </div>
      {totalWeeks > 0 && (
        <button type="button" onClick={onOpenPlan} className="btn-secondary">
          See the whole plan
        </button>
      )}
    </header>
  )
}
