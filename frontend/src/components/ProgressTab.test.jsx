import { render, screen, waitFor, act, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

const api = vi.hoisted(() => ({
  getProfile: vi.fn(),
  getMe: vi.fn(),
  getTrainingLogs: vi.fn(),
  getMeState: vi.fn(),
  getPentagonSnapshots: vi.fn(),
  getTrainingStats: vi.fn(),
}))
vi.mock('../api', () => api)
vi.mock('../hooks/useHubData', () => ({ useHubData: () => ({ styleProfile: null }) }))
vi.mock('./identity/Pentagon', () => ({ default: () => <div /> }))
vi.mock('./identity/IdentityLabel', () => ({ default: () => <div /> }))
vi.mock('./identity/PentagonMorphTimeline', () => ({ default: () => <div /> }))

import ProgressTab from './ProgressTab'
import { localTodayIso } from '../lib/localDate'

const user = { id: 1, display_name: 'Mathew' }
const HARDEST = 'HARDEST SEND'
const boulderLog = () => ({ date: localTodayIso(), climbs: { boulder: { V4: { s: 2, f: 0 } } } })
const routeLog = () => ({ date: localTodayIso(), climbs: { route: { '5.11a': { s: 3, f: 0 } } } })

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  api.getProfile.mockResolvedValue({ experience: 'intermediate' })
  api.getTrainingLogs.mockResolvedValue([boulderLog()])
  api.getMeState.mockResolvedValue({ apex_grade: 'V4', pentagon: {}, recent_sends: [] })
  api.getPentagonSnapshots.mockResolvedValue({ snapshots: [] })
  api.getTrainingStats.mockResolvedValue(null)
})

const renderTab = (u = user) => render(<MemoryRouter><ProgressTab user={u} onLoginClick={() => {}} /></MemoryRouter>)
const oneH1 = () => {
  const h = screen.getAllByRole('heading', { level: 1 })
  expect(h).toHaveLength(1)
  expect(h[0]).toHaveTextContent('Progress')
}

describe('ProgressTab', () => {
  it('refetches once on ct:session-logged with no spinner and the data kept', async () => {
    renderTab()
    expect(await screen.findByText(HARDEST)).toBeInTheDocument()
    expect(api.getTrainingLogs).toHaveBeenCalledWith(365)
    act(() => { window.dispatchEvent(new Event('ct:session-logged')) })
    await waitFor(() => expect(api.getTrainingLogs).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(api.getMeState).toHaveBeenCalledTimes(2))
    await act(async () => {})
    expect(api.getTrainingLogs).toHaveBeenCalledTimes(2)
    expect(api.getMeState).toHaveBeenCalledTimes(2)
    expect(api.getProfile).toHaveBeenCalledTimes(2)
    expect(document.querySelector('.animate-spin')).toBeNull()
    expect(screen.getByText(HARDEST)).toBeInTheDocument()
  })

  it('renders the no-auth state with its icon and no photo', () => {
    const { container } = renderTab(null)
    expect(screen.getByText('Log in to see your progress')).toBeInTheDocument()
    expect(container.querySelector('svg')).not.toBeNull()
    expect(container.querySelector('img, picture')).toBeNull()
  })

  it('keeps the derived discipline after a refresh that would prefer the other one', async () => {
    renderTab()
    await screen.findByText(HARDEST)
    expect(screen.getByRole('tab', { name: 'Boulder' })).toHaveAttribute('aria-selected', 'true')
    api.getTrainingLogs.mockResolvedValue([routeLog(), routeLog()])
    act(() => { window.dispatchEvent(new Event('ct:session-logged')) })
    await waitFor(() => expect(api.getTrainingLogs).toHaveBeenCalledTimes(2))
    await act(async () => {})
    expect(screen.getByRole('tab', { name: 'Boulder' })).toHaveAttribute('aria-selected', 'true')
    expect(localStorage.getItem('ct.progress.discipline')).toBeNull()
  })

  it('shows the profile prompt under the h1 when there is no profile', async () => {
    api.getProfile.mockRejectedValue(new Error('404 not set'))
    renderTab()
    expect(await screen.findByText('Set up your climbing profile first')).toBeInTheDocument()
    oneH1()
    expect(document.querySelector('.animate-spin')).toBeNull()
  })

  it('offers Retry when the profile fails to load, then shows progress', async () => {
    api.getProfile.mockRejectedValueOnce(new Error('boom'))
    renderTab()
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    expect(await screen.findByText(HARDEST)).toBeInTheDocument()
  })

  it('asks for a display name when the user has none, keeping the h1', async () => {
    renderTab({ id: 1, display_name: null })
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByText(HARDEST)).toBeNull()
    oneH1()
  })

  it('keeps the data on screen when a background refresh fails', async () => {
    renderTab()
    await screen.findByText(HARDEST)
    api.getProfile.mockRejectedValue(new Error('offline'))
    act(() => { window.dispatchEvent(new Event('ct:session-logged')) })
    await waitFor(() => expect(api.getProfile).toHaveBeenCalledTimes(2))
    await act(async () => {})
    expect(screen.getByText(HARDEST)).toBeInTheDocument()
    expect(screen.queryByText("Progress didn't load")).toBeNull()
  })

  it('has exactly one h1 Progress while loading, with no profile, on error and when ready', async () => {
    api.getProfile.mockReturnValue(new Promise(() => {}))
    const loading = renderTab()
    oneH1()
    loading.unmount()

    api.getProfile.mockRejectedValue(new Error('404 not set'))
    const noProfile = renderTab()
    await screen.findByText('Set up your climbing profile first')
    oneH1()
    noProfile.unmount()

    api.getProfile.mockRejectedValue(new Error('boom'))
    const err = renderTab()
    await screen.findByRole('button', { name: 'Retry' })
    oneH1()
    err.unmount()

    api.getProfile.mockResolvedValue({ experience: 'intermediate' })
    renderTab()
    await screen.findByText(HARDEST)
    oneH1()
    expect(screen.getByText('LAST 12 WEEKS')).toBeInTheDocument()
  })

  it('opens a route-only history on Route and remembers the user pick', async () => {
    api.getTrainingLogs.mockResolvedValue([routeLog()])
    const first = renderTab()
    await screen.findByText(HARDEST)
    expect(screen.getByRole('tab', { name: 'Route' })).toHaveAttribute('aria-selected', 'true')
    expect(localStorage.getItem('ct.progress.discipline')).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: 'Boulder' }))
    expect(localStorage.getItem('ct.progress.discipline')).toBe('boulder')
    first.unmount()
    renderTab()
    await screen.findByText(HARDEST)
    expect(screen.getByRole('tab', { name: 'Boulder' })).toHaveAttribute('aria-selected', 'true')
  })

  it('hides the history card when there are no snapshots', async () => {
    renderTab()
    await screen.findByText(HARDEST)
    expect(screen.queryByText('HOW YOUR CLIMBING HAS CHANGED')).toBeNull()
  })

  it('only the latest response sets state when refreshes overlap', async () => {
    renderTab()
    await screen.findByText(HARDEST)
    expect(screen.getByRole('tab', { name: 'Boulder' })).toHaveAttribute('aria-selected', 'true')
    let resolveFirst
    api.getTrainingLogs
      .mockReturnValueOnce(new Promise((r) => { resolveFirst = r }))
      .mockResolvedValueOnce([{ date: localTodayIso(), climbs: { boulder: { V7: { s: 1, f: 0 } } } }])
    act(() => { window.dispatchEvent(new Event('ct:session-logged')) })
    await waitFor(() => expect(api.getTrainingLogs).toHaveBeenCalledTimes(2))
    act(() => { window.dispatchEvent(new Event('ct:session-logged')) })
    await waitFor(() => expect(api.getTrainingLogs).toHaveBeenCalledTimes(3))
    expect(await screen.findByText('V7')).toBeInTheDocument()
    await act(async () => { resolveFirst([{ date: localTodayIso(), climbs: { boulder: { V1: { s: 1, f: 0 } } } }]) })
    expect(screen.getByText('V7')).toBeInTheDocument()
    expect(screen.queryByText('V1')).toBeNull()
  })

  it('keeps the previous me and stats when a background refresh cannot fetch them', async () => {
    api.getMeState.mockResolvedValue({ apex_grade: 'V4', pentagon: { power: 5, crimp: 3, dynamic: 6, technique: 6, mobility: 7 }, recent_sends: [] })
    api.getTrainingStats.mockResolvedValue({ this_week: { sessions: 4 }, this_month: { sessions: 17, hours: 21 } })
    renderTab()
    await screen.findByText(HARDEST)
    expect(screen.getByText('17')).toBeInTheDocument()
    api.getMeState.mockRejectedValue(new Error('x'))
    api.getTrainingStats.mockRejectedValue(new Error('y'))
    act(() => { window.dispatchEvent(new Event('ct:session-logged')) })
    await waitFor(() => expect(api.getTrainingStats).toHaveBeenCalledTimes(2))
    await act(async () => {})
    expect(screen.queryByText('Log a few sessions and your five skills show here.')).toBeNull()
    expect(screen.getByText('17')).toBeInTheDocument()
  })

  it('still renders the other cards when getMeState fails', async () => {
    api.getMeState.mockRejectedValue(new Error('nope'))
    renderTab()
    expect(await screen.findByText(HARDEST)).toBeInTheDocument()
    expect(screen.getByText('GRADE PYRAMID')).toBeInTheDocument()
    expect(screen.getByText('Log a few sessions and your five skills show here.')).toBeInTheDocument()
  })
})
