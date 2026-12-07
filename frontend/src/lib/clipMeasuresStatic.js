// Clip-wide body measures for the "Your numbers" section: arm openness (M1),
// stillness (M2), foot adjustments (M3) and hips over feet (M4).
// Pure: takes the landmark caches and the move segmentation, returns data.
import {
  LM, allVisible, hipMidpoint, elbowAngle3, shoulderAngle3, hipInsideFeet,
} from './posePrimitives.js'

const ELBOW_OPEN = 130
const SHOULDER_OPEN = 120
const REST_SPEED = 0.25      // hip speed under this counts as still, torso lengths per second
const LONG_PAUSE_MS = 3000
const MAX_STEP_MS = 100      // frames further apart than this are not contiguous
const GRIP_WINDOW_MS = 500   // after a hand settles
const STILL_MAX_GAP_MS = 400
const MIN_CHECKED_MS = 2000  // M1 and M4 need this much checked time to show a share

const sortedKeys = (cache) => [...cache.keys()].sort((a, b) => a - b)

// Weight of each frame: time to the next frame, capped so a gap adds nothing
// more than one step. The last frame reuses the step before it.
function frameWeights(keys) {
  return keys.map((t, i) => {
    const next = keys[i + 1] ?? null
    const prev = keys[i - 1] ?? null
    const dt = next != null ? next - t : prev != null ? t - prev : 0
    return Math.min(dt, MAX_STEP_MS)
  })
}

// Which arm to judge: the given side when its wrist is visible, else the
// higher visible wrist. null when it cannot be judged.
function pickSide(lm, side) {
  const lOk = allVisible(lm, [LM.LEFT_WRIST])
  const rOk = allVisible(lm, [LM.RIGHT_WRIST])
  if (side) return (side === 'left' ? lOk : rOk) ? side : null
  if (!lOk && !rOk) return null
  return lOk && rOk
    ? (lm[LM.LEFT_WRIST].y <= lm[LM.RIGHT_WRIST].y ? 'left' : 'right')
    : (lOk ? 'left' : 'right')
}

// open: true/false for a frame, or null when it cannot be judged.
function armState(cache, worldCache, ms, wantSide) {
  const lm = cache.get(ms)
  const world = worldCache?.get(ms)
  if (!lm || !world) return null
  const side = pickSide(lm, wantSide)
  if (!side) return null
  const elbow = elbowAngle3(world, side)
  const shoulder = shoulderAngle3(world, side)
  if (elbow == null || shoulder == null) return null
  return elbow >= ELBOW_OPEN && shoulder >= SHOULDER_OPEN
}

function inAny(windows, ms) {
  return windows.some(([a, b]) => ms >= a && ms <= b)
}

function armOpenOverFrames(cache, worldCache, keys, weights, windows, side) {
  let checkedMs = 0
  let openMs = 0
  let run = null
  let longest = null
  let prevChecked = null
  keys.forEach((ms, i) => {
    if (!inAny(windows, ms)) return
    const open = armState(cache, worldCache, ms, side)
    if (open == null) return
    checkedMs += weights[i]
    if (open) openMs += weights[i]
    if (open) { run = null } else {
      const contiguous = run && prevChecked != null && ms - prevChecked <= MAX_STEP_MS
      run = contiguous ? { startMs: run.startMs, endMs: ms } : { startMs: ms, endMs: ms }
      if (!longest || run.endMs - run.startMs > longest.endMs - longest.startMs) longest = { ...run }
    }
    prevChecked = ms
  })
  return { checkedMs, openMs, longestBelow: longest }
}

function armWindows(seg, trackingOk) {
  const windows = []
  for (const foot of [seg.limbs.leftFoot, seg.limbs.rightFoot]) {
    for (const m of foot.moves) windows.push([m.leaveMs, m.settleMs])
  }
  if (trackingOk) {
    for (const m of [...seg.limbs.leftHand.moves, ...seg.limbs.rightHand.moves]) {
      windows.push([m.settleMs, m.settleMs + GRIP_WINDOW_MS])
    }
  }
  return windows
}

function computeArmOpen({ cache, worldCache, seg, trackingOk }) {
  if (!worldCache || !worldCache.size) return null
  const keys = sortedKeys(cache)
  const r = armOpenOverFrames(cache, worldCache, keys, frameWeights(keys), armWindows(seg, trackingOk))
  if (r.checkedMs < MIN_CHECKED_MS) return null
  return {
    checkedMs: r.checkedMs,
    openShare: r.openMs / r.checkedMs,
    longestBelow: r.longestBelow,
    phases: trackingOk ? ['feet', 'grip'] : ['feet'],
  }
}

/**
 * (startMs, endMs, side?) => open share of checked frames in the window, or
 * null. With side ('left' | 'right') only that arm is judged.
 */
export function makeArmOpenAt({ cache, worldCache }) {
  const keys = sortedKeys(cache)
  const weights = frameWeights(keys)
  return (startMs, endMs, side) => {
    if (!worldCache || !worldCache.size) return null
    const r = armOpenOverFrames(cache, worldCache, keys, weights, [[startMs, endMs]], side)
    return r.checkedMs === 0 ? null : r.openMs / r.checkedMs
  }
}

// Hip speed in torso lengths per second. x is scaled by the aspect ratio so
// it is in the same units as the segmenter's torso length.
function hipSpeed(a, b, dtMs, torso, aspect) {
  const p = hipMidpoint(a)
  const q = hipMidpoint(b)
  if (!p || !q) return null
  return Math.hypot((q.x - p.x) * aspect, q.y - p.y) / torso / (dtMs / 1000)
}

// Consecutive-frame steps where the hips barely move: { t0, t1 }, and the
// tracked time (steps that aren't gaps). seg gives { torso, aspect }.
function stillSteps(cache, seg) {
  const torso = seg?.torso
  const aspect = seg?.aspect ?? 1
  const keys = sortedKeys(cache)
  const steps = []
  let trackedMs = 0
  for (let i = 1; i < keys.length; i++) {
    const dt = keys[i] - keys[i - 1]
    if (dt <= 0 || dt > STILL_MAX_GAP_MS) continue
    trackedMs += dt
    if (!torso) continue
    const v = hipSpeed(cache.get(keys[i - 1]), cache.get(keys[i]), dt, torso, aspect)
    if (v != null && v < REST_SPEED) steps.push({ t0: keys[i - 1], t1: keys[i] })
  }
  return { steps, trackedMs }
}

/** seg: { torso, aspect } from segmentLimbs. stillShare is null without a torso length. */
export function computeStillness(cache, seg) {
  if (!seg?.torso) return { stillShare: null, stillMs: 0, longPauses: [] }
  const { steps, trackedMs } = stillSteps(cache, seg)
  const stillMs = steps.reduce((a, s) => a + (s.t1 - s.t0), 0)
  const longPauses = []
  let run = null
  const flush = () => {
    if (run && run.endMs - run.startMs >= LONG_PAUSE_MS) longPauses.push(run)
    run = null
  }
  for (const s of steps) {
    if (run && s.t0 === run.endMs) run.endMs = s.t1
    else { flush(); run = { startMs: s.t0, endMs: s.t1 } }
  }
  flush()
  return { stillShare: trackedMs > 0 ? stillMs / trackedMs : null, stillMs, longPauses }
}

function computeFeet(seg) {
  const names = ['leftFoot', 'rightFoot']
  const tracked = names.filter((n) => seg.limbs[n].settles.length > 0)
  let placements = 0
  let adjustments = 0
  let worst = null
  for (const n of tracked) {
    const track = seg.limbs[n]
    // Each adjustment adds a settle span; real placements are the first
    // settle plus one per move.
    placements += track.settles.length - track.adjustments.length
    adjustments += track.adjustments.length
    for (const span of track.settles) {
      const next = track.moves.find((m) => m.leaveMs >= span.endMs)
      const until = next ? next.leaveMs : Infinity
      const count = track.adjustments.filter((a) => a > span.startMs && a < until).length
      if (count > 0 && (!worst || count > worst.adjustments)) {
        worst = { ts: span.startMs, adjustments: count }
      }
    }
  }
  return {
    placements,
    adjustmentsPerPlacement: placements ? adjustments / placements : null,
    worst,
    trackedFeet: tracked,
  }
}

function computeHipsOverFeet({ cache, seg, scale, context }) {
  const wall = context?.wallAngle
  if (wall !== 'vertical' && wall !== 'overhang') return null
  if (!scale) return null
  const { steps } = stillSteps(cache, seg)
  let checkedMs = 0
  let insideMs = 0
  for (const s of steps) {
    const inside = hipInsideFeet(cache.get(s.t1), scale)
    if (inside == null) continue
    checkedMs += s.t1 - s.t0
    if (inside) insideMs += s.t1 - s.t0
  }
  return checkedMs < MIN_CHECKED_MS ? null : { checkedMs, insideShare: insideMs / checkedMs }
}

export function computeStaticMeasures({ cache, worldCache, seg, scale, context, trackingOk }) {
  return {
    armOpen: computeArmOpen({ cache, worldCache, seg, trackingOk }),
    stillness: computeStillness(cache, seg),
    feet: computeFeet(seg),
    hipsOverFeet: computeHipsOverFeet({ cache, seg, scale, context }),
  }
}
