import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { readTicks, toggleTick, tickKey } from './trainTicks'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('train ticks', () => {
  it('reads empty', () => {
    expect(readTicks(1, 0)).toEqual([])
  })
  it('toggles on then off', () => {
    expect(toggleTick(1, 0, 'warm-up')).toEqual(['warm-up'])
    expect(readTicks(1, 0)).toEqual(['warm-up'])
    expect(toggleTick(1, 0, 'warm-up')).toEqual([])
    expect(readTicks(1, 0)).toEqual([])
  })
  it('keeps plans independent', () => {
    toggleTick(1, 0, 'main-0')
    expect(readTicks(2, 0)).toEqual([])
  })
  it('uses the documented key', () => {
    expect(tickKey(7, 3)).toBe('ct.train.ticks.7.3')
  })
  it('treats bad JSON as empty', () => {
    localStorage.setItem(tickKey(1, 0), '{nope')
    expect(readTicks(1, 0)).toEqual([])
  })
  it('does not throw when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied') })
    expect(readTicks(1, 0)).toEqual([])
    expect(() => toggleTick(1, 0, 'x')).not.toThrow()
  })
})
