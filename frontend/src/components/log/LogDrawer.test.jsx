import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import LogDrawer from './LogDrawer'

vi.mock('../../hooks/useIsDesktop', () => ({ useIsDesktop: () => true }))
vi.mock('./LogDrawerContent', () => ({ default: () => <div>log content</div> }))

// True when el or an ancestor turns pointer events off, i.e. it can't take clicks.
function clickThrough(el) {
  for (let node = el; node; node = node.parentElement) {
    if (node.style?.pointerEvents === 'none') return true
  }
  return false
}

describe('LogDrawer (desktop)', () => {
  // Frames that never arrive model a throttled or busy page: the exit
  // animation can't finish, so the closed layers stay mounted.
  beforeEach(() => { vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0) })
  afterEach(() => { vi.restoreAllMocks() })

  it('stops taking clicks as soon as it closes, even mid exit animation', () => {
    const props = { onOpenChange: () => {}, user: { id: 1 } }
    const { rerender, container } = render(<LogDrawer {...props} open />)
    const dialog = screen.getByRole('dialog', { name: 'Log a session' })
    const backdrop = container.querySelector('.ct-scrim')
    expect(clickThrough(dialog)).toBe(false)

    rerender(<LogDrawer {...props} open={false} />)

    for (const layer of [dialog, backdrop]) {
      expect(!layer.isConnected || clickThrough(layer)).toBe(true)
    }
  })
})
