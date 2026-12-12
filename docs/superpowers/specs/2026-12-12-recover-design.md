# Phase 8a: Recover

Part of the dark redesign (`2026-12-11-dark-redesign-design.md`). Phase 8 was split on 2026-12-12: 8a rebuilds Recover to a new mockup, and 8b is a consistency pass on everything else (History, Settings, About, auth, modals, landing). The user approved the mockup `docs/mockups/recover/desktop.jpg` and `phone.jpg` (source `mockup.html`) and said "go with it, make the calls".

## Why

Recover is a main tab, but it still uses the pre-redesign layout: ruled rows, thin strips and a long diagnosis column. Home, Train and Progress are now card dashboards. Recover should read like Train's sibling: today's work first, then where you are in the rehab, then what the check said.

It also has a bug. A check that was run in the current browser tab (`sessionStorage`) overrides the signed-in user's saved rehab plan, so Recover can name a different injury from the Home card. The test account shows "Elbow" on Recover and "Finger rehab, day 28" on Home.

## Goals

**Page header.** The label `RECOVER` sits above the h1 `{Region} rehab`, for example `Elbow rehab`. On desktop a `New injury check` secondary button sits on the right and links to `/triage`. App.jsx blanks the shell title on `/recover`, so there's one h1.

**Desktop layout** (from 1024px): `grid-cols-[1.45fr_1fr] gap-4 items-start` inside `max-w-5xl`, with page padding `px-4 md:px-8 py-6 md:py-10`.
- The left column holds the Today card.
- The right column stacks three cards: Your rehab, Last 7 days, and From your check.

**Below 1024px:** one column in the order Today, Your rehab, Last 7 days, From your check. The `New injury check` button is hidden; the footer link covers it.

**Footer line:** `Something new hurts? Run another check. Your current plan stays.` The phrase "Run another check" links to `/triage`. This keeps today's copy.

### Today card

Mirror Train's `SessionCard` look.
- **Header text:**
  - label `TODAY` in `text-primary`;
  - title: the phase name;
  - subline: `{n} exercises. Keep pain at 3 out of 10 or lower.` (`1 exercise.` when there's one).
- **Progress ring:** `ui/Ring`, size 56, stroke 6, on the right. It is orange (`COLORS.accent`) while in progress and green (`COLORS.primary`) when all are done, as in Train. Its centre reads `{done}/{total}`, and its aria-label is `{done} of {total} exercises done`.
- **Rows:** a round check, then the name, then the dose, then a chevron. Done rows show a green filled check with the tick, and the name is muted and struck through.
  - The dose is short, `{sets} × {reps}`, for example `3 × 12`. The frequency moves into the open detail.
  - Tapping the check toggles it. The toggle behaviour, aria-label and aria-pressed are the same as today, and the fill-then-tick motion is kept.
  - Tapping the rest of the row opens the details, as today: the body highlight with "Works", `Should feel` (green), `Stop if` (`text-danger`), `Move on when`, the frequency line, and `Watch a demo`.
- **No exercises for this phase:** the Today card isn't rendered. From your check moves to the left column, and the header subline reads `Read the guidance below and follow the plan it gives you.`

### Phase names

Phase names come from the guide at the top of `data/exercises.js`:

| Phase | Name | Weeks |
|---|---|---|
| 1 | `Protect` | `Weeks 1 to 2` |
| 2 | `Rebuild strength` | `Weeks 3 to 6` |
| 3 | `Return to climbing` | `Week 7 on` |

### Your rehab card

- Label `YOUR REHAB`, then three steps:
  - **Done:** a green filled circle with a check.
  - **Current:** a green outlined circle with the number. On the right, `Day {d} of {len}` in `text-primary`, and under the weeks line a 6px progress bar filled `d/len`.
  - **Next:** a `bg-tile` circle with the number, in muted text.
- **Phase 3:** it has no end date, so its bar caps at 100% and the label still reads `Day {d} of 28`.
- **The one celebration:** it moves here from `RecoverRecoveringStrip`. On the first visit after a new phase starts, the current step's bar springs in and a line appears under the card's steps: `Phase {n-1} done. Phase {n} starts today.` It uses the same `useJustAdvanced` localStorage logic and the same `SPRING.celebrate`.

### Last 7 days card

- **Header text:** the label `LAST 7 DAYS`, then a big number `{count}` followed by `of 7 days with exercises done`.
- **Day tiles:** seven tiles, oldest to newest, from `last7.days`. A done day is `bg-primary` and the rest are `bg-tile`. Today's tile has a green outline.
- **Weekday letters:** the letter under each tile is computed from the user's local date (today is the last tile).
- **Screen readers:** an sr-only sentence lists the days done.
- **When it shows:** only when the server sent `last7`, meaning the user is signed in with a saved plan.

### From your check card

- **Label:** `FROM YOUR CHECK`.
- **Always visible:** `ResultsHero` (the severity line, title, lead, do and don't chips, and "Why this might be you"), plus the plan's `When to escalate` list if present. That list is shown with its red heading, as in `ActionPlan`.
- **Behind a disclosure:** the rest of `ActionPlan`, minus `When to escalate`, and `OtherPossibilities`.
  - The toggle reads `Show the full guidance`, or `Hide the full guidance` when open.
  - It uses `aria-expanded`, and the content animates in with a height and opacity change (`TIMING.quick`).
- **Under the guidance, as today:** the saved-to-history banner (signed in with a just-saved check), or the `Keep this plan` log-in block (signed out).
- **Without a diagnosis in hand** (signed in with a plan but no check in this tab): the card shows the region and phase line only, `Your plan started on {date}.`, and a link `Run a new check`. No guidance is invented.

### Empty state (no active injury)

- **Header:** label `RECOVER`, h1 `No active injury`.
- **Cards:** a two-column grid on desktop, one column below 1024px.
  - **Start card,** spanning the full width: the existing copy, `When something flares up, the injury check takes about two minutes. It tells you when to stop and see someone, and when you can rehab it yourself.`, plus `btn-primary` `Start an injury check`.
  - **How the check works:** label `HOW THE CHECK WORKS`, then the three steps as numbered circles like Your rehab's `next` style. The copy is today's.
  - **Past checks:** label `PAST CHECKS`, then a list of region and date, or today's empty copy.
- **No photo.** The parent spec limits photos to Home, Coach, the landing page and the ambient background.

### Data source (the bug fix)

Pick what Recover shows in this order:

1. **Signed in with a saved plan** (`getRehabPlan` returned `plan`): the plan's region and start date drive the page.
   - The diagnosis in hand (nav state or `sessionStorage`) is shown only when its region equals the plan's region. Otherwise no diagnosis is shown, and the From your check card takes its no-diagnosis form.
2. **Otherwise,** a diagnosis in hand (nav state, then `sessionStorage`). This covers signed-out users and a signed-in user right after a check.
3. **Otherwise,** the most recent qualifying past check (today's `isActiveTriage`).
4. **Otherwise,** the empty state.

Put this in a pure function `pickRecoverSource({ user, plan, diagnosis, diagnosisForm, cached, recent, now })` in `lib/recoverSource.js`. It returns `{ kind: 'active', triage, diagnosis, diagnosisForm, fromPlan } | { kind: 'empty' }`, and is unit-tested.

### Copy fix

Bucket titles from the API can contain ` — ` (an em dash), for example `Acute tissue injury — consider evaluation`. The rule is no em dashes in UI text.
- Add a display helper, `plainTitle(title)` in `lib/qualifierGlossary.js`. It replaces ` — ` with `. ` and capitalises the next letter.
- `ResultsHero` applies it to the base title, so the injury check also gets the fix.
- It's unit-tested.

## Non-goals

- No backend change, and no change to `api.js`.
- No change to how exercises are stored or toggled (`useRehabProgress`).
- The exercise content isn't touched.
- The injury check's own layout isn't touched. Only `ResultsHero` gets the title helper.

## Anti-goals

- **Hiding safety information.** The severity, the don't chips and `When to escalate` are always visible.
- **Showing guidance for a different injury than the plan on screen.**
- **Inventing a diagnosis** when none is in hand.
- **A second celebration,** or confetti.
- **Emojis, code-drawn art, or AI-slogan headlines.**

## Motion

Use `lib/motion.js`, and keep everything instant under reduced motion.
- Cards enter with `stagger(i)`, as on Progress.
- The ring draws from 0.
- The phase bar fills from 0.
- The disclosure animates its height.
- The celebration uses `SPRING.celebrate`, as today.

## Testing

- **`pickRecoverSource`:** each branch, including the plan-versus-cache mismatch, which is the bug.
- **`plainTitle`:** em dash, no dash, and non-string input.
- **Today card:**
  - the ring label and count;
  - the dose format;
  - the check toggles call `onToggle` with the same key shape;
  - the detail opens with the frequency;
  - no exercises means no card.
- **Your rehab:**
  - the three states for phases 1, 2 and 3;
  - `Day d of len`;
  - phase 3 caps at 100%;
  - the celebration line appears only after an advance. This ports `RecoverRecoveringStrip.test.jsx`.
- **Last 7 days:** the count, seven tiles, today outlined, and weekday letters for a fixed date.
- **From your check:**
  - the hero and escalation are visible;
  - the rest is hidden until the toggle;
  - the no-diagnosis form;
  - the log-in block when signed out.
- **Recover page:** one h1; header text for the active and empty states; desktop order versus phone order (mock `matchMedia`); the empty state's three cards.

## Files

- **New:**
  - `lib/recoverSource.js` and its test;
  - in `components/recover/`: `TodayCard.jsx`, `ExerciseRow.jsx` (replacing `RecoverExerciseCard.jsx`), `RehabPhasesCard.jsx`, `LastSevenCard.jsx`, `CheckGuidanceCard.jsx`, plus tests.
- **Rewritten:** `RecoverTab.jsx`, `RecoverActiveView.jsx`, `RecoverEmptyView.jsx`.
- **Edited:** `App.jsx` (title), `lib/qualifierGlossary.js` and `components/TriageDiagnosis.jsx` (`plainTitle`).
- **Removed:** `RecoverExerciseCard.jsx`, `RecoverRecoveringStrip.jsx` and its test, once their behaviour has moved. `SectionHeading`, `TickNumber` and `Photo` stay if other pages use them.

## Calls I made

1. **Phase names** come from the exercise library's own guide.
2. **The guidance is shortened,** with the safety parts always visible.
3. **A signed-in user's saved plan wins** over a check from this browser tab.
4. **The dose shows as `3 × 12`.** The frequency moves into the detail.
5. **The empty state keeps its copy and loses the photo.**
6. **`plainTitle` fixes the em dash** on the injury check too.

## Decisions from the builder check

1. **A severe result takes priority.** `TriageTab` creates no rehab plan for a severe result, because severe means see a professional. These rules replace "Data source" rule 1 where they conflict.
   - **A diagnosis just submitted wins.** A diagnosis that arrived in navigation state (`location.state.triageResult`, meaning a check just submitted) always drives the page, even when a saved plan exists for another region. Only a diagnosis read from `sessionStorage` loses to a plan for a different region. That second case is the bug.
   - **A severe diagnosis that drives the page** (`result.severity.level === 'severe'`), from any source, gets the severe layout:
     - the header label `RECOVER` and the h1 `{Region} check`;
     - the From your check card at full width with the full guidance open by default;
     - no Today card, no Your rehab card and no Last 7 days card;
     - the footer line.
   - `pickRecoverSource` returns `kind: 'severe'` for this case.
   - The mockup's severe sample with a rehab ladder is illustrative data only.
2. **Dose on the row.** Show the short dose only when `sets` is a whole number and `reps` matches one of these patterns:
   - `^\d+( reps)?$`, shown as `{sets} × {n}`, for example `3 × 15`;
   - `^\d+s( hold)?$`, shown as `{sets} × {n}s`, for example `5 × 30s`.
   
   Otherwise the row shows no dose. The open detail always has the full line: `{sets} sets of {reps}` plus `, {frequency}` when present. This is today's dose text. Put it in a pure helper, `shortDose(exercise)`, with tests over real rows from `data/exercises.js`.
3. **Phase 3 label.** Phase 3 has no end. While `day_in_phase` is 28 or less, the label reads `Day {d} of 28`. After that it reads `Day {d}`, and the bar stays full.
4. **Loading state.** While loading, the page shows the header label `RECOVER`, an sr-only h1 `Recover`, and today's spinner, so there's always one h1.
5. **Region names.** The region is used as given (`Lats rehab`, `General rehab`), with no display map.
