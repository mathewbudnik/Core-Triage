# Security Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (owner said "start fixes"; run natively in this session). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Fix the findings in `docs/security-audit-2026-12-06.md` in severity order.

**Architecture:** FastAPI app in `main.py`, Postgres helpers in `database.py`. Tests mock `main.*` DB helpers with `unittest.mock` and use `TestClient`; there is no test database.

**Tech Stack:** FastAPI, psycopg2, bcrypt 5, slowapi, PyJWT (replacing python-jose), React/Vite frontend.

**Spec:** `docs/superpowers/specs/2026-12-06-security-audit-design.md` and `docs/security-audit-2026-12-06.md`

## Global Constraints

- Don't commit, push or redeploy unless the owner asks.
- Existing sign-ins must keep working through the deploy. Tokens without a `tv` claim count as version 0.
- The demo button must keep working.
- A change to `frontend/vercel.json` headers also bumps the Workbox `cacheId` in `frontend/vite.config.js`.
- Legal text changes are drafts for the owner to approve, not shipped.
- Run tests with `.venv/bin/python -m pytest -q`. The baseline is 361 passing.

## Review Focus

1. A token for a deleted user should return 401, not a 500. Tested in Task 2.
2. A login with a password over 72 bytes should return 401, not a 500. Tested in Task 7.
3. Chat should keep answering from the article excerpts once the app-wide ceiling is hit. Tested in Task 4.
4. A spoofed `X-Forwarded-For` should not change the rate-limit key. Tested in Task 3.
5. The demo account should still be able to chat within its allowance. Tested in Task 4.

---

### Task 1: C1, refuse to start with a weak secret
- Modify `main.py:153-169`. Raise `RuntimeError` unless `SECRET_KEY` is set and isn't the placeholder, except when `ENVIRONMENT` is `development` or `test`. The default stays `development` for local runs, so the change is in which values pass: an unset `ENVIRONMENT` is development locally, and Render sets `production`. Also drop the `STRIPE_WEBHOOK_SECRET` check (billing is removed in Task 5).
- Tests go in `tests/test_startup_checks.py`. Extend the existing ones: placeholder plus `ENVIRONMENT=staging` should raise.

### Task 2: H1, revocable tokens
- **DB:** in `database.py` init_db, add `ALTER TABLE users ADD COLUMN token_version INT NOT NULL DEFAULT 0` using the existing `_add_column` pattern.
- **DB functions:**
  - `get_token_version(user_id) -> int | None` returns None if the user is missing.
  - `bump_token_version(user_id) -> None`.
  - `consume_password_reset_token` bumps the version and clears the lockout in the same UPDATE.
- **`main.py`:**
  - `create_token(user_id, email)` adds `tv`.
  - `get_current_user` and `_optional_user` compare `payload.get("tv", 0)` against `get_token_version`. A mismatch or None gives 401 (or None for `_optional_user`).
- **New route:** `POST /api/auth/logout-everywhere` bumps the version.
- **`tests/conftest.py`:** an autouse fixture patches `main.get_token_version` to return 0, so existing mocked tests stay valid.
- **Tests:** `tests/test_token_revocation.py` covers a missing user (401), a version mismatch (401), a legacy token without `tv` while the DB holds 0 (200), and logout-everywhere calling bump.

### Task 3: H2, client IP and per-email login limit
- `main.py`: add `client_ip(request) -> str`. It prefers `CF-Connecting-IP`, then `True-Client-IP`, then the rightmost `X-Forwarded-For` entry, then `request.client.host`.
  - The limiter is `Limiter(key_func=client_ip)`.
  - `_get_client_ip` is replaced by `client_ip`.
  - Before shipping, confirm in Render logs which header holds the real client IP.
- Per-email login throttle: on `/api/auth/login`, an in-memory sliding window of 10 attempts per 15 minutes per lowercased email, returning 429. A single Render instance makes in-memory acceptable. This replaces the hard DB lock (M2): `increment_failed_login` no longer sets `locked_until`.
- Tests go in `tests/test_client_ip.py`. Spoofing the leftmost `X-Forwarded-For` entry shouldn't change the key, `CF-Connecting-IP` should win, and an 11th attempt should return 429.

### Task 4: H3, chat lock-down and app-wide LLM ceiling
- **`/api/chat`:** requires `get_current_user`. Remove the `FREE_CHAT_LIMIT` and tier branch, and drop "act as" from `_INJECTION_PATTERNS`.
- **Client history:** keep only `role == "user"` turns from the client, so assistant turns are dropped.
- **Demo allowance:** demo users get `DEMO_CHAT_DAILY_LIMIT = 5` messages a day, counted with `consume_openai_tokens` using a daily cap of `5 * PREFLIGHT_TOKENS`.
- **App-wide ceiling:**
  - Add a table `llm_daily_usage(day DATE PRIMARY KEY, calls INT)`.
  - Add `consume_global_llm_call(daily_cap: int) -> bool`, an atomic upsert-and-check.
  - Set `LLM_GLOBAL_DAILY_CALLS` from env, default 500.
  - Call it before every LLM call: chat in `main.py`, `generate_tip` in `src/hub_tips.py` and `_enrich_coach_notes` in `src/coach.py`. On False, fall back to the existing non-AI output.
- **Frontend:** `AIChatView` shows a sign-in prompt to signed-out users.
- **Tests** in `tests/test_chat_limits.py`:
  - Anonymous requests get 401.
  - Assistant history isn't sent to the model.
  - With the ceiling exhausted, the response is the passages answer.
  - A demo user's 6th message gets 429.

### Task 5: Remove billing
- Delete `src/billing.py`, the `/api/billing/*` routes, `stripe` in `requirements.txt` and the billing tests.
- On the frontend, remove the billing API calls and UI.
- Leave the DB columns in place.

### Task 6: M1, M4, M5 server side
- **M1:** the coach seed only promotes rows with `email_verified = TRUE`. Change `set_user_role_by_email` to accept `require_verified=True`.
- **M4:** `demo.create_demo_user` refuses past `DEMO_MAX_LIVE = 200` live demo users and raises `DemoCapacityError`; the route returns 503. Cleanup also runs at startup. Demo users get 403 on `/api/plans/generate`.
- **M5:**
  - Add `purge_security_log(days=90)` and call it at startup and on demo creation.
  - `delete_user` nulls `email_attempted` for that user's email.
  - Draft the privacy-policy wording into the report for the owner. Don't edit `legal.js` until approved.

### Task 7: M3, M6 and the Low findings
- **M6:** add `_pw_bytes(pw)`. Register and reset reject passwords over 72 bytes with 400. `verify_password` truncates to 72 bytes.
- **M3:**
  - Login checks against a module-level `_DUMMY_HASH` when the user is missing.
  - Forgot-password sends the email through `BackgroundTasks`.
  - The register message stays as it is (owner's call, flagged in the report).
- **L1:** switch python-jose to PyJWT and bump `requests` to 2.33.0.
- **L2:** store the verification token as SHA-256 and expire it after 48 hours.
- **L3:** add `normalize_email` (strip, lowercase, format check) and use it in register, login, forgot and demo. The DB lookup uses `lower(email)`.
- **L4:** return generic error messages.
- **L5:** bound `limit` with `Query(ge=1, le=100)`.
- **L6:** reject POST/PATCH/DELETE bodies that have no numeric Content-Length unless chunked, and count chunked bodies as they stream. Add `max_length` to free-text fields.
- **L7:** `create_or_reuse_rehab_plan` ignores a foreign `session_id`.
- **L8:** drop `user_id` from private leaderboard rows.
- **L9:** reset tokens use a SHA-256 lookup, while still accepting the bcrypt-hashed tokens already pending.
- **L10:** mask emails in logs.
- **Tests:** add to the existing test files for each area.

### Task 8: Verify
- `.venv/bin/python -m pytest -q` passes.
- `cd frontend && npm run build` succeeds.
- Update the report with each finding's status.
