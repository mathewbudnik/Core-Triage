import { allVisible, bodyScale, LM } from '../posePrimitives'

/**
 * G01 — Head down / gaze locked low
 *
 * Climber stares down between their feet or at the ground, narrowing
 * visual exploration. Locks the neck, signals fear, often correlates
 * with the climber not actually scanning for next holds.
 *
 * Detection model:
 *   • The nose is at or near shoulder level (head pitched down so the
 *     face is looking at the ground/feet rather than up the wall).
 *   • Sustained for MIN_DURATION_MS — a quick glance down at a foot
 *     placement is fine; sustained head-down posture is the flag.
 *
 * Wall-angle gating: most diagnostic on slab + vertical (where the
 * climber CAN look up and SHOULD be scanning ahead). Skipped on
 * overhang and roof — head position is mechanically constrained by
 * the wall geometry there.
 *
 * See docs/movement-analyzer/technique-catalog.md §G01–G03.
 */

const HEAD_HEIGHT_MIN_RATIO = 0.20   // nose ≥ 20% of torso above shoulders = "head up"
const MIN_DURATION_MS = 1500          // 1.5s sustained head-down before flagging
const MAX_GAP_MS = 250

function headDownScore(landmarks, scale) {
  if (!allVisible(landmarks, [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER])) return null
  const nose = landmarks[LM.NOSE]
  const sLeft = landmarks[LM.LEFT_SHOULDER]
  const sRight = landmarks[LM.RIGHT_SHOULDER]
  const shoulderMidY = (sLeft.y + sRight.y) / 2

  // Image y increases downward. Head above shoulders = nose.y < shoulderMidY.
  // Body-relative: how high above the shoulders the head sits, expressed
  // as a fraction of torso length.
  const headHeightRatio = (shoulderMidY - nose.y) / scale.torsoLength
  if (headHeightRatio >= HEAD_HEIGHT_MIN_RATIO) return null

  // The lower the head is, the more confident we are.
  return Math.min(1, 0.5 + (HEAD_HEIGHT_MIN_RATIO - headHeightRatio) * 2)
}

export const G01 = {
  id: 'G01',
  name: 'Head down, eyes locked low',
  cue: 'Eyes up the wall.',
  whyItMatters:
    "You find the next holds, feet and rests by looking for them, and with your " +
    "eyes on your feet you stop looking. A dropped head also tends to come with a " +
    "tight neck and braced shoulders, which is how the body holds itself when " +
    "it's scared. Looking down to place a foot is fine, but staying there has a " +
    "cost.",
  howToFix:
    "Glance down to place a foot, then bring your eyes straight back up the wall. " +
    "Before you start, read the section from the ground so you already know " +
    "roughly where your hands and feet are going. On easy climbs, say \"eyes up\" " +
    "to yourself after every foot placement until it sticks.",
  whenYouSeeIt:
    "It shows up most on slab, where the instinct is to watch your feet, and when " +
    "you're scared or pumped. It often comes with hesitation or backing off a " +
    "move. If it showed up just before a fall, ask yourself whether you'd seen " +
    "the next holds before you went.",
  severity: 'polish',
  bodyRegion: 'head-gaze',
  minDurationMs: MIN_DURATION_MS,
  maxGapMs: MAX_GAP_MS,

  // Skip on overhang / roof — head position is constrained by wall geometry.
  appliesWhen: (ctx) =>
    ctx?.wallAngle === 'slab' || ctx?.wallAngle === 'vertical',

  detect(frame, context) {
    const scale = bodyScale(frame.landmarks, context)
    if (!scale) return { matched: false }
    const score = headDownScore(frame.landmarks, scale)
    if (score == null) return { matched: false }
    return { matched: true, confidence: score }
  },
}
