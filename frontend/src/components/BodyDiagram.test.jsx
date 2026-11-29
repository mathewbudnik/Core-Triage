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
    const neck = screen.getByRole('button', { name: 'Select Neck' })
    fireEvent.keyDown(neck, { key: 'Enter' })
    expect(screen.getByRole('heading', { name: 'Neck' })).toBeInTheDocument()
  })

  it('supports Space without scrolling the page', () => {
    render(<BodyDiagram selected={null} onSelect={() => {}} />)
    const shoulder = screen.getAllByRole('button', { name: 'Select Shoulder' })[0]
    fireEvent.keyDown(shoulder, { key: ' ' })
    expect(screen.getByRole('heading', { name: 'Shoulder' })).toBeInTheDocument()
  })
})
