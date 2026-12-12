# Readiness Score and Daily Check-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a daily check-in and an explainable 0–100 Readiness score at the top of the logged-in Home screen.

**Architecture:** `src/readiness.py` is a pure module, with no database and no FastAPI, the same shape as `src/rehab.py`. It turns check-ins, training days and the active rehab plan into a score, factors, history and a safety flag. `database.py` gains a `daily_checkins` table and fetch/upsert helpers. `main.py` gains `GET /api/readiness` and `POST /api/checkin`. The frontend adds `components/readiness/`: a section that shows either the check-in card or the readiness card, plus a detail modal. The section mounts at the top of the logged-in `HubTab`.

**Tech Stack:** FastAPI, psycopg (Postgres) with unittest/pytest against a real local database (as `tests/test_rehab_plan_api.py` does), React 18, framer-motion 11, Tailwind 3, Vitest with Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-11-readiness-design.md`. Read the whole spec, including "Decisions from the builder check". The parent spec is `docs/superpowers/specs/2026-12-11-dark-redesign-design.md` (anti-slop rules and motion).

## Global Constraints

- The score is `clamp(75 + sum(deltas), 0, 100)`. When today's pain is 7 or more, it is then capped at 35.
- **Feel** values are 1–5 = Wrecked, Sore, Okay, Good, Fresh, with deltas −25, −12, 0, +6, +12.
- **Load:**
  - Day load is `duration_min × intensity`; a null intensity counts as 5.
  - A trained day is a `training_logs` row with `duration_min > 0`. Windows use the `date` column and end yesterday.
  - Acute is days `day−7..day−1`; chronic is days `day−28..day−1`.
  - The ratio is `acute ÷ (chronic ÷ 4)`. Below 0.8 → +5. 0.8 to 1.3 inclusive → 0. Above 1.3 up to 1.5 inclusive → −10. Above 1.5 → −20.
  - The factor needs the first trained day to be on or before `day − 21`, and at least 4 trained days in the chronic window.
- **Rest:**
  - N is the number of consecutive trained days ending `day−1`. N=1 → 0 "Trained yesterday". N=2 → −5. N=3 → −10. N≥4 → −15, each labelled "N days on in a row".
  - N=0 and `day−2` trained → +5 "Rest day yesterday".
  - N=0 and `day−2` not trained → 0 "Rested K days in a row", where K counts back to the last trained day.
  - With no trained day ever, the factor is missing.
- **Injury:** applies only with an active plan whose `plan_started_at` date is on or before `day`. Phase 1/2/3 → −15/−8/−3, labelled "Rehab phase P of 3". The phase comes from `rehab_phase(plan_started_at, day)`.
- **Pain:** applies only with an active plan and a non-null pain on `day`. 0–2 → 0, 3–4 → −10, 5–6 → −20, 7–10 → −30 (plus the cap), labelled "Pain P of 10".
- **Pain trend:**
  - Needs an active plan, today's pain, and at least 2 non-null pains in `day−7..day−1`.
  - `d = today − mean(earlier)`. If `d ≤ −2`: +5 "Pain easing, A → B". If `d ≥ 2`: −10 "Pain rising, A → B". A is the mean rounded half up (`int(mean + 0.5)`) and B is today's pain. Otherwise there is no factor.
- **Safety** is true when today's pain is 7 or more. It is also true when the three most recent non-null pains in `day−6..day`, the last of them today's, strictly increase and `last − first ≥ 3`.
- **Bands:**
  - `push`: 80–100, "Ready to push".
  - `train`: 60–79, "Train normally".
  - `easy`: 40–59, "Keep it easy".
  - `rest`: 0–39, "Rest or rehab only".
- **Feel labels** are "You feel wrecked", "You feel sore", "You feel okay", "You feel good" and "You feel fresh".
- **Load labels:**
  - "Load lighter than your average"
  - "Load about your usual"
  - "Load above your average"
  - "Load well above your average"
- **Missing labels** (shown in the `missing` list):
  - load: "Load: not enough data yet. Log about 3 weeks of sessions."
  - rest: "Rest: log a session to count rest days."
  - pain: "Pain: add today's pain." (active plan, check-in exists, pain null)
- Factors with delta 0 are still listed. The factor order is feel, load, rest, injury, pain, pain_trend.
- **Advice** is one sentence per band × {no injury, injury, finger injury}, each under 90 characters, with no "!". It is plain training guidance and never says an injury "is healing". A "finger injury" is a plan region that is a finger or pulley region; read the region vocabulary from the code.
- **API:**
  - `GET /api/readiness?date=YYYY-MM-DD` and `POST /api/checkin {date, feel, pain}` both require auth.
  - `date` must be ISO and within ±1 day of the server's UTC date, else 422. `feel` outside 1–5 → 422. `pain` outside 0–10 → 422.
  - `pain` is stored as null when there is no active plan.
  - POST upserts on `(user_id, date)` and returns the GET body.
- The GET body shape is exactly the JSON in the spec's API section. Without today's check-in, `checked_in` is false, `score`, `band`, `label` and `advice` are null, `factors` and `missing` are `[]`, and `safety` is false; `history` and `active_injury` are still filled.
- History covers the last 7 days, oldest first, as `{date, score}`. `score` is null on days with no check-in.
- Table `daily_checkins (id SERIAL, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE, date DATE NOT NULL, feel SMALLINT NOT NULL, pain SMALLINT NULL, created_at TIMESTAMPTZ DEFAULT NOW(), updated_at TIMESTAMPTZ DEFAULT NOW(), UNIQUE (user_id, date))`.
- **UI copy:**
  - Labels: "Readiness" and "Check in" (via `CardLabel`).
  - Pain prompt: "Pain in your {region} today, 0–10".
  - Before the slider is touched: "Tap to set".
  - Buttons and links: "Save", "Change today's check-in", "Add today's pain".
  - Error: "Couldn't load readiness", with a "Retry" button.
  - Footer: "Training guidance, not medical advice."
  - Safety line: "Pain this high or rising is worth getting checked. See a physio or doctor, or run the injury check again." It links to `/triage`.
- **Ring colours:** `push` and `train` use `COLORS.primary`, `easy` uses `COLORS.accent`, and `rest` uses `COLORS.danger`.
- **Phase 1 rules hold:**
  - No emoji, glow, gradient text or slogan headline.
  - Motion comes from `lib/motion.js` tokens; respect reduced motion.
  - Icons come from `src/icons.jsx`.
  - Text on green or orange fills uses `text-on-primary`.
  - The `noLightColors` guard test must stay green.
- New files stay under 500 lines. `main.py` and `database.py` are already over that; add only the minimum to them.
- No `Co-Authored-By` trailer on commits. Never run `git stash`. Stage only the files you changed.
- Tests: backend `pytest` (needs the local `DATABASE_URL` the existing API tests use); frontend `cd frontend && npm test`, `npm run build`, `npm run lint` (0 errors).

## Review Focus

1. **Local date vs server UTC around midnight.** A user at 23:30 in UTC−8 sends tomorrow's UTC date minus one. Expect the check-in to save for their local date, and the ±1-day window to accept it. Test in Task 2.
2. **New user with zero logs and no plan who checks in.** Expect a score from feel alone, with load and rest listed under `missing`, and no crash on empty windows (no division by zero in the load ratio). Test in Task 1.
3. **Plan started after the day being scored**, in history. Expect no injury factor that day. Test in Task 1.
4. **Check-in saved, then the request to load readiness fails.** Expect the error card with Retry, never a stale or fake number. Test in Task 4.
5. **Pain slider untouched while an injury is active.** Expect Save disabled; 0 must not be submitted by accident. Test in Task 4.

---

### Task 1: Pure readiness module

**Files:**
- Create: `src/readiness.py`
- Test: `tests/test_readiness.py`

**Interfaces:**
- Consumes: `src/rehab.py` `rehab_phase(plan_started, today) -> {phase, …} | None`.
- Produces:
  - `score_day(day: date, checkins: dict[date, dict], trained: dict[date, dict], plan: dict | None, first_trained: date | None = None) -> dict | None`. When `first_trained` is None, use `min(trained)` if `trained` has entries. The 21-day load gate uses `first_trained`. Returns `None` when there is no check-in on `day`. Otherwise it returns `{score, band, label, advice, factors: [{key,label,delta}], missing: [{key,label}], safety: bool}`.
    - `checkins` maps a date to `{feel:int, pain:int|None}`.
    - `trained` maps a date to `{duration_min:int, intensity:int|None}` and holds only days with `duration_min > 0`.
    - `plan` is `{region:str, plan_started_at: date|datetime|str}`, or None.
  - `readiness_payload(today: date, checkins, trained, plan, first_trained: date | None = None) -> dict` returns the full GET body: `date` as ISO string, `checked_in`, `checkin`, the `score_day` fields, `active_injury: {region, phase} | None`, and `history` covering `today−6..today`.
  - Constants: `BASE = 75`, `PAIN_CAP = 35`, `FEEL_DELTAS`, `BANDS`, `ADVICE`.

- [ ] **Step 1: Write failing tests.** Use plain dict fixtures with no database. Cover:
  - **Feel:** each feel value's delta, and a check-in with feel only giving `score == 75 + delta`. With no logs and no plan, `missing` keys are `["load","rest"]`.
  - **Load boundaries:** ratios 0.79 → +5, 0.8 → 0, 1.3 → 0, 1.31 → −10, 1.5 → −10, 1.51 → −20. Build the `trained` dicts to hit these ratios exactly.
  - **Load gates:** first trained day at `day−20` → load missing, `day−21` → present. Three trained days in the chronic window → missing. A session dated `day` itself does not count toward acute.
  - **Rest:** N = 1, 2, 3, 4 and 6 → 0, −5, −10, −15 and −15. Rest yesterday after training → +5. Three rest days → 0 with the label "Rested 3 days in a row". No trained day ever → rest missing.
  - **Injury:** phases 1, 2 and 3 at plan ages of 0, 14 and 42 days. A plan starting after `day` → no injury factor.
  - **Pain:** values 2, 3, 5, 7 and 10 → 0, −10, −20, −30 and −30. A score that would be 60 with pain 7 → 35. A plan with null pain → `missing` includes pain.
  - **Pain trend:** earlier pains [5, 5], today 3 → +5 "Pain easing, 5 → 3". Earlier [2, 3], today 5 → −10 "Pain rising, 3 → 5" (the mean 2.5 rounds half up to 3: use `int(mean + 0.5)`, not Python `round`, which rounds half to even). One earlier value only → no factor.
  - **Safety:** pain 7 → true. Pains 2, 3, 5 on days −4, −2 and today → true. Pains 2, 3, 4 → false (a rise of only 2). Pains 2, 5 then today missing → false.
  - **Clamping:** deltas below −75 → 0; the score never goes over 100.
  - **Bands:** scores 80, 79, 60, 59, 40 and 39 map to the expected band and label.
  - **Advice:** every `ADVICE` string is under 90 characters with no "!". A finger-region plan selects the finger variant.
  - **`readiness_payload`:**
    - Without a check-in today: `checked_in` false and the nulls listed in Global Constraints. `history` has 7 entries, oldest first, with null scores on days without a check-in.
    - With a plan: `active_injury == {"region": …, "phase": …}`.
    - A zero chronic load never divides by zero.
- [ ] **Step 2: Run** `pytest tests/test_readiness.py -q`. Expected: FAIL, because the module doesn't exist.
- [ ] **Step 3: Implement `src/readiness.py`** to the constants in Global Constraints. Build the factors in the fixed order. Import `rehab_phase` and `_to_date` from `src.rehab`.
- [ ] **Step 4: Run** `pytest tests/test_readiness.py tests/test_rehab.py -q`. Expected: PASS.
- [ ] **Step 5: Commit** with the message `readiness: pure score, factors, history and safety`.

### Task 2: Storage and API

**Files:**
- Modify: `database.py`. Add the `daily_checkins` table in `init_db`, next to `rehab_progress`, plus helpers near `get_active_rehab_plan`. Add `daily_checkins` to the `delete_user` docstring list.
- Modify: `main.py`. Add a Pydantic `CheckinRequest` and two endpoints next to `/api/rehab/plan`.
- Test: `tests/test_readiness_api.py`, following the real-database style of `tests/test_rehab_plan_api.py`.

**Interfaces:**
- Consumes: Task 1 `readiness_payload(today, checkins, trained, plan, first_trained)`; `get_active_rehab_plan(user_id)`.
- Produces:
  - `upsert_checkin(user_id: int, day: str, feel: int, pain: int | None) -> None`
  - `get_checkins(user_id: int, start: str, end: str) -> dict[date, dict]` (inclusive range)
  - `get_trained_days(user_id: int, start: str, end: str) -> dict[date, dict]` (`duration_min > 0` only)
  - `get_first_trained_day(user_id: int) -> date | None`

  The endpoint fetches trained days for `today−35..today` (enough for the chronic window plus history) and check-ins for `today−13..today`. It passes `first_trained=get_first_trained_day(uid)` to `readiness_payload`.
- `GET /api/readiness`: rate limit `60/minute`. `POST /api/checkin`: rate limit `30/minute`. Both use `Depends(get_current_user)`.

- [ ] **Step 1: Write failing API tests.** Register and log in a throwaway user, and clean it up afterwards. Cover:
  - **Before any check-in,** GET today → 200 with `checked_in` false, `score` null and 7 history entries.
  - **POST** `{date: today, feel: 4, pain: null}` → 200 with `checked_in` true and `score == 81`. A second POST with feel 2 overwrites the first: one row, `score == 63`.
  - **Pain without an active plan:** POST pain 6 → stored and returned as null.
  - **With an active plan** (use `create_or_reuse_rehab_plan`): pain 7 → `safety` true and score ≤ 35.
  - **Validation** (all 422): feel 0, feel 6, pain −1, pain 11, date `2020-01-01`, date `not-a-date`. A date of yesterday (UTC) → 200.
  - **Auth:** no token → 401.
  - **Deletion:** deleting the user removes their check-ins (cascade).
  - **History:** a training log dated yesterday shows up in the rest factor ("Trained yesterday").
- [ ] **Step 2: Run** `pytest tests/test_readiness_api.py -q`. Expected: FAIL.
- [ ] **Step 3: Implement** the table, helpers and endpoints. The endpoint computes today from the request `date`, and validates `date` with `_DATE_RE` plus the ±1-day UTC window, raising 422.
- [ ] **Step 4: Run** `pytest tests/test_readiness_api.py tests/test_readiness.py tests/test_rehab_plan_api.py tests/test_account_deletion.py -q`. Expected: PASS.
- [ ] **Step 5: Commit** with the message `readiness: daily_checkins table and readiness/check-in endpoints`.

### Task 3: Seed intensity and demo check-ins

**Files:**
- Modify: `src/seed_climbers.py`. Written intensity becomes the chosen 1–5 key × 2, so it lands on 2, 4, 6, 8 or 10.
- Modify: `src/demo.py`. `create_demo_user` writes check-ins for the 10 days before today, feel only, no pain, drawn from {3, 4, 4, 5, 3, 4, 2, 4, 5, 4} in that order, oldest first. Today is left for the visitor.
- Test: extend `tests/test_seed_climbers.py` and `tests/test_demo_login.py`.

**Interfaces:**
- Consumes: Task 2 `upsert_checkin`.
- Produces: no new interface.

- [ ] **Step 1: Write failing tests.**
  - Every generated session's intensity is in {2, 4, 6, 8, 10}.
  - A demo login creates exactly 10 check-in rows with dates `today−10..today−1`, and none for today.
- [ ] **Step 2: Run** `pytest tests/test_seed_climbers.py tests/test_demo_login.py -q`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the same command. Expected: PASS. Then run the full `pytest -q` and expect no new failures.
- [ ] **Step 5: Commit** with the message `readiness: 1-10 seed intensity and demo check-ins`.

### Task 4: Home check-in and readiness card

**Files:**
- Modify: `frontend/src/api.js`. Add `getReadiness(date)` and `postCheckin({date, feel, pain})`, next to `getRehabPlan`.
- Create:
  - `frontend/src/components/readiness/ReadinessSection.jsx`. It fetches on mount, holds `{status: 'loading'|'error'|'ready', data}`, and renders the check-in card or the readiness card.
  - `frontend/src/components/readiness/CheckInCard.jsx`
  - `frontend/src/components/readiness/ReadinessCard.jsx`
  - `frontend/src/lib/readiness.js`. It holds `FEEL_OPTIONS` (`[{value, label}]` × 5) and `bandColor(band)`, which maps to `COLORS`.
- Modify: `frontend/src/components/HubTab.jsx`. In the logged-in return, render `<ReadinessSection today={today} />` directly under the `Photo`.
- Test:
  - `frontend/src/components/readiness/CheckInCard.test.jsx`
  - `frontend/src/components/readiness/ReadinessSection.test.jsx` (mock `../../api`)

**Interfaces:**
- Consumes: the Task 2 response shape; phase 1 `Ring` (`size, stroke, pct, color, aria-label`), `CountUp` (`to`), `CardLabel`, `Segmented` (`value, options, onChange, id`), and `triage/PainSlider` (`value, onChange`).
- Produces:
  - `CheckInCard({ injury: {region, phase} | null, initial?: {feel, pain}, onSaved(data) })`
  - `ReadinessCard({ data, onOpen })`
  - `ReadinessSection({ today })`, which owns the detail-open state. Task 5 adds the modal.

- [ ] **Step 1: Write failing tests.**
  - **Pain slider visibility:** CheckInCard hides it when `injury` is null and shows it, with "Pain in your finger today, 0–10", when it is set.
  - **Save disabled:** until a feel is picked, and also until the slider is touched when there's an injury ("Tap to set" shows before that).
  - **Save posts** `{date, feel, pain}` and calls `onSaved` with the response.
  - **ReadinessSection, check-in states:** shows the check-in card when `checked_in` is false, and the readiness card (score, label, advice) when it is true.
  - **ReadinessSection, error:** a rejected `getReadiness` shows "Couldn't load readiness", and Retry refetches.
  - **ReadinessSection, failure after save:** a successful save followed by a failed refetch shows the error card, never a number.
  - **Ring:** gets `aria-label` "Readiness 72 of 100".
- [ ] **Step 2: Run** `cd frontend && npx vitest run src/components/readiness`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The cards are `ct-surface`.
  - Feel uses `Segmented` with `id="checkin-feel"` and no initial value. If `Segmented` can't show "nothing selected", pass `value={null}`; if it needs a change, keep the change minimal and keep its own tests green.
  - The pain slider wrapper tracks `touched`.
  - The card swap crossfades with `AnimatePresence` and `TIMING` tokens.
- [ ] **Step 4: Run** `npx vitest run`, `npm run build` and `npm run lint`. Expected: all pass, 0 lint errors.
- [ ] **Step 5: Commit** with the message `readiness: check-in and readiness cards on Home`.

### Task 5: Readiness detail modal

**Files:**
- Create:
  - `frontend/src/components/readiness/ReadinessDetail.jsx`. It uses `ui/Modal` (`title="Readiness"`, `onClose`, `size="md"`).
  - `frontend/src/components/readiness/HistoryBars.jsx`, the 7-bar chart.
- Modify: `frontend/src/components/readiness/ReadinessSection.jsx`. Open the modal from the card. "Change today's check-in" and "Add today's pain" close it and show `CheckInCard` with `initial` filled.
- Test: `frontend/src/components/readiness/ReadinessDetail.test.jsx`

**Interfaces:**
- Consumes: Task 4's `ReadinessSection` and `CheckInCard`, the Task 2 body, and `ui/Modal`.
- Produces: `ReadinessDetail({ data, onClose, onEditCheckin })` and `HistoryBars({ history, today })`.

- [ ] **Step 1: Write failing tests.**
  - The factors render in order with signed deltas ("+6", "−10", and "0" in muted).
  - The `missing` lines render.
  - The safety line and its `/triage` link render only when `data.safety` is true.
  - "Add today's pain" shows when `missing` has a pain entry.
  - The footer "Training guidance, not medical advice." is present.
  - HistoryBars renders 7 bars with today marked, and null days as outlines.
  - "Change today's check-in" calls `onEditCheckin`.
- [ ] **Step 2: Run** `npx vitest run src/components/readiness`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The modal holds the big score and a `CountUp`, then `HistoryBars`, the factor list (label left, delta right; positive `text-primary`, negative `text-orange`, zero `text-muted`), the missing lines, the safety line in `text-danger`, the edit link and the footer in `ct-meta`.
  - History bar heights are `score%`, coloured by band, with the today bar at full opacity and the others at 60%.
- [ ] **Step 4: Run** `npx vitest run`, `npm run build` and `npm run lint`. Expected: all pass.
- [ ] **Step 5: Commit** with the message `readiness: detail view with factors, history and safety line`.

### Task 6: Browser verification (controller)

The controller does this task, not a subagent.

- [ ] **Step 1:** Run the backend locally against a local database only, never the live API. Point the Vite dev server at it. Log in through the demo account or a local test account recorded in the project's seed files.
- [ ] **Step 2:** At 1440 and 375 widths, walk the full flow: the check-in card, picking feel, Save, the ring filling, the detail modal, and the edit flow. Then create a local rehab plan and check the pain slider, a pain of 7 giving the safety line, and the score cap.
- [ ] **Step 3:** Emulate reduced motion and check that nothing animates beyond fades. Walk the anti-slop checklist from the parent spec.
- [ ] **Step 4:** Save screenshots to `docs/mockups/readiness/`. Run `pytest -q`, `cd frontend && npm test && npm run build && npm run lint`.
