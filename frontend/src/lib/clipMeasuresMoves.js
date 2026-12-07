// Per-move measures: feet set before a reach, supporting hand during a
// reach, and the fall move. Pure; only meaningful when tracking passed.
import { handMoves } from './moveSegmenter.js'

const FOOT_LOOKBACK_MS = 3000
const FALL_LOOKBACK_MS = 3000
const NULLS = { feetSetBeforeReach: null, supportingHand: null, fallMove: null }

const overlapMs = (track, from, to) =>
  track.motion.reduce((sum, m) => sum + Math.max(0, Math.min(m.endMs, to) - Math.max(m.startMs, from)), 0)

function lastFootBefore(seg, leaveMs) {
  let best = null
  for (const [side, key] of [['left', 'leftFoot'], ['right', 'rightFoot']]) {
    for (const m of seg.limbs[key].moves) {
      if (m.settleMs < leaveMs - FOOT_LOOKBACK_MS || m.settleMs > leaveMs) continue
      if (!best || m.settleMs > best.settleMs) best = { side, settleMs: m.settleMs }
    }
  }
  return best ? best.side : null
}

function describeReach(seg, move) {
  const other = move.limb === 'leftHand' ? 'rightHand' : 'leftHand'
  const { leaveMs, settleMs } = move
  const feetMovingMs = overlapMs(seg.limbs.leftFoot, leaveMs, settleMs) + overlapMs(seg.limbs.rightFoot, leaveMs, settleMs)
  return {
    leaveMs,
    durationMs: settleMs - leaveMs,
    supportMovingMs: overlapMs(seg.limbs[other], leaveMs, settleMs),
    feetSet: feetMovingMs === 0,
    lastFoot: lastFootBefore(seg, leaveMs),
  }
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

// The arm holding on during a reach is the other hand's arm.
const supportSide = (move) => (move.limb === 'leftHand' ? 'right' : 'left')

function fallMeasure(moves, reaches, context, armOpenAt) {
  const { fallTimeMs } = context
  // Last hand move that finished before the fall and left within the lookback.
  let idx = -1
  moves.forEach((m, i) => {
    if (m.settleMs <= fallTimeMs && fallTimeMs - m.leaveMs <= FALL_LOOKBACK_MS) idx = i
  })
  if (idx < 0) return null
  const fall = reaches[idx]
  const armOf = (i) => armOpenAt(moves[i].leaveMs, moves[i].settleMs, supportSide(moves[i]))
  const others = reaches.map((_, i) => i).filter((i) => i !== idx)
  const arms = others.map(armOf).filter((v) => v != null)
  return {
    leaveMs: fall.leaveMs,
    supportMovingMs: fall.supportMovingMs,
    feetSet: fall.feetSet,
    armOpenShare: armOf(idx),
    average: {
      supportMovingMs: mean(others.map((i) => reaches[i].supportMovingMs)),
      feetSetShare: others.length ? others.filter((i) => reaches[i].feetSet).length / others.length : null,
      armOpenShare: mean(arms),
    },
  }
}

export function computeMoveMeasures({ seg, tracking, context, armOpenAt }) {
  if (!tracking?.ok) return { ...NULLS }
  const moves = handMoves(seg)
  const reaches = moves.map((m) => describeReach(seg, m))
  const fallMove = context?.outcome === 'fell' && tracking.reason !== 'gap' && context.fallTimeMs != null
    ? fallMeasure(moves, reaches, context, armOpenAt)
    : null
  return {
    feetSetBeforeReach: {
      reaches: reaches.length,
      feetSet: reaches.filter((r) => r.feetSet).length,
      reachList: reaches.map((r) => ({ leaveMs: r.leaveMs, feetSet: r.feetSet, lastFoot: r.lastFoot })),
    },
    supportingHand: {
      reaches: reaches.length,
      overOneSecond: reaches.filter((r) => r.supportMovingMs > 1000).length,
      supportMovingMs: reaches.map((r) => r.supportMovingMs),
      reachDurationsMs: reaches.map((r) => r.durationMs),
    },
    fallMove,
  }
}
