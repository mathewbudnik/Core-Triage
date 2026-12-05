// YYYY-MM-DD in the user's own timezone. Date#toISOString() gives the UTC
// date, which is already tomorrow by late afternoon in the Americas.
export function toLocalIso(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function localTodayIso() {
  return toLocalIso(new Date())
}
