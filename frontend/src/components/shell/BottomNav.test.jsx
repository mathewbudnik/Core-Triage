import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BottomNav from './BottomNav'

describe('BottomNav', () => {
  it('marks only the current tab active', () => {
    render(<MemoryRouter initialEntries={['/train']}><BottomNav /></MemoryRouter>)
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(5)
    for (const link of links) {
      const isTrain = link.textContent === 'Train'
      expect(link.getAttribute('aria-current')).toBe(isTrain ? 'page' : null)
      expect(link.querySelector('svg').getAttribute('data-active')).toBe(isTrain ? 'true' : 'false')
    }
  })
})
