// Dose text for exercise rows. The short form only covers rows whose sets are
// a whole number and whose reps are a plain count or a timed hold; anything
// else (per side, volume by comfort) shows no dose on the row.

const REPS_RE = /^(\d+)( reps)?$/
const HOLD_RE = /^(\d+)s( hold)?$/

export function shortDose(exercise) {
  if (!exercise) return null
  const sets = String(exercise.sets ?? '').trim()
  const reps = String(exercise.reps ?? '').trim()
  if (!/^\d+$/.test(sets)) return null
  const rep = REPS_RE.exec(reps)
  if (rep) return `${sets} × ${rep[1]}`
  const hold = HOLD_RE.exec(reps)
  if (hold) return `${sets} × ${hold[1]}s`
  return null
}

export function fullDose(exercise) {
  const base = `${exercise.sets} sets of ${exercise.reps}`
  return exercise.frequency ? `${base}, ${exercise.frequency}` : base
}
