import { elbowAngle, allVisible, bodyScale, LM } from '../posePrimitives'

/**
 * S05 — Shrugged shoulders (failed scapular set)
 *
 * The scapula rides up toward the ear under load instead of being
 * depressed and retracted. Engages the neck instead of the lats,
 * wastes energy, and over time contributes to neck/shoulder pain.
 *
 * Detection model:
 *   • The arm is under load: elbow angle < SUPPORTING_ELBOW_MAX
 *     (climber is supporting weight on this arm).
 *   • Same-side shoulder-to-ear vertical distance is below SHRUG_GAP
 *     (in normalized image coords — shoulder has crept up close to ear).
 *   • Sustained for at least MIN_DURATION_MS.
 *
 * See docs/movement-analyzer/technique-catalog.md §S05.
 */

const SUPPORTING_ELBOW_MAX = 160   // arm bent at all (< 160° = under load)
const SHRUG_GAP_RATIO = 0.32        // shoulder-ear gap < 32% of torso length = shrugged
const MIN_DURATION_MS = 700
const MAX_GAP_MS = 200

function shrugScore(landmarks, scale, side) {
  const [shoulderIdx, earIdx] = side === 'left'
    ? [LM.LEFT_SHOULDER, 7]     // 7 = left_ear
    : [LM.RIGHT_SHOULDER, 8]    // 8 = right_ear
  if (!allVisible(landmarks, [shoulderIdx, earIdx])) return null

  const angle = elbowAngle(landmarks, side)
  if (angle == null || angle > SUPPORTING_ELBOW_MAX) return null

  const shoulder = landmarks[shoulderIdx]
  const ear      = landmarks[earIdx]

  // Vertical gap shoulder ↓ to ear ↑, normalized by torso length so the
  // threshold is body-relative (a tall climber's gap-of-shoulders is a
  // larger image-fraction than a short climber's, but their RATIO to
  // torso is comparable).
  const gap = shoulder.y - ear.y
  const ratio = gap / scale.torsoLength
  if (ratio > SHRUG_GAP_RATIO) return null

  // Closer = more confident
  return Math.min(1, 0.5 + (SHRUG_GAP_RATIO - ratio) * 1.5)
}

export const S05 = {
  id: 'S05',
  name: 'Shoulders riding up to your ears',
  cue: 'Pull your shoulders down and away from your ears.',
  whyItMatters:
    "When your shoulders creep up under load, the small muscles at the base of " +
    "your neck take weight they aren't built for. The big muscles in your back " +
    "should be doing that work. Climbing this way tires you faster and can build " +
    "up neck and upper-back tightness over time.",
  howToFix:
    "Hang from a bar or a good hold on straight arms, then pull your shoulders " +
    "down away from your ears without bending your elbows. You'll feel your upper " +
    "back switch on, and that's the shoulder position to aim for whenever you're " +
    "loaded. While climbing, think \"long neck\".",
  whenYouSeeIt:
    "It's most common on hard pulls, long holds and when you're pumped near the " +
    "end of a climb. It often shows up with chicken-wing elbows, and if both " +
    "happen on the same move, your upper body is losing strength in two places.",
  describe: (detail) => `Held for ${(detail.durationMs / 1000).toFixed(1)} s`,
  severity: 'important',
  bodyRegion: 'shoulders-arms',
  minDurationMs: MIN_DURATION_MS,
  maxGapMs: MAX_GAP_MS,

  appliesWhen: () => true,

  detect(frame, context) {
    const scale = bodyScale(frame.landmarks, context)
    if (!scale) return { matched: false }
    const left  = shrugScore(frame.landmarks, scale, 'left')
    const right = shrugScore(frame.landmarks, scale, 'right')
    if (left == null && right == null) return { matched: false }
    const confidence = Math.max(left ?? 0, right ?? 0)
    return { matched: true, confidence, left, right }
  },
}
