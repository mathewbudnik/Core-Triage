import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { AnimatePresence } from 'framer-motion'
import StyleMixSheet from './StyleMixSheet'
import SessionDetailSheet from './train/SessionDetailSheet'
import Modal from './ui/Modal'
import CheckSheet from './triage/CheckSheet'

vi.mock('../hooks/useIsDesktop', () => ({ useIsDesktop: () => true }))
vi.mock('./triage/CheckPanel', () => ({ default: () => <div>check panel</div> }))

// True when el or an ancestor turns pointer events off, i.e. it can't take clicks.
function clickThrough(el) {
  for (let node = el; node; node = node.parentElement) {
    if (node.style?.pointerEvents === 'none') return true
  }
  return false
}

// Opens the overlay, closes it, and checks every layer it put on the page
// either left or lets clicks through while its exit animation is pending.
function expectClosedLayersClickThrough(renderOverlay, dialogName) {
  const { rerender } = render(renderOverlay(true))
  const dialog = screen.getByRole('dialog', { name: dialogName })
  const scrims = [...document.querySelectorAll('.ct-scrim')]
  expect(scrims.length).toBeGreaterThan(0)
  expect(clickThrough(dialog)).toBe(false)

  rerender(renderOverlay(false))

  for (const layer of [dialog, ...scrims]) {
    expect(!layer.isConnected || clickThrough(layer)).toBe(true)
  }
}

describe('closed overlays never block clicks', () => {
  // Frames that never arrive model a throttled or busy page: exit animations
  // can't finish, so the closed layers stay mounted.
  beforeEach(() => { vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0) })
  afterEach(() => { vi.restoreAllMocks() })

  const onClose = () => {}

  it('StyleMixSheet', () => {
    const profile = { pct: {}, counts: {}, total: 0 }
    expectClosedLayersClickThrough(
      (open) => <StyleMixSheet open={open} profile={profile} onClose={onClose} />,
      'Style mix detail',
    )
  })

  it('SessionDetailSheet', () => {
    const session = { type: 'boulder', main: [] }
    expectClosedLayersClickThrough(
      (open) => <SessionDetailSheet open={open} session={session} onClose={onClose} onLog={() => {}} />,
      'Session detail',
    )
  })

  it('Modal', () => {
    expectClosedLayersClickThrough(
      (open) => <AnimatePresence>{open && <Modal key="m" title="Test modal" onClose={onClose}>body</Modal>}</AnimatePresence>,
      'Test modal',
    )
  })

  it('CheckSheet', () => {
    expectClosedLayersClickThrough(
      (open) => <AnimatePresence>{open && <CheckSheet key="c" onClose={onClose} />}</AnimatePresence>,
      'Injury check',
    )
  })
})
