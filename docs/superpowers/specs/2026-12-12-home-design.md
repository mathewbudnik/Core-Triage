# Home, rebuilt to the mockup

Phase 3 of the dark redesign (parent spec: `2026-12-11-dark-redesign-design.md`). Mockups: `docs/mockups/desktop-home.jpg`, `docs/mockups/phone-home-and-check.png`, `docs/mockups/desktop-readiness.jpg`.

## Why

Home is the first screen a logged-in climber sees. The mockup the user picked answers three questions at a glance, in this order: how hard can I push today (Readiness), what am I doing today (the session), and how is my week going (load, rehab, sends). Today's Home answers a different question, "who are you as a climber", with a pentagon and a big grade, and puts Readiness in a strip above it. On 2026-12-12 the user chose to build Home to the mockup only and move everything else off it ("go with 1, make the calls").

## Goals

- Home matches the mockup's layout at 1440px and its phone layout at 390px.
- Readiness leads, as one large ring in a hero card, using the phase 2 score, check-in and detail view.
- Today's session from the active training plan sits beside it on a full-colour photo card, with Start.
- A row of three cards underneath: this week, rehab (when there is an active rehab plan), recent sends.
- Nothing is lost: the pentagon, hardest grade and "How your climbing has changed" move to Progress unchanged, until phase 6 redesigns Progress.
- The photos are full colour again.

## Non-goals

- Redesigning Progress. The moved sections sit at its top as they look today.
- New backend scoring or new data. Everything on Home comes from data the app already stores.
- The logged-out Home. It keeps its current content and is restyled in phase 8 with the landing page.
- Train, Coach and Recover screens, even where Home links to them.

## Anti-goals

- **Slop.** Phase 1 rules hold: no slogan headline, no gradient text or washes, no glow (rings are flat), no emoji, no code-drawn art. The greeting is plain ("Morning, Mathew"), not a tagline.
- **Made-up numbers.** Every number on Home comes from the user's own data, and every ring says what it measures. A ring with no data is not drawn; the card says what to do to fill it.
- **Two ranks.** Home shows one grade-based number: the "To V7" ring. The big hardest-grade number leaves Home.
- **A busy phone screen.** On phone the cards stack in priority order, and nothing is shown only on hover.

## Layout

### Desktop (1440px), per `desktop-home.jpg`

1. **Header.** A small upper-case date ("THURSDAY, DEC 11") above a greeting, "Morning, {first name}". Afternoon from 12:00, Evening from 18:00, local time. Without a display name it reads "Good morning". "Log a session" button on the right, as the shell already does.
2. **Top row.** The Readiness hero card (about two thirds of the width) and the session card (one third).
3. **Second row.** This week (about one third), Rehab (one third), Recent sends (one third, may be taller than the others). Without an active rehab plan, This week takes two thirds.

### Phone (390px)

Header, then the Readiness hero, the session card, This week, Rehab, Recent sends, stacked. The two small rings in the hero sit side by side under the advice.

## The cards

### Readiness hero

- Before today's check-in: the phase 2 check-in form, inside this card. The small rings still show.
- After: a large ring (about 220px desktop, 160px phone) with the score counting up inside it and the band label under it ("Ready to push"). Beside it, "READINESS ›" as a label and the advice line. Clicking the card opens the phase 2 detail view, unchanged.
- Error state: as phase 2, never a number.
- **Two small rings** under the advice:
  - **Load.** This week's training hours (Monday to today, by the session's own date) against the user's average week over the previous 4 weeks. The ring fills to this week ÷ average, capped at 100%. It shows the hours ("6.4 h") and the label "LOAD". Orange when above 130% of average, green otherwise. Not drawn until the user has 2 weeks of logs; the label then reads "Load: log 2 weeks to compare".
  - **To next grade.** Boulder sends at the user's hardest boulder grade in the last 30 days, out of 10 (the pyramid's month window). Label "TO V7", value "4 / 10", ring 40%. At 10 or more the ring is full and reads "Ready for V7". Hidden when the user has no boulder sends. The meaning goes in its accessible name: "4 of 10 sends at V6 this month toward V7".

### Session card

- **Active training plan with a session today** (`sessionForDay` in `lib/trainSessions.js`): a photo card. A glass tag with the session type, "TODAY'S SESSION" label, the session's type label and length ("Power, 75 min"), the exercise count ("5 exercises"), and a Start button that goes to the Train tab's today view.
- **Active plan, rest day:** the same card with "Rest day" and the next session's day and name; no Start.
- **No active plan:** the card holds This week's focus: the current `PrescriptionCard` content (the weekly skill block and its drill checkboxes), with the photo as a shorter header. Its footer links to Train to build a plan.
- **No plan and no sends:** the focus card's existing empty state.

### This week

Monday to Sunday bars of training minutes per day, by each session's own date (not when it was entered; this fixes the "22 sessions this week" bug seen in phase 2). A day with intensity 8 or more is orange, others green, empty days are a short track. Header "THIS WEEK" with "4 sessions" on the right. Bars fill on load with the 1.5s `fill` timing. The day labels are M T W T F S S, today in bold.

### Rehab

Only with an active rehab plan. Label "REHAB" in orange, "Day 9" on the right, the injury in plain words as the title ("Finger rehab" when no more detail is stored), three segment bars for phases 1–3 (finished phases full, the current one filled in proportion to its days, later ones as an empty track), and "Phase 2 of 3 · 3 exercises today". Clicking it goes to Recover.

### Recent sends

The last three sends from the existing `recent_sends` payload: a grade chip, the discipline ("Boulder" or "Route"), and the weekday ("Tue"). The app stores no problem names. "All progress" links to Progress. Empty state: "No sends logged yet."

## Moving content to Progress

The pentagon with hardest send and identity label, the session counts, and "How your climbing has changed" (`PentagonMorphTimeline`, `HubStyleStrip`) move to the top of `ProgressTab`, in the same components and order. Their data fetches move with them. Home no longer loads `getMeState` for the pentagon if nothing on Home uses it.

## Photos

The phase 1 spec dropped the sepia pass, and the photos in `frontend/public/photos/` are the sepia files. They are re-downloaded in full colour from Unsplash using the ids already credited in `AboutTab.jsx`, resized and saved as WebP at the current sizes (quality 72), replacing the sepia files under the same names. The credits stay. `frontend/scripts/duotone_photos.py` is deleted. The session card uses `train.webp`; the ambient blur behind the chrome uses the current screen's photo, as now. If a downloaded photo does not suit a dark UI, it is cropped, not tinted.

## Motion

From the parent spec: rings fill and numbers count up once on load (1.5s `fill`), cards rise in once per load 40–80ms apart, cards lift 2px on hover, the hero opens the detail view. All of it is instant under reduced motion, through the existing `useReducedTransition` helpers.

## Testing

- Vitest: each card's states (with and without plan, rest day, no rehab, no sends, before and after check-in, load below 2 weeks), greeting by time of day, week bars by session date, To-next-grade counts. Existing tests that assert on Home's old content move with it to Progress.
- Browser at 390 and 1440, logged in on a local account with and without a training plan and a rehab plan, against the local backend only.
- Slop checklist and `design-motion-principles` audit of Home.

## Decided by the builder (me), 2026-12-12

The user delegated these calls:

- Layout option 1: mockup only; the pentagon, hardest grade and history go to Progress.
- "To next grade" = sends at your hardest grade in 30 days out of 10. A common pyramid rule of thumb, stated in the ring's accessible name so it isn't mistaken for a measured readiness.
- Load = this week's hours against your 4-week average, drawn only after 2 weeks of logs.
- No plan → the focus drills fill the session card.
- Photos re-downloaded from the credited Unsplash ids.

## Decisions from the builder check

A builder read this doc against the code. Their questions, settled:

1. **Sends have no names.** Recent sends use the `recent_sends` payload already loaded on Home (grade and date), as today.
2. **Plan sessions have no name.** The title is the type label, as `TrainHeroCard` does; the count is `session.main.length`, called "exercises" to match Train.
3. **Rehab card.** "Day N" is days since the plan started plus one (`rehab_phase.days + 1` from `GET /api/rehab/plan`). Phase lengths are 14, 28 and 28 days; the current phase's fill is clamped at full. The title comes from a region-to-label map (reuse one if it exists, else add one in `lib/`). The exercise count comes from the frontend `EXERCISES[region][phase]` table; when a phase has none, the count is left out.
4. **Start** goes to `/train`, which already opens on today. "Log a session" is the shell's existing button.
5. **To next grade** is counted from training logs by each log's own date, not the pyramid endpoint (which filters on insert time): sends plus flashes at the hardest boulder grade (`apex_grade` from `getMeState`) in the last 30 days. Projects do not count.
6. **Training logs** are fetched once with `getTrainingLogs(200)` and filtered on the client by `log.date`, with Monday-to-Sunday weeks in local time (`lib/localDate`). Load's average is the 4 full weeks before this one; sessions without a duration count as 0 hours. "2 weeks of logs" means the first log is at least 14 days before today.
7. **Greeting** uses the first word of `display_name`; empty means "Good morning". Never the email.
8. **On Progress**, the moved block sits above the display-name gate, so it shows for everyone. `getPentagonSnapshots` and the style profile move with it; Home keeps `getMeState` for `apex_grade` and `recent_sends`.
9. **Photos.** The first step maps each credited id to its file. A file with no credited id is left as it is and the session card falls back to `home.webp`. The `Photo` component's "duotone" comment is updated.

## Left to the builder

Component names and file layout, the exact card heights, how the hero reuses `ReadinessSection` (wrap or split), the data hook for the week's sessions, and exact copy not quoted above within the copy rules.
