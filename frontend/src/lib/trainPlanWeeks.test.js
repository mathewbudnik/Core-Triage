import { describe, it, expect } from 'vitest'
import { planWeekOf, weekStartIso, planFinished, currentPlanWeek } from './trainPlanWeeks'

const plan = { start_date: '2026-12-02', duration_weeks: 4 } // a Wednesday

describe('trainPlanWeeks', () => {
  it('gives null before the start', () => {
    expect(planWeekOf(plan, '2026-12-01')).toBeNull()
  })
  it('counts weeks from start_date', () => {
    expect(planWeekOf(plan, '2026-12-02')).toBe(1)
    expect(planWeekOf(plan, '2026-12-08')).toBe(1)
    expect(planWeekOf(plan, '2026-12-09')).toBe(2)
    expect(planWeekOf(plan, '2026-12-29')).toBe(4) // day 28
    expect(planWeekOf(plan, '2026-12-30')).toBeNull() // day 29
  })
  it('gives week start dates', () => {
    expect(weekStartIso(plan, 1)).toBe('2026-12-02')
    expect(weekStartIso(plan, 3)).toBe('2026-12-16')
  })
  it('finishes on the boundary', () => {
    expect(planFinished(plan, '2026-12-29')).toBe(false)
    expect(planFinished(plan, '2026-12-30')).toBe(true)
  })
  it('currentPlanWeek is null when not started or finished', () => {
    expect(currentPlanWeek(plan, '2026-12-01')).toBeNull()
    expect(currentPlanWeek(plan, '2026-12-10')).toBe(2)
    expect(currentPlanWeek(plan, '2026-12-30')).toBeNull()
  })
})
