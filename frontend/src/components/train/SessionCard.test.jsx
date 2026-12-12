import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import SessionCard from './SessionCard'

let prevSkip
beforeAll(() => { prevSkip = MotionGlobalConfig.skipAnimations; MotionGlobalConfig.skipAnimations = true })
afterAll(() => { MotionGlobalConfig.skipAnimations = prevSkip })
beforeEach(() => {
  localStorage.clear()
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false, addListener: vi.fn(), removeListener: vi.fn(),
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })
})

const session = {
  session_index: 2, type: 'power', duration_min: 75,
  warm_up: ['Easy traverse', 'Shoulder circles'],
  main: [
    { exercise: 'Campus ladders', sets: 4, reps: '3', rest_seconds: 120, detail: 'Move fast', effort_note: 'Stay fresh' },
    { exercise: 'Limit boulders', sets: 5, reps: '1 move', detail: 'Hard moves' },
    { exercise: 'Pull-ups', sets: 3, reps: '5' },
  ],
  cool_down: ['Forearm stretch'],
}

const setup = (over = {}) => {
  const props = {
    session, dayStatus: 'today', isoDate: '2026-12-10', todayIso: '2026-12-10', planId: 7,
    logged: false, noPlan: false, generating: false, planError: '', planFinished: false,
    onGenerate: vi.fn(), onStart: vi.fn(), onLog: vi.fn(), ...over,
  }
  return { props, ...render(<SessionCard {...props} />) }
}
const tickAll = () => {
  screen.getAllByRole('button', { name: /^Mark .* done$/ }).forEach((b) => fireEvent.click(b))
}
const rowButton = (title) => screen.getByText(title).closest('button[aria-expanded]')

describe('SessionCard header', () => {
  it('shows TODAY, the type heading and the block summary', () => {
    setup()
    expect(screen.getByText('TODAY')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Power' })).toBeInTheDocument()
    expect(screen.getByText('5 blocks · 75 min')).toBeInTheDocument()
  })
  it('shows the weekday on a past day', () => {
    setup({ dayStatus: 'past', isoDate: '2026-12-07' })
    expect(screen.getByText('MONDAY')).toBeInTheDocument()
  })
})

describe('SessionCard ticking', () => {
  it('ticks one block and reads 1/5', () => {
    setup()
    const btn = screen.getByRole('button', { name: 'Mark Warm-up done' })
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(btn)
    expect(screen.getByRole('button', { name: 'Mark Warm-up not done' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('1/5')).toBeInTheDocument()
  })
  it('shows the done state once everything is ticked, and Log it logs', () => {
    const { props } = setup()
    tickAll()
    expect(screen.getByText('Session done.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log it' }))
    expect(props.onLog).toHaveBeenCalledWith({ sessionType: 'power', duration_min: 75, date: '2026-12-10' })
  })
  it('shows Logged when already logged', () => {
    setup({ logged: true })
    tickAll()
    expect(screen.getByText('Logged')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Log it' })).toBeNull()
  })
  it('unticking hides the done state', () => {
    setup()
    tickAll()
    fireEvent.click(screen.getByRole('button', { name: 'Mark Warm-up not done' }))
    expect(screen.queryByText('Session done.')).toBeNull()
  })
  it('persists ticks across a remount', () => {
    const { unmount, props } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Mark Warm-up done' }))
    unmount()
    render(<SessionCard {...props} />)
    expect(screen.getByRole('button', { name: 'Mark Warm-up not done' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('1/5')).toBeInTheDocument()
  })
  it('falls back to the date when session_index is missing', () => {
    setup({ session: { ...session, session_index: undefined } })
    fireEvent.click(screen.getByRole('button', { name: 'Mark Warm-up done' }))
    expect(localStorage.getItem('ct.train.ticks.7.2026-12-10')).toBe('["warm-up"]')
  })
})

describe('SessionCard other states', () => {
  it('future day has no ticks or ring but rows expand', () => {
    setup({ dayStatus: 'future', isoDate: '2026-12-14' })
    expect(screen.queryByRole('button', { name: /^Mark / })).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    fireEvent.click(rowButton('Warm-up'))
    expect(screen.getByText('Easy traverse')).toBeInTheDocument()
  })
  it('rest day', () => {
    setup({ dayStatus: 'rest', session: null })
    expect(screen.getByText('Rest day')).toBeInTheDocument()
    expect(screen.getByText('Mobility and sleep are the work today.')).toBeInTheDocument()
    expect(screen.queryByText(/Your plan has finished/)).toBeNull()
  })
  it('rest day with a finished plan', () => {
    setup({ dayStatus: 'rest', session: null, planFinished: true })
    expect(screen.getByText('Your plan has finished. Build a new one from Edit climbing profile.')).toBeInTheDocument()
  })
  it('no plan offers Build my plan and shows the error', () => {
    const { props } = setup({ noPlan: true, session: null, dayStatus: 'rest', planError: 'Plan limit reached' })
    fireEvent.click(screen.getByRole('button', { name: 'Build my plan' }))
    expect(props.onGenerate).toHaveBeenCalled()
    expect(screen.getByText('Plan limit reached')).toBeInTheDocument()
  })
})

describe('SessionCard generating', () => {
  it('shows a spinner and Building your plan while generating', () => {
    setup({ noPlan: true, session: null, dayStatus: 'rest', generating: true })
    const btn = screen.getByRole('button', { name: 'Building your plan' })
    expect(btn).toBeDisabled()
    expect(btn.querySelector('svg.animate-spin')).not.toBeNull()
  })
})

describe('SessionCard rows', () => {
  it('opens one block at a time with aria-expanded', async () => {
    setup()
    const warm = rowButton('Warm-up')
    const main = rowButton('Campus ladders')
    expect(warm).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(warm)
    expect(warm).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Easy traverse')).toBeInTheDocument()
    fireEvent.click(main)
    expect(main).toHaveAttribute('aria-expanded', 'true')
    expect(warm).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Move fast')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Easy traverse')).toBeNull())
  })
})

describe('SessionCard footer', () => {
  it('Start session on today', () => {
    const { props } = setup()
    fireEvent.click(screen.getByRole('button', { name: /Start session/ }))
    expect(props.onStart).toHaveBeenCalled()
  })
  it('View session on a past day', () => {
    const { props } = setup({ dayStatus: 'past', isoDate: '2026-12-07' })
    fireEvent.click(screen.getByRole('button', { name: /View session/ }))
    expect(props.onStart).toHaveBeenCalled()
  })
})

describe('SessionCard completion animation', () => {
  it('does not celebrate when mounting already done', () => {
    localStorage.setItem('ct.train.ticks.7.2', JSON.stringify(['warm-up', 'main-0', 'main-1', 'main-2', 'cool-down']))
    setup()
    expect(screen.getByText('Session done.').closest('[data-celebrate]')).toHaveAttribute('data-celebrate', 'false')
  })
  it('celebrates when the last block is ticked', () => {
    setup()
    tickAll()
    expect(screen.getByText('Session done.').closest('[data-celebrate]')).toHaveAttribute('data-celebrate', 'true')
  })
})

describe('SessionCard fix round 1', () => {
  it('shows a check in the ring instead of the count when done', () => {
    setup()
    tickAll()
    expect(screen.queryByText('5/5')).toBeNull()
    expect(screen.getByTestId('ring-check')).toBeInTheDocument()
  })
  it('does not replay the celebration after switching days and back', () => {
    const { props, rerender } = setup()
    tickAll()
    rerender(<SessionCard {...props} isoDate="2026-12-11" session={{ ...session, session_index: 3 }} />)
    rerender(<SessionCard {...props} />)
    expect(screen.getByText('Session done.').closest('[data-celebrate]')).toHaveAttribute('data-celebrate', 'false')
  })
  it('closes the open block when the session changes', () => {
    const { props, rerender } = setup()
    fireEvent.click(rowButton('Warm-up'))
    rerender(<SessionCard {...props} isoDate="2026-12-11" session={{ ...session, session_index: 3 }} />)
    expect(rowButton('Warm-up')).toHaveAttribute('aria-expanded', 'false')
  })
  it('renders no ring for a zero-block session', () => {
    setup({ session: { session_index: 9, type: 'power' } })
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.queryByText(/NaN/)).toBeNull()
  })
  it('formats rest in minutes from 60s', () => {
    setup()
    fireEvent.click(rowButton('Campus ladders'))
    expect(screen.getByText('4 × 3 · 2 min rest')).toBeInTheDocument()
  })
})
