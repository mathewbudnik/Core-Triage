import { toLocalIso } from './localDate'

// Parse YYYY-MM-DD as a local date (new Date('YYYY-MM-DD') is UTC).
function parseIso(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function addDays(iso, n) {
  const d = parseIso(iso)
  d.setDate(d.getDate() + n)
  return toLocalIso(d)
}

function mondayOf(iso) {
  const dow = parseIso(iso).getDay() // 0 = Sunday
  return addDays(iso, -((dow + 6) % 7))
}

function daysBetween(fromIso, toIso) {
  return Math.round((parseIso(toIso) - parseIso(fromIso)) / 86400000)
}

const minutesOf = (log) => Number(log.duration_min) || 0
const round1 = (n) => Math.round(n * 10) / 10

export function greeting(now, displayName) {
  const h = now.getHours()
  const part = h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'
  const first = (displayName || '').trim().split(/\s+/)[0]
  if (!first) return `Good ${part}`
  return `${part[0].toUpperCase()}${part.slice(1)}, ${first}`
}

export function dateLine(now) {
  return now
    .toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
    .toUpperCase()
}

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function weekBars(logs, todayIso) {
  const start = mondayOf(todayIso)
  const days = WEEK_LABELS.map((label, i) => {
    const iso = addDays(start, i)
    return {
      iso,
      label,
      minutes: 0,
      hard: false,
      isToday: iso === todayIso,
      isFuture: iso > todayIso,
    }
  })
  const byIso = Object.fromEntries(days.map((d) => [d.iso, d]))
  let sessions = 0
  for (const log of logs || []) {
    const day = byIso[log.date]
    if (!day) continue
    day.minutes += minutesOf(log)
    if ((log.intensity ?? 0) >= 8) day.hard = true
    if (log.date <= todayIso) sessions += 1
  }
  return { days, sessions }
}

// Prior window: full Monday-Sunday weeks only, at most 4, none before the first log.
function priorWindow(earliest, todayIso) {
  const weekStart = mondayOf(todayIso)
  const firstMonday = mondayOf(earliest) === earliest ? earliest : addDays(mondayOf(earliest), 7)
  const priorStart = firstMonday > addDays(weekStart, -28) ? firstMonday : addDays(weekStart, -28)
  return { weekStart, priorStart, weeks: daysBetween(priorStart, weekStart) / 7 }
}

export function loadRing(logs, todayIso) {
  if (!logs || logs.length === 0) return null
  const earliest = logs.reduce((min, l) => (l.date < min ? l.date : min), logs[0].date)
  if (daysBetween(earliest, todayIso) < 14) return null

  const { weekStart, priorStart, weeks } = priorWindow(earliest, todayIso)
  if (weeks < 1) return null
  let thisWeek = 0
  let prior = 0
  for (const log of logs) {
    if (log.date >= weekStart && log.date <= todayIso) thisWeek += minutesOf(log)
    else if (log.date >= priorStart && log.date < weekStart) prior += minutesOf(log)
  }
  const hours = thisWeek / 60
  const avgHours = prior / 60 / weeks
  // No hours in the 4 weeks before this one (e.g. back after a break): nothing to compare.
  if (avgHours === 0) return null
  const pct = Math.min(100, Math.round((hours / avgHours) * 100))
  return { hours: round1(hours), avgHours: round1(avgHours), pct, over: hours > 1.3 * avgHours }
}

// Why there's no load ring: 'new' (under 2 weeks of history), 'break' (no logs in the
// 4 weeks before this one), 'no-duration' (logs there, but none with a duration), or
// null when the ring can be drawn.
export function loadRingGap(logs, todayIso) {
  if (!logs || logs.length === 0) return 'new'
  const earliest = logs.reduce((min, l) => (l.date < min ? l.date : min), logs[0].date)
  if (daysBetween(earliest, todayIso) < 14) return 'new'
  if (loadRing(logs, todayIso)) return null
  const { weekStart, priorStart } = priorWindow(earliest, todayIso)
  const priorLogs = logs.filter((l) => l.date >= priorStart && l.date < weekStart)
  return priorLogs.length === 0 ? 'break' : 'no-duration'
}

export function nextGradeRing(logs, apexGrade, todayIso) {
  const match = /^V(\d+)$/.exec(apexGrade || '')
  if (!match) return null
  const from = addDays(todayIso, -29)
  let count = 0
  for (const log of logs || []) {
    if (log.date < from || log.date > todayIso) continue
    const entry = log.climbs?.boulder?.[apexGrade]
    // A flash is already one of the sends (f <= s), so count s only.
    if (entry) count += entry.s || 0
  }
  if (count === 0) return null
  return {
    grade: apexGrade,
    next: `V${Number(match[1]) + 1}`,
    count,
    pct: Math.min(100, count * 10),
    ready: count >= 10,
  }
}

export function rehabSummary(rehabPayload, exercisesTable) {
  const plan = rehabPayload?.plan
  const phase = rehabPayload?.phase
  if (!plan || !phase) return null
  const frac = Math.min(1, phase.day_in_phase / phase.phase_length)
  const segments = [1, 2, 3].map((n) => (n < phase.phase ? 1 : n === phase.phase ? frac : 0))
  return {
    title: `${plan.region} rehab`,
    day: phase.days + 1,
    phase: phase.phase,
    segments,
    exercises: exercisesTable?.[plan.region]?.[phase.phase]?.length || null,
  }
}

// Sortable difficulty rank: V grades by number, YDS routes (5.6 .. 5.15d) after them.
function gradeRank(grade) {
  const v = /^V(\d+)$/.exec(grade)
  if (v) return Number(v[1])
  const y = /^5\.(\d+)([a-d])?$/.exec(grade)
  if (y) return 1000 + Number(y[1]) * 4 + (y[2] ? y[2].charCodeAt(0) - 97 : 0)
  return -1
}

const DISCIPLINES = [['boulder', 'Boulder'], ['route', 'Route']]

/**
 * The n most recent sent grades from the training logs: newest log date first,
 * hardest first within a log, one row per (log, discipline, grade) with sends.
 * The weekday is the day of the log, not when it was entered.
 */
export function sendRowsFromLogs(logs, n = 3) {
  const rows = []
  const sorted = [...(logs || [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  for (const log of sorted) {
    if (rows.length >= n) break
    const weekday = parseIso(log.date).toLocaleDateString('en-US', { weekday: 'short' })
    const found = []
    for (const [key, discipline] of DISCIPLINES) {
      for (const [grade, entry] of Object.entries(log.climbs?.[key] || {})) {
        if ((entry?.s || 0) > 0) found.push({ grade, discipline, weekday })
      }
    }
    found.sort((a, b) => gradeRank(b.grade) - gradeRank(a.grade))
    rows.push(...found)
  }
  return rows.slice(0, n)
}
