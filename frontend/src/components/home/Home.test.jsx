import { render, screen, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import { MemoryRouter } from 'react-router-dom'
import HubTab from '../HubTab'
import * as api from '../../api'
import { clearAll } from '../../lib/dataCache'

vi.mock('../../api')

const TODAY = '2026-12-10' // a Thursday
const user = { id: 1, display_name: 'Mathew Budnik' }

const pendingReadiness = {
  date: TODAY, checked_in: false, score: null, active_injury: null, history: [], factors: [], missing: [],
}

const fiveExercises = [1, 2, 3, 4, 5].map((n) => ({ name: `Ex ${n}` }))
const planStarting = (startDate) => ({
  start_date: startDate,
  plan_data: {
    days_per_week: 3,
    sessions: [
      { week: 1, day_in_week: 1, type: 'power', duration_min: 75, main: fiveExercises },
      { week: 1, day_in_week: 2, type: 'endurance', duration_min: 60, main: fiveExercises },
    ],
  },
})

function boulderLog(date, grade, sends, extra = {}) {
  return { date, duration_min: 60, intensity: 5, climbs: { boulder: { [grade]: { s: sends, f: 0, p: 0 } } }, ...extra }
}

let prevSkip
beforeAll(() => {
  prevSkip = MotionGlobalConfig.skipAnimations
  MotionGlobalConfig.skipAnimations = true
})
afterAll(() => { MotionGlobalConfig.skipAnimations = prevSkip })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 10, 9, 0))
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })
  clearAll()
  vi.resetAllMocks()
  // A brand-new user: nothing logged, no plan, no rehab.
  api.getReadiness.mockResolvedValue(pendingReadiness)
  api.getMeState.mockResolvedValue({ apex_grade: null, recent_sends: [], pentagon: null })
  api.getPrescription.mockResolvedValue(null)
  api.getTrainingLogs.mockResolvedValue([])
  api.getRehabPlan.mockResolvedValue({ plan: null, phase: null })
  api.getActivePlan.mockResolvedValue(null)
  api.getSessions.mockResolvedValue([])
  api.getTrainingStats.mockResolvedValue(null)
  api.getPyramid.mockResolvedValue(null)
})

afterEach(() => { vi.useRealTimers() })

function renderHome(u = user) {
  return render(<MemoryRouter><HubTab user={u} onLoginClick={() => {}} /></MemoryRouter>)
}

describe('Home', () => {
  it('greets by the first word of the display name in one h1, with the date above', async () => {
    renderHome()
    expect(screen.getByRole('heading', { level: 1, name: 'Morning, Mathew' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText('THURSDAY, DEC 10')).toBeInTheDocument()
    await screen.findByText('No sends logged yet.')
  })

  it('says Good morning without a display name', async () => {
    renderHome({ id: 2, display_name: '' })
    expect(screen.getByRole('heading', { level: 1, name: 'Good morning' })).toBeInTheDocument()
    await screen.findByText('No sends logged yet.')
  })

  it('shows a brand-new user the check-in, empty states and no data rings', async () => {
    renderHome()
    expect(await screen.findByText('How does your body feel?')).toBeInTheDocument()
    expect(await screen.findByText('No sends logged yet.')).toBeInTheDocument()
    expect(screen.getByText('Load: log 2 weeks to compare')).toBeInTheDocument()
    expect(screen.queryByText(/^To V/i)).toBeNull()
    expect(screen.getByText('Log a few sends to get your first focus block.')).toBeInTheDocument()
    expect(screen.queryByText(/^Rehab$/i)).toBeNull()
    expect(screen.getByText('0 sessions')).toBeInTheDocument()
    // Columns start at lg (1024px); below that Home is one column.
    const weekCell = screen.getByText('0 sessions').closest('section').parentElement
    expect(weekCell).toHaveClass('lg:col-span-2')
    expect(weekCell.parentElement).toHaveClass('lg:grid-cols-3')
    expect(weekCell.parentElement.className).not.toMatch(/\bmd:/)
  })

  it("shows today's plan session with Start to Train", async () => {
    api.getActivePlan.mockResolvedValue(planStarting(TODAY))
    renderHome()
    expect(await screen.findByText(/^Today's session$/i)).toBeInTheDocument()
    expect(screen.getByText('Power, 75 min')).toBeInTheDocument()
    expect(screen.getByText('5 exercises')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Start/ })).toHaveAttribute('href', '/train')
  })

  it('shows Rest day and the next session, without Start, on a plan rest day', async () => {
    api.getActivePlan.mockResolvedValue(planStarting('2026-12-09'))
    renderHome()
    expect(await screen.findByText('Rest day')).toBeInTheDocument()
    expect(screen.getByText('Next: Fri, Endurance')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Start/ })).toBeNull()
  })

  it('names the ready state with the real count when over 10 sends', async () => {
    api.getMeState.mockResolvedValue({ apex_grade: 'V6', recent_sends: [], pentagon: {} })
    api.getTrainingLogs.mockResolvedValue([boulderLog('2026-12-08', 'V6', 14)])
    renderHome()
    expect(await screen.findByRole('img', { name: 'Ready for V7: 14 sends at V6 this month' })).toBeInTheDocument()
  })

  it('shows Plan finished with a link to build a new plan when the plan has ended', async () => {
    api.getActivePlan.mockResolvedValue(planStarting('2026-10-01'))
    renderHome()
    expect(await screen.findByText('Plan finished')).toBeInTheDocument()
    expect(screen.queryByText('Rest day')).toBeNull()
    expect(screen.queryByRole('link', { name: /Start/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Build a new plan' })).toHaveAttribute('href', '/train')
  })

  it('shows the rehab card linking to Recover with an active rehab plan', async () => {
    api.getRehabPlan.mockResolvedValue({
      plan: { region: 'Finger', plan_started_at: '2026-11-13' },
      phase: { phase: 2, day_in_phase: 14, phase_length: 28, days: 27 },
    })
    renderHome()
    expect(await screen.findByText(/^Rehab$/i)).toBeInTheDocument()
    expect(screen.getByText('Finger rehab')).toBeInTheDocument()
    expect(screen.getByText('Day 28')).toBeInTheDocument()
    expect(screen.getByText(/^Phase 2 of 3/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Finger rehab/ })).toHaveAttribute('href', '/recover')
  })

  it('draws the next-grade ring with its meaning in the accessible name', async () => {
    api.getMeState.mockResolvedValue({ apex_grade: 'V6', recent_sends: [], pentagon: {} })
    api.getTrainingLogs.mockResolvedValue([boulderLog('2026-12-08', 'V6', 3), boulderLog('2026-11-20', 'V6', 1)])
    renderHome()
    expect(await screen.findByRole('img', { name: '4 of 10 sends at V6 this month toward V7' })).toBeInTheDocument()
    expect(screen.getByText('4 / 10')).toBeInTheDocument()
    expect(screen.getByText(/^To V7$/i)).toBeInTheDocument()
  })

  it('shows Ready for the next grade at 10 sends, untruncated', async () => {
    api.getMeState.mockResolvedValue({ apex_grade: 'V6', recent_sends: [], pentagon: {} })
    api.getTrainingLogs.mockResolvedValue([boulderLog('2026-12-08', 'V6', 10)])
    renderHome()
    const value = await screen.findByText('Ready for V7')
    expect(value).not.toHaveClass('truncate')
    expect(screen.getByRole('img', { name: 'Ready for V7: 10 sends at V6 this month' })).toBeInTheDocument()
  })

  it('shows the compare text, not a ring, for a new user with under 2 weeks of logs', async () => {
    api.getTrainingLogs.mockResolvedValue([boulderLog('2026-12-08', 'V3', 1, { duration_min: 90 })])
    renderHome()
    expect(await screen.findByText('Load: log 2 weeks to compare')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /^Load:/ })).toBeNull()
  })

  it('says back after a break for a returning climber', async () => {
    api.getTrainingLogs.mockResolvedValue([
      boulderLog('2026-12-08', 'V3', 1, { duration_min: 90 }),
      boulderLog('2026-10-01', 'V3', 1, { duration_min: 120 }),
    ])
    renderHome()
    expect(await screen.findByText('Load: back after a break, keep logging')).toBeInTheDocument()
    expect(screen.queryByText('Load: log 2 weeks to compare')).toBeNull()
  })

  it('draws the load ring once there are two weeks of logs', async () => {
    api.getTrainingLogs.mockResolvedValue([
      boulderLog('2026-12-08', 'V3', 1, { duration_min: 120 }),
      boulderLog('2026-11-09', 'V3', 1, { duration_min: 240 }),
    ])
    renderHome()
    expect(await screen.findByText('2 h')).toBeInTheDocument()
    expect(screen.getByText(/^Load$/i)).toBeInTheDocument()
    expect(screen.queryByText('Load: log 2 weeks to compare')).toBeNull()
    expect(screen.getByText('1 session')).toBeInTheDocument()
  })

  it('lists the last three sends from the logs by log date, with discipline and weekday', async () => {
    api.getMeState.mockResolvedValue({ apex_grade: 'V5', pentagon: {}, recent_sends: [] })
    api.getTrainingLogs.mockResolvedValue([
      boulderLog('2026-12-08', 'V5', 1),
      { date: '2026-12-07', climbs: { route: { '5.11a': { s: 1, f: 0, p: 0 } } } },
      boulderLog('2026-12-06', 'V4', 1),
      boulderLog('2026-12-05', 'V2', 1),
    ])
    renderHome()
    const list = await screen.findByRole('list', { name: 'Recent sends' })
    const rows = within(list).getAllByRole('listitem')
    expect(rows).toHaveLength(3)
    expect(rows[0]).toHaveTextContent('V5')
    expect(rows[0]).toHaveTextContent('Boulder')
    expect(rows[0]).toHaveTextContent('Tue')
    expect(rows[1]).toHaveTextContent('5.11a')
    expect(rows[1]).toHaveTextContent('Route')
    expect(screen.getByRole('link', { name: 'All progress' })).toHaveAttribute('href', '/progress')
  })
})
