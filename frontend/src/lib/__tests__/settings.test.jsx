import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SettingsPage from '../../components/settings/SettingsPage'

vi.mock('../../api', () => ({
  getProfile: vi.fn().mockResolvedValue({}),
  getTrainingStats: vi.fn().mockResolvedValue({ all_time: { hours: 20, sessions: 12 } }),
  resendVerification: vi.fn(),
  setDisplayName: vi.fn(),
  saveBodyMeasurements: vi.fn(),
  saveProfile: vi.fn(),
  setLeaderboardPrivate: vi.fn(),
  deleteAccount: vi.fn(),
}))

describe('SettingsPage', () => {
  it('renders every section heading and no plan section', () => {
    const user = {
      id: 1, email: 'x@example.com', display_name: 'tester',
      email_verified: true, leaderboard_private: false,
      subscription_state: { state: 'free', days_remaining: null },
    }
    render(
      <MemoryRouter>
        <SettingsPage user={user} onUserChange={vi.fn()} onLogout={vi.fn()} onToast={vi.fn()} />
      </MemoryRouter>
    )
    // h1 page title
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    // h2 section titles (inside SettingsSection) — use heading role to avoid
    // matching sidebar nav links that share the same text
    expect(screen.getByRole('heading', { name: 'Climbing profile' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Security' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Visibility' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your data' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'About' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Delete account' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Plan' })).not.toBeInTheDocument()
  })

  it('shows the all-time session count from the stats payload', async () => {
    const user = {
      id: 1, email: 'x@example.com', display_name: 'tester',
      email_verified: true, leaderboard_private: false,
      subscription_state: { state: 'free', days_remaining: null },
    }
    render(
      <MemoryRouter>
        <SettingsPage user={user} onUserChange={vi.fn()} onLogout={vi.fn()} onToast={vi.fn()} />
      </MemoryRouter>
    )
    const label = await screen.findByText('Sessions')
    expect(await screen.findByText('12')).toBeInTheDocument()
    expect(label).toBeInTheDocument()
  })
})
