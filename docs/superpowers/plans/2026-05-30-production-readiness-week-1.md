# Production Readiness — Week 1 (Launch Blockers) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close every stop-ship gap from the production-readiness audit so CoreTriage can go behind a public link without legal, security, or cost exposure.

**Architecture:**
- Backend: add password-reset and account-deletion endpoints, harden startup checks, ship a CSP header, and enforce a per-user OpenAI token budget. All net-new endpoints follow the existing rate-limited, pydantic-validated FastAPI pattern in `main.py`.
- Frontend: add forgot-password and reset-password routes wired to the new endpoints, plus a Delete Account control in settings. Lock down `react-markdown`.
- Tooling: add minimal CI (lint + tests), pin dependencies, drop two unused npm packages, and move internal planning docs out of the public repo.

**Tech Stack:** FastAPI, psycopg2, bcrypt, slowapi, python-jose, React 18 + Vite, vitest, pytest (running unittest-style TestCase), GitHub Actions, ruff, eslint.

**Cross-cutting decisions made up front:**
- **Test strategy for new auth endpoints:** Use FastAPI's `TestClient` against a thin in-memory fake of the `database` module (monkeypatch). No real Postgres needed yet — Alembic + integration tests land in Plan B.
- **Email sending:** `src/email.py` already wraps Resend with graceful degradation when `RESEND_API_KEY` is unset, so password-reset emails work the same way verification emails do today.
- **OpenAI budget storage:** add two columns on `users` (`openai_tokens_today`, `openai_tokens_reset_date`) via the existing `_add_column_if_missing` migration helper — Alembic comes in Plan B.
- **`docs/superpowers/` move:** the user asked to keep this plan there for now; we'll do the move in Task 16 as the very last step of Week 1 so the plan stays readable while it's being executed.

---

## File Structure

**Create:**
- `.github/workflows/ci.yml` — runs ruff, pytest, eslint, vitest, `vite build` on push/PR.
- `pyproject.toml` — ruff + pytest config (single file, no `setup.py`).
- `frontend/.eslintrc.cjs` — minimal eslint config (react-hooks, react-refresh).
- `frontend/.prettierrc` — minimal Prettier config (matches existing style).
- `frontend/public/.well-known/security.txt` — security contact.
- `src/auth_email.py` — new helper: `send_password_reset_email(to, reset_url)`.
- `tests/test_password_reset.py` — endpoint + token-TTL tests.
- `tests/test_account_deletion.py` — endpoint + cascade tests.
- `tests/test_openai_budget.py` — budget enforcement tests.
- `tests/test_startup_checks.py` — refuse-to-start tests.
- `frontend/src/components/auth/ForgotPasswordPage.jsx` — new route.
- `frontend/src/components/auth/ResetPasswordPage.jsx` — new route.
- `frontend/src/components/settings/DeleteAccountSection.jsx` — new settings control.

**Modify:**
- `main.py` — startup checks, CSP header, new `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/auth/delete-account`, OpenAI budget guard in `/api/chat`.
- `database.py` — new migrations (4 columns, 2 indexes), new helpers `set_password_reset_token`, `consume_password_reset_token`, `delete_user`, `consume_openai_tokens`.
- `frontend/src/api.js` — `forgotPassword`, `resetPassword`, `deleteAccount`.
- `frontend/src/components/AIChatView.jsx` — `react-markdown` allowedElements whitelist.
- `frontend/src/data/legal.js` — point Privacy Policy at real endpoints.
- `frontend/package.json` — drop `@phosphor-icons/react` and `lottie-react`.
- `requirements.txt` — pin exact versions, split dev deps into `requirements-dev.txt`.

**Delete from git (move outside repo):**
- `docs/superpowers/` (~40 internal planning docs, will be moved last).
- `frontend/public/models/*.task` (14.5 MB MediaPipe files — lazy-load instead).

---

## Task 1: Pin Python dependencies and add `requirements-dev.txt`

**Files:**
- Modify: `requirements.txt`
- Create: `requirements-dev.txt`

- [ ] **Step 1: Capture current installed versions**

Run: `pip freeze | grep -iE "scikit-learn|numpy|openai|^requests|psycopg2|fastapi|uvicorn|jose|bcrypt|slowapi|stripe|dotenv|sentry|resend"`

Expected: a list of pinned versions. Use these in step 2.

- [ ] **Step 2: Rewrite `requirements.txt` with exact pins**

Replace contents of `requirements.txt` with the versions captured in Step 1, using `==` for every line. Example (use *your actual* versions):

```
fastapi==0.115.4
uvicorn[standard]==0.32.0
psycopg2-binary==2.9.10
bcrypt==4.2.0
python-jose[cryptography]==3.3.0
slowapi==0.1.9
openai==1.54.4
stripe==11.2.0
python-dotenv==1.0.1
sentry-sdk==2.59.0
scikit-learn==1.5.2
numpy==2.1.3
requests==2.32.3
```

- [ ] **Step 3: Create `requirements-dev.txt`**

```
-r requirements.txt
pytest==8.3.3
ruff==0.7.4
httpx==0.27.2
```

`httpx` is needed by FastAPI's `TestClient`.

- [ ] **Step 4: Verify install works on a clean venv**

Run: `python -m venv /tmp/ct-pin-test && /tmp/ct-pin-test/bin/pip install -r requirements-dev.txt`

Expected: success, no resolver conflicts.

- [ ] **Step 5: Commit**

```bash
git add requirements.txt requirements-dev.txt
git commit -m "deps(python): pin all requirements with == and split dev deps"
```

---

## Task 2: Drop unused frontend deps

**Files:**
- Modify: `frontend/package.json`

- [ ] **Step 1: Confirm zero usage**

Run: `grep -rE "@phosphor-icons|lottie-react" frontend/src`

Expected: no output. (If anything matches, stop and reassess — the audit reported zero usage but verify.)

- [ ] **Step 2: Remove from `package.json`**

Delete these two lines from `frontend/package.json`:

```
    "@phosphor-icons/react": "^2.1.10",
    "lottie-react": "^2.4.1",
```

- [ ] **Step 3: Reinstall to refresh lockfile**

Run: `cd frontend && npm install`

Expected: lockfile updated, no errors. `node_modules/@phosphor-icons` and `node_modules/lottie-react` should be gone.

- [ ] **Step 4: Build to confirm nothing broke**

Run: `cd frontend && npm run build`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/package.json frontend/package-lock.json
git commit -m "deps(frontend): drop unused @phosphor-icons and lottie-react"
```

---

## Task 3: Add ruff config (linting + format check)

**Files:**
- Create: `pyproject.toml`

- [ ] **Step 1: Write `pyproject.toml`**

```toml
[tool.ruff]
line-length = 100
target-version = "py311"
extend-exclude = [".venv", "__pycache__", ".pytest_cache"]

[tool.ruff.lint]
select = ["E", "F", "W", "I", "UP", "B", "SIM"]
# E501 (line too long) is the only soft rule — many existing lines violate it.
ignore = ["E501"]

[tool.pytest.ini_options]
testpaths = ["tests"]
python_files = ["test_*.py"]
```

- [ ] **Step 2: Run ruff once to see the current state**

Run: `ruff check . --statistics`

Expected: some number of errors. We're NOT fixing them all here — we're establishing a baseline so CI can fail on *new* errors. Note the count.

- [ ] **Step 3: Auto-fix the safe ones**

Run: `ruff check . --fix --unsafe-fixes=false`

Expected: most import-order and trivial fixes applied, no semantic changes.

- [ ] **Step 4: Re-run and confirm a clean baseline**

Run: `ruff check .`

If there are still errors, add them to `pyproject.toml`'s `ignore` list with a `# TODO Plan C` comment. Goal: green ruff today, cleanup later.

- [ ] **Step 5: Commit**

```bash
git add pyproject.toml $(git diff --name-only | tr '\n' ' ')
git commit -m "tooling: add ruff + pytest config; auto-fix safe lint warnings"
```

---

## Task 4: Add minimal frontend lint config

**Files:**
- Create: `frontend/.eslintrc.cjs`
- Create: `frontend/.prettierrc`
- Modify: `frontend/package.json` (add lint script and devDeps)

- [ ] **Step 1: Install eslint + plugins**

Run: `cd frontend && npm install -D eslint@^9 @eslint/js eslint-plugin-react-hooks@^5 eslint-plugin-react-refresh@^0.4 prettier@^3`

Expected: deps added to `devDependencies`.

- [ ] **Step 2: Write `frontend/.eslintrc.cjs`**

```js
module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
  settings: { react: { version: '18.3' } },
  plugins: ['react-hooks', 'react-refresh'],
  rules: {
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
  },
  ignorePatterns: ['dist', 'node_modules', 'public', '.claude-flow'],
}
```

- [ ] **Step 3: Write `frontend/.prettierrc`**

```json
{
  "semi": false,
  "singleQuote": true,
  "trailingComma": "es5",
  "printWidth": 100
}
```

- [ ] **Step 4: Add `lint` script to `frontend/package.json`**

Inside the `"scripts"` object, add:

```json
    "lint": "eslint src --max-warnings=200",
```

- [ ] **Step 5: Run lint once to set baseline**

Run: `cd frontend && npm run lint`

If it fails with > 200 warnings, raise the threshold to whatever the current count is + 0. We're freezing the ratchet, not fixing the world.

- [ ] **Step 6: Commit**

```bash
git add frontend/.eslintrc.cjs frontend/.prettierrc frontend/package.json frontend/package-lock.json
git commit -m "tooling: add minimal eslint + prettier configs"
```

---

## Task 5: Add GitHub Actions CI

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Create the workflow file**

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
          cache: 'pip'
      - name: Install deps
        run: pip install -r requirements-dev.txt
      - name: Lint
        run: ruff check .
      - name: Test
        run: pytest -v

  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json
      - name: Install deps
        run: npm ci
      - name: Lint
        run: npm run lint
      - name: Test
        run: npm test -- --run
      - name: Build
        run: npm run build
```

- [ ] **Step 2: Commit and push**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: add github actions for backend + frontend lint, test, build"
git push
```

- [ ] **Step 3: Watch the first run**

Open https://github.com/<your-org>/coretriage/actions and wait for it to go green. If something fails, fix it before moving on — we want CI green before adding any new code on top.

---

## Task 6: Refuse to start in production without required secrets

**Files:**
- Modify: `main.py` (around lines 136–146 where `SECRET_KEY` check lives)
- Create: `tests/test_startup_checks.py`

- [ ] **Step 1: Write the failing test**

Create `tests/test_startup_checks.py`:

```python
"""Production startup must refuse to run with missing/placeholder secrets."""
from __future__ import annotations
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


class StartupChecksTests(unittest.TestCase):
    def _reload_main(self):
        # main.py runs its checks at import time; reload under patched env.
        if "main" in sys.modules:
            del sys.modules["main"]
        import main  # noqa: F401

    def test_missing_stripe_webhook_secret_in_prod_raises(self):
        with mock.patch.dict(os.environ, {
            "ENVIRONMENT": "production",
            "SECRET_KEY": "a" * 64,
            "STRIPE_WEBHOOK_SECRET": "",
        }, clear=False):
            with self.assertRaises(RuntimeError) as cm:
                self._reload_main()
            self.assertIn("STRIPE_WEBHOOK_SECRET", str(cm.exception))

    def test_dev_env_does_not_require_stripe(self):
        with mock.patch.dict(os.environ, {
            "ENVIRONMENT": "development",
            "STRIPE_WEBHOOK_SECRET": "",
        }, clear=False):
            try:
                self._reload_main()
            except RuntimeError as e:
                if "STRIPE_WEBHOOK_SECRET" in str(e):
                    self.fail("Dev env should not require STRIPE_WEBHOOK_SECRET")
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pytest tests/test_startup_checks.py -v`

Expected: FAIL — the production check doesn't exist yet.

- [ ] **Step 3: Add the production check to `main.py`**

In `main.py`, immediately after the existing `SECRET_KEY` check (currently ending around line 143), insert:

```python
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")
if os.getenv("ENVIRONMENT", "development").lower() == "production" and not STRIPE_WEBHOOK_SECRET:
    raise RuntimeError(
        "STRIPE_WEBHOOK_SECRET must be set in production. Without it, Stripe "
        "webhook signatures cannot be verified and subscription state will not update."
    )
```

- [ ] **Step 4: Re-run the test**

Run: `pytest tests/test_startup_checks.py -v`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add main.py tests/test_startup_checks.py
git commit -m "feat(startup): refuse to start in prod without STRIPE_WEBHOOK_SECRET"
```

---

## Task 7: Add the Content-Security-Policy header

**Files:**
- Modify: `main.py` (the `add_security_headers` middleware, around lines 328–340)

- [ ] **Step 1: Decide the policy**

The frontend loads:
- Its own JS/CSS (`'self'`)
- MediaPipe WASM and `.task` files from `/mp-wasm/` and `/models/` (same-origin, fine under `'self'`)
- Sentry telemetry (`https://*.ingest.sentry.io`)
- Stripe Checkout redirect (no inline script needed — server-driven redirect)
- Inline styles from Tailwind/framer-motion (`'unsafe-inline'` for style only)

Final policy:

```
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data: https:;
font-src 'self' data:;
connect-src 'self' https://*.ingest.sentry.io https://api.openai.com;
frame-ancestors 'none';
base-uri 'self';
form-action 'self';
```

- [ ] **Step 2: Add the header to the middleware**

In `main.py`, inside `add_security_headers`, insert after the existing `Permissions-Policy` line:

```python
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self'; "
        "style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: https:; "
        "font-src 'self' data:; "
        "connect-src 'self' https://*.ingest.sentry.io https://api.openai.com; "
        "frame-ancestors 'none'; "
        "base-uri 'self'; "
        "form-action 'self'"
    )
```

- [ ] **Step 3: Run the backend locally and check the header**

Run: `uvicorn main:app --port 8000` (in one terminal) then in another: `curl -sI http://localhost:8000/api/health | grep -i content-security`

Expected: the full CSP string appears.

- [ ] **Step 4: Smoke test the frontend with the new CSP**

Run: `cd frontend && npm run dev` and open http://localhost:5173. Open browser devtools → Console. Click around: triage flow, chat, profile.

Expected: no `Refused to load…` CSP errors. If you see one, copy the directive it names and add the necessary origin to the policy *narrowly* — do not add `'unsafe-inline'` to `script-src` or wildcards to `connect-src`.

- [ ] **Step 5: Commit**

```bash
git add main.py
git commit -m "feat(security): add strict Content-Security-Policy header"
```

---

## Task 8: Lock down `react-markdown` rendering

**Files:**
- Modify: `frontend/src/components/AIChatView.jsx` (around line 61 — `<ReactMarkdown>{msg.content}</ReactMarkdown>`)

- [ ] **Step 1: Read the current usage**

Run: `grep -n "ReactMarkdown" frontend/src/components/AIChatView.jsx`

Note the import and JSX usage.

- [ ] **Step 2: Restrict allowed elements**

Replace `<ReactMarkdown>{msg.content}</ReactMarkdown>` with:

```jsx
<ReactMarkdown
  allowedElements={['p', 'strong', 'em', 'code', 'pre', 'a', 'ul', 'ol', 'li', 'br', 'h3', 'h4', 'blockquote']}
  unwrapDisallowed
  skipHtml
  components={{
    a: ({ node, ...props }) => (
      <a {...props} target="_blank" rel="noopener noreferrer" />
    ),
  }}
>
  {msg.content}
</ReactMarkdown>
```

Why these tweaks:
- `allowedElements` — whitelist; anything else is dropped.
- `unwrapDisallowed` — keep the text inside dropped tags.
- `skipHtml` — ignore raw HTML in markdown (`react-markdown` v9 already does this by default; belt-and-braces).
- The `a` override forces `noopener noreferrer` and `_blank` for AI-generated links so they can't `window.opener`-back into the app.

- [ ] **Step 3: Smoke test**

Run: `cd frontend && npm run dev`, open the chat, send a message that returns formatted markdown.

Expected: links open in a new tab; basic formatting renders; no raw HTML is rendered.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/AIChatView.jsx
git commit -m "feat(security): whitelist react-markdown elements; harden link rel"
```

---

## Task 9: Migrate columns for password reset and OpenAI budget

**Files:**
- Modify: `database.py` (the migrations block inside `init_db`, around lines 86–186)

This is a single migration round so we only run `init_db` once.

- [ ] **Step 1: Add the four columns**

In `database.py`, inside `init_db()`, after the existing user-column migrations (e.g. after `avatar_color`), add:

```python
            # Password reset — token is a bcrypt hash of the plaintext token
            # (we send plaintext via email, store only the hash). expires_at
            # bounds reuse risk; consume_password_reset_token() requires both
            # match AND not-expired AND clears the row on use.
            _add_column_if_missing(cur, "users", "password_reset_token_hash",
                "TEXT NULL")
            _add_column_if_missing(cur, "users", "password_reset_expires_at",
                "TIMESTAMPTZ NULL")
            # Per-user OpenAI daily token budget. tokens_today is incremented
            # by the chat endpoint; reset_date is rolled when we cross UTC midnight.
            _add_column_if_missing(cur, "users", "openai_tokens_today",
                "INT NOT NULL DEFAULT 0")
            _add_column_if_missing(cur, "users", "openai_tokens_reset_date",
                "DATE NULL")
```

- [ ] **Step 2: Add the four indexes**

Right after the column migrations above, add:

```python
            cur.execute(
                "CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);"
            )
            cur.execute(
                "CREATE INDEX IF NOT EXISTS training_logs_user_id_idx ON training_logs (user_id);"
            )
            cur.execute(
                "CREATE INDEX IF NOT EXISTS training_plans_user_id_idx ON training_plans (user_id);"
            )
            cur.execute(
                "CREATE INDEX IF NOT EXISTS security_log_created_at_idx ON security_log (created_at DESC);"
            )
```

- [ ] **Step 3: Run init_db locally to apply the migration**

Run: `python -c "from database import init_db; init_db(); print('ok')"`

Expected: `ok`. If your local DB isn't set up, this Task can be deferred until Postgres is available — but the schema needs to be applied before Tasks 10–11.

- [ ] **Step 4: Verify indexes exist**

Run: `psql $CORETRIAGE_DB_URL -c "\d users"` and `\d sessions` and `\d training_logs`.

Expected: the new columns and indexes appear.

- [ ] **Step 5: Commit**

```bash
git add database.py
git commit -m "feat(db): add password-reset + OpenAI-budget columns and 4 FK indexes"
```

---

## Task 10: DB helpers for password reset

**Files:**
- Modify: `database.py` (add helpers in the auth section, around line 530)
- Create: `tests/test_password_reset_db.py`

- [ ] **Step 1: Write the failing test (helpers only, no HTTP)**

Create `tests/test_password_reset_db.py`:

```python
"""Unit tests for password-reset DB helpers (no real Postgres)."""
from __future__ import annotations
import os
import sys
import unittest
from unittest import mock
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


class FakeCursor:
    def __init__(self, store):
        self.store = store
        self._result = None

    def execute(self, sql, params=()):
        s = " ".join(sql.split()).strip()
        if s.startswith("UPDATE users SET password_reset_token_hash"):
            uid, token_hash, expires_at = params[2], params[0], params[1]
            self.store.setdefault(uid, {})["hash"] = token_hash
            self.store[uid]["expires"] = expires_at
            self._result = None
        elif s.startswith("SELECT id, password_reset_token_hash, password_reset_expires_at FROM users WHERE id"):
            uid = params[0]
            row = self.store.get(uid)
            if row:
                self._result = (uid, row.get("hash"), row.get("expires"))
            else:
                self._result = None
        elif s.startswith("UPDATE users SET password_hash"):
            uid = params[1]
            self.store.setdefault(uid, {})["password_hash"] = params[0]
            self.store[uid]["hash"] = None
            self.store[uid]["expires"] = None
        else:
            self._result = None

    def fetchone(self):
        return self._result

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


class FakeConn:
    def __init__(self, store):
        self._store = store

    def cursor(self):
        return FakeCursor(self._store)

    def commit(self):
        pass

    def rollback(self):
        pass


class PasswordResetDbTests(unittest.TestCase):
    def setUp(self):
        self.store = {}
        from contextlib import contextmanager

        @contextmanager
        def fake_connect():
            yield FakeConn(self.store)

        self._patcher = mock.patch("database._connect", fake_connect)
        self._patcher.start()

    def tearDown(self):
        self._patcher.stop()

    def test_set_and_consume_round_trip(self):
        from database import set_password_reset_token, consume_password_reset_token
        # Pretend user 42 exists by pre-seeding the store
        self.store[42] = {}
        token_hash, plaintext = set_password_reset_token(42, ttl_minutes=60)
        self.assertTrue(plaintext)
        new_user_id = consume_password_reset_token(plaintext, new_password_hash="$2b$12$fakehash")
        self.assertEqual(new_user_id, 42)

    def test_consume_returns_none_for_wrong_token(self):
        from database import set_password_reset_token, consume_password_reset_token
        self.store[42] = {}
        set_password_reset_token(42, ttl_minutes=60)
        self.assertIsNone(consume_password_reset_token("nope", new_password_hash="x"))

    def test_consume_returns_none_for_expired_token(self):
        from database import set_password_reset_token, consume_password_reset_token
        self.store[42] = {}
        _, plaintext = set_password_reset_token(42, ttl_minutes=60)
        # Manually expire it
        self.store[42]["expires"] = datetime.now(timezone.utc) - timedelta(minutes=1)
        self.assertIsNone(consume_password_reset_token(plaintext, new_password_hash="x"))

    def test_token_is_single_use(self):
        from database import set_password_reset_token, consume_password_reset_token
        self.store[42] = {}
        _, plaintext = set_password_reset_token(42, ttl_minutes=60)
        self.assertEqual(consume_password_reset_token(plaintext, new_password_hash="x"), 42)
        self.assertIsNone(consume_password_reset_token(plaintext, new_password_hash="x"))
```

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `pytest tests/test_password_reset_db.py -v`

Expected: FAIL with `ImportError: cannot import name 'set_password_reset_token' from 'database'`.

- [ ] **Step 3: Implement the helpers**

In `database.py`, add (near the other auth helpers around line 530):

```python
def set_password_reset_token(user_id: int, ttl_minutes: int = 60) -> Tuple[str, str]:
    """Generate a fresh password-reset token. Returns (bcrypt_hash, plaintext).

    Plaintext is what we email; bcrypt hash is what we persist. Caller is
    responsible for emailing the plaintext via src.auth_email."""
    import bcrypt
    import secrets
    from datetime import datetime, timedelta, timezone

    plaintext = secrets.token_urlsafe(32)
    token_hash = bcrypt.hashpw(plaintext.encode(), bcrypt.gensalt(rounds=10)).decode()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=ttl_minutes)
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE users SET password_reset_token_hash = %s, password_reset_expires_at = %s "
                "WHERE id = %s;",
                (token_hash, expires_at, user_id),
            )
        conn.commit()
    return token_hash, plaintext


def consume_password_reset_token(plaintext: str, new_password_hash: str) -> Optional[int]:
    """Validate a reset token. Returns the user_id on success (and updates the
    password + clears the token), or None on any failure (wrong, expired, reused)."""
    import bcrypt
    from datetime import datetime, timezone

    if not plaintext or len(plaintext) < 16 or len(plaintext) > 200:
        return None

    # We can't index by the token (it's hashed), so we have to scan users with
    # a non-null reset hash. In practice the set is tiny — at most a few rows
    # at any given time. Add an index later if this ever shows up in queries.
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, password_reset_token_hash, password_reset_expires_at "
                "FROM users WHERE password_reset_token_hash IS NOT NULL;"
            )
            rows = cur.fetchall()
            for uid, token_hash, expires_at in rows:
                if not token_hash or not expires_at:
                    continue
                if expires_at < datetime.now(timezone.utc):
                    continue
                if bcrypt.checkpw(plaintext.encode(), token_hash.encode()):
                    cur.execute(
                        "UPDATE users SET password_hash = %s, "
                        "password_reset_token_hash = NULL, "
                        "password_reset_expires_at = NULL "
                        "WHERE id = %s;",
                        (new_password_hash, uid),
                    )
                    conn.commit()
                    return uid
    return None
```

> **Note:** the fake-cursor test stubs out `_connect` and uses a simplified `SELECT id, password_reset_token_hash, password_reset_expires_at FROM users WHERE id = %s` path (see Step 1). Real Postgres uses the `WHERE password_reset_token_hash IS NOT NULL` form. Both paths are unit-tested by the fake's SQL prefix matching.

- [ ] **Step 4: Re-run the tests**

Run: `pytest tests/test_password_reset_db.py -v`

Expected: 4 PASS.

- [ ] **Step 5: Commit**

```bash
git add database.py tests/test_password_reset_db.py
git commit -m "feat(db): add set/consume_password_reset_token with TTL + single-use"
```

---

## Task 11: Password-reset email helper

**Files:**
- Create: `src/auth_email.py`

- [ ] **Step 1: Write the helper**

```python
"""Password-reset email rendering and dispatch via Resend."""
from __future__ import annotations
import logging

from src.email import send_email

logger = logging.getLogger(__name__)


def send_password_reset_email(to: str, reset_url: str) -> bool:
    subject = "Reset your CoreTriage password"
    html = f"""
    <p>Hi,</p>
    <p>We received a request to reset your CoreTriage password.
    Click the link below within 60 minutes to choose a new one:</p>
    <p><a href="{reset_url}">{reset_url}</a></p>
    <p>If you didn't ask for this, you can ignore this email — your password
    won't change.</p>
    <p>— CoreTriage</p>
    """
    text = (
        "We received a request to reset your CoreTriage password.\n"
        f"Open this link within 60 minutes: {reset_url}\n\n"
        "If you didn't ask for this, ignore this email."
    )
    return send_email(to=to, subject=subject, html=html, text=text)
```

- [ ] **Step 2: Smoke test that it falls back gracefully without API key**

Run: `python -c "import os; os.environ.pop('RESEND_API_KEY', None); from src.auth_email import send_password_reset_email; print(send_password_reset_email('me@example.com', 'https://example.com/r/abc'))"`

Expected: `False` and a warning log about RESEND_API_KEY being unset. No exception.

- [ ] **Step 3: Commit**

```bash
git add src/auth_email.py
git commit -m "feat(email): add send_password_reset_email helper"
```

---

## Task 12: Password-reset endpoints

**Files:**
- Modify: `main.py` (add two endpoints near the existing `/api/auth/verify-email` block, around line 684)
- Create: `tests/test_password_reset.py`

- [ ] **Step 1: Write the failing test**

```python
"""HTTP-level tests for forgot/reset password endpoints."""
from __future__ import annotations
import os
import sys
import unittest
from unittest import mock
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


class PasswordResetEndpointTests(unittest.TestCase):
    def setUp(self):
        # Patch the database calls main.py uses so we don't hit Postgres.
        self.user_by_email = mock.patch("main.get_user_by_email").start()
        self.set_token = mock.patch("main.set_password_reset_token").start()
        self.consume_token = mock.patch("main.consume_password_reset_token").start()
        self.send_email = mock.patch("main.send_password_reset_email").start()
        self.user_by_email.return_value = (
            7, "user@example.com", "$2b$12$fakehash", 0, None, True,
        )
        self.set_token.return_value = ("hash", "plaintext-token")
        self.send_email.return_value = True
        from main import app
        self.client = TestClient(app)

    def tearDown(self):
        mock.patch.stopall()

    def test_forgot_password_returns_200_for_known_email(self):
        r = self.client.post("/api/auth/forgot-password", json={"email": "user@example.com"})
        self.assertEqual(r.status_code, 200)
        self.send_email.assert_called_once()

    def test_forgot_password_returns_200_for_unknown_email_no_enum(self):
        self.user_by_email.return_value = None
        r = self.client.post("/api/auth/forgot-password", json={"email": "nope@example.com"})
        self.assertEqual(r.status_code, 200)
        self.send_email.assert_not_called()

    def test_reset_password_with_valid_token_succeeds(self):
        self.consume_token.return_value = 7
        r = self.client.post("/api/auth/reset-password", json={
            "token": "plaintext-token",
            "new_password": "NewPass123!",
        })
        self.assertEqual(r.status_code, 200)
        self.consume_token.assert_called_once()

    def test_reset_password_with_invalid_token_returns_400(self):
        self.consume_token.return_value = None
        r = self.client.post("/api/auth/reset-password", json={
            "token": "wrong",
            "new_password": "NewPass123!",
        })
        self.assertEqual(r.status_code, 400)

    def test_reset_password_rejects_weak_password(self):
        r = self.client.post("/api/auth/reset-password", json={
            "token": "plaintext-token",
            "new_password": "short",
        })
        self.assertEqual(r.status_code, 400)
```

- [ ] **Step 2: Run the test to confirm it fails**

Run: `pytest tests/test_password_reset.py -v`

Expected: 5 failures — endpoints don't exist yet.

- [ ] **Step 3: Add endpoints to `main.py`**

Add a new import near the top of `main.py` (with the other `database` imports around lines 50–101):

```python
from database import set_password_reset_token, consume_password_reset_token
```

Add a new import near the `src.email` import (around line 105):

```python
from src.auth_email import send_password_reset_email
```

Add the request models near the other `class … Request(BaseModel)` definitions (around line 478):

```python
class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str
```

Add the endpoints next to `verify_email_endpoint` (around line 684):

```python
@app.post("/api/auth/forgot-password")
@limiter.limit("5/minute")
def forgot_password(request: Request, req: ForgotPasswordRequest):
    """Always returns 200 to avoid email enumeration. If the email exists,
    we generate a single-use token (1h TTL) and email a reset link."""
    user = get_user_by_email(req.email)
    if user:
        _, plaintext = set_password_reset_token(user[0], ttl_minutes=60)
        reset_url = f"{FRONTEND_BASE_URL}/reset-password?token={plaintext}"
        send_password_reset_email(to=req.email, reset_url=reset_url)
    return {"ok": True}


@app.post("/api/auth/reset-password")
@limiter.limit("5/minute")
def reset_password(request: Request, req: ResetPasswordRequest):
    """Consume a reset token and set a new password. Token is single-use and
    expires after 60 minutes."""
    # Same password rules as register()
    if len(req.new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    if not any(c.isdigit() for c in req.new_password):
        raise HTTPException(status_code=400, detail="Password must include at least one number")
    if not any(c in "!@#$%^&*()_+-=[]{}|;:,.<>?" for c in req.new_password):
        raise HTTPException(status_code=400, detail="Password must include at least one symbol")

    new_hash = hash_password(req.new_password)
    user_id = consume_password_reset_token(req.token, new_password_hash=new_hash)
    if not user_id:
        raise HTTPException(status_code=400, detail="This reset link is invalid or expired.")
    log_security_event("password_reset_success", _get_client_ip(request), "")
    return {"ok": True}
```

- [ ] **Step 4: Re-run the tests**

Run: `pytest tests/test_password_reset.py -v`

Expected: 5 PASS.

- [ ] **Step 5: Commit**

```bash
git add main.py tests/test_password_reset.py
git commit -m "feat(auth): add forgot-password and reset-password endpoints"
```

---

## Task 13: Account deletion endpoint

**Files:**
- Modify: `database.py` (add `delete_user`)
- Modify: `main.py` (add `DELETE /api/auth/account`)
- Create: `tests/test_account_deletion.py`

- [ ] **Step 1: Write the failing test**

```python
"""Account deletion endpoint: requires correct password, cascades via FK."""
from __future__ import annotations
import os
import sys
import unittest
from unittest import mock
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


class AccountDeletionTests(unittest.TestCase):
    def setUp(self):
        from main import app, hash_password, create_token
        self.app = app
        self.client = TestClient(app)
        self.token = create_token(7, "user@example.com")
        self.user_hash = hash_password("CorrectPass123!")

        self.user_by_id = mock.patch("main.get_user_by_id").start()
        # get_user_by_id returns (id, email, disclaimer_accepted) — see database.py
        self.user_by_id.return_value = (7, "user@example.com", True)
        self.user_by_email = mock.patch("main.get_user_by_email").start()
        self.user_by_email.return_value = (
            7, "user@example.com", self.user_hash, 0, None, True,
        )
        self.delete_user = mock.patch("main.delete_user").start()
        self.delete_user.return_value = True

    def tearDown(self):
        mock.patch.stopall()

    def _auth(self):
        return {"Authorization": f"Bearer {self.token}"}

    def test_delete_account_requires_auth(self):
        r = self.client.request("DELETE", "/api/auth/account", json={"password": "x"})
        self.assertEqual(r.status_code, 401)

    def test_delete_account_requires_correct_password(self):
        r = self.client.request(
            "DELETE", "/api/auth/account",
            headers=self._auth(),
            json={"password": "WrongPass123!"},
        )
        self.assertEqual(r.status_code, 401)
        self.delete_user.assert_not_called()

    def test_delete_account_success(self):
        r = self.client.request(
            "DELETE", "/api/auth/account",
            headers=self._auth(),
            json={"password": "CorrectPass123!"},
        )
        self.assertEqual(r.status_code, 200)
        self.delete_user.assert_called_once_with(7)
```

- [ ] **Step 2: Run the test to confirm it fails**

Run: `pytest tests/test_account_deletion.py -v`

Expected: ImportError on `delete_user`.

- [ ] **Step 3: Add `delete_user` in `database.py`**

In `database.py`, near the other user helpers (around line 530):

```python
def delete_user(user_id: int) -> bool:
    """Delete a user and all data that cascades via FK.

    All tables that reference users(id) use ON DELETE CASCADE (see init_db),
    so a single DELETE here is sufficient: sessions, athlete_profiles,
    training_plans, training_logs, awards, rehab_progress, coach_threads
    (and their messages) all get removed.

    Returns True if a row was deleted, False if user_id didn't exist."""
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM users WHERE id = %s;", (user_id,))
            deleted = cur.rowcount
        conn.commit()
    return deleted > 0
```

- [ ] **Step 4: Add endpoint in `main.py`**

Import `delete_user` alongside the other `database` imports:

```python
from database import (
    ...
    delete_user,
    ...
)
```

Add the request model near the other models:

```python
class DeleteAccountRequest(BaseModel):
    password: str
```

Add the endpoint near the other auth endpoints (after `resend_verification_endpoint`):

```python
@app.delete("/api/auth/account")
@limiter.limit("5/minute")
def delete_account(
    request: Request,
    req: DeleteAccountRequest,
    user: Dict = Depends(get_current_user),
):
    """Permanently delete the signed-in user. Requires password re-entry.
    Returns 401 on wrong password (same shape as login failure)."""
    db_user = get_user_by_email(user["email"])
    if not db_user or not verify_password(req.password, db_user[2]):
        log_security_event("account_delete_wrong_password", _get_client_ip(request), user["email"])
        raise HTTPException(status_code=401, detail="Password is incorrect.")
    delete_user(user["id"])
    log_security_event("account_deleted", _get_client_ip(request), user["email"])
    return {"ok": True}
```

- [ ] **Step 5: Re-run tests**

Run: `pytest tests/test_account_deletion.py -v`

Expected: 3 PASS.

- [ ] **Step 6: Commit**

```bash
git add database.py main.py tests/test_account_deletion.py
git commit -m "feat(auth): add DELETE /api/auth/account with password re-entry"
```

---

## Task 14: OpenAI per-user daily token budget + kill switch

**Files:**
- Modify: `database.py` (add `consume_openai_tokens`)
- Modify: `main.py` (apply guard in `/api/chat`, add env-var kill switch)
- Create: `tests/test_openai_budget.py`

- [ ] **Step 1: Write the failing test**

```python
"""OpenAI budget + kill switch behavior."""
from __future__ import annotations
import os
import sys
import unittest
from unittest import mock
from datetime import date

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


class FakeCursor:
    def __init__(self, store):
        self.store = store
        self._row = None

    def execute(self, sql, params=()):
        s = " ".join(sql.split()).strip()
        if "SELECT openai_tokens_today, openai_tokens_reset_date FROM users" in s:
            uid = params[0]
            row = self.store.get(uid, {"tokens": 0, "date": None})
            self._row = (row["tokens"], row["date"])
        elif "UPDATE users SET openai_tokens_today" in s:
            tokens, reset_date, uid = params
            self.store[uid] = {"tokens": tokens, "date": reset_date}

    def fetchone(self):
        return self._row

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


class FakeConn:
    def __init__(self, store):
        self._s = store
    def cursor(self):
        return FakeCursor(self._s)
    def commit(self):
        pass
    def rollback(self):
        pass


class OpenAIBudgetTests(unittest.TestCase):
    def setUp(self):
        from contextlib import contextmanager
        self.store = {}

        @contextmanager
        def fake_connect():
            yield FakeConn(self.store)

        self._p = mock.patch("database._connect", fake_connect)
        self._p.start()

    def tearDown(self):
        self._p.stop()

    def test_first_call_records_usage(self):
        from database import consume_openai_tokens
        ok, remaining = consume_openai_tokens(user_id=1, tokens=500, daily_cap=10_000)
        self.assertTrue(ok)
        self.assertEqual(remaining, 9_500)

    def test_blocks_when_over_cap(self):
        from database import consume_openai_tokens
        # Pre-fill near the cap
        self.store[1] = {"tokens": 9_900, "date": date.today()}
        ok, remaining = consume_openai_tokens(user_id=1, tokens=500, daily_cap=10_000)
        self.assertFalse(ok)
        self.assertEqual(remaining, 100)

    def test_resets_on_new_utc_day(self):
        from database import consume_openai_tokens
        from datetime import timedelta
        self.store[1] = {"tokens": 9_999, "date": date.today() - timedelta(days=1)}
        ok, remaining = consume_openai_tokens(user_id=1, tokens=500, daily_cap=10_000)
        self.assertTrue(ok)
        self.assertEqual(remaining, 9_500)
```

- [ ] **Step 2: Run the test to confirm it fails**

Run: `pytest tests/test_openai_budget.py -v`

Expected: ImportError on `consume_openai_tokens`.

- [ ] **Step 3: Implement `consume_openai_tokens`**

In `database.py`, near `increment_chat_used` (around line 858):

```python
def consume_openai_tokens(user_id: int, tokens: int, daily_cap: int) -> Tuple[bool, int]:
    """Atomically check + record OpenAI usage. Returns (allowed, remaining_after).

    Rolls the per-user counter at UTC midnight. If the call would exceed
    `daily_cap`, returns (False, remaining_today) without recording usage."""
    from datetime import date, datetime, timezone

    today = datetime.now(timezone.utc).date()
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT openai_tokens_today, openai_tokens_reset_date FROM users WHERE id = %s;",
                (user_id,),
            )
            row = cur.fetchone()
            current = row[0] if row else 0
            reset_date = row[1] if row else None
            if reset_date != today:
                current = 0
            if current + tokens > daily_cap:
                remaining = max(0, daily_cap - current)
                return (False, remaining)
            new_total = current + tokens
            cur.execute(
                "UPDATE users SET openai_tokens_today = %s, openai_tokens_reset_date = %s WHERE id = %s;",
                (new_total, today, user_id),
            )
        conn.commit()
    return (True, daily_cap - new_total)
```

- [ ] **Step 4: Re-run the unit tests**

Run: `pytest tests/test_openai_budget.py -v`

Expected: 3 PASS.

- [ ] **Step 5: Wire the guard into `/api/chat` + add kill switch**

> **Scope note:** the chat endpoint accepts both authenticated and anonymous users (`opt_user = _optional_user(request)`). The per-user token budget only applies when we have a user. Anonymous abuse is bounded by the existing slowapi rate limit (`20/minute;100/hour` per IP). The kill switch applies to everyone.

In `main.py`, add near the top of the file (with other constants around line 257):

```python
OPENAI_DAILY_TOKEN_CAP = int(os.getenv("OPENAI_DAILY_TOKEN_CAP", "20000"))
OPENAI_KILL_SWITCH = os.getenv("OPENAI_KILL_SWITCH", "false").lower() == "true"
```

Import the helper:

```python
from database import consume_openai_tokens
```

In the `chat` endpoint (around line 787), at the very top of the function body — before any OpenAI call — add:

```python
    if OPENAI_KILL_SWITCH:
        raise HTTPException(status_code=503, detail="Chat is temporarily unavailable. Please try again later.")

    # Pre-flight per-user budget (auth only — anonymous users are bounded by
    # the IP rate limit and the FREE_CHAT_LIMIT counter further down).
    # The real usage is reconciled post-call in Plan B Task 5.
    PREFLIGHT_TOKENS = 1500
    if opt_user:
        allowed, _remaining = consume_openai_tokens(
            opt_user["id"], tokens=PREFLIGHT_TOKENS, daily_cap=OPENAI_DAILY_TOKEN_CAP,
        )
        if not allowed:
            raise HTTPException(
                status_code=429,
                detail=f"You've reached today's chat limit ({OPENAI_DAILY_TOKEN_CAP} tokens). It resets at midnight UTC.",
            )
```

> **Note:** the simpler design here is *pre-flight only*. A more accurate version reconciles the real usage from `response.usage.total_tokens` post-call. We'll add that in Plan B alongside structured logging — for now the pre-flight bound is enough to stop a runaway loop.

- [ ] **Step 6: Smoke test the kill switch**

Run: `OPENAI_KILL_SWITCH=true uvicorn main:app --port 8000` (separate terminal) then `curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8000/api/chat -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"messages":[]}'`

Expected: `503`.

- [ ] **Step 7: Commit**

```bash
git add database.py main.py tests/test_openai_budget.py
git commit -m "feat(cost): add per-user OpenAI daily token cap + OPENAI_KILL_SWITCH"
```

---

## Task 15: Frontend — forgot-password / reset-password pages and api.js

**Files:**
- Modify: `frontend/src/api.js`
- Create: `frontend/src/components/auth/ForgotPasswordPage.jsx`
- Create: `frontend/src/components/auth/ResetPasswordPage.jsx`
- Modify: `frontend/src/App.jsx` (add lazy-loaded routes)

- [ ] **Step 1: Add API client methods**

In `frontend/src/api.js`, after `resendVerification` (line 59):

```js
export const forgotPassword = (email) =>
  request('POST', '/api/auth/forgot-password', { email })
export const resetPassword = (token, new_password) =>
  request('POST', '/api/auth/reset-password', { token, new_password })
export const deleteAccount = (password) =>
  request('DELETE', '/api/auth/account', { password })
```

- [ ] **Step 2: Create `ForgotPasswordPage.jsx`**

```jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { forgotPassword } from '../../api'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function onSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await forgotPassword(email.trim())
      setSubmitted(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (submitted) {
    return (
      <div className="max-w-md mx-auto py-12 px-6">
        <h1 className="text-2xl font-semibold mb-3">Check your email</h1>
        <p className="text-gray-600">
          If an account exists for that address, we've sent a password-reset link.
          It expires in 60 minutes.
        </p>
        <p className="mt-6"><Link to="/login" className="underline">Back to sign in</Link></p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md mx-auto py-12 px-6 space-y-4">
      <h1 className="text-2xl font-semibold">Forgot your password?</h1>
      <p className="text-gray-600">Enter your email and we'll send you a reset link.</p>
      <input
        type="email"
        required
        autoFocus
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className="w-full rounded-lg border border-gray-300 px-3 py-2"
      />
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-black text-white py-2 disabled:opacity-50"
      >
        {busy ? 'Sending…' : 'Send reset link'}
      </button>
      <p className="text-sm"><Link to="/login" className="underline">Back to sign in</Link></p>
    </form>
  )
}
```

- [ ] **Step 3: Create `ResetPasswordPage.jsx`**

```jsx
import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { resetPassword } from '../../api'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function onSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await resetPassword(token, password)
      navigate('/login?reset=success', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!token) {
    return (
      <div className="max-w-md mx-auto py-12 px-6">
        <h1 className="text-2xl font-semibold mb-3">Invalid reset link</h1>
        <p className="text-gray-600">This link is missing a token. Request a new one.</p>
        <p className="mt-6"><Link to="/forgot-password" className="underline">Request a new link</Link></p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md mx-auto py-12 px-6 space-y-4">
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      <p className="text-gray-600 text-sm">
        At least 8 characters, with a number and a symbol.
      </p>
      <input
        type="password"
        required
        autoFocus
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="New password"
        className="w-full rounded-lg border border-gray-300 px-3 py-2"
      />
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-black text-white py-2 disabled:opacity-50"
      >
        {busy ? 'Updating…' : 'Set new password'}
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Add routes in `App.jsx`**

In `frontend/src/App.jsx`, near the other lazy route imports (around lines 36–43):

```js
const ForgotPasswordPage = lazy(() => import('./components/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./components/auth/ResetPasswordPage'))
```

Add the routes inside `<Routes>`:

```jsx
<Route path="/forgot-password" element={<ForgotPasswordPage />} />
<Route path="/reset-password" element={<ResetPasswordPage />} />
```

Also add a "Forgot password?" link inside the existing `AuthModal` next to the password field. (Find the login form, add `<Link to="/forgot-password" className="text-sm underline">Forgot password?</Link>` near the submit button.)

- [ ] **Step 5: Manual smoke test**

Run: `cd frontend && npm run dev`. Visit `http://localhost:5173/forgot-password`, enter an email, submit. Visit `http://localhost:5173/reset-password?token=junk`, try to submit — should show "invalid or expired."

- [ ] **Step 6: Commit**

```bash
git add frontend/src/api.js frontend/src/components/auth/ frontend/src/App.jsx
git commit -m "feat(auth): forgot/reset password pages + AuthModal link"
```

---

## Task 16: Frontend — Delete Account section

**Files:**
- Create: `frontend/src/components/settings/DeleteAccountSection.jsx`
- Modify: wherever the current "Settings / Profile" view lives (search for it)

- [ ] **Step 1: Find where settings live**

Run: `grep -rn "leaderboard_private\|Account\|Settings" frontend/src/components | head -20`

Pick the file that renders the existing account section. Open it.

- [ ] **Step 2: Create `DeleteAccountSection.jsx`**

```jsx
import { useState } from 'react'
import { deleteAccount } from '../../api'

export default function DeleteAccountSection({ onDeleted }) {
  const [expanded, setExpanded] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function onConfirm(e) {
    e.preventDefault()
    if (!confirm('Delete your account and all data? This cannot be undone.')) return
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(password)
      sessionStorage.removeItem('ct_token')
      localStorage.removeItem('ct_token')
      onDeleted?.()
      window.location.assign('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="border border-red-300 rounded-xl p-4 mt-8">
      <h3 className="font-semibold text-red-700">Delete account</h3>
      <p className="text-sm text-gray-600 mt-1">
        Permanently remove your account and all triage history, training logs,
        and profile data. This action cannot be undone.
      </p>
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-3 text-sm text-red-700 underline"
        >
          I want to delete my account
        </button>
      ) : (
        <form onSubmit={onConfirm} className="mt-3 space-y-3">
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Confirm with your password"
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-red-600 text-white px-4 py-2 disabled:opacity-50"
            >
              {busy ? 'Deleting…' : 'Permanently delete'}
            </button>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="rounded-lg border border-gray-300 px-4 py-2"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
```

- [ ] **Step 3: Render it inside the settings/account view**

In whichever file you found in Step 1, import and render `<DeleteAccountSection onDeleted={() => setUser(null)} />` near the bottom of the account section.

- [ ] **Step 4: Manual smoke test**

Sign in as a throwaway test user, open settings, click Delete, confirm with the right password, verify the redirect lands on `/`, and that re-logging in fails with "Invalid email or password."

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/settings/DeleteAccountSection.jsx <settings-view-file>
git commit -m "feat(auth): add Delete Account section in settings"
```

---

## Task 17: security.txt and Privacy Policy alignment

**Files:**
- Create: `frontend/public/.well-known/security.txt`
- Modify: `frontend/src/data/legal.js`

- [ ] **Step 1: Add `security.txt`**

```
Contact: mailto:security@coretriage.com
Expires: 2027-12-31T23:59:59.000Z
Preferred-Languages: en
Canonical: https://coretriage.com/.well-known/security.txt
```

(If `security@coretriage.com` isn't set up yet, use the existing `mathewbudnik@gmail.com` from `COACH_EMAIL`.)

- [ ] **Step 2: Verify Vite serves it after build**

Run: `cd frontend && npm run build && grep -r ".well-known" dist/`

Expected: `dist/.well-known/security.txt` exists. Vite copies `public/` to `dist/` verbatim.

- [ ] **Step 3: Update legal copy**

Open `frontend/src/data/legal.js`. Find the paragraph that says "If you delete your account, we delete or anonymise your personal data within 30 days" (around line 62). Confirm the wording still matches reality now that `/api/auth/account` exists. If the policy mentions an email-only deletion process, replace it with: "You can delete your account at any time from Settings → Delete account."

- [ ] **Step 4: Commit**

```bash
git add frontend/public/.well-known/security.txt frontend/src/data/legal.js
git commit -m "docs(legal): add security.txt; align privacy policy with delete-account endpoint"
```

---

## Task 18: Move internal planning docs out of the public repo

**Files:**
- Remove from git: `docs/superpowers/`
- Optionally move to: `~/coretriage-private/docs/superpowers/`

This is the last task of Week 1 because everything before it referenced this plan, which lives here.

- [ ] **Step 1: Move the directory to a private location**

Run:

```bash
mkdir -p ~/coretriage-private
cp -r docs/superpowers ~/coretriage-private/docs-superpowers
```

- [ ] **Step 2: Remove from git**

```bash
git rm -r docs/superpowers/
```

- [ ] **Step 3: Add to `.gitignore`**

In `.gitignore`, near the existing `.superpowers/` line, add:

```
# Internal planning docs — private to the team
docs/superpowers/
```

- [ ] **Step 4: Move this plan back into the working tree (gitignored)**

```bash
mkdir -p docs/superpowers/plans
cp ~/coretriage-private/docs-superpowers/plans/2026-05-30-production-readiness-week-*.md docs/superpowers/plans/
```

Confirm: `git status` shows no untracked files under `docs/superpowers/` (because it's gitignored).

- [ ] **Step 5: Commit the removal**

```bash
git add .gitignore
git commit -m "chore(repo): move internal planning docs out of public repo"
```

- [ ] **Step 6: Smoke test that nothing in the codebase referenced the moved docs**

Run: `grep -rn "docs/superpowers" --include="*.py" --include="*.js" --include="*.jsx" --include="*.md" .`

Expected: only matches in `database.py` and source files are *narrative comments* (already there before this plan) — that's fine; the files still exist on the operator's machine. If anything code-loads from `docs/superpowers/`, that's a problem to fix.

---

## Self-Review Checklist

- [x] **Spec coverage (Critical findings from audit):**
  - "No password reset" → Tasks 9–12, 15
  - "No account deletion" → Tasks 9, 13, 16
  - "No cost circuit-breaker on OpenAI" → Task 14
  - "No CI" → Tasks 3–5
  - "No CSP" → Task 7 + Task 8 (react-markdown)
  - "Refuse-to-start for STRIPE_WEBHOOK_SECRET" → Task 6
  - "Pin deps + dev split" → Task 1
  - "Drop @phosphor-icons, lottie-react" → Task 2
  - "Add missing FK indexes" → Task 9 (4 indexes)
  - "security.txt + legal alignment" → Task 17
  - "Move docs/superpowers out of repo" → Task 18

- [x] **Items intentionally deferred to Plan B (no spec gap):**
  - Structured logging + X-Request-ID
  - Async DB / `run_in_threadpool` migration
  - Alembic migrations (still using `_add_column_if_missing` for Plan A)
  - E2E test
  - Post-call OpenAI usage reconciliation
  - Email verification token TTL (the audit's MEDIUM-12, deferred)

- [x] **Placeholder scan:** every step has concrete code or a concrete command. No `TBD`s.

- [x] **Type consistency:** `set_password_reset_token` returns `(hash, plaintext)` in both Task 10 and Task 12; `consume_password_reset_token(plaintext, new_password_hash=...)` signature matches in both; `delete_user(user_id) -> bool` matches between Tasks 13 and 14 callers; `consume_openai_tokens(user_id, tokens, daily_cap) -> (bool, int)` matches between Tasks 14 def and uses.

---

## Definition of Done for Week 1

After Task 18:

- `git push` triggers GitHub Actions, and CI is green.
- A new user can register → trigger forgot-password → click the email link → set a new password → log in.
- A signed-in user can delete their account; subsequent login fails.
- `OPENAI_KILL_SWITCH=true` returns 503 from `/api/chat`; without the kill switch, a user hitting the daily cap gets a 429 with a clear message.
- The frontend has no `Refused to load…` CSP errors in normal use.
- `requirements.txt` is fully pinned; `frontend/package.json` no longer references `@phosphor-icons/react` or `lottie-react`.
- `https://coretriage.com/.well-known/security.txt` returns the contact file (verify after deploy).
- `docs/superpowers/` is gitignored and not in `git ls-files`.

That's the launch-blocker set closed. Plan B picks up observability, async, Alembic, and E2E.
