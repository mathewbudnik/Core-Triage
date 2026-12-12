import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import { MemoryRouter } from 'react-router-dom'
import ReadinessSection from './ReadinessSection'
import { getReadiness, postCheckin } from '../../api'

vi.mock('../../api', () => ({ getReadiness: vi.fn(), postCheckin: vi.fn() }))

let prev
beforeAll(() => { prev = MotionGlobalConfig.skipAnimations; MotionGlobalConfig.skipAnimations = true })
afterAll(() => { MotionGlobalConfig.skipAnimations = prev })
beforeEach(() => vi.resetAllMocks())

const pending = { date: '2026-12-11', checked_in: false, score: null, active_injury: null, history: [], factors: [], missing: [] }
const done = {
  ...pending, checked_in: true, score: 72, band: 'train', label: 'Train normally',
  advice: 'Climb as planned.',
}

describe('ReadinessSection', () => {
  it('shows the check-in card when not checked in', async () => {
    getReadiness.mockResolvedValue(pending)
    render(<MemoryRouter><ReadinessSection today="2026-12-11" /></MemoryRouter>)
    expect(await screen.findByText('How does your body feel?')).toBeInTheDocument()
  })

  it('shows score, label and advice when checked in', async () => {
    getReadiness.mockResolvedValue(done)
    render(<MemoryRouter><ReadinessSection today="2026-12-11" /></MemoryRouter>)
    expect(await screen.findByText('Train normally')).toBeInTheDocument()
    expect(screen.getByText('Climb as planned.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Readiness 72 of 100' })).toBeInTheDocument()
  })

  it('shows an error with Retry that refetches', async () => {
    getReadiness.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(done)
    render(<MemoryRouter><ReadinessSection today="2026-12-11" /></MemoryRouter>)
    expect(await screen.findByText("Couldn't load readiness")).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Train normally')).toBeInTheDocument()
    expect(getReadiness).toHaveBeenCalledTimes(2)
  })

  it('shows the error card, never a number, when the refetch after save fails', async () => {
    getReadiness.mockResolvedValueOnce(pending).mockRejectedValueOnce(new Error('x'))
    postCheckin.mockResolvedValue(done)
    render(<MemoryRouter><ReadinessSection today="2026-12-11" /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('tab', { name: 'Good' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText("Couldn't load readiness")).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('img', { name: /Readiness/ })).toBeNull())
  })

  it('opens the detail modal from the card and closes it', async () => {
    getReadiness.mockResolvedValue({ ...done, factors: [{ key: 'feel', label: 'You feel good', delta: 6 }] })
    render(<MemoryRouter><ReadinessSection today="2026-12-11" /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: /Readiness/ }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('edit closes the modal, shows the check-in prefilled, and Cancel returns to the card', async () => {
    getReadiness.mockResolvedValue({ ...done, checkin: { feel: 4, pain: null } })
    render(<MemoryRouter><ReadinessSection today="2026-12-11" /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: /Readiness/ }))
    fireEvent.click(await screen.findByRole('button', { name: "Change today's check-in" }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByRole('tab', { name: 'Good', selected: true })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByText('Climb as planned.')).toBeInTheDocument()
  })

  it('moves focus to the check-in card after choosing to change it', async () => {
    getReadiness.mockResolvedValue({ ...done, checkin: { feel: 4, pain: null } })
    render(<MemoryRouter><ReadinessSection today="2026-12-11" /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: /Readiness/ }))
    fireEvent.click(await screen.findByRole('button', { name: "Change today's check-in" }))
    const tab = await screen.findByRole('tab', { name: 'Good', selected: true })
    await waitFor(() => expect(tab.closest('section')).toHaveFocus())
  })

  describe('hero variant', () => {
    beforeEach(() => {
      window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })
    })
    const extra = <p>Mini rings here</p>

    it('shows a large ring, the band label, advice and extra after check-in', async () => {
      getReadiness.mockResolvedValue(done)
      render(<MemoryRouter><ReadinessSection today="2026-12-11" variant="hero" extra={extra} /></MemoryRouter>)
      const ring = await screen.findByRole('img', { name: 'Readiness 72 of 100' })
      expect(ring).toHaveStyle({ width: '220px' })
      expect(screen.getByText('Train normally')).toBeInTheDocument()
      expect(screen.getByText('Climb as planned.')).toBeInTheDocument()
      expect(screen.getByText('Mini rings here')).toBeInTheDocument()
    })

    it('uses the smaller ring on phone', async () => {
      window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })
      getReadiness.mockResolvedValue(done)
      render(<MemoryRouter><ReadinessSection today="2026-12-11" variant="hero" extra={extra} /></MemoryRouter>)
      expect(await screen.findByRole('img', { name: 'Readiness 72 of 100' })).toHaveStyle({ width: '160px' })
    })

    it('keeps extra outside the button that opens the detail view', async () => {
      getReadiness.mockResolvedValue(done)
      render(<MemoryRouter><ReadinessSection today="2026-12-11" variant="hero" extra={extra} /></MemoryRouter>)
      const button = await screen.findByRole('button', { name: /Readiness/ })
      expect(button).not.toContainElement(screen.getByText('Mini rings here'))
      fireEvent.click(button)
      expect(await screen.findByRole('dialog')).toBeInTheDocument()
    })

    it('renders extra under the check-in form before check-in', async () => {
      getReadiness.mockResolvedValue(pending)
      render(<MemoryRouter><ReadinessSection today="2026-12-11" variant="hero" extra={extra} /></MemoryRouter>)
      expect(await screen.findByText('How does your body feel?')).toBeInTheDocument()
      expect(screen.getByText('Mini rings here')).toBeInTheDocument()
    })
  })
})
