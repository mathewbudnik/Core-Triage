import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Sidebar from './Sidebar'

vi.mock('../../api', () => ({ getMeState: () => Promise.resolve(null) }))

describe('Sidebar', () => {
  it('shows wordmark, logo, safety line and a filled active icon', () => {
    render(<MemoryRouter initialEntries={['/coach']}><Sidebar /></MemoryRouter>)
    expect(screen.getByText('CoreTriage')).toBeInTheDocument()
    expect(document.querySelector('img[src="/logo.png"]')).not.toBeNull()
    expect(screen.getByText('Severe pain, numbness, or a pop you heard: see a professional.')).toBeInTheDocument()
    const coach = screen.getByRole('link', { name: 'Coach' })
    expect(coach.querySelector('svg').getAttribute('data-active')).toBe('true')
    expect(screen.getByRole('link', { name: 'Home' }).querySelector('svg').getAttribute('data-active')).toBe('false')
  })
})
