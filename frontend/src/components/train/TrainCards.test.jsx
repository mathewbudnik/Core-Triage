import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import { MemoryRouter } from 'react-router-dom'
import WeekStrip from './WeekStrip'
import PlanWeeksCard from './PlanWeeksCard'
import RehabNoteCard from './RehabNoteCard'

let prevSkip
beforeAll(() => { prevSkip = MotionGlobalConfig.skipAnimations; MotionGlobalConfig.skipAnimations = true })
afterAll(() => { MotionGlobalConfig.skipAnimations = prevSkip })
beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false, addListener: vi.fn(), removeListener: vi.fn(),
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })
})

// Start Mon 8 Dec; sessions on Mon/Wed/Sat (training_days picker)
const plan = {
  id: 7, start_date: '2026-12-07', duration_weeks: 4,
  plan_data: {
    training_days: ['monday', 'wednesday', 'saturday'],
    sessions: [1, 2, 3, 4].flatMap((w) => [1, 2, 3].map((d) => ({ week: w, day_in_week: d, type: 'power' }))),
    week_meta: [{ goal: 'Base' }, { goal: 'Build' }, { goal: 'Peak' }],
  },
}
const weekDates = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']

describe('WeekStrip', () => {
  const setup = (over = {}) => {
    const onSelectDay = vi.fn()
    const utils = render(
      <WeekStrip weekDates={weekDates} plan={plan} loggedDates={new Set(['2026-12-07'])}
        selectedDay="2026-12-10" todayIso="2026-12-10" onSelectDay={onSelectDay} {...over} />,
    )
    return { onSelectDay, ...utils }
  }
  it('renders seven labelled buttons with aria-pressed on the selected', () => {
    setup()
    expect(screen.getAllByRole('button')).toHaveLength(7)
    expect(screen.getByRole('button', { name: 'Thursday 10 December' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Friday 11 December' })).toBeInTheDocument()
  })
  it('marks the selected day', () => {
    setup({ selectedDay: '2026-12-10' })
    expect(screen.getByRole('button', { name: 'Thursday 10 December' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Monday 7 December' })).toHaveAttribute('aria-pressed', 'false')
  })
  it('shows logged, planned and no dots', () => {
    setup()
    const mon = screen.getByRole('button', { name: 'Monday 7 December' })
    const wed = screen.getByRole('button', { name: 'Wednesday 9 December' })
    const tue = screen.getByRole('button', { name: 'Tuesday 8 December' })
    expect(mon.querySelector('[data-dot="logged"]')).not.toBeNull()
    expect(wed.querySelector('[data-dot="planned"]')).not.toBeNull()
    expect(tue.querySelector('[data-dot]')).toBeNull()
  })
  it('calls onSelectDay with the iso', () => {
    const { onSelectDay } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Wednesday 9 December' }))
    expect(onSelectDay).toHaveBeenCalledWith('2026-12-09')
  })
})

describe('PlanWeeksCard', () => {
  const setup = (todayIso, p = plan) => {
    const onSelectDay = vi.fn()
    render(<PlanWeeksCard plan={p} todayIso={todayIso} selectedDay={todayIso} onSelectDay={onSelectDay} />)
    return { onSelectDay }
  }
  it('shows the label, focus and Deload fallback', () => {
    setup('2026-12-10')
    expect(screen.getByText('YOUR 4-WEEK PLAN')).toBeInTheDocument()
    expect(screen.getByText('Base')).toBeInTheDocument()
    expect(screen.getByText('Deload')).toBeInTheDocument()
  })
  it('marks the current week and selects today on click', () => {
    const { onSelectDay } = setup('2026-12-10')
    expect(screen.getByText('This week')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Week 1/ }))
    expect(onSelectDay).toHaveBeenCalledWith('2026-12-10')
  })
  it('selects a week start for other weeks', () => {
    const { onSelectDay } = setup('2026-12-10')
    fireEvent.click(screen.getByRole('button', { name: /Week 3/ }))
    expect(onSelectDay).toHaveBeenCalledWith('2026-12-21')
  })
  it('marks the selected week with aria-current', () => {
    setup('2026-12-10')
    expect(screen.getByRole('button', { name: /Week 1/ })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: /Week 2/ })).not.toHaveAttribute('aria-current')
  })
  it('has no This week once finished', () => {
    setup('2027-01-20')
    expect(screen.queryByText('This week')).toBeNull()
  })
})

describe('RehabNoteCard', () => {
  it('renders the copy', () => {
    render(<MemoryRouter><RehabNoteCard rehab={{ plan: { region: 'Finger' }, phase: { phase: 2 } }} /></MemoryRouter>)
    expect(screen.getByText('TRAINING AROUND YOUR FINGER')).toBeInTheDocument()
    expect(screen.getByText('Your finger is in phase 2 of rehab. Skip any block that hurts it above 2 out of 10, and keep your rehab exercises going.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open rehab' })).toHaveAttribute('href', '/recover')
  })
  it('renders nothing without a plan', () => {
    const { container, rerender } = render(<MemoryRouter><RehabNoteCard rehab={null} /></MemoryRouter>)
    expect(container).toBeEmptyDOMElement()
    rerender(<MemoryRouter><RehabNoteCard rehab={{ plan: null }} /></MemoryRouter>)
    expect(container).toBeEmptyDOMElement()
  })
})
