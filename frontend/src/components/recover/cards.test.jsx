import { render, screen, fireEvent, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import { MemoryRouter } from 'react-router-dom'
import TodayCard from './TodayCard'
import ExerciseRow from './ExerciseRow'
import RehabPhasesCard from './RehabPhasesCard'
import LastSevenCard from './LastSevenCard'
import CheckGuidanceCard from './CheckGuidanceCard'
import { PHASES } from './phases'
import { OtherPossibilities } from '../TriageDiagnosis'

vi.mock('../SavedToHistoryBanner', () => ({ default: ({ sessionId }) => <div>banner {sessionId}</div> }))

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

const ex = (name, over = {}) => ({
  name, area: 'Forearm', sets: 3, reps: '12 reps', frequency: 'daily',
  feel: 'A steady burn', red_flags: 'Sharp pain', progression_trigger: 'Feels easy',
  _key: `Elbow:2:${name}`, ...over,
})
const four = [ex('One'), ex('Two'), ex('Three'), ex('Four')]

describe('PHASES', () => {
  it('names the three phases', () => {
    expect(PHASES.map((p) => p.name)).toEqual(['Protect', 'Rebuild strength', 'Return to climbing'])
  })
})

describe('TodayCard', () => {
  it('shows the phase name, subline and ring', () => {
    render(<TodayCard phase={2} exercises={four} checked={new Set([four[0]._key])} onToggle={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Rebuild strength' })).toBeTruthy()
    expect(screen.getByText('4 exercises. Keep pain at 3 out of 10 or lower.')).toBeTruthy()
    expect(screen.getByRole('img', { name: '1 of 4 exercises done' })).toBeTruthy()
  })
  it('uses the singular subline', () => {
    render(<TodayCard phase={1} exercises={[four[0]]} checked={new Set()} onToggle={() => {}} />)
    expect(screen.getByText('1 exercise. Keep pain at 3 out of 10 or lower.')).toBeTruthy()
  })
  it('calls onToggle with the exercise', () => {
    const onToggle = vi.fn()
    render(<TodayCard phase={2} exercises={four} checked={new Set()} onToggle={onToggle} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mark Two as done' }))
    expect(onToggle).toHaveBeenCalledWith(four[1])
  })
  it('renders nothing with no exercises', () => {
    const { container } = render(<TodayCard phase={2} exercises={[]} checked={new Set()} onToggle={() => {}} />)
    expect(container.firstChild).toBeNull()
  })
})

describe('ExerciseRow', () => {
  it('shows the short dose, or none', () => {
    const a = render(<ExerciseRow exercise={ex('A')} region="Elbow" checked={false} onToggle={() => {}} />)
    expect(screen.getByText('3 × 12')).toBeTruthy()
    a.unmount()
    render(<ExerciseRow exercise={ex('B', { sets: 'Volume by comfort', reps: 'Short sessions' })} region="Elbow" checked={false} onToggle={() => {}} />)
    expect(screen.queryByText(/×/)).toBeNull()
  })
  it('keeps only dt and dd groups inside each dl', () => {
    const { container } = render(<ExerciseRow exercise={ex('A')} region="Elbow" checked={false} onToggle={() => {}} />)
    fireEvent.click(screen.getByRole('button', { expanded: false }))
    const lists = container.querySelectorAll('dl')
    expect(lists.length).toBeGreaterThan(0)
    lists.forEach((dl) => {
      Array.from(dl.children).forEach((c) => {
        const ok = ['DT', 'DD'].includes(c.tagName)
          || (c.tagName === 'DIV' && Array.from(c.children).every((g) => ['DT', 'DD'].includes(g.tagName)))
        expect(ok).toBe(true)
      })
    })
  })
  it('opens to the details', () => {
    render(<ExerciseRow exercise={ex('A')} region="Elbow" checked={false} onToggle={() => {}} />)
    expect(screen.queryByText('Should feel')).toBeNull()
    fireEvent.click(screen.getByRole('button', { expanded: false }))
    expect(screen.getByText('Should feel')).toBeTruthy()
    expect(screen.getByText('Stop if')).toBeTruthy()
    expect(screen.getByText('Move on when')).toBeTruthy()
    expect(screen.getByText('3 sets of 12 reps, daily')).toBeTruthy()
    expect(screen.getByText('Watch a demo')).toBeTruthy()
  })
  it('keeps the check aria contract', () => {
    const onToggle = vi.fn()
    const { rerender } = render(<ExerciseRow exercise={ex('A')} region="Elbow" checked={false} onToggle={onToggle} />)
    const btn = screen.getByRole('button', { name: 'Mark A as done' })
    expect(btn.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(btn)
    expect(onToggle).toHaveBeenCalled()
    rerender(<ExerciseRow exercise={ex('A')} region="Elbow" checked onToggle={onToggle} />)
    expect(screen.getByRole('button', { name: 'Mark A as not done' }).getAttribute('aria-pressed')).toBe('true')
  })
})

describe('RehabPhasesCard', () => {
  it('shows done, current and next for phase 2', () => {
    render(<RehabPhasesCard phase={2} dayInPhase={14} phaseLength={28} region="Elbow" />)
    expect(screen.getByText('Protect')).toBeTruthy()
    expect(screen.getByText('Rebuild strength')).toBeTruthy()
    expect(screen.getByText('Return to climbing')).toBeTruthy()
    expect(screen.getByText('Day 14 of 28')).toBeTruthy()
    expect(screen.getByTestId('phase-1').getAttribute('data-state')).toBe('done')
    expect(screen.getByTestId('phase-2').getAttribute('data-state')).toBe('current')
    expect(screen.getByTestId('phase-3').getAttribute('data-state')).toBe('next')
  })
  it('caps phase 3 with a full bar and drops the length after day 28', () => {
    render(<RehabPhasesCard phase={3} dayInPhase={35} phaseLength={28} region="Elbow" />)
    expect(screen.getByText('Day 35')).toBeTruthy()
    expect(screen.getByTestId('phase-bar').style.width).toBe('100%')
  })
  it('celebrates once when a new phase has started since the last visit', () => {
    localStorage.setItem('ct_seen_phase:Fingers', '1')
    render(<RehabPhasesCard phase={2} dayInPhase={1} phaseLength={28} region="Fingers" />)
    expect(screen.getByText('Phase 1 done. Phase 2 starts today.')).toBeTruthy()
    expect(localStorage.getItem('ct_seen_phase:Fingers')).toBe('2')
  })
  it('does not celebrate on a first visit or within the same phase', () => {
    const first = render(<RehabPhasesCard phase={2} dayInPhase={5} phaseLength={28} region="Fingers" />)
    expect(screen.queryByText(/starts today/)).toBeNull()
    first.unmount()
    render(<RehabPhasesCard phase={2} dayInPhase={5} phaseLength={28} region="Fingers" />)
    expect(screen.queryByText(/starts today/)).toBeNull()
  })
})

describe('LastSevenCard', () => {
  const last7 = { count: 3, days: [true, false, true, false, true, false, false] }
  const today = new Date(2026, 11, 12) // Saturday
  it('shows the count and seven tiles with today outlined', () => {
    render(<LastSevenCard last7={last7} today={today} />)
    expect(screen.getByText('3')).toBeTruthy()
    expect(screen.getByText('of 7 days with exercises done')).toBeTruthy()
    const tiles = screen.getAllByTestId('day-tile')
    expect(tiles).toHaveLength(7)
    expect(tiles.filter((t) => t.getAttribute('data-today') === 'true')).toHaveLength(1)
    expect(tiles[6].getAttribute('data-today')).toBe('true')
  })
  it('computes weekday letters from the date', () => {
    render(<LastSevenCard last7={last7} today={today} />)
    const letters = screen.getAllByTestId('day-letter').map((n) => n.textContent)
    expect(letters).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S'])
    expect(letters[0]).toBe('S')
    expect(letters[6]).toBe('S')
  })
  it('has an sr-only summary', () => {
    render(<LastSevenCard last7={last7} today={today} />)
    expect(screen.getByText(/Exercises done on 3 of the last 7 days/).className).toContain('sr-only')
  })
})

describe('CheckGuidanceCard', () => {
  const diagnosis = {
    severity: { level: 'moderate', label: 'Moderate' },
    buckets: [
      { title: 'Pulley strain, likely', why: 'Because.' },
      { title: 'Lumbrical tear — possible', why: 'Maybe.' },
    ],
    plan: {
      'Immediate next 7–10 days': ['Take a gentle walk each day'],
      'When to escalate': ['Numbness that spreads'],
    },
  }
  const props = { diagnosis, diagnosisForm: { region: 'Fingers' }, region: 'Fingers', planStartedAt: '2026-12-01', signedIn: true }
  const wrap = (p) => render(<MemoryRouter><CheckGuidanceCard {...props} {...p} /></MemoryRouter>)

  it('shows the hero and escalation, hides the rest until opened', () => {
    wrap()
    expect(screen.getByText('FROM YOUR CHECK')).toBeTruthy()
    expect(screen.getByText(/Pulley strain/)).toBeTruthy()
    expect(screen.getByText('When to escalate')).toBeTruthy()
    expect(screen.getByText('Numbness that spreads')).toBeTruthy()
    expect(screen.queryByText('Also possible')).toBeNull()
    expect(screen.queryByText('Take a gentle walk each day')).toBeNull()
    const toggle = screen.getByRole('button', { name: 'Show the full guidance' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(toggle)
    expect(screen.getByText('Also possible')).toBeTruthy()
    expect(screen.getByText('Take a gentle walk each day')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Hide the full guidance' })).toBeTruthy()
  })
  it('keeps the avoid list visible once when the hero has no chips', () => {
    const d = { ...diagnosis, plan: { ...diagnosis.plan, 'What to avoid for now': ['Skip anything that aggravates it'] } }
    wrap({ diagnosis: d })
    expect(screen.getAllByText('Skip anything that aggravates it')).toHaveLength(1)
    expect(screen.getByText('What to avoid for now')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Show the full guidance' }))
    expect(screen.getAllByText('Skip anything that aggravates it')).toHaveLength(1)
  })
  it('shows the real backend key When to get checked above the disclosure, once', () => {
    const d = { ...diagnosis, plan: { 'Immediate next 7–10 days': ['Take a gentle walk each day'], 'When to get checked': ['See a clinician if swelling grows'] } }
    wrap({ diagnosis: d })
    expect(screen.getByText('When to get checked')).toBeTruthy()
    expect(screen.getByText('See a clinician if swelling grows')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Show the full guidance' }))
    expect(screen.getAllByText('When to get checked')).toHaveLength(1)
    expect(screen.getAllByText('See a clinician if swelling grows')).toHaveLength(1)
  })
  it('keeps the avoid list visible when the hero also shows do not chips', () => {
    const d = { ...diagnosis, plan: { ...diagnosis.plan, 'What to avoid for now': ['No crimping', 'No hangboarding'] } }
    wrap({ diagnosis: d })
    expect(screen.getByText('What to avoid for now')).toBeTruthy()
    // the hero chip may repeat an item, so check the list rows
    const list = screen.getByText('What to avoid for now').closest('div')
    expect(within(list).getByText('No crimping')).toBeTruthy()
    expect(within(list).getByText('No hangboarding')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Show the full guidance' }))
    expect(screen.getAllByText('What to avoid for now')).toHaveLength(1)
  })
  it('severe and signed out shows no keep-this-plan block', () => {
    const d = { ...diagnosis, severity: { level: 'severe', label: 'Severe' } }
    wrap({ diagnosis: d, signedIn: false, onLoginClick: vi.fn() })
    expect(screen.queryByText('Keep this plan')).toBeNull()
  })
  it('opens by default with defaultOpen', () => {
    wrap({ defaultOpen: true })
    expect(screen.getByText('Also possible')).toBeTruthy()
    expect(screen.getByText('Take a gentle walk each day')).toBeTruthy()
  })
  it('does not repeat When to escalate inside the disclosure', () => {
    wrap({ defaultOpen: true })
    expect(screen.getAllByText('When to escalate')).toHaveLength(1)
  })
  it('without a diagnosis shows the plan date and a new check link', () => {
    wrap({ diagnosis: null })
    expect(screen.getByText('Your plan started on December 1, 2026.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Run a new check' }).getAttribute('href')).toBe('/triage')
    expect(screen.queryByText('Show the full guidance')).toBeNull()
  })
  it('signed out shows the log-in block', () => {
    const onLoginClick = vi.fn()
    wrap({ signedIn: false, onLoginClick })
    expect(screen.getByText('Keep this plan')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(onLoginClick).toHaveBeenCalled()
  })
  it('signed in with a saved session shows the banner', () => {
    wrap({ savedSessionId: 42 })
    expect(screen.getByText('banner 42')).toBeTruthy()
  })
})

describe('OtherPossibilities', () => {
  it('shows bucket titles without a spaced em dash', () => {
    render(<OtherPossibilities buckets={[{ title: 'Top' }, { title: 'Lumbrical tear — possible' }]} />)
    expect(screen.queryByText(/—/)).toBeNull()
    expect(screen.getByText('Lumbrical tear. Possible')).toBeTruthy()
  })
})
