import { render, screen, waitFor, within, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import RecoverTab from './RecoverTab'
import * as api from '../api'
import { readLastTriage } from '../lib/lastTriage'

vi.mock('../api')
vi.mock('../lib/lastTriage', () => ({ readLastTriage: vi.fn() }))
vi.mock('../hooks/useRehabProgress', async () => {
  const { useState } = await import('react')
  return {
    useRehabProgress: () => {
      const [checked, setChecked] = useState(new Set())
      const toggle = (key) => setChecked((prev) => {
        const next = new Set(prev)
        if (next.has(key)) next.delete(key)
        else next.add(key)
        return next
      })
      return { checked, toggle, loading: false }
    },
  }
})
vi.mock('../data/exercises', async (orig) => {
  const mod = await orig()
  return { ...mod, EXERCISES: { ...mod.EXERCISES, Bare: {} } }
})
vi.mock('./SavedToHistoryBanner', () => ({ default: () => <div>banner</div> }))

let prevSkip
beforeAll(() => { prevSkip = MotionGlobalConfig.skipAnimations; MotionGlobalConfig.skipAnimations = true })
afterAll(() => { MotionGlobalConfig.skipAnimations = prevSkip })

const mockMedia = (matches) => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  })
}

const user = { id: 1 }
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10)
const planResponse = (region = 'Finger', extra = {}) => ({
  plan: { id: 5, region, plan_started_at: daysAgo(20) },
  phase: { phase: 2, day_in_phase: 6, phase_length: 28 },
  streak: 2,
  last7: { count: 3, days: [true, false, true, false, true, false, false] },
  ...extra,
})
const elbowDiagnosis = {
  severity: { level: 'moderate', label: 'Moderate' },
  buckets: [{ title: 'Tennis elbow, likely', why: 'Because.' }],
  plan: { 'Immediate next 7–10 days': ['Elbow guidance step'], 'When to escalate': ['Numbness that spreads'] },
}
const severeDiagnosis = { ...elbowDiagnosis, severity: { level: 'severe', label: 'Severe' } }

function renderAt(state, props = {}) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/recover', state }]}>
      <Routes>
        <Route path="/recover" element={<RecoverTab user={user} onLoginClick={() => {}} {...props} />} />
        <Route path="/triage" element={<div>triage page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  mockMedia(true)
  readLastTriage.mockReturnValue(null)
  api.getSessions.mockResolvedValue([])
  api.getRehabPlan.mockResolvedValue(null)
})

describe('RecoverTab', () => {
  it('loading shows the label, an sr-only h1 and the spinner', () => {
    api.getRehabPlan.mockReturnValue(new Promise(() => {}))
    const { container } = renderAt()
    expect(screen.getByText('RECOVER')).toBeTruthy()
    const h1 = screen.getByRole('heading', { level: 1, name: 'Recover' })
    expect(h1.className).toContain('sr-only')
    expect(container.querySelector('.animate-spin')).toBeTruthy()
  })

  it('active from a plan shows the three cards and the no-diagnosis form', async () => {
    api.getRehabPlan.mockResolvedValue(planResponse('Finger'))
    renderAt()
    expect(await screen.findByRole('heading', { level: 1, name: 'Finger rehab' })).toBeTruthy()
    expect(screen.getByText('RECOVER')).toBeTruthy()
    expect(screen.getByText('TODAY')).toBeTruthy()
    expect(screen.getByText('YOUR REHAB')).toBeTruthy()
    expect(screen.getByText('LAST 7 DAYS')).toBeTruthy()
    expect(screen.getByText('FROM YOUR CHECK')).toBeTruthy()
    expect(screen.getByText('Run a new check')).toBeTruthy()
    expect(screen.getByText('Day 6 of 28')).toBeTruthy()
    expect(api.getRehabPlan).toHaveBeenCalledWith(new Date().toLocaleDateString('en-CA'))
  })

  it('a plan for Finger beats a cached Elbow diagnosis', async () => {
    api.getRehabPlan.mockResolvedValue(planResponse('Finger'))
    readLastTriage.mockReturnValue({
      result: elbowDiagnosis, form: { region: 'Elbow' }, sessionId: 3, savedAt: new Date().toISOString(),
    })
    renderAt()
    expect(await screen.findByRole('heading', { level: 1, name: 'Finger rehab' })).toBeTruthy()
    expect(screen.queryByText('Numbness that spreads')).toBeNull()
    expect(screen.queryByText(/Elbow/)).toBeNull()
  })

  it('a severe nav result shows the check layout with guidance open', async () => {
    renderAt({ triageResult: severeDiagnosis, triageForm: { region: 'Elbow' } })
    expect(await screen.findByRole('heading', { level: 1, name: 'Elbow check' })).toBeTruthy()
    expect(screen.queryByText('TODAY')).toBeNull()
    expect(screen.queryByText('YOUR REHAB')).toBeNull()
    expect(screen.getByText('Hide the full guidance')).toBeTruthy()
  })

  it('shows the New injury check link on desktop only', async () => {
    api.getRehabPlan.mockResolvedValue(planResponse('Finger'))
    renderAt()
    await screen.findByRole('heading', { level: 1, name: 'Finger rehab' })
    expect(screen.getByRole('link', { name: 'New injury check' })).toBeTruthy()
  })

  it('hides it on phone and keeps the footer link', async () => {
    mockMedia(false)
    api.getRehabPlan.mockResolvedValue(planResponse('Finger'))
    renderAt()
    await screen.findByRole('heading', { level: 1, name: 'Finger rehab' })
    expect(screen.queryByRole('link', { name: 'New injury check' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Run another check' })).toBeTruthy()
  })

  it('empty state shows the three cards and no image', async () => {
    api.getSessions.mockResolvedValue([{ id: 1, injury_area: 'Elbow', created_at: '2020-01-01T00:00:00Z' }])
    const { container } = renderAt()
    expect(await screen.findByRole('heading', { level: 1, name: 'No active injury' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start an injury check' })).toBeTruthy()
    expect(screen.getByText('HOW THE CHECK WORKS')).toBeTruthy()
    expect(screen.getByText('PAST CHECKS')).toBeTruthy()
    expect(screen.getByText('Elbow')).toBeTruthy()
    const steps = within(screen.getByText('HOW THE CHECK WORKS').closest('.card')).getAllByRole('listitem')
    expect(steps).toHaveLength(3)
    expect(screen.queryAllByRole('img')).toHaveLength(0)
    expect(container.querySelector('img')).toBeNull()
  })

  it('Start an injury check navigates to /triage', async () => {
    renderAt()
    const btn = await screen.findByRole('button', { name: 'Start an injury check' })
    btn.click()
    expect(await screen.findByText('triage page')).toBeTruthy()
  })

  it('has one h1 in every state', async () => {
    const states = [
      [() => api.getRehabPlan.mockResolvedValue(planResponse('Finger')), undefined],
      [() => {}, { triageResult: severeDiagnosis, triageForm: { region: 'Elbow' } }],
      [() => {}, undefined],
    ]
    for (const [setup, nav] of states) {
      vi.clearAllMocks()
      api.getSessions.mockResolvedValue([])
      api.getRehabPlan.mockResolvedValue(null)
      readLastTriage.mockReturnValue(null)
      setup()
      const { unmount } = renderAt(nav)
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      await waitFor(() => expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1))
      await screen.findByText(/rehab$|check$|No active injury/, { selector: 'h1' })
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      unmount()
    }
  })

  it('orders the cards on phone: today, rehab, last 7 days, from your check', async () => {
    mockMedia(false)
    api.getRehabPlan.mockResolvedValue(planResponse('Finger'))
    renderAt()
    await screen.findByRole('heading', { level: 1, name: 'Finger rehab' })
    const labels = ['TODAY', 'YOUR REHAB', 'LAST 7 DAYS', 'FROM YOUR CHECK']
    const nodes = labels.map((l) => screen.getByText(l))
    for (let i = 0; i < nodes.length - 1; i++) {
      expect(nodes[i].compareDocumentPosition(nodes[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
  })

  it('puts today in the left column and the rest in the right on desktop', async () => {
    api.getRehabPlan.mockResolvedValue(planResponse('Finger'))
    const { container } = renderAt()
    await screen.findByRole('heading', { level: 1, name: 'Finger rehab' })
    const [left, right] = container.querySelector('.grid').children
    expect(within(left).getByText('TODAY')).toBeTruthy()
    expect(within(left).queryByText('YOUR REHAB')).toBeNull()
    for (const l of ['YOUR REHAB', 'LAST 7 DAYS', 'FROM YOUR CHECK']) {
      expect(within(right).getByText(l)).toBeTruthy()
    }
    expect(within(right).queryByText('TODAY')).toBeNull()
  })

  it('a severe diagnosis with a plan present shows no exercise cards', async () => {
    api.getRehabPlan.mockResolvedValue(planResponse('Elbow'))
    renderAt({ triageResult: severeDiagnosis, triageForm: { region: 'Elbow' } })
    expect(await screen.findByRole('heading', { level: 1, name: 'Elbow check' })).toBeTruthy()
    expect(screen.queryByText('TODAY')).toBeNull()
    expect(screen.queryByText('YOUR REHAB')).toBeNull()
    expect(screen.queryByText('LAST 7 DAYS')).toBeNull()
    expect(screen.getByText('FROM YOUR CHECK')).toBeTruthy()
  })

  it('with no exercises shows the read-the-guidance line and the check card on the left', async () => {
    api.getRehabPlan.mockResolvedValue(planResponse('Bare'))
    const { container } = renderAt()
    await screen.findByRole('heading', { level: 1, name: 'Bare rehab' })
    expect(screen.getByText('Read the guidance below and follow the plan it gives you.')).toBeTruthy()
    expect(screen.queryByText('TODAY')).toBeNull()
    const [left] = container.querySelector('.grid').children
    expect(within(left).getByText('FROM YOUR CHECK')).toBeTruthy()
  })

  it('a check-off on the page lights today and bumps the last 7 count', async () => {
    api.getRehabPlan.mockResolvedValue(planResponse('Finger', {
      last7: { count: 0, days: Array(7).fill(false) },
    }))
    const { container } = renderAt()
    await screen.findByRole('heading', { level: 1, name: 'Finger rehab' })
    const tiles = () => [...container.querySelectorAll('[data-testid="day-tile"]')]
    expect(tiles()[6].className).toContain('bg-tile')
    const todayCard = screen.getByText('TODAY').closest('.card')
    fireEvent.click(within(todayCard).getAllByRole('button')[0])
    await waitFor(() => expect(tiles()[6].className).toContain('bg-primary'))
    expect(screen.getByText('of 7 days with exercises done').previousSibling.textContent).toBe('1')
  })

  it('a nav diagnosis with a same-region cached session shows the saved banner', async () => {
    api.getRehabPlan.mockResolvedValue(planResponse('Finger'))
    readLastTriage.mockReturnValue({
      result: elbowDiagnosis, form: { region: 'Finger' }, sessionId: 9, savedAt: new Date().toISOString(),
    })
    renderAt({ triageResult: { ...elbowDiagnosis }, triageForm: { region: 'Finger' } })
    await screen.findByRole('heading', { level: 1, name: 'Finger rehab' })
    expect(screen.getByText('banner')).toBeTruthy()
  })
})
