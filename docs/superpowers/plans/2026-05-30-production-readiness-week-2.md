# Production Readiness — Week 2 (Observability, Async, Migrations, E2E) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make CoreTriage observable, resilient under traffic, and safe to evolve. Add structured logging with request-ID correlation, move blocking DB calls off the event loop, replace ad-hoc `_add_column_if_missing` migrations with Alembic, and gate releases on a real end-to-end test.

**Architecture:**
- **Observability:** swap `logging.basicConfig` for `structlog` (JSON in prod, key=value in dev). Add an X-Request-ID middleware that reads or mints the header, binds it into the logger context, and stamps responses. Forward the same ID into Sentry's scope and the frontend's `fetch` calls.
- **Async:** wrap blocking DB and OpenAI calls in `fastapi.concurrency.run_in_threadpool` so the event loop stays free. Start with the two highest-fanout endpoints — `/api/chat` and the Stripe webhook — and expand as we confirm the pattern.
- **Migrations:** introduce Alembic with a *baseline* migration captured from current production schema. Freeze `init_db()` (it stays, but only creates the bare minimum on a fresh DB) and route all future changes through Alembic. CI checks that the DB schema matches the head migration.
- **Health:** split `/api/health` (liveness, always 200 if process is alive) from `/api/health/ready` (readiness — DB + KB + OpenAI client ready).
- **E2E:** add Playwright with a single happy-path test that runs in CI against `vite preview` + a real `uvicorn` instance using SQLite/Postgres fixture.

**Tech Stack:** structlog, asgi-correlation-id, Alembic, FastAPI `run_in_threadpool`, Playwright, pytest, GitHub Actions.

**Cross-cutting decisions made up front:**
- **structlog vs python-json-logger:** structlog because it integrates cleanly with `contextvars` (per-request bindings) and gives us key=value dev output without extra deps.
- **Alembic baseline:** we generate a single `0001_baseline.py` that represents *current* prod schema. We do NOT try to recreate the historical `_add_column_if_missing` migrations. From this point forward, every column lives in an Alembic revision.
- **E2E test data:** the test creates a fresh user via the API each run, then deletes them in teardown using the `/api/auth/account` endpoint shipped in Plan A. No fixture pollution.
- **Async migration scope this week:** only `chat`, `webhook`, and `training_stats`. The rest stays sync; Plan C tackles full backend refactor.

---

## File Structure

**Create:**
- `src/logging_config.py` — structlog bootstrap.
- `src/request_id.py` — `RequestIDMiddleware` that mints/reads `X-Request-ID`.
- `alembic.ini` — Alembic config pointing at our DB env vars.
- `alembic/env.py` — Alembic env wiring (uses `_db_params()` from `database.py`).
- `alembic/versions/0001_baseline.py` — captures current schema as-is.
- `tests/test_logging.py` — request-ID + JSON shape tests.
- `tests/test_migrations_match_schema.py` — assert Alembic head == live schema.
- `tests/conftest.py` — shared fixtures (TestClient, request-ID propagation).
- `e2e/playwright.config.ts` — Playwright config.
- `e2e/tests/auth-triage-save.spec.ts` — single happy-path E2E.
- `e2e/package.json` — Playwright deps, isolated from frontend `package.json`.

**Modify:**
- `main.py` — replace `logging.basicConfig` with `configure_logging()`; install `RequestIDMiddleware`; split `/api/health` into liveness + readiness; wrap `/api/chat`, `stripe_webhook_endpoint`, and `get_training_stats` callers in `run_in_threadpool`; reconcile actual OpenAI token usage post-call.
- `database.py` — freeze `init_db()` (no new column adds going forward); keep helpers untouched.
- `frontend/src/api.js` — mint a per-request `X-Request-ID` (UUID v4) for every fetch.
- `frontend/src/main.jsx` — push the active request-ID into Sentry breadcrumbs.
- `.github/workflows/ci.yml` — add `playwright` job that boots the full stack and runs E2E.
- `requirements-dev.txt` — add `alembic`, `structlog`, `asgi-correlation-id`.
- `requirements.txt` — add `structlog`, `asgi-correlation-id`.

---

## Task 1: Add structlog and configure it

**Files:**
- Create: `src/logging_config.py`
- Modify: `main.py` (replace `logging.basicConfig`)
- Modify: `requirements.txt`, `requirements-dev.txt`

- [ ] **Step 1: Add deps**

In `requirements.txt`, add (use the latest from `pip index versions structlog` — pin exactly):

```
structlog==24.4.0
asgi-correlation-id==4.3.4
```

Run: `pip install -r requirements.txt`

- [ ] **Step 2: Create `src/logging_config.py`**

```python
"""Structured logging via structlog.

In production (ENVIRONMENT=production), emits JSON lines. In dev, emits
human-readable key=value lines. Per-request fields (`request_id`,
`user_id`) are merged via contextvars by `asgi-correlation-id`."""
from __future__ import annotations
import logging
import os
import sys

import structlog
from asgi_correlation_id import CorrelationIdFilter


def configure_logging() -> None:
    is_prod = os.getenv("ENVIRONMENT", "development").lower() == "production"
    level = os.getenv("LOG_LEVEL", "INFO").upper()

    # Stdlib logger gets the correlation_id filter so even libraries that
    # use plain `logging` get the request_id stamped.
    root = logging.getLogger()
    root.handlers.clear()
    handler = logging.StreamHandler(sys.stdout)
    handler.addFilter(CorrelationIdFilter(uuid_length=32, default_value="-"))
    root.addHandler(handler)
    root.setLevel(level)

    processors = [
        structlog.contextvars.merge_contextvars,
        structlog.processors.add_log_level,
        structlog.processors.TimeStamper(fmt="iso", utc=True),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
    ]
    if is_prod:
        processors.append(structlog.processors.JSONRenderer())
    else:
        processors.append(structlog.dev.ConsoleRenderer(colors=False))

    structlog.configure(
        processors=processors,
        wrapper_class=structlog.make_filtering_bound_logger(getattr(logging, level)),
        logger_factory=structlog.PrintLoggerFactory(),
        cache_logger_on_first_use=True,
    )
```

- [ ] **Step 3: Replace `logging.basicConfig` in `main.py`**

Around line 123, replace:

```python
logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s %(levelname)s %(name)s — %(message)s",
)
logger = logging.getLogger("coretriage")
```

with:

```python
from src.logging_config import configure_logging
configure_logging()
import structlog
logger = structlog.get_logger("coretriage")
```

- [ ] **Step 4: Smoke test**

Run: `ENVIRONMENT=production python -c "from src.logging_config import configure_logging; configure_logging(); import structlog; structlog.get_logger().info('hello', user_id=1)"`

Expected: a single JSON line with `event="hello"`, `user_id=1`, `timestamp`, `level`.

Run again with `ENVIRONMENT=development`:

Expected: human-readable `2026-... [info] hello user_id=1`.

- [ ] **Step 5: Commit**

```bash
git add src/logging_config.py main.py requirements.txt requirements-dev.txt
git commit -m "feat(observability): swap stdlib logging for structlog (JSON in prod)"
```

---

## Task 2: Add X-Request-ID middleware and propagate to Sentry

**Files:**
- Modify: `main.py` (add middleware)
- Modify: `frontend/src/api.js` (mint header per request)
- Create: `tests/test_logging.py`

- [ ] **Step 1: Write the failing test**

```python
"""X-Request-ID is honored when sent and minted when absent.
The same value is echoed in the response header."""
from __future__ import annotations
import os
import sys
import unittest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


class RequestIdTests(unittest.TestCase):
    def setUp(self):
        from main import app
        self.client = TestClient(app)

    def test_minted_when_absent(self):
        r = self.client.get("/api/health")
        rid = r.headers.get("X-Request-ID")
        self.assertTrue(rid)
        self.assertGreaterEqual(len(rid), 16)

    def test_echoed_when_present(self):
        r = self.client.get("/api/health", headers={"X-Request-ID": "abcd1234efgh5678"})
        self.assertEqual(r.headers.get("X-Request-ID"), "abcd1234efgh5678")
```

- [ ] **Step 2: Run the test to confirm it fails**

Run: `pytest tests/test_logging.py -v`

Expected: FAIL — no X-Request-ID header.

- [ ] **Step 3: Install the middleware**

In `main.py`, near the other middleware installations (around line 312), add:

```python
from asgi_correlation_id import CorrelationIdMiddleware

app.add_middleware(
    CorrelationIdMiddleware,
    header_name="X-Request-ID",
    update_request_header=True,
    generator=lambda: __import__("secrets").token_hex(16),
    validator=None,
)
```

Order matters: install this BEFORE `CORSMiddleware` so the header makes it into CORS responses, and BEFORE `add_security_headers` so it's stamped on every response.

- [ ] **Step 4: Wire request_id into Sentry scope**

Above the `add_security_headers` middleware, add:

```python
@app.middleware("http")
async def bind_sentry_request_id(request: Request, call_next):
    rid = request.headers.get("X-Request-ID")
    if rid and _sentry_dsn:
        import sentry_sdk
        sentry_sdk.set_tag("request_id", rid)
    return await call_next(request)
```

- [ ] **Step 5: Re-run the tests**

Run: `pytest tests/test_logging.py -v`

Expected: 2 PASS.

- [ ] **Step 6: Mint a request ID on the frontend**

In `frontend/src/api.js`, change the `request` function to attach a fresh ID:

```js
function newRequestId() {
  // crypto.randomUUID exists in all modern browsers we support
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '')
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json', 'X-Request-ID': newRequestId() }
  // ... rest unchanged
}
```

- [ ] **Step 7: Add request_id to Sentry breadcrumbs on the frontend**

In `frontend/src/main.jsx`, where Sentry is initialized, add a `beforeBreadcrumb` hook or pass the request-ID into `addBreadcrumb` from `api.js`. Simplest version — in `api.js`, after `fetch`, push a breadcrumb:

```js
import * as Sentry from '@sentry/react'
// inside request(), right after `const res = await fetch(...)`:
Sentry.addBreadcrumb({
  category: 'http',
  level: res.ok ? 'info' : 'error',
  data: { method, path, status: res.status, request_id: headers['X-Request-ID'] },
})
```

- [ ] **Step 8: Smoke test the full loop**

Start backend + frontend. Open browser devtools → Network. Click anything that hits the API. Inspect the request: should have `X-Request-ID`. Inspect the response: same value echoed back. In backend logs: that ID appears on every log line for that request.

- [ ] **Step 9: Commit**

```bash
git add main.py frontend/src/api.js frontend/src/main.jsx tests/test_logging.py
git commit -m "feat(observability): X-Request-ID middleware; correlate FE↔BE↔Sentry"
```

---

## Task 3: Split health from readiness probes

**Files:**
- Modify: `main.py` (around lines 714–733)

- [ ] **Step 1: Refactor `/api/health` to be purely liveness**

Replace the current `health` function body with:

```python
@app.get("/api/health")
@limiter.limit("60/minute")
def health(request: Request):
    """Liveness: process is up and the event loop is responsive.
    Always returns 200. Load balancers should hit this."""
    return {"ok": True}


@app.get("/api/health/ready")
@limiter.limit("60/minute")
def health_ready(request: Request):
    """Readiness: every dependency the app needs to serve traffic is online.
    Returns 503 if anything is down so the deployment platform can pull this
    instance out of rotation."""
    db_ok = False
    db_err: Optional[str] = None
    try:
        from database import _connect
        with _connect() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1;")
                cur.fetchone()
        db_ok = True
    except Exception as exc:
        db_err = f"{type(exc).__name__}: {exc}"

    kb_ok = _retriever is not None
    openai_ok = _openai_client is not None  # absence of key is OK in dev

    body = {"db": db_ok, "kb": kb_ok, "openai": openai_ok, "db_error": db_err}
    if not (db_ok and kb_ok):
        return JSONResponse(status_code=503, content=body)
    return body
```

- [ ] **Step 2: Verify locally**

Run: `curl -s http://localhost:8000/api/health` → `{"ok":true}` (200).
Run: `curl -sI http://localhost:8000/api/health/ready` → 200 if DB up, 503 if not.

- [ ] **Step 3: Update Railway / Vercel health-check paths**

In Railway, configure the health check to `/api/health/ready`. Verify the deploy: with the readiness check failing, the deploy should not get promoted to "active."

- [ ] **Step 4: Commit**

```bash
git add main.py
git commit -m "feat(ops): split /api/health (liveness) from /api/health/ready (readiness)"
```

---

## Task 4: Wrap blocking calls with `run_in_threadpool`

**Files:**
- Modify: `main.py` — `/api/chat`, `/api/billing/webhook`, `/api/training/stats`

- [ ] **Step 1: Import the helper**

In `main.py`, near the FastAPI imports:

```python
from fastapi.concurrency import run_in_threadpool
```

- [ ] **Step 2: Convert `/api/chat` to async and offload DB/OpenAI**

Find the `chat` endpoint (around line 787). Change the signature:

```python
@app.post("/api/chat")
@limiter.limit("20/minute;100/hour")
async def chat(request: Request, req: ChatRequest, user: Dict = Depends(get_current_user)):
```

(Add `async`. Then wrap every blocking call inside:)

- DB reads/writes (`get_chat_used`, `increment_chat_used`, `consume_openai_tokens`, etc.) → `await run_in_threadpool(...)`.
- The OpenAI client call (`_openai_client.chat.completions.create(...)`) → `await run_in_threadpool(...)`.

Pattern:

```python
used = await run_in_threadpool(get_chat_used, user["id"])
allowed, remaining = await run_in_threadpool(
    consume_openai_tokens, user["id"], PREFLIGHT_TOKENS, OPENAI_DAILY_TOKEN_CAP,
)
...
completion = await run_in_threadpool(
    lambda: _openai_client.chat.completions.create(
        model="gpt-4o",
        messages=[...],
    )
)
```

- [ ] **Step 3: Same treatment for the Stripe webhook (around main.py:1618)**

Make it `async def`, wrap `record_webhook_event`, `get_user_by_email`, `update_subscription_state`, `set_stripe_customer_id` in `run_in_threadpool`.

- [ ] **Step 4: Same for `/api/training/stats`**

```python
@app.get("/api/training/stats")
async def training_stats(request: Request, user: Dict = Depends(get_current_user)):
    stats = await run_in_threadpool(get_training_stats, user["id"])
    return stats
```

- [ ] **Step 5: Smoke test**

Start the backend, log in, send a chat message. Trigger a webhook locally with `stripe trigger checkout.session.completed` (if you have Stripe CLI). Confirm: no behavior change, no errors. The point is correctness now — perf wins come once we measure.

- [ ] **Step 6: Commit**

```bash
git add main.py
git commit -m "perf(api): offload blocking DB/OpenAI calls via run_in_threadpool"
```

---

## Task 5: Reconcile real OpenAI token usage after each chat call

**Files:**
- Modify: `main.py` (chat endpoint)
- Modify: `database.py` (add `record_openai_usage` helper)

This refines the pre-flight estimate from Plan A's Task 14 with the actual count from `response.usage`.

- [ ] **Step 1: Add `record_openai_usage` helper**

In `database.py`:

```python
def record_openai_usage(user_id: int, actual_tokens: int, preflight_tokens: int) -> None:
    """Adjust the daily counter to reflect actual usage. Adds (actual - preflight).
    Safe for negative deltas — never goes below 0."""
    from datetime import datetime, timezone

    delta = actual_tokens - preflight_tokens
    if delta == 0:
        return
    today = datetime.now(timezone.utc).date()
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE users SET openai_tokens_today = GREATEST(0, openai_tokens_today + %s), "
                "openai_tokens_reset_date = %s "
                "WHERE id = %s AND openai_tokens_reset_date = %s;",
                (delta, today, user_id, today),
            )
        conn.commit()
```

- [ ] **Step 2: Wire it into `/api/chat`**

After the OpenAI call returns, before returning the response to the client:

```python
    actual = getattr(getattr(completion, "usage", None), "total_tokens", PREFLIGHT_TOKENS)
    await run_in_threadpool(record_openai_usage, user["id"], actual, PREFLIGHT_TOKENS)
    logger.info("openai_call", user_id=user["id"], tokens=actual, model="gpt-4o")
```

- [ ] **Step 3: Manual sanity check**

Send 3 messages as a test user. Inspect `users.openai_tokens_today` — it should accumulate roughly the sum of actual `total_tokens`, not 3 × pre-flight constant.

- [ ] **Step 4: Commit**

```bash
git add database.py main.py
git commit -m "feat(cost): reconcile actual OpenAI usage post-call against pre-flight estimate"
```

---

## Task 6: Install Alembic and baseline the schema

**Files:**
- Create: `alembic.ini`
- Create: `alembic/env.py`
- Create: `alembic/script.py.mako` (Alembic boilerplate)
- Create: `alembic/versions/0001_baseline.py`
- Modify: `requirements-dev.txt`

- [ ] **Step 1: Install Alembic**

Add to `requirements-dev.txt`:

```
alembic==1.13.3
```

Run: `pip install -r requirements-dev.txt`

- [ ] **Step 2: Initialize Alembic skeleton**

Run: `alembic init alembic`

This creates `alembic.ini`, `alembic/env.py`, `alembic/script.py.mako`, and `alembic/versions/`. Move on without editing yet.

- [ ] **Step 3: Wire `alembic/env.py` to use our DB params**

Replace the body of `alembic/env.py` with:

```python
"""Alembic env using CoreTriage's existing _db_params() helper."""
from __future__ import annotations

from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

from database import _db_params

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = None  # We do not use SQLAlchemy ORM; migrations are raw SQL.


def _build_url() -> str:
    p = _db_params()
    return f"postgresql+psycopg2://{p['user']}:{p['password']}@{p['host']}:{p['port']}/{p['dbname']}"


def run_migrations_offline() -> None:
    context.configure(url=_build_url(), target_metadata=target_metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    engine = create_engine(_build_url(), poolclass=pool.NullPool)
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

- [ ] **Step 4: Generate the baseline migration**

Run: `alembic revision -m "baseline" --rev-id 0001`

This creates `alembic/versions/0001_baseline.py`. Open it.

- [ ] **Step 5: Make the baseline a no-op (schema already exists in prod)**

Replace the `upgrade()` and `downgrade()` stubs with:

```python
def upgrade() -> None:
    """Baseline: schema is already present in production (built by init_db's
    legacy _add_column_if_missing path). This is a no-op so Alembic has a
    starting point. Future revisions add columns/indexes from here on."""
    pass


def downgrade() -> None:
    """Cannot downgrade past baseline — would require dropping tables."""
    raise NotImplementedError("Baseline cannot be downgraded.")
```

- [ ] **Step 6: Stamp the live DB at baseline**

Against your live (or staging) DB:

Run: `alembic stamp head`

This writes the `alembic_version` table without running any DDL. From now on `alembic upgrade head` is the only path to schema changes.

- [ ] **Step 7: Freeze `init_db()`**

In `database.py`, at the top of `init_db()`, add a guard:

```python
def init_db() -> None:
    # On a fresh DB (no alembic_version table), init_db creates the legacy
    # schema so the app can boot. Once Alembic has stamped this DB, init_db
    # becomes a no-op — schema changes go through `alembic upgrade head`.
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT 1 FROM information_schema.tables "
                "WHERE table_name = 'alembic_version';"
            )
            already_managed = cur.fetchone() is not None
    if already_managed:
        return
    # ... existing body unchanged
```

(Indent the rest of the existing function body inside the original `with _connect():` block.)

- [ ] **Step 8: Smoke test**

Run: `alembic current` → should print `0001 (head)`. Run: `python -c "from database import init_db; init_db()"` → no-op (no errors, no DDL). Hit `/api/health/ready` → 200.

- [ ] **Step 9: Commit**

```bash
git add alembic.ini alembic/ database.py requirements-dev.txt
git commit -m "feat(db): introduce Alembic; baseline at 0001; freeze init_db post-stamp"
```

---

## Task 7: Migration parity check in CI

**Files:**
- Create: `tests/test_migrations_match_schema.py`
- Modify: `.github/workflows/ci.yml` (add a Postgres service for this test)

- [ ] **Step 1: Add Postgres to CI**

In `.github/workflows/ci.yml`, the `backend` job, add `services`:

```yaml
  backend:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: coretriage
          POSTGRES_PASSWORD: coretriage
          POSTGRES_DB: coretriage_db
        ports:
          - 5432:5432
        options: >-
          --health-cmd="pg_isready -U coretriage"
          --health-interval=10s
          --health-timeout=5s
          --health-retries=5
    env:
      CORETRIAGE_DB_HOST: localhost
      CORETRIAGE_DB_PORT: 5432
      CORETRIAGE_DB_NAME: coretriage_db
      CORETRIAGE_DB_USER: coretriage
      CORETRIAGE_DB_PASSWORD: coretriage
```

- [ ] **Step 2: Write the parity test**

```python
"""After running both `init_db()` and `alembic upgrade head` on a fresh DB,
the resulting schemas must be identical. Catches drift between the two paths."""
from __future__ import annotations
import os
import subprocess
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


def _schema_snapshot() -> set:
    """Return a set of (table_name, column_name, data_type) tuples."""
    from database import _connect
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT table_name, column_name, data_type "
                "FROM information_schema.columns "
                "WHERE table_schema = 'public' AND table_name != 'alembic_version' "
                "ORDER BY table_name, column_name;"
            )
            return set(cur.fetchall())


def _drop_all():
    from database import _connect
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public;")
        conn.commit()


class MigrationsMatchSchemaTests(unittest.TestCase):
    def test_init_db_and_alembic_produce_same_schema(self):
        _drop_all()
        from database import init_db
        init_db()
        legacy = _schema_snapshot()

        _drop_all()
        subprocess.run(["alembic", "upgrade", "head"], check=True)
        managed = _schema_snapshot()

        diff = legacy.symmetric_difference(managed)
        self.assertEqual(diff, set(), f"Schema drift between init_db and Alembic:\n{diff}")
```

- [ ] **Step 3: Run locally**

Run: `pytest tests/test_migrations_match_schema.py -v`

Expected: PASS. If it fails, the diff tells you which columns differ — add them to a new Alembic revision (`alembic revision -m "add missing columns" --rev-id 0002`) until parity is achieved.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/ci.yml tests/test_migrations_match_schema.py
git commit -m "ci(db): test Alembic schema matches init_db; add Postgres service"
```

---

## Task 8: Add email verification token TTL

**Files:**
- Modify: `database.py` — `verify_email_with_token` (around line 712)

- [ ] **Step 1: Write the failing test**

Create `tests/test_email_verification_ttl.py`:

```python
"""Email verification tokens must expire after 24 hours."""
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
        self._row = None
    def execute(self, sql, params=()):
        s = " ".join(sql.split()).strip()
        if "SELECT id, email_verification_sent_at FROM users WHERE email_verification_token" in s:
            tok = params[0]
            row = self.store.get(tok)
            self._row = row
        elif "UPDATE users SET email_verified" in s:
            pass
    def fetchone(self):
        return self._row
    def __enter__(self): return self
    def __exit__(self, *a): return False


class FakeConn:
    def __init__(self, s): self._s = s
    def cursor(self): return FakeCursor(self._s)
    def commit(self): pass
    def rollback(self): pass


class EmailVerificationTTLTests(unittest.TestCase):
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

    def test_fresh_token_succeeds(self):
        from database import verify_email_with_token
        self.store["abc"] = (42, datetime.now(timezone.utc) - timedelta(hours=1))
        self.assertEqual(verify_email_with_token("abc"), 42)

    def test_expired_token_returns_none(self):
        from database import verify_email_with_token
        self.store["abc"] = (42, datetime.now(timezone.utc) - timedelta(hours=25))
        self.assertIsNone(verify_email_with_token("abc"))
```

- [ ] **Step 2: Run, see it fail**

Run: `pytest tests/test_email_verification_ttl.py -v`

Expected: FAIL — current `verify_email_with_token` doesn't check TTL.

- [ ] **Step 3: Update `verify_email_with_token`**

In `database.py`, replace its body with:

```python
def verify_email_with_token(token: str) -> Optional[int]:
    """Verify an email by its single-use token. Returns user_id on success,
    None if the token is missing, already used, or older than 24h."""
    from datetime import datetime, timedelta, timezone
    if not token or len(token) < 10 or len(token) > 200:
        return None
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, email_verification_sent_at FROM users "
                "WHERE email_verification_token = %s;",
                (token,),
            )
            row = cur.fetchone()
            if not row:
                return None
            user_id, sent_at = row
            if not sent_at or sent_at < cutoff:
                return None
            cur.execute(
                "UPDATE users SET email_verified = TRUE, email_verification_token = NULL "
                "WHERE id = %s;",
                (user_id,),
            )
        conn.commit()
    return user_id
```

- [ ] **Step 4: Tests pass**

Run: `pytest tests/test_email_verification_ttl.py -v`

Expected: 2 PASS.

- [ ] **Step 5: Commit**

```bash
git add database.py tests/test_email_verification_ttl.py
git commit -m "fix(auth): expire email verification tokens after 24 hours"
```

---

## Task 9: Audit log for sensitive mutations

**Files:**
- Create Alembic migration: `alembic/versions/0002_audit_log.py`
- Modify: `database.py` — add `log_audit_event` and call it from password change, email change, deletion paths.
- Modify: `main.py` — wire calls into reset-password, delete-account.

- [ ] **Step 1: Generate the migration**

Run: `alembic revision -m "audit_log" --rev-id 0002`

Open the new file. Replace `upgrade`/`downgrade`:

```python
def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS audit_log (
            id SERIAL PRIMARY KEY,
            user_id INT REFERENCES users(id) ON DELETE SET NULL,
            event_type TEXT NOT NULL,
            ip_address TEXT,
            old_value TEXT,
            new_value TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );
        """
    )
    op.execute("CREATE INDEX IF NOT EXISTS audit_log_user_id_idx ON audit_log (user_id);")
    op.execute("CREATE INDEX IF NOT EXISTS audit_log_created_at_idx ON audit_log (created_at DESC);")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS audit_log;")
```

Add `from alembic import op` at the top.

Run: `alembic upgrade head` → table appears.

- [ ] **Step 2: Add the helper**

In `database.py`:

```python
def log_audit_event(
    user_id: Optional[int],
    event_type: str,
    ip_address: str = "",
    old_value: str = "",
    new_value: str = "",
) -> None:
    """Append-only log of security-sensitive mutations."""
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO audit_log (user_id, event_type, ip_address, old_value, new_value) "
                "VALUES (%s, %s, %s, %s, %s);",
                (user_id, event_type, ip_address, old_value, new_value),
            )
        conn.commit()
```

- [ ] **Step 3: Wire calls**

In `main.py`:

- Inside `reset_password` (Plan A Task 12), after `consume_password_reset_token` succeeds:
  ```python
  await run_in_threadpool(log_audit_event, user_id, "password_reset", _get_client_ip(request))
  ```
- Inside `delete_account` (Plan A Task 13), after `delete_user`:
  ```python
  await run_in_threadpool(log_audit_event, user["id"], "account_deleted", _get_client_ip(request))
  ```
- Inside the existing Stripe webhook subscription update path, around the `update_subscription_state` call:
  ```python
  await run_in_threadpool(log_audit_event, target_user_id, "subscription_changed", "", "", new_status)
  ```

- [ ] **Step 4: Smoke test**

Run a password reset and an account delete; then `psql -c "SELECT event_type, ip_address, created_at FROM audit_log ORDER BY id DESC LIMIT 5"`.

Expected: rows for `password_reset`, `account_deleted`.

- [ ] **Step 5: Commit**

```bash
git add alembic/versions/0002_audit_log.py database.py main.py
git commit -m "feat(audit): log password-reset, account-delete, subscription-change events"
```

---

## Task 10: Playwright E2E happy path

**Files:**
- Create: `e2e/package.json`
- Create: `e2e/playwright.config.ts`
- Create: `e2e/tests/auth-triage-save.spec.ts`
- Modify: `.github/workflows/ci.yml` (add e2e job)

- [ ] **Step 1: Initialize Playwright in an isolated subdir**

Run:

```bash
mkdir e2e && cd e2e
npm init -y
npm install -D @playwright/test
npx playwright install --with-deps chromium
```

This keeps Playwright's heavy dep tree out of the main `frontend/package.json`.

- [ ] **Step 2: Configure Playwright**

`e2e/playwright.config.ts`:

```ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:4173',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: process.env.CI ? undefined : {
    command: 'cd ../frontend && npm run build && npm run preview -- --port 4173',
    port: 4173,
    reuseExistingServer: true,
  },
})
```

- [ ] **Step 3: Write the happy-path test**

`e2e/tests/auth-triage-save.spec.ts`:

```ts
import { test, expect, request } from '@playwright/test'

const API = process.env.E2E_API_URL ?? 'http://localhost:8000'

test('register → triage → save session → delete account', async ({ page }) => {
  const email = `e2e-${Date.now()}@example.test`
  const password = 'TestPass123!'

  // Register via API (faster than going through the UI for the auth steps)
  const api = await request.newContext({ baseURL: API })
  const reg = await api.post('/api/auth/register', { data: { email, password, honeypot: '' } })
  expect(reg.ok()).toBeTruthy()
  const { token } = await reg.json()

  // Use the UI from here on
  await page.addInitScript(([t]) => {
    sessionStorage.setItem('ct_token', t)
  }, [token])
  await page.goto('/')

  // Walk through triage (selectors depend on real UI; update once when wiring up)
  await page.getByRole('button', { name: /start/i }).click()
  await page.getByRole('button', { name: /finger/i }).click()
  // ... continue through the wizard, this is a sketch — fill in based on actual UI
  await page.getByRole('button', { name: /save/i }).click()

  // Verify saved session appears in History
  await page.goto('/history')
  await expect(page.getByText(/finger/i).first()).toBeVisible()

  // Tear down: delete the test account via API
  const del = await api.delete('/api/auth/account', {
    headers: { Authorization: `Bearer ${token}` },
    data: { password },
  })
  expect(del.ok()).toBeTruthy()
})
```

> **Note:** the UI selectors here are *placeholders for the wiring phase*. The first time you run the test, expect the assertion lines to fail and adjust the selectors to match your real UI. Each adjustment is a 1-line edit.

- [ ] **Step 4: Run locally**

Run (in two terminals):
- Backend: `uvicorn main:app --port 8000`
- E2E: `cd e2e && npx playwright test`

Iterate on selectors until the test goes green.

- [ ] **Step 5: Add E2E to CI**

In `.github/workflows/ci.yml`, append:

```yaml
  e2e:
    runs-on: ubuntu-latest
    needs: [backend, frontend]
    services:
      postgres:
        image: postgres:16
        env: { POSTGRES_USER: coretriage, POSTGRES_PASSWORD: coretriage, POSTGRES_DB: coretriage_db }
        ports: ['5432:5432']
        options: >-
          --health-cmd="pg_isready -U coretriage"
          --health-interval=10s
          --health-retries=5
    env:
      CORETRIAGE_DB_HOST: localhost
      CORETRIAGE_DB_USER: coretriage
      CORETRIAGE_DB_PASSWORD: coretriage
      CORETRIAGE_DB_NAME: coretriage_db
      SECRET_KEY: ${{ secrets.E2E_SECRET_KEY }}
      ENVIRONMENT: development
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: '3.11', cache: 'pip' }
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm', cache-dependency-path: 'frontend/package-lock.json' }
      - run: pip install -r requirements-dev.txt
      - run: alembic upgrade head
      - run: cd frontend && npm ci && npm run build
      - run: cd e2e && npm ci && npx playwright install --with-deps chromium
      - name: Boot backend
        run: |
          nohup uvicorn main:app --host 0.0.0.0 --port 8000 > backend.log 2>&1 &
          for i in $(seq 1 30); do curl -s http://localhost:8000/api/health && break; sleep 1; done
      - name: Boot frontend preview
        run: |
          cd frontend && nohup npx vite preview --port 4173 > preview.log 2>&1 &
          for i in $(seq 1 30); do curl -s http://localhost:4173 > /dev/null && break; sleep 1; done
      - name: Run Playwright
        run: cd e2e && E2E_BASE_URL=http://localhost:4173 E2E_API_URL=http://localhost:8000 npx playwright test
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: e2e/playwright-report/
```

(Add the `E2E_SECRET_KEY` secret in the repo settings — any 64-char random string.)

- [ ] **Step 6: Commit**

```bash
git add e2e/ .github/workflows/ci.yml
git commit -m "test(e2e): playwright happy-path register→triage→save→delete; gate CI"
```

---

## Task 11: Fix the race on `free_chat_used`

**Files:**
- Modify: `database.py` — replace `get_chat_used` + `increment_chat_used` use with one atomic helper.
- Modify: `main.py` — call the atomic helper in `/api/chat`.
- Create: `tests/test_chat_counter_atomic.py`

The current code reads `get_chat_used(user_id)`, compares to `FREE_CHAT_LIMIT`, then calls `increment_chat_used`. Two requests racing past the read can both pass the check and each increment, letting a free user get 6 messages instead of 5. We make it a single SQL statement.

- [ ] **Step 1: Write the failing test**

```python
"""free_chat_used must be atomic check+increment so a free user can never
exceed FREE_CHAT_LIMIT even under concurrent requests."""
from __future__ import annotations
import os
import sys
import threading
import unittest
from unittest import mock

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


class FakeCursor:
    """Simulates Postgres row-level locking: only one thread can be inside
    `UPDATE ... RETURNING` at a time per user_id."""
    _lock = threading.Lock()
    _store: dict = {}

    def execute(self, sql, params=()):
        s = " ".join(sql.split()).strip()
        if "UPDATE users SET free_chat_used = free_chat_used + 1" in s:
            uid, limit = params[0], params[1]
            with FakeCursor._lock:
                current = FakeCursor._store.get(uid, 0)
                if current >= limit:
                    self._row = (current, False)
                else:
                    FakeCursor._store[uid] = current + 1
                    self._row = (current + 1, True)

    def fetchone(self):
        return self._row

    def __enter__(self): return self
    def __exit__(self, *a): return False


class FakeConn:
    def cursor(self): return FakeCursor()
    def commit(self): pass
    def rollback(self): pass


class ChatCounterAtomicTests(unittest.TestCase):
    def setUp(self):
        FakeCursor._store.clear()
        from contextlib import contextmanager
        @contextmanager
        def fake_connect():
            yield FakeConn()
        self._p = mock.patch("database._connect", fake_connect)
        self._p.start()

    def tearDown(self):
        self._p.stop()

    def test_first_5_calls_pass(self):
        from database import consume_free_chat
        for _ in range(5):
            new_count, ok = consume_free_chat(user_id=1, limit=5)
            self.assertTrue(ok)
        new_count, ok = consume_free_chat(user_id=1, limit=5)
        self.assertFalse(ok)
        self.assertEqual(new_count, 5)

    def test_concurrent_calls_cannot_exceed_limit(self):
        from database import consume_free_chat
        results = []
        def worker():
            results.append(consume_free_chat(user_id=2, limit=5))
        threads = [threading.Thread(target=worker) for _ in range(20)]
        for t in threads: t.start()
        for t in threads: t.join()
        successes = sum(1 for _, ok in results if ok)
        self.assertEqual(successes, 5)
```

- [ ] **Step 2: Run, see it fail**

Run: `pytest tests/test_chat_counter_atomic.py -v`

Expected: ImportError on `consume_free_chat`.

- [ ] **Step 3: Add the atomic helper**

In `database.py` (near the other chat helpers around line 846):

```python
def consume_free_chat(user_id: int, limit: int) -> Tuple[int, bool]:
    """Atomically check-and-increment the free-tier chat counter.
    Returns (new_count, allowed). When at limit, leaves counter unchanged."""
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE users SET free_chat_used = free_chat_used + 1 "
                "WHERE id = %s AND free_chat_used < %s "
                "RETURNING free_chat_used;",
                (user_id, limit),
            )
            row = cur.fetchone()
            if row is None:
                # No row affected → already at/over limit. Read current value.
                cur.execute("SELECT free_chat_used FROM users WHERE id = %s;", (user_id,))
                current_row = cur.fetchone()
                current = current_row[0] if current_row else limit
                return (current, False)
        conn.commit()
        return (row[0], True)
```

- [ ] **Step 4: Re-run the tests**

Run: `pytest tests/test_chat_counter_atomic.py -v`

Expected: 2 PASS.

- [ ] **Step 5: Replace the racy callsite in `/api/chat`**

In `main.py`'s chat endpoint, replace:

```python
        if not is_coach and tier == "free":
            used = get_chat_used(opt_user["id"])
            if used >= FREE_CHAT_LIMIT:
                raise HTTPException(status_code=402, detail=f"chat_limit_reached:{used}")
            increment_chat_used(opt_user["id"])
```

with:

```python
        if not is_coach and tier == "free":
            new_count, allowed = await run_in_threadpool(
                consume_free_chat, opt_user["id"], FREE_CHAT_LIMIT,
            )
            if not allowed:
                raise HTTPException(status_code=402, detail=f"chat_limit_reached:{new_count}")
```

- [ ] **Step 6: Commit**

```bash
git add database.py main.py tests/test_chat_counter_atomic.py
git commit -m "fix(chat): make free-tier counter atomic to close TOCTOU race"
```

---

## Task 12: Collapse the training-stats N+1

**Files:**
- Modify: `database.py` — replace 6 sub-helpers in `get_training_stats` with one query (or 2 — one for windowed, one for streak).

The current `get_training_stats` (around `database.py:1828`) calls 6 helpers, each issuing its own query: `_hours_in_window`, `_current_streak_days`, `_trend_8_weeks`, `_percentile_in_cohort`, `_personal_records`. The endpoint fires ~15 round-trips. We don't have to merge all of them — the cheap, high-impact move is consolidating the "windowed totals" (hours + sends + sessions per window) into a single CTE.

- [ ] **Step 1: Measure first**

Add a one-shot timing print inside the existing `get_training_stats` (delete after):

```python
import time; t0 = time.time()
# ... existing body ...
logger.info("training_stats_timing", user_id=user_id, ms=int((time.time()-t0)*1000))
```

Hit `/api/training/stats` for a user with > 100 logs. Note the ms in logs. This is the baseline.

- [ ] **Step 2: Write a CTE-based replacement for `_hours_in_window` × 3 windows**

The current code calls `_hours_in_window` three times for `week`, `month`, `all`. Replace with one query:

```python
def hours_per_window(user_id: int) -> Dict[str, Dict[str, Any]]:
    """Hours + sessions + sends for week / month / all, in a single round-trip."""
    sql = """
    WITH base AS (
      SELECT date, COALESCE(duration_min, 0) AS dur, climbs
      FROM training_logs WHERE user_id = %s
    ),
    week AS (SELECT * FROM base WHERE date >= CURRENT_DATE - INTERVAL '7 days'),
    month AS (SELECT * FROM base WHERE date >= CURRENT_DATE - INTERVAL '30 days')
    SELECT
      (SELECT COALESCE(SUM(dur), 0) FROM week) AS week_min,
      (SELECT COUNT(*) FROM week) AS week_sessions,
      (SELECT COALESCE(SUM(dur), 0) FROM month) AS month_min,
      (SELECT COUNT(*) FROM month) AS month_sessions,
      (SELECT COALESCE(SUM(dur), 0) FROM base) AS all_min,
      (SELECT COUNT(*) FROM base) AS all_sessions;
    """
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()
    return {
        "week":  {"minutes": row[0], "sessions": row[1]},
        "month": {"minutes": row[2], "sessions": row[3]},
        "all":   {"minutes": row[4], "sessions": row[5]},
    }
```

- [ ] **Step 3: Update `get_training_stats` to use it**

In `database.py:1828`, replace the three sequential `_hours_in_window` calls with one `hours_per_window` call and index its dict.

- [ ] **Step 4: Re-time**

Hit the endpoint again. Expect a significant drop (3 queries → 1).

If `_personal_records` or `_trend_8_weeks` is still dominant, repeat the pattern: pull their queries into a single CTE.

- [ ] **Step 5: Remove the timing print**

- [ ] **Step 6: Run existing training tests**

Run: `pytest tests/test_climb_log.py -v`

Expected: PASS (assertions on counts should be identical — we changed the query plan, not the math).

- [ ] **Step 7: Commit**

```bash
git add database.py
git commit -m "perf(stats): collapse hours_in_window x 3 into one CTE (-3 round-trips)"
```

---

## Task 13: Add CORS exact-origin guard (no wildcards)

**Files:**
- Create: `tests/test_cors_config.py`

- [ ] **Step 1: Write the test**

```python
"""Linter for CORS misconfig: origin list must not include '*' or 'null'."""
from __future__ import annotations
import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


class CorsConfigTests(unittest.TestCase):
    def test_no_wildcard_origins(self):
        import main
        cors_mw = next(
            (m for m in main.app.user_middleware if "CORSMiddleware" in m.cls.__name__), None,
        )
        self.assertIsNotNone(cors_mw, "CORSMiddleware not installed")
        origins = cors_mw.kwargs.get("allow_origins", [])
        for o in origins:
            self.assertNotIn("*", o, f"wildcard CORS origin: {o}")
            self.assertNotEqual(o, "null", "'null' must not be allowed")
```

- [ ] **Step 2: Run**

Run: `pytest tests/test_cors_config.py -v`

Expected: PASS (current config has no wildcards). The test now guards against regression.

- [ ] **Step 3: Commit**

```bash
git add tests/test_cors_config.py
git commit -m "test(cors): assert no wildcard origins are configured"
```

---

## Self-Review Checklist

- [x] **Spec coverage (Week-2 HIGH items from audit):**
  - "No structured logging / request IDs" → Tasks 1, 2
  - "Async/sync mismatch" → Tasks 4, 5
  - "Schema drift / no migrations" → Tasks 6, 7
  - "No readiness probe" → Task 3
  - "Email verification tokens never expire" → Task 8
  - "No audit log for sensitive mutations" → Task 9
  - "No E2E for auth → triage → save" → Task 10
  - "Race condition on free_chat_used" → Task 11
  - "N+1 in training stats" → Task 12
  - "CORS misconfig protection" → Task 13

- [x] **Items deferred to Plan C (no spec gap):**
  - File splits (main.py, database.py, bucket_content.py, triage.py, coach.py)
  - MovementAnalyzer.jsx refactor + lazy-load MediaPipe
  - Load test at 100 RPS
  - Runbook expansion + restore-from-backup drill

- [x] **Placeholder scan:** all steps have code or commands. The Playwright UI selectors are intentionally tagged for iteration with a clear note about it.

- [x] **Type consistency:**
  - `log_audit_event(user_id, event_type, ip_address, old_value, new_value)` is the same signature in Task 9 def and three call sites.
  - `record_openai_usage(user_id, actual_tokens, preflight_tokens)` matches def and call site.
  - `_db_params()` signature unchanged.

---

## Definition of Done for Week 2

- Every backend log line is JSON with `request_id`, `level`, `event`, optional `user_id`.
- The same request ID is visible in the browser (DevTools → Network), the backend log, and Sentry.
- `/api/health` and `/api/health/ready` are split; Railway uses readiness.
- `alembic upgrade head` brings any DB up to current; `init_db` no-ops when Alembic has stamped.
- Schema-parity test passes in CI.
- Audit log records password resets, account deletions, and subscription changes.
- E2E test register→triage→save→delete runs green in CI.
- Email-verification tokens older than 24h fail.

Plan C picks up the structural work — file splits and MovementAnalyzer hardening — plus the runbook.
