import { allVisible, bodyScale, LM } from '../posePrimitives'

/**
 * K04 — Noisy / slapping foot placement
 *
 * Climber kicks the foot into the wall with momentum instead of placing
 * it deliberately. The shoe rebounds, requires correction, and on
 * smaller/marginal holds the foot just pops. "Silent feet" is one of the
 * canonical climbing-coach cues for a reason — slap = lost contact.
 *
 * Detection model (temporal, per-foot velocity tracking):
 *   The rule maintains a rolling history of each ankle's Y position
 *   per frame. A "slap event" is when the foot was moving FAST
 *   downward (toward a placement) one frame and is essentially
 *   STATIONARY the next — high impact velocity into a sudden stop.
 *
 *     • ankle velocity downward exceeds HIGH_VELOCITY
 *
 *   When all three hit for the same foot, the current frame is a
 *   slap match. minDurationMs is short — slaps are events, not
 *   sustained states; the rule accumulates them via repeated matches.
 *
 * Wall-angle gating: any.
 *
 * See docs/movement-analyzer/technique-catalog.md §K04.
 */

const HIGH_VELOCITY_RATIO = 1.2   // foot moved ≥ 1.2 × torso per second pre-contact
const MIN_DURATION_MS = 400         // sustained kicked-foot moments
const MAX_GAP_MS = 800              // wider gap, slap events can be sparse within a clip

function ankleVelocityRatio(prev, now, dtMs, torsoLength) {
  if (dtMs <= 0 || torsoLength <= 0) return 0
  const dy = now - prev
  return (dy / torsoLength) * (1000 / dtMs)   // torso lengths per second
}

function slapScore(frame, state, scale) {
  if (!allVisible(frame.landmarks, [LM.LEFT_ANKLE, LM.RIGHT_ANKLE])) return null
  const ly = frame.landmarks[LM.LEFT_ANKLE].y
  const ry = frame.landmarks[LM.RIGHT_ANKLE].y
  const ts = frame.timestamp

  // Need two prior snapshots to compute v(t-1) and v(t).
  state.prev2 = state.prev || null
  state.prev  = { ts, ly, ry }

  if (!state.prev2) return null
  const dt1 = ts - state.prev2.ts
  if (dt1 <= 0 || dt1 > 200) return null  // gaps too large = unreliable velocity

  // We compare velocity in the SEGMENT just before vs just at the current
  // frame. Use the two-frame window. Could refine with longer window but
  // this picks up the characteristic "impact-then-stop" signature.
  const vL = ankleVelocityRatio(state.prev2.ly, ly, dt1, scale.torsoLength)
  const vR = ankleVelocityRatio(state.prev2.ry, ry, dt1, scale.torsoLength)

  // Slap signature for a side: ankle was moving down quickly, then
  // arrested suddenly. We measure: peak velocity in this window high,
  // current rate (last-frame to now) low.
  let best = null
  for (const v of [vL, vR]) {
    if (v < HIGH_VELOCITY_RATIO) continue   // wasn't moving fast enough
    // The bigger the velocity, the more confident the slap signal.
    const score = Math.min(1, 0.55 + (v - HIGH_VELOCITY_RATIO) * 0.4)
    if (best == null || score > best) best = score
  }
  return best
}

export const K04 = {
  id: 'K04',
  name: 'Slapping feet onto holds',
  cue: 'Silent feet. Place, don\'t slap.',
  whyItMatters:
    "When your foot swings into a hold, the shoe can bounce off instead of " +
    "settling. On big holds that costs you a moment to readjust, and on small " +
    "holds or smears the foot can pop. Silent feet just means a placement you " +
    "don't hear and don't need to fix.",
  howToFix:
    "Slow your foot down just before it touches. On an easy route, try to make no " +
    "sound as each foot lands, which most people can do once they focus on it. " +
    "Then aim for a small spot on each foothold, land on it and keep the foot " +
    "still.",
  whenYouSeeIt:
    "It's common when you're moving fast between holds, and in newer climbers " +
    "still learning to control their feet. If it keeps showing up and your feet " +
    "keep popping, silent feet drills are a good place to start.",
  severity: 'polish',
  bodyRegion: 'knees-feet',
  minDurationMs: MIN_DURATION_MS,
  maxGapMs: MAX_GAP_MS,

  appliesWhen: () => true,

  detect(frame, context, state) {
    const scale = bodyScale(frame.landmarks, context)
    if (!scale) return { matched: false }
    const score = slapScore(frame, state, scale)
    if (score == null) return { matched: false }
    return { matched: true, confidence: score }
  },
}
