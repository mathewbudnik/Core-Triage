# Readiness score and daily check-in

Phase 2 of the dark redesign (parent spec: `2026-12-11-dark-redesign-design.md`, section "Readiness").

## Why

Climbers open the app wanting one answer: **how hard can I push today?** A wrong answer costs them. Pushing on a healing pulley re-injures it, and resting when fresh wastes a session. The mockup the user loved leads Home with a Readiness ring. The user chose a new 0–100 score (2026-12-11) and then added a daily check-in. The app logged no sense of how the climber feels, and the only injury pain it records is the single number from the first injury check. The user handed the remaining calls to us: "make the calls for the benefit of making a helpful app for users".

## Goals

- Score from 0 to 100, plus a short label and one line of advice, on the logged-in Home screen.
- A daily check-in that takes about 10 seconds: how your body feels, plus injury pain when an injury is active.
- Every point is explained. The detail view lists each factor with its signed effect, for example "Rest day yesterday +5".
- A pain trend for an active injury, so that "rehab on track" means something.
- A safety line when pain is high or rising: see a professional, re-run the injury check.
- No guessing. Before the first check-in there is no score, only the check-in prompt. Factors that lack data are left out and listed as "not enough data yet".

## Non-goals

- Wearables, heart rate variability, or sleep tracking.
- A new Home layout. That is phase 3; this phase adds two cards at the top of the current logged-in Home.
- Notifications or reminders to check in.
- Machine-learned or personalised weights. The weights are fixed constants in one place, open to tuning later.
- Changing the training plan automatically based on readiness.

## Anti-goals (a failure even if it works)

- **A number that feels made up.** If users can't see why it says 62, they'll ignore it. Hence factors with signed effects whose sum is the score.
- **Medical claims.** The score never says an injury "is healing". It reports what the user told it: "Pain easing, 5 → 3 this week". The detail view says "Training guidance, not medical advice".
- **Nagging.** The check-in never blocks the app. It is one card on Home, and skipping it simply means no score today.
- **Punishing rest.** Several rest days in a row never lower the score.
- **Slop.** Same rules as phase 1. No gradient ring, glow, slogan headline or emoji. Faces stand in for "feel": each option is a word, with no emoji.

## The check-in

Shown on Home, logged in, until today's check-in is saved.

- **How does your body feel?** Five buttons in a row, in a `Segmented`-style control: **Wrecked, Sore, Okay, Good, Fresh**, stored as 1–5. No default is selected.
- **Injury pain today**, shown only when the user has an active rehab plan. It reads "Pain in your {region} today, 0–10" and reuses the existing `PainSlider`. The default is unset, and the user must touch it once to save.
- **Save** button. After saving, the card is replaced by the Readiness card, with the ring filling (phase 1 motion).
- The user can edit today's check-in from the detail view ("Change today's check-in"), which overwrites it.
- Dates are the user's local calendar date, sent by the client as `YYYY-MM-DD`, the same as the existing rehab endpoints (`?date=`).

## The score

The score is computed on the server on each request (`GET /api/readiness`), in a pure module `src/readiness.py`. It has no database access, is unit-tested, and has the same shape as `src/rehab.py`. The database layer fetches the inputs, and the module turns them into a score.

**Formula:** `score = clamp(BASE + sum(factor deltas), 0, 100)`, where `BASE = 75`. When pain is 7 or higher, the score is also capped at 35.

All constants live at the top of `src/readiness.py`.

| Factor (key) | Needs | Effect | Label example |
|---|---|---|---|
| `feel` | today's check-in | Wrecked −25, Sore −12, Okay 0, Good +6, Fresh +12 | "You feel good +6" |
| `load` | ≥ 21 days since the first log **and** ≥ 4 sessions in the last 28 days | ratio = last 7 days' load ÷ (last 28 days' load ÷ 4). Below 0.8: +5. 0.8–1.3: 0. 1.3–1.5: −10. Above 1.5: −20 | "Load well above your average −20" |
| `rest` | any log history | Trained on each of the last N days, ending yesterday: N = 1 → 0, N = 2 → −5, N = 3 → −10, N ≥ 4 → −15. Rested yesterday after training the day before → +5. Two or more rest days in a row → 0 | "3 days on in a row −10" |
| `injury` | active rehab plan | Phase 1 −15, phase 2 −8, phase 3 −3 (phase from `rehab_phase()`) | "Rehab phase 1 of 3 −15" |
| `pain` | active plan **and** today's pain value | 0–2: 0. 3–4: −10. 5–6: −20. 7 and up: −30, plus the cap at 35 | "Pain 5 of 10 −20" |
| `pain_trend` | active plan, today's pain, and ≥ 2 earlier pain values in the last 7 days | today − mean(earlier). At or below −2: +5 "Pain easing". At or above +2: −10 "Pain rising". Otherwise no factor | "Pain easing, 5 → 3 +5" |

- **Load** for one day is `duration_min × intensity`, where intensity is 1–10. Windows use the log's `date` column, not `created_at`, and they end yesterday so today's session doesn't count against today.
- **Factors that can't be computed** go in a `missing` list, for example `["load"]`, and show as "Load: not enough data yet, log about 3 weeks of sessions" (copy below).
- **Factors with a 0 effect** still appear, so the user sees they were considered, for example "Load about your usual 0".

### Bands

| Score | Label | Ring colour |
|---|---|---|
| 80–100 | Ready to push | primary (green) |
| 60–79 | Train normally | primary |
| 40–59 | Keep it easy | accent (orange) |
| 0–39 | Rest or rehab only | danger |

**Advice line:** one sentence from a small table keyed by band and by whether an injury is active.

- Band 80+ with an active finger injury: "Climb hard on good holds; skip max hangs and small crimps."
- Band 0–39: "Rest, or do your rehab exercises only."

The builder writes the full table. Each line is under 90 characters, plain, with no exclamation marks.

### Safety line

The detail view shows a danger-coloured line linking to `/triage` when either is true:
- today's pain is 7 or more;
- `pain_trend` reports "rising" on two check-ins in a row.

The line reads: "Pain this high or rising is worth getting checked. See a physio or doctor, or run the injury check again." This is guidance, not a diagnosis.

### History

The response includes the last 7 days, oldest first, each `{date, score | null}`. A day's score is recomputed with the same function from that day's data. Days without a check-in are `null` and draw as an empty bar.

## API

- `POST /api/checkin`: body `{date, feel: 1–5, pain: 0–10 | null}`. It upserts on `(user_id, date)`. Reject `feel` outside 1–5 and `pain` outside 0–10 with 422. Ignore `pain` when there is no active plan, and store null. Returns the same body as GET.
- `GET /api/readiness?date=YYYY-MM-DD`: returns

```json
{
  "date": "2026-12-11",
  "checked_in": true,
  "checkin": {"feel": 4, "pain": 3},
  "score": 72,
  "band": "train",
  "label": "Train normally",
  "advice": "…",
  "factors": [{"key": "feel", "label": "You feel good", "delta": 6}],
  "missing": [{"key": "load", "label": "Load: not enough data yet"}],
  "safety": false,
  "active_injury": {"region": "finger", "phase": 2} ,
  "history": [{"date": "2026-12-05", "score": null}]
}
```

- When there is no check-in today: `checked_in` is false, `score`, `band`, `label` and `advice` are null, and `factors` and `missing` are empty. `history` and `active_injury` are still filled, so the check-in card knows whether to show the pain slider.
- Both endpoints need an authenticated user. Logged-out users see no readiness UI.
- `date` is validated as ISO and within ±1 day of the server's UTC date (time zones). Anything else gets 422.

## Storage

The new table `daily_checkins` is created in `database.py` the same way as the other tables:

- `id`, `user_id` (references users, `ON DELETE CASCADE`), `date DATE`, `feel SMALLINT NOT NULL`, `pain SMALLINT NULL`, `created_at`, `updated_at`.
- `UNIQUE (user_id, date)`.

Check-ins are private. They never appear on leaderboards or in seed or demo public data. Deleting an account deletes them through the cascade.

## UI

Logged-in Home, at the top, above the existing content:

```
┌─────────────────────────────────────────┐
│ READINESS                              › │
│   ◯ 72        Train normally            │
│  (ring)       Climb as planned; keep     │
│               finger loading easy.       │
└─────────────────────────────────────────┘
```

- **Readiness card.** A `ct-surface` card with `CardLabel` "Readiness" and a chevron. It holds a `Ring` with a `CountUp` value, coloured by band, plus the label and the advice line. Tapping the card opens the detail view.
- **Detail view.** On phones it opens in the existing bottom-sheet or modal shell; on desktop it is a centred modal. It contains:
  - The big score.
  - A 7-bar history chart, with today highlighted and null days drawn as outlines.
  - The factor list: label on the left, signed delta on the right in green or orange (0 in muted).
  - The "not enough data yet" lines.
  - The safety line, when it applies.
  - "Change today's check-in".
  - The footer "Training guidance, not medical advice."
- **Check-in card.** Same position, shown until today's check-in exists. `CardLabel` "Check in". It holds the feel buttons, the pain slider when an injury is active, and Save.
- **Errors.** If the request fails, the card says "Couldn't load readiness" with a Retry button. It never shows a fake number.
- **Motion and visuals.** Phase 1 motion tokens apply: the ring fills on first show and the check-in card swaps with a crossfade. Squircles apply. Reduced motion is respected.

## Data fixes needed

- The seed and demo generator (`src/seed_climbers.py`) writes intensity on a 1–5 scale, but the app and API use 1–10. Change the generator to 1–10 (double the weights' keys), so demo users get sensible load figures. Existing seed rows can stay; they only affect seed users.
- The demo account gets about 10 days of past check-ins (feel values, no injury), so the score and history show something on first login.

## Testing

- `tests/test_readiness.py` (pure module) covers:
  - each factor's thresholds at their boundaries;
  - the pain cap;
  - clamping to 0–100;
  - missing-data rules (fewer than 21 days → no load);
  - rest never penalising two or more rest days;
  - windows using `date` and ending yesterday;
  - history nulls.
- API tests cover:
  - the upsert;
  - 422 on a bad `feel`, `pain` or `date`;
  - `pain` ignored without a plan;
  - auth required;
  - a GET before the check-in returning `checked_in` false with no score.
- Frontend tests cover:
  - the check-in card hiding the pain slider without an injury;
  - Save being disabled until feel is picked (and pain, when shown);
  - the factor list rendering signed deltas;
  - the empty and error states.
- Browser check: the controller verifies the flow logged in against a local backend with a local database only, never the live API.

## Approaches considered

1. **Server computes on read, from stored check-ins** (chosen). There is one source of truth and the logic is testable in Python next to `rehab.py`. History is recomputed, so changing the weights updates every day consistently.
2. **Compute in the browser from fetched logs.** Rejected. It duplicates data fetching and logic, can't be unit-tested against the database layer, and would put the weights in a public bundle.
3. **Store a score nightly.** Rejected. It needs a scheduled job, which Render's free tier doesn't run reliably because it sleeps, and stored scores go stale when the weights change.

## Calls we made (user delegated: "make the calls")

All the weights, thresholds and bands above; the five feel words; 21 days before load counts; the pain cap at 35; the safety triggers; the check-in never blocking; no reminders; and the demo account getting check-ins.

## Decisions from the builder check

Calls we made after a reviewer read this as a builder would:

1. **Injury state on past days.** The history uses the current active plan for a past day only if `plan_started_at` is on or before that day. The phase is then computed with `rehab_phase(plan_started_at, that_day)`. If the plan started later, that day has no injury factor. Pain for a past day comes only from that day's check-in. No score snapshots are stored.
2. **Safety trigger, exactly.** `safety` is true when today's pain is 7 or more. It is also true when the last three pain values within the last 7 days (today's included, any gap between them) strictly increase and rise by at least 3 in total, for example 2 → 3 → 5.
3. **Trained day and session.** A trained day is a `training_logs` row with `duration_min > 0`; a row with a null or 0 duration counts as rest. "Sessions" means trained days. A null intensity counts as 5 for load.
4. **Pain "unset".** `PainSlider` stays as it is, because triage uses it. The check-in wraps it: until the user first moves it, the value shows as "Tap to set" and Save stays disabled.
5. **Plan started after today's check-in.** A POST without a plan stores `pain` as null, and the response returns `checkin.pain: null`, so the client sees exactly what was saved. If a plan is active and today's pain is null, the detail view shows "Add today's pain" in place of the pain factors. It opens the check-in for editing.
6. **Demo account.** `create_demo_user` writes about 10 past days of check-ins (feel only) whenever it creates the demo user.
7. **Seed intensity.** Scale it ×2, so the 1–5 keys become 2, 4, 6, 8 and 10.
8. **Advice table.** It is keyed by band and by whether an injury is active, with a finger variant when the plan's region is a finger or pulley region. The builder reads the region vocabulary from the code.

## Left to the builder

Component names and file layout, the exact advice-line table, how the detail view reuses the existing sheet or modal shell, and the database migration style. Follow `database.py`'s existing `CREATE TABLE IF NOT EXISTS` pattern.
