import { describe, it, expect } from 'vitest'
import { shortDose, fullDose } from './dose'
import { EXERCISES } from '../data/exercises'

describe('shortDose', () => {
  it('formats rep rows', () => {
    expect(shortDose({ sets: 3, reps: '12 reps' })).toBe('3 × 12')
    expect(shortDose({ sets: 3, reps: '12' })).toBe('3 × 12')
  })
  it('formats hold rows', () => {
    expect(shortDose({ sets: 5, reps: '30s hold' })).toBe('5 × 30s')
    expect(shortDose({ sets: '5', reps: '30s' })).toBe('5 × 30s')
  })
  it('returns null for non-numeric sets or free-text reps', () => {
    expect(shortDose({ sets: '3 each side', reps: '15 reps' })).toBeNull()
    expect(shortDose({ sets: 'Volume by comfort', reps: 'Short sessions, progressive intensity' })).toBeNull()
    expect(shortDose({})).toBeNull()
    expect(shortDose(null)).toBeNull()
  })
  it('handles every real phase 2 row, with some short doses and some none', () => {
    const outs = []
    for (const [region, phases] of Object.entries(EXERCISES)) {
      for (const ex of phases[2] || []) {
        const out = shortDose(ex)
        expect(out === null || typeof out === 'string', `${region} ${ex.name}`).toBe(true)
        outs.push(out)
      }
    }
    expect(outs.some((o) => o !== null)).toBe(true)
    expect(outs.some((o) => o === null)).toBe(true)
  })
})

describe('fullDose', () => {
  it('includes frequency when present', () => {
    expect(fullDose({ sets: '3', reps: '30s hold', frequency: '2–3× daily' }))
      .toBe('3 sets of 30s hold, 2–3× daily')
  })
  it('omits frequency when absent', () => {
    expect(fullDose({ sets: 3, reps: '12 reps' })).toBe('3 sets of 12 reps')
  })
})
