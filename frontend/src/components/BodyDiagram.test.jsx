import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import BodyDiagram from './BodyDiagram'
import { COLORS } from '../styles/tokens'

vi.mock('framer-motion', () => {
  const strip = ({ animate, initial, exit, transition, layoutId, ...rest }) => rest
  return {
    AnimatePresence: ({ children }) => children,
    motion: {
      div: ({ children, ...props }) => <div {...strip(props)}>{children}</div>,
      span: ({ children, ...props }) => <span {...strip(props)}>{children}</span>,
    },
    useReducedMotion: () => true,
  }
})

describe('BodyDiagram accessibility', () => {
  it('exposes named, keyboard-operable body regions', () => {
    const onPick = vi.fn()
    render(<BodyDiagram pickedZone={null} onPick={onPick} />)
    const neck = screen.getAllByRole('button', { name: 'Select Neck' })[0]
    fireEvent.keyDown(neck, { key: 'Enter' })
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ zone: 'Neck' }))
  })

  it('supports Space without scrolling the page', () => {
    const onPick = vi.fn()
    render(<BodyDiagram pickedZone={null} onPick={onPick} />)
    const shoulder = screen.getAllByRole('button', { name: 'Select Front of the shoulder' })[0]
    const notPrevented = fireEvent.keyDown(shoulder, { key: ' ' })
    expect(notPrevented).toBe(false)
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ label: 'Front of the shoulder' }))
  })
})

describe('BodyDiagram picking', () => {
  it('sends the triage zone for a back-view region', () => {
    const onPick = vi.fn()
    render(<BodyDiagram pickedZone={null} onPick={onPick} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Back' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Select Back of the elbow' })[0])
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ zone: 'Triceps' }))
  })

  it('sends zone null for the head', () => {
    const onPick = vi.fn()
    render(<BodyDiagram pickedZone={null} onPick={onPick} />)
    fireEvent.click(screen.getByRole('button', { name: 'Select Head and jaw' }))
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ zone: null, label: 'Head and jaw' }))
  })

  it('fills the picked zone with the accent token', () => {
    const { container } = render(<BodyDiagram pickedZone="Elbow" onPick={() => {}} />)
    const polys = container.querySelectorAll('[data-region] polygon')
    const elbow = [...container.querySelectorAll('[data-region]')]
      .filter((g) => /elbow/i.test(g.getAttribute('aria-label')))
      .flatMap((g) => [...g.querySelectorAll('polygon')])
    expect(polys.length).toBeGreaterThan(elbow.length)
    expect(elbow.length).toBeGreaterThan(0)
    elbow.forEach((p) => expect(p.getAttribute('fill')).toBe(COLORS.accent))
  })

  it('marks picked regions pressed and leaves the Head without aria-pressed', () => {
    render(<BodyDiagram pickedZone="Elbow" onPick={() => {}} />)
    expect(screen.getAllByRole('button', { name: 'Select Elbow' })[0]).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('button', { name: 'Select Knee' })[0]).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Select Head and jaw' })).not.toHaveAttribute('aria-pressed')
  })

  it('renders no hover-label spacer when the device cannot hover', () => {
    const { container } = render(<BodyDiagram pickedZone={null} onPick={() => {}} />)
    expect(container.querySelector('p')).toBeNull()
  })

  it('shows the hover label in orange on hover-capable devices', () => {
    const original = window.matchMedia
    window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    try {
      const { container } = render(<BodyDiagram pickedZone={null} onPick={() => {}} />)
      fireEvent.mouseEnter(screen.getAllByRole('button', { name: 'Select Knee' })[0])
      expect(container.querySelector('p')).toHaveTextContent('Knee')
      expect(container.querySelector('p').className).toMatch(/text-orange/)
    } finally {
      window.matchMedia = original
    }
  })

  it('drops the fill transition under reduced motion', () => {
    const { container } = render(<BodyDiagram pickedZone={null} onPick={() => {}} />)
    expect(container.querySelector('polygon').style.transition).toBe('')
  })

  it('switches views with a Front/Back tab control', () => {
    render(<BodyDiagram pickedZone={null} onPick={() => {}} />)
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Front', 'Back'])
    expect(screen.queryByRole('button', { name: 'Select Back of the elbow' })).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: 'Back' }))
    expect(screen.getAllByRole('button', { name: 'Select Back of the elbow' }).length).toBeGreaterThan(0)
  })
})
