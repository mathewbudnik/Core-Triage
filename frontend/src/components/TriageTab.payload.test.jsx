import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('framer-motion', async () => {
  const React = await import('react')
  const strip = (props) => {
    const {
      animate, initial, exit, transition, layout, variants, whileHover, whileTap,
      whileInView, viewport, ...rest
    } = props
    return rest
  }
  const motion = new Proxy({}, {
    get: (_, tag) => React.forwardRef(({ children, ...props }, ref) =>
      React.createElement(tag, { ...strip(props), ref }, children)),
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

import { triageIntake } from '../api'
import TriageTab from './TriageTab'

const RESULT = {
  severity: { level: 'moderate', label: 'Moderate', action: 'Rest and monitor.' },
  buckets: [{ title: 'Overuse strain', why: 'Load outpaced recovery.' }],
  red_flags: [],
  plan: {},
}

// Everything that touches the UI lives here, so a later UI rebuild only has
// to replace this helper. `answers` is { region, onset, mechanism, finger?,
// pain?, signals? }.
async function driveFlow(screen, answers) {
  const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  fireEvent.click(screen.getAllByRole('button', { name: `Select ${answers.regionLabel}` })[0])
  next()
  // Single-choice steps auto-advance 180ms after a pick; wait for the next
  // step's own control before touching anything.
  fireEvent.click(await screen.findByRole('button', { name: answers.onset }))
  fireEvent.click(await screen.findByRole('button', { name: answers.mechanism }))
  if (answers.finger) {
    fireEvent.click(await screen.findByRole('button', { name: answers.finger.which }))
    fireEvent.click(screen.getByRole('button', { name: answers.finger.location }))
    fireEvent.click(screen.getByRole('button', { name: answers.finger.grip }))
    next()
  }
  const track = await screen.findByRole('slider', { name: 'Pain level' })
  if (answers.pain != null) {
    // PainSlider has no input; pointer-down at x = pain/10 of a 100px track.
    track.setPointerCapture = vi.fn()
    track.releasePointerCapture = vi.fn()
    track.getBoundingClientRect = () => ({ left: 0, width: 100, top: 0, height: 44, right: 100, bottom: 44 })
    fireEvent.pointerDown(track, { clientX: answers.pain * 10, pointerId: 1 })
    fireEvent.pointerUp(track, { pointerId: 1 })
  }
  next()
  await screen.findByRole('heading', { name: 'Anything else?' })
  for (const label of answers.signals || []) {
    fireEvent.click(screen.getByRole('button', { name: label }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'Get my guidance' }))
}

function renderTab() {
  render(
    <MemoryRouter initialEntries={['/triage']}>
      <TriageTab k={3} user={null} />
    </MemoryRouter>,
  )
  return screen
}

describe('triage payload characterization', () => {
  beforeEach(() => {
    triageIntake.mockReset()
    triageIntake.mockResolvedValue(RESULT)
    sessionStorage.clear()
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('elbow flow sends the pinned payload', async () => {
    await driveFlow(renderTab(), {
      regionLabel: 'Elbow',
      onset: 'Gradual',
      mechanism: 'Gripping a small hold',
      signals: ['Visible swelling'],
    })
    await waitFor(() => expect(triageIntake).toHaveBeenCalledTimes(1))
    expect(triageIntake).toHaveBeenCalledWith({
      region: 'Elbow',
      onset: 'Gradual',
      mechanism: 'Hard crimp',
      pain_type: 'Not specified',
      severity: 5,
      swelling: 'Yes',
      bruising: 'No',
      numbness: 'No',
      weakness: 'None',
      instability: 'No',
      free_text: 'swelling',
      which_finger: '',
      finger_location: '',
      grip_mode: '',
      signal_chips: ['swelling'],
      k: 3,
    })
  })

  it('finger flow sends the pinned payload', async () => {
    await driveFlow(renderTab(), {
      regionLabel: 'Hand and fingers',
      onset: 'Sudden',
      mechanism: 'Full crimp on an edge',
      finger: { which: 'Ring', location: 'Where finger meets palm', grip: 'Full crimp' },
      pain: 7,
    })
    await waitFor(() => expect(triageIntake).toHaveBeenCalledTimes(1))
    expect(triageIntake).toHaveBeenCalledWith({
      region: 'Finger',
      onset: 'Sudden',
      mechanism: 'Hard crimp',
      pain_type: 'Not specified',
      severity: 7,
      swelling: 'No',
      bruising: 'No',
      numbness: 'No',
      weakness: 'None',
      instability: 'No',
      free_text: '',
      which_finger: 'Ring',
      finger_location: 'palm_base',
      grip_mode: 'full_crimp',
      signal_chips: [],
      k: 3,
    })
  })
})
