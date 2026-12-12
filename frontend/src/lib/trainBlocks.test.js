import { describe, it, expect } from 'vitest'
import { blocksFor } from './trainBlocks'

const session = {
  warm_up: ['a', 'b', 'c', 'd'],
  main: [{ exercise: 'Hangs', sets: 4, reps: '3' }],
  cool_down: ['x'],
}

describe('blocksFor', () => {
  it('returns warm-up, main, cool-down in order', () => {
    const b = blocksFor(session)
    expect(b.map((x) => x.kind)).toEqual(['warm-up', 'main', 'cool-down'])
    expect(b.map((x) => x.title)).toEqual(['Warm-up', 'Hangs', 'Cool-down'])
  })
  it('omits warm-up when missing or empty', () => {
    expect(blocksFor({ ...session, warm_up: undefined })[0].kind).toBe('main')
    expect(blocksFor({ ...session, warm_up: [] })[0].kind).toBe('main')
  })
  it('falls back from exercise to name to Exercise {i}', () => {
    const b = blocksFor({ main: [{ exercise: 'A' }, { name: 'B' }, {}] })
    expect(b.map((x) => x.title)).toEqual(['A', 'B', 'Exercise 3'])
  })
  it('formats measures', () => {
    const b = blocksFor({ main: [
      { sets: 4, reps: '3' },
      { sets: 6, reps: '4 min on / 4 min off' },
      { reps: '5' },
    ] })
    expect(b.map((x) => x.measure)).toEqual(['4 × 3', '6 sets', null])
  })
  it('uses singular for one set', () => {
    expect(blocksFor({ main: [{ sets: 1, reps: '4 min on / 4 min off' }] })[0].measure).toBe('1 set')
  })
  it('counts warm-up steps', () => {
    expect(blocksFor(session)[0].measure).toBe('4 steps')
  })
  it('has stable keys', () => {
    expect(blocksFor(session).map((x) => x.key)).toEqual(['warm-up', 'main-0', 'cool-down'])
    expect(blocksFor(session).map((x) => x.key)).toEqual(blocksFor(session).map((x) => x.key))
  })
  it('returns [] for a null session', () => {
    expect(blocksFor(null)).toEqual([])
  })
})
