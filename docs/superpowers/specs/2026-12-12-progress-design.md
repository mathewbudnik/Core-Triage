# Phase 6: Progress

Part of the dark redesign (`2026-12-11-dark-redesign-design.md`). This phase rebuilds the Progress page to the mockups `docs/mockups/desktop-progress.jpg` and `docs/mockups/phone-train-and-progress.jpg` (right phone).

## Why

Today Progress stacks a large pentagon, an all-time hardest send, the session counts, a pyramid with its own 30-day/all-time toggle, and a sends-per-week chart limited to the last eight weeks of bouldering. The mockup instead gives one window ("last 12 weeks") and one switch (Boulder or Route), and every card follows both. The user chose the mockup layout, and chose to keep the session counts and the "How your climbing has changed" history below it, on 2026-12-12 ("go with 1, make the calls").

## Goals

- **Header:** the `LAST 12 WEEKS` label, the h1 `Progress`, and a `Segmented` Boulder / Route switch.
- **Four cards, all following the switch:**
  - **Hardest send.** The top grade in the window, how many sends at that grade, the window total, and the other discipline's hardest.
  - **Grade pyramid.** Each grade shows sends in green and flashes in orange. Tap a grade to see its detail.
  - **Sends per week.** A 4 Weeks / 12 Weeks / Year switch, the change on the previous period, and the latest bar highlighted.
  - **Your five skills.** The pentagon, with the weakest skill named.
- **Kept below the cards:** a session stats strip and the "How your climbing has changed" card.

## Non-goals

- No backend change. Everything except the skills, stats and history data is computed in the browser from `getTrainingLogs(365)`. The skills, stats and history keep their current endpoints.
- No photos (parent spec).
- No pyramid "All time" view. The Year range of sends per week covers the long view.

## Anti-goals

- Claims the app can't back up. The mockup's "Next week's plan adds two hip sessions" is dropped, because the plan generator does nothing of the kind.
- Blurring the grade as it swaps (cut in the parent spec).
- Losing what the page does today: the no-auth, loading, no-profile, needs-name (display-name prompt) and error states, refreshing after a session is logged (`ct:session-logged`), the session counts, and the pentagon history.

## Data

- **Logs:** `getTrainingLogs(365)` is fetched once per load, and again after a log. Each log has `date` and `climbs: { boulder: { [grade]: { s, f, p } }, route: { ... } }`.
  - `s` is all sends, flashes included.
  - `f` is flashes, a subset of `s` (the backend enforces `f <= s`).
  - `p` is projects or attempts, which never count as sends.
  - A send count is `s`. The pyramid splits it into `f` flashes (orange) and `s - f` other sends (green).
- **Window:** "Last 12 weeks" means the 84 days ending today, inclusive, in local dates.
- **Grade order:** V grades by number. YDS by number and letter, so `5.10a` sorts below `5.10b`. Grades that don't parse are dropped.
- **Skills:** `getMeState().pentagon` (`{ power, crimp, dynamic, technique, mobility }`, each 0–10).
- **Stats:** `getTrainingStats()` (`this_week`, `this_month`).
- **History:** `getPentagonSnapshots(6)` and the style profile from `useHubData`, as `ClimberShape` gets them today.
- Every fetch except the logs can fail on its own; when one does, only its card shows its empty state.

## Layout

- **Page header, in every state:** the label (`LAST 12 WEEKS`, only when ready) and the h1 `Progress`. The Boulder / Route `Segmented` (`id="progress-discipline"`) sits under the h1 when ready. The shell title is blanked on `/progress`, so there is exactly one h1.
- **Desktop (from 1024px, `useMediaQuery('(min-width: 1024px)')`):** three equal columns.
  - Column 1: hardest send, then skills.
  - Column 2: pyramid.
  - Column 3: sends per week.
  - Below the columns: the stats strip and the history card, each full width.
- **Below 1024px:** one column in this order: hardest send, pyramid, sends per week, skills, stats strip, history.
- The page keeps `max-w-5xl`. Every card uses the `card` class with a `CardLabel` title.
- The Boulder / Route choice is kept in `localStorage` (`ct.progress.discipline`). It defaults to Boulder.

## Hardest send card

- **Label:** `HARDEST SEND`.
- **Grade:** the top grade sent in the window for the chosen discipline, in large `text-primary` type (72px on phone, 88px on desktop).
- **Line under it, Boulder:** `{n} sends at your top grade, {total} in 12 weeks.`, followed by ` Hardest route {grade}.` when a route has been sent in the window. Route is the same, with ` Hardest boulder {grade}.`
  - `{n}` is singular-aware: `1 send at your top grade`.
- **Empty (no sends in the window for this discipline):** the grade area shows `None yet` in muted type, with the line `Log a {bouldering|route} session and your top grade shows here.`
- **Motion:** switching discipline cross-fades the grade with an 8px vertical slide (`TIMING.standard`). No blur.

## Grade pyramid card

- **Header:** the label `GRADE PYRAMID`, and on the right a small orange square with the legend `Flashes`.
- **Rows:** one per grade with at least one send in the window, hardest at the top. Each row has:
  - the grade on the left;
  - a centred bar, with flashes as an orange segment and the remaining sends as green, both centred together;
  - the total sends on the right, muted.
- Bar width is relative to the widest row.
- **Tapping a row** selects it. The selected row's bar is full opacity and the others drop to 50%. The footer line changes from `Tap a grade for the detail.` to `{grade}: {total} sends, {f} flashed.` (singular-aware). Tapping it again clears the selection. Each row is a button with `aria-pressed`.
- **Empty:** `No {boulder|route} sends in the last 12 weeks.`
- **Motion:** bars animate their width when the discipline changes (`TIMING.standard`).

## Sends per week card

- **Header:** the label `SENDS PER WEEK`.
- **Trend line** under the header compares this range's total with the previous range of the same length:
  - `Up {n}% on last period` in `text-primary` with a trending-up icon;
  - `Down {n}% on last period` in `text-ink-soft` with a trending-down icon;
  - `Same as last period`;
  - nothing when the previous period had no sends.
  - `n` is rounded to a whole number.
- **Range switch:** a `Segmented` (`id="progress-range"`) with `4 Weeks`, `12 Weeks` (the default) and `Year`.
  - 4 Weeks shows four weekly bars and 12 Weeks shows twelve, each a Monday-to-Sunday local week ending with the current week.
  - Year shows twelve monthly bars ending with the current month.
- **Bars:**
  - The latest bar is `bg-primary`; the others are `bg-primary/30`.
  - A bar with zero sends is a 2px stub in `bg-line`.
  - Heights are relative to the tallest bar in view.
  - Labels under the axis show the month's short name at the first bar of each month in week ranges, and every month in Year.
  - Each bar has a `title` and an `aria-label` like `Week of 8 Dec: 12 sends`.
- The card follows the Boulder / Route switch.
- **Empty (no sends in range):** the bars render as stubs, with the line `No {boulder|route} sends in this range yet.`
- **Motion:** bars animate their height on a range or discipline change (`TIMING.standard`).

## Skills card

- **Label:** `YOUR FIVE SKILLS`. It shows the existing `Pentagon` with labels.
- **Weakest skill:** the lowest-valued axis among those with a value.
  - Its vertex dot and label are orange.
  - Under the pentagon: `{Skill} is your weakest skill.`, with the skill name in `text-orange`.
  - With ties, the first in the order Power, Crimp, Dynamic, Technique, Mobility wins.
- `Pentagon` gets one optional prop, `highlight` (an axis key). It colours that axis's vertex and label orange. Default behaviour elsewhere is unchanged.
- **Empty (no pentagon data):** `Log a few sessions and your five skills show here.`

## Stats strip and history

- **Stats strip:** a `card` with three stats, `This week`, `Last 30 days` and `Hours, 30 days`, with the same values and units as today's `ClimberShape` stats.
- **History card:** the label `HOW YOUR CLIMBING HAS CHANGED`, with the existing `PentagonMorphTimeline` and `HubStyleStrip`. It shows under the same condition as today: at least 2 snapshots, or a style profile whose confidence isn't low.
- `ClimberShape` is split into these two cards and the skills card, then removed. The identity label (`IdentityLabel`) moves under the weakest-skill line in the skills card, as its `inline` variant.

## Motion

Use `lib/motion.js` (`TIMING`, `stagger`, `useReducedTransition`). Reduced motion makes everything instant. Cards enter with `stagger(i)` on first paint only. A background refresh after a log doesn't replay the entrance (as Home does).

## Testing

- **Pure helpers** in `lib/progressStats.js`. Cover the window edges, singular counts, unparseable grades, and an empty log list.
  - `sendsByGrade(logs, discipline, fromIso, toIso)` returns `[{ grade, s, f, total }]`, hardest first.
  - `hardestSend(rows)`.
  - `weeklyBars(logs, discipline, range, todayIso)` returns `{ bars: [{ key, label, total, isLatest }], trend: { direction, pct } | null }`.
  - `gradeRank(grade)`.
- **Card tests:**
  - Each card renders its copy, its empty state, and the Boulder / Route switch effect.
  - Pyramid row selection and its footer line.
  - Every range in sends per week.
  - The weakest-skill name, ties included.
- **`ProgressTab` tests:**
  - Every state, with exactly one h1.
  - A refresh on `ct:session-logged`.
  - The discipline switch persists.
  - The history card's show condition.
- The existing `ProgressTab.test.jsx` and `ClimberShape.test.jsx` are adapted. Any behaviour they pin is kept.

## Files

- **New:**
  - `lib/progressStats.js` and its test.
  - In `components/progress/`: `HardestSendCard.jsx`, `PyramidCard.jsx`, `SendsPerWeekCard.jsx`, `SkillsCard.jsx`, `StatsStrip.jsx`, `ClimbingChangeCard.jsx`, plus tests.
- **Rewritten:** `ProgressTab.jsx`.
- **Edited:**
  - `identity/Pentagon.jsx`, for the `highlight` prop.
  - `App.jsx`, so the shell title is blank on `/progress`.
- **Removed:** `GradePyramidCard.jsx`, `ProgressTrendGraph.jsx` and `progress/ClimberShape.jsx`, along with their tests, once their behaviour is covered by the new ones.

## Calls I made (the user said "make the calls")

1. **One 12-week window,** computed in the browser from up to 365 logs. No backend change.
2. **The weakest-skill line is the honest half only.** No claim about the plan.
3. **Year shows monthly bars,** not 52 weekly ones.
4. **The latest bar is highlighted** even when it's a partial week or month. It matches the mockup.
5. **The identity label moves into the skills card.** The pyramid's "All time" toggle is dropped.
6. **The discipline choice is remembered** on the device.
7. **Projects never count as sends.**

## Decisions from the builder check

1. **One window, aligned to weeks.**
   - "Last 12 weeks" means the 12 Monday-to-Sunday local weeks ending with the current week: from the Monday 11 weeks before this week's Monday, through today.
   - The hardest-send card, the pyramid and the 12 Weeks bars all use this window, so their totals agree.
   - The stats strip keeps its own labelled periods (this week, last 30 days).
2. **The trend compares equal elapsed time.**
   - The current range runs from its first day through today.
   - The previous range is the same span shifted back by the range's length: 28 or 84 days for the week ranges, and 12 calendar months for Year.
   - A partial current week or month is therefore compared with an equally partial previous one.
3. **The trend needs coverage.**
   - `getTrainingLogs(365)` returns up to 365 rows, newest first, not 365 days.
   - The trend shows only when the fetched logs reach back to the previous range's first day. That holds when fewer than 365 rows came back, or when the oldest fetched log date is on or before that day.
   - Otherwise no trend line is shown. Year bars may undercount for someone who logs more than 365 sessions a year; I accept that.
4. **Dates.**
   - A log is bucketed by its `date` string as-is.
   - "Today" is `localTodayIso()` from `lib/localDate.js`.
5. **First-visit discipline.**
   - With nothing stored, Progress opens on the discipline with more sends in the window, and Boulder on a tie.
   - Once the user flips the switch, the choice is stored and wins from then on.
6. **The grade set is fixed by the backend** (`src/climb_grades.py`): V grades, plus YDS `5.6`–`5.9` and `5.10a`–`5.15d`. `gradeRank` follows the existing `homeStats.js` rule (V by number; YDS after all V, at `1000 + n*4 + letter`). Anything else is dropped. That can only be legacy data.
7. **`Pentagon` `highlight`** takes canonical keys only and applies only to the full (non-`mini`) variant. The vertex dot and the axis label use `COLORS.accent` (orange).
8. **The weakest-skill line needs at least two distinct values** among the axes.
   - Otherwise the card shows the pentagon (if there's data) with `Log a few sessions and your five skills show here.`
   - It shows the empty line alone when the fetch failed or every value is null or zero.
