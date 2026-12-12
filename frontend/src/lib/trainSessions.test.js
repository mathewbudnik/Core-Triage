import { describe, it, expect } from 'vitest'
import { sessionForDay } from './trainSessions'

const plan = {
  start_date: '2026-12-07',
  plan_data: {
    training_days: ['monday', 'wednesday'],
    sessions: [{ week: 1, day_in_week: 1, type: 'power' }, { week: 1, day_in_week: 2, type: 'endurance' }],
  },
}

describe('sessionForDay', () => {
  it('maps plan days to dates', () => {
    expect(sessionForDay(plan, '2026-12-07').type).toBe('power')
    expect(sessionForDay(plan, '2026-12-09').type).toBe('endurance')
    expect(sessionForDay(plan, '2026-12-08')).toBeNull()
    expect(sessionForDay(plan, '2026-12-06')).toBeNull()
  })
})
