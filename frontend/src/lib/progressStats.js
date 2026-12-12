import { toLocalIso } from './localDate'

const SKILL_ORDER = ['power', 'crimp', 'dynamic', 'technique', 'mobility']
const SPAN_DAYS = { '4w': 28, '12w': 84 }
const WEEKS = { '4w': 4, '12w': 12 }

function parseIso(iso) {
  return new Date(iso + 'T00:00:00')
}

function addDays(iso, n) {
  const d = parseIso(iso)
  d.setDate(d.getDate() + n)
  return toLocalIso(d)
}

function mondayOf(iso) {
  return addDays(iso, -((parseIso(iso).getDay() + 6) % 7))
}

// The same calendar day n months earlier, clamped to the month's last day.
function addMonths(iso, n) {
  const d = parseIso(iso)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(day, last))
  return toLocalIso(d)
}

const monthName = (iso, style) => parseIso(iso).toLocaleDateString('en-US', { month: style })
const sendsText = (n) => `${n} ${n === 1 ? 'send' : 'sends'}`

// Sortable difficulty rank: V grades by number, YDS routes (5.6 .. 5.15d) after them.
export function gradeRank(grade) {
  const v = /^V(\d+)$/.exec(grade)
  if (v) return Number(v[1])
  const y = /^5\.(\d+)([a-d])?$/.exec(grade)
  if (y) return 1000 + Number(y[1]) * 4 + (y[2] ? y[2].charCodeAt(0) - 97 : 0)
  return -1
}

export function progressWindow(todayIso) {
  return { fromIso: addDays(mondayOf(todayIso), -77), toIso: todayIso }
}

export function sendsByGrade(logs, discipline, fromIso, toIso) {
  const byGrade = new Map()
  for (const log of logs || []) {
    if (log.date < fromIso || log.date > toIso) continue
    for (const [grade, entry] of Object.entries(log.climbs?.[discipline] || {})) {
      const row = byGrade.get(grade) || { grade, s: 0, f: 0, total: 0 }
      row.s += entry?.s || 0
      row.f += entry?.f || 0
      row.total = row.s // `s` is all sends; flashes are a subset
      byGrade.set(grade, row)
    }
  }
  return [...byGrade.values()]
    .filter((r) => r.total > 0 && gradeRank(r.grade) >= 0)
    .sort((a, b) => gradeRank(b.grade) - gradeRank(a.grade))
}

export function windowTotal(rows) {
  return rows.reduce((sum, r) => sum + r.total, 0)
}

export function preferredDiscipline(logs, todayIso) {
  const { fromIso, toIso } = progressWindow(todayIso)
  const route = windowTotal(sendsByGrade(logs, 'route', fromIso, toIso))
  const boulder = windowTotal(sendsByGrade(logs, 'boulder', fromIso, toIso))
  return route > boulder ? 'route' : 'boulder'
}

function sendsOn(log, discipline) {
  let n = 0
  for (const [grade, entry] of Object.entries(log.climbs?.[discipline] || {})) {
    if (gradeRank(grade) >= 0) n += entry?.s || 0
  }
  return n
}

function totalBetween(logs, discipline, fromIso, toIso) {
  let n = 0
  for (const log of logs) if (log.date >= fromIso && log.date <= toIso) n += sendsOn(log, discipline)
  return n
}

function trendOf(cur, prev) {
  const pct = Math.round((Math.abs(cur - prev) / prev) * 100)
  return { direction: pct === 0 ? 'same' : cur > prev ? 'up' : 'down', pct }
}

export function weeklyBars(logs, discipline, range, todayIso, { limitReached = false } = {}) {
  const all = logs || []
  const isYear = range === 'year'
  let starts // bar start dates
  let ends // bar end dates (inclusive)
  if (isYear) {
    const first = todayIso.slice(0, 8) + '01'
    starts = Array.from({ length: 12 }, (_, i) => addMonths(first, i - 11))
    ends = starts.map((s) => toLocalIso(new Date(parseIso(s).getFullYear(), parseIso(s).getMonth() + 1, 0)))
  } else {
    const thisMonday = mondayOf(todayIso)
    starts = Array.from({ length: WEEKS[range] }, (_, i) => addDays(thisMonday, (i - WEEKS[range] + 1) * 7))
    ends = starts.map((s) => addDays(s, 6))
  }

  let prevMonth = null
  const bars = starts.map((start, i) => {
    const total = totalBetween(all, discipline, start, ends[i] < todayIso ? ends[i] : todayIso)
    const month = start.slice(0, 7)
    let label
    let aria
    if (isYear) {
      label = parseIso(start).getMonth() % 3 === 0 ? monthName(start, 'short') : ''
      aria = `${monthName(start, 'long')}: ${sendsText(total)}`
    } else {
      label = month !== prevMonth ? monthName(start, 'short') : ''
      aria = `Week of ${parseIso(start).getDate()} ${monthName(start, 'short')}: ${sendsText(total)}`
    }
    prevMonth = month
    return { key: isYear ? month : start, label, aria, total, isLatest: i === starts.length - 1 }
  })

  const shift = (iso) => (isYear ? addMonths(iso, -12) : addDays(iso, -SPAN_DAYS[range]))
  const prevStart = shift(starts[0])
  const oldest = all.reduce((min, l) => (l.date < min ? l.date : min), '9999-12-31')
  const covered = !limitReached || oldest < prevStart
  const prevTotal = totalBetween(all, discipline, prevStart, shift(todayIso))
  const curTotal = totalBetween(all, discipline, starts[0], todayIso)
  const trend = covered && prevTotal > 0 ? trendOf(curTotal, prevTotal) : null
  return { bars, trend }
}

const LEGACY_KEYS = { crimp: 'crimpy', technique: 'technical' }

export function weakestSkill(axes) {
  // The API's pentagon still uses crimpy and technical; the canonical key wins.
  const read = (k) => axes?.[k] ?? axes?.[LEGACY_KEYS[k]]
  const values = SKILL_ORDER.map((k) => [k, read(k)]).filter(([, v]) => typeof v === 'number' && !Number.isNaN(v))
  if (new Set(values.map(([, v]) => v)).size < 2) return null
  return values.reduce((best, cur) => (cur[1] < best[1] ? cur : best))[0]
}
