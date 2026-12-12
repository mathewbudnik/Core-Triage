import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import { MemoryRouter } from 'react-router-dom'
import TrainTab from './TrainTab'
import * as api from '../api'
import { clearAll } from '../lib/dataCache'

vi.mock('../api')

const user = { id: 1, display_name: 'Mathew Budnik' }
const profile = { id: 1, experience_level: 'intermediate' }

let prevSkip
beforeAll(() => {
  prevSkip = MotionGlobalConfig.skipAnimations
  MotionGlobalConfig.skipAnimations = true
})
afterAll(() => { MotionGlobalConfig.skipAnimations = prevSkip })

beforeEach(() => {
  clearAll()
  vi.resetAllMocks()
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  })
  api.getTrainingLogs.mockResolvedValue([])
  api.getActivePlan.mockResolvedValue(null)
})

const renderTrain = (props = {}) =>
  render(
    <MemoryRouter>
      <TrainTab user={user} dbReady onLoginClick={vi.fn()} {...props} />
    </MemoryRouter>,
  )

describe('TrainTab (characterization)', () => {
  it('shows the login button with no user', () => {
    renderTrain({ user: null })
    expect(screen.getByRole('button', { name: /log in or create account/i })).toBeInTheDocument()
  })

  it('shows profile setup when the profile is a 404', async () => {
    api.getProfile.mockRejectedValue(new Error('404 not set'))
    renderTrain()
    expect(await screen.findByText(/set up your training plan/i)).toBeInTheDocument()
  })

  it('shows the error text and Retry when the profile fetch fails', async () => {
    api.getProfile.mockRejectedValue(new Error('Server exploded'))
    renderTrain()
    expect(await screen.findByText('Server exploded')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
  })

  it('offers Build my plan with a profile but no plan, and surfaces the plan-limit error', async () => {
    api.getProfile.mockResolvedValue(profile)
    api.generatePlan.mockRejectedValue(new Error('plan_limit_reached'))
    renderTrain()
    fireEvent.click(await screen.findByRole('button', { name: /build my plan/i }))
    expect(await screen.findByText(/You already have an active plan/)).toBeInTheDocument()
  })

  it('opens profile setup from Edit climbing profile', async () => {
    api.getProfile.mockResolvedValue(profile)
    renderTrain()
    fireEvent.click(await screen.findByRole('button', { name: /edit climbing profile/i }))
    await waitFor(() => expect(screen.getByText(/set up your training plan/i)).toBeInTheDocument())
  })
})
