import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import RouteTransition, { routeDirection, SLIDE, FADE } from './RouteTransition'
import { TIMING } from '../../lib/motion'

describe('routeDirection', () => {
  it('is 1 going later in the nav, -1 going earlier, 1 for unknown keys', () => {
    expect(routeDirection('home', 'coach')).toBe(1)
    expect(routeDirection('coach', 'home')).toBe(-1)
    expect(routeDirection('home', 'settings')).toBe(1)
  })
})

describe('RouteTransition', () => {
  it('renders its children', () => {
    render(<RouteTransition routeKey="home"><p>page</p></RouteTransition>)
    expect(screen.getByText('page')).toBeInTheDocument()
  })
})

describe('exit timing', () => {
  it('slide and fade exits carry TIMING.exit so tab changes are not slowed', () => {
    expect(SLIDE.exit(1).transition).toBe(TIMING.exit)
    expect(FADE.exit.transition).toBe(TIMING.exit)
  })
})
