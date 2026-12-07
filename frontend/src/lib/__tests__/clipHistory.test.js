import { describe, it, expect, beforeEach } from 'vitest'
import { loadHistory, recordClip, clipKey, historyAverage } from '../clipHistory'

const entry = (key, wallAngle = 'vertical', still = 0.2, extra = {}) => ({
  key,
  date: '2026-12-06',
  context: { wallAngle, venue: 'gym', discipline: 'boulder', grade: 'V3', outcome: 'sent' },
  values: { armOpenShare: 0.5, stillShare: still, adjustmentsPerPlacement: 1, hipsInsideShare: 0.4, ...extra },
})
const pickStill = (e) => e.values.stillShare

describe('clipHistory', () => {
  beforeEach(() => localStorage.clear())

  it('starts empty and survives corrupt storage', () => {
    expect(loadHistory()).toEqual([])
    localStorage.setItem('coretriage:movementAnalyzer:clipHistory', '{oops')
    expect(loadHistory()).toEqual([])
  })

  it('drops non-object entries on load', () => {
    localStorage.setItem(
      'coretriage:movementAnalyzer:clipHistory',
      JSON.stringify([null, 5, 'x', [1], entry('ok')]),
    )
    expect(loadHistory().map((e) => e.key)).toEqual(['ok'])
  })

  it('builds a key from name, size and trim', () => {
    expect(clipKey({ name: 'a.mp4', size: 10, trimStartMs: 0, trimEndMs: 500 })).toBe('a.mp4|10|0|500')
  })

  it('keeps the last 30', () => {
    for (let i = 0; i < 31; i++) recordClip(entry('k' + i))
    const h = loadHistory()
    expect(h).toHaveLength(30)
    expect(h[0].key).toBe('k1')
    expect(h[29].key).toBe('k30')
  })

  it('replaces a duplicate key with the newer values and moves it last', () => {
    recordClip(entry('a', 'vertical', 0.1))
    recordClip(entry('b'))
    const next = recordClip(entry('a', 'vertical', 0.9, { feetSetShare: 0.7 }))
    expect(next).toHaveLength(2)
    expect(next.map((e) => e.key)).toEqual(['b', 'a'])
    expect(next[1].values.stillShare).toBe(0.9)
    expect(loadHistory()).toEqual(next)
  })

  it('historyAverage is null below 3 matches and the mean at 3', () => {
    let h = [entry('a', 'vertical', 0.1), entry('b', 'vertical', 0.2)]
    expect(historyAverage(h, { wallAngle: 'vertical', pick: pickStill })).toBeNull()
    h = [...h, entry('c', 'vertical', 0.6)]
    expect(historyAverage(h, { wallAngle: 'vertical', pick: pickStill })).toBeCloseTo(0.3)
  })

  it('ignores other wall angles and the excluded key', () => {
    const h = [
      entry('a', 'vertical', 0.1),
      entry('b', 'vertical', 0.2),
      entry('c', 'overhang', 0.9),
      entry('d', 'vertical', 0.6),
    ]
    expect(historyAverage(h, { wallAngle: 'vertical', pick: pickStill })).toBeCloseTo(0.3)
    expect(historyAverage(h, { wallAngle: 'vertical', excludeKey: 'd', pick: pickStill })).toBeNull()
  })

  it('skips non-finite picks and they do not count toward 3', () => {
    const h = [
      entry('a', 'vertical', 0.1),
      entry('b', 'vertical', 0.2),
      entry('c', 'vertical', 0.3, {}),
    ]
    h[2].values.stillShare = null
    expect(historyAverage(h, { wallAngle: 'vertical', pick: pickStill })).toBeNull()
  })
})
