import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

vi.mock('../identity/Pentagon', () => ({
  default: ({ highlight }) => <div data-testid="pentagon" data-highlight={highlight ?? ''} />,
}))
vi.mock('../identity/IdentityLabel', () => ({ default: () => <div data-testid="identity" /> }))
vi.mock('../identity/PentagonMorphTimeline', () => ({ default: () => <div data-testid="timeline" /> }))
vi.mock('../hub/HubStyleStrip', () => ({ default: () => <div data-testid="style-strip" /> }))

import SkillsCard from './SkillsCard'
import StatsStrip from './StatsStrip'
import ClimbingChangeCard from './ClimbingChangeCard'
import HardestSendCard from './HardestSendCard'
import PyramidCard from './PyramidCard'
import SendsPerWeekCard from './SendsPerWeekCard'

describe('SkillsCard', () => {
  it('names the weakest skill and highlights it', () => {
    const axes = { power: 6, crimp: 2, dynamic: 5, technique: 7, mobility: 4 }
    render(<SkillsCard axes={axes} recentSends={[]} />)
    expect(screen.getByText('YOUR FIVE SKILLS')).toBeTruthy()
    expect(screen.getByText('Crimp')).toBeTruthy()
    expect(screen.getByText(/is your weakest skill\./).textContent).toBe('Crimp is your weakest skill.')
    expect(screen.getByTestId('pentagon').getAttribute('data-highlight')).toBe('crimp')
  })

  it('says no skill stands out for equal values, with no identity label', () => {
    const axes = { power: 3, crimp: 3, dynamic: 3, technique: 3, mobility: 3 }
    const { container } = render(<SkillsCard axes={axes} recentSends={[]} />)
    expect(screen.getByText('No skill stands out yet.').className).toContain('text-ink-soft')
    expect(screen.queryByText('Log a few sessions and your five skills show here.')).toBeNull()
    expect(screen.queryByText(/weakest skill/)).toBeNull()
    expect(container.querySelector('[data-variant]')).toBeNull()
  })

  it('picks the weakest skill from the legacy pentagon keys', () => {
    const axes = { power: 4, crimpy: 1, dynamic: 5, technical: 6, mobility: 7 }
    render(<SkillsCard axes={axes} recentSends={[]} />)
    expect(screen.getByText(/is your weakest skill\./).textContent).toBe('Crimp is your weakest skill.')
  })

  it('shows the empty line and no pentagon for null axes', () => {
    render(<SkillsCard axes={null} recentSends={[]} />)
    expect(screen.getByText('Log a few sessions and your five skills show here.').className).toContain('text-ink-soft')
    expect(screen.queryByTestId('pentagon')).toBeNull()
  })
})

describe('StatsStrip', () => {
  it('renders session counts with units', () => {
    render(<StatsStrip stats={{ this_week: { sessions: 1 }, this_month: { sessions: 7, hours: 9 } }} />)
    expect(screen.getByText('This week')).toBeTruthy()
    expect(screen.getByText('Last 30 days')).toBeTruthy()
    expect(screen.getByText('Hours, 30 days')).toBeTruthy()
    expect(screen.getByText('session')).toBeTruthy()
    expect(screen.getByText('sessions')).toBeTruthy()
  })
})

describe('ClimbingChangeCard', () => {
  const snap = (n) => ({ capturedAt: `2026-0${n}-01`, axes: { power: n } })

  it('renders nothing with one snapshot and no profile', () => {
    const { container } = render(<ClimbingChangeCard snapshots={[snap(1)]} styleProfile={null} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders the label with two snapshots', () => {
    render(<ClimbingChangeCard snapshots={[snap(1), snap(2)]} styleProfile={null} />)
    expect(screen.getByText('HOW YOUR CLIMBING HAS CHANGED')).toBeTruthy()
    expect(screen.getByTestId('timeline')).toBeTruthy()
  })
})

const ROWS = [
  { grade: 'V5', s: 1, f: 0, total: 1 },
  { grade: 'V4', s: 3, f: 2, total: 3 },
  { grade: 'V2', s: 4, f: 0, total: 4 },
]

describe('HardestSendCard', () => {
  it('shows the top grade, plural line and the other discipline', () => {
    render(<HardestSendCard rows={[{ grade: 'V5', s: 2, f: 1, total: 2 }, { grade: 'V3', s: 3, f: 0, total: 3 }]} otherHardest="5.11a" discipline="boulder" />)
    expect(screen.getByText('HARDEST SEND')).toBeTruthy()
    expect(screen.getByText('V5')).toBeTruthy()
    expect(screen.getByText(/2 sends at your top grade, 5 in 12 weeks\. Hardest route 5\.11a\./)).toBeTruthy()
  })

  it('is singular for one send', () => {
    render(<HardestSendCard rows={[{ grade: 'V5', s: 1, f: 0, total: 1 }]} otherHardest={null} discipline="boulder" />)
    expect(screen.getByText('1 send at your top grade, 1 in 12 weeks.')).toBeTruthy()
  })

  it('names the hardest boulder on the route view', () => {
    render(<HardestSendCard rows={[{ grade: '5.10a', s: 1, f: 0, total: 1 }]} otherHardest="V4" discipline="route" />)
    expect(screen.getByText(/Hardest boulder V4\./)).toBeTruthy()
  })

  it('steps the size down for a long route grade', () => {
    render(<HardestSendCard rows={[{ grade: '5.12a', s: 1, f: 0, total: 1 }]} otherHardest={null} discipline="route" />)
    const el = screen.getByText('5.12a')
    expect(el.className).toContain('text-[56px]')
    expect(el.className).toContain('xl:text-[64px]')
    expect(el.className).toContain('whitespace-nowrap')
    expect(el.className).not.toContain('text-[72px]')
  })

  it('uses the big size from xl for a short grade', () => {
    render(<HardestSendCard rows={[{ grade: 'V5', s: 1, f: 0, total: 1 }]} otherHardest={null} discipline="boulder" />)
    const el = screen.getByText('V5')
    expect(el.className).toContain('text-[72px]')
    expect(el.className).toContain('xl:text-[88px]')
    expect(el.className).not.toContain('lg:text-[88px]')
  })

  it('shows the empty copy for route', () => {
    render(<HardestSendCard rows={[]} otherHardest={null} discipline="route" />)
    expect(screen.getByText('None yet')).toBeTruthy()
    expect(screen.getByText('Log a route session and your top grade shows here.')).toBeTruthy()
  })
})

describe('PyramidCard', () => {
  it('lists rows hardest first and toggles the detail line', () => {
    render(<PyramidCard rows={ROWS} discipline="boulder" />)
    expect(screen.getByText('GRADE PYRAMID')).toBeTruthy()
    expect(screen.getByText('Flashes')).toBeTruthy()
    const buttons = screen.getAllByRole('button')
    expect(buttons.map((b) => b.getAttribute('aria-label').slice(0, 2))).toEqual(['V5', 'V4', 'V2'])
    expect(screen.getByText('Tap a grade for the detail.')).toBeTruthy()
    fireEvent.click(buttons[1])
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('V4: 3 sends, 2 flashed.')).toBeTruthy()
    fireEvent.click(buttons[1])
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByText('Tap a grade for the detail.')).toBeTruthy()
  })

  it('does not double count flashes: V4 with 10 sends, 4 flashed', () => {
    render(<PyramidCard rows={[{ grade: 'V4', s: 10, f: 4, total: 10 }]} discipline="boulder" />)
    const btn = screen.getByRole('button')
    expect(btn.textContent).toContain('10')
    fireEvent.click(btn)
    expect(screen.getByText('V4: 10 sends, 4 flashed.')).toBeTruthy()
  })

  it('labels each row for screen readers and announces the footer politely', () => {
    render(<PyramidCard rows={ROWS} discipline="boulder" />)
    const labels = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(labels).toEqual(['V5: 1 send, 0 flashed', 'V4: 3 sends, 2 flashed', 'V2: 4 sends, 0 flashed'])
    expect(screen.getByText('Tap a grade for the detail.').getAttribute('aria-live')).toBe('polite')
  })

  it('uses the singular for one send', () => {
    render(<PyramidCard rows={ROWS} discipline="boulder" />)
    fireEvent.click(screen.getAllByRole('button')[0])
    expect(screen.getByText('V5: 1 send, 0 flashed.')).toBeTruthy()
  })

  it('clears the selection when the discipline changes', () => {
    const { rerender } = render(<PyramidCard rows={ROWS} discipline="boulder" />)
    fireEvent.click(screen.getAllByRole('button')[0])
    rerender(<PyramidCard rows={ROWS} discipline="route" />)
    expect(screen.getByText('Tap a grade for the detail.')).toBeTruthy()
  })

  it('drops the selection when its grade leaves the rows', () => {
    const { rerender } = render(<PyramidCard rows={ROWS} discipline="boulder" />)
    fireEvent.click(screen.getAllByRole('button')[1])
    rerender(<PyramidCard rows={[ROWS[0], ROWS[2]]} discipline="boulder" />)
    expect(screen.getByText('Tap a grade for the detail.')).toBeTruthy()
    screen.getAllByRole('button').forEach((b) => expect(b.className).not.toContain('opacity-50'))
  })

  it('shows the empty copy', () => {
    render(<PyramidCard rows={[]} discipline="route" />)
    expect(screen.getByText('No route sends in the last 12 weeks.')).toBeTruthy()
  })
})

describe('SendsPerWeekCard', () => {
  const today = '2026-12-12'
  const log = (date, s, grade = 'V3') => ({ date, climbs: { boulder: { [grade]: { s, f: 0, p: 0 } } } })
  const bars = () => screen.getAllByRole('img')

  it('shows 12, 4 and 12 bars by range', () => {
    render(<SendsPerWeekCard logs={[log('2026-12-08', 3)]} discipline="boulder" todayIso={today} limitReached={false} />)
    expect(screen.getByText('SENDS PER WEEK')).toBeTruthy()
    expect(bars()).toHaveLength(12)
    fireEvent.click(screen.getByRole('tab', { name: '4 Weeks' }))
    expect(bars()).toHaveLength(4)
    fireEvent.click(screen.getByRole('tab', { name: 'Year' }))
    expect(bars()).toHaveLength(12)
    expect(bars()[11].getAttribute('aria-label')).toBe('December: 3 sends')
  })

  it('shows the trend when it went up', () => {
    const logs = [log('2026-12-08', 4), log('2026-11-30', 1), log('2026-08-10', 2)]
    render(<SendsPerWeekCard logs={logs} discipline="boulder" todayIso={today} limitReached={false} />)
    expect(screen.getByText('Up 150% on last period')).toBeTruthy()
  })

  it('shows the trend when it went down', () => {
    const logs = [log('2026-12-08', 1), log('2026-08-10', 4)]
    render(<SendsPerWeekCard logs={logs} discipline="boulder" todayIso={today} limitReached={false} />)
    expect(screen.getByText('Down 75% on last period')).toBeTruthy()
  })

  it('shows the same copy when the totals match', () => {
    const logs = [log('2026-12-08', 2), log('2026-08-10', 2)]
    render(<SendsPerWeekCard logs={logs} discipline="boulder" todayIso={today} limitReached={false} />)
    expect(screen.getByText('Same as last period')).toBeTruthy()
  })

  it('hides the trend when the older data is missing', () => {
    render(<SendsPerWeekCard logs={[log('2026-12-08', 4)]} discipline="boulder" todayIso={today} limitReached />)
    expect(screen.queryByText(/on last period|Same as last period/)).toBeNull()
  })

  it('shows the empty copy with no logs', () => {
    render(<SendsPerWeekCard logs={[]} discipline="route" todayIso={today} limitReached={false} />)
    expect(screen.getByText('No route sends in this range yet.')).toBeTruthy()
    expect(bars()).toHaveLength(12)
  })
})
