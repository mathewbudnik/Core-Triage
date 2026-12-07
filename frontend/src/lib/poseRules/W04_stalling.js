import { elbowAngle, comSpeed } from '../posePrimitives'

/**
 * W04 — Stalling / no momentum
 *
 * The climber stops mid-route with hands still on holds, hesitating
 * or trying to figure out a sequence. CoM speed near zero for an
 * extended period WHILE arms are under load — distinguishing this
 * from P01 (good skeletal-hang rest) where the arms are straight.
 * Stalling burns forearm pump fast and is one of the most reliable
 * pre-fall signals: a climber who freezes for 3+ seconds with bent
 * arms is often about to come off.
 *
 * Detection model:
 *   1. CoM speed below STALL_SPEED (effectively stationary).
 *   2. AT LEAST one elbow bent below LOADED_ELBOW_MAX — climber's
 *      arms are carrying the load (not P01 territory).
 *   3. Sustained ≥ MIN_DURATION_MS (3 seconds — quick pauses to
 *      visually scan are fine; sustained freeze is the problem).
 *
 * Detect uses per-frame state to compare against the previous frame
 * (CoM speed needs two frames).
 *
 * See docs/movement-analyzer/technique-catalog.md §W04.
 */

const STALL_SPEED          = 0.08    // CoM speed below this = stationary
const LOADED_ELBOW_MAX     = 160     // at least one elbow ≤ 160° = under load
const MIN_DURATION_MS = 3000          // 3s of frozen-under-load = stalling
const MAX_GAP_MS = 400                // slightly larger so a 1-frame speed blip doesn't break the run

function stallingScore(frame, prev) {
  const dtMs = frame.timestamp - prev.timestamp
  const speed = comSpeed(prev.landmarks, frame.landmarks, dtMs)
  if (speed == null) return null
  if (speed > STALL_SPEED) return null

  // Arms must be under load (at least one bent).
  const lE = elbowAngle(frame.landmarks, 'left')
  const rE = elbowAngle(frame.landmarks, 'right')
  if (lE == null || rE == null) return null
  if (Math.min(lE, rE) > LOADED_ELBOW_MAX) return null

  // The longer / more stationary the freeze, the higher confidence.
  // Speed approaches 0 → confidence approaches 1.
  return Math.min(1, 0.6 + (STALL_SPEED - speed) * 5)
}

export const W04 = {
  id: 'W04',
  name: 'Stalling on the wall',
  cue: 'Long pauses pump you out. Move, or rest and shake out.',
  whyItMatters:
    "Holding still while you hang on keeps your forearms working, and that pump " +
    "doesn't fade until you let go or shake out. A long pause can cost more than " +
    "doing the moves would have. Freezing on a sequence often ends with pumping " +
    "out before you've tried the move.",
  howToFix:
    "Read the route from the ground so you have a plan before you start. On the " +
    "wall, either move or rest on straight arms and shake out. If you're stuck, " +
    "commit to your best guess at the sequence, even if it turns out wrong.",
  whenYouSeeIt:
    "It's common before a long reach you don't trust, at a hold you can't read, " +
    "or when you're scared of the height. If it shows up right before a fall, the " +
    "pump from the pause may have played a part. Look at it alongside shrugged " +
    "shoulders and bent arms at rest, which often come with it.",
  describe: (detail) => `Held for ${(detail.durationMs / 1000).toFixed(1)} s`,
  severity: 'important',
  bodyRegion: 'hips-core',
  minDurationMs: MIN_DURATION_MS,
  maxGapMs: MAX_GAP_MS,

  // Stalling is a universal pattern — applies on any wall angle.
  appliesWhen: () => true,

  detect(frame, _context, state) {
    const prev = state.prevFrame
    state.prevFrame = frame
    if (!prev) return { matched: false }
    const score = stallingScore(frame, prev)
    if (score == null) return { matched: false }
    return { matched: true, confidence: score }
  },
}
