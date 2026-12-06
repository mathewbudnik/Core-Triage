import { render, screen } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import RecoverRecoveringStrip from './RecoverRecoveringStrip'

const serverPhase = { phase: 2, day_in_phase: 5, phase_length: 28, days: 18 }
const last7 = { count: 5, days: [true, true, false, true, true, false, true] }

describe('RecoverRecoveringStrip', () => {
  beforeEach(() => localStorage.clear())

  it('renders the phase caption and adherence', () => {
    render(<RecoverRecoveringStrip serverPhase={serverPhase} last7={last7} />)
    expect(screen.getByText(/Phase 2 of 3, day 5/i)).toBeTruthy()
    expect(screen.getByText('5')).toBeTruthy()
    expect(screen.getByText(/of the last 7 days/i)).toBeTruthy()
  })

  it('renders nothing without phase data', () => {
    const { container } = render(<RecoverRecoveringStrip serverPhase={null} last7={last7} />)
    expect(container.firstChild).toBeNull()
  })

  it('celebrates once when a new phase has started since the last visit', () => {
    localStorage.setItem('ct_seen_phase:Fingers', '1')
    render(<RecoverRecoveringStrip serverPhase={serverPhase} last7={last7} region="Fingers" />)
    expect(screen.getByText(/Phase 1 done\. Phase 2 starts today\./)).toBeTruthy()
    expect(localStorage.getItem('ct_seen_phase:Fingers')).toBe('2')
  })

  it('does not celebrate on a first visit or within the same phase', () => {
    const first = render(<RecoverRecoveringStrip serverPhase={serverPhase} last7={last7} region="Fingers" />)
    expect(screen.queryByText(/starts today/)).toBeNull()
    first.unmount()
    render(<RecoverRecoveringStrip serverPhase={serverPhase} last7={last7} region="Fingers" />)
    expect(screen.queryByText(/starts today/)).toBeNull()
  })
})
