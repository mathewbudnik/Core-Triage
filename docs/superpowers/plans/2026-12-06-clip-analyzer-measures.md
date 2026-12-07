# Clip analyzer measures: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for
> tracking.

**Goal:** add a "Your numbers" section to the clip report. It shows measured body numbers, compares them with
cited research where a source supports it, and compares the climber with themselves otherwise. Per-move features
only appear when tracking is good enough. The 28 rule cards get rewritten copy and measured detail lines.

**Architecture:** pure modules in `frontend/src/lib/`:
- segmenter
- tracking gate
- static measures
- move measures
- references
- history
- row formatting

These modules run after the existing smoothing and sanity pass in `MovementAnalyzer.processVideo`. Results flow
into a new `ClipNumbers` component rendered at the top of `AnalysisReport`. Angle measures use MediaPipe world
landmarks, which get cached next to the 2D landmarks. Everything stays on the device.

**Tech stack:** React 18, Vite, Vitest (jsdom, globals), MediaPipe tasks-vision (full pose model, already loaded),
Tailwind, framer-motion.

**Spec:** `docs/superpowers/specs/2026-12-06-clip-analyzer-measures-design.md`

## Global constraints

- No commits, pushes or deploys. The owner asked; leave everything in the working tree.
- No backend, network or LLM calls. Data stays in memory and localStorage.
- Only references with `verified: true` render. `'direction'` references never become comparisons.
- R1 thresholds: elbow ≥ 130°, shoulder ≥ 120°. These are included 3D angles, where 180 is straight.
  Elbow is shoulder–elbow–wrist; shoulder is elbow–shoulder–hip.
- R2 threshold: the supporting hand moves for no more than 1000 ms during a reach.
- R3: both feet stay settled for the whole reach.
- No joint angles in degrees on rule cards. Angles appear only in the numbers section.
- Copy rules:
  - sentence case;
  - no em dashes;
  - no capitals for emphasis;
  - plain and human, no self-promotion;
  - two or three sentences per copy section.
- Design language (`docs/superpowers/specs/2026-12-06-design-language.md`):
  - `.ct-surface` cards;
  - burnt orange (`#b0562f`) only for data emphasis;
  - green only for tappable things;
  - icons from `frontend/src/icons`, no emojis;
  - the eight-step type scale;
  - motion tokens from `lib/motion.js`.
- Keep each new file under 500 lines. `MovementAnalyzer.jsx` and `AnalysisReport.jsx` get wiring only.
- History comparisons use the same wall angle only, and need at least 3 earlier entries.
- Tests live in `frontend/src/lib/__tests__/`. Run them from `frontend/` with `npx vitest run`. The baseline is
  123 passing.

## Review focus

1. **The fall is marked but no move is found near it** (a tracking gap before the fall). Expect `fallMove: null`
   and the plain "couldn't follow" message, not a crash or a breakdown of the wrong move. The test goes in Task 5.
2. **World landmarks are missing for some or all frames.** This happens with an older cache shape or when the
   worker returns null. M1 must skip those frames and return `null` when nothing was checked, never `NaN%`. The
   test goes in Task 4.
3. **One foot is off-screen for the whole clip**, as in a heel hook or a cropped frame. M3 reports only the
   tracked foot, and M4 returns `null` rather than 0%. The test goes in Task 4.
4. **The same clip is re-analysed with a different focus.** The history entry is replaced, not duplicated. The
   test goes in Task 6.
5. **A slab or roof clip.** M4 is `null` (its row is hidden), and the other rows still render. The test goes in
   Task 7.

---

### Task 1: Rule engine characterisation and instance detail

**Files:**
- Modify: `frontend/src/lib/poseRuleEngine.js`
- Test: `frontend/src/lib/__tests__/poseRuleEngine.test.js`

**Interfaces:**
- Produces two new finding fields, `finding.instanceDetails` and `finding.detailLines`:
  - `finding.instanceDetails: Array<{ startMs: number, endMs: number, durationMs: number, avg: Record<string, number> }>`
  - `finding.detailLines: string[]`, with one entry per instance when `rule.describe` exists, otherwise `[]`
- New optional rule field: `describe(detail) => string`.

- [ ] **Step 1: Write characterisation tests against the current engine.** Use a synthetic cache: a Map of
  ms → 33 landmarks at 33 ms spacing over 3 s, with a stub rule whose `detect` matches between 1000 and 2500 ms.
  Assert:
  - one finding;
  - `timestamps[0]` falls in the first matched frame at or after the 500 ms warm-up;
  - `instanceCount === 1`;
  - fall bump: with `{ outcome: 'fell', fallTimeMs: 2000 }`, severity goes from `important` to `critical` and
    `isFallProximal` is true;
  - a run shorter than `minDurationMs` produces no finding;
  - a `kind: 'win'` finding is never bumped.
- [ ] **Step 2: Run `npx vitest run src/lib/__tests__/poseRuleEngine.test.js`.** Expect PASS. These lock current
  behaviour.
- [ ] **Step 3: Add failing tests for the detail plumbing.** Have the stub `detect` return
  `{ matched: true, confidence: 0.8, leftBent: 110 }`, with `describe: (d) => \`held ${Math.round(d.durationMs / 100) / 10} s\``.
  Expect:
  - `finding.instanceDetails[0].avg.leftBent === 110`;
  - `durationMs === endMs - startMs`;
  - `finding.detailLines[0] === 'held 1.5 s'` for a 1000 to 2500 ms run;
  - a rule without `describe` gets `detailLines: []`.
- [ ] **Step 4: Implement it in `runRules`.** Per run, accumulate the numeric fields of each matched result,
  excluding `matched` and `confidence`, as a sum and count per key. Then average them on close.
- [ ] **Step 5: Run the full suite with `npx vitest run`.** Expect everything to PASS (baseline plus the new
  tests).

### Task 2: Primitives for toes, 3D angles and hips over feet

**Files:**
- Modify: `frontend/src/lib/posePrimitives.js`
- Test: `frontend/src/lib/__tests__/posePrimitives.test.js`

**Interfaces:**
- Produces:
  - `LM.LEFT_FOOT_INDEX = 31` and `LM.RIGHT_FOOT_INDEX = 32`
  - `angle3(a, b, c) => number | null`: the included angle in degrees at `b`, over `{x,y,z}`
  - `elbowAngle3(world, side) => number | null`
  - `shoulderAngle3(world, side) => number | null`: the elbow–shoulder–hip angle on that side
  - `hipInsideFeet(landmarks, scale, marginRatio = 0.13) => boolean | null`: `null` when either ankle or a hip
    isn't visible, or when the ankles span less than 17% of `shoulderWidth`. The geometry matches P04.

- [ ] **Step 1: Write failing tests.**
  - `angle3` on collinear points gives 180, and on an L shape gives 90.
  - `elbowAngle3` returns `null` when `world` is `null`.
  - `hipInsideFeet` returns true when the hip x is centred between the ankles, false when it is outside by 0.2 ×
    `shoulderWidth`, and `null` when one ankle has visibility 0.2.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement it.** World landmarks carry no visibility, so the angle helpers only null-check.
- [ ] **Step 4: Run `npx vitest run src/lib/__tests__/posePrimitives.test.js`.** Expect PASS.

### Task 3: Move segmenter and tracking gate

**Files:**
- Create: `frontend/src/lib/moveSegmenter.js`
- Test: `frontend/src/lib/__tests__/moveSegmenter.test.js`

**Interfaces:**
- Consumes `LM` from Task 2.
- Produces:
  - `segmentLimbs(cache, { aspect }) => { torso: number, limbs: { leftHand, rightHand, leftFoot, rightFoot } }`.
    Each limb is a `LimbTrack = { settles: Span[], moves: Move[], adjustments: number[], coverage: number }`:
    - `Span = { startMs, endMs, x, y }`
    - `Move = { limb: 'leftHand'|'rightHand'|'leftFoot'|'rightFoot', leaveMs, settleMs, distance }`, where
      `distance` is in torso lengths
    - `adjustments` holds the timestamps of re-settles within the adjustment distance band
  - `handMoves(seg) => Move[]`, sorted by `leaveMs`
  - `isMoving(track, ms) => boolean`: true when `ms` falls between settles (inside a move)
  - `assessTracking({ cache, seg, windowStartMs, windowEndMs, fallTimeMs, stillMs }) => { ok, reason, detectionRatio, longestGapMs, handMoveRate }`.
    `reason` is one of `null|'coverage'|'gap'|'rate'`, and `stillMs` is total still time from Task 4.

The approach mirrors the spike (`docs/movement-analyzer/spike-2026-12-06/segment.py`):
- Positions are in height units: `x * aspect` and `y`.
- `torso` is the median shoulder-mid to hip-mid distance.
- Use a 7-frame moving average, and a visibility floor of 0.3.
- A gap over 400 ms breaks a span.
- A limb is settled when its speed stays under the settle speed for at least the settle time.
- A move is the distance between consecutive settle centres, at or above `MIN_MOVE_TORSO`.
- An adjustment is a distance between `ADJUST_MIN_TORSO` and `MIN_MOVE_TORSO`.

Constants are named and commented. Starting values: `SETTLE_SPEED = 0.8` torso/s, `SETTLE_MS = 200`,
`MIN_MOVE_TORSO = 0.3`, `ADJUST_MIN_TORSO = 0.05`. Gate starting values: detection ratio ≥ 0.8, no gap over
1000 ms in the 3 s before the fall, at least 1 hand move per 4 s of non-still time. All of these get tuned in
Task 9.

- [ ] **Step 1: Write failing tests on synthetic traces at 33 ms spacing.**
  - A wrist that holds still for 1 s, travels 0.6 torso over 300 ms, then holds still for 1 s gives exactly one
    move, with `leaveMs` near 1000 and `settleMs` near 1300.
  - A toe that re-settles 0.1 torso away gives 0 moves and 1 adjustment.
  - ±0.02 torso jitter gives 0 moves.
  - A 600 ms frame gap in the middle of a hold does not create a move.
  - `assessTracking` gives `ok: false, reason: 'coverage'` when only 50% of the window's frames are present.
  - It gives `reason: 'gap'` for a 1500 ms gap ending 1 s before `fallTimeMs`.
  - It gives `ok: true` for a clean trace with moves every 2 s.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run `npx vitest run src/lib/__tests__/moveSegmenter.test.js`.** Expect PASS.

### Task 4: Static measures (M1 to M4)

**Files:**
- Create: `frontend/src/lib/clipMeasuresStatic.js`
- Test: `frontend/src/lib/__tests__/clipMeasuresStatic.test.js`

**Interfaces:**
- Consumes Tasks 2 and 3.
- Produces `computeStaticMeasures({ cache, worldCache, seg, scale, context, trackingOk }) => { armOpen, stillness, feet, hipsOverFeet }`:
  - `armOpen: { checkedMs, openShare, longestBelow: { startMs, endMs } | null, phases: string[] } | null`.
    It is `null` when `checkedMs === 0`.
  - `stillness: { stillShare, stillMs, longPauses: Array<{ startMs, endMs }> }`.
    - A pause is at least 3000 ms with hip speed under the S01 rest speed, 0.05.
  - `feet: { placements, adjustmentsPerPlacement, worst: { ts, adjustments } | null, trackedFeet: string[] }`.
  - `hipsOverFeet: { checkedMs, insideShare } | null`. It is `null` unless `context.wallAngle` is `'vertical'` or
    `'overhang'`, and `null` when `checkedMs === 0`.

How M1 works:
- Check frames that fall inside any foot move `[leaveMs, settleMs]`.
- When `trackingOk`, also check frames in `[settleMs, settleMs + 500]` after each hand move.
- The holding arm is the side whose 2D wrist `y` is smaller (higher).
- A frame counts as open when `elbowAngle3 >= 130 && shoulderAngle3 >= 120`.
- `phases` is `['feet']`, or `['feet', 'grip']` when hand moves are included.

M4 is measured during still frames with both ankles visible, using `hipInsideFeet`.

- [ ] **Step 1: Write failing tests.**
  - M1, all open: a foot move from 1000 to 2000 ms with world arms at 170° and 150° gives `openShare === 1` and
    `longestBelow === null`.
  - M1, half bent: with the arm at 100° for half the span, `openShare` is about 0.5 and `longestBelow` covers the
    bent half.
  - M1, no world landmarks: a `worldCache` with no entries gives `armOpen === null`. This is Review focus 2.
  - M2: a 4 s still stretch gives one `longPauses` entry.
  - M3: one foot always at visibility 0.1 gives `trackedFeet` of length 1. Review focus 3.
  - M4 on vertical: a centred hip gives `insideShare === 1`.
  - M4 on slab: gives `null`.
  - M4 with one foot invisible: gives `null`. Review focus 3.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run, expect PASS.**

### Task 5: Move measures (M5 to M7)

**Files:**
- Create: `frontend/src/lib/clipMeasuresMoves.js`
- Test: `frontend/src/lib/__tests__/clipMeasuresMoves.test.js`

**Interfaces:**
- Consumes Tasks 3 and 4.
- Produces `computeMoveMeasures({ seg, tracking, context, armOpenAt }) => { feetSetBeforeReach, supportingHand, fallMove } | { feetSetBeforeReach: null, supportingHand: null, fallMove: null }`.
  - `armOpenAt(startMs, endMs) => number | null` returns the open share in a window. Task 4 exports it as
    `makeArmOpenAt({ cache, worldCache })`.
  - The function returns all nulls unless `tracking.ok`.
  - `feetSetBeforeReach: { reaches, feetSet, reachList: Array<{ leaveMs, feetSet: boolean, lastFoot: 'left'|'right'|null }> }`.
    For each reach:
    - `feetSet` means neither foot `isMoving` anywhere in `[leaveMs, settleMs]` (R3);
    - `lastFoot` is the foot whose most recent move ended within 3000 ms before `leaveMs`.
  - `supportingHand: { reaches, overOneSecond, supportMovingMs: number[], reachDurationsMs: number[] }`.
    - `supportMovingMs[i]` is how long the other hand spent moving during reach `i`.
    - `overOneSecond` counts reaches where that time is over 1000 ms (R2).
  - `fallMove: { leaveMs, supportMovingMs, feetSet, armOpenShare, average: { supportMovingMs, feetSetShare, armOpenShare } } | null`.
    - The fall move is the last hand move with `leaveMs <= fallTimeMs`, and `fallTimeMs - leaveMs <= 3000`.
    - The average is taken over the other reaches.
    - It is `null` when `context.outcome !== 'fell'`, when no such move exists, or when `tracking.reason === 'gap'`.

- [ ] **Step 1: Write failing tests.**
  - With tracking not ok, all three are null.
  - Two reaches where a foot moves during the second: `feetSet === 1` and `reachList[1].lastFoot` is set.
  - The other hand moving for 1200 ms during a reach gives `overOneSecond === 1`.
  - A fall at 5000 ms with a reach that left at 4200 ms gives `fallMove.leaveMs === 4200`, and an average over the
    remaining reaches.
  - A fall marked with no hand move in the prior 3 s gives `fallMove === null`. This is Review focus 1.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run, expect PASS.**

### Task 6: References and clip history

**Files:**
- Create: `frontend/src/lib/clipReferences.js`
- Create: `frontend/src/lib/clipHistory.js`
- Test: `frontend/src/lib/__tests__/clipReferences.test.js`
- Test: `frontend/src/lib/__tests__/clipHistory.test.js`

**Interfaces:**
- `clipReferences.js` produces:
  - `REFERENCES`: entries `{ id, claim, kind: 'number'|'direction', value?, unit?, source: { authors, year, title, url }, population, setting, verified }`
  - `getReference(id) => ref | null`, which returns null for unverified entries
  - `sourceLine(ref) => string`
- It holds exactly R1, R2, R3 and R4 from the spec, with the spec's text for population and setting.
  - R1 sets `value: { elbow: 130, shoulder: 120 }`.
  - R2 sets `value: 1000`, `unit: 'ms'`.
  - R3 sets `value: true`.
  - R4 is a direction with no value.
  - All four are `verified: true`.
- Source lines use this exact copy:
  - R1 to R3: `Coach-set threshold, validated on 4 experienced climbers (Beltrán et al. 2023)`
  - R4: `9 experienced climbers vs 9 beginners on a vertical wall (Asakawa & Sakamoto 2019)`
- `clipHistory.js` produces:
  - `loadHistory() => Entry[]`
  - `recordClip(entry) => Entry[]`, which upserts by `entry.key` and keeps the last 30
  - `clipKey({ name, size, trimStartMs, trimEndMs }) => string`
  - `historyAverage(history, { wallAngle, excludeKey, pick }) => number | null`, which is `null` with fewer than
    3 matches
- `Entry = { key, date, context: { wallAngle, venue, discipline, grade, outcome }, values: { armOpenShare, stillShare, adjustmentsPerPlacement, hipsInsideShare, feetSetShare?, supportOverOneShare? } }`
- The storage key is `coretriage:movementAnalyzer:clipHistory`. Use the try/catch pattern from
  `findingFeedback.js`.

- [ ] **Step 1: Write failing tests.**
  - `getReference('R4').kind === 'direction'`, and `getReference('R4').value` is undefined.
  - Setting a test entry to `verified: false` makes `getReference` return null. Mutate a copy through an exported
    test helper `_withReferences`.
  - Recording 31 entries keeps 30.
  - Recording the same key twice with different focus keeps 1 entry, holding the newer values. This is Review
    focus 4.
  - `historyAverage` with 2 matching entries is null; with 3 it is their mean.
  - Entries with a different `wallAngle` are ignored.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run, expect PASS.**

### Task 7: Rows, the ClipNumbers component, and wiring

**Files:**
- Create: `frontend/src/lib/clipNumbersRows.js`
- Create: `frontend/src/components/ClipNumbers.jsx`
- Test: `frontend/src/lib/__tests__/clipNumbersRows.test.js`
- Modify: `frontend/src/components/MovementAnalyzer.jsx`
  - in the inference loop near :500, cache `result.worldLandmarks` in a parallel `worldCache` Map;
  - after the rule engine near :632, compute the measures and record history;
  - store the file name and size in a ref when the file is picked, near :348;
  - pass the new props at :1133;
  - fix the "Film from ~45°" and "10 ft back" tips in `RecordingTips`;
  - add a hands-tracking line to `ClipQualityChip`.
- Modify: `frontend/src/components/AnalysisReport.jsx`, to render `<ClipNumbers>` first, before
  `MovementScoreCard`.
- Modify: `frontend/src/workers/poseWorker.js`, a comment-only fix: lite becomes full.

**Interfaces:**
- `buildNumberRows({ staticM, moveM, tracking, context, history, key }) => Row[]`.
  - `Row = { id: 'M1'|'M2'|'M3'|'M4'|'M5'|'M6', title, value, comparison: string | null, source: string | null, timestamps: number[] }`.
  - Rows whose measure is null are left out.
  - The order follows `context.focus`:
    - `arms` puts M1 first;
    - `feet` puts M3 then M5;
    - `hips` puts M4;
    - `sequencing` and `dynamic` put M5 and M6 first when present.
  - Otherwise the order is M1 to M6.
- `trackingNote(tracking) => string | null`. When tracking isn't ok it returns this exact copy:
  `Couldn't follow your hands well enough on this clip to break it into moves. Filming closer and from the side helps.`
- `ClipNumbers({ rows, fallMove, trackingNote, onJumpTo })`:
  - a `.ct-surface` card headed "Your numbers";
  - each row shows the title, the value in burnt orange, the comparison, the source in muted small text, and a
    jump button for each timestamp;
  - a fall-move block shows when `fallMove` is set.

Row copy, as `title`, `value` (comparison):
- **M1:** "Arm open while setting feet", `${pct}% of the time`.
  - Comparison: `Coach-set target: elbow at least 130° and shoulder at least 120° while your feet move`.
  - Add the history line when it exists.
- **M2:** "Time spent still", `${pct}% of the clip`. Comparison: the history line only.
- **M3:** "Foot adjustments", `${n.toFixed(1)} per placement`. Comparison: the history line only.
- **M4:** "Hips between your feet", `${pct}% of still time`. Comparison: the history line only.
- **M5:** "Feet set before reaching", `${feetSet} of ${reaches} reaches`.
  - Comparison: `Coach-set target: both feet stay put through the reach`.
- **M6:** "Other hand stayed put", `${reaches - over} of ${reaches} reaches`.
  - Comparison: `Coach-set target: the supporting hand moves for no more than 1 second`.
  - A second muted line, with no reference: `Your reaches took ${median} s on average`.
- **History line:** `Your last ${n} ${wallAngle} clips: ${avg}`.

The R4 direction appears once under M1 as a plain sentence: `Experienced climbers keep the supporting arm
straighter than beginners do.` Its R4 source line goes beneath.

- [ ] **Step 1: Write failing tests for `buildNumberRows` and `trackingNote`.**
  - `focus: ['arms']` puts M1 first.
  - `focus: ['feet']` gives the order M3, M5.
  - A slab context leaves M4 out. This is Review focus 5.
  - `moveM` all null leaves M5 and M6 out, and `trackingNote` returns the exact copy.
  - Fewer than 3 history entries gives no history line.
  - No row string contains `—`.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement `clipNumbersRows.js` and `ClipNumbers.jsx`, then wire them in.**
  - The analyzer computes measures inside the existing `try` around the engine, so a throw logs and the report
    still shows the rule cards.
  - Hold the measures in new state, `clipNumbers`, which resets alongside `findings`.
- [ ] **Step 4: Run `npx vitest run` and `npm run build` in `frontend/`.** Expect all tests to PASS and the build
  to succeed.

### Task 8: Rule copy pass, detail lines, and the owner review checkpoint

**Files:**
- Modify: all 28 files in `frontend/src/lib/poseRules/`, plus `FindingCard` in
  `frontend/src/components/AnalysisReport.jsx`, which shows `finding.detailLines[0]` under the cue when present.
- Create: `docs/movement-analyzer/copy-review-2026-12-06.md`, a side-by-side table of old and new copy per rule
  for `cue`, `whyItMatters`, `howToFix` and `whenYouSeeIt`.
- Test: `frontend/src/lib/__tests__/ruleCopy.test.js`

**Interfaces:**
- Consumes `describe(detail)` from Task 1.
- `describe` lines contain only durations and timestamps, never degrees.

The rewrite covers:
- all copy rules from Global constraints;
- removing invented numbers, for example "three shuffles … two extra moves" and "5-second hesitation … next 3
  moves";
- reframing route beta (which technique a move needs) around what the body did and what to notice.

Add `describe` to the rules where a duration means something:
- S01, W04, H04 and S05: `Held for ${s} s`
- K03: `${n} foot resets in a row`, if `detect` returns a count; otherwise skip it

- [ ] **Step 1: Write a failing test.** Import every rule and assert that none of
  `cue`/`whyItMatters`/`howToFix`/`whenYouSeeIt` contains `—`, matches `/\b[A-Z]{3,}\b/` (ID-like tokens such
  as S01 are excluded), or contains `°`.
  Each `describe` line, run on `{ durationMs: 1500, avg: {} }`, must not contain `°`.
- [ ] **Step 2: Run, expect FAIL.** Current copy has capitals such as "AND" and "WAS".
- [ ] **Step 3: Rewrite the copy, add the `describe` functions, render the detail line, and write the review doc.**
- [ ] **Step 4: Run `npx vitest run`, expect PASS.**
- [ ] **Step 5: Owner review checkpoint.** Stop here and ask the owner to review
  `docs/movement-analyzer/copy-review-2026-12-06.md`. Apply their edits before Task 9 ends. This is blocking.

### Task 9: Real-clip fixture, gate tuning, and preview check

**Files:**
- Create: `docs/movement-analyzer/spike-2026-12-06/`, copying `extract.py`, `segment.py`, `trace.png` and
  `check.jpg` from the session scratchpad spike folder, as a record.
- Create: `frontend/src/lib/__tests__/fixtures/img8172-window.json`
- Test: `frontend/src/lib/__tests__/clipMeasuresReal.test.js`

- [ ] **Step 1: Run IMG_8172 in the preview.** `preview_start` the dev server, then upload
  `~/Desktop/IMG_8172.MOV` with this context:
  - board, overhang;
  - outcome fell at about 0:51;
  - trim 0:17 to 0:53.
  Temporarily expose the post-sanity cache and world cache on `window.__clipDebug`, gated behind the existing
  `DEBUG` flag. Export a 10 s window (about 0:30 to 0:40) to the fixture with coordinates rounded to 4 decimals.
- [ ] **Step 2: Tune the gate constants on the real run.** Expected on this clip: hand tracking fails the gate,
  and M1 to M4 produce numbers. Write the fixture test to pin that:
  - `segmentLimbs` gives at least one foot move;
  - `computeStaticMeasures` gives non-null `stillness` and `feet`;
  - `assessTracking` over the full clip's detection stats, stored in the fixture as metadata, gives
    `ok: false`.
- [ ] **Step 3: Run `npx vitest run` and `npm run build`.** Expect PASS and success.
- [ ] **Step 4: Preview check.** Confirm all of the following:
  - "Your numbers" renders with the M1 to M4 rows (M4 shows on overhang);
  - the tracking note shows;
  - source lines show;
  - the jump buttons seek the video;
  - the rule cards show the new copy and detail lines;
  - `read_console_messages` shows no errors.
  Take a screenshot for the owner. Then remove or keep the `window.__clipDebug` hook, behind `DEBUG` only.
