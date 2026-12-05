import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import BodyDiagram from './BodyDiagram'

vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }) => children,
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
}))

describe('BodyDiagram accessibility', () => {
  it('exposes named, keyboard-operable body regions', () => {
    render(<BodyDiagram selected={null} onSelect={() => {}} />)
    const neck = screen.getAllByRole('button', { name: 'Select Neck' })[0]
    fireEvent.keyDown(neck, { key: 'Enter' })
    expect(screen.getByRole('heading', { name: 'Neck' })).toBeInTheDocument()
  })

  it('supports Space without scrolling the page', () => {
    render(<BodyDiagram selected={null} onSelect={() => {}} />)
    const shoulder = screen.getAllByRole('button', { name: 'Select Front of the shoulder' })[0]
    fireEvent.keyDown(shoulder, { key: ' ' })
    expect(screen.getByRole('heading', { name: 'Front of the shoulder' })).toBeInTheDocument()
  })
})

describe('BodyDiagram selection', () => {
  it('sends the triage area for a back-view region', () => {
    const onSelect = vi.fn()
    render(<BodyDiagram selected={null} onSelect={onSelect} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Select Back of the elbow' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onSelect).toHaveBeenCalledWith('Triceps')
  })

  it('explains the head is not covered and offers no way to continue', () => {
    render(<BodyDiagram selected={null} onSelect={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Select Head and jaw' }))
    expect(screen.getByText(/doesn't cover head injuries/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull()
  })
})
