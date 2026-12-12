import { render, screen, waitFor, fireEvent, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import { MemoryRouter } from 'react-router-dom'
import TrainTab from './TrainTab'
import * as api from '../api'
import { clearAll } from '../lib/dataCache'
import { localTodayIso, toLocalIso } from '../lib/localDate'
import { currentWeekDates } from '../lib/trainSessions'

vi.mock('../api')
vi.mock('./log/LogDrawer', () => ({
  default: ({ open, prefill, onLogged }) =>
    open ? (
      <div role="dialog" aria-label="Log a session">
        <span data-testid="log-date">{prefill.date}</span>
        <button onClick={onLogged}>logged</button>
      </div>
    ) : null,
}))

const setupMock = vi.hoisted(() => ({ stub: false }))
vi.mock('./ProfileSetup', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    default: (props) => (setupMock.stub
      ? <button onClick={() => props.onComplete({ id: 1 })}>complete profile</button>
      : <actual.default {...props} />),
  }
})

const user = { id: 1, display_name: 'Mathew Budnik' }
const profile = { id: 1, experience_level: 'intermediate' }
const today = localTodayIso()

// A plan whose week 1 starts `weeksAgo` Mondays back, training every day.
function makePlan(weeksAgo) {
  const monday = new Date(currentWeekDates(today)[0] + 'T00:00:00')
  monday.setDate(monday.getDate() - 7 * weeksAgo)
  const sessions = []
  for (let week = 1; week <= 4; week += 1) {
    for (let d = 1; d <= 7; d += 1) {
      sessions.push({
        session_index: (week - 1) * 7 + d, week, day_in_week: d, type: 'power', duration_min: 60,
        warm_up: ['Easy traverse'],
        main: [{ exercise: `Week ${week} ladders`, sets: 3, reps: '3' }],
        cool_down: ['Stretch'],
      })
    }
  }
  return {
    id: 9, duration_weeks: 4, start_date: toLocalIso(monday),
    plan_data: { training_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'], sessions },
  }
}

let prevSkip
beforeAll(() => {
  prevSkip = MotionGlobalConfig.skipAnimations
  MotionGlobalConfig.skipAnimations = true
})
afterAll(() => { MotionGlobalConfig.skipAnimations = prevSkip })

const mockMedia = (matches) => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  })
}

beforeEach(() => {
  setupMock.stub = false
  clearAll()
  localStorage.clear()
  vi.resetAllMocks()
  mockMedia(true)
  api.getProfile.mockResolvedValue(profile)
  api.getTrainingLogs.mockResolvedValue([])
  api.getActivePlan.mockResolvedValue(makePlan(1))
  api.getRehabPlan.mockResolvedValue({ plan: { region: 'Shoulder' }, phase: { phase: 2 } })
})

const renderTrain = (props = {}) =>
  render(
    <MemoryRouter>
      <TrainTab user={user} dbReady onLoginClick={vi.fn()} {...props} />
    </MemoryRouter>,
  )

describe('TrainTab ready layout', () => {
  it('shows the label, one h1, strip, session, plan and rehab cards', async () => {
    renderTrain()
    expect(await screen.findByText('WEEK 2 OF 4')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Train' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { pressed: true }).length).toBeGreaterThan(0)
    expect(screen.getByText('TODAY')).toBeInTheDocument()
    expect(screen.getByText('YOUR 4-WEEK PLAN')).toBeInTheDocument()
    expect(await screen.findByText('TRAINING AROUND YOUR SHOULDER')).toBeInTheDocument()
  })

  it('has no rehab card when getRehabPlan rejects', async () => {
    api.getRehabPlan.mockRejectedValue(new Error('nope'))
    renderTrain()
    await screen.findByText('WEEK 2 OF 4')
    await waitFor(() => expect(api.getRehabPlan).toHaveBeenCalled())
    expect(screen.queryByText(/TRAINING AROUND YOUR/)).not.toBeInTheDocument()
  })

  it('has no rehab card without a training plan, and no empty wrapper', async () => {
    api.getActivePlan.mockResolvedValue(null)
    const { container } = renderTrain()
    await screen.findByRole('button', { name: /build my plan/i })
    await waitFor(() => expect(api.getRehabPlan).toHaveBeenCalled())
    expect(screen.queryByText(/TRAINING AROUND YOUR/)).not.toBeInTheDocument()
    const side = container.querySelector('[data-col="side"]')
    expect(Array.from(side.children).every((c) => c.textContent !== '' || c.tagName === 'DIV' && c.querySelector('button'))).toBe(true)
  })

  it('fetches logs (200) and rehab for today once', async () => {
    renderTrain()
    await screen.findByText('WEEK 2 OF 4')
    expect(api.getTrainingLogs).toHaveBeenCalledWith(200)
    expect(api.getRehabPlan).toHaveBeenCalledTimes(1)
    expect(api.getRehabPlan).toHaveBeenCalledWith(today)
  })
})

describe('TrainTab one h1 per state', () => {
  const h1s = () => screen.getAllByRole('heading', { level: 1 })

  it('no-auth', () => {
    renderTrain({ user: null })
    expect(h1s()).toHaveLength(1)
  })
  it('setup', async () => {
    api.getProfile.mockRejectedValue(new Error('404 not set'))
    renderTrain()
    await screen.findByText(/set up your training plan/i)
    expect(h1s()).toHaveLength(1)
  })
  it('error', async () => {
    api.getProfile.mockRejectedValue(new Error('Server exploded'))
    renderTrain()
    await screen.findByText('Server exploded')
    expect(h1s()).toHaveLength(1)
  })
  it('no plan', async () => {
    api.getActivePlan.mockResolvedValue(null)
    renderTrain()
    await screen.findByRole('button', { name: /build my plan/i })
    expect(h1s()).toHaveLength(1)
  })
  it('ready', async () => {
    renderTrain()
    await screen.findByText('WEEK 2 OF 4')
    expect(h1s()).toHaveLength(1)
  })
})

describe('TrainTab week jump and ticks', () => {
  it('jumps to week 3 and ticking writes that session key', async () => {
    api.getActivePlan.mockResolvedValue(makePlan(3)) // today is in week 4, so week 3 is past
    renderTrain()
    await screen.findByText('WEEK 4 OF 4')
    fireEvent.click(screen.getByRole('button', { name: /^Week 3/ }))
    expect(await screen.findByText('MONDAY')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mark Warm-up done' }))
    // week 3 Monday: session_index (3-1)*7+1 = 15
    expect(JSON.parse(localStorage.getItem('ct.train.ticks.9.15'))).toEqual(['warm-up'])
  })
})

describe('TrainTab logging', () => {
  it('Log it on a past day opens the drawer with that date, and onLogged reloads', async () => {
    api.getActivePlan.mockResolvedValue(makePlan(3))
    renderTrain()
    await screen.findByText('WEEK 4 OF 4')
    fireEvent.click(screen.getByRole('button', { name: /^Week 3/ }))
    await screen.findByText('MONDAY')
    screen.getAllByRole('button', { name: /^Mark .* done$/ }).forEach((b) => fireEvent.click(b))
    fireEvent.click(await screen.findByRole('button', { name: 'Log it' }))
    const expected = currentWeekDates(today)[0]
    const monday = new Date(expected + 'T00:00:00')
    monday.setDate(monday.getDate() - 7 * 3 + 14)
    expect(await screen.findByTestId('log-date')).toHaveTextContent(toLocalIso(monday))

    const plans = api.getActivePlan.mock.calls.length
    const logs = api.getTrainingLogs.mock.calls.length
    fireEvent.click(screen.getByText('logged'))
    await waitFor(() => {
      expect(api.getActivePlan.mock.calls.length).toBeGreaterThan(plans)
      expect(api.getTrainingLogs.mock.calls.length).toBeGreaterThan(logs)
    })
  })
})

describe('TrainTab future day and plan errors', () => {
  it('Log from a future day sheet opens the drawer without a date', async () => {
    renderTrain()
    await screen.findByText('WEEK 2 OF 4')
    fireEvent.click(screen.getByRole('button', { name: /Week 3/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'View session' }))
    fireEvent.click(await screen.findByRole('button', { name: /^Log this session/ }))
    expect(await screen.findByTestId('log-date')).toBeEmptyDOMElement()
  })

  it('shows a plan error when rebuilding the profile fails with a plan present', async () => {
    setupMock.stub = true
    api.generatePlan.mockRejectedValue(new Error('plan_limit_reached'))
    renderTrain()
    fireEvent.click(await screen.findByRole('button', { name: /edit climbing profile/i }))
    fireEvent.click(await screen.findByRole('button', { name: 'complete profile' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/You already have an active plan/)
  })
})

describe('TrainTab breakpoints', () => {
  it('desktop puts the plan card in the side column', async () => {
    const { container } = renderTrain()
    await screen.findByText('WEEK 2 OF 4')
    const side = container.querySelector('[data-col="side"]')
    expect(side).not.toBeNull()
    expect(within(side).getByText('YOUR 4-WEEK PLAN')).toBeInTheDocument()
  })

  it('mobile is a single column', async () => {
    mockMedia(false)
    const { container } = renderTrain()
    await screen.findByText('WEEK 2 OF 4')
    expect(container.querySelector('[data-col]')).toBeNull()
    expect(screen.getByText('YOUR 4-WEEK PLAN')).toBeInTheDocument()
  })
})
