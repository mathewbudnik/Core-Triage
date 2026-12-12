import { describe, it, expect } from 'vitest'
import {
  greeting,
  dateLine,
  weekBars,
  loadRing,
  nextGradeRing,
  rehabSummary,
  sendRowsFromLogs,
  loadRingGap,
} from './homeStats'

const at = (h, m = 0) => new Date(2026, 11, 11, h, m)

describe('greeting', () => {
  it('switches at noon and 18:00', () => {
    expect(greeting(at(11, 59), 'Mathew')).toBe('Morning, Mathew')
    expect(greeting(at(12, 0), 'Mathew')).toBe('Afternoon, Mathew')
    expect(greeting(at(17, 59), 'Mathew')).toBe('Afternoon, Mathew')
    expect(greeting(at(18, 0), 'Mathew')).toBe('Evening, Mathew')
  })
  it('uses the first name only', () => {
    expect(greeting(at(9), 'Mathew Budnik')).toBe('Morning, Mathew')
  })
  it('drops the name when blank or missing', () => {
    expect(greeting(at(9), '  ')).toBe('Good morning')
    expect(greeting(at(9), null)).toBe('Good morning')
    expect(greeting(at(13))).toBe('Good afternoon')
    expect(greeting(at(20), '')).toBe('Good evening')
  })
})

describe('dateLine', () => {
  it('formats weekday, month, day in upper case', () => {
    expect(dateLine(new Date(2026, 11, 10))).toBe('THURSDAY, DEC 10')
  })
})

describe('weekBars', () => {
  it('spans Mon..Sun when today is Sunday', () => {
    const { days } = weekBars([], '2026-12-13')
    expect(days.map((d) => d.iso)).toEqual([
      '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10',
      '2026-12-11', '2026-12-12', '2026-12-13',
    ])
    expect(days.map((d) => d.label).join('')).toBe('MTWTFSS')
    expect(days[6].isToday).toBe(true)
    expect(days.some((d) => d.isFuture)).toBe(false)
  })
  it('has only one non-future day on a Monday', () => {
    const { days } = weekBars([], '2026-12-14')
    expect(days[0].iso).toBe('2026-12-14')
    expect(days.filter((d) => !d.isFuture)).toHaveLength(1)
    expect(days[0].isToday).toBe(true)
  })
  it('sums minutes, flags hard days and counts sessions up to today', () => {
    const logs = [
      { date: '2026-12-08', duration_min: 60, intensity: 5 },
      { date: '2026-12-08', duration_min: 30, intensity: 8 },
      { date: '2026-12-10', duration_min: null, intensity: 9 },
      { date: '2026-12-12', duration_min: 45, intensity: 3 }, // future
    ]
    const { days, sessions } = weekBars(logs, '2026-12-10')
    expect(days[1].minutes).toBe(90)
    expect(days[1].hard).toBe(true)
    expect(days[3].minutes).toBe(0)
    expect(days[3].hard).toBe(true)
    expect(days[5].isFuture).toBe(true)
    expect(sessions).toBe(3)
  })
  it('buckets by date, not created_at', () => {
    const logs = [
      { date: '2026-12-06', duration_min: 60, created_at: '2026-12-10T10:00:00Z' },
    ]
    const { days, sessions } = weekBars(logs, '2026-12-10')
    expect(days.every((d) => d.minutes === 0)).toBe(true)
    expect(sessions).toBe(0)
  })
})

describe('loadRing', () => {
  const today = '2026-12-10' // Thursday; week starts 2026-12-07
  it('is null with no logs', () => {
    expect(loadRing([], today)).toBeNull()
  })
  it('is null when the first log is 13 days back, present at 14', () => {
    const thirteen = [
      { date: '2026-11-27', duration_min: 60 },
      { date: '2026-12-08', duration_min: 60 },
    ]
    expect(loadRing(thirteen, today)).toBeNull()
    const fourteen = [
      { date: '2026-11-26', duration_min: 60 },
      { date: '2026-12-01', duration_min: 60 },
    ]
    expect(loadRing(fourteen, today)).not.toBeNull()
  })
  it('compares this week with the average of the 4 prior weeks', () => {
    const logs = [
      { date: '2026-11-09', duration_min: 240 }, // prior weeks: 4h total...
      { date: '2026-11-20', duration_min: 240 }, // ...8h total -> 2h avg
      { date: '2026-12-07', duration_min: 60 },
      { date: '2026-12-09', duration_min: 60 },
    ]
    expect(loadRing(logs, today)).toEqual({ hours: 2, avgHours: 2, pct: 100, over: false })
  })
  it('flags over at 131%', () => {
    const logs = [
      { date: '2026-11-09', duration_min: 480 }, // avg 2h
      { date: '2026-12-08', duration_min: 157 }, // 2.617h = 131%
    ]
    const r = loadRing(logs, today)
    expect(r.over).toBe(true)
    expect(r.pct).toBe(100)
  })
  it('is not over at exactly 130% and caps pct at 100', () => {
    const logs = [
      { date: '2026-11-09', duration_min: 480 },
      { date: '2026-12-08', duration_min: 156 },
    ]
    const r = loadRing(logs, today)
    expect(r.over).toBe(false)
    expect(r.pct).toBe(100)
  })
  it('is null when the 4 prior weeks have no hours (missing duration counts as 0)', () => {
    const logs = [
      { date: '2026-11-20', duration_min: null },
      { date: '2026-12-08', duration_min: 90 },
    ]
    expect(loadRing(logs, today)).toBeNull()
  })
  it('is null for a climber returning after 5+ weeks off', () => {
    const logs = [
      { date: '2026-10-01', duration_min: 120 },
      { date: '2026-12-08', duration_min: 90 },
    ]
    expect(loadRing(logs, today)).toBeNull()
  })
  it('divides by the weeks of history, not always 4', () => {
    // First log Fri 2026-11-20: its partial week is excluded; two full weeks (Nov 23, 30).
    const logs = [
      { date: '2026-11-20', duration_min: 240 }, // partial week, not counted
      { date: '2026-11-25', duration_min: 240 },
      { date: '2026-12-01', duration_min: 240 },
      { date: '2026-12-08', duration_min: 240 },
    ]
    expect(loadRing(logs, today)).toEqual({ hours: 4, avgHours: 4, pct: 100, over: false })
  })
  it('counts a first log on a Monday as a full week', () => {
    const logs = [
      { date: '2026-11-30', duration_min: 120 },
      { date: '2026-12-14', duration_min: 60 },
    ]
    // today Mon 12-14: window Nov 30 -> Dec 14 is 2 weeks, 2 h prior -> 1 h avg
    expect(loadRing(logs, '2026-12-14')).toEqual({ hours: 1, avgHours: 1, pct: 100, over: false })
  })
  it('starts after a Sunday first log at the next Monday', () => {
    const logs = [
      { date: '2026-11-29', duration_min: 600 }, // Sunday, excluded
      { date: '2026-12-07', duration_min: 120 },
      { date: '2026-12-14', duration_min: 60 },
    ]
    // window Mon Nov 30 -> Dec 14 = 2 weeks; only the 2 h counts
    expect(loadRing(logs, '2026-12-14')).toEqual({ hours: 1, avgHours: 1, pct: 100, over: false })
    expect(loadRing([logs[0], { date: '2026-12-07', duration_min: 120 }], '2026-12-13')).toBeNull()
  })
  it('ignores a missing duration this week', () => {
    const logs = [
      { date: '2026-11-09', duration_min: 480 }, // avg 2h
      { date: '2026-12-08', duration_min: null },
      { date: '2026-12-09', duration_min: 60 },
    ]
    expect(loadRing(logs, today)).toEqual({ hours: 1, avgHours: 2, pct: 50, over: false })
  })
})

describe('nextGradeRing', () => {
  const today = '2026-12-10'
  const log = (date, s, f = 0, grade = 'V6') => ({
    date,
    climbs: { boulder: { [grade]: { s, f, p: 0 } } },
  })
  it('counts sends in the last 30 days only; a flash adds nothing extra', () => {
    const logs = [
      log('2026-12-09', 3, 1),
      log('2026-11-09', 5), // 31 days back
      log('2026-11-11', 0, 0, 'V5'), // other grade
    ]
    expect(nextGradeRing(logs, 'V6', today)).toEqual({
      grade: 'V6', next: 'V7', count: 3, pct: 30, ready: false,
    })
  })
  it('does not add flashes on top of sends', () => {
    expect(nextGradeRing([log('2026-12-09', 2, 2)], 'V6', today).count).toBe(2)
  })
  it('excludes the 30-day-back log', () => {
    expect(nextGradeRing([log('2026-11-10', 5)], 'V6', today)).toBeNull()
  })
  it('includes the 29-day-back boundary', () => {
    expect(nextGradeRing([log('2026-11-11', 2)], 'V6', today).count).toBe(2)
  })
  it('is ready at 10', () => {
    const r = nextGradeRing([log('2026-12-01', 12)], 'V6', today)
    expect(r.pct).toBe(100)
    expect(r.ready).toBe(true)
  })
  it('is null for non V-scale apex or zero count', () => {
    expect(nextGradeRing([log('2026-12-09', 3)], '6B+', today)).toBeNull()
    expect(nextGradeRing([log('2026-12-09', 3)], null, today)).toBeNull()
    expect(nextGradeRing([], 'V6', today)).toBeNull()
    expect(nextGradeRing([{ date: '2026-12-09' }], 'V6', today)).toBeNull()
  })
})

describe('rehabSummary', () => {
  const table = { shoulder: { 2: [{}, {}, {}, {}] } }
  const payload = (phase) => ({
    plan: { region: 'shoulder', plan_started_at: '2026-11-01' },
    phase,
  })
  it('is null without a plan', () => {
    expect(rehabSummary({ plan: null, phase: null }, table)).toBeNull()
  })
  it('builds segments from the current phase', () => {
    const r = rehabSummary(
      payload({ phase: 2, day_in_phase: 14, phase_length: 28, days: 27 }),
      table,
    )
    expect(r).toEqual({
      title: 'shoulder rehab', day: 28, phase: 2, segments: [1, 0.5, 0], exercises: 4,
    })
  })
  it('has null exercises when the table has none for the phase', () => {
    const r = rehabSummary(
      payload({ phase: 1, day_in_phase: 1, phase_length: 14, days: 0 }),
      table,
    )
    expect(r.exercises).toBeNull()
    expect(r.segments[0]).toBeCloseTo(1 / 14)
    expect(r.day).toBe(1)
  })
})

describe('loadRingGap', () => {
  const today = '2026-12-10'
  it('is new without logs or under 2 weeks of history', () => {
    expect(loadRingGap([], today)).toBe('new')
    expect(loadRingGap([{ date: '2026-12-01', duration_min: 60 }], today)).toBe('new')
  })
  it('is break when history exists but the prior 4 weeks are empty', () => {
    const logs = [{ date: '2026-10-01', duration_min: 60 }, { date: '2026-12-08', duration_min: 60 }]
    expect(loadRingGap(logs, today)).toBe('break')
  })
  it('is no-duration when prior logs exist but none have a length', () => {
    const logs = [{ date: '2026-11-09' }, { date: '2026-11-16', duration_min: null }, { date: '2026-12-08', duration_min: 60 }]
    expect(loadRingGap(logs, today)).toBe('no-duration')
  })
  it('ignores minutes in the partial first week the ring also ignores', () => {
    const logs = [{ date: '2026-11-11', duration_min: 60 }, { date: '2026-12-08', duration_min: 60 }]
    expect(loadRingGap(logs, today)).not.toBe('no-duration')
  })
  it('is null when the ring can be drawn', () => {
    const logs = [{ date: '2026-11-09', duration_min: 480 }, { date: '2026-12-08', duration_min: 60 }]
    expect(loadRingGap(logs, today)).toBeNull()
  })
})

describe('sendRowsFromLogs', () => {
  const mk = (date, climbs) => ({ date, climbs })
  it('takes the weekday from the log date, not entry time', () => {
    const rows = sendRowsFromLogs([{ ...mk('2026-12-08', { boulder: { V5: { s: 1, f: 0, p: 0 } } }), created_at: '2026-12-10T09:00:00Z' }])
    expect(rows).toEqual([{ grade: 'V5', discipline: 'Boulder', weekday: 'Tue' }])
  })
  it('takes discipline from the climbs key', () => {
    const rows = sendRowsFromLogs([mk('2026-12-08', { route: { '5.11a': { s: 1, f: 0, p: 0 } }, boulder: { V2: { s: 1, f: 0, p: 0 } } })])
    expect(rows.map((r) => r.discipline)).toEqual(['Route', 'Boulder'])
  })
  it('orders newest log first, hardest first within a log, limited to n', () => {
    const logs = [
      mk('2026-12-05', { boulder: { V9: { s: 1, f: 0, p: 0 } } }),
      mk('2026-12-09', { boulder: { V3: { s: 2, f: 0, p: 0 }, V10: { s: 1, f: 0, p: 0 }, V4: { s: 1, f: 0, p: 0 } } }),
    ]
    expect(sendRowsFromLogs(logs).map((r) => r.grade)).toEqual(['V10', 'V4', 'V3'])
    expect(sendRowsFromLogs(logs, 4).map((r) => r.grade)).toEqual(['V10', 'V4', 'V3', 'V9'])
  })
  it('skips grades with no sends and tolerates missing climbs', () => {
    const logs = [mk('2026-12-09', { boulder: { V6: { s: 0, f: 0, p: 2 } } }), { date: '2026-12-08' }]
    expect(sendRowsFromLogs(logs)).toEqual([])
    expect(sendRowsFromLogs(undefined)).toEqual([])
  })
})
