import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'

const api = vi.hoisted(() => ({
  getMeState: vi.fn(),
  getPentagonSnapshots: vi.fn(),
  getTrainingStats: vi.fn(),
}))
vi.mock('../../api', () => api)
vi.mock('../../hooks/useHubData', () => ({ useHubData: () => ({ styleProfile: null }) }))
vi.mock('../identity/Pentagon', () => ({ default: () => <div data-testid="pentagon" /> }))
vi.mock('../identity/IdentityLabel', () => ({ default: () => <div /> }))
vi.mock('../identity/PentagonMorphTimeline', () => ({ default: () => <div data-testid="timeline" /> }))

import ClimberShape from './ClimberShape'

const snap = (d) => ({ captured_at: d, axes: {} })

beforeEach(() => {
  api.getMeState.mockResolvedValue({ apex_grade: 'V5', pentagon: {}, recent_sends: [] })
  api.getPentagonSnapshots.mockResolvedValue({ snapshots: [] })
  api.getTrainingStats.mockResolvedValue({ this_week: { sessions: 2 }, this_month: { sessions: 7, hours: 9 } })
})

describe('ClimberShape', () => {
  it('shows the hardest send and apex grade', async () => {
    render(<ClimberShape user={{ id: 1 }} />)
    expect(screen.getByText('Hardest send')).toBeTruthy()
    expect(await screen.findByText('V5')).toBeTruthy()
  })

  it('shows "Nothing logged yet" when apex is null', async () => {
    api.getMeState.mockResolvedValue({ apex_grade: null, pentagon: null })
    render(<ClimberShape user={{ id: 1 }} />)
    expect(await screen.findByText('Nothing logged yet')).toBeTruthy()
  })

  it('shows the history section only with 2+ snapshots', async () => {
    const { unmount } = render(<ClimberShape user={{ id: 1 }} />)
    await screen.findByText('V5')
    expect(screen.queryByText('How your climbing has changed')).toBeNull()
    unmount()
    api.getPentagonSnapshots.mockResolvedValue({ snapshots: [snap('2026-11-01'), snap('2026-12-01')] })
    render(<ClimberShape user={{ id: 1 }} />)
    await waitFor(() => expect(screen.getByText('How your climbing has changed')).toBeTruthy())
    expect(screen.getByTestId('timeline')).toBeTruthy()
  })
})
