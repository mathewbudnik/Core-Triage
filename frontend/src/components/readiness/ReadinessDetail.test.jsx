import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import ReadinessDetail from './ReadinessDetail'
import HistoryBars from './HistoryBars'

const base = {
  date: '2026-12-11', checked_in: true, checkin: { feel: 4, pain: null }, score: 72, band: 'train',
  label: 'Train normally', advice: 'Climb as planned.', safety: false, active_injury: null, missing: [],
  factors: [
    { key: 'feel', label: 'You feel good', delta: 6 },
    { key: 'load', label: 'Load well above your average', delta: -10 },
    { key: 'rest', label: 'Trained yesterday', delta: 0 },
  ],
  history: [
    { date: '2026-12-05', score: null }, { date: '2026-12-06', score: 50 }, { date: '2026-12-07', score: 65 },
    { date: '2026-12-08', score: null }, { date: '2026-12-09', score: 85 }, { date: '2026-12-10', score: 30 },
    { date: '2026-12-11', score: 72 },
  ],
}
const show = (data = base, props = {}) =>
  render(<MemoryRouter><ReadinessDetail data={data} onClose={() => {}} onEditCheckin={() => {}} {...props} /></MemoryRouter>)

describe('ReadinessDetail', () => {
  it('lists factors in order with signed deltas', () => {
    show()
    const items = screen.getAllByRole('listitem').filter((li) => li.dataset.factor)
    expect(items.map((li) => li.dataset.factor)).toEqual(['feel', 'load', 'rest'])
    expect(within(items[0]).getByText('+6')).toHaveClass('text-primary')
    expect(within(items[1]).getByText('−10')).toHaveClass('text-orange')
    expect(within(items[2]).getByText('0')).toHaveClass('text-muted')
  })

  it('renders missing lines', () => {
    show({ ...base, missing: [{ key: 'load', label: 'Load: not enough data yet. Log about 3 weeks of sessions.' }] })
    expect(screen.getByText('Load: not enough data yet. Log about 3 weeks of sessions.')).toBeInTheDocument()
  })

  it('shows the safety line with a triage link only when safety is true', () => {
    const { unmount } = show()
    expect(screen.queryByText(/worth getting checked/)).toBeNull()
    unmount()
    show({ ...base, safety: true })
    const link = screen.getByRole('link', { name: /worth getting checked/ })
    expect(link).toHaveAttribute('href', '/triage')
    expect(link.textContent).toBe('Pain this high or rising is worth getting checked. See a physio or doctor, or run the injury check again.')
  })

  it('offers Add today\'s pain only when pain is missing', () => {
    const { unmount } = show()
    expect(screen.queryByRole('button', { name: "Add today's pain" })).toBeNull()
    unmount()
    const onEditCheckin = vi.fn()
    show({ ...base, missing: [{ key: 'pain', label: "Pain: add today's pain." }] }, { onEditCheckin })
    fireEvent.click(screen.getByRole('button', { name: "Add today's pain" }))
    expect(onEditCheckin).toHaveBeenCalledTimes(1)
  })

  it('shows the footer and the big score', () => {
    show()
    expect(screen.getByText('Training guidance, not medical advice.')).toBeInTheDocument()
    expect(screen.getByText('Train normally')).toBeInTheDocument()
  })

  it('Change today\'s check-in calls onEditCheckin', () => {
    const onEditCheckin = vi.fn()
    show(base, { onEditCheckin })
    fireEvent.click(screen.getByRole('button', { name: "Change today's check-in" }))
    expect(onEditCheckin).toHaveBeenCalledTimes(1)
  })
})

describe('HistoryBars', () => {
  it('renders 7 bars, marks today, and outlines null days', () => {
    render(<HistoryBars history={base.history} today="2026-12-11" />)
    const bars = screen.getAllByTestId('history-bar')
    expect(bars).toHaveLength(7)
    expect(bars.filter((b) => b.dataset.today === 'true')).toHaveLength(1)
    expect(bars[6].dataset.today).toBe('true')
    expect(bars.filter((b) => b.dataset.empty === 'true')).toHaveLength(2)
    expect(bars[1].style.height).toBe('50%')
  })

  it('labels every bar for screen readers and marks today', () => {
    render(<HistoryBars history={base.history} today="2026-12-11" />)
    expect(screen.getByRole('img', { name: 'Fri 11 Dec (today): 72' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Thu 10 Dec: 30' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Sat 5 Dec: no check-in' })).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(7)
    expect(screen.getByText('Fri')).toHaveClass('font-semibold')
  })
})
