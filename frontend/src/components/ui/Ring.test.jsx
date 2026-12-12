import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import Ring from './Ring'

let reduced = false
vi.mock('framer-motion', async (orig) => ({ ...(await orig()), useReducedMotion: () => reduced }))

let prev
beforeAll(() => { prev = MotionGlobalConfig.skipAnimations; MotionGlobalConfig.skipAnimations = true })
afterAll(() => { MotionGlobalConfig.skipAnimations = prev })

const progressOf = (c) => c.querySelector('[data-testid="ring-progress"]')

describe('Ring', () => {
  it('exposes an image role with its aria-label', () => {
    render(<Ring size={100} stroke={10} pct={50} color="#3ddc84" aria-label="Load 50 percent" />)
    expect(screen.getByRole('img', { name: 'Load 50 percent' })).toBeInTheDocument()
  })
  it('hides the progress circle at 0 percent', async () => {
    const { container } = render(<Ring size={100} stroke={10} pct={0} color="#ff7a3d" aria-label="Empty" />)
    await waitFor(() => expect(progressOf(container).getAttribute('opacity')).toBe('0'))
  })
  it('shows the progress circle at its value for 50 percent', async () => {
    const { container } = render(<Ring size={100} stroke={10} pct={50} color="#3ddc84" aria-label="Half" />)
    await waitFor(() => expect(progressOf(container).getAttribute('opacity')).toBe('1'))
    expect(progressOf(container).getAttribute('stroke-dasharray')).toMatch(/^0\.5/)
  })
  it('never applies a filter or glow', () => {
    const { container } = render(<Ring size={100} stroke={10} pct={80} color="#3ddc84" aria-label="x" />)
    container.querySelectorAll('*').forEach((el) => {
      expect(el.hasAttribute('filter')).toBe(false)
      expect(el.style.filter || '').toBe('')
    })
  })
  it('jumps to its value under reduced motion, without the 1.5s fill', async () => {
    reduced = true
    MotionGlobalConfig.skipAnimations = false
    try {
      const { container } = render(<Ring size={100} stroke={10} pct={50} color="#3ddc84" aria-label="r" />)
      await waitFor(() => expect(progressOf(container).getAttribute('opacity')).toBe('1'), { timeout: 400 })
      expect(progressOf(container).getAttribute('stroke-dasharray')).toMatch(/^0\.5/)
    } finally {
      reduced = false
      MotionGlobalConfig.skipAnimations = true
    }
  })
})
