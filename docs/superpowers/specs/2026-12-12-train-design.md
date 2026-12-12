# Phase 5: Train

Part of the dark redesign (`2026-12-11-dark-redesign-design.md`). This phase rebuilds the Train page to the mockups `docs/mockups/desktop-train.jpg` and `docs/mockups/phone-train-and-progress.jpg` (left phone).

## Why

Today the Train page shows a photo, a calendar, a "today" card that only says what kind of session it is, and a "next up" row. To see the work you open a sheet. The mockup puts today's session on the page as a checklist you tick off as you go, with a ring counting the blocks, and keeps the four-week plan beside it. You can follow the session from the page itself. The user chose this layout, and chose to show the injury card only during an active rehab plan, on 2026-12-12 ("go with the rehab-only version, make the calls").

## Goals

- **Header and week strip:** a `WEEK n OF 4` label and the h1 "Train". Below it, a seven-day week strip whose selected-day marker slides.
- **Session card:** today's (or the selected day's) session as a list of blocks. Each block has a tick, its name, a short measure, and an expand chevron. A ring counts ticked blocks. "Start session" opens the existing guided sheet with its timers.
- **Ticking:** fills the block's check and advances the ring. Ticking the last block is a small celebration and offers to log the session, pre-filled.
- **Plan card:** "YOUR 4-WEEK PLAN" lists every week with its focus. Tapping a week jumps the strip to it.
- **Rehab card:** shown only while the user has an active rehab plan. It names the region and the rehab phase, with one plain instruction.
- **Layout:** on desktop (from 1024px) the strip and session card are on the left and a 400px column on the right holds the plan and rehab cards. Below 1024px everything stacks in that order.

## Non-goals

- No changes to the plan generator, the plan API, logging, or rehab content. No backend change at all.
- No photo on Train (parent spec).
- `SessionDetailSheet`, `ExerciseTimer`, `ProfileSetup` and `LogDrawer` keep their content and behaviour. They get only a token pass where they still use light-theme classes (`bg-cream`, `text-cream`, `sage-deep`, `accent-deep`, `bg-paper`), so they read correctly on dark. Their full redesign is phase 8.

## Anti-goals

- A per-block injury warning like the mockup's triangle on "Campus ladders". Nothing in the plan maps a block to a body region, so any such warning would be invented.
- Text that claims the plan was changed for an injury when nothing recorded that it was.
- Losing anything the page does today: generating a plan, editing the climbing profile, reaching any week of the plan, the per-exercise timer and demo links, and logging a session pre-filled with its type and duration.

## Layout

- **Page header, in every state:** the label (`WEEK {n} OF {total}` when there is a plan, else no label) and the h1 `Train`. The shell's page title is blanked on `/train`, as it is on Home and the check, so the page's own header is the only h1. No-auth, loading, setup, generating and error states render under the same header.
- **Desktop (from 1024px, `useMediaQuery('(min-width: 1024px)')`):** `grid-cols-[1fr_400px] gap-6`. Left: week strip, then session card. Right: plan card, rehab card, then the "Edit climbing profile" text button.
- **Below 1024px:** one column in this order: week strip, session card, plan card, rehab card, "Edit climbing profile".
- Max width stays `max-w-5xl` as today.

## Week strip

- A `card` with seven equal columns, Monday to Sunday, for the week holding the selected day. Each column shows the weekday letter (`M T W T F S S`) and the date number.
- The selected day has a filled `bg-primary` pill with `text-on-primary`. The pill is one `motion` element with a shared `layoutId`, so it slides between days.
- **Dots under the number:**
  - A `bg-primary` dot on days with a logged session.
  - A hollow `border-line-strong` ring on planned session days not yet logged.
  - Nothing on rest days.
- Today, when it isn't selected, has its number in `text-primary`.
- Each day is a button labelled like `Thursday 11 December`, with `aria-pressed` on the selected day.
- No month grid and no previous or next arrows. The plan card reaches every week of the plan. The month grid (`TrainCalendar`, `TrainMonthGrid`) is removed.

## Session card

**Header:**
- A `TODAY` label in `text-primary` when the selected day is today. Otherwise the weekday name (`THURSDAY`) in the normal label colour.
- An h2 with the session type label from `getSessionTypeLabel(type)`.
- A muted line `{n} blocks`, plus `· {duration} min` when the session has `duration_min`.

**The ring** is to the right of the header, 56px. It shows `{ticked}/{total}`: the stroke is `text-orange` while in progress and the track is `line`. It is shown only on days that can be ticked (below).

**Blocks,** built by a pure helper from the session:
1. `Warm-up`, from `warm_up` (a list of strings) when it is non-empty. Measure: `{n} steps`.
2. One block per entry in `main`. The title is `exercise`, falling back to `name`, then `Exercise {i}`. Measure: `{sets} × {reps}` when both exist and `reps` is 8 characters or shorter. Otherwise `{sets} sets` when there are sets, else nothing.
3. `Cool-down`, from `cool_down` when it is non-empty. Measure: `{n} steps`.

Each block gets a stable key: `warm-up`, `main-{i}`, `cool-down`.

**A block row** has:
- A tick button: a 24px circle, labelled `Mark {title} done` or `Mark {title} not done`, with `aria-pressed`.
- The title, then the measure in muted text.
- A chevron, on a button that is the rest of the row and toggles the details, with `aria-expanded`.

Only one block is open at a time. Open details show:
- **Warm-up and cool-down:** the steps as a list.
- **Main blocks:** `detail`, a line with the rest time (`{n} min rest` or `{n}s rest`) when `rest_seconds` is set, and `effort_note` when present.

Ticked rows dim their title to `text-ink-muted`. The check fills `bg-primary` with a check icon.

**Which days can be ticked:**
- Today and earlier days that have a session can be ticked.
- On future days the tick buttons and the ring are not rendered. The rows still expand, so you can read ahead.
- On rest days the card shows `Rest day` as the h2 and the line `Mobility and sleep are the work today.` It has no blocks, ring or button.

**Ticks are stored on this device only:**
- They live in `localStorage` under `ct.train.ticks.{planId}.{sessionIndex}` as a JSON array of block keys.
- A new plan has a new id, so it starts clean.
- Storage that is missing or unreadable means no ticks. Ticks never throw.

**Done state.** When every block is ticked:
- The ring stroke turns `text-primary` and a check icon replaces the count.
- Below the blocks, a row reads `Session done.` followed by:
  - `Log it` (`btn-primary`) when the day has no logged session. It opens the log drawer pre-filled with `{ sessionType, duration_min }`, as "Log" in the sheet does today.
  - `Logged` with a check in `text-primary` when the day already has a log.

**Footer.** `Start session` (`btn-primary` with a play icon) on today. `View session` (`btn-secondary`) on other session days. Both open `SessionDetailSheet` for the selected day.

**No plan.** The session card shows the existing "No plan yet" copy and the `Build my plan` button, including the plan-limit error text. The plan and rehab cards are hidden.

## Plan card

- A `card` with the label `YOUR {total}-WEEK PLAN`. Each week is a button row:
  - A status mark: a check in a `bg-primary` circle for past weeks, the week number in a `border-primary` ring for the current week, and the number in a muted circle for future weeks.
  - `Week {n}`.
  - The week's focus underneath, from `plan_data.week_meta[n-1].goal`. If that is missing, use `Deload` for the last week and nothing for the others.
  - `This week` in `text-primary` on the right of the current week.
- **Tapping a week** selects its Monday. The current week is the exception: it selects today.
- The selected day's week has a subtle `bg-ink/[0.04]` background.
- `PlanArcSheet` and "See the whole plan" are removed. The card replaces them.

## Rehab card

**Data.** `getRehabPlan(localTodayIso())` is fetched once when Train mounts with a user. If it fails, or `plan` is null, the card is not shown. It is never shown when the user has no training plan.

**Content:**
- The label `TRAINING AROUND YOUR {REGION}`, using the region in upper case through `CardLabel`.
- The body: `Your {region} is in phase {phase} of rehab. Skip any block that hurts it above 2 out of 10, and keep your rehab exercises going.`, with `{region}` in lower case.
- A text link `Open rehab` to `/recover`.

## Motion

Use `lib/motion.js` (`TIMING`, `SPRING`, `stagger`, `useReducedTransition`). Under reduced motion, everything is instant.

- **Selected-day pill:** slides with `SPRING.sheet` through its shared `layoutId`.
- **Tick:** the check fill scales from 0.6 to 1 and fades in over `TIMING.quick`. The ring's stroke offset animates over `TIMING.standard`.
- **Completion:** plays only on the change from not-done to done, never on mount.
  - The ring turns green.
  - The check icon pops in with a spring (scale 0 to 1).
  - The `Session done.` row rises 8px and fades in.
  - No confetti, no sound.
- **Expanding a block:** height and opacity over `TIMING.standard`.
- **Cards:** enter with `stagger(i)` on first paint, as on Home.

## Testing

**Characterization first.** These tests run against today's page, then are kept and adapted as needed:
- Every state renders: no-auth (login button), setup (ProfileSetup), error with Retry, no plan with `Build my plan`, and the plan-limit error text.
- "Edit climbing profile" switches to setup.
- Logging from the session sheet opens the log drawer with `{ sessionType, duration_min }`.
- After a log, the plan reloads.

**Unit tests:**
- `blocksFor(session)`: warm-up and cool-down present or missing, `exercise` and `name` fallbacks, the measure rules, and stable keys.
- The tick store: read, toggle, bad JSON, and missing storage.

**Component tests:**
- **Session card:**
  - Ticking updates the ring text and `aria-pressed`.
  - The last tick shows `Session done.` and `Log it`.
  - `Logged` shows when the day is logged.
  - Future days have no tick buttons.
  - Rest days and no-plan render.
  - Only one block is open at a time.
- **Week strip:** selection, `aria-pressed`, logged and planned dots.
- **Plan card:** week focus text, fallbacks, and tapping the current week selects today.
- **Rehab card:** shown with an active rehab plan. Hidden when there is none or the fetch fails.
- **TrainTab:** exactly one h1 in every state.

Tests mock `matchMedia`, as the check tests do.

## Files

**New in `components/train/`:**
- `WeekStrip.jsx`
- `SessionCard.jsx`
- `SessionRing.jsx`
- `PlanWeeksCard.jsx`
- `RehabNoteCard.jsx`

**New in `lib/`:**
- `trainBlocks.js`, which holds `blocksFor`.
- `trainTicks.js`, which holds the tick store.

**Rewritten:** `TrainTab.jsx`.

**Removed:**
- `TrainCalendar.jsx` and `TrainMonthGrid.jsx`
- `TrainHeroCard.jsx` and `TrainHeader.jsx`
- `TrainNextUpRow.jsx` and `TrainPlanArcChip.jsx`
- `PlanArcSheet.jsx`

`TrainWeekStrip.jsx` is replaced by `WeekStrip.jsx`.

**Edited:** `App.jsx`, so the page title is blank on `/train`.

**Token pass only:** `SessionDetailSheet.jsx`, `ExerciseTimer.jsx` and `ProfileSetup.jsx`.

## Calls I made (the user said "make the calls")

1. **"2 out of 10" in the rehab card.** The user chose the version that said it. It is a conservative guide; the app's rehab content has no numeric limit of its own.
2. **No per-block injury warning,** because nothing links a block to a region (anti-goal).
3. **Ticks are kept on this device only.** No backend change, and logging stays the record of a finished session.
4. **The month grid, week arrows, the "next up" row and the plan sheet are dropped.** The plan card reaches every week, and Progress holds history.
5. **Future days can be read but not ticked.** Past days can be ticked, to catch up.
6. **Warm-up and cool-down are blocks of their own,** shown as a count of steps because the plan doesn't give them a duration.
7. **The shell title is blanked on `/train`,** and the page's header renders in every state, so there is always exactly one h1.
8. **Tapping the current week selects today,** not its Monday.

## Decisions from the builder check

1. **Logged days:**
   - TrainTab fetches `getTrainingLogs(200)` once and builds a set of every logged date. That replaces `useHubData`'s current-week-only `weekLoggedDates`, so Train stops calling `useHubData`.
   - A day counts as logged when any log has that date. The session type is ignored.
   - After a log, both the plan and the logs reload.
2. **Logging a past day:**
   - `Log it` passes the selected day's date: the prefill becomes `{ sessionType, duration_min, date }`.
   - `useSessionLog` seeds its date from `prefill.date`, falling back to today. That is a one-line change, and it is the only edit to the log flow.
   - The "Log" button in the session sheet passes the date too.
3. **Plan weeks and strip weeks:**
   - Plan weeks count from `start_date`, as `sessionForDay` does.
   - Tapping week n selects `start_date + 7(n-1)`, its first plan day. The current week selects today.
   - `WEEK n OF total` and the plan card's `This week` follow today.
   - The plan card's highlighted row is the plan week holding the selected day, or none when that day is outside the plan.
   - Strip days outside the plan look like rest days.
4. **Finished plan** (today is on or after `start_date + 7 × duration_weeks`):
   - The header label is `PLAN FINISHED` and no week reads `This week`. All weeks show the past mark.
   - The session card for a day outside the plan shows the rest-day card, plus a line: `Your plan has finished. Build a new one from Edit climbing profile.`
   - Building a new plan stays the existing flow.
5. **Rehab region:** `plan.region` is already a display label from the rehab table (`Finger`, `Lower Back` and so on). The copy uses it as is, lower-cased in the sentence and upper-cased in the label. `{phase}` is `phase.phase`.
