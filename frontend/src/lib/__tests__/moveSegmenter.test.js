import { describe, it, expect } from 'vitest'
import { segmentLimbs, handMoves, isMoving, assessTracking } from '../moveSegmenter.js'
import { LM } from '../posePrimitives.js'

// Torso is 0.2 height units (shoulders y=0.3, hips y=0.5), aspect 1.
const TORSO = 0.2
const STEP = 33

function frame(overrides = {}) {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }))
  lm[LM.LEFT_SHOULDER] = { x: 0.45, y: 0.3, z: 0, visibility: 1 }
  lm[LM.RIGHT_SHOULDER] = { x: 0.55, y: 0.3, z: 0, visibility: 1 }
  lm[LM.LEFT_HIP] = { x: 0.46, y: 0.5, z: 0, visibility: 1 }
  lm[LM.RIGHT_HIP] = { x: 0.54, y: 0.5, z: 0, visibility: 1 }
  for (const [i, p] of Object.entries(overrides)) lm[i] = { x: p.x, y: p.y, z: 0, visibility: 1 }
  return lm
}

// posFn(ms) -> {x, y} for the given landmark index
function buildCache({ endMs, idx = LM.LEFT_WRIST, posFn, skip = () => false, step = STEP }) {
  const cache = new Map()
  for (let ms = 0; ms <= endMs; ms += step) {
    if (skip(ms)) continue
    cache.set(ms, frame({ [idx]: posFn(ms) }))
  }
  return cache
}

describe('segmentLimbs', () => {
  it('finds one move for hold, 0.6 torso travel over 300 ms, hold', () => {
    const cache = buildCache({
      endMs: 2300,
      posFn: (ms) => {
        const t = Math.min(Math.max((ms - 1000) / 300, 0), 1)
        return { x: 0.3 + t * 0.6 * TORSO, y: 0.4 }
      },
    })
    const seg = segmentLimbs(cache, { aspect: 1 })
    expect(seg.torso).toBeCloseTo(TORSO, 3)
    const { moves } = seg.limbs.leftHand
    expect(moves).toHaveLength(1)
    expect(moves[0].limb).toBe('leftHand')
    expect(Math.abs(moves[0].leaveMs - 1000)).toBeLessThan(150)
    expect(Math.abs(moves[0].settleMs - 1300)).toBeLessThan(150)
    expect(moves[0].distance).toBeCloseTo(0.6, 1)
    expect(handMoves(seg)).toHaveLength(1)
  })

  it('counts a 0.1 torso re-settle of a toe as an adjustment, not a move', () => {
    const cache = buildCache({
      endMs: 2300,
      idx: LM.LEFT_FOOT_INDEX,
      // lifts out 0.5 torso and plants 0.1 torso from where it started
      posFn: (ms) => {
        const out = Math.min(Math.max((ms - 1000) / 150, 0), 1)
        const back = Math.min(Math.max((ms - 1150) / 150, 0), 1)
        return { x: 0.4 + (out * 0.5 - back * 0.4) * TORSO, y: 0.8 }
      },
    })
    const { leftFoot } = segmentLimbs(cache, { aspect: 1 }).limbs
    expect(leftFoot.moves).toHaveLength(0)
    expect(leftFoot.adjustments).toHaveLength(1)
  })

  it('ignores +-0.02 torso jitter', () => {
    const cache = buildCache({
      endMs: 3000,
      posFn: (ms) => {
        const j = (Math.sin(ms * 0.37) + Math.cos(ms * 0.11)) / 2 * 0.02 * TORSO
        return { x: 0.3 + j, y: 0.4 - j }
      },
    })
    const { leftHand } = segmentLimbs(cache, { aspect: 1 }).limbs
    expect(leftHand.moves).toHaveLength(0)
  })

  it('does not create a move across a 600 ms frame gap mid-hold', () => {
    const cache = buildCache({
      endMs: 3000,
      posFn: () => ({ x: 0.3, y: 0.4 }),
      skip: (ms) => ms > 1200 && ms < 1800,
    })
    const { leftHand } = segmentLimbs(cache, { aspect: 1 }).limbs
    expect(leftHand.moves).toHaveLength(0)
    expect(leftHand.settles.length).toBeGreaterThanOrEqual(2)
  })

  it('reports coverage per limb', () => {
    const cache = buildCache({ endMs: 1000, posFn: () => ({ x: 0.3, y: 0.4 }) })
    const seg = segmentLimbs(cache, { aspect: 1 })
    expect(seg.limbs.leftHand.coverage).toBeCloseTo(1, 2)
  })
})

describe('isMoving', () => {
  it('is true only between settles of a move', () => {
    const cache = buildCache({
      endMs: 2300,
      posFn: (ms) => {
        const t = Math.min(Math.max((ms - 1000) / 300, 0), 1)
        return { x: 0.3 + t * 0.6 * TORSO, y: 0.4 }
      },
    })
    const track = segmentLimbs(cache, { aspect: 1 }).limbs.leftHand
    expect(isMoving(track, 500)).toBe(false)
    expect(isMoving(track, 1150)).toBe(true)
    expect(isMoving(track, 2000)).toBe(false)
  })
})

describe('isMoving: observed and not settled', () => {
  const fastPath = (idx, fn) => buildCache({ endMs: 2600, idx, posFn: fn })
  const ramp = (ms, a, b) => Math.min(Math.max((ms - a) / (b - a), 0), 1)

  it('is true between the spans of a 0.1 torso foot adjustment', () => {
    const cache = fastPath(LM.LEFT_FOOT_INDEX, (ms) => ({
      x: 0.4 + (ramp(ms, 1000, 1150) * 0.5 - ramp(ms, 1150, 1300) * 0.4) * TORSO, y: 0.8,
    }))
    const t = segmentLimbs(cache, { aspect: 1 }).limbs.leftFoot
    expect(t.adjustments).toHaveLength(1)
    expect(isMoving(t, 1150)).toBe(true)
    expect(isMoving(t, 500)).toBe(false)
    expect(isMoving(t, 2000)).toBe(false)
  })

  it('is true for a lift-and-replace at the same spot', () => {
    const cache = fastPath(LM.LEFT_FOOT_INDEX, (ms) => ({
      x: 0.4 + (ramp(ms, 1000, 1150) * 0.5 - ramp(ms, 1150, 1300) * 0.5) * TORSO, y: 0.8,
    }))
    const t = segmentLimbs(cache, { aspect: 1 }).limbs.leftFoot
    expect(t.moves).toHaveLength(0)
    expect(t.adjustments).toHaveLength(0)
    expect(isMoving(t, 1150)).toBe(true)
  })

  it('is false inside a 600 ms gap in a hold', () => {
    const cache = buildCache({
      endMs: 3000, posFn: () => ({ x: 0.3, y: 0.4 }),
      skip: (ms) => ms > 1200 && ms < 1800,
    })
    const t = segmentLimbs(cache, { aspect: 1 }).limbs.leftHand
    expect(isMoving(t, 1500)).toBe(false)
  })

  it('is true for a limb that never settles', () => {
    const cache = buildCache({
      endMs: 2000, posFn: (ms) => ({ x: 0.2 + ms * 0.0003, y: 0.4 }),
    })
    const t = segmentLimbs(cache, { aspect: 1 }).limbs.leftHand
    expect(t.settles).toHaveLength(0)
    expect(isMoving(t, 1000)).toBe(true)
  })
})

describe('assessTracking', () => {
  // moves every 2 s: hold 1.7 s, travel 0.3 s, alternating direction
  const movingPos = (ms) => {
    const k = Math.floor(ms / 2000)
    const t = Math.min(Math.max((ms - k * 2000 - 1700) / 300, 0), 1)
    const base = k * 0.6 * TORSO
    return { x: 0.3 + base + t * 0.6 * TORSO, y: 0.4 }
  }
  const run = (cache, extra = {}) => {
    const seg = segmentLimbs(cache, { aspect: 1 })
    return assessTracking({
      cache, seg, windowStartMs: 0, windowEndMs: 10000,
      fallTimeMs: 10000, stillMs: 0, ...extra,
    })
  }

  it('is ok for a clean trace with moves every 2 s', () => {
    const cache = buildCache({ endMs: 10000, posFn: movingPos })
    const r = run(cache)
    expect(r.ok).toBe(true)
    expect(r.reason).toBeNull()
    expect(r.detectionRatio).toBeGreaterThan(0.95)
  })

  it('fails on coverage when half the frames are missing', () => {
    const cache = buildCache({ endMs: 10000, posFn: movingPos, step: 66 })
    const r = run(cache)
    expect(r.ok).toBe(false)
    expect(r.reason).toBe('coverage')
    expect(r.detectionRatio).toBeCloseTo(0.5, 1)
  })

  it('fails on a 1500 ms gap ending 1 s before the fall', () => {
    const cache = buildCache({
      endMs: 10000, posFn: movingPos,
      skip: (ms) => ms > 7500 && ms < 9000,
    })
    const r = run(cache)
    expect(r.ok).toBe(false)
    expect(r.reason).toBe('gap')
    expect(r.longestGapMs).toBeGreaterThan(1400)
  })

  it('fails on gap when pose is lost right before the fall', () => {
    const cache = buildCache({ endMs: 10000, posFn: movingPos, skip: (ms) => ms > 8500 })
    const r = run(cache)
    expect(r.ok).toBe(false)
    expect(r.reason).toBe('gap')
  })

  it('counts only the part of a gap inside the 3 s lookback', () => {
    // 1122 ms gap from key 6831 to 7953: only 953 ms of it is inside 7000..10000
    const cache = buildCache({
      endMs: 10000, posFn: movingPos, skip: (ms) => ms > 6831 && ms < 7953,
    })
    expect(run(cache).reason).not.toBe('gap')
  })

  it('skips the gap check when fallTimeMs is null', () => {
    const cache = buildCache({
      endMs: 10000, posFn: movingPos,
      skip: (ms) => ms > 7500 && ms < 9000,
    })
    expect(run(cache, { fallTimeMs: null }).ok).toBe(true)
  })

  it('fails on rate when hands barely move', () => {
    const cache = buildCache({ endMs: 10000, posFn: () => ({ x: 0.3, y: 0.4 }) })
    const r = run(cache)
    expect(r.ok).toBe(false)
    expect(r.reason).toBe('rate')
  })

  it('does not count still time against the move rate', () => {
    const cache = buildCache({ endMs: 10000, posFn: () => ({ x: 0.3, y: 0.4 }) })
    expect(run(cache, { stillMs: 10000 }).ok).toBe(true)
  })
})
