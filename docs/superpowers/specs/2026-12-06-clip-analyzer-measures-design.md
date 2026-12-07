# Clip analyzer: measured, cited body feedback

**Status:** draft for owner approval, 2026-12-06
**Area:** Coach tab, "Analyze a climbing clip" (`frontend/src/components/MovementAnalyzer.jsx` and friends)
**Supersedes:** in `2026-06-11-movement-analyzer-depth-design.md`, the locked line "v1 does not change
rule logic, thresholds, or the advice". This design changes the advice copy and adds new measures.
Everything else in that spec (overlay, "Show me", the directional score) stays.

## Intent

The owner (climbs V13 outside, sets routes) wants the analyzer to help climbers understand their own errors.
It should not hand out beta for a specific climb. It cannot see the holds, so it should not pretend to know
that a crimp wants a drop knee.

What it can do honestly is measure the body: joint angles, where the hips sit relative to the feet, how long a
reach takes, and whether the feet were settled. It then compares those numbers with how good climbers move.
Every comparison must come from published research. Where no research gives a number, the climber is compared
with themselves: the fall move against the rest of the clip, and this clip against their earlier ones.

Today the analyzer runs 28 geometric rules. Each rule shows fixed paragraphs of advice whatever happened in the
clip. It computes angles and durations and then throws them away. It has no notion of a move. Marking a fall
only bumps the severity of nearby cards. The upload form's "focus" field is collected and never used.

## Goals

1. Show the climber their own measured numbers for a small set of body measures, with times they can jump to.
2. Compare a number with a reference only when a published source supports it, and name that source on screen.
3. Where no source gives a number, compare the climber with themselves (the fall move, and their earlier clips
   with the same wall angle).
4. Be honest about tracking quality. A per-move feature that can't be measured says so, rather than guessing.
5. Rewrite the existing rule cards' copy so it reads plainly, and show the measured value on a card where the
   rule has one.

## Non-goals

- Route beta, hold types, sequence advice.
- A reference library built from video clips (the owner may revisit this later, but it is not planned).
- Any backend, upload or LLM. Everything stays on the device, so nothing here touches the AI-chat sign-in and
  caps work in the security audit.
- Changing the directional score's formula.

## Anti-goals (would make this a failure even if it works)

- A number shown with a citation that doesn't actually support it, or a reference converted wrongly (for
  example an elbow angle compared with the wrong convention, so "straighter" reads as "more bent").
- Confident per-move feedback on a clip where the hands weren't tracked.
- Stiff, self-promotional or robotic copy ("Indecision is the enemy", "the single biggest upgrade").

## Approaches considered

- **A. Add a measures layer on top of the existing report (picked).** It adds move detection, measures and a
  references file as new pure modules. A new "Your numbers" section leads the report, and the rule cards stay
  underneath with cleaner copy. It is low risk, and nothing that works today is thrown away.
- **B. Rebuild the report around moves.** Moves become the main view, and rules turn into notes attached to
  moves. It reads more naturally, but it rewrites the report and the rules, and none of the rules have tests.
  The spike also showed that move detection is unreliable on some clips, which makes a move-first report fragile.
- **C. Clip-wide stats only.** This is the cheapest option, but it cannot answer "which foot moved first" or
  break down the fall move, which were two of the owner's asks.

The owner picked A.

## What the spike showed

A throwaway test (2026-12-06) ran MediaPipe pose on the owner's clip `~/Desktop/IMG_8172.MOV`. The clip shows a
board climb, filmed handheld from behind, with the climber about 6% of the frame height (torso about 110 px of
1920). The test used the same confidence settings as the app.

- **Detection:** the full model (which the app already loads in `poseWorkerClient.js`) found the climber in 86%
  of frames. The lite model found it in 73%. Both lost the climber for most of 0:43 to 0:50, which is the hard section just before the fall.
- **Hand moves:** by eye there is a hand move every 1 to 2 seconds. A stop, travel and settle detector on the
  wrists found 2 to 7 in the whole climb across every setting tried. From behind, the wrist points stick for
  seconds while the hands change holds, and camera shake adds false motion.
- **Feet:** foot steps are clearly visible in the toe traces (about 0:27, 0:29, 0:33 and 0:37).
- **Placement:** where tracking held (0:30 to 0:41), the skeleton sat correctly on the body.

Decisions that follow from it, approved by the owner:
- Per-move features are best effort and gated on tracking quality.
- The clip-wide measures carry the report when moves can't be found.
- Strengthen the filming guidance.

The spike ran Python MediaPipe at the native frame rate, without the app's smoothing and sanity pass, so its
numbers are indicative only. The in-app run in the preview is the ground truth for tuning the gates.

## Evidence policy

Every reference lives in one file, `frontend/src/lib/clipReferences.js`. Each entry records:
- `id`
- `claim`: plain words
- `kind`: `'number'` or `'direction'`
- the threshold or value with its unit and angle convention
- `source`: authors, year, title, URL
- `population`: who was measured, how many, what grade
- `setting`: wall angle, lab or gym, camera
- `verified`: whether the number was read in the paper's own text

Rules:
- Only `verified: true` entries render.
- A `'number'` entry may be shown as a comparison.
- A `'direction'` entry may only be shown as a sentence about the direction. It never becomes a pass/fail line.
- Unverified claims stay out of the file entirely.
- Each rendered comparison shows a short source line, for example "Coach-set threshold, validated on 4 experienced
  climbers (Beltrán et al. 2023)". Tapping it shows the full entry.

### References that may ship (read in the papers' own text)

**R1. Holding arm open while the feet are set, and after gripping. Kind: number.**
- Beltrán, Richter, Köstermeyer, Heinkel 2023, "Climbing Technique Evaluation by Means of Skeleton Video Stream
  Analysis", Sensors 23(19):8216, https://pmc.ncbi.nlm.nih.gov/articles/PMC10574944/
- "Decoupling" (while the feet are being set) and "shoulder relaxing" (after gripping) are flagged when the
  holding arm's elbow angle is under 130° or its shoulder angle is under 120°. These are included angles,
  shoulder–elbow–wrist and elbow–shoulder–hip, so 180° is straight (Eq. 15, 16, 22, Table 1).
- The paper's earlier prose says 150°. Table 1 and the equations use 130° and 120°, after the authors tuned their
  algorithm. Use 130° and 120°.
- The thresholds were set by the authors' climbing coach and then tuned. They are not population norms, so the
  UI calls them "coach-set".
- Validation: 21 videos of 4 experienced climbers. Precision and recall were 0.8 and 0.75 for decoupling, and
  0.7 and 0.85 for shoulder relaxing. The abstract says 3 climbers; section 5.1 says 4.

**R2. Supporting hand stays put during a reach. Kind: number.**
- Same paper. During the reaching phase, the supporting hand (the one staying on its hold, not the reaching one)
  should not be in motion for longer than 1 s (Eq. 17, Table 1, Kt). It says nothing about how long the reach
  itself should take.
- Validation: precision 0.7, recall 0.75.

**R3. Both feet set when standing up. Kind: number (binary).**
- Same paper. Flagged when either foot is moving or off the wall during the reaching phase (Eq. 20).
- Validation: precision 0.84, recall 0.85.

**R4. Experienced climbers keep the supporting arm more extended. Kind: direction only.**
- Asakawa & Sakamoto 2019, "Characteristics of counter-movements in sport climbing: a comparison between
  experienced climbers and beginners", J Phys Ther Sci 31(4):349–353, https://pmc.ncbi.nlm.nih.gov/articles/PMC6451957/
- 9 climbers with a red-point grade around 8a, against 9 beginners, on an easy vertical wall, in 2D.
- The paper's angle convention is internally inconsistent: it defines included angles, but its results read as
  flexion from straight. So no number from it may be shown, only the direction. Its overall conclusion, that
  experienced climbers move the centre of gravity with the trunk and legs to reduce arm load, may also be shown
  as a direction.

### Researched and excluded for now
- Cordier 1996 (experts make about one move every 3 s) and Billat 1995 (63% of route time still, n=4) were only
  seen in a review or a search snippet. They are excluded until the primary text is read.
- Seifert and Orth papers (fewer exploratory touches, lower jerk and entropy in experts): their values depend
  on the route, and no readable numbers were found. A later version can show these as directions once they're
  verified.
- Hip distance from the wall: a 2024 study (J Exp Biol 227(8):jeb246943) found it did not predict energy cost,
  and a single camera can't measure it reliably. Not measured.
- Beltrán's knee-over-foot (20 cm) and hip-to-wall (5 cm against a reference climber) rules need real distances
  or a reference climber on the same route. Not used.

## Measures

All measures are pure functions over the smoothed landmark cache. Angle measures use MediaPipe's **world
landmarks** (3D, in metres, centred on the hips). The worker already returns them; the analyzer currently drops
them and must cache them alongside the 2D landmarks. 3D angles hold up regardless of camera angle, unlike 2D
angles at the recommended 45° filming angle.

| # | Measure | How | Reference | Needs moves? |
|---|---|---|---|---|
| M1 | Arm open while setting feet | R1's preparation phase, approximated without hand moves: spans where a foot travels between two settled placements (feet track well even when hands don't). During those spans, the share of time the holding arm (higher wrist) has elbow ≥ 130° and shoulder ≥ 120° (3D), plus the longest stretch below, with its time. When hand moves are gated in, R1's stabilization phase (about the first 0.5 s after a new grip) is added. The source line says "checked while you set your feet". Rests and shakeouts are not judged against R1. | R1 (number), R4 (direction) | No (stabilization: yes) |
| M2 | Still time and pace | Share of clip time still, the number and length of pauses over 3 s, with timestamps. If moves are found, seconds per move. | None. Own clip and history. | No (pace per move: yes) |
| M3 | Foot placements and re-placements | Per foot: settled placements (stop, travel, settle on the toe point), plus small re-settles near the same spot (adjustments). Average adjustments per placement, and the worst placement with its time. | None. Own clip and history. | No (feet only) |
| M4 | Hips over the feet | During still spans with both feet visible, the share of time the hip midpoint sits inside the span of the two feet (body-relative margin, same geometry as H04 and P04). Vertical and overhang only. | None. Own clip and history. | No |
| M5 | Feet set before the reach | For each detected hand move, were both feet settled for the whole reach? Which foot moved last before the hand left? | R3 (number) | Yes |
| M6 | Supporting hand during reaches | For each detected hand move, how long the other hand was in motion during it, and the count of reaches where it moved for more than 1 s. Reach duration is also shown, as a self-comparison only. | R2 (number) for the supporting hand; none for reach duration | Yes |
| M7 | The fall move | When the outcome is "fell" and moves are found near the fall time: that move's M1, M5 and M6 values next to the climber's average over the rest of the clip. | Self-comparison | Yes |

Notes:
- "More-loaded arm" means the arm whose wrist is higher, or the straighter one when the wrists are level. The
  builder may refine this, but must say how in a code comment.
- Thresholds that aren't from a reference are internal detection settings (speeds, durations, margins). They
  live as named constants with comments, and they are never shown as norms.
- M4 deliberately uses the same geometry as the existing H04 and P04 rules, through a shared primitive. Those
  rules stay as cards. The measure reports the clip-wide share, and the cards point to specific moments.
- The existing rules K07 and P07 (hands before feet, feet led the hands) overlap M5. They stay unchanged. M5 is
  the cited version and appears in the numbers section.

## Move detection (best effort)

New module `frontend/src/lib/moveSegmenter.js`.
- For each wrist and each toe point (landmarks 31 and 32; add them to `LM`), compute speed in torso lengths per
  second from smoothed 2D positions.
- A limb is **settled** when its speed stays under a threshold for at least a minimum time.
- A **move** is travel between two settled spans at least a minimum distance apart. A small re-settle near the
  same spot counts as an **adjustment**.
- Output: `{ hands: Move[], feet: Move[], adjustments: {...}, quality }`.

**Quality gate.** Per-move measures (M5, M6, M7, and pace per move) render only when all three hold:
- (a) pose was found in at least a set share of frames inside the analysed window;
- (b) no gap longer than a set length overlaps the section being reported (for M7, the 3 s before the fall);
- (c) the hand-move rate is plausible (at least one detected hand move per N seconds of non-still time).

When the gate fails, the section says so plainly, for example "Couldn't follow your hands well enough on this
clip to break it into moves. Filming closer and from the side helps." The clip-wide measures still show. The
gate values are the builder's call, tuned so that IMG_8172 fails the gate for hand moves but still produces M1
to M4.

## Clip history

New `frontend/src/lib/clipHistory.js`, in localStorage, following the pattern in `findingFeedback.js`.

One entry is written per completed analysis. Its key is file name, file size, and trim start and end.
Re-analysing the same key replaces the old entry, so re-runs don't create duplicates. Each entry holds:
- the date;
- context: wall angle, venue, discipline, grade, outcome;
- the clip-wide values of M1 to M4, and M5 and M6 when gated in.

Keep the last 30 entries. The comparison "against your earlier clips" uses only entries with the same wall
angle, and shows only once there are at least 3 of them. Nothing leaves the device.

## Report changes

- New component `frontend/src/components/ClipNumbers.jsx`. Its pure formatting helpers go in a lib file so they
  can be tested.
- It renders at the top of `AnalysisReport`, above the score card. Each measure is one row: the plain-language
  name, the climber's number, the comparison line when there is one, the source line, and timestamps that seek
  the video.
- The fall-move breakdown shows when it applies.
- Styling follows `2026-12-06-design-language.md`:
  - frosted `.ct-surface` card;
  - burnt orange only for emphasising a data value;
  - green only for tappable things;
  - Phosphor icons from `frontend/src/icons`, no emojis;
  - the eight-step type scale;
  - motion tokens from `lib/motion.js`.
- `MovementAnalyzer.jsx` and `AnalysisReport.jsx` are already past 500 lines. New logic goes in new files, and
  the edits to those two stay to wiring.
- **Focus field:** when the climber picks a focus (hips, feet, arms), that measure's row comes first. "Sequencing"
  and "dynamic" put M5 and M6 first when they are gated in.

## Rule card changes

- **Copy pass on all 28 rules (`cue`, `whyItMatters`, `howToFix`, `whenYouSeeIt`):**
  - plain and human, sentence case;
  - no em dashes, no capitals for emphasis;
  - no stiff self-promotion;
  - keep each section to two or three sentences.
  Claims in the copy must not cite numbers the references don't support. For example, "three shuffles cost about
  two extra moves" is invented and goes.
  The pass may also cut or reframe advice that reads as route beta (telling the climber which technique a move
  wants), because the analyzer can't see the holds. Reframe it around what the body did and what to try noticing,
  not what the move needs. The owner decided this on 2026-12-06. **The owner reviews the rewritten copy before
  anything ships**, so the build pauses at that point for a review checkpoint, with a side-by-side of old and new
  copy per rule.
- **Measured value on cards:** the engine keeps, per instance, the numeric fields that a rule's `detect()`
  already returns (for example S01's `leftBent` and `rightBent`, and its rest speed). It averages them over the
  instance. A rule may declare `describe(instanceDetail)` returning a short line, such as "Held for 1.6 s
  at 0:34", which the card shows under the cue. Do this only for rules where the value is meaningful; not every
  rule needs one. Card lines never show joint angles in degrees. Rules measure 2D image angles while M1 uses 3D,
  and the two could contradict each other on one screen, so angle numbers appear only in the numbers section.
- **Tests first:** `runRules` has no tests. Characterisation tests must lock its current output on a fixture
  before the detail plumbing changes it.

## Pose model and filming guidance

- **Model:** the app already loads `pose_landmarker_full.task`, so nothing changes. Fix the stale "lite"
  comment in `poseWorker.js`.
- **Filming tips (`RecordingTips`):** keep them, and add or adjust:
  - climber at least a third of the frame height;
  - phone propped up or on a tripod, not handheld;
  - side-on or angled, not from directly behind.
  The existing "about 10 ft back" line conflicts with the first tip; reword it.
- **Clip-quality chip:** mention when hands couldn't be tracked.

## Testing

- **Unit tests in `frontend/src/lib/__tests__/` for:**
  - the segmenter, on synthetic traces: a clean move, an adjustment, jitter that isn't a move, and a tracking gap;
  - each measure on hand-built landmark frames;
  - reference rendering rules (only verified entries; direction entries never become comparisons);
  - clip history (cap, same-wall filter, minimum of 3);
  - characterisation of `runRules`.
- **Fixture:** export landmarks from the in-app run of IMG_8172 for a trimmed window: the cache after smoothing
  and the sanity pass, plus world landmarks. It holds landmark numbers only, with no imagery. Keep it small; the
  builder decides the length.
- `npm test` and `npm run build` must pass.
- **Preview check:** run IMG_8172 through the analyzer in the preview. Expected: M1 to M4 render with numbers;
  per-move sections show the "couldn't follow your hands" message; the copy reads cleanly; no console errors.

## Left to the builder

- All internal detection constants (speeds, durations, margins, gate values), named and commented.
- The layout details of the numbers rows, within the design language.
- Which rules get a `describe()` line.
- Fixture length.
