// Finds when each hand and foot settles, travels, and settles again, and
// decides whether hand tracking is good enough to show per-move features.
// Pure: takes the landmark cache (Map<ms, landmark[33]>) and returns data.
import { LM } from './posePrimitives.js'

// Tunable constants.
export const SEGMENTER_DEFAULTS = {
  SETTLE_SPEED: 0.8,        // torso lengths / s; slower than this counts as still
  SETTLE_MS: 200,           // a limb must stay under SETTLE_SPEED this long to settle
  MIN_MOVE_TORSO: 0.3,      // settle-to-settle distance (torso lengths) that counts as a move
  ADJUST_MIN_TORSO: 0.05,   // below this is jitter; between this and MIN_MOVE_TORSO is an adjustment
  SMOOTH_FRAMES: 7,         // moving-average window, in frames
  VIS_FLOOR: 0.3,           // landmarks below this visibility are dropped
  MAX_GAP_MS: 400,          // a frame gap longer than this breaks a span
  FPS: 30,                  // expected frame rate, for the detection ratio
  MIN_DETECTION_RATIO: 0.8, // gate: share of window frames with a pose
  MAX_GAP_BEFORE_FALL_MS: 1000, // gate: longest allowed gap ...
  FALL_LOOKBACK_MS: 3000,   // ... in this much time before the fall
  MIN_HAND_MOVES_PER_SEC: 1 / 4, // gate: at least one hand move per 4 s of non-still time
}

const LIMB_LANDMARKS = {
  leftHand: LM.LEFT_WRIST,
  rightHand: LM.RIGHT_WRIST,
  leftFoot: LM.LEFT_FOOT_INDEX,
  rightFoot: LM.RIGHT_FOOT_INDEX,
}

const D = SEGMENTER_DEFAULTS

function median(values) {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

const visible = (p) => !!p && (p.visibility ?? 1) >= D.VIS_FLOOR

function medianTorso(entries, aspect) {
  const lens = []
  for (const [, lm] of entries) {
    const ls = lm[LM.LEFT_SHOULDER], rs = lm[LM.RIGHT_SHOULDER]
    const lh = lm[LM.LEFT_HIP], rh = lm[LM.RIGHT_HIP]
    if (!visible(ls) || !visible(rs) || !visible(lh) || !visible(rh)) continue
    const sx = (ls.x + rs.x) / 2 * aspect, sy = (ls.y + rs.y) / 2
    const hx = (lh.x + rh.x) / 2 * aspect, hy = (lh.y + rh.y) / 2
    lens.push(Math.hypot(sx - hx, sy - hy))
  }
  return median(lens)
}

function trackLimb(entries, idx, torso, aspect) {
  const pts = []
  for (const [t, lm] of entries) {
    const p = lm[idx]
    if (visible(p)) pts.push({ t, x: p.x * aspect, y: p.y })
  }
  const coverage = entries.length ? pts.length / entries.length : 0
  const track = { settles: [], moves: [], adjustments: [], motion: [], coverage }
  if (!torso || pts.length < 2) return track

  const half = D.SMOOTH_FRAMES >> 1
  const sm = pts.map((p, i) => {
    const win = pts.slice(Math.max(0, i - half), i + half + 1)
    return {
      t: p.t,
      x: win.reduce((a, q) => a + q.x, 0) / win.length,
      y: win.reduce((a, q) => a + q.y, 0) / win.length,
    }
  })

  const spans = []
  let cur = null
  // brokeByGap marks a span that ended because frames went missing, not
  // because the limb sped up.
  const close = (brokeByGap = false) => {
    if (cur && cur.endMs - cur.startMs >= D.SETTLE_MS) {
      spans.push({
        startMs: cur.startMs, endMs: cur.endMs,
        x: cur.sx / cur.n, y: cur.sy / cur.n, brokeByGap,
      })
    }
    cur = null
  }
  for (let i = 1; i < sm.length; i++) {
    const dt = (sm[i].t - sm[i - 1].t) / 1000
    if (dt <= 0 || dt * 1000 > D.MAX_GAP_MS) { close(true); continue }
    const v = Math.hypot(sm[i].x - sm[i - 1].x, sm[i].y - sm[i - 1].y) / torso / dt
    if (v < D.SETTLE_SPEED) {
      if (!cur) cur = { startMs: sm[i - 1].t, endMs: sm[i].t, sx: 0, sy: 0, n: 0 }
      cur.endMs = sm[i].t
      cur.sx += sm[i].x; cur.sy += sm[i].y; cur.n++
    } else {
      close()
    }
  }
  close()
  track.settles = spans
  const motion = motionIntervals(spans, torso, sm[0].t, sm[sm.length - 1].t)
  return { ...track, motion, ...classify(spans, torso) }
}

// Intervals where the limb was observed and not settled. A gap in the data
// alone, with the limb ending up where it was, is not motion.
function motionIntervals(spans, torso, firstMs, lastMs) {
  if (!spans.length) return [{ startMs: firstMs, endMs: lastMs }]
  const out = []
  const push = (startMs, endMs) => { if (endMs > startMs) out.push({ startMs, endMs }) }
  push(firstMs, spans[0].startMs)
  for (let i = 1; i < spans.length; i++) {
    const a = spans[i - 1], b = spans[i]
    const distance = Math.hypot(b.x - a.x, b.y - a.y) / torso
    if (!a.brokeByGap || distance >= D.ADJUST_MIN_TORSO) push(a.endMs, b.startMs)
  }
  push(spans[spans.length - 1].endMs, lastMs)
  return out
}

function classify(spans, torso) {
  const moves = [], adjustments = []
  for (let i = 1; i < spans.length; i++) {
    const a = spans[i - 1], b = spans[i]
    const distance = Math.hypot(b.x - a.x, b.y - a.y) / torso
    if (distance >= D.MIN_MOVE_TORSO) {
      moves.push({ leaveMs: a.endMs, settleMs: b.startMs, distance })
    } else if (distance >= D.ADJUST_MIN_TORSO) {
      adjustments.push(b.startMs)
    }
  }
  return { moves, adjustments }
}

export function segmentLimbs(cache, { aspect = 1 } = {}) {
  const entries = [...cache.entries()].sort((a, b) => a[0] - b[0])
  const torso = medianTorso(entries, aspect)
  const limbs = {}
  for (const [name, idx] of Object.entries(LIMB_LANDMARKS)) {
    const track = trackLimb(entries, idx, torso, aspect)
    track.moves = track.moves.map((m) => ({ limb: name, ...m }))
    limbs[name] = track
  }
  return { torso, aspect, limbs }
}

export function handMoves(seg) {
  return [...seg.limbs.leftHand.moves, ...seg.limbs.rightHand.moves]
    .sort((a, b) => a.leaveMs - b.leaveMs)
}

// True when the limb was observed at ms and was not settled: inside a move,
// an adjustment, a lift-and-replace, or before it first settles.
export function isMoving(track, ms) {
  return track.motion.some((m) => ms > m.startMs && ms < m.endMs)
}

export function assessTracking({ cache, seg, windowStartMs, windowEndMs, fallTimeMs, stillMs }) {
  const keys = [...cache.keys()]
    .filter((t) => t >= windowStartMs && t <= windowEndMs)
    .sort((a, b) => a - b)
  const expected = Math.round((windowEndMs - windowStartMs) / 1000 * D.FPS)
  const detectionRatio = expected > 0 ? Math.min(1, keys.length / expected) : 0

  let longestGapMs = 0
  let gapNearFall = 0
  const lookFrom = fallTimeMs == null ? null : fallTimeMs - D.FALL_LOOKBACK_MS
  // Only the part of a gap inside the lookback before the fall counts.
  const clipped = (from, to) =>
    Math.max(0, Math.min(to, fallTimeMs) - Math.max(from, lookFrom))
  for (let i = 1; i < keys.length; i++) {
    const gap = keys[i] - keys[i - 1]
    longestGapMs = Math.max(longestGapMs, gap)
    if (lookFrom != null) gapNearFall = Math.max(gapNearFall, clipped(keys[i - 1], keys[i]))
  }
  if (lookFrom != null) {
    // Pose lost right before the fall is a gap too.
    const before = keys.filter((t) => t <= fallTimeMs)
    const last = before.length ? before[before.length - 1] : -Infinity
    gapNearFall = Math.max(gapNearFall, clipped(last, fallTimeMs))
  }

  const nonStillSec = Math.max(0, (windowEndMs - windowStartMs - (stillMs || 0)) / 1000)
  const count = handMoves(seg).filter((m) => m.leaveMs >= windowStartMs && m.leaveMs <= windowEndMs).length
  const handMoveRate = nonStillSec > 0 ? count / nonStillSec : null // moves per second

  let reason = null
  if (detectionRatio < D.MIN_DETECTION_RATIO) reason = 'coverage'
  else if (gapNearFall > D.MAX_GAP_BEFORE_FALL_MS) reason = 'gap'
  else if (handMoveRate != null && handMoveRate < D.MIN_HAND_MOVES_PER_SEC) reason = 'rate'

  return { ok: reason === null, reason, detectionRatio, longestGapMs, handMoveRate }
}
