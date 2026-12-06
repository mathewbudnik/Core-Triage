# Security audit and App Store readiness: design

Date: 2026-12-06. Status: draft, awaiting approval. Not committed.

## Why

CoreTriage holds injury history, training logs and private coach messages.
The owner wants to stop password leaks, account takeover and people
reaching data that isn't theirs, and to be ready for an eventual iPhone App
Store release. They aren't sure how to approach backend security, so the
audit has to be systematic, not a spot check.

## Goals

- Find every way one person can sign in as, read, or change another
  person's data, and fix it.
- Make sure password hashes, tokens and emails never leak in responses,
  logs or errors.
- Keep the AI chat, but make it impossible to drain the free LLM quota.
- Remove paid plans (Stripe) entirely.
- Leave the app meeting Apple's rules for account deletion, privacy
  disclosure and health/medical content.

## Non-goals

- A full penetration test of production. Testing is local; against
  coretriage.com and the Render API we only read response headers.
- Building the iPhone app itself. We only make the web app and API ready
  for a wrapper around it.
- Reworking features beyond what a fix needs.

## Anti-goals

- Breaking sign-in for existing users (for example, a token change that
  logs everyone out with no way back in).
- Making the app hostile to try: the demo button must keep working.
- Committing, pushing or redeploying without the owner asking.

## Constraints

- Free tiers: Vercel (frontend), Render (API, manual redeploys), Neon
  (Postgres). No paid security services.
- Any change to `frontend/vercel.json` headers also bumps the Workbox
  `cacheId` in `frontend/vite.config.js`.
- Don't read `.env` files; check how secrets are loaded instead.
- No Co-Authored-By trailer on commits; never commit secrets.
- Existing tests in `tests/` must keep passing; each fix gets a test where
  one is practical.

## Decisions made

1. **Paid plans are removed.** Stripe, `src/billing.py`, the
   `/api/billing/*` routes, the `STRIPE_WEBHOOK_SECRET` startup check and
   the frontend billing UI go. The app is already free (`get_user_tier`
   returns "pro"). DB columns for subscriptions can stay unused; dropping
   them is the builder's call. This also removes the App Store
   in-app-purchase question.
2. **AI chat: signed-in only, with per-person and app-wide daily caps**
   (the owner picked option 1).
   - `/api/chat` requires a signed-in user.
   - The existing per-user daily token cap stays.
   - Demo accounts get a small allowance (about 5 messages a day).
   - A new app-wide daily ceiling turns chat off for the rest of the UTC
     day once reached; users get a clear "chat is resting until tomorrow"
     message and the article-excerpt fallback keeps working.
   - Chat history sent by the browser is no longer trusted: client-supplied
     "assistant" turns are dropped or bounded so they can't steer the model.

   Options considered: (2) keep signed-out chat with a per-IP allowance,
   rejected because IP limits are weak on mobile networks and depend on a
   rate limiter that doesn't see real IPs on Render today; (3) verified-email
   accounts only, rejected as too much friction and it shuts demo users out.

## Approach: how the audit runs

One sensible way, so no alternatives here:

1. **Route table.** Every route in `main.py` gets a row: does it require
   sign-in, does it check ownership, does it block demo accounts, does it
   bound its input, what is its rate limit. Gaps become findings.
2. **Area reviews**, each producing findings:
   - Auth: hashing, login/register/reset/verify flows, token lifetime and
     revocation (tokens currently survive password reset and account
     deletion), lockout abuse, email case normalisation, enumeration via
     responses and timing, the startup `COACH_EMAIL` role seed.
   - Authorization: IDOR on every ID-taking route, coach-only routes,
     demo account limits (`src/demo.py`).
   - Data exposure: response bodies, logs, Sentry, error text, CORS, the
     CSP and headers in `frontend/vercel.json` and the API middleware,
     token storage in the browser, secrets loading.
   - Input and injection: SQL building in `database.py`, request size
     limits, LLM prompt injection and cost abuse. Video is analysed
     on-device and never uploaded; the audit confirms that.
   - Infrastructure: what client IP the rate limiter sees behind Render's
     proxy.
3. **Dependency scan** with `pip-audit` and `npm audit`, not memory.
4. **App Store readiness**: in-app account deletion (exists; check it
   deletes everything), the existing privacy policy in
   `frontend/src/data/legal.js` checked against what the app really
   collects (Sentry, LLM provider, email provider), data-collection
   disclosures for Apple's privacy label,
   medical disclaimer, Sign in with Apple only if third-party login is
   ever added. Current Apple rules are checked, not recalled.

## Deliverables

- `docs/security-audit-2026-12-06.md`: findings ranked Critical / High /
  Medium / Low, each with file:line, how it could be abused, and the fix.
- After the owner approves the report: fixes applied in severity order,
  with tests, verified by `pytest` and a frontend build. Nothing
  committed or deployed unless asked.

## Leads already spotted (to confirm in the audit)

- `/api/chat` is open to signed-out users (`main.py:1377`).
- JWTs are checked without touching the DB, so they outlive password
  reset and account deletion (`main.py:259`).
- `COACH_EMAIL` gets the coach role on every startup by email match,
  verified or not (`main.py:321`, `database.py:709`).
- Login skips the bcrypt check for unknown emails, so timing reveals
  which emails exist (`main.py:672`); register says so outright
  (`main.py:598`).
- Lockout is per email, so anyone can lock a user out by failing logins.
- `_get_client_ip` trusts the first `X-Forwarded-For` value, which is
  spoofable (`main.py:288`).
- Email verification tokens are stored in plaintext with no expiry check
  seen yet (`database.py:722`).
- Body size limit only trusts `Content-Length` (`main.py:386`).

## Left to the builder

- The exact token-revocation mechanism (for example a per-user
  `token_version` claim checked against the DB), as long as existing
  sessions keep working until they expire or are revoked.
- The app-wide chat ceiling's number and where it is stored (DB row vs
  env var), defaulting to something safely under Groq's free daily quota.
- Whether to drop the unused subscription columns.

## Calls made without the owner (check these)

- Legal text (privacy policy, disclaimer) changes are drafted for the
  owner to approve wording; they are not shipped as-is.
- Demo chat allowance of about 5 messages a day.
- Report location `docs/security-audit-2026-12-06.md`.
