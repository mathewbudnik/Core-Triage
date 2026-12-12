# Production Readiness — Week 3 (Refactor & Hardening) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pay down the structural debt that will hurt you at scale: split the giant backend files, harden the 1,887-line MovementAnalyzer, lazy-load MediaPipe, write the runbook, and prove the system holds under realistic load.

**Architecture:**
- **Backend refactor:** carve `main.py` (1,705 lines) and `database.py` (2,276 lines) into focused modules by domain. Move static data (`bucket_content.py`, 2,423 lines) to a YAML asset loaded once at import.
- **Frontend refactor:** feature-flag the MovementAnalyzer behind an env var (so it can be hidden at any moment), then split the monolith into stage components with a thin container holding state. Lazy-load MediaPipe `.task` models on first mount; drop them from the PWA precache.
- **Runbook + drills:** write the incident playbooks the audit found missing, and actually do a backup-restore drill against staging.
- **Load test:** baseline at 100 RPS using `locust`. Identify the first bottleneck and size the DB pool accordingly.

**Tech Stack:** Python module-level imports, FastAPI APIRouter, React lazy + Suspense, MediaPipe Tasks Vision, locust, GitHub Actions.

**Cross-cutting decisions made up front:**
- **Refactor strategy:** the safe pattern is *re-export shims*. After splitting, keep `main.py` importing from the new modules so the existing FastAPI app registration stays in one place. Same for `database.py`. The shim lets us split incrementally with no consumer changes.
- **Tests as ratchet:** every backend split commit must keep `pytest` and the Week-2 E2E green. No behavior changes inside this plan.
- **MovementAnalyzer feature flag:** add `VITE_FEATURE_MOVEMENT_ANALYZER=true|false`. If `false`, the tab is hidden and routes return null. This lets you ship Week-1/2 without the analyzer if it's not ready.
- **Bucket content move:** YAML is parsed once at import and frozen into the same dict shape `bucket_content.py` exposes today. Zero callsite changes.

---

## File Structure

**Create (backend split):**
- `routes/__init__.py`
- `routes/auth.py` — register, login, me, disclaimer, verify-email, resend-verification, forgot-password, reset-password, delete-account
- `routes/triage.py` — /api/triage, /api/kb
- `routes/chat.py` — /api/chat, /api/chat/context
- `routes/sessions.py` — /api/sessions* (list, get, create, delete)
- `routes/profile.py` — /api/profile*, /api/profile/body
- `routes/training.py` — /api/plans*, /api/training*, /api/training/stats, /api/training/pyramid
- `routes/rehab.py` — /api/rehab/progress*
- `routes/billing.py` — /api/billing/checkout-session, /api/billing/portal, /api/billing/webhook
- `routes/coach.py` — /api/coach/*, /api/admin/coach/*
- `routes/awards.py` — /api/awards
- `routes/hub.py` — /api/hub/*
- `routes/leaderboard.py` — /api/leaderboard
- `routes/me.py` — /api/auth/me/display-name, /api/auth/me/avatar (PATCH endpoints currently inline)

**Create (DB split):**
- `db/__init__.py` (re-exports everything currently imported from `database.py`)
- `db/users.py` — user CRUD, password reset, email verification, role, tier, lockout
- `db/sessions.py` — saved sessions
- `db/profile.py` — athlete_profiles
- `db/training.py` — training_logs, plans, stats, pyramid
- `db/billing.py` — Stripe state, webhook events
- `db/security.py` — security_log + audit_log
- `db/awards.py` — awards
- `db/hub.py` — hub tips
- `db/coach.py` — coach threads
- `db/leaderboard.py` — leaderboard queries
- `db/connection.py` — `_get_pool`, `_connect`, `_db_params`, `init_db` (the thin remaining schema bootstrap)

**Create (assets):**
- `assets/buckets.yaml` — content extracted from `src/bucket_content.py`
- `src/bucket_content.py` becomes a thin loader: `BUCKETS = yaml.safe_load(open('assets/buckets.yaml'))`

**Create (frontend refactor):**
- `frontend/src/features/movement-analyzer/MovementAnalyzerContainer.jsx` — state machine + lifecycle
- `frontend/src/features/movement-analyzer/stages/UploadStage.jsx`
- `frontend/src/features/movement-analyzer/stages/ProcessingStage.jsx`
- `frontend/src/features/movement-analyzer/stages/CalibrationStage.jsx`
- `frontend/src/features/movement-analyzer/stages/ReadyStage.jsx`
- `frontend/src/features/movement-analyzer/hooks/useAnalyzerState.js` — central state + reducer

**Create (ops):**
- `docs/runbook/incidents.md`
- `docs/runbook/openai_outage.md`
- `docs/runbook/db_pool_exhaustion.md`
- `docs/runbook/secret_rotation.md`
- `docs/runbook/restore_from_backup.md`
- `loadtest/locustfile.py`

**Modify:**
- `main.py` — keep app init, middleware, lifespan; replace endpoint definitions with `app.include_router(...)`.
- `database.py` — becomes a re-export shim (`from db.users import *; from db.sessions import *; ...`) so existing callers keep working.
- `frontend/src/components/MovementAnalyzer.jsx` — gradually emptied into stage files; final state: 1 file importing the container.
- `frontend/vite.config.js` — drop the precache rules for `models/*.task`.
- `requirements.txt` — add `pyyaml`.

---

## Task 1: Move bucket_content.py to a YAML asset

**Files:**
- Create: `assets/buckets.yaml`
- Modify: `src/bucket_content.py` (becomes a loader)
- Modify: `requirements.txt`

- [ ] **Step 1: Dump the current `BUCKETS` dict to YAML**

Create a one-off script `scripts/dump_buckets_to_yaml.py`:

```python
import yaml
from src.bucket_content import BUCKETS  # current Python dict

with open("assets/buckets.yaml", "w") as f:
    yaml.safe_dump(BUCKETS, f, sort_keys=False, allow_unicode=True, width=120)

print(f"Wrote {len(BUCKETS)} buckets")
```

Run: `mkdir -p assets && pip install pyyaml && python scripts/dump_buckets_to_yaml.py`

Expected: `assets/buckets.yaml` with ~2,000 lines.

- [ ] **Step 2: Add `pyyaml` to `requirements.txt`**

```
pyyaml==6.0.2
```

- [ ] **Step 3: Replace `src/bucket_content.py` with a loader**

```python
"""Bucket-content registry. Backed by assets/buckets.yaml — edit there.

The previous in-Python dict literal grew to ~2,400 lines; YAML is easier to
diff for content-only changes and skips the Python import cost on cold start."""
from __future__ import annotations
import functools
from pathlib import Path
from typing import Any, Dict

import yaml

_ASSET_PATH = Path(__file__).resolve().parent.parent / "assets" / "buckets.yaml"


@functools.lru_cache(maxsize=1)
def _load() -> Dict[str, Any]:
    with open(_ASSET_PATH, "r") as f:
        return yaml.safe_load(f)


# Public name preserved so every existing `from src.bucket_content import BUCKETS` keeps working.
BUCKETS: Dict[str, Any] = _load()
```

- [ ] **Step 4: Run the existing bucket tests**

Run: `pytest tests/test_bucket.py tests/test_bucket_content.py -v`

Expected: all PASS. If anything fails, the YAML dump lost a value — re-check with `python -c "from src.bucket_content import BUCKETS; print(list(BUCKETS.keys())[:5])"`.

- [ ] **Step 5: Delete the script**

```bash
rm scripts/dump_buckets_to_yaml.py
```

- [ ] **Step 6: Commit**

```bash
git add assets/buckets.yaml src/bucket_content.py requirements.txt
git commit -m "refactor(buckets): move 2.4k-line dict into assets/buckets.yaml"
```

---

## Task 2: Carve `database.py` into `db/` modules

**Files:**
- Create: `db/connection.py`, `db/users.py`, `db/sessions.py`, `db/profile.py`, `db/training.py`, `db/billing.py`, `db/security.py`, `db/awards.py`, `db/hub.py`, `db/coach.py`, `db/leaderboard.py`, `db/__init__.py`
- Modify: `database.py` (becomes a shim)

This task is mechanical but high-volume. Do it incrementally — one module per commit — to keep diffs reviewable.

- [ ] **Step 1: Create `db/connection.py`**

Move from `database.py`:
- imports
- `_pool` module-global
- `_db_params`
- `_get_pool`
- `_connect`
- `_add_column_if_missing` (still used by the legacy `init_db` path)
- `init_db` (the Alembic-aware version from Plan B Task 6)

```python
"""DB connection pool + bootstrap. All other db/* modules import _connect from here."""
# ... move contents verbatim from database.py top-of-file ...
```

- [ ] **Step 2: Run all tests; commit**

Run: `pytest -v`

Expected: PASS (nothing imports from `db.connection` yet; we haven't removed from `database.py`).

```bash
git add db/connection.py
git commit -m "refactor(db): extract connection helpers to db/connection.py (no callers yet)"
```

- [ ] **Step 3: Repeat per module — one at a time**

For each module below, in its own commit:

| File | Functions moved from `database.py` |
|------|--------------------------------------|
| `db/users.py` | `create_user`, `get_user_by_email`, `get_user_by_id`, `get_user_email`, `get_user_tier`, `set_user_tier`, `get_user_role`, `set_user_role_by_email`, `get_display_name`, `set_display_name`, `get_leaderboard_private`, `set_leaderboard_private`, `get_avatar`, `set_avatar`, `accept_disclaimer`, `update_last_login`, `increment_failed_login`, `reset_failed_login`, `is_email_verified`, `set_email_verification_token`, `verify_email_with_token`, `set_password_reset_token`, `consume_password_reset_token`, `delete_user`, `consume_openai_tokens`, `record_openai_usage`, `get_chat_used`, `increment_chat_used` |
| `db/sessions.py` | `save_session`, `get_session`, `list_sessions`, `delete_session`, `get_session_count` |
| `db/profile.py` | `save_profile`, `get_profile`, `save_body_measurements` |
| `db/training.py` | `save_plan`, `get_active_plan`, `log_training`, `get_training_logs`, `_merge_climbs`, `get_user_hardest`, `get_pyramid`, `count_sends`, `compute_streak`, `_hours_in_window`, `_current_streak_days`, `_trend_8_weeks`, `_percentile_in_cohort`, `_personal_records`, `get_user_cohort`, `get_training_stats`, `_sends_sql_expr`, `_goal_for_window`, `_pct_closed` |
| `db/billing.py` | `get_stripe_customer_id`, `set_stripe_customer_id`, `record_webhook_event`, `update_subscription_state`, `get_subscription_state` |
| `db/security.py` | `log_security_event`, `log_audit_event` |
| `db/awards.py` | `insert_award`, `list_awards` |
| `db/hub.py` | `get_hub_tip`, `insert_hub_tip`, `dismiss_hub_tip` |
| `db/coach.py` | `get_or_create_thread`, `send_coach_message`, `get_thread_messages`, `list_coach_threads`, `get_thread_by_user` |
| `db/leaderboard.py` | `get_leaderboard` |

For each: cut → paste → add `from db.connection import _connect, _add_column_if_missing` (and any cross-module DB helpers) at the top → run `pytest -v` → commit. **One module per commit.**

- [ ] **Step 4: Turn `database.py` into a shim**

After all modules are extracted, `database.py` becomes:

```python
"""Compatibility shim — DB helpers now live under db/*.
This module re-exports everything callers used to import directly.
Delete this file once every import has been migrated."""
from db.connection import *  # noqa: F401,F403
from db.connection import _connect, _add_column_if_missing, init_db, _db_params  # explicit
from db.users import *  # noqa: F401,F403
from db.sessions import *  # noqa: F401,F403
from db.profile import *  # noqa: F401,F403
from db.training import *  # noqa: F401,F403
from db.billing import *  # noqa: F401,F403
from db.security import *  # noqa: F401,F403
from db.awards import *  # noqa: F401,F403
from db.hub import *  # noqa: F401,F403
from db.coach import *  # noqa: F401,F403
from db.leaderboard import *  # noqa: F401,F403
```

- [ ] **Step 5: Final verification**

Run: `pytest -v && ruff check . && uvicorn main:app --port 8000` and hit several endpoints (`/api/health/ready`, `/api/triage`, `/api/sessions`).

Expected: everything still works. `database.py` is now ~25 lines.

- [ ] **Step 6: Commit**

```bash
git add database.py
git commit -m "refactor(db): database.py becomes a re-export shim over db/*"
```

---

## Task 3: Carve `main.py` into `routes/` modules

**Files:**
- Create: `routes/__init__.py` and one router per domain
- Modify: `main.py` (keep app init + middleware + lifespan; replace endpoints with `include_router`)

Same incremental pattern as Task 2. The unit is "one router per commit."

- [ ] **Step 1: Create `routes/__init__.py`**

Empty file. Just makes it a package.

- [ ] **Step 2: Migrate `routes/auth.py` first (smallest blast radius)**

`routes/auth.py`:

```python
"""Auth endpoints: register, login, me, disclaimer, email verification,
password reset, account deletion."""
from __future__ import annotations
from typing import Dict

from fastapi import APIRouter, Depends, HTTPException, Request

# Re-use the helpers from main for now; we'll extract them in step 3.
from main import (
    bearer, create_token, get_current_user, hash_password, verify_password,
    _get_client_ip, _issue_verification_email, limiter,
    RegisterRequest, LoginRequest, VerifyEmailRequest,
    ForgotPasswordRequest, ResetPasswordRequest, DeleteAccountRequest,
)
from database import (
    create_user, get_user_by_email, get_user_by_id, get_user_email,
    get_user_role, get_user_tier, is_email_verified,
    accept_disclaimer, increment_failed_login, reset_failed_login,
    update_last_login, verify_email_with_token, log_security_event,
    get_display_name, get_leaderboard_private, get_avatar,
    get_subscription_state, set_password_reset_token,
    consume_password_reset_token, delete_user, log_audit_event,
)
from src.auth_email import send_password_reset_email

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Move each @app.post("/api/auth/...") endpoint here and replace the decorator
# with @router.post("/...") (no /api/auth prefix — that lives on the router).
```

> **The circular import via `from main import ...` is an interim measure.** In step 3 we extract the shared helpers into `src/auth_utils.py` and break the cycle.

- [ ] **Step 3: Extract shared helpers to `src/auth_utils.py`**

After all routers exist, move these from `main.py` to `src/auth_utils.py`:
- `hash_password`, `verify_password`, `create_token`, `get_current_user`, `_optional_user`, `_get_client_ip`
- `SECRET_KEY`, `ALGORITHM`, `TOKEN_EXPIRE_HOURS`, `bearer`

Update each `routes/*.py` to import from `src.auth_utils` instead of `main`. The cycle is gone.

- [ ] **Step 4: Wire routers in `main.py`**

`main.py` keeps:
- imports, Sentry init, logging config, app init, lifespan
- middleware (security headers, CORS, request ID, size limit)
- `limiter` install
- pydantic request models (or move them to `routes/_models.py` if you prefer)

And gets:

```python
from routes.auth import router as auth_router
from routes.triage import router as triage_router
from routes.chat import router as chat_router
from routes.sessions import router as sessions_router
from routes.profile import router as profile_router
from routes.training import router as training_router
from routes.rehab import router as rehab_router
from routes.billing import router as billing_router
from routes.coach import router as coach_router
from routes.awards import router as awards_router
from routes.hub import router as hub_router
from routes.leaderboard import router as leaderboard_router

for r in [auth_router, triage_router, chat_router, sessions_router, profile_router,
          training_router, rehab_router, billing_router, coach_router,
          awards_router, hub_router, leaderboard_router]:
    app.include_router(r)
```

- [ ] **Step 5: One router per commit**

For each of the routers in the File Structure list, do: extract → run `pytest` and the Week-2 E2E → commit. Yes, that's 12 commits. The reviewability is worth it.

Per-commit template:

```bash
git add routes/<domain>.py main.py
git commit -m "refactor(routes): extract <domain> endpoints to routes/<domain>.py"
```

- [ ] **Step 6: Final verification**

`main.py` should be under 200 lines.

Run: `wc -l main.py` → confirm.
Run: `pytest -v && cd e2e && npx playwright test` → all green.

---

## Task 4: Feature-flag MovementAnalyzer

**Files:**
- Modify: `frontend/src/App.jsx` — conditional route + nav
- Modify: `.env.example` (or wherever VITE_* envs are documented)

- [ ] **Step 1: Add the env var**

In `frontend/.env.example` (create if absent):

```
VITE_FEATURE_MOVEMENT_ANALYZER=false
```

In production (Vercel), set this to `true` only once Task 6 below is done.

- [ ] **Step 2: Gate the route**

In `frontend/src/App.jsx`, near the lazy imports:

```js
const MOVEMENT_ANALYZER_ON = import.meta.env.VITE_FEATURE_MOVEMENT_ANALYZER === 'true'
const MovementAnalyzerView = MOVEMENT_ANALYZER_ON
  ? lazy(() => import('./components/MovementAnalyzerView'))
  : null
```

In `<Routes>`:

```jsx
{MovementAnalyzerView && (
  <Route path="/movement" element={<MovementAnalyzerView />} />
)}
```

In the bottom nav / hub grid where the analyzer is linked from, hide the link when `!MOVEMENT_ANALYZER_ON`.

- [ ] **Step 3: Smoke test both states**

Run: `VITE_FEATURE_MOVEMENT_ANALYZER=false npm run dev` → confirm no analyzer link, navigating to `/movement` shows a 404 (or whatever the catch-all is).

Run: `VITE_FEATURE_MOVEMENT_ANALYZER=true npm run dev` → analyzer accessible.

- [ ] **Step 4: Commit**

```bash
git add frontend/.env.example frontend/src/App.jsx <any-nav-files-changed>
git commit -m "feat(flag): gate MovementAnalyzer behind VITE_FEATURE_MOVEMENT_ANALYZER"
```

---

## Task 5: Drop MediaPipe models from PWA precache; lazy-load on demand

**Files:**
- Modify: `frontend/vite.config.js`
- Modify: `frontend/src/lib/poseWorkerClient.js` (or wherever the model path is set)

- [ ] **Step 1: Remove the precache rules**

In `frontend/vite.config.js`, find the PWA `workbox.globPatterns` / `additionalManifestEntries` (the audit pointed at around line 143). Remove any entries that match:
- `**/*.task`
- `models/*`
- the explicit `mp-wasm/vision_wasm_internal.*` entries IF those are precached (the WASM is fine to ship at first-load; the .task models are the 14.5 MB hit).

Replace with a `runtimeCaching` rule that caches on first fetch:

```js
runtimeCaching: [
  {
    urlPattern: /\/models\/.*\.task$/,
    handler: 'CacheFirst',
    options: {
      cacheName: 'mediapipe-models',
      expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 30 }, // 30 days
    },
  },
],
```

- [ ] **Step 2: Confirm the model path is fetched lazily**

In `frontend/src/lib/poseWorkerClient.js`, the model is loaded inside the worker when the user first opens the analyzer. Verify that line — it should be `pose_landmarker_full.task` fetched via `FilesetResolver` or similar, not preloaded at app boot. If anything imports the .task file at module top-level, move it inside the worker init.

- [ ] **Step 3: Build + measure**

Run: `cd frontend && npm run build && du -h dist/assets/*.js dist/precache-manifest* | head -20`

Expected: the precache manifest no longer lists `*.task`. First load drops by ~14 MB.

- [ ] **Step 4: Smoke test offline behavior**

Run: `npm run preview`, open Chrome DevTools → Application → Service Worker → "Offline." Reload — app shell still works. Open the analyzer for the first time *online*, then go offline → analyzer continues to work because the model is cached.

- [ ] **Step 5: Commit**

```bash
git add frontend/vite.config.js frontend/src/lib/poseWorkerClient.js
git commit -m "perf(pwa): lazy-load MediaPipe .task models; drop from precache (-14MB)"
```

---

## Task 6: Split MovementAnalyzer into stage components

**Files:**
- Create: `frontend/src/features/movement-analyzer/MovementAnalyzerContainer.jsx`
- Create: `frontend/src/features/movement-analyzer/hooks/useAnalyzerState.js`
- Create: `frontend/src/features/movement-analyzer/stages/UploadStage.jsx`
- Create: `frontend/src/features/movement-analyzer/stages/ProcessingStage.jsx`
- Create: `frontend/src/features/movement-analyzer/stages/CalibrationStage.jsx`
- Create: `frontend/src/features/movement-analyzer/stages/ReadyStage.jsx`
- Modify: `frontend/src/components/MovementAnalyzer.jsx` (becomes a 5-line re-export)

This is the riskiest task. Keep behavior identical; do not change any pose rule, calibration math, or report generation. **Extract, don't rewrite.**

- [ ] **Step 1: Build the state hook**

`useAnalyzerState.js` consolidates the 18 `useState` calls into a single reducer:

```js
import { useReducer, useCallback } from 'react'

const initial = {
  stage: 'upload',              // 'upload' | 'processing' | 'calibration' | 'ready'
  videoFile: null,
  videoUrl: null,
  uploadContext: null,           // form data from UploadContextForm
  poseFrames: [],
  findings: null,
  calibration: null,
  error: null,
  progress: 0,                   // 0..1 during processing
  workerReady: false,
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_VIDEO': return { ...state, videoFile: action.file, videoUrl: action.url }
    case 'SET_CONTEXT': return { ...state, uploadContext: action.context }
    case 'START_PROCESSING': return { ...state, stage: 'processing', progress: 0 }
    case 'PROGRESS': return { ...state, progress: action.value }
    case 'PROCESSED': return { ...state, stage: 'calibration', poseFrames: action.frames }
    case 'CALIBRATED': return { ...state, stage: 'ready', calibration: action.calibration, findings: action.findings }
    case 'ERROR': return { ...state, error: action.error }
    case 'RESET': return initial
    case 'WORKER_READY': return { ...state, workerReady: true }
    default: return state
  }
}

export function useAnalyzerState() {
  const [state, dispatch] = useReducer(reducer, initial)
  const setVideo = useCallback((file, url) => dispatch({ type: 'SET_VIDEO', file, url }), [])
  const setContext = useCallback((context) => dispatch({ type: 'SET_CONTEXT', context }), [])
  const startProcessing = useCallback(() => dispatch({ type: 'START_PROCESSING' }), [])
  const setProgress = useCallback((value) => dispatch({ type: 'PROGRESS', value }), [])
  const setProcessed = useCallback((frames) => dispatch({ type: 'PROCESSED', frames }), [])
  const setCalibrated = useCallback((calibration, findings) => dispatch({ type: 'CALIBRATED', calibration, findings }), [])
  const setError = useCallback((error) => dispatch({ type: 'ERROR', error }), [])
  const reset = useCallback(() => dispatch({ type: 'RESET' }), [])
  const workerReady = useCallback(() => dispatch({ type: 'WORKER_READY' }), [])
  return {
    state, setVideo, setContext, startProcessing, setProgress,
    setProcessed, setCalibrated, setError, reset, workerReady,
  }
}
```

- [ ] **Step 2: Build the container**

`MovementAnalyzerContainer.jsx`:

```jsx
import { useEffect, useRef } from 'react'
import { useAnalyzerState } from './hooks/useAnalyzerState'
import UploadStage from './stages/UploadStage'
import ProcessingStage from './stages/ProcessingStage'
import CalibrationStage from './stages/CalibrationStage'
import ReadyStage from './stages/ReadyStage'

const DEBUG = import.meta.env.DEV

export default function MovementAnalyzerContainer() {
  const s = useAnalyzerState()
  const cancelRef = useRef(false)

  // Worker lifecycle: keep the worker reference here, hand it down via props
  // so stages don't have to manage its lifetime.
  useEffect(() => {
    cancelRef.current = false
    return () => { cancelRef.current = true /* signal in-flight stages to stop */ }
  }, [])

  if (s.state.stage === 'upload') return <UploadStage onReady={s.setVideo} onContext={s.setContext} onStart={s.startProcessing} />
  if (s.state.stage === 'processing') return <ProcessingStage videoFile={s.state.videoFile} cancelRef={cancelRef} onProgress={s.setProgress} onProcessed={s.setProcessed} onError={s.setError} debug={DEBUG} />
  if (s.state.stage === 'calibration') return <CalibrationStage frames={s.state.poseFrames} context={s.state.uploadContext} onCalibrated={s.setCalibrated} onError={s.setError} />
  if (s.state.stage === 'ready') return <ReadyStage state={s.state} onReset={s.reset} />
  return null
}
```

- [ ] **Step 3: Extract `UploadStage`**

Cut the upload form + video-pick UI out of `MovementAnalyzer.jsx` and into `stages/UploadStage.jsx`. Surface only the props the container passes in. **No logic changes.**

Run the analyzer locally → upload step still works → commit.

- [ ] **Step 4: Extract `ProcessingStage`**

Move the worker-driven frame processing loop, progress bar, and cancellation handling. The worker is created here, used here, terminated on unmount. Pass `cancelRef` from the container.

Smoke test → commit.

- [ ] **Step 5: Extract `CalibrationStage`**

Move the body-calibration step (height/ape from context → per-frame skeleton scaling). Output: `calibration` and `findings`.

Smoke test → commit.

- [ ] **Step 6: Extract `ReadyStage`**

Move the `AnalysisReport` + `Measurements` + `FallScrubber` + `TimelineRibbon` composition. Read-only display.

Smoke test → commit.

- [ ] **Step 7: Replace the old monolith**

`frontend/src/components/MovementAnalyzer.jsx` becomes:

```jsx
export { default } from '../features/movement-analyzer/MovementAnalyzerContainer'
```

Run: `wc -l frontend/src/features/movement-analyzer/**/*.jsx` — each file should be under 400 lines. Container under 80.

- [ ] **Step 8: Final smoke test**

Run a full analyzer session: upload a real video → process → calibrate → see findings → reset.

- [ ] **Step 9: Commit**

```bash
git add frontend/src/features/movement-analyzer/ frontend/src/components/MovementAnalyzer.jsx
git commit -m "refactor(analyzer): split 1.9kLOC MovementAnalyzer into Container + 4 stages"
```

---

## Task 7: Write the runbook

**Files:**
- Create: `docs/runbook/incidents.md`
- Create: `docs/runbook/openai_outage.md`
- Create: `docs/runbook/db_pool_exhaustion.md`
- Create: `docs/runbook/secret_rotation.md`
- Create: `docs/runbook/restore_from_backup.md`

- [ ] **Step 1: `incidents.md` — top-level playbook**

```markdown
# Incident Response

## When something is on fire

1. **Page the operator.** Currently a single-operator project — contact at COACH_EMAIL.
2. **Confirm scope.** Check:
   - https://coretriage.com (frontend up?)
   - https://api.coretriage.com/api/health (backend liveness)
   - https://api.coretriage.com/api/health/ready (backend readiness)
   - Sentry dashboard for spike in errors
   - Railway / Vercel deploy status pages
3. **Communicate.** If the outage is user-visible and lasts > 5 minutes, post to status (if you set one up) or pin a tweet.
4. **Mitigate first, root-cause after.** Rollback is the cheapest mitigation:
   - Frontend (Vercel): "Promote" the previous deployment in the Vercel UI.
   - Backend (Railway): "Rollback" the previous deployment in the Railway UI.
5. **Post-mortem.** For any incident > 30 minutes, write a 1-page post-mortem in `docs/runbook/postmortems/YYYY-MM-DD.md`.

## Common scenarios — see individual files

- AI chat is failing → [openai_outage.md](./openai_outage.md)
- 503s from `/api/health/ready`, DB-related → [db_pool_exhaustion.md](./db_pool_exhaustion.md)
- Secret leaked / suspected compromise → [secret_rotation.md](./secret_rotation.md)
- Need to restore from yesterday's snapshot → [restore_from_backup.md](./restore_from_backup.md)
```

- [ ] **Step 2: `openai_outage.md`**

```markdown
# OpenAI Outage

## Symptoms
- `/api/chat` returning 5xx
- Sentry events tagged `openai` or `RateLimitError` / `APIConnectionError`
- Users reporting "Chat unavailable"

## Mitigation
1. **Flip the kill switch.** In Railway, set `OPENAI_KILL_SWITCH=true`. Redeploy.
   Chat endpoints return 503 immediately, no calls hit OpenAI. Free up budget.
2. **Check status.** https://status.openai.com/
3. **Inspect quota.** https://platform.openai.com/usage — are we over our monthly budget?
4. **Per-user budget.** If a specific user is burning tokens, lower `OPENAI_DAILY_TOKEN_CAP`.

## Recovery
- When OpenAI status reports recovery, set `OPENAI_KILL_SWITCH=false` and redeploy.
- Verify with a single chat request, then announce.
```

- [ ] **Step 3: `db_pool_exhaustion.md`**

```markdown
# DB Connection Pool Exhaustion

## Symptoms
- `/api/health/ready` returns 503 with `db_error` like "connection pool exhausted"
- Slow response times across all DB-touching endpoints
- Backend logs show pending requests piling up

## Diagnose
```bash
psql $DATABASE_URL -c "SELECT state, count(*) FROM pg_stat_activity GROUP BY state;"
```
- Many `idle in transaction` → a code path is holding a connection without committing.
- Many `active` → real load; pool is undersized.

## Mitigation
1. **Bounce the service** (last resort, returns connections):
   - Railway: "Restart" the service.
2. **Raise the pool size.** In `db/connection.py`, change `_get_pool()`'s `maxconn=10` to `maxconn=20`. Deploy. Watch.
3. **Identify the slow query.** From the Sentry traces or `pg_stat_activity` `query` column.

## Long-term fix
- Move endpoint to `run_in_threadpool` (already done for chat/webhook/training_stats in Plan B Task 4).
- Add an index on the offending column.
```

- [ ] **Step 4: `secret_rotation.md`**

```markdown
# Secret Rotation

Rotate immediately if:
- The secret is suspected to have leaked (committed to git, posted in a screenshot, etc.).
- A team member with access has left.

## SECRET_KEY (JWT signing)

Effect of rotation: **every active session is invalidated.** Users must log in again.

1. Generate: `python -c "import secrets; print(secrets.token_urlsafe(64))"`
2. Set in Railway → Variables → `SECRET_KEY`.
3. Redeploy. Tokens issued with the old key fail with 401; the frontend already
   handles 401 by signing the user out.

## STRIPE_WEBHOOK_SECRET

1. In Stripe dashboard → Developers → Webhooks → your endpoint → "Roll secret."
2. Copy the new value into Railway → Variables → `STRIPE_WEBHOOK_SECRET`.
3. Redeploy.

## OPENAI_API_KEY

1. https://platform.openai.com/api-keys → Revoke old key.
2. Create new key. Copy into Railway → Variables → `OPENAI_API_KEY`.
3. Redeploy.

## RESEND_API_KEY

1. https://resend.com/api-keys → Revoke old → create new → set in Railway → redeploy.

## Database credentials (CORETRIAGE_DB_PASSWORD)

1. Railway dashboard → your Postgres → "Rotate password."
2. The `DATABASE_URL` env var auto-updates; redeploy the backend service.
```

- [ ] **Step 5: `restore_from_backup.md`**

```markdown
# Restore from Backup

## Backups we have
- Railway Postgres takes daily snapshots automatically. Retained for 7 days on
  the current plan. **Verify this in the Railway dashboard each quarter.**

## Before restoring
1. **Stop writes.** Set the backend to maintenance mode (or scale to 0 replicas).
2. **Communicate.** Post a "scheduled maintenance" notice.

## Restore procedure
1. Railway dashboard → Postgres → "Backups" tab.
2. Pick the snapshot.
3. Click "Restore" → creates a new database instance from the snapshot.
4. Point the backend at the restored instance: update `DATABASE_URL`.
5. Run `alembic upgrade head` against the restored DB (it should already be at
   head if the snapshot is recent).
6. Hit `/api/health/ready` — must return 200.
7. Manual smoke test: sign in as a known user, fetch session history.
8. Resume writes.

## Drill (do this once a quarter)
- Restore the latest snapshot to a *staging* DB.
- Run the E2E test suite against it.
- File any data integrity issues.
```

- [ ] **Step 6: Commit**

```bash
git add docs/runbook/
git commit -m "docs(runbook): incident response, OpenAI outage, pool exhaustion, secrets, restore"
```

---

## Task 8: Load test baseline

**Files:**
- Create: `loadtest/locustfile.py`
- Modify: `requirements-dev.txt`

- [ ] **Step 1: Install locust**

Add to `requirements-dev.txt`:

```
locust==2.31.5
```

- [ ] **Step 2: Write a representative scenario**

`loadtest/locustfile.py`:

```python
"""Baseline load test. Models a 'browsing' user: signs in, fetches stats,
hits triage twice, fetches session history. Chat is excluded — paid feature
and we don't want to burn budget during load tests."""
from __future__ import annotations
import random
import uuid

from locust import HttpUser, task, between


PASSWORD = "LoadTest123!"


class BrowsingUser(HttpUser):
    wait_time = between(1, 3)

    def on_start(self):
        email = f"lt-{uuid.uuid4().hex[:10]}@example.test"
        self.client.post("/api/auth/register", json={
            "email": email, "password": PASSWORD, "honeypot": "",
        })
        r = self.client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
        if r.status_code != 200:
            self.environment.runner.quit()
            return
        self.token = r.json()["token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}

    @task(3)
    def health(self):
        self.client.get("/api/health/ready")

    @task(2)
    def stats(self):
        self.client.get("/api/training/stats", headers=self.headers, name="/api/training/stats")

    @task(2)
    def triage(self):
        payload = {
            "injury_area": random.choice(["finger", "shoulder", "elbow"]),
            "pain_level": random.randint(1, 8),
            "pain_type": random.choice(["sharp", "dull", "achy"]),
            "onset": random.choice(["sudden", "gradual"]),
            "qualifiers": [],
        }
        self.client.post("/api/triage", json=payload, headers=self.headers)

    @task(1)
    def sessions(self):
        self.client.get("/api/sessions?limit=20", headers=self.headers, name="/api/sessions")

    def on_stop(self):
        # Be a good citizen — delete the test user
        self.client.request("DELETE", "/api/auth/account",
                            headers=self.headers, json={"password": PASSWORD})
```

- [ ] **Step 3: Run against staging**

Run: `locust -f loadtest/locustfile.py -H https://staging-api.coretriage.com -u 100 -r 10 --run-time 5m --headless`

Read the report:
- p95 latency per endpoint
- error rate
- requests/sec

Document the baseline in `docs/runbook/load-baseline.md`:

```markdown
# Load Baseline (2026-MM-DD)

100 concurrent users, 5-min run, staging.

| Endpoint | p50 | p95 | error % |
|---|---|---|---|
| GET /api/health/ready | ... | ... | ... |
| POST /api/triage | ... | ... | ... |
| GET /api/training/stats | ... | ... | ... |
| GET /api/sessions | ... | ... | ... |
```

Identify the slowest endpoint. That's your next perf target.

- [ ] **Step 4: Size the pool from the data**

If max concurrent active DB connections seen in `pg_stat_activity` during the run was, say, 14, set `maxconn=24` (≈ 1.5x peak) and re-run. Don't guess.

- [ ] **Step 5: Commit**

```bash
git add loadtest/ requirements-dev.txt docs/runbook/load-baseline.md
git commit -m "test(load): locust baseline; document p95s and size pool accordingly"
```

---

## Task 9: Backup-restore drill

**Files:**
- Modify: `docs/runbook/restore_from_backup.md` (add the drill result)

- [ ] **Step 1: Pick a snapshot**

In Railway, find a daily snapshot from yesterday (or today).

- [ ] **Step 2: Restore to a fresh DB**

Follow the steps in `restore_from_backup.md` against a *new* DB instance (not production). Point a *staging* backend at it.

- [ ] **Step 3: Run E2E against the restored DB**

Run: `E2E_API_URL=<staging-api> npx playwright test` from `e2e/`.

Expected: PASS.

- [ ] **Step 4: Document the drill**

Append to `restore_from_backup.md`:

```markdown
## Last drill result

| Date | Snapshot age | Restored in | E2E result | Notes |
|---|---|---|---|---|
| 2026-MM-DD | 8h | 7 min | PASS | First drill — baseline |
```

- [ ] **Step 5: Tear down the staging DB**

Delete the temporary DB instance to avoid lingering cost.

- [ ] **Step 6: Commit**

```bash
git add docs/runbook/restore_from_backup.md
git commit -m "docs(runbook): record first backup-restore drill result"
```

---

## Task 10: Optional — clean up dead/orphaned code

**Files:**
- Various

This is *only* if you have time. None of these are launch blockers.

- [ ] **Step 1: Find orphans**

Run: `grep -rL "import.*from.*<module-name>" frontend/src --include="*.jsx" --include="*.js"` for any component you suspect.

For Python, run: `python -c "import ast; ..." ` or use `vulture`:

```bash
pip install vulture==2.13
vulture src/ main.py database.py --min-confidence 80
```

- [ ] **Step 2: Delete with confidence only**

For each candidate, before deleting:
- Search the entire repo for any string reference (e.g. dynamic imports, route paths).
- If certain it's unused, delete and run tests.

- [ ] **Step 3: One commit per cleanup**

```bash
git rm <files>
git commit -m "chore: remove dead <thing>"
```

---

## Self-Review Checklist

- [x] **Spec coverage (Week-3 items from audit):**
  - "main.py 1,705 lines" → Task 3
  - "database.py 2,276 lines" → Task 2
  - "bucket_content.py 2,423 lines" → Task 1
  - "MovementAnalyzer 1,887 lines" → Tasks 4, 6
  - "MediaPipe 46MB precached" → Task 5
  - "No runbook" → Task 7
  - "No load test / pool sizing from data" → Task 8
  - "Backups untested" → Task 9

- [x] **Items consciously left for later:**
  - `triage.py` (1,647) and `coach.py` (1,210) splits — *if* Tasks 2, 3 land cleanly and we still have time, split these by region/feature; otherwise schedule for Week 4.
  - Token-refresh JWT mechanism — explicit decision: 24h tokens are fine for v1, revisit if users complain.
  - HttpOnly-cookie auth migration — would touch every fetch; cost > benefit at current scale.

- [x] **Placeholder scan:** all steps name files and show concrete code or commands. The "drill result" template in Task 9 is intentionally a template — filling it in IS the deliverable.

- [x] **Type consistency:**
  - `useAnalyzerState` returns the same set of actions used in `MovementAnalyzerContainer`.
  - Router prefixes match the URLs in `frontend/src/api.js`: `/api/auth/...`, `/api/sessions/...`, etc.
  - Locust `BrowsingUser` payloads match the real `IntakeRequest` model (see `main.py:363`).

---

## Definition of Done for Week 3

- `main.py` < 200 lines; `database.py` is a re-export shim < 25 lines.
- Every endpoint lives in a `routes/<domain>.py` file < 400 lines.
- Every DB helper lives in `db/<domain>.py` < 500 lines.
- `src/bucket_content.py` < 25 lines; the data is in `assets/buckets.yaml`.
- MovementAnalyzer is split: Container < 80 lines, each stage < 400 lines.
- MediaPipe `.task` files are not in the PWA precache; first analyzer mount fetches them on demand.
- `docs/runbook/` contains 5 specific playbooks.
- Load baseline is documented; DB pool is sized from observed peak (not the original `maxconn=10`).
- One real backup-restore drill is recorded.

After Week 3, the codebase reads like one a senior engineer would inherit without flinching. It's still not perfect — JWT-in-localStorage and the `triage.py` / `coach.py` sizes remain — but the things that would have hurt you in month 1 of public use are addressed.
