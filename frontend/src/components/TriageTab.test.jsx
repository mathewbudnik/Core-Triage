import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('framer-motion', async () => {
  const React = await import('react')
  const strip = (props) => {
    const {
      animate, initial, exit, transition, layout, variants, whileHover, whileTap,
      whileInView, viewport, custom, layoutId, ...rest
    } = props
    return rest
  }
  // Cache one component per tag so motion.div keeps its identity across
  // renders, as the real library does (otherwise children remount each render).
  const cache = {}
  const motion = new Proxy({}, {
    get: (_, tag) => (cache[tag] ??= React.forwardRef(({ children, ...props }, ref) =>
      React.createElement(tag, { ...strip(props), ref }, children))),
  })
  return {
    AnimatePresence: ({ children }) => children,
    useIsPresent: () => true,
    motion,
    useReducedMotion: () => true,
  }
})

vi.mock('../api', () => ({
  triageIntake: vi.fn(),
  saveSession: vi.fn(),
  createRehabPlan: vi.fn(),
  closeRehabPlan: vi.fn(),
}))

import TriageTab from './TriageTab'
import { triageIntake, saveSession, createRehabPlan, closeRehabPlan } from '../api'

// matchMedia mock driven by a viewport width. Each query is evaluated against
// the current width; setWidth fires the change listeners like a real resize.
let width = 1440
let listeners = []
function evaluate(query) {
  const min = query.match(/min-width:\s*(\d+)px/)
  return min ? width >= Number(min[1]) : false
}
function mockMatchMedia(w) {
  width = w
  listeners = []
  window.matchMedia = vi.fn((query) => ({
    get matches() { return evaluate(query) },
    media: query,
    addEventListener: (_, fn) => listeners.push({ query, fn }),
    removeEventListener: (_, fn) => { listeners = listeners.filter((l) => l.fn !== fn) },
  }))
}
function setWidth(w) {
  width = w
  act(() => {
    for (const { query, fn } of [...listeners]) fn({ matches: evaluate(query), media: query })
  })
}

function Where() {
  return <p data-testid="path">{useLocation().pathname}</p>
}

function renderTab(path = '/triage', user = null) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/triage/*" element={<><TriageTab k={3} user={user} /><Where /></>} />
      </Routes>
    </MemoryRouter>,
  )
}

const pickBiceps = () => fireEvent.click(screen.getAllByRole('button', { name: 'Select Biceps' })[0])

describe('TriageTab layout', () => {
  beforeEach(() => {
    sessionStorage.clear()
    document.body.style.overflow = ''
  })

  it('at 1440 picking a region shows the panel inline, no dialog', () => {
    mockMatchMedia(1440)
    renderTab()
    pickBiceps()
    expect(screen.getByRole('heading', { name: 'Biceps' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText(/A few quick questions, about two minutes\./)).toBeInTheDocument()
  })

  it('at 375 picking opens a dialog; Esc closes it keeping answers; Continue reopens at the same step', async () => {
    mockMatchMedia(375)
    renderTab()
    expect(screen.getByText('Tap where it hurts. Use Back for your back, glutes and hamstrings.')).toBeInTheDocument()
    pickBiceps()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Gradual' }))
    await screen.findByRole('heading', { name: 'What were you doing?' })

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Continue: Biceps' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'What were you doing?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('button', { name: 'Gradual' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('crossing from 1440 to 375 mid-check keeps the step', async () => {
    mockMatchMedia(1440)
    renderTab()
    pickBiceps()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Gradual' }))
    await screen.findByRole('heading', { name: 'What were you doing?' })

    setWidth(375)
    fireEvent.click(screen.getByRole('button', { name: 'Continue: Biceps' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'What were you doing?' })).toBeInTheDocument()
  })

  it('Head pick keeps Continue on the last body pick', () => {
    mockMatchMedia(375)
    renderTab()
    pickBiceps()
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'Select Head and jaw' })[0])
    expect(screen.getByRole('heading', { name: 'Head and jaw' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue: Biceps' }))
    expect(screen.getByRole('heading', { name: 'Biceps' })).toBeInTheDocument()
  })

  it('a Head tap mid-check, then Continue, returns to the step the user was on', async () => {
    mockMatchMedia(375)
    renderTab()
    pickBiceps()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Gradual' }))
    await screen.findByRole('heading', { name: 'What were you doing?' })
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'Select Head and jaw' })[0])
    expect(screen.getByRole('heading', { name: 'Head and jaw' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Continue: Biceps' }))
    expect(screen.getByRole('heading', { name: 'What were you doing?' })).toBeInTheDocument()
  })

  it('moves focus into the sheet on open and back to the opener on close', () => {
    mockMatchMedia(375)
    renderTab()
    pickBiceps()
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement)
    fireEvent.keyDown(window, { key: 'Escape' })
    const cont = screen.getByRole('button', { name: 'Continue: Biceps' })
    cont.focus()
    fireEvent.click(cont)
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(document.activeElement).toBe(cont)
  })

  it('caps the map height below lg only', () => {
    mockMatchMedia(375)
    const { unmount } = renderTab()
    expect(screen.getByRole('group', { name: /Body, front view/ }).getAttribute('class')).toMatch(/max-h-/)
    unmount()
    mockMatchMedia(1440)
    renderTab()
    expect(screen.getByRole('group', { name: /Body, front view/ }).getAttribute('class')).not.toMatch(/max-h-/)
  })

  it('/triage/card lands on /triage', () => {
    mockMatchMedia(1440)
    renderTab('/triage/card')
    expect(screen.getByTestId('path')).toHaveTextContent(/^\/triage$/)
  })

  it('has exactly one h1, "Where does it hurt?"', () => {
    mockMatchMedia(1440)
    renderTab()
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent('Where does it hurt?')
    expect(screen.getByText('Injury check')).toBeInTheDocument()
  })
})

describe('TriageTab result flow', () => {
  const RESULT = {
    severity: { level: 'moderate' },
    buckets: [{ title: 'Biceps tendinopathy', why: 'Overuse.' }],
  }

  async function reachResult({ keepMock = false } = {}) {
    if (!keepMock) triageIntake.mockResolvedValue(RESULT)
    pickBiceps()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Gradual' }))
    await screen.findByRole('heading', { name: 'What were you doing?' })
    fireEvent.click(screen.getByRole('button', { name: 'Pocket hold' }))
    await screen.findByRole('heading', { name: 'How bad is it right now?' })
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Get my guidance' }))
    await screen.findByRole('heading', { level: 1, name: /Biceps tendinopathy/ })
  }

  beforeEach(() => {
    sessionStorage.clear()
    triageIntake.mockReset()
  })

  it('signed in: a severe result closes the same-region plan and creates none', async () => {
    mockMatchMedia(1440)
    saveSession.mockResolvedValue({ id: 7 })
    createRehabPlan.mockReset()
    closeRehabPlan.mockReset().mockResolvedValue({ closed: 1 })
    renderTab('/triage', { id: 1 })
    triageIntake.mockResolvedValue({ ...RESULT, severity: { level: 'severe' } })
    await reachResult({ keepMock: true })
    expect(closeRehabPlan).toHaveBeenCalledWith({ region: 'Elbow' })
    expect(createRehabPlan).not.toHaveBeenCalled()
  })

  it('signed in: a non-severe result creates a plan and closes none', async () => {
    mockMatchMedia(1440)
    saveSession.mockResolvedValue({ id: 7 })
    createRehabPlan.mockReset().mockResolvedValue({})
    closeRehabPlan.mockReset()
    renderTab('/triage', { id: 1 })
    await reachResult()
    expect(createRehabPlan).toHaveBeenCalledWith({ region: 'Elbow', session_id: 7 })
    expect(closeRehabPlan).not.toHaveBeenCalled()
  })

  it('Edit answers returns to "When did it start?" with answers kept', async () => {
    mockMatchMedia(1440)
    renderTab()
    await reachResult()
    fireEvent.click(screen.getByRole('button', { name: 'Edit answers' }))
    expect(await screen.findByRole('heading', { name: 'When did it start?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Gradual' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('below lg, Edit answers opens the dialog at "When did it start?"', async () => {
    mockMatchMedia(375)
    renderTab()
    await reachResult()
    fireEvent.click(screen.getByRole('button', { name: 'Edit answers' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('When did it start?')
    expect(screen.getByRole('button', { name: 'Gradual' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('ignores map picks while the request is in flight, so the diagnosis shows what was sent', async () => {
    mockMatchMedia(1440)
    renderTab()
    let resolve
    triageIntake.mockReturnValue(new Promise((r) => { resolve = r }))
    pickBiceps()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Gradual' }))
    await screen.findByRole('heading', { name: 'What were you doing?' })
    fireEvent.click(screen.getByRole('button', { name: 'Pocket hold' }))
    await screen.findByRole('heading', { name: 'How bad is it right now?' })
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Get my guidance' }))

    fireEvent.click(screen.getAllByRole('button', { name: 'Select Knee' })[0])
    await act(async () => { resolve(RESULT) })
    await screen.findByRole('heading', { level: 1, name: /Biceps tendinopathy/ })
    // Picking Knee would prune the mechanism, so the strip still showing it
    // proves the diagnosis reads the form that was sent.
    expect(screen.getByText('Pocket')).toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }))
  })

  it('New check resets to the empty map', async () => {
    mockMatchMedia(1440)
    renderTab()
    await reachResult()
    fireEvent.click(screen.getByRole('button', { name: 'New check' }))
    expect(await screen.findByRole('heading', { name: 'Tap where it hurts' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Where does it hurt?' })).toBeInTheDocument()
  })
})

