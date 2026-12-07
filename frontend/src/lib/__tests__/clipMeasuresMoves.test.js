import { describe, it, expect } from 'vitest'
import { computeMoveMeasures } from '../clipMeasuresMoves.js'

const track = (moves = [], motion = []) => ({ moves, motion, settles: [], adjustments: [], coverage: 1 })
const hm = (limb, leaveMs, settleMs) => ({ limb, leaveMs, settleMs, distance: 1 })
const fm = (limb, leaveMs, settleMs) => ({ limb, leaveMs, settleMs, distance: 1 })
const mkSeg = ({ lh = [], rh = [], lf = [], rf = [], lhMotion = [], rhMotion = [], lfMotion = [], rfMotion = [] }) => ({
  torso: 0.2,
  limbs: {
    leftHand: track(lh, lhMotion), rightHand: track(rh, rhMotion),
    leftFoot: track(lf, lfMotion), rightFoot: track(rf, rfMotion),
  },
})
const ok = { ok: true, reason: null }
const nulls = { feetSetBeforeReach: null, supportingHand: null, fallMove: null }

describe('computeMoveMeasures', () => {
  it('returns all nulls when tracking is not ok', () => {
    const seg = mkSeg({ lh: [hm('leftHand', 1000, 1500)] })
    expect(computeMoveMeasures({ seg, tracking: { ok: false, reason: 'rate' }, context: {}, armOpenAt: () => 1 })).toEqual(nulls)
  })

  it('counts feet set and reports last foot', () => {
    const seg = mkSeg({
      lh: [hm('leftHand', 1000, 1500)],
      rh: [hm('rightHand', 3000, 3600)],
      rf: [fm('rightFoot', 2000, 2400)],
      lfMotion: [{ startMs: 3200, endMs: 3400 }],
    })
    const r = computeMoveMeasures({ seg, tracking: ok, context: {}, armOpenAt: () => null })
    expect(r.feetSetBeforeReach.reaches).toBe(2)
    expect(r.feetSetBeforeReach.feetSet).toBe(1)
    expect(r.feetSetBeforeReach.reachList[0]).toEqual({ leaveMs: 1000, feetSet: true, lastFoot: null })
    expect(r.feetSetBeforeReach.reachList[1]).toEqual({ leaveMs: 3000, feetSet: false, lastFoot: 'right' })
  })

  it('counts a reach where the other hand moves over one second', () => {
    const seg = mkSeg({
      lh: [hm('leftHand', 1000, 2500)],
      rh: [hm('rightHand', 4000, 4500)],
      rhMotion: [{ startMs: 1100, endMs: 2300 }, { startMs: 4000, endMs: 4100 }],
    })
    const r = computeMoveMeasures({ seg, tracking: ok, context: {}, armOpenAt: () => null })
    expect(r.supportingHand.reaches).toBe(2)
    expect(r.supportingHand.overOneSecond).toBe(1)
    expect(r.supportingHand.supportMovingMs).toEqual([1200, 0])
    expect(r.supportingHand.reachDurationsMs).toEqual([1500, 500])
  })

  it('finds the fall move and averages the other reaches', () => {
    const seg = mkSeg({
      lh: [hm('leftHand', 1000, 1500), hm('leftHand', 4200, 4800)],
      rh: [hm('rightHand', 2500, 3000)],
      rhMotion: [{ startMs: 1000, endMs: 1400 }],
      lhMotion: [{ startMs: 2600, endMs: 2800 }],
      rfMotion: [{ startMs: 4300, endMs: 4400 }],
    })
    const armOpenAt = (s) => (s === 4200 ? 0.5 : s === 1000 ? 0.2 : 0.4)
    const r = computeMoveMeasures({ seg, tracking: ok, context: { outcome: 'fell', fallTimeMs: 5000 }, armOpenAt })
    expect(r.fallMove.leaveMs).toBe(4200)
    expect(r.fallMove.supportMovingMs).toBe(0)
    expect(r.fallMove.feetSet).toBe(false)
    expect(r.fallMove.armOpenShare).toBe(0.5)
    expect(r.fallMove.average.supportMovingMs).toBeCloseTo(300)
    expect(r.fallMove.average.feetSetShare).toBe(1)
    expect(r.fallMove.average.armOpenShare).toBeCloseTo(0.3)
  })

  it('has no fall move when no hand move is within 3 s of the fall', () => {
    const seg = mkSeg({ lh: [hm('leftHand', 1000, 1500)] })
    const r = computeMoveMeasures({ seg, tracking: ok, context: { outcome: 'fell', fallTimeMs: 5000 }, armOpenAt: () => null })
    expect(r.fallMove).toBeNull()
  })

  it('has no fall move on a gap or when not fallen', () => {
    const seg = mkSeg({ lh: [hm('leftHand', 4200, 4800)] })
    const ctx = { outcome: 'fell', fallTimeMs: 5000 }
    expect(computeMoveMeasures({ seg, tracking: { ok: true, reason: 'gap' }, context: ctx, armOpenAt: () => null }).fallMove).toBeNull()
    expect(computeMoveMeasures({ seg, tracking: ok, context: { outcome: 'sent' }, armOpenAt: () => null }).fallMove).toBeNull()
  })

  it('does not choose a hand move that starts after the fall', () => {
    const seg = mkSeg({ lh: [hm('leftHand', 3000, 3500)], rh: [hm('rightHand', 5200, 5600)] })
    const r = computeMoveMeasures({ seg, tracking: ok, context: { outcome: 'fell', fallTimeMs: 5000 }, armOpenAt: () => null })
    expect(r.fallMove.leaveMs).toBe(3000)
  })

  it('does not choose a hand move that has not settled by the fall', () => {
    const seg = mkSeg({ lh: [hm('leftHand', 3000, 3500)], rh: [hm('rightHand', 4500, 5300)] })
    const r = computeMoveMeasures({ seg, tracking: ok, context: { outcome: 'fell', fallTimeMs: 5000 }, armOpenAt: () => null })
    expect(r.fallMove.leaveMs).toBe(3000)
  })

  it('takes a move leaving exactly 3 s before the fall, not one just earlier', () => {
    const at = (leaveMs) => computeMoveMeasures({
      seg: mkSeg({ lh: [hm('leftHand', leaveMs, leaveMs + 400)] }),
      tracking: ok, context: { outcome: 'fell', fallTimeMs: 5000 }, armOpenAt: () => null,
    }).fallMove
    expect(at(2000).leaveMs).toBe(2000)
    expect(at(1999)).toBeNull()
  })

  it('judges the supporting arm, not the reaching one', () => {
    const seg = mkSeg({ lh: [hm('leftHand', 1000, 1500), hm('leftHand', 4200, 4800)], rh: [hm('rightHand', 2500, 3000)] })
    const calls = []
    const armOpenAt = (s, e, side) => { calls.push([s, side]); return side === 'right' ? 0.9 : 0.1 }
    const r = computeMoveMeasures({ seg, tracking: ok, context: { outcome: 'fell', fallTimeMs: 5000 }, armOpenAt })
    expect(r.fallMove.armOpenShare).toBe(0.9)
    // other reaches: left hand reach (support right, 0.9) and right hand reach (support left, 0.1)
    expect(r.fallMove.average.armOpenShare).toBeCloseTo(0.5)
    expect(calls).toContainEqual([4200, 'right'])
    expect(calls).toContainEqual([2500, 'left'])
  })

  it('averages are null with no other reaches', () => {
    const seg = mkSeg({ lh: [hm('leftHand', 4200, 4800)] })
    const r = computeMoveMeasures({ seg, tracking: ok, context: { outcome: 'fell', fallTimeMs: 5000 }, armOpenAt: () => null })
    expect(r.fallMove.average).toEqual({ supportMovingMs: null, feetSetShare: null, armOpenShare: null })
    expect(r.fallMove.armOpenShare).toBeNull()
  })
})
