import { describe, it, expect } from 'vitest'
import {
  gradeRank,
  progressWindow,
  sendsByGrade,
  windowTotal,
  preferredDiscipline,
  weeklyBars,
  weakestSkill,
} from './progressStats'

const TODAY = '2026-12-12' // a Saturday
const log = (date, climbs) => ({ date, climbs })
const none = { limitReached: false }

describe('gradeRank', () => {
  it('orders V grades and YDS grades', () => {
    expect(gradeRank('V0')).toBeLessThan(gradeRank('V10'))
    expect(gradeRank('5.9')).toBe(1036)
    expect(gradeRank('5.10a')).toBe(1040)
    expect(gradeRank('5.9')).toBeLessThan(gradeRank('5.10a'))
    expect(gradeRank('5.10a')).toBeLessThan(gradeRank('5.10d'))
    expect(gradeRank('5.10d')).toBeLessThan(gradeRank('5.11a'))
  })
  it('returns -1 for anything else', () => {
    expect(gradeRank('5.10a/b')).toBe(-1)
    expect(gradeRank('')).toBe(-1)
  })
})

describe('progressWindow', () => {
  it('starts on the Monday 11 weeks before this week and ends today', () => {
    expect(progressWindow(TODAY)).toEqual({ fromIso: '2026-09-21', toIso: TODAY })
  })
})

describe('sendsByGrade', () => {
  const logs = [
    log('2026-12-01', { boulder: { V4: { s: 3, f: 2, p: 9 }, V2: { s: 3, f: 0 } }, route: { '5.10a': { s: 4, f: 0 } } }),
    log('2026-09-20', { boulder: { V8: { s: 5, f: 0 } } }),
    log('2026-09-21', { boulder: { V1: { s: 1, f: 0 } } }),
    log('2026-12-02', {}),
    { date: '2026-12-03' },
  ]
  const { fromIso, toIso } = progressWindow(TODAY)
  it('counts s only (flashes are a subset), ignores p, windows by date, keeps disciplines apart, hardest first', () => {
    const rows = sendsByGrade(logs, 'boulder', fromIso, toIso)
    expect(rows).toEqual([
      { grade: 'V4', s: 3, f: 2, total: 3 },
      { grade: 'V2', s: 3, f: 0, total: 3 },
      { grade: 'V1', s: 1, f: 0, total: 1 },
    ])
    expect(windowTotal(rows)).toBe(7)
    expect(sendsByGrade(logs, 'route', fromIso, toIso)).toEqual([{ grade: '5.10a', s: 4, f: 0, total: 4 }])
  })
  it('does not add flashes on top of sends', () => {
    const l = [log('2026-12-08', { boulder: { V4: { s: 10, f: 4 } } })]
    expect(sendsByGrade(l, 'boulder', fromIso, toIso)).toEqual([{ grade: 'V4', s: 10, f: 4, total: 10 }])
    expect(weeklyBars(l, 'boulder', '4w', TODAY, none).bars.at(-1).total).toBe(10)
  })
  it('drops zero-total and unparseable grades', () => {
    const l = [log('2026-12-01', { boulder: { V3: { s: 0, f: 0, p: 2 }, weird: { s: 2, f: 0 } } })]
    expect(sendsByGrade(l, 'boulder', fromIso, toIso)).toEqual([])
  })
})

describe('preferredDiscipline', () => {
  it('picks route when only routes were sent', () => {
    expect(preferredDiscipline([log('2026-12-01', { route: { '5.9': { s: 1 } } })], TODAY)).toBe('route')
  })
  it('defaults to boulder with no logs or a tie', () => {
    expect(preferredDiscipline([], TODAY)).toBe('boulder')
    expect(
      preferredDiscipline([log('2026-12-01', { route: { '5.9': { s: 1 } }, boulder: { V1: { s: 1 } } })], TODAY),
    ).toBe('boulder')
  })
})

describe('weeklyBars', () => {
  it('12w: 12 bars, latest flagged, empty trend null', () => {
    const { bars, trend } = weeklyBars([], 'boulder', '12w', TODAY, none)
    expect(bars).toHaveLength(12)
    expect(bars.at(-1).isLatest).toBe(true)
    expect(bars.filter((b) => b.isLatest)).toHaveLength(1)
    expect(bars.every((b) => b.total === 0)).toBe(true)
    expect(trend).toBeNull()
  })
  it('labels the first bar and each new month; aria is singular for one send', () => {
    const logs = [log('2026-12-08', { boulder: { V1: { s: 1 } } }), log('2026-12-09', { boulder: { V1: { s: 11, f: 0 } } })]
    const { bars } = weeklyBars(logs, 'boulder', '12w', TODAY, none)
    expect(bars[0].key).toBe('2026-09-21')
    expect(bars[0].label).toBe('Sep')
    expect(bars[1].label).toBe('')
    expect(bars.find((b) => b.label === 'Dec').key).toBe('2026-12-07')
    expect(bars.at(-1).aria).toBe('Week of 7 Dec: 12 sends')
    const one = weeklyBars([log('2026-12-08', { boulder: { V1: { s: 1 } } })], 'boulder', '12w', TODAY, none)
    expect(one.bars.at(-1).aria).toBe('Week of 7 Dec: 1 send')
  })
  it('4w: 4 bars', () => {
    expect(weeklyBars([], 'boulder', '4w', TODAY, none).bars).toHaveLength(4)
  })
  it('year: 12 monthly bars ending this month', () => {
    const logs = [log('2026-12-02', { boulder: { V1: { s: 40 } } })]
    const { bars } = weeklyBars(logs, 'boulder', 'year', TODAY, none)
    expect(bars).toHaveLength(12)
    expect(bars.at(-1).key).toBe('2026-12')
    expect(bars[0].label).toBe('Jan')
    expect(bars[1].label).toBe('')
    expect(bars.map((b) => b.label).filter(Boolean)).toEqual(['Jan', 'Apr', 'Jul', 'Oct'])
    expect(bars[1].aria).toBe('February: 0 sends')
    expect(bars.at(-1).aria).toBe('December: 40 sends')
    expect(bars.at(-1).isLatest).toBe(true)
  })
  it('trend compares equal elapsed spans', () => {
    // 4w: current span 2026-11-16..2026-12-12; previous 2026-10-19..2026-11-14
    const logs = [
      ...[0, 1, 2].map((i) => log(`2026-11-1${6 + i}`, { boulder: { V1: { s: 1 } } })),
      log('2026-10-20', { boulder: { V1: { s: 1 } } }),
      log('2026-11-14', { boulder: { V1: { s: 1 } } }),
      log('2026-11-15', { boulder: { V1: { s: 5 } } }), // Sunday after previous end: not counted
    ]
    const { trend } = weeklyBars(logs, 'boulder', '4w', TODAY, none)
    expect(trend).toEqual({ direction: 'up', pct: 50 })
  })
  it('trend is null when the fetch limit hides the previous span', () => {
    const logs = [log('2026-12-01', { boulder: { V1: { s: 3 } } }), log('2026-10-25', { boulder: { V1: { s: 2 } } })]
    expect(weeklyBars(logs, 'boulder', '4w', TODAY, { limitReached: true }).trend).toBeNull()
    expect(weeklyBars(logs, 'boulder', '4w', TODAY, none).trend).not.toBeNull()
  })
  it('limitReached still allows a trend when the oldest log precedes the previous start', () => {
    const logs = [
      log('2026-12-01', { boulder: { V1: { s: 1 } } }),
      log('2026-10-25', { boulder: { V1: { s: 2 } } }),
      log('2026-10-01', { route: { '5.9': { s: 1 } } }),
    ]
    expect(weeklyBars(logs, 'boulder', '4w', TODAY, { limitReached: true }).trend).toEqual({ direction: 'down', pct: 50 })
  })
  it('limitReached hides the trend when the oldest log is exactly the previous start (may be partial)', () => {
    // 4w previous start is 2026-10-19
    const logs = [log('2026-12-01', { boulder: { V1: { s: 1 } } }), log('2026-10-19', { boulder: { V1: { s: 2 } } })]
    expect(weeklyBars(logs, 'boulder', '4w', TODAY, { limitReached: true }).trend).toBeNull()
  })
  it('year trend shifts back 12 calendar months', () => {
    const logs = [
      log('2026-03-01', { boulder: { V1: { s: 3 } } }),
      log('2025-03-01', { boulder: { V1: { s: 2 } } }),
      log('2025-12-13', { boulder: { V1: { s: 9 } } }), // after the previous span's end
    ]
    expect(weeklyBars(logs, 'boulder', 'year', TODAY, none).trend).toEqual({ direction: 'up', pct: 50 })
  })
  it('bars skip unparseable grades, matching the pyramid', () => {
    const logs = [log('2026-12-08', { route: { '5.10a/b': { s: 4 }, '5.10a': { s: 1 } } })]
    const { fromIso, toIso } = progressWindow(TODAY)
    expect(windowTotal(sendsByGrade(logs, 'route', fromIso, toIso))).toBe(1)
    expect(weeklyBars(logs, 'route', '12w', TODAY, none).bars.at(-1).total).toBe(1)
  })
  it('defaults the options argument', () => {
    expect(weeklyBars([], 'boulder', '4w', TODAY).trend).toBeNull()
  })
  it('same when equal', () => {
    const logs = [log('2026-12-01', { boulder: { V1: { s: 2 } } }), log('2026-10-25', { boulder: { V1: { s: 2 } } })]
    expect(weeklyBars(logs, 'boulder', '4w', TODAY, none).trend).toEqual({ direction: 'same', pct: 0 })
  })
})

describe('weakestSkill', () => {
  it('returns the lowest, ties to the first key', () => {
    expect(weakestSkill({ power: 5, crimp: 3, dynamic: 3, technique: 6, mobility: 7 })).toBe('crimp')
  })
  it('is null without two distinct values', () => {
    expect(weakestSkill({ power: 4, crimp: 4, dynamic: 4, technique: 4, mobility: 4 })).toBeNull()
    expect(weakestSkill({ power: null, crimp: null })).toBeNull()
    expect(weakestSkill(null)).toBeNull()
  })
  it('reads the legacy keys crimpy and technical', () => {
    expect(weakestSkill({ power: 4, crimpy: 1, dynamic: 5, technical: 6, mobility: 7 })).toBe('crimp')
    expect(weakestSkill({ power: 4, crimp: 5, crimpy: 1, dynamic: 5, technique: 6, mobility: 7 })).toBe('power')
  })
})
