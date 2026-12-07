import { elbowAngle, comSpeed } from '../posePrimitives'

/**
 * S01 — Bent arms at rest
 *
 * The climber holds positions with elbows flexed instead of hanging
 * skeletally between moves. Forearms pump out fast.
 *
 * Detection model:
 *   • A frame is "at rest" if CoM (hip midpoint) is moving slower than
 *     REST_SPEED (normalized image units / sec).
 *   • A frame is "bent" if EITHER elbow angle is < BENT_ANGLE_DEG.
 *   • The rule fires on consecutive frames that are BOTH at rest AND
 *     have bent arms, sustained for at least MIN_DURATION_MS.
 *
 * Wall-angle gating: doesn't make sense on slab (nothing to hang
 * skeletally from). Fires on vertical and overhang.
 *
 * See docs/movement-analyzer/technique-catalog.md §S — Shoulders & Arms.
 */

const BENT_ANGLE_DEG  = 150     // < 150° = noticeably bent; > 150° = "skeletal hang"
const REST_SPEED      = 0.05    // normalized image units / sec, empirically still
const MIN_DURATION_MS = 1200    // sustained for ≥ 1.2s before we call it out
const MAX_GAP_MS      = 250

function bentEnough(landmarks, side) {
  const a = elbowAngle(landmarks, side)
  if (a == null) return null
  return a < BENT_ANGLE_DEG ? a : null
}

export const S01 = {
  id: 'S01',
  name: 'Bent arms at rest',
  cue: 'Hang from bone.',
  whyItMatters:
    "Holding on with bent arms keeps your biceps and forearms working the whole " +
    "time, and that's where pump comes from. With straight arms, more of the load " +
    "goes through your skeleton and less through muscle. That's what lets you " +
    "recover when you stop on a good hold.",
  howToFix:
    "When you stop on a hold, let the loaded arm straighten fully. Drop your hips " +
    "and shoulders, breathe out and give it a second before the next pull. Try " +
    "this at every good hold on an easy route until it becomes a habit.",
  whenYouSeeIt:
    "It's most common on good holds you grip tight instead of hanging from, and " +
    "on long sequences where you squeeze everything the same. If you pumped out " +
    "on this climb, this is often part of it.",
  describe: (detail) => `Held for ${(detail.durationMs / 1000).toFixed(1)} s`,
  severity: 'important',
  bodyRegion: 'shoulders-arms',
  minDurationMs: MIN_DURATION_MS,
  maxGapMs: MAX_GAP_MS,

  // Skip on slab — nothing to hang from. Fires on vertical / overhang / roof.
  appliesWhen: (ctx) => ctx?.wallAngle !== 'slab',

  detect(frame, _context, state) {
    const prev = state.prevFrame
    state.prevFrame = frame

    if (!prev) return { matched: false }  // first frame, no speed reference yet

    const dtMs = frame.timestamp - prev.timestamp
    const speed = comSpeed(prev.landmarks, frame.landmarks, dtMs)
    if (speed == null || speed > REST_SPEED) return { matched: false }

    const leftBent  = bentEnough(frame.landmarks, 'left')
    const rightBent = bentEnough(frame.landmarks, 'right')
    // Either arm bent is enough — climbers often shake one arm while the
    // other holds, and the holding arm should be straight even mid-shake.
    if (leftBent == null && rightBent == null) return { matched: false }

    // Confidence: more bent = more confident (150° → 0.5, 90° → 1.0).
    const minAngle = Math.min(leftBent ?? 999, rightBent ?? 999)
    const confidence = Math.max(0.5, Math.min(1, (BENT_ANGLE_DEG - minAngle) / 60 + 0.5))

    return { matched: true, confidence, leftBent, rightBent, restSpeed: speed }
  },
}
