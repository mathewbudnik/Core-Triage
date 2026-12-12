import { render, screen, waitFor, act, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

const api = vi.hoisted(() => ({
  getProfile: vi.fn(),
  getMe: vi.fn(),
  getPyramid: vi.fn(),
  getMeState: vi.fn(),
  getPentagonSnapshots: vi.fn(),
  getTrainingStats: vi.fn(),
}))
const mounts = vi.hoisted(() => ({ mount: 0, unmount: 0 }))
vi.mock('../api', () => api)
vi.mock('./GradePyramidCard', () => ({ default: () => <div /> }))
vi.mock('./ProgressTrendGraph', () => ({ default: () => <div /> }))
vi.mock('../hooks/useHubData', () => ({ useHubData: () => ({ styleProfile: null }) }))
vi.mock('./identity/Pentagon', () => ({ default: () => <div /> }))
vi.mock('./identity/IdentityLabel', () => ({ default: () => <div /> }))
vi.mock('./identity/PentagonMorphTimeline', () => ({ default: () => <div /> }))

import { useEffect } from 'react'
import ProgressTab from './ProgressTab'

// Count real mounts of ClimberShape by wrapping its fetching module.
vi.mock('./progress/ClimberShape', async () => {
  const actual = await vi.importActual('./progress/ClimberShape')
  const Real = actual.default
  return {
    default: (props) => {
      useEffect(() => {
        mounts.mount += 1
        return () => { mounts.unmount += 1 }
      }, [])
      return <Real {...props} />
    },
  }
})

const user = { id: 1, display_name: 'Mathew' }

beforeEach(() => {
  vi.resetAllMocks()
  mounts.mount = 0
  mounts.unmount = 0
  api.getProfile.mockResolvedValue({ experience: 'intermediate' })
  api.getPyramid.mockResolvedValue({ boulder: { hardest_send: 'V4', grades: [{ grade: 'V4', s: 2 }] }, route: null })
  api.getMeState.mockResolvedValue({ apex_grade: 'V4', pentagon: {}, recent_sends: [] })
  api.getPentagonSnapshots.mockResolvedValue({ snapshots: [] })
  api.getTrainingStats.mockResolvedValue(null)
})

describe('ProgressTab', () => {
  it('keeps ClimberShape mounted and refetches state once on ct:session-logged', async () => {
    render(<MemoryRouter><ProgressTab user={user} onLoginClick={() => {}} /></MemoryRouter>)
    expect(await screen.findByText('Hardest boulder, last 30 days')).toBeInTheDocument()
    await waitFor(() => expect(api.getMeState).toHaveBeenCalledTimes(1))
    expect(mounts.mount).toBe(1)

    act(() => { window.dispatchEvent(new Event('ct:session-logged')) })
    await waitFor(() => expect(api.getMeState).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(api.getProfile).toHaveBeenCalledTimes(2))
    expect(document.querySelector('.animate-spin')).toBeNull()
    expect(screen.getByText('Hardest boulder, last 30 days')).toBeInTheDocument()
    expect(mounts.mount).toBe(1)
    expect(mounts.unmount).toBe(0)
    expect(api.getMeState).toHaveBeenCalledTimes(2)
  })

  const renderTab = (u = user) => render(<MemoryRouter><ProgressTab user={u} onLoginClick={() => {}} /></MemoryRouter>)

  it('shows the profile prompt with ClimberShape mounted and no spinner when there is no profile', async () => {
    api.getProfile.mockRejectedValue(new Error('404 not set'))
    renderTab()
    expect(await screen.findByText('Set up your climbing profile first')).toBeInTheDocument()
    await waitFor(() => expect(mounts.mount).toBe(1))
    expect(document.querySelector('.animate-spin')).toBeNull()
  })

  it('offers Retry when the profile fails to load, then shows progress', async () => {
    api.getProfile.mockRejectedValueOnce(new Error('boom'))
    renderTab()
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Hardest boulder, last 30 days')).toBeInTheDocument()
  })

  it('asks for a display name when the user has none', async () => {
    renderTab({ id: 1, display_name: null })
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByText('Hardest boulder, last 30 days')).toBeNull()
  })

  it('keeps the data on screen when a background refresh fails', async () => {
    renderTab()
    await screen.findByText('Hardest boulder, last 30 days')
    api.getProfile.mockRejectedValue(new Error('offline'))
    act(() => { window.dispatchEvent(new Event('ct:session-logged')) })
    await waitFor(() => expect(api.getProfile).toHaveBeenCalledTimes(2))
    await act(async () => {})
    expect(screen.getByText('Hardest boulder, last 30 days')).toBeInTheDocument()
    expect(screen.queryByText("Progress didn't load")).toBeNull()
  })
})
