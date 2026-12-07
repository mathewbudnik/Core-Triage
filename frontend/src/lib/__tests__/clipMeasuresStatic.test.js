import { describe, it, expect } from 'vitest'
import { LM } from '../posePrimitives.js'
import { segmentLimbs } from '../moveSegmenter.js'
import {
  computeStaticMeasures, computeStillness, makeArmOpenAt,
} from '../clipMeasuresStatic.js'

const lmArray = (over = {}) => {
  const a = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }))
  a[LM.LEFT_SHOULDER] = { x: 0.45, y: 0.3, visibility: 1 }
  a[LM.RIGHT_SHOULDER] = { x: 0.55, y: 0.3, visibility: 1 }
  a[LM.LEFT_HIP] = { x: 0.46, y: 0.5, visibility: 1 }
  a[LM.RIGHT_HIP] = { x: 0.54, y: 0.5, visibility: 1 }
  a[LM.LEFT_WRIST] = { x: 0.4, y: 0.1, visibility: 1 }
  a[LM.RIGHT_WRIST] = { x: 0.6, y: 0.2, visibility: 1 }
  a[LM.LEFT_ANKLE] = { x: 0.4, y: 0.9, visibility: 1 }
  a[LM.RIGHT_ANKLE] = { x: 0.6, y: 0.9, visibility: 1 }
  for (const [k, v] of Object.entries(over)) a[k] = v
  return a
}

// World arm: shoulder at origin, hip below, elbow out, wrist at given elbow angle.
const worldArm = (elbowDeg, shoulderDeg = 150) => {
  const w = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 }))
  const rad = (d) => d * Math.PI / 180
  for (const [S, E, W, H] of [
    [LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST, LM.LEFT_HIP],
    [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST, LM.RIGHT_HIP],
  ]) {
    w[S] = { x: 0, y: 0, z: 0 }
    w[H] = { x: 0, y: 1, z: 0 }
    // elbow at distance 1 from shoulder, angle shoulderDeg from hip direction
    w[E] = { x: Math.sin(rad(shoulderDeg)), y: Math.cos(rad(shoulderDeg)), z: 0 }
    // wrist: angle elbowDeg at elbow between shoulder and wrist
    const toS = Math.atan2(w[S].y - w[E].y, w[S].x - w[E].x)
    const a = toS + rad(elbowDeg)
    w[W] = { x: w[E].x + Math.cos(a), y: w[E].y + Math.sin(a), z: 0 }
  }
  return w
}

const emptyTrack = () => ({ settles: [], moves: [], adjustments: [], motion: [], coverage: 1 })
const mkSeg = (over = {}) => ({
  torso: 0.2,
  limbs: {
    leftHand: emptyTrack(), rightHand: emptyTrack(),
    leftFoot: emptyTrack(), rightFoot: emptyTrack(), ...over,
  },
})
const footMove = { limb: 'leftFoot', leaveMs: 400, settleMs: 2600, distance: 1 }

const build = (fn, from = 0, to = 3000, step = 33) => {
  const cache = new Map(), world = new Map()
  for (let t = from; t <= to; t += step) {
    const { lm, w } = fn(t)
    cache.set(t, lm); world.set(t, w)
  }
  return { cache, world }
}

describe('M1 arm open', () => {
  it('all open gives openShare 1', () => {
    const { cache, world } = build(() => ({ lm: lmArray(), w: worldArm(170) }))
    const seg = mkSeg({ leftFoot: { ...emptyTrack(), moves: [footMove] } })
    const r = computeStaticMeasures({ cache, worldCache: world, seg, scale: null, context: {}, trackingOk: false })
    expect(r.armOpen.openShare).toBe(1)
    expect(r.armOpen.longestBelow).toBeNull()
    expect(r.armOpen.phases).toEqual(['feet'])
  })

  it('half bent gives about 0.5 and covers the bent half', () => {
    const { cache, world } = build((t) => ({ lm: lmArray(), w: worldArm(t < 1500 ? 100 : 170) }))
    const seg = mkSeg({ leftFoot: { ...emptyTrack(), moves: [footMove] } })
    const r = computeStaticMeasures({ cache, worldCache: world, seg, scale: null, context: {}, trackingOk: true })
    expect(r.armOpen.openShare).toBeGreaterThan(0.4)
    expect(r.armOpen.openShare).toBeLessThan(0.6)
    expect(r.armOpen.longestBelow.startMs).toBeLessThan(600)
    expect(r.armOpen.longestBelow.endMs).toBeGreaterThan(1400)
    expect(r.armOpen.longestBelow.endMs).toBeLessThan(1500)
    expect(r.armOpen.phases).toEqual(['feet', 'grip'])
  })

  it('uses the only visible wrist', () => {
    const only = { [LM.LEFT_WRIST]: { x: 0.4, y: 0.1, visibility: 0.1 } }
    const { cache, world } = build(() => ({ lm: lmArray(only), w: worldArm(100) }))
    const seg = mkSeg({ leftFoot: { ...emptyTrack(), moves: [footMove] } })
    const r = computeStaticMeasures({ cache, worldCache: world, seg, scale: null, context: {}, trackingOk: false })
    expect(r.armOpen.openShare).toBe(0)
    const none = { ...only, [LM.RIGHT_WRIST]: { x: 0.6, y: 0.2, visibility: 0.1 } }
    const c2 = build(() => ({ lm: lmArray(none), w: worldArm(100) }))
    expect(computeStaticMeasures({ cache: c2.cache, worldCache: c2.world, seg, scale: null, context: {}, trackingOk: false }).armOpen).toBeNull()
  })

  it('checks the grip window after a hand move when trackingOk', () => {
    // bent only 2650-3150, just after a hand move settles at 2650
    const { cache, world } = build((t) => ({ lm: lmArray(), w: worldArm(t >= 2650 && t <= 3150 ? 100 : 170) }), 0, 3500)
    const seg = mkSeg({
      leftHand: { ...emptyTrack(), moves: [{ limb: 'leftHand', leaveMs: 2000, settleMs: 2650, distance: 1 }] },
      leftFoot: { ...emptyTrack(), moves: [footMove] },
    })
    const on = computeStaticMeasures({ cache, worldCache: world, seg, scale: null, context: {}, trackingOk: true }).armOpen
    const off = computeStaticMeasures({ cache, worldCache: world, seg, scale: null, context: {}, trackingOk: false }).armOpen
    expect(off.openShare).toBe(1)
    expect(on.openShare).toBeLessThan(0.85)
    expect(on.longestBelow.startMs).toBeGreaterThanOrEqual(2650)
  })

  it('is null with under 2 s of checked time', () => {
    const { cache, world } = build(() => ({ lm: lmArray(), w: worldArm(170) }))
    const short = { limb: 'leftFoot', leaveMs: 1000, settleMs: 2000, distance: 1 }
    const seg = mkSeg({ leftFoot: { ...emptyTrack(), moves: [short] } })
    const r = computeStaticMeasures({ cache, worldCache: world, seg, scale: null, context: {}, trackingOk: false })
    expect(r.armOpen).toBeNull()
  })

  it('makeArmOpenAt can judge a given side', () => {
    // Left wrist is higher, so by default the left arm (bent) is judged.
    const w = worldArm(100)
    const open = worldArm(170)
    for (const k of [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST, LM.RIGHT_HIP]) w[k] = open[k]
    const { cache, world } = build(() => ({ lm: lmArray(), w }))
    const at = makeArmOpenAt({ cache, worldCache: world })
    expect(at(0, 3000)).toBe(0)
    expect(at(0, 3000, 'right')).toBe(1)
    expect(at(0, 3000, 'left')).toBe(0)
  })

  it('empty worldCache gives null', () => {
    const { cache } = build(() => ({ lm: lmArray(), w: null }))
    const seg = mkSeg({ leftFoot: { ...emptyTrack(), moves: [footMove] } })
    const r = computeStaticMeasures({ cache, worldCache: new Map(), seg, scale: null, context: {}, trackingOk: false })
    expect(r.armOpen).toBeNull()
  })

  it('makeArmOpenAt returns share in a window and null with no frames', () => {
    const { cache, world } = build((t) => ({ lm: lmArray(), w: worldArm(t < 1500 ? 100 : 170) }))
    const at = makeArmOpenAt({ cache, worldCache: world })
    expect(at(0, 1400)).toBe(0)
    expect(at(1600, 3000)).toBe(1)
    expect(at(50000, 60000)).toBeNull()
  })
})

describe('M2 stillness', () => {
  const seg = { torso: 0.2 }
  const hipAt = (x) => lmArray({
    [LM.LEFT_HIP]: { x: x - 0.04, y: 0.5, visibility: 1 },
    [LM.RIGHT_HIP]: { x: x + 0.04, y: 0.5, visibility: 1 },
  })

  it('a 4 s still stretch gives one long pause', () => {
    const { cache } = build(() => ({ lm: lmArray(), w: null }), 0, 4000)
    const r = computeStillness(cache, seg)
    expect(r.longPauses).toHaveLength(1)
    expect(r.stillShare).toBeGreaterThan(0.95)
  })

  it('a moving hip gives no pause', () => {
    const { cache } = build((t) => ({ lm: hipAt(0.5 + t / 5000), w: null }), 0, 4000)
    const r = computeStillness(cache, seg)
    expect(r.longPauses).toEqual([])
    expect(r.stillMs).toBe(0)
  })

  it('scales the hip speed by torso length', () => {
    // 0.02 units/s: 0.1 torso/s for a 0.2 torso (still), 1 torso/s for a 0.02 torso (moving)
    const { cache } = build((t) => ({ lm: hipAt(0.5 + t / 50000), w: null }), 0, 2000)
    expect(computeStillness(cache, { torso: 0.2 }).stillShare).toBeGreaterThan(0.95)
    expect(computeStillness(cache, { torso: 0.02 }).stillShare).toBe(0)
  })

  it('uses the aspect ratio for horizontal hip speed', () => {
    // 0.1 x-units/s: 0.5 torso/s at aspect 1 (moving), 0.05 torso/s at aspect 0.1 (still)
    const { cache } = build((t) => ({ lm: hipAt(0.5 + t / 10000), w: null }), 0, 2000)
    expect(computeStillness(cache, { torso: 0.2, aspect: 1 }).stillShare).toBe(0)
    expect(computeStillness(cache, { torso: 0.2, aspect: 0.1 }).stillShare).toBeGreaterThan(0.95)
  })

  it('divides by tracked time, not the span with gaps', () => {
    const a = build(() => ({ lm: lmArray(), w: null }), 0, 2000)
    const b = build(() => ({ lm: lmArray(), w: null }), 5000, 7000)
    const cache = new Map([...a.cache, ...b.cache])
    const r = computeStillness(cache, seg)
    expect(r.stillShare).toBeGreaterThan(0.95)
  })

  it('gives a null share with no torso length', () => {
    const { cache } = build(() => ({ lm: lmArray(), w: null }), 0, 2000)
    const r = computeStillness(cache, { torso: 0 })
    expect(r).toEqual({ stillShare: null, stillMs: 0, longPauses: [] })
  })
})

describe('M3 feet', () => {
  const span = (startMs, endMs) => ({ startMs, endMs, x: 0, y: 0, brokeByGap: false })
  it('counts only feet with settles', () => {
    const seg = mkSeg({
      leftFoot: { ...emptyTrack(), settles: [span(0, 500), span(1000, 1500)], adjustments: [1000] },
    })
    const { cache } = build(() => ({ lm: lmArray(), w: null }), 0, 100)
    const r = computeStaticMeasures({ cache, worldCache: new Map(), seg, scale: null, context: {}, trackingOk: false })
    expect(r.feet.trackedFeet).toEqual(['leftFoot'])
    expect(r.feet.placements).toBe(1)
    expect(r.feet.adjustmentsPerPlacement).toBe(1)
    expect(r.feet.worst).toEqual({ ts: 0, adjustments: 1 })
  })

  it('adjustments do not count as placements', () => {
    const seg = mkSeg({
      leftFoot: {
        ...emptyTrack(),
        settles: [span(0, 500), span(600, 900), span(1000, 1300), span(2000, 2500)],
        adjustments: [600, 1000],
        moves: [{ limb: 'leftFoot', leaveMs: 1300, settleMs: 2000, distance: 1 }],
      },
    })
    const { cache } = build(() => ({ lm: lmArray(), w: null }), 0, 100)
    const r = computeStaticMeasures({ cache, worldCache: new Map(), seg, scale: null, context: {}, trackingOk: false })
    expect(r.feet.placements).toBe(2)
    expect(r.feet.adjustmentsPerPlacement).toBe(1)
    expect(r.feet.worst).toEqual({ ts: 0, adjustments: 2 })
  })

  it('no placements gives nulls', () => {
    const { cache } = build(() => ({ lm: lmArray(), w: null }), 0, 100)
    const r = computeStaticMeasures({ cache, worldCache: new Map(), seg: mkSeg(), scale: null, context: {}, trackingOk: false })
    expect(r.feet).toEqual({ placements: 0, adjustmentsPerPlacement: null, worst: null, trackedFeet: [] })
  })
})

describe('M4 hips over feet', () => {
  const scale = { shoulderWidth: 0.1, torsoLength: 0.2 }
  const run = (context, over, to = 3000) => {
    const { cache } = build(() => ({ lm: lmArray(over), w: null }), 0, to)
    return computeStaticMeasures({ cache, worldCache: new Map(), seg: mkSeg(), scale, context, trackingOk: false }).hipsOverFeet
  }
  it('centred hip on vertical gives 1', () => {
    expect(run({ wallAngle: 'vertical' }).insideShare).toBe(1)
  })
  it('is null with under 2 s of checked still time', () => {
    expect(run({ wallAngle: 'vertical' }, {}, 1500)).toBeNull()
  })
  it('slab gives null', () => {
    expect(run({ wallAngle: 'slab' })).toBeNull()
  })
  it('one foot invisible gives null', () => {
    expect(run({ wallAngle: 'vertical' }, { [LM.RIGHT_ANKLE]: { x: 0.6, y: 0.9, visibility: 0.1 } })).toBeNull()
  })
})

describe('M3 with the real segmenter', () => {
  it('a foot always at visibility 0.1 is not tracked', () => {
    const { cache } = build(() => ({
      lm: lmArray({ [LM.RIGHT_FOOT_INDEX]: { x: 0.6, y: 0.95, visibility: 0.1 }, [LM.LEFT_FOOT_INDEX]: { x: 0.4, y: 0.95, visibility: 1 } }),
      w: null,
    }), 0, 2000)
    const seg = segmentLimbs(cache)
    const r = computeStaticMeasures({ cache, worldCache: new Map(), seg, scale: null, context: {}, trackingOk: false })
    expect(r.feet.trackedFeet).toEqual(['leftFoot'])
  })
})
