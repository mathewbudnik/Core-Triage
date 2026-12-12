export const tickKey = (planId, sessionIndex) => `ct.train.ticks.${planId}.${sessionIndex}`

export function readTicks(planId, sessionIndex) {
  try {
    const parsed = JSON.parse(localStorage.getItem(tickKey(planId, sessionIndex)))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function toggleTick(planId, sessionIndex, key) {
  const current = readTicks(planId, sessionIndex)
  const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key]
  try {
    localStorage.setItem(tickKey(planId, sessionIndex), JSON.stringify(next))
  } catch { /* storage unavailable: ticks are best-effort */ }
  return next
}
