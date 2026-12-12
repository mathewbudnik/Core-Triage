# Phase 4: Injury check

Part of the dark redesign (`2026-12-11-dark-redesign-design.md`). This phase rebuilds the injury check to the mockups `docs/mockups/desktop-check.jpg` and `docs/mockups/phone-home-and-check.png`, plus the diagnosis screen, which has no mockup.

## Why

Today you tap the body and a popup asks you to confirm. Then the map disappears and every question sits on one long form. The mockup keeps the map in view and asks one question at a time in a panel beside it. That's calmer, especially on a phone, and the picked spot stays in front of you while you answer. The user chose the panel on 2026-12-12 ("go with the panel, make the calls").

## Goals

- **Map and panel:** the body map stays on screen for the whole check. One question at a time in a step panel with a segmented progress bar.
- **Desktop and phone:** on desktop the panel sits beside the map. On phones and tablets it is a bottom sheet over the map.
- **Diagnosis:** a dark, card-based diagnosis screen with the same content as today.
- **Motion:** the redesign doc's moments. Tapping a region fills it in 160ms and the panel slides in. Front and Back turn the figure.

## Non-goals

- No changes to triage logic, the questions, the chip values, the API payload or the rehab-plan flow. The payload sent to `/api/triage` must be identical to today's for the same answers.
- No photos on the check or the diagnosis (parent spec).
- No Check entry in the sidebar or tab bar. Phase 1 settled the navigation, so the check is still reached from Home, Recover and the landing page.
- Recover's own diagnosis (`TriageDiagnosis.jsx`, used by `RecoverActiveView`) is phase 8.

## Anti-goals

- A diagnosis that reads differently from today's, or a question that's lost or reworded.
- A step you can't go back from.
- Anything that hides the "see a professional" path for severe results.

## Layout

**Page header.** The card label `INJURY CHECK` with the h1 "Where does it hurt?". The shell hides its own "Injury check" title on `/triage`, as it does on logged-in Home, so the page has one h1.

**From 1024px (lg).** Two columns:
- **Left:** a card holding the map, with the Front/Back segmented control at its top.
- **Right, about 400px:** the step panel card, and under it a small info card. The info card has a green dot and the text "A few quick questions, about two minutes. You get the likely injury, the signs that mean stop, and a rehab plan you can start today."

**Below 1024px.** The map is full width with the hint "Tap where it hurts. Use Back for your back, glutes and hamstrings." under it.
- **Opening the sheet:** tapping a region opens the step panel as a glass bottom sheet (the existing `ct-glass-sheet` and `SPRING.sheet`). The sheet stays open from step to step.
- **Closing the sheet:** close (X, a tap on the scrim, or Esc) keeps your answers. A "Continue: {region}" button under the map reopens the sheet at the step you were on.

## The step panel

Steps, in order: Area, How it started, What you were doing, Finger details (Finger only), How bad it is, Anything else. That's 5 steps, or 6 for a finger.

Each step shows:
- the label `STEP n OF N`
- the progress bar: N segments, each filled green up to and including the current step
- the step title
- the step's controls

| Step | Title | Controls | Moves on |
| --- | --- | --- | --- |
| Area, nothing picked | Tap where it hurts | The hint text | Picking a region |
| Area, picked | The region's label, e.g. "Biceps", with the zone above it as an orange label, e.g. `ELBOW` | The zone's existing "Checked as…" sentence | Next |
| Area, head | Head | The existing "doesn't cover head injuries" text | No Next |
| How it started | When did it start? | Onset chips | Picking one (after 180ms) |
| What you were doing | What were you doing? | The region's mechanism chips | Picking one (after 180ms) |
| Finger details | Finger details | Today's `TriageFingerDetails` | Next, or Skip |
| How bad it is | How bad is it right now? | `PainSlider` | Next |
| Anything else | Anything else? | The region's signal chips, multi-select, with "Pick any that fit, or skip this." | Get my guidance |

- **Back:** every step after Area has a Back button at the top left of the panel, which returns to the previous step with your answers kept.
- **Changing area:** tapping the map during any step jumps to Area with the new pick. Answers stay where they still apply:
  - onset and pain are kept
  - mechanism is cleared if the new region uses a different mechanism list
  - finger details are cleared when leaving Finger
  - signal chips are cut to the ones the new region offers
- **Submitting:** "Get my guidance" sends the same payload as today. While it waits, the panel shows the existing diagnosis skeleton. Errors show in the panel above the button, as today.

## Diagnosis

After a result, the check is replaced by a full-width diagnosis page, one column, max width about 720px. Its sections, in order:

1. **Answers card:** the existing answers strip (area, onset, pain, mechanism, signals). It has two actions:
   - "Edit answers" returns to the panel at How it started, with every answer kept and the result cleared.
   - "New check" resets everything back to the empty map.
2. **Severe results only:** a red-flag card in `danger` comes first, with the red-flag text and "Find urgent care".
3. **Hero card:**
   - the severity label coloured by level: mild `primary`, moderate `accent`, severe `danger`
   - the likely injury as the card's h2
   - the "why" sentence
   - the do and avoid chips
4. **Other possibilities card:** the existing differentials.
5. **Actions:** "Open my rehab plan" for non-severe results. The download button stays as it is.

The content builders in `TriageWizard.jsx` (`buildHero`, `buildAnswersStrip`, `buildDifferentials`, `buildGuidanceText`) keep their output. Only the presentation changes. The diagnosis keeps today's saving to history, rehab plan creation and `saveLastTriage` behaviour.

## Map

- **Picked region:** filled with `accent` (orange), as in the mockup. Hover is a faint orange tint. The fill keeps today's 160ms transition.
- **Front/Back:** uses `ui/Segmented`. Switching turns the figure: it fades and narrows to `scaleX(0.92)` and back over `TIMING.standard`.
- **Reduced motion:** no turn and no slide, only instant changes.
- **Popup:** the old "You picked" popup in `BodyDiagram` goes. The panel or sheet replaces it.

## Routes

`/triage` is the only route. `/triage/card` and `/triage/results` redirect to `/triage`, replacing the history entry. Step and result live in component state, as the result does today, so a refresh starts over.

## Motion

| Moment | Spec |
| --- | --- |
| Step change | The new step slides 24px in from the direction of travel, with opacity, over `TIMING.standard` |
| Progress segment | Fills over `TIMING.quick` |
| Sheet | Uses `SPRING.sheet` |
| Diagnosis cards | Rise in, staggered 60ms |

All of these go through `useReducedTransition` or `useReducedMotion`.

## Testing

- **Payload:** for the same answers, the payload is identical to today's, both for an elbow flow and for a finger flow with finger details.
- **Step counts:** 5 for elbow, 6 for finger. The progress bar has that many segments.
- **Head:** shows the head text and no Next.
- **Changing area:** keeps the valid answers and clears the invalid ones, per the rules above.
- **Back:** returns to the previous step with the answer still selected.
- **Layout:**
  - At lg, the panel renders beside the map with no dialog.
  - Below lg, picking opens a dialog.
  - Closing the dialog keeps the answers.
  - "Continue: {region}" reopens it.
- **Diagnosis:**
  - Severe shows the red-flag card and "Find urgent care", with no "Open my rehab plan".
  - "Edit answers" returns to How it started with answers kept.
  - "New check" resets.
- **Redirects:** `/triage/card` redirects to `/triage`.
- **Existing tests:** the `BodyDiagram` tests are updated, not deleted (keyboard regions, Space, back-view area, head).
- **Browser checks:** at 375, 768, 1024 and 1440, against the local backend only.

## Files

- **Removed** (no other users): `triage/TriageSectionCard.jsx`, `triage/TriageSummaryPill.jsx`, `triage/TriageRegionPill.jsx`, `hooks/useTriageAutoscroll.js`.
- **Under 500 lines:** every file stays under 500 lines. `TriageWizard.jsx` (544 lines today) is split so the diagnosis view and the guidance download each get their own file.

## Calls I made (the user said "make the calls")

1. One-question panel instead of the single form.
2. Picked region in orange, per the mockup.
3. No Check tab in the navigation.
4. Diagnosis as its own full-width page, not squeezed into the panel.
5. "Continue: {region}" button to reopen a closed sheet.
6. Single-choice steps auto-advance after 180ms, with Back always available.
7. The info card copy says "A few quick questions", because finger checks have six steps, not five.
8. Edit answers resumes at How it started.

## Decisions from the builder check

A reviewer read this doc as the builder would. These answers are my calls, made under the user's "make the calls".

1. **"Find urgent care"** behaves exactly as today: it opens `/recover` with the result, the same handler as before. Changing where it goes is out of scope.
   - On severe results the red-flag card is the first thing on the page, above the answers card.
2. **Answered single-choice steps** (onset, mechanism) show a Next button whenever they have an answer.
   - Auto-advance happens only when you pick a new chip.
   - Re-tapping the selected chip keeps it selected and does not advance. That is `ChipGroup`'s existing single-choice behaviour; if it toggles off today, the panel passes the value through so it can't be cleared.
   - After a change of area, Next simply walks the steps in order.
3. **Mechanism after a change of area** is cleared only if its value isn't in the new region's mechanism list. This is the precise version of today's lower/upper rule.
   - Finger details are cleared when the area stops being Finger.
   - Picking Finger again starts with empty details.
4. **State keeps two things:** the tapped region (`{ id, label, zone }`) for the panel title, and `form.region` (the zone) for the payload.
   - The map fills every polygon of the picked zone, in whichever view (Front or Back) has them, as today.
   - "Edit answers" keeps the pick. "New check" clears it.
5. **Tapping the map:**
   - Tapping the picked zone again doesn't deselect it. It just shows Area.
   - Tapping Head shows the head text on Area with no Next. It leaves the earlier zone and answers untouched until a body region is picked.
   - The progress bar keeps the step count of the last body region, or 5 if none.
6. **Changing area below lg:** the sheet is modal, so to change area you close it and tap the map.
   - The Area step in the sheet has a "Pick a different area" button that closes the sheet.
   - "Edit answers" on a phone opens the sheet at How it started.
7. **`PainSlider`** is unchanged, since Readiness shares it. The pain step's Next button advances; `onCommit` isn't needed.
8. **Breakpoint:**
   - **Detection:** a JS media query hook (`useMediaQuery('(min-width: 1024px)')`, from the Home polish branch) picks between the inline panel and the sheet, so only one mounts.
   - **Resizing:** state is held in `TriageTab`, so crossing 1024px mid-check keeps the step.
   - **Tests:** they mock `matchMedia`.
