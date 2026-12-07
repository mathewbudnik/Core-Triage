import { allVisible, visibilityWeight, LM } from '../posePrimitives'

/**
 * H03 — Hugging the slab
 *
 * The fear-instinct response to slab terrain: the climber presses their
 * pelvis into the wall ("hugs" the slab), butt directly under shoulders
 * instead of sticking out. Friction physics works AGAINST you here —
 * pressing hips into the wall lifts body weight off the feet, where
 * the rubber contact patch lives. Feet skate.
 *
 * Detection model (2D image plane, side-on view):
 *   Identical math to H01 (banana sag on overhang) but with the sign
 *   check INVERTED. Both rules ask: which side of the shoulder→ankle
 *   line are the hips on relative to the wrists (which hold the wall)?
 *     • H01 (overhang): hips on the OPPOSITE side from wrists → banana
 *     • H03 (slab):     hips on the SAME side as wrists      → hugging
 *
 *   1. Compute shoulder mid S, hip mid H, ankle mid A, wrist mid W.
 *   2. Signed perp deviation of H from line S→A (2D cross product).
 *   3. Compare sign with same calc for W. SAME side → hugging.
 *   4. Magnitude of the deviation, normalized by torso length, must
 *      exceed DEVIATION_THRESHOLD before flagging — a small lean
 *      toward the wall is normal slab posture; sustained big lean is
 *      the bug.
 *
 * Wall-angle gating: slab only. On vertical/overhang the hugging
 * geometry is mechanically different.
 *
 * See docs/movement-analyzer/technique-catalog.md §H03.
 */

const DEVIATION_THRESHOLD = 0.20   // hip deviation ≥ 20% of torso length toward wall = hugging
const MIN_DURATION_MS = 1200
const MAX_GAP_MS = 250

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

function crossSign(S, A, P) {
  return (A.x - S.x) * (P.y - S.y) - (A.y - S.y) * (P.x - S.x)
}

function huggingScore(landmarks) {
  const required = [
    LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER,
    LM.LEFT_HIP, LM.RIGHT_HIP,
    LM.LEFT_ANKLE, LM.RIGHT_ANKLE,
    LM.LEFT_WRIST, LM.RIGHT_WRIST,
  ]
  if (!allVisible(landmarks, required)) return null

  const S = midpoint(landmarks[LM.LEFT_SHOULDER], landmarks[LM.RIGHT_SHOULDER])
  const H = midpoint(landmarks[LM.LEFT_HIP],      landmarks[LM.RIGHT_HIP])
  const A = midpoint(landmarks[LM.LEFT_ANKLE],    landmarks[LM.RIGHT_ANKLE])
  const W = midpoint(landmarks[LM.LEFT_WRIST],    landmarks[LM.RIGHT_WRIST])

  const torsoLen = Math.hypot(S.x - H.x, S.y - H.y)
  if (torsoLen < 0.05) return null

  const saLen = Math.hypot(A.x - S.x, A.y - S.y)
  if (saLen < 0.05) return null

  const crossH = crossSign(S, A, H)
  const crossW = crossSign(S, A, W)

  // Hugging signature: hips on the SAME side of the SA line as wrists.
  // The opposite case (banana) is H01's territory.
  if (Math.sign(crossH) !== Math.sign(crossW)) return null
  if (crossW === 0) return null

  const perpDist = Math.abs(crossH) / saLen
  const deviationRatio = perpDist / torsoLen
  if (deviationRatio < DEVIATION_THRESHOLD) return null

  const visWt = visibilityWeight(landmarks, required)
  return Math.min(1, 0.55 + (deviationRatio - DEVIATION_THRESHOLD) * 2.5) * visWt
}

export const H03 = {
  id: 'H03',
  name: 'Hugging the slab',
  cue: 'Butt out. Nose over toes.',
  whyItMatters:
    "On slab your feet hold you on through friction, and friction comes from the " +
    "weight you put on them. Leaning in toward the wall moves weight off your " +
    "feet and onto your hands, so the rubber has less to grip with. Hugging the " +
    "wall feels safer, but it makes your feet more likely to slip.",
  howToFix:
    "Push your hips back from the wall so your weight sits over your feet, with " +
    "your head roughly above your toes. It feels exposed at first, but that's " +
    "where the friction is. On easy slabs, think \"butt back\" on every foot " +
    "placement until standing that way feels normal.",
  whenYouSeeIt:
    "It's common in newer slab climbers, and in experienced climbers when they're " +
    "scared or high above the last bolt. If it keeps showing up and your feet " +
    "keep slipping, look at your body position before blaming the rubber. Knees " +
    "caving inward often comes with it, and moving the hips back can help both.",
  severity: 'important',
  bodyRegion: 'hips-core',
  minDurationMs: MIN_DURATION_MS,
  maxGapMs: MAX_GAP_MS,

  // Slab-only: friction physics that doesn't apply on steeper terrain.
  appliesWhen: (ctx) => ctx?.wallAngle === 'slab',

  detect(frame) {
    const score = huggingScore(frame.landmarks)
    if (score == null) return { matched: false }
    return { matched: true, confidence: score }
  },
}
