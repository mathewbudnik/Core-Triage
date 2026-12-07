import { describe, it, expect } from 'vitest'
import { segmentLimbs, assessTracking } from '../moveSegmenter.js'
import { computeStaticMeasures } from '../clipMeasuresStatic.js'
import fixture from './fixtures/img8172-window.json'

// Real pose data from IMG_8172 (board, overhang, filmed from behind, fell at
// 0:51), exported from the analyzer at 0:30 to 0:40. Pins what the measures
// do on footage where hand tracking is weak but feet are trackable.
const toPoints = (rows, keys) => rows.map((r) => Object.fromEntries(r.map((v, i) => [keys[i], v])))
const cache = new Map(fixture.frames.map(([t, lm]) => [t, toPoints(lm, ['x', 'y', 'visibility'])]))
const worldCache = new Map(fixture.world.map(([t, w]) => [t, toPoints(w, ['x', 'y', 'z'])]))
const context = { venue: 'board', wallAngle: 'overhang', outcome: 'fell', fallTimeMs: 51000 }

describe('IMG_8172 real-clip window', () => {
  const seg = segmentLimbs(cache, { aspect: fixture.meta.aspectRatio })

  it('finds at least one foot move', () => {
    const footMoves = seg.limbs.leftFoot.moves.length + seg.limbs.rightFoot.moves.length
    expect(footMoves).toBeGreaterThanOrEqual(1)
  })

  it('gives stillness and feet numbers without hand tracking', () => {
    const m = computeStaticMeasures({ cache, worldCache, seg, scale: null, context, trackingOk: false })
    expect(m.stillness).not.toBeNull()
    // Active climbing: body-scaled stillness reads about 39% here (it was 78%
    // with the old unscaled threshold).
    expect(m.stillness.stillShare).toBeGreaterThan(0.3)
    expect(m.stillness.stillShare).toBeLessThan(0.5)
    expect(m.feet).not.toBeNull()
    expect(m.feet.placements).toBeGreaterThan(0)
  })

  it('fails the tracking gate over the full clip (pose lost before the fall)', () => {
    const full = fixture.meta.fullClip
    const keysOnly = new Map(full.keys.map((t) => [t, null]))
    const noHands = { limbs: { leftHand: { moves: [] }, rightHand: { moves: [] } } }
    const t = assessTracking({
      cache: keysOnly, seg: noHands,
      windowStartMs: full.windowStartMs, windowEndMs: full.windowEndMs,
      fallTimeMs: full.fallTimeMs, stillMs: 0,
    })
    expect(t.ok).toBe(false)
    expect(t.reason).toBe(full.tracking.reason)
  })
})
