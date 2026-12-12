import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import Ambient from './Ambient'

describe('Ambient', () => {
  it('uses the tab photo and is hidden from assistive tech', () => {
    const { container } = render(<Ambient tab="coach" />)
    expect(container.firstChild.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('img').getAttribute('src')).toBe('/photos/coach.webp')
  })
  it('renders nothing on the injury check', () => {
    const { container } = render(<Ambient tab="triage" />)
    expect(container.firstChild).toBeNull()
  })
  it('falls back to home for unknown tabs', () => {
    const { container } = render(<Ambient tab="nope" />)
    expect(container.querySelector('img').getAttribute('src')).toBe('/photos/home.webp')
  })
})
