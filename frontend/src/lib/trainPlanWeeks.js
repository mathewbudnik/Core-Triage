import { toLocalIso } from './localDate'

const DAY_MS = 86400000

function parse(iso) {
  return new Date(iso + 'T00:00:00')
}

// 1-based plan week holding `iso`, counted from start_date; null outside the plan.
export function planWeekOf(plan, iso) {
  if (!plan?.start_date || !iso) return null
  const offset = Math.round((parse(iso) - parse(plan.start_date)) / DAY_MS)
  if (Number.isNaN(offset) || offset < 0) return null
  const week = Math.floor(offset / 7) + 1
  return week > (plan.duration_weeks || 4) ? null : week
}

export function weekStartIso(plan, n) {
  const d = parse(plan.start_date)
  d.setDate(d.getDate() + 7 * (n - 1))
  return toLocalIso(d)
}

export function planFinished(plan, todayIso) {
  if (!plan?.start_date) return false
  const total = plan.duration_weeks || 4
  return todayIso >= weekStartIso(plan, total + 1)
}

export function currentPlanWeek(plan, todayIso) {
  return planWeekOf(plan, todayIso)
}
