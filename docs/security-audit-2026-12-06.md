# CoreTriage security audit: 2026-12-06

Scope and method: see `docs/superpowers/specs/2026-12-06-security-audit-design.md`.
Code read on branch `redesign/settings-modals`. Production was only probed
with header reads (`curl -I`). Dependencies scanned with `pip-audit` and
`npm audit --omit=dev`.

One possible Critical finding needs you to check a Render setting (C1).
Apart from that, nobody can read another user's data through the API today
(see the route table in the appendix). The serious problems are how
sign-ins are revoked, how the rate limiter sees visitors, and how open the
AI chat is.

## Fix status (2026-12-06, uncommitted)

All findings below are fixed in the working tree on `redesign/settings-modals`.
Results: backend 388 tests pass, frontend 123 tests pass, the frontend
builds, and `pip-audit` and `npm audit` are clean. Nothing is committed or
deployed.

| ID | Status | Notes |
|---|---|---|
| C1 | Fixed | Fails closed outside `ENVIRONMENT=development` or `test`, and always on Render (`RENDER` is set there). Still confirm `SECRET_KEY` is set in Render, or the next deploy refuses to start. |
| H1 | Fixed | `users.token_version`, a `tv` claim, and `POST /api/auth/logout-everywhere`. A reset bumps the version; deletion removes the row. Old tokens count as version 0, so nobody is logged out at deploy. |
| H2 | Fixed, verify after deploy | The limiter keys on `CF-Connecting-IP`, then the socket peer. It never uses `X-Forwarded-For`. Failed logins are capped at 10 per 15 minutes per email and IP pair. **After deploy, check `security_log.ip_address` shows real visitor IPs.** If it shows one 10.x address, Render isn't passing the Cloudflare header and the key needs another source. |
| H3 | Fixed | Chat requires sign-in, a demo account gets 5 messages a day, and `llm_daily_usage` caps chat, Hub tips and plan coach notes together (`LLM_GLOBAL_DAILY_CALLS`, default 500). Only the user's own history turns reach the model. Demo plans use static coach notes. |
| Billing | Removed | `src/billing.py`, the routes, the Stripe DB helpers and the `stripe` dependency are gone. DB columns are left in place. `STRIPE_*` env vars on Render can be deleted. |
| M1 | Fixed | The coach seed only promotes a verified address, matched case-insensitively. |
| M2 | Fixed | The hard lockout is replaced by a throttle on failures per email and IP. An attacker's failures never block the owner signing in from another network. A reset clears old lock state. |
| M3 | Fixed (partly) | Login runs bcrypt against a dummy hash, and the forgot-password lookup and email run in the background. **The register "already registered" message is unchanged.** Changing it means a new account can't sign in until it verifies. Say if you want that. |
| M4 | Fixed | At most 200 live demo accounts (`DEMO_MAX_LIVE`), past which the API returns 503. Cleanup also runs at startup. |
| M5 | Fixed in code, wording waiting on you | `security_log` rows older than 90 days are purged, and account deletion scrubs the email from it. Proposed policy wording is below. `legal.js` hasn't been edited. |
| M6 | Fixed | New passwords over 72 bytes get a 400. Login truncates to 72 bytes, matching old bcrypt. |
| L1 | Fixed | python-jose → PyJWT 2.15.0, and requests → 2.33.0. |
| L2 | Fixed | Verification tokens are stored as SHA-256 and expire after 48 h. Links sent before the deploy stop working, and the banner can resend one. |
| L3 | Fixed | Emails are normalised (trimmed and lowercased) at register, login and forgot-password. Lookups are case-insensitive. A `lower(email)` unique index isn't added yet: first check production for case-only duplicates with `SELECT lower(email), count(*) FROM users GROUP BY 1 HAVING count(*) > 1;` |
| L4 | Fixed | Plan generation and `/api/sessions` return generic errors. |
| L5 | Fixed | `limit` params are bounded: sessions 1-100, training 1-365, snapshots 1-24. |
| L6 | Fixed | The body limit counts bytes as they stream, and a bad `Content-Length` gets a 400. The 10 KB cap now bounds every free-text field. |
| L7 | Fixed | A rehab plan only links a session the caller owns. |
| L8 | Fixed | Private leaderboard rows carry no `user_id`, except the viewer's own. |
| L9 | Fixed | Reset tokens are stored as SHA-256. Reset links sent before the deploy stop working. |
| L10 | Fixed | Emails are masked in logs (`m***@domain`). |

**Checks run:** besides the mocked test suite, every new or changed query
ran against a scratch local Postgres 16 database (`coretriage_audit_check`):
token versions, the reset round trip, verification expiry, the coach seed,
the LLM ceiling, the rehab session link, the leaderboard, deletion
scrubbing and the demo cap. That run caught an infinite recursion in demo
cleanup, which the mocks hid and which is now fixed.

**Behaviour changes to know about:**
- Follow-up chat questions no longer carry the AI's earlier answers, only
  your earlier questions.
- `POST /api/auth/logout-everywhere` exists in the API, but there's no
  button for it yet, and normal log out doesn't call it.

**Deploy notes:**
- **Before deploying, run this read-only check on production:**
  `SELECT lower(email), count(*) FROM users GROUP BY 1 HAVING count(*) > 1;`
  Lookups are now case-insensitive and pick the oldest match, so if two
  accounts differ only by case, the newer one could no longer sign in.
- If Render's current `SECRET_KEY` is under 32 characters, the new check
  refuses to start. Replacing the key signs everyone out once.
- Render needs `SECRET_KEY` (32+ characters) and `ENVIRONMENT=production`.
- Optional: set `LLM_GLOBAL_DAILY_CALLS` and `DEMO_MAX_LIVE`.
- Remove `STRIPE_*`.
- Also set a usage limit in the Groq or OpenAI dashboard.
- The frontend chat now asks signed-out visitors to log in, so deploy the
  frontend and API together.

### Proposed privacy-policy wording (for your approval)

These would replace lines in `frontend/src/data/legal.js`.

- **Section 2, AI bullet:** "To answer your questions in the AI chat and
  to write personalised Hub tips and training-plan notes. Your chat
  messages and a summary of your climbing profile and current rehab are
  sent to our AI provider (see Section 4). The injury triage itself runs on
  our own servers and isn't sent to an AI provider."
- **Section 4, provider list:**
  - "AI provider: Groq (or OpenAI, if we switch) processes chat messages
    and profile summaries to generate responses. Providers may keep API
    requests for a limited period for abuse monitoring under their own
    policies. Please don't include names or other identifying details in
    free-text fields."
  - "Error monitoring: Sentry receives error reports and any bug report you
    choose to send, including the email you type into it. We turn off
    automatic collection of IP addresses."
  - "Email delivery: Resend sends our account emails (verification,
    password reset) and so processes your email address."
  - "Hosting: Vercel (website), Render (application server) and Neon
    (database) host the service and process data only as needed to run
    it."
- **Section 5, logs:** "Sign-in security logs (time, IP address, email
  attempted) are deleted after 90 days, and your email is removed from them
  straight away when you delete your account."

---

## What is already solid

- **SQL injection:** every query is parameterised. The f-strings in
  `database.py` only splice in internal constants (column lists, window
  clauses), never user input.
- **Ownership checks:** every route that takes an ID either filters by
  `user_id` or checks ownership: sessions (`main.py:1553`, `database.py:1058`),
  rehab, prescriptions, training and profile. Coach routes are behind
  `require_coach` (`main.py:2150`).
- **Passwords:** hashed with bcrypt at 12 rounds. Reset tokens are random,
  stored hashed, single-use and expire after an hour.
- **Headers:** a strong CSP, HSTS, `X-Frame-Options: DENY` and `nosniff`
  were confirmed live on both coretriage.com and the Render API.
- **CORS:** an explicit origin list. Auth uses a Bearer header, not
  cookies, so cross-site request forgery doesn't apply.
- **Browser:** the token is kept in sessionStorage, and there are no
  `innerHTML` or `dangerouslySetInnerHTML` sinks in `frontend/src`.
- **Sentry:** PII is off on both backend and frontend.
- **Video:** the Movement Analyzer works on-device. No upload route exists,
  and the API caps request bodies at 10 KB.
- **Account deletion:** it exists, needs the password, and cascades to all
  user tables.
- **Secrets:** loaded from the environment. `.env` is gitignored, and no
  env files or API-key patterns were found in tracked files or git
  history. The frontend only reads non-secret `VITE_` values: API URL,
  Sentry DSN and version.
- **Account deletion is complete:** every user table has
  `ON DELETE CASCADE`, and the delete button exists in Settings → Danger
  Zone.
- **Frontend dependencies:** `npm audit` reports 0 vulnerabilities.

---

## Critical (confirm on Render)

### C1. The secret-key check fails open if `ENVIRONMENT` isn't set
`main.py:156-163`

The startup check only refuses the placeholder `SECRET_KEY` when
`ENVIRONMENT=production`. If Render has `SECRET_KEY` set but not
`ENVIRONMENT`, nothing goes wrong. But if `SECRET_KEY` were missing or
`ENVIRONMENT` were unset, the API would sign tokens with the public
`dev-secret-change-in-prod`. Anyone could then forge a token for any user,
including the coach.

I haven't tested this against production.

**Please confirm in Render:**
- `SECRET_KEY` is a long random value.
- `ENVIRONMENT=production`.

**Fix:** refuse to start whenever `SECRET_KEY` is missing or the
placeholder, unless `ENVIRONMENT` is explicitly `development` or `test`.
In other words, fail closed.

## High

### H1. Sign-ins can't be revoked
`main.py:250-268`

`get_current_user` trusts any unexpired JWT without checking the database.

**How it can be abused:**
- A stolen token keeps working for 24 hours after the owner resets their
  password.
- It also keeps working after the account is deleted. Requests then fail
  oddly, or write rows for a user who no longer exists.
- Logging out doesn't invalidate anything on the server.

**Fix:**
- Add a `token_version` integer column to `users` and put it in the JWT as
  `tv`.
- `get_current_user` loads the user's `token_version`. It returns 401 if
  the row is gone or the version differs. Use one indexed query.
- Bump the version on password reset, on account deletion (the row goes
  anyway) and on a new "sign out everywhere" action.
- Existing tokens have no `tv`, so treat a missing claim as version 0 to
  avoid logging everyone out at deploy.

### H2. The rate limiter probably can't tell visitors apart on Render (unconfirmed)
`main.py:213`, `main.py:288-292`, `Procfile`

slowapi keys on `request.client.host`. Uvicorn only trusts forwarded headers
from 127.0.0.1 by default, and the Procfile doesn't change that. Behind
Render's proxy, `client.host` is likely the proxy's own address, so every
visitor shares one bucket.

**Effects:**
- The 5-per-minute login, register and reset limits apply to the whole app,
  not each attacker. One script can lock everyone out of signing in.
- Brute-force protection then rests on the per-email lockout alone (see M2).

Separately, `_get_client_ip` trusts the leftmost `X-Forwarded-For` value,
which any client can set. So IPs in `security_log` can be forged.

**To confirm:** look at Render's request logs. If uvicorn's access lines
show the same 10.x address for everyone, this is confirmed.

**Fix:**
- Key the limiter on a client IP that can't be forged. The API's response
  headers show Cloudflare in front of Render, so the right header (the
  rightmost `X-Forwarded-For` entry, `CF-Connecting-IP` or
  `True-Client-IP`) has to be picked by checking what Render actually
  sends, not assumed. Use the same helper for `security_log`.
- Add a second login limit keyed on the email address, so attempts against
  one account are capped however many IPs the attacker uses.

### H3. The AI chat is open to signed-out visitors with no app-wide cap
`main.py:1377-1481`, plus `src/hub_tips.py:294` and `src/coach.py:1091`

**What's wrong:**
- Signed-out callers are bounded only by the (shared, see H2) IP limit.
  With Groq's free tier, abuse drains the daily quota and chat drops to
  article excerpts for everyone.
- `history` is taken from the client as-is, so a caller can insert fake
  `assistant` turns to steer the model.
- The keyword blocklist (`main.py:181-188`) is easy to get around, and it
  rejects ordinary text such as "how do I act as a belayer".
- Plan generation and Hub tips also call the LLM, and no shared ceiling
  covers them.

**Fix (as agreed):**
- `/api/chat` requires sign-in.
- Keep the per-user daily token cap.
- Demo accounts get about 5 messages a day.
- Add one app-wide daily ceiling in the DB, shared by chat, plan coach
  notes and Hub tips. Once it's hit, return the article-excerpt fallback
  with a "resting until tomorrow" message.
- Accept only `user`-role history from the client. Rebuild assistant turns
  as plain quoted context, or drop them.
- Remove the dead `FREE_CHAT_LIMIT` and tier branch.
- Drop "act as" from the blocklist.
- Also set a spending or usage limit in the Groq/OpenAI dashboard. That
  one is a manual step for you.

---

## Medium

### M1. The coach role is granted by email on every startup, verified or not
`main.py:318-323`, `database.py:709-720`

Every boot runs `UPDATE users SET role='coach' WHERE email = COACH_EMAIL`.

**How it can be abused:** if your own account were ever deleted, someone
could register your address without verifying it. The next deploy would
make them coach, which gives them every client's private messages and
lets them write prescriptions.

**Fix:** only promote when `email_verified = TRUE`. That closes the
scenario, because a re-registered address can't verify without access to
your inbox.

### M2. Anyone can lock any user out
`database.py:576-592`, `main.py:662-678`

Five wrong passwords lock the account for 15 minutes, and anyone who knows
the email address can trigger that. Repeating it locks the user out
indefinitely. A successful password reset doesn't clear the lock either.

**Fix:**
- Rely on the per-email rate limit from H2 instead of a hard lock, or lock
  only per email-and-IP pair.
- Clear `failed_login_attempts` and `locked_until` on a successful reset.

### M3. Sign-up, login and reset reveal which emails have accounts
`main.py:598-602`, `main.py:672`, `main.py:1276-1281`

- Register returns a distinct "already registered" error.
- Login skips bcrypt for unknown emails, despite the comment, so it answers
  noticeably faster.
- Forgot-password sends the email inline, so it's slower for real
  accounts.

Together these confirm whether an email has an account, and with it a
likely injury history.

**Fix:**
- Run `verify_password` against a fixed dummy hash when the user is
  missing.
- Send reset emails in a background task, so the response time is the
  same either way.
- For register, return the same success response either way. If the email
  is taken, email that address a "you already have an account" note.
  Note: this changes the sign-up UX, because a new user has to verify
  before signing in. A softer option is to keep the message and rely on
  the H2 rate limits. Your call.

### M4. Demo accounts can be created without limit
`src/demo.py:56-110`, `main.py:705-713`

Each click creates a user plus 30 training logs. The cap is 5 a minute on
the shared IP bucket (H2), and cleanup only runs when the next demo is
created.

**How it can be abused:**
- A script can fill Neon's free 0.5 GB storage.
- Each demo account comes with a fresh per-user LLM allowance.

**Fix:**
- Add a global cap on live demo accounts (for example 200). Past it,
  return "demo is busy, try again later".
- Run cleanup on startup as well.
- Demo accounts get the small chat allowance from H3 and no plan
  generation.

### M5. The privacy policy doesn't match what the app does
`frontend/src/data/legal.js:35`, `:50`, `:58-59`; `database.py:207`, `:654`

**Where it's wrong:**
- It names OpenAI. Chat now prefers Groq (`src/llm.py`).
- It doesn't mention Sentry (errors and the bug-report widget) or Resend
  (email).
- It says logs are kept 90 days, but `security_log` is never purged.
- Deleting an account leaves the email in `security_log` rows forever.
  That contradicts "we delete within 30 days".

Apple requires an accurate policy (see the App Store section).

**Fix:**
- Purge `security_log` older than 90 days, for example on startup or each
  demo creation.
- Null `email_attempted` for the user on account deletion.
- I draft the policy wording updates, and you approve the text.

### M6. Passwords longer than 72 bytes crash register, login and reset
`main.py:242-247`

bcrypt 5.0 raises `ValueError` on inputs over 72 bytes (confirmed locally),
which surfaces as a 500. Password managers that generate long passphrases
hit this.

**Fix:**
- On register and reset, reject passwords over 72 UTF-8 bytes with a
  clear 400.
- On login and account deletion, truncate to 72 bytes before checking.
  bcrypt 4.x truncated silently, and `requirements.txt` had bcrypt
  unpinned until 2026-05-30, so existing long-password users then match
  their stored hash.

---

## Low

| # | Finding | Where | Fix |
|---|---------|-------|-----|
| L1 | `python-jose` 3.5.0 has PYSEC-2026-4298 (HMAC key confusion). It isn't exploitable here, since the app uses HS256 with a symmetric secret and pins `algorithms`, but the library is barely maintained and pulls in vulnerable `ecdsa`. `requests` 2.32.5 has PYSEC-2026-2275 (local temp-file issue). | `requirements.txt`, `main.py:45` | Switch to `PyJWT` (a small API change: `jwt.encode`/`jwt.decode`, `jwt.PyJWTError`). Bump `requests` to 2.33.0. |
| L2 | Email verification tokens are stored in plaintext and never expire. | `database.py:722-760` | Store a SHA-256 hash and reject tokens older than 48 h. |
| L3 | Emails aren't normalised or validated at register, so `Foo@x.com` and `foo@x.com` become two accounts, and reset only matches the exact case. | `main.py:450`, `:598`, `database.py:530`, `:546` | Strip, lowercase and check format on register, login, forgot-password and demo. Add a `lower(email)` unique index after checking for existing duplicates. |
| L4 | Internal error text is returned to clients: plan generation and `db_error`. | `main.py:1745`, `main.py:1509` | Log the exception and return a generic message. |
| L5 | `limit` query params are unvalidated. A negative or huge value probably causes a 500 or a large query. Not tested, since there's no local DB in this environment. | `main.py:1507`, `:1851`, `:1173` | Bound them with `Query(ge=1, le=100)`. |
| L6 | The body-size limit only reads `Content-Length`. Chunked requests skip it, and a non-numeric value would raise in `int()` if the server passes it through (not tested). Text fields (`notes`, `intake_json`, coach messages over HTTP) have no max length. | `main.py:386-394`, `:439-501`, `:530` | Count bytes as they stream, or reject requests without `Content-Length` on POST/PATCH/DELETE. Add `max_length` to free-text fields. |
| L7 | The rehab plan accepts another user's `session_id`. It only links, it doesn't expose data. | `main.py:1944`, `database.py:2491` | Ignore `session_id` unless it belongs to the caller. |
| L8 | The leaderboard returns `user_id` for climbers marked private, which allows correlating them. | `database.py:2225` | Omit `user_id` for private rows other than the viewer's own. |
| L9 | Password reset runs bcrypt on every pending token for each attempt. | `database.py:795-830` | Tokens are high-entropy, so store SHA-256 and look up by hash. |
| L10 | Email addresses appear in Render logs (coaching inquiry, email send errors). | `main.py:2218`, `src/email.py:43`, `:68`, `:75` | Log the user id or a masked email instead. |

## Removal agreed: paid plans

- Delete `src/billing.py`, the `/api/billing/*` routes (`main.py:2277-2433`)
  and the `STRIPE_WEBHOOK_SECRET` startup check (`main.py:164-169`).
- Remove `stripe` from `requirements.txt` and the billing UI in the
  frontend.
- Strip tier and subscription fields from responses where they're unused.
- Leave the DB columns in place: dropping them is a migration with no
  security value.

---

## App Store readiness

These are from Apple's App Review Guidelines as I know them, **not
re-checked against the current text**. I'll verify each against the live
guidelines before you submit.

1. **Account deletion (5.1.1(v)):** met, with an in-app delete that needs
   the password. M5 makes it complete by clearing the email from
   `security_log`.
2. **Privacy policy (5.1.1(i)):** must be linked in the app and in App
   Store Connect and must be accurate (M5). The privacy label should
   declare:
   - Health & Fitness (injury and rehab data)
   - Contact Info (email)
   - User Content (chat and coach messages)
   - Diagnostics (Sentry)
   - Tracking: none
3. **Medical content (1.4.1):** the triage presents "possibilities" behind
   a disclaimer gate and cites its sources, which is the right shape.
   - Keep the gate before the first triage, and keep saying it isn't a
     diagnosis.
   - Show "see a clinician" guidance whenever red flags fire.
   - Avoid the word "diagnosis" in UI copy. The API field is called
     `diagnosis` (`main.py:1570`), so check that it isn't shown.
4. **Health data (5.1.3):** don't use injury data for ads or share it with
   data brokers. That's true today. Keep it out of any future analytics
   SDK.
5. **Sign in with Apple (4.8):** not needed while sign-in is email and
   password only. It becomes required if you add Google or another
   third-party login.
6. **Payments (3.1.1):** moot once billing is removed.
7. **Wrapper-specific work, for when you build the iPhone app:**
   - Add the wrapper's origin (for example `capacitor://localhost`) to CORS
     (`main.py:345`) and to the CSP `connect-src`.
   - sessionStorage won't keep users signed in across app launches. Store
     the token in the iOS Keychain through the wrapper.
   - Add `NSCameraUsageDescription` and `NSPhotoLibraryUsageDescription`
     for the Movement Analyzer.
   - Guideline 4.2 (minimum functionality) rejects thin website wrappers,
     so plan at least one native feature (push reminders for rehab, for
     example).

## Proposed fix order

1. C1 fail-closed secret check, plus you confirming the Render env vars
2. H1 token revocation
3. H2 rate-limit IP keying and per-email login limit
4. H3 chat lock-down and app-wide LLM ceiling
5. Billing removal
6. M1 to M6
7. L1 to L10
8. The privacy policy draft goes to you for wording approval.

Each fix gets a test in `tests/` where practical. The full suite and a
frontend build run at the end. Nothing is committed or deployed until you
ask.

---

## Appendix: route table

Key:
- **Auth:** S = signed-in user, C = coach only, O = optional token, — = public.
- **Own:** how the route is scoped to the caller. "self" means it only
  ever uses the token's user id.
- **Demo:** whether demo accounts are blocked.

| Route | Auth | Own | Demo blocked | Input bounds | Limit | Notes |
|---|---|---|---|---|---|---|
| POST /api/auth/register | — | n/a | n/a | password rules, no max (M6), email unvalidated (L3) | 5/min | M3 |
| POST /api/auth/login | — | n/a | n/a | — | 5/min | M2, M3, H2 |
| POST /api/auth/demo | — | n/a | n/a | — | 5/min | M4 |
| GET /api/auth/me | S | self | no | — | 60/min | |
| POST /api/auth/disclaimer | S | self | no | — | 10/min | |
| POST /api/auth/verify-email | — | token | n/a | 10-200 chars | 10/min | L2 |
| POST /api/auth/resend-verification | S | self | no | — | 3/min | |
| DELETE /api/auth/account | S | self + password | no | — | 5/min | M5 |
| POST /api/auth/forgot-password | — | n/a | n/a | — | 5/min | M3 |
| POST /api/auth/reset-password | — | token | n/a | password rules | 5/min | H1, M2, L9 |
| PATCH /api/auth/me/display-name, leaderboard-private, avatar | S | self | no | regex / allowlist | 10-20/min | |
| GET /api/me/state, /api/me/prescription, /api/me/pentagon-snapshots | S | self | no | snapshot `limit` unbounded (L5) | 60/min | |
| POST /api/prescriptions/check | S | self, key checked against own block | no | date regex, key ≤200 | 60/min | |
| GET /api/health, /api/kb | — | n/a | n/a | — | 60/min | no secrets in body |
| POST /api/triage | — | n/a | n/a | pydantic bounds | 60/min | no LLM |
| POST /api/chat | O | self context | no | 4000 chars, 20 history | 20/min, 100/h | H3 |
| GET /api/chat/context | O | self | no | — | 60/min | |
| GET/POST /api/sessions | S | self | no | `limit` unbounded (L5), `intake_json` unbounded (L6) | 60/min | |
| GET/DELETE /api/sessions/{id} | S | ownership checked / `user_id` in WHERE | no | int | 60/min | |
| GET/POST /api/profile, POST /api/profile/body | S | self | no | strings unbounded (L6) | 60/min | |
| POST /api/plans/generate | S | self | no | — | 10/min | LLM (H3), L4 |
| GET /api/plans/active | S | self | no | — | 60/min | |
| GET/POST /api/training | S | self | no | climbs validated, notes unbounded | 60/min | |
| GET/POST/DELETE /api/rehab/progress… | S | self | no | date regex, key/region bounded | 60/min | |
| GET/POST /api/rehab/plan | S | self | no | region ≤50 | 30-60/min | L7 |
| GET /api/training/stats, baseline, pyramid | S | self | no | allowlists | 60/min | |
| GET /api/training/leaderboard | S | public board, opt-out honoured | no | allowlists, limit 1-50 | 60/min | L8 |
| GET /api/awards, GET/POST /api/hub/tip… | S | self | no | date regex | 30-60/min | hub tip uses LLM (H3) |
| POST /api/coach/message, GET /api/coach/thread | S | own thread | yes (message) | 1000 chars | 20-60/min | |
| POST /api/coaching/inquiry | O | n/a | no | name/email/message bounded, HTML-escaped | 3/h | L10 |
| /api/admin/coach/* | C | coach sees all | n/a | axis allowlist | 20-60/min | M1 |
| /api/billing/* | S / Stripe signature | self | checkout only | — | 10/min | to be removed |
