import { describe, it, expect } from 'vitest'
import { PAGE, PAGE_TRANSITION, SPRING, TIMING, stagger, HOVER_LIFT, HOVER_GROW } from './motion'

describe('motion tokens', () => {
  it('staggers by 60ms and caps at six steps', () => {
    expect(stagger(10).transition.delay).toBeCloseTo(0.36)
    expect(stagger(0).transition.delay).toBe(0)
  })
  it('page enter slides from the side you came from, without blur', () => {
    expect(PAGE.enter(1).x).toBe(24)
    expect(PAGE.enter(-1).x).toBe(-24)
    expect(PAGE.enter(1)).not.toHaveProperty('filter')
    expect(PAGE.exit(1)).not.toHaveProperty('filter')
    expect(PAGE_TRANSITION).toBe(TIMING.standard)
  })
  it('keeps the existing fill timing and adds ring and settle', () => {
    expect(SPRING.settle.bounce).toBe(0.18)
    expect(TIMING.ring.duration).toBe(1.5)
    expect(TIMING.fill.duration).toBe(0.5)
  })
  it('hover helpers lift 2px and grow 3%', () => {
    expect(HOVER_LIFT.whileHover.y).toBe(-2)
    expect(HOVER_GROW.whileHover.scale).toBe(1.03)
    expect(HOVER_GROW.whileTap.scale).toBe(0.97)
  })
})
