# Settings Page + Auth Pages Polish — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a dedicated `/settings` route with 8 sections in a premium on-brand layout, and rewrite the auth pages onto the CT visual system.

**Architecture:** Settings lives on a new lazy route. AccountMenu becomes a slim quick-actions popover that links there. Eight section components compose the page (`ProfileHero`, `ClimbingProfileSection`, `SubscriptionSection`, `SecuritySection`, `PrivacySection`, `DataSection`, `AboutSection`, `DangerZoneSection`). A shared `AuthShell` wraps both auth pages. Reuses every existing API helper; one new client-side wrapper (`setLeaderboardPrivate`) is added to mirror an endpoint that already exists on the backend.

**Tech Stack:** React 18, Vite, react-router-dom v7, framer-motion (already used in app), Tailwind with project's existing `ct-*` color tokens, lucide-react icons, vitest.

**Visual reference:** the approved mockups live at `.superpowers/brainstorm/20170-1780203999/content/settings-v2.html` and `auth-v1.html`. Each section task references these for the visual treatment to match. **Translate the mockup's raw CSS into Tailwind classes against the existing `ct-*` tokens** — don't hand-roll separate CSS files. Inline `style={{ background: ... }}` is acceptable for radial gradients and other things Tailwind can't express cleanly.

**Tailwind token reference (from `frontend/tailwind.config.js`):**
- Backgrounds: `bg-ct-forest` (#1c2520), `bg-ct-forest-deep` (#243530), `bg-ct-forest-soft` (#1f2924)
- Text: `text-ct-cream` (#f0f5ed), `text-ct-cream-soft`, `text-ct-moss` (#95a698)
- Borders: `border-ct-hairline`, `border-ct-rim`
- Accent: `text-ct-terracotta`, `bg-ct-terracotta`, `bg-ct-terra-tint`
- Use `text-ct-cream/60` / `text-ct-cream/50` etc. for the various transparencies the mockup uses.
- Teal/moss-glow accents shown in the mockup as `#3FD8A4` / `#7dd3c0` map to the project's `text-accent` (`#14b8a6`). Close enough; use `text-accent` / `bg-accent/10`.

---

## File Structure

**Create:**
- `frontend/src/components/auth/AuthShell.jsx`
- `frontend/src/components/settings/SettingsPage.jsx`
- `frontend/src/components/settings/SettingsSidebar.jsx`
- `frontend/src/components/settings/SettingsSection.jsx`
- `frontend/src/components/settings/sections/ProfileHero.jsx`
- `frontend/src/components/settings/sections/ClimbingProfileSection.jsx`
- `frontend/src/components/settings/sections/EditClimbingProfileModal.jsx`
- `frontend/src/components/settings/sections/SubscriptionSection.jsx`
- `frontend/src/components/settings/sections/SecuritySection.jsx`
- `frontend/src/components/settings/sections/PrivacySection.jsx`
- `frontend/src/components/settings/sections/DataSection.jsx`
- `frontend/src/components/settings/sections/AboutSection.jsx`
- `frontend/src/components/settings/sections/DangerZoneSection.jsx`
- `frontend/src/lib/__tests__/settings.test.jsx` — smoke tests
- `frontend/src/lib/__tests__/authShell.test.jsx` — smoke tests

**Modify:**
- `frontend/src/api.js` — add `setLeaderboardPrivate`.
- `frontend/src/App.jsx` — add lazy `SettingsPage` route.
- `frontend/src/components/AccountMenu.jsx` — slim down; add `Settings` link; remove `DeleteAccountSection` import + render.
- `frontend/src/components/auth/ForgotPasswordPage.jsx` — rewrite onto `AuthShell`; read `?email=` param.
- `frontend/src/components/auth/ResetPasswordPage.jsx` — rewrite onto `AuthShell`.

**Delete:**
- `frontend/src/components/settings/DeleteAccountSection.jsx` — logic moves into `DangerZoneSection.jsx`.

---

## Task 1: Add `setLeaderboardPrivate` API wrapper

**Files:**
- Modify: `frontend/src/api.js`

Backend already exposes `PATCH /api/auth/me/leaderboard-private` (confirmed at `main.py:1569`). We just need the client wrapper.

- [ ] **Step 1: Read the existing API file for the conventional pattern**

Run: `grep -n "setDisplayName\|setAvatar" frontend/src/api.js`

Expected output shows `setDisplayName` at ~line 107 and `setAvatar` at ~line 108. New helpers go nearby.

- [ ] **Step 2: Add the wrapper**

In `frontend/src/api.js`, near `setAvatar` (around line 108), add:

```js
// Privacy — toggle leaderboard visibility.
// Backend persists via PATCH /api/auth/me/leaderboard-private.
export const setLeaderboardPrivate = (isPrivate) =>
  request('PATCH', '/api/auth/me/leaderboard-private', { private: isPrivate })
```

- [ ] **Step 3: Verify the build**

Run: `cd frontend && npm run build 2>&1 | tail -5`

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/api.js
git commit -m "feat(api): add setLeaderboardPrivate client wrapper"
```

---

## Task 2: AuthShell

**Files:**
- Create: `frontend/src/components/auth/AuthShell.jsx`

This is the shared dark-themed wrapper used by both auth pages. Visual reference: `.superpowers/brainstorm/20170-1780203999/content/auth-v1.html` (the outer card with logo + atmospheric background).

- [ ] **Step 1: Create `AuthShell.jsx`**

```jsx
import { motion } from 'framer-motion'
import Logo from '../Logo'

/**
 * Shared wrapper for /forgot-password and /reset-password.
 *
 * Renders a full-viewport dark stage with a soft atmospheric gradient and a
 * centered card. The card holds the CT brand row up top; consumers pass their
 * eyebrow / title / subtitle / form via props or children.
 *
 * Props:
 *   - eyebrow: small uppercase label above the title (e.g. "ACCOUNT RECOVERY")
 *   - title:   JSX or string. Pass <span className="bg-clip-text ...">word</span>
 *              children for the gradient-accented word.
 *   - subtitle: secondary copy under the title
 *   - children: the form (or success-state content)
 *   - helper:  optional footer slot (e.g. "Back to sign in" link)
 */
export default function AuthShell({ eyebrow, title, subtitle, children, helper }) {
  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10 bg-ct-forest"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 800px 500px at 12% 10%, rgba(20,184,166,0.10), transparent 60%), " +
          "radial-gradient(ellipse 700px 500px at 88% 90%, rgba(217,119,87,0.10), transparent 60%)",
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
        className="relative w-full max-w-md bg-ct-forest-deep border border-ct-rim rounded-3xl p-8 sm:p-9 shadow-2xl backdrop-blur"
        style={{ boxShadow: '0 20px 60px -20px rgba(0,0,0,0.7)' }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-3xl"
          style={{
            backgroundImage:
              'radial-gradient(circle 200px at 50% 0%, rgba(217,119,87,0.10), transparent 70%)',
          }}
        />

        {/* Brand row */}
        <div className="relative flex items-center gap-2.5 mb-7">
          <Logo size={28} dark />
          <span
            className="font-extrabold text-[15px] tracking-tight"
            style={{
              backgroundImage: 'linear-gradient(90deg, #14b8a6, #d97757)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            CoreTriage
          </span>
        </div>

        <div className="relative">
          {eyebrow && (
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-ct-cream/30 mb-2">
              {eyebrow}
            </div>
          )}
          {title && (
            <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ct-cream mb-2">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="text-sm text-ct-cream/70 leading-relaxed mb-6">{subtitle}</p>
          )}

          {children}

          {helper && <div className="text-center mt-5 text-sm text-ct-cream/50">{helper}</div>}
        </div>
      </motion.div>
    </div>
  )
}
```

- [ ] **Step 2: Verify the build**

Run: `cd frontend && npm run build 2>&1 | tail -5`

Expected: PASS (component is not rendered anywhere yet, but Vite should still build).

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/auth/AuthShell.jsx
git commit -m "feat(auth): add AuthShell shared dark-themed wrapper"
```

---

## Task 3: Rewrite ForgotPasswordPage onto AuthShell + read `?email=`

**Files:**
- Modify: `frontend/src/components/auth/ForgotPasswordPage.jsx`

- [ ] **Step 1: Replace the file**

Overwrite `frontend/src/components/auth/ForgotPasswordPage.jsx` with:

```jsx
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Info, AlertTriangle, ExternalLink, Mail } from 'lucide-react'
import { motion } from 'framer-motion'
import AuthShell from './AuthShell'
import { forgotPassword } from '../../api'

export default function ForgotPasswordPage() {
  const [params] = useSearchParams()
  const initialEmail = params.get('email') ?? ''
  const [email, setEmail] = useState(initialEmail)
  const [submittedTo, setSubmittedTo] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function onSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const trimmed = email.trim()
      await forgotPassword(trimmed)
      setSubmittedTo(trimmed)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Success state ----------------------------------------------------------
  if (submittedTo) {
    const isGmail = /@gmail\.com$/i.test(submittedTo)
    return (
      <AuthShell
        eyebrow="ACCOUNT RECOVERY"
        title="Check your inbox"
        subtitle="If an account exists for that address, a reset link is on its way. It'll arrive within a minute and expires in 60."
        helper={
          <span>
            Back to <Link to="/" className="text-ct-terracotta font-semibold border-b border-transparent hover:border-ct-terracotta">sign in</Link>
          </span>
        }
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
          className="mx-auto mb-5 flex items-center justify-center w-16 h-16 rounded-2xl border border-accent/30 text-accent relative"
          style={{
            background: 'radial-gradient(circle, rgba(20,184,166,0.12), rgba(20,184,166,0.02))',
            boxShadow: '0 0 32px -8px rgba(20,184,166,0.4)',
          }}
        >
          <Mail size={28} strokeWidth={2.5} />
          <span
            aria-hidden
            className="absolute -inset-2 rounded-3xl border border-accent/15 animate-pulse-slow"
          />
        </motion.div>

        <div className="mx-auto mb-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/30 border border-ct-hairline text-sm font-semibold text-ct-cream w-fit">
          <Mail size={13} className="opacity-70" />
          <span>{submittedTo}</span>
        </div>

        {isGmail && (
          <a
            href="https://mail.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black/30 border border-ct-hairline text-ct-cream font-semibold text-sm hover:border-ct-terracotta/40 transition-colors"
          >
            Open Gmail
            <ExternalLink size={14} />
          </a>
        )}

        <div className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-black/25 border border-ct-hairline">
          <span className="flex-shrink-0 w-6 h-6 rounded-md bg-accent3/15 text-accent3 inline-flex items-center justify-center">
            <AlertTriangle size={13} />
          </span>
          <div className="text-xs text-ct-cream/70 leading-relaxed">
            Didn't see it? Check your spam folder, or{' '}
            <button
              type="button"
              onClick={() => setSubmittedTo(null)}
              className="text-ct-terracotta font-semibold hover:underline"
            >
              try a different email
            </button>
            .
          </div>
        </div>
      </AuthShell>
    )
  }

  // Form state -------------------------------------------------------------
  return (
    <AuthShell
      eyebrow="ACCOUNT RECOVERY"
      title={
        <>
          Forgot your{' '}
          <span
            style={{
              backgroundImage: 'linear-gradient(90deg, #d97757, #f0a875)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            password
          </span>
          ?
        </>
      }
      subtitle="No worries. Enter the email tied to your account and we'll send a link to set a new one."
      helper={
        <span>
          Remembered it? <Link to="/" className="text-ct-terracotta font-semibold border-b border-transparent hover:border-ct-terracotta">Back to sign in</Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="fp-email" className="block text-[10px] font-bold uppercase tracking-[0.12em] text-ct-moss mb-2">
            Email address
          </label>
          <input
            id="fp-email"
            type="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full bg-black/30 border border-ct-hairline rounded-xl px-3.5 py-3 text-sm text-ct-cream placeholder:text-ct-cream/30 focus:border-ct-terracotta/50 focus:bg-black/40 focus:outline-none focus:ring-[3px] focus:ring-ct-terracotta/10 transition-colors"
          />
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-ct-cream font-bold text-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          style={{
            backgroundImage: 'linear-gradient(135deg, #d97757, #f0a875)',
            boxShadow: '0 8px 24px -8px rgba(217,119,87,0.5)',
          }}
        >
          {busy ? 'Sending…' : (
            <>
              Send reset link
              <ArrowRight size={14} strokeWidth={2.5} />
            </>
          )}
        </button>

        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-black/25 border border-ct-hairline">
          <span className="flex-shrink-0 w-6 h-6 rounded-md bg-accent/12 text-accent inline-flex items-center justify-center">
            <Info size={13} />
          </span>
          <div className="text-xs text-ct-cream/70 leading-relaxed">
            Reset links expire in 60 minutes. They work once.
          </div>
        </div>
      </form>
    </AuthShell>
  )
}
```

- [ ] **Step 2: Build verification**

Run: `cd frontend && npm run build 2>&1 | tail -5`

Expected: PASS.

- [ ] **Step 3: Manual smoke (optional but recommended)**

Run: `cd frontend && npm run dev` and open `http://localhost:5173/forgot-password?email=test@gmail.com`. Confirm:
- The card renders with the dark gradient background
- The email input is pre-filled with `test@gmail.com`
- The page submits and shows the "Check your inbox" success state with the email pill
- The Gmail-domain triggers the "Open Gmail" button

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/auth/ForgotPasswordPage.jsx
git commit -m "feat(auth): rewrite ForgotPasswordPage on AuthShell; pre-fill from ?email="
```

---

## Task 4: Rewrite ResetPasswordPage onto AuthShell

**Files:**
- Modify: `frontend/src/components/auth/ResetPasswordPage.jsx`

- [ ] **Step 1: Replace the file**

```jsx
import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import AuthShell from './AuthShell'
import { resetPassword } from '../../api'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  // Token-missing branch -----------------------------------------------------
  if (!token) {
    return (
      <AuthShell
        eyebrow="RESET PASSWORD"
        title="Invalid reset link"
        subtitle="This link is missing a token. Request a new one."
        helper={
          <Link to="/forgot-password" className="text-ct-terracotta font-semibold border-b border-transparent hover:border-ct-terracotta">
            Request a new link
          </Link>
        }
      >
        <div />
      </AuthShell>
    )
  }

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

  return (
    <AuthShell
      eyebrow="RESET PASSWORD"
      title={
        <>
          Set a new{' '}
          <span
            style={{
              backgroundImage: 'linear-gradient(90deg, #d97757, #f0a875)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            password
          </span>
        </>
      }
      subtitle="At least 8 characters, with a number and a symbol."
      helper={
        <span>
          Back to <Link to="/" className="text-ct-terracotta font-semibold border-b border-transparent hover:border-ct-terracotta">sign in</Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="rp-pw" className="block text-[10px] font-bold uppercase tracking-[0.12em] text-ct-moss mb-2">
            New password
          </label>
          <input
            id="rp-pw"
            type="password"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full bg-black/30 border border-ct-hairline rounded-xl px-3.5 py-3 text-sm text-ct-cream placeholder:text-ct-cream/30 focus:border-ct-terracotta/50 focus:bg-black/40 focus:outline-none focus:ring-[3px] focus:ring-ct-terracotta/10 transition-colors"
          />
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-ct-cream font-bold text-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          style={{
            backgroundImage: 'linear-gradient(135deg, #d97757, #f0a875)',
            boxShadow: '0 8px 24px -8px rgba(217,119,87,0.5)',
          }}
        >
          {busy ? 'Updating…' : (
            <>
              Set new password
              <ArrowRight size={14} strokeWidth={2.5} />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  )
}
```

- [ ] **Step 2: Build**

Run: `cd frontend && npm run build 2>&1 | tail -5`

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/auth/ResetPasswordPage.jsx
git commit -m "feat(auth): rewrite ResetPasswordPage on AuthShell"
```

---

## Task 5: SettingsPage scaffold + route + sidebar

**Files:**
- Create: `frontend/src/components/settings/SettingsPage.jsx`
- Create: `frontend/src/components/settings/SettingsSidebar.jsx`
- Create: `frontend/src/components/settings/SettingsSection.jsx`
- Modify: `frontend/src/App.jsx` (add lazy route)

Set up the skeleton with section placeholders. Each section is wired but contains a `coming-in-task-N` stub. Subsequent tasks fill them in.

- [ ] **Step 1: Create `SettingsSection.jsx`**

```jsx
/**
 * Reusable section card. Used by every settings section except the hero (which
 * has its own layout) and the danger zone (which has a warmer treatment).
 *
 * Props:
 *   - id:    HTML id for in-page anchor links (e.g. "climbing").
 *   - icon:  lucide icon component.
 *   - title: section heading.
 *   - sub:   small description under the title.
 *   - children: section body.
 *   - tone:  'default' | 'danger'.  Danger renders a red-tinted treatment.
 */
export default function SettingsSection({ id, icon: Icon, title, sub, children, tone = 'default' }) {
  const isDanger = tone === 'danger'
  return (
    <section
      id={id}
      className={
        isDanger
          ? 'relative overflow-hidden rounded-2xl border border-red-500/25 p-6 mt-6'
          : 'rounded-2xl border border-ct-hairline bg-ct-forest-deep p-6 mb-4'
      }
      style={
        isDanger
          ? { backgroundImage: 'linear-gradient(180deg, rgba(244,114,114,0.04), rgba(244,114,114,0.01))' }
          : undefined
      }
    >
      {isDanger && (
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none opacity-[0.08]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, transparent, transparent 14px, rgba(244,114,114,0.55) 14px, rgba(244,114,114,0.55) 16px)',
          }}
        />
      )}
      <div className="relative flex items-start gap-3 mb-5">
        <span
          className={
            isDanger
              ? 'flex-shrink-0 w-9 h-9 rounded-xl bg-red-500/10 text-red-400 border border-red-500/30 inline-flex items-center justify-center'
              : 'flex-shrink-0 w-9 h-9 rounded-xl text-ct-terracotta border border-ct-terracotta/20 inline-flex items-center justify-center'
          }
          style={
            isDanger
              ? undefined
              : { backgroundImage: 'linear-gradient(135deg, rgba(217,119,87,0.14), rgba(217,119,87,0.04))' }
          }
        >
          {Icon ? <Icon size={18} /> : null}
        </span>
        <div>
          <h3 className={isDanger ? 'text-red-400 font-bold text-[17px] tracking-tight m-0' : 'text-ct-cream font-bold text-[17px] tracking-tight m-0'}>
            {title}
          </h3>
          {sub && (
            <div className={isDanger ? 'text-red-400/65 text-xs mt-1' : 'text-ct-cream/50 text-xs mt-1'}>
              {sub}
            </div>
          )}
        </div>
      </div>
      <div className="relative">{children}</div>
    </section>
  )
}
```

- [ ] **Step 2: Create `SettingsSidebar.jsx`**

```jsx
import { User, Mountain, CreditCard, Lock, Eye, Database, Info, AlertTriangle } from 'lucide-react'

const ITEMS = [
  { id: 'profile',      label: 'Profile',     icon: User },
  { id: 'climbing',     label: 'Climbing',    icon: Mountain },
  { id: 'subscription', label: 'Plan',        icon: CreditCard },
  { id: 'security',     label: 'Security',    icon: Lock },
  { id: 'privacy',      label: 'Visibility',  icon: Eye },
  { id: 'data',         label: 'Data',        icon: Database },
  { id: 'about',        label: 'About',       icon: Info },
  { id: 'danger',       label: 'Danger zone', icon: AlertTriangle, danger: true },
]

/**
 * Sticky left-rail nav. Hidden on mobile (<= 920px). Click → smooth-scroll to
 * the matching section. `active` is controlled by the SettingsPage's scroll-spy.
 */
export default function SettingsSidebar({ active }) {
  return (
    <aside className="hidden lg:block sticky top-[78px] self-start">
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-ct-cream/30 mb-3 px-3">
        Settings
      </div>
      <nav aria-label="Settings sections" className="flex flex-col">
        {ITEMS.map(({ id, label, icon: Icon, danger }) => {
          const isActive = active === id
          return (
            <a
              key={id}
              href={`#${id}`}
              className={
                'relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ' +
                (isActive
                  ? 'bg-ct-terra-tint text-ct-terracotta font-semibold'
                  : danger
                    ? 'text-red-400/55 hover:text-red-400 hover:bg-red-500/5'
                    : 'text-ct-cream/50 hover:text-ct-cream hover:bg-ct-cream/[0.03]')
              }
            >
              {isActive && (
                <span aria-hidden className="absolute left-0 top-2 bottom-2 w-[3px] rounded bg-ct-terracotta" />
              )}
              <Icon size={15} className="flex-shrink-0 opacity-80" />
              {label}
            </a>
          )
        })}
      </nav>
    </aside>
  )
}
```

- [ ] **Step 3: Create `SettingsPage.jsx` (skeleton with section placeholders)**

```jsx
import { useEffect, useState } from 'react'
import SettingsSidebar from './SettingsSidebar'
// Sections — these will be implemented in tasks 6–13.
import ProfileHero from './sections/ProfileHero'
import ClimbingProfileSection from './sections/ClimbingProfileSection'
import SubscriptionSection from './sections/SubscriptionSection'
import SecuritySection from './sections/SecuritySection'
import PrivacySection from './sections/PrivacySection'
import DataSection from './sections/DataSection'
import AboutSection from './sections/AboutSection'
import DangerZoneSection from './sections/DangerZoneSection'

const SECTION_IDS = [
  'profile', 'climbing', 'subscription', 'security', 'privacy', 'data', 'about', 'danger',
]

/**
 * Settings page route.
 *
 * Props (passed by App.jsx, mirroring how AccountMenu receives them):
 *   - user:         current user object from /api/auth/me
 *   - onUserChange: setter so sections can refresh the cached user
 *   - onLogout:     called by DangerZoneSection after a successful delete
 *   - onToast:      surface error/success toasts (matches AccountMenu's prop)
 *   - onUpgradeClick: open the Upgrade modal (passed through to SubscriptionSection
 *                    for the upgrade CTA when needed)
 */
export default function SettingsPage({ user, onUserChange, onLogout, onToast, onUpgradeClick }) {
  const [active, setActive] = useState('profile')

  // Scroll-spy: mark the section closest to the viewport top as active.
  useEffect(() => {
    function onScroll() {
      const offsets = SECTION_IDS.map((id) => {
        const el = document.getElementById(id)
        if (!el) return { id, top: Infinity }
        const top = el.getBoundingClientRect().top
        return { id, top }
      })
      // The "active" section is the last one whose top has crossed 120px from the viewport.
      const passed = offsets.filter((o) => o.top <= 120)
      const next = passed.length ? passed[passed.length - 1].id : 'profile'
      setActive(next)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div
      className="relative"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 1200px 600px at 20% -10%, rgba(20,184,166,0.05), transparent 60%), ' +
          'radial-gradient(ellipse 1000px 500px at 90% 10%, rgba(217,119,87,0.04), transparent 60%)',
      }}
    >
      <div className="relative z-[1] max-w-[1140px] mx-auto grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-9 px-5 lg:px-7 pt-7 pb-20">
        <SettingsSidebar active={active} />

        <main className="min-w-0">
          <div className="mb-7">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-ct-cream/30 mb-2">
              Settings
            </div>
            <h1 className="text-[34px] font-extrabold tracking-tight leading-[1.05] text-ct-cream m-0">
              Make it{' '}
              <span
                style={{
                  backgroundImage: 'linear-gradient(90deg, #d97757, #f0a875)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                yours
              </span>
              .
            </h1>
            <p className="text-ct-cream/70 mt-2 text-sm max-w-[560px]">
              Profile, climbing style, subscription, and privacy — all in one place.
            </p>
          </div>

          <ProfileHero user={user} onUserChange={onUserChange} onToast={onToast} />
          <ClimbingProfileSection user={user} onUserChange={onUserChange} onToast={onToast} />
          <SubscriptionSection user={user} onUpgradeClick={onUpgradeClick} onToast={onToast} />
          <SecuritySection user={user} onToast={onToast} />
          <PrivacySection user={user} onUserChange={onUserChange} onToast={onToast} />
          <DataSection user={user} />
          <AboutSection />
          <DangerZoneSection onDeleted={onLogout} onToast={onToast} />
        </main>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Stub each section file**

Create EACH of these files now with a one-line placeholder so the build works. Subsequent tasks replace them.

For each of the 8 sections — `ProfileHero.jsx`, `ClimbingProfileSection.jsx`, `SubscriptionSection.jsx`, `SecuritySection.jsx`, `PrivacySection.jsx`, `DataSection.jsx`, `AboutSection.jsx`, `DangerZoneSection.jsx` — write a stub at `frontend/src/components/settings/sections/<name>.jsx`:

```jsx
// Stub — implemented in plan task N. See docs/superpowers/plans/2026-05-31-settings-page-and-auth-polish.md
export default function StubSection() {
  return <div style={{ display: 'none' }} />
}
```

(Replace `StubSection` with the correct name in each file: `ProfileHero`, `ClimbingProfileSection`, etc.)

- [ ] **Step 5: Add the lazy route to `App.jsx`**

In `frontend/src/App.jsx`, near the other `lazy(() => import(...))` imports (around lines 36–45), add:

```js
const SettingsPage = lazy(() => import('./components/settings/SettingsPage'))
```

Inside `<Routes>` (around line 891 where the main authenticated routes are), add the new route alongside the others — for example, after the `<Route path="/progress" ... />` line:

```jsx
<Route path="/settings" element={<SettingsPage user={user} onUserChange={setUser} onLogout={handleLogout} onToast={addToast} onUpgradeClick={() => setShowUpgrade(true)} />} />
```

Note: the prop names (`handleLogout`, `addToast`, `setShowUpgrade`, `setUser`) follow the existing patterns in `App.jsx`. Search for `onLogout=` in App.jsx — pick whichever handler the existing AccountMenu render uses and pass the same one.

- [ ] **Step 6: Verify build**

Run: `cd frontend && npm run build 2>&1 | tail -5`

Expected: PASS.

- [ ] **Step 7: Smoke test the empty page**

Run: `cd frontend && npm run dev` → navigate to `/settings` (sign in first). The page should render: top bar + bottom nav, settings sidebar, header with "Make it yours.", and 8 empty section areas. Sidebar scroll-spy should mostly highlight "Profile" since sections are empty.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/components/settings/ frontend/src/App.jsx
git commit -m "feat(settings): scaffold /settings route with sidebar + section stubs"
```

---

## Task 6: ProfileHero

**Files:**
- Modify: `frontend/src/components/settings/sections/ProfileHero.jsx`

This is the hero card. Reference the v2 mockup's `.hero` section. Includes: 96px avatar, name + tier badge, email + verified, 4-stat strip, inline editors for display name / height / ape index.

- [ ] **Step 1: Implement the component**

```jsx
import { useEffect, useState } from 'react'
import { Pencil, Mail, CheckCircle2, Loader2 } from 'lucide-react'
import AvatarChip from '../../AvatarChip'
import AvatarPickerModal from '../../AvatarPickerModal'
import {
  setDisplayName as apiSetDisplayName,
  saveBodyMeasurements,
  getProfile,
  getTrainingStats,
  resendVerification,
} from '../../../api'

const NAME_RE = /^[A-Za-z0-9_-]{3,20}$/

// Tier badge styling (same palette as AccountMenu's STATE_BADGES).
const TIER_BADGE = {
  active:   { bg: 'rgba(125,211,192,0.15)', border: 'rgba(125,211,192,0.35)', text: '#7dd3c0', label: 'Subscribed' },
  trial:    { bg: 'rgba(125,211,192,0.12)', border: 'rgba(125,211,192,0.30)', text: '#7dd3c0', label: 'Trial' },
  expired:  { bg: 'rgba(244,114,114,0.10)', border: 'rgba(244,114,114,0.30)', text: '#f47272', label: 'Trial ended' },
  coaching: { bg: 'rgba(247,187,81,0.15)',  border: 'rgba(247,187,81,0.35)',  text: '#f7bb51', label: 'Coaching' },
  coach:    { bg: 'rgba(247,187,81,0.15)',  border: 'rgba(247,187,81,0.35)',  text: '#f7bb51', label: 'Coach' },
}

function tierFor(user) {
  if (user?.is_coach) return TIER_BADGE.coach
  const state = user?.subscription_state?.state
  return state ? TIER_BADGE[state] : null
}

export default function ProfileHero({ user, onUserChange, onToast }) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [profile, setProfile] = useState(null)
  const [stats, setStats] = useState(null)
  const [resendBusy, setResendBusy] = useState(false)

  useEffect(() => {
    let alive = true
    Promise.allSettled([getProfile(), getTrainingStats()]).then(([p, s]) => {
      if (!alive) return
      if (p.status === 'fulfilled') setProfile(p.value)
      if (s.status === 'fulfilled') setStats(s.value)
    })
    return () => { alive = false }
  }, [user?.id])

  const tier = tierFor(user)
  const avatarName = user?.display_name || user?.email || 'You'
  const sessionsCount = stats?.all?.sessions ?? 0
  const streakDays = stats?.streak_days ?? 0
  const currentGrade =
    profile?.primary_discipline === 'route'
      ? (profile?.max_grade_route || '—')
      : (profile?.max_grade_boulder || '—')
  const goalGrade = profile?.goal_grade || '—'

  async function handleResend() {
    if (resendBusy) return
    setResendBusy(true)
    try {
      await resendVerification()
      onToast?.({ kind: 'success', message: 'Verification email sent. Check your inbox.' })
    } catch (err) {
      onToast?.({ kind: 'error', message: err.message || 'Could not resend verification.' })
    } finally {
      setResendBusy(false)
    }
  }

  return (
    <>
      <section
        id="profile"
        className="relative overflow-hidden rounded-[22px] border border-ct-rim p-7 mb-4"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 600px 300px at 20% 0%, rgba(20,184,166,0.10), transparent 65%), ' +
            'radial-gradient(ellipse 500px 400px at 100% 100%, rgba(217,119,87,0.10), transparent 60%), ' +
            'linear-gradient(180deg, #2a3534, #1c2322)',
        }}
      >
        <div className="relative flex gap-5 items-center">
          <button
            onClick={() => setPickerOpen(true)}
            className="relative group flex-shrink-0"
            aria-label="Edit avatar"
            style={{ filter: 'drop-shadow(0 12px 32px rgba(217,119,87,0.4))' }}
          >
            <AvatarChip
              icon={user?.avatar_icon}
              color={user?.avatar_color}
              name={avatarName}
              size={96}
            />
            <span className="absolute -right-1.5 -bottom-1.5 w-7 h-7 rounded-full bg-ct-forest-deep border border-ct-rim flex items-center justify-center text-ct-cream/70 opacity-90 group-hover:opacity-100 transition-opacity">
              <Pencil size={13} />
            </span>
          </button>

          <div className="flex-1 min-w-0">
            <h2 className="text-[26px] font-extrabold tracking-tight m-0 flex items-center gap-3 flex-wrap text-ct-cream">
              <span className="truncate">{user?.display_name || 'No display name'}</span>
              {tier && (
                <span
                  className="text-[10px] font-bold uppercase tracking-[0.12em] px-2.5 py-1 rounded-full"
                  style={{ background: tier.bg, color: tier.text, border: `1px solid ${tier.border}` }}
                >
                  {tier.label}
                </span>
              )}
            </h2>
            <div className="text-ct-cream/50 text-sm mt-1.5 flex items-center gap-2 flex-wrap">
              <Mail size={13} className="opacity-70" />
              <span className="truncate">{user?.email}</span>
              {user?.email_verified ? (
                <span className="inline-flex items-center gap-1 text-accent text-[11px] font-semibold">
                  <CheckCircle2 size={11} strokeWidth={2.5} />
                  Verified
                </span>
              ) : (
                <button
                  onClick={handleResend}
                  disabled={resendBusy}
                  className="inline-flex items-center gap-1 text-accent3 text-[11px] font-semibold hover:underline disabled:opacity-50"
                >
                  {resendBusy ? <Loader2 size={11} className="animate-spin" /> : null}
                  Resend verification
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <Stat value={sessionsCount} label="Sessions" tone="teal" />
          <Stat value={streakDays} label="Day streak" tone="terra" />
          <Stat value={currentGrade} label="Current grade" />
          <Stat value={goalGrade} label="Goal" />
        </div>

        {/* Inline editable rows */}
        <div className="relative mt-5 pt-5 border-t border-ct-hairline">
          <DisplayNameRow user={user} onUserChange={onUserChange} onToast={onToast} />
          <BodyMeasurementRow
            user={user}
            profile={profile}
            field="height_cm"
            label="Height"
            hint="Used by the Movement Analyzer for body-relative calibration"
            onSaved={(p) => setProfile(p)}
            onToast={onToast}
          />
          <BodyMeasurementRow
            user={user}
            profile={profile}
            field="ape_index_cm"
            label="Ape index"
            hint="Arm span minus height"
            allowNegative
            onSaved={(p) => setProfile(p)}
            onToast={onToast}
          />
        </div>
      </section>

      {pickerOpen && (
        <AvatarPickerModal
          user={user}
          onClose={() => setPickerOpen(false)}
          onUserChange={onUserChange}
          onToast={onToast}
        />
      )}
    </>
  )
}

function Stat({ value, label, tone }) {
  const color = tone === 'teal' ? 'text-accent' : tone === 'terra' ? 'text-ct-terracotta' : 'text-ct-cream'
  return (
    <div className="rounded-[14px] bg-black/20 border border-ct-hairline p-3.5">
      <div className={`text-[22px] font-extrabold tracking-tight ${color}`}>{value}</div>
      <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-ct-cream/50 mt-1">{label}</div>
    </div>
  )
}

function DisplayNameRow({ user, onUserChange, onToast }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(user?.display_name || '')
  const [saving, setSaving] = useState(false)

  useEffect(() => { setDraft(user?.display_name || ''); setEditing(false) }, [user?.display_name])

  const localError = (() => {
    if (!editing) return null
    if (!draft) return 'Required.'
    if (!NAME_RE.test(draft)) return '3–20 chars · letters, digits, _ -'
    return null
  })()

  async function save() {
    if (localError || saving) return
    if (draft === user?.display_name) { setEditing(false); return }
    setSaving(true)
    const prev = user?.display_name
    onUserChange?.({ ...user, display_name: draft })
    try {
      await apiSetDisplayName(draft)
    } catch (err) {
      onUserChange?.({ ...user, display_name: prev })
      onToast?.({ kind: 'error', message: err.message || 'Could not save display name.' })
    } finally {
      setSaving(false)
      setEditing(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-4 py-3 border-t border-ct-hairline first:border-t-0 first:pt-0">
      <div>
        <div className="text-sm font-semibold text-ct-cream">Display name</div>
        <div className="text-[11px] text-ct-cream/50 mt-0.5">Shown on the leaderboard</div>
      </div>
      {editing ? (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            autoFocus
            onChange={(e) => setDraft(e.target.value.slice(0, 24))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') save()
              if (e.key === 'Escape') { setEditing(false); setDraft(user?.display_name || '') }
            }}
            maxLength={24}
            disabled={saving}
            className="bg-black/30 border border-ct-hairline rounded-lg px-3 py-1.5 text-sm text-ct-cream focus:border-ct-terracotta/50 focus:outline-none"
          />
          <button onClick={save} disabled={!!localError || saving} className="px-3 py-1.5 text-xs rounded-md bg-accent/15 border border-accent/30 text-accent disabled:opacity-40">
            {saving ? '…' : 'Save'}
          </button>
        </div>
      ) : (
        <button
          onClick={() => setEditing(true)}
          className="text-sm text-ct-cream px-3 py-1.5 rounded-lg border border-ct-hairline bg-black/20 hover:border-ct-terracotta/35 min-w-[140px] text-right"
        >
          {user?.display_name || <span className="italic text-ct-cream/50">Set a name</span>}
        </button>
      )}
    </div>
  )
}

function BodyMeasurementRow({ user, profile, field, label, hint, allowNegative = false, onSaved, onToast }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (profile && profile[field] != null) setDraft(String(profile[field]))
  }, [profile, field])

  async function save() {
    if (saving) return
    const numeric = parseInt(draft, 10)
    if (Number.isNaN(numeric)) {
      onToast?.({ kind: 'error', message: `${label} must be a number.` })
      return
    }
    if (!allowNegative && numeric < 0) {
      onToast?.({ kind: 'error', message: `${label} cannot be negative.` })
      return
    }
    setSaving(true)
    try {
      await saveBodyMeasurements({ [field]: numeric })
      onSaved?.({ ...profile, [field]: numeric })
      setEditing(false)
    } catch (err) {
      onToast?.({ kind: 'error', message: err.message || `Could not save ${label.toLowerCase()}.` })
    } finally {
      setSaving(false)
    }
  }

  const displayValue = profile?.[field] != null ? `${profile[field]} cm` : 'Not set'

  return (
    <div className="flex items-center justify-between gap-4 py-3 border-t border-ct-hairline">
      <div>
        <div className="text-sm font-semibold text-ct-cream">{label}</div>
        <div className="text-[11px] text-ct-cream/50 mt-0.5">{hint}</div>
      </div>
      {editing ? (
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={draft}
            autoFocus
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') save()
              if (e.key === 'Escape') { setEditing(false); setDraft(profile?.[field] != null ? String(profile[field]) : '') }
            }}
            disabled={saving}
            className="w-20 bg-black/30 border border-ct-hairline rounded-lg px-3 py-1.5 text-sm text-ct-cream focus:border-ct-terracotta/50 focus:outline-none"
          />
          <span className="text-xs text-ct-cream/50">cm</span>
          <button onClick={save} disabled={saving} className="px-3 py-1.5 text-xs rounded-md bg-accent/15 border border-accent/30 text-accent disabled:opacity-40">
            {saving ? '…' : 'Save'}
          </button>
        </div>
      ) : (
        <button
          onClick={() => setEditing(true)}
          className="text-sm text-ct-cream px-3 py-1.5 rounded-lg border border-ct-hairline bg-black/20 hover:border-ct-terracotta/35 min-w-[140px] text-right"
        >
          {displayValue}
        </button>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Smoke test**

Run: `cd frontend && npm run dev`. Visit `/settings`. The hero card should render with avatar, tier badge, stats, and three editable rows. Each editor opens/saves/reverts as expected. Display name + height + ape index persist (refresh the page and verify they stick).

- [ ] **Step 3: Build**

Run: `cd frontend && npm run build 2>&1 | tail -5`

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/settings/sections/ProfileHero.jsx
git commit -m "feat(settings): profile hero — avatar, stats, inline editors"
```

---

## Task 7: ClimbingProfileSection + EditClimbingProfileModal

**Files:**
- Modify: `frontend/src/components/settings/sections/ClimbingProfileSection.jsx`
- Create: `frontend/src/components/settings/sections/EditClimbingProfileModal.jsx`

Read-only chip dashboard with a single `Edit climbing profile` button that opens a focused modal for inline editing of the most common fields.

- [ ] **Step 1: Implement the section**

Replace the stub at `frontend/src/components/settings/sections/ClimbingProfileSection.jsx`:

```jsx
import { useEffect, useState } from 'react'
import { Mountain } from 'lucide-react'
import SettingsSection from '../SettingsSection'
import EditClimbingProfileModal from './EditClimbingProfileModal'
import { getProfile } from '../../../api'

// Grade tier coloring for the current/goal headline.
function gradeColor(grade) {
  if (!grade || grade === '—') return 'text-ct-cream/50'
  const match = /^V(\d+)/i.exec(grade)
  if (match) {
    const n = parseInt(match[1], 10)
    if (n <= 3) return 'text-accent'
    if (n <= 6) return 'text-accent3'
    if (n <= 9) return 'text-ct-terracotta'
    return 'text-red-400'
  }
  return 'text-ct-cream'
}

const WEEKDAYS = [
  { k: 'monday',    short: 'M' },
  { k: 'tuesday',   short: 'T' },
  { k: 'wednesday', short: 'W' },
  { k: 'thursday',  short: 'T' },
  { k: 'friday',    short: 'F' },
  { k: 'saturday',  short: 'S' },
  { k: 'sunday',    short: 'S' },
]

export default function ClimbingProfileSection({ user, onUserChange, onToast }) {
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    let alive = true
    getProfile().then((p) => { if (alive) setProfile(p) }).catch(() => {})
    return () => { alive = false }
  }, [user?.id])

  const current = profile?.primary_discipline === 'route'
    ? (profile?.max_grade_route || '—')
    : (profile?.max_grade_boulder || '—')
  const goal = profile?.goal_grade || '—'
  const trainingDays = new Set(profile?.training_days || [])

  return (
    <>
      <SettingsSection
        id="climbing"
        icon={Mountain}
        title="Climbing profile"
        sub="Used by the AI coach and training recommendations."
      >
        {/* Grade strip */}
        <div
          className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 p-4 rounded-2xl border border-ct-hairline mb-4"
          style={{ backgroundImage: 'linear-gradient(135deg, rgba(20,184,166,0.06), rgba(217,119,87,0.06))' }}
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-ct-cream/50 mb-1.5">Current</div>
            <div className={`text-[28px] font-extrabold tracking-tight ${gradeColor(current)}`}>{current}</div>
          </div>
          <div className="w-9 h-1 rounded relative" style={{ backgroundImage: 'linear-gradient(90deg, #14b8a6, #d97757)' }}>
            <span aria-hidden className="absolute -right-1 -top-[3px] w-0 h-0 border-l-[6px] border-l-ct-terracotta border-y-[5px] border-y-transparent" />
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-ct-cream/50 mb-1.5">Goal</div>
            <div className={`text-[28px] font-extrabold tracking-tight ${gradeColor(goal)}`}>{goal}</div>
          </div>
        </div>

        {/* Training days */}
        <div className="mb-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-ct-cream/50 mb-2">Training days</div>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((d) => {
              const on = trainingDays.has(d.k)
              return (
                <div
                  key={d.k}
                  className={
                    'py-3 text-center rounded-xl text-xs font-semibold border ' +
                    (on
                      ? 'bg-ct-terra-tint border-ct-terracotta/35 text-ct-terracotta'
                      : 'bg-black/20 border-ct-hairline text-ct-cream/30')
                  }
                >
                  {d.short}
                  {on && <div aria-hidden className="mx-auto mt-1.5 w-1.5 h-1.5 rounded-full bg-ct-terracotta" style={{ boxShadow: '0 0 8px #d97757' }} />}
                </div>
              )
            })}
          </div>
        </div>

        {/* Attribute grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
          <AttrCard k="Experience" v={profile?.experience_level || '—'} />
          <AttrCard k="Discipline" v={profile?.primary_discipline || '—'} />
          <AttrCard k="Max route" v={profile?.max_grade_route || '—'} />
          <AttrCard k="Session length" v={profile?.session_length_min ? `${profile.session_length_min} min` : '—'} />
          <AttrCard k="Primary goal" v={profile?.primary_goal || '—'} />
          <AttrCard
            k="Equipment"
            tags={(profile?.equipment || []).map((e) => ({ label: e, tone: 'equip' }))}
          />
          <AttrCard
            k="Weaknesses"
            tags={(profile?.weaknesses || []).map((w) => ({ label: w, tone: 'weak' }))}
          />
        </div>

        <button
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-ct-terracotta/35 text-ct-terracotta text-xs font-semibold hover:bg-ct-terra-tint transition-colors"
        >
          Edit climbing profile
        </button>
      </SettingsSection>

      {editing && (
        <EditClimbingProfileModal
          profile={profile}
          onClose={() => setEditing(false)}
          onSaved={(next) => { setProfile(next); setEditing(false) }}
          onToast={onToast}
        />
      )}
    </>
  )
}

function AttrCard({ k, v, tags }) {
  return (
    <div className="rounded-xl bg-black/20 border border-ct-hairline px-3.5 py-3">
      <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-ct-cream/50 mb-1">{k}</div>
      {tags ? (
        tags.length ? (
          <div className="flex flex-wrap gap-1.5 mt-1">
            {tags.map((t, i) => (
              <span
                key={i}
                className={
                  'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ' +
                  (t.tone === 'equip'
                    ? 'bg-accent/8 text-accent border border-accent/25'
                    : 'bg-accent3/10 text-accent3 border border-accent3/25')
                }
                style={{ backgroundColor: t.tone === 'equip' ? 'rgba(20,184,166,0.08)' : 'rgba(251,191,36,0.10)' }}
              >
                {t.label}
              </span>
            ))}
          </div>
        ) : (
          <div className="text-sm text-ct-cream/40">None</div>
        )
      ) : (
        <div className="text-sm text-ct-cream font-semibold">{v}</div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Implement the edit modal**

Create `frontend/src/components/settings/sections/EditClimbingProfileModal.jsx`:

```jsx
import { useState } from 'react'
import { X } from 'lucide-react'
import { saveProfile } from '../../../api'

const EXPERIENCE_OPTS = ['Beginner', 'Intermediate', 'Advanced', 'Elite']
const DISCIPLINE_OPTS = ['Bouldering', 'Sport climbing', 'Trad climbing', 'Top rope']
const GOAL_OPTS = ['Strength', 'Endurance', 'Technique', 'Mental', 'Send a project', 'Stay healthy']
const EQUIPMENT_OPTS = ['Hangboard', 'Campus', 'Rings', 'Pull-up bar', 'Pinch block', 'Lifting weights']
const WEAKNESSES_OPTS = ['Crimps', 'Slopers', 'Pinches', 'Pockets', 'Footwork', 'Endurance', 'Power', 'Flexibility']
const WEEKDAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday']

export default function EditClimbingProfileModal({ profile, onClose, onSaved, onToast }) {
  const [form, setForm] = useState({
    experience_level:    profile?.experience_level || '',
    primary_discipline:  profile?.primary_discipline || '',
    max_grade_boulder:   profile?.max_grade_boulder || '',
    max_grade_route:     profile?.max_grade_route || '',
    session_length_min:  profile?.session_length_min || '',
    primary_goal:        profile?.primary_goal || '',
    goal_grade:          profile?.goal_grade || '',
    training_days:       profile?.training_days || [],
    equipment:           profile?.equipment || [],
    weaknesses:          profile?.weaknesses || [],
  })
  const [saving, setSaving] = useState(false)

  function toggleArr(key, val) {
    setForm((f) => {
      const arr = f[key].includes(val) ? f[key].filter((v) => v !== val) : [...f[key], val]
      return { ...f, [key]: arr }
    })
  }

  async function save() {
    setSaving(true)
    try {
      // Merge with existing profile so unchanged fields persist.
      const payload = { ...profile, ...form, session_length_min: parseInt(form.session_length_min, 10) || null }
      await saveProfile(payload)
      onSaved?.(payload)
    } catch (err) {
      onToast?.({ kind: 'error', message: err.message || 'Could not save climbing profile.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-bg/80 backdrop-blur-sm overflow-y-auto p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="relative w-full max-w-lg bg-ct-forest-deep border border-ct-rim rounded-2xl p-6 my-auto">
        <button onClick={onClose} aria-label="Close" className="absolute top-3 right-3 text-ct-cream/50 hover:text-ct-cream"><X size={18} /></button>
        <h2 className="text-xl font-extrabold text-ct-cream tracking-tight mb-1">Edit climbing profile</h2>
        <p className="text-xs text-ct-cream/50 mb-5">Updates apply to AI coach guidance and training recommendations.</p>

        <Selector label="Experience" value={form.experience_level} options={EXPERIENCE_OPTS} onChange={(v) => setForm((f) => ({ ...f, experience_level: v }))} />
        <Selector label="Discipline" value={form.primary_discipline} options={DISCIPLINE_OPTS} onChange={(v) => setForm((f) => ({ ...f, primary_discipline: v }))} />
        <TextRow label="Max boulder grade (e.g. V5)" value={form.max_grade_boulder} onChange={(v) => setForm((f) => ({ ...f, max_grade_boulder: v }))} />
        <TextRow label="Max route grade (e.g. 5.11a)" value={form.max_grade_route} onChange={(v) => setForm((f) => ({ ...f, max_grade_route: v }))} />
        <TextRow label="Session length (min)" type="number" value={form.session_length_min} onChange={(v) => setForm((f) => ({ ...f, session_length_min: v }))} />
        <Selector label="Primary goal" value={form.primary_goal} options={GOAL_OPTS} onChange={(v) => setForm((f) => ({ ...f, primary_goal: v }))} />
        <TextRow label="Goal grade" value={form.goal_grade} onChange={(v) => setForm((f) => ({ ...f, goal_grade: v }))} />

        <MultiSelect label="Training days" value={form.training_days} options={WEEKDAYS} onToggle={(v) => toggleArr('training_days', v)} />
        <MultiSelect label="Equipment" value={form.equipment} options={EQUIPMENT_OPTS} onToggle={(v) => toggleArr('equipment', v)} />
        <MultiSelect label="Weaknesses" value={form.weaknesses} options={WEAKNESSES_OPTS} onToggle={(v) => toggleArr('weaknesses', v)} />

        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-ct-hairline text-sm text-ct-cream/70">Cancel</button>
          <button onClick={save} disabled={saving} className="px-4 py-2 rounded-lg bg-ct-terracotta text-ct-cream text-sm font-bold disabled:opacity-50">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

function FieldLabel({ children }) {
  return <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-ct-moss mt-3 mb-1.5">{children}</div>
}

function TextRow({ label, value, onChange, type = 'text' }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-black/30 border border-ct-hairline rounded-lg px-3 py-2 text-sm text-ct-cream focus:border-ct-terracotta/50 focus:outline-none"
      />
    </div>
  )
}

function Selector({ label, value, options, onChange }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={
              'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ' +
              (value === opt
                ? 'bg-ct-terra-tint border-ct-terracotta/40 text-ct-terracotta'
                : 'border-ct-hairline text-ct-cream/60 hover:border-ct-rim')
            }
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  )
}

function MultiSelect({ label, value, options, onToggle }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const on = value.includes(opt)
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onToggle(opt)}
              className={
                'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ' +
                (on
                  ? 'bg-ct-terra-tint border-ct-terracotta/40 text-ct-terracotta'
                  : 'border-ct-hairline text-ct-cream/60 hover:border-ct-rim')
              }
            >
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Smoke test**

Run dev server. Open `/settings`, scroll to Climbing profile. Confirm: grade strip renders with color coding; training days strip lights up correctly; chips render in attribute grid; clicking "Edit climbing profile" opens the modal; making changes and saving updates the section.

- [ ] **Step 4: Build**

Run: `cd frontend && npm run build 2>&1 | tail -5`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/settings/sections/ClimbingProfileSection.jsx frontend/src/components/settings/sections/EditClimbingProfileModal.jsx
git commit -m "feat(settings): climbing profile section + edit modal"
```

---

## Task 8: SubscriptionSection

**Files:**
- Modify: `frontend/src/components/settings/sections/SubscriptionSection.jsx`

- [ ] **Step 1: Implement**

```jsx
import { useState } from 'react'
import { CreditCard, Check, Sparkles } from 'lucide-react'
import SettingsSection from '../SettingsSection'
import { openBillingPortal } from '../../../api'

const TRIAL_DAYS = 14

export default function SubscriptionSection({ user, onUpgradeClick, onToast }) {
  const [billingBusy, setBillingBusy] = useState(false)
  const sub = user?.subscription_state || {}
  const state = sub.state
  const daysRemaining = sub.days_remaining
  const daysUsed = daysRemaining != null ? Math.max(0, TRIAL_DAYS - daysRemaining) : null
  const fillPct = daysUsed != null ? Math.min(100, Math.round((daysUsed / TRIAL_DAYS) * 100)) : 0

  const isPaid = state === 'active' || state === 'coaching'
  const planName = state === 'active' ? 'Pro'
                  : state === 'coaching' ? 'Coaching'
                  : state === 'trial' ? 'Free Trial'
                  : state === 'expired' ? 'Trial ended'
                  : 'Free'

  async function manage() {
    if (billingBusy) return
    setBillingBusy(true)
    try {
      const { url } = await openBillingPortal()
      window.location.href = url
    } catch (err) {
      onToast?.({ kind: 'error', message: err.message || 'Could not open billing portal.' })
      setBillingBusy(false)
    }
  }

  return (
    <SettingsSection
      id="subscription"
      icon={CreditCard}
      title="Plan"
      sub="Your subscription and billing."
    >
      <div
        className="relative overflow-hidden p-5 rounded-2xl border"
        style={{
          backgroundImage: 'linear-gradient(135deg, rgba(217,119,87,0.18), rgba(217,119,87,0.04))',
          borderColor: 'rgba(217,119,87,0.30)',
        }}
      >
        <div
          aria-hidden
          className="absolute -right-10 -top-10 w-[200px] h-[200px] rounded-full pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle, rgba(240,168,117,0.18), transparent 70%)' }}
        />
        <div className="relative flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="text-[18px] font-extrabold text-ct-cream tracking-tight inline-flex items-center gap-2.5">
              {planName}
              {state === 'trial' && (
                <span className="text-[10px] font-bold uppercase tracking-[0.10em] px-2 py-0.5 rounded-full border border-accent/30 text-accent" style={{ background: 'rgba(20,184,166,0.10)' }}>
                  Trial
                </span>
              )}
            </div>
            {state === 'trial' && daysRemaining != null && (
              <div className="text-ct-cream/50 text-xs mt-1">{daysRemaining} day{daysRemaining === 1 ? '' : 's'} remaining</div>
            )}
            {isPaid && (
              <div className="text-ct-cream/50 text-xs mt-1">{sub.product_name || 'Subscribed'}</div>
            )}
          </div>

          {isPaid ? (
            <button
              onClick={manage}
              disabled={billingBusy}
              className="px-4 py-2.5 rounded-xl bg-black/30 border border-ct-hairline text-ct-cream text-sm font-bold hover:border-ct-terracotta/40 disabled:opacity-50"
            >
              {billingBusy ? 'Opening…' : 'Manage subscription'}
            </button>
          ) : (
            <button
              onClick={onUpgradeClick}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-ct-cream text-sm font-bold transition-transform hover:-translate-y-px"
              style={{
                backgroundImage: 'linear-gradient(135deg, #d97757, #f0a875)',
                boxShadow: '0 8px 24px -6px rgba(217,119,87,0.5)',
              }}
            >
              <Sparkles size={13} />
              Upgrade to Pro
            </button>
          )}
        </div>

        {state === 'trial' && daysRemaining != null && (
          <div className="relative mt-4">
            <div className="h-1.5 rounded-full overflow-hidden bg-black/30">
              <div
                className="h-full rounded-full transition-[width]"
                style={{ width: `${fillPct}%`, backgroundImage: 'linear-gradient(90deg, #14b8a6, #d97757)' }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-ct-cream/50 mt-2">
              <span><strong className="text-ct-cream font-bold">{daysUsed}</strong> of {TRIAL_DAYS} days used</span>
              <span><strong className="text-ct-cream font-bold">{daysRemaining}</strong> days remaining</span>
            </div>
          </div>
        )}

        <div className="relative flex flex-wrap gap-3 mt-4">
          <Bullet>Unlimited AI chat</Bullet>
          <Bullet>Personalized training plans</Bullet>
          <Bullet>Movement Analyzer</Bullet>
        </div>
      </div>
    </SettingsSection>
  )
}

function Bullet({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ct-cream/70">
      <Check size={12} strokeWidth={3} className="text-accent" />
      {children}
    </span>
  )
}
```

- [ ] **Step 2: Smoke test**

Visit `/settings` as a trial user (or a free user). Confirm the card renders with the correct plan name, trial progress bar (if trial), and the right CTA. Clicking it triggers either Stripe portal redirect or the upgrade modal.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/settings/sections/SubscriptionSection.jsx
git commit -m "feat(settings): subscription section with trial progress + upgrade CTA"
```

---

## Task 9: SecuritySection

**Files:**
- Modify: `frontend/src/components/settings/sections/SecuritySection.jsx`

- [ ] **Step 1: Implement**

```jsx
import { useState } from 'react'
import { Lock, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import SettingsSection from '../SettingsSection'
import { resendVerification } from '../../../api'

export default function SecuritySection({ user, onToast }) {
  const navigate = useNavigate()
  const [resendBusy, setResendBusy] = useState(false)

  async function handleResend() {
    if (resendBusy) return
    setResendBusy(true)
    try {
      await resendVerification()
      onToast?.({ kind: 'success', message: 'Verification email sent.' })
    } catch (err) {
      onToast?.({ kind: 'error', message: err.message || 'Could not resend verification.' })
    } finally {
      setResendBusy(false)
    }
  }

  function changePassword() {
    const email = encodeURIComponent(user?.email || '')
    navigate(`/forgot-password?email=${email}`)
  }

  return (
    <SettingsSection
      id="security"
      icon={Lock}
      title="Security"
      sub="Password and account verification."
    >
      <div className="space-y-2">
        <StatusRow
          status={user?.email_verified ? 'ok' : 'warn'}
          title="Email verification"
          sub={user?.email}
          action={user?.email_verified
            ? <span className="text-[11px] font-bold text-accent">VERIFIED</span>
            : (
              <button onClick={handleResend} disabled={resendBusy} className="px-3 py-1.5 rounded-lg border border-ct-hairline text-ct-cream/70 text-xs font-semibold hover:border-ct-terracotta/35 hover:text-ct-terracotta disabled:opacity-50">
                {resendBusy ? <Loader2 size={11} className="animate-spin inline-block mr-1" /> : null}
                Resend
              </button>
            )
          }
        />
        <StatusRow
          status="ok"
          title="Password"
          sub="We'll send a reset link to your inbox."
          action={
            <button onClick={changePassword} className="px-3 py-1.5 rounded-lg border border-ct-hairline text-ct-cream/70 text-xs font-semibold hover:border-ct-terracotta/35 hover:text-ct-terracotta">
              Change password
            </button>
          }
        />
      </div>
    </SettingsSection>
  )
}

function StatusRow({ status, title, sub, action }) {
  const dotClass = status === 'warn' ? 'bg-accent3' : 'bg-accent'
  const dotGlow = status === 'warn' ? '0 0 12px #fbbf24' : '0 0 12px #14b8a6'
  return (
    <div className="flex items-center gap-3.5 px-4 py-3.5 rounded-xl bg-black/20 border border-ct-hairline">
      <span aria-hidden className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${dotClass}`} style={{ boxShadow: dotGlow }} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-ct-cream">{title}</div>
        <div className="text-[11px] text-ct-cream/50 mt-0.5 truncate">{sub}</div>
      </div>
      {action}
    </div>
  )
}
```

- [ ] **Step 2: Smoke test**

Visit `/settings`. Verify status rows. Click "Change password" → should land on `/forgot-password?email={your-email}` with the input pre-filled. Click "Resend" on an unverified account → should fire the API.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/settings/sections/SecuritySection.jsx
git commit -m "feat(settings): security section with status-dot rows"
```

---

## Task 10: PrivacySection (Visibility)

**Files:**
- Modify: `frontend/src/components/settings/sections/PrivacySection.jsx`

- [ ] **Step 1: Implement**

```jsx
import { useState } from 'react'
import { Eye } from 'lucide-react'
import SettingsSection from '../SettingsSection'
import { setLeaderboardPrivate } from '../../../api'

export default function PrivacySection({ user, onUserChange, onToast }) {
  // user.leaderboard_private = true means HIDDEN. The toggle UI reads "Show me on the leaderboard"
  // which is the inverse. Map between the two carefully.
  const visible = !user?.leaderboard_private
  const [saving, setSaving] = useState(false)

  async function toggle() {
    if (saving) return
    const nextVisible = !visible
    const prev = user
    onUserChange?.({ ...user, leaderboard_private: !nextVisible })
    setSaving(true)
    try {
      await setLeaderboardPrivate(!nextVisible)
    } catch (err) {
      onUserChange?.(prev)
      onToast?.({ kind: 'error', message: err.message || 'Could not save leaderboard preference.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingsSection
      id="privacy"
      icon={Eye}
      title="Visibility"
      sub="Control what other climbers see."
    >
      <div className="flex items-center gap-4 p-5 rounded-2xl bg-black/20 border border-ct-hairline">
        <span className="flex-shrink-0 w-14 h-14 rounded-xl border border-accent/30 inline-flex items-center justify-center text-accent" style={{ background: 'rgba(20,184,166,0.12)' }}>
          <Eye size={22} />
        </span>
        <div className="flex-1">
          <h4 className="font-bold text-ct-cream m-0">Show me on the leaderboard</h4>
          <p className="text-xs text-ct-cream/50 mt-1 max-w-md">
            Your stats still count toward cohort aggregates when off — only the display name is hidden.
          </p>
        </div>
        <button
          role="switch"
          aria-checked={visible}
          onClick={toggle}
          disabled={saving}
          className={
            'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 disabled:opacity-50 ' +
            (visible ? 'bg-ct-terracotta' : 'bg-ct-rim')
          }
          style={visible ? { boxShadow: '0 0 16px rgba(217,119,87,0.45)' } : undefined}
        >
          <span
            className={
              'absolute top-0.5 w-5 h-5 rounded-full bg-ct-cream transition-[left] ' +
              (visible ? 'left-[22px]' : 'left-0.5')
            }
          />
        </button>
      </div>
    </SettingsSection>
  )
}
```

- [ ] **Step 2: Smoke test**

Toggle the leaderboard switch. Reload — verify state persists. Trip the network (throttle/Offline in devtools) and re-toggle — the UI should revert and show an error toast.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/settings/sections/PrivacySection.jsx
git commit -m "feat(settings): visibility section with leaderboard toggle"
```

---

## Task 11: DataSection

**Files:**
- Modify: `frontend/src/components/settings/sections/DataSection.jsx`

- [ ] **Step 1: Implement**

```jsx
import { Database, Download } from 'lucide-react'
import SettingsSection from '../SettingsSection'

const SUPPORT_EMAIL = 'mathewbudnik@gmail.com'

export default function DataSection({ user }) {
  const subject = encodeURIComponent(`Data export request — ${user?.email || ''}`)
  const body = encodeURIComponent(
    `Hi CoreTriage team,\n\n` +
    `Please send me a copy of the data associated with my account (${user?.email || ''}). ` +
    `Including: sessions, training logs, profile.\n\nThanks!`
  )
  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`

  return (
    <SettingsSection
      id="data"
      icon={Database}
      title="Your data"
      sub="Export or delete what we store about you."
    >
      <div className="flex items-center gap-3.5 py-3.5">
        <span className="flex-shrink-0 w-9 h-9 rounded-xl bg-ct-cream/5 border border-ct-hairline inline-flex items-center justify-center text-ct-cream/50">
          <Download size={16} />
        </span>
        <div className="flex-1">
          <div className="text-sm font-semibold text-ct-cream">Request a data export</div>
          <div className="text-[11px] text-ct-cream/50 mt-0.5">We'll email a copy of your sessions, training logs, and profile within 30 days.</div>
        </div>
        <a
          href={mailto}
          className="px-3.5 py-1.5 rounded-lg border border-ct-hairline text-ct-cream/70 text-xs font-semibold hover:border-ct-terracotta/35 hover:text-ct-terracotta"
        >
          Email a request
        </a>
      </div>
    </SettingsSection>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/components/settings/sections/DataSection.jsx
git commit -m "feat(settings): data section with mailto export request"
```

---

## Task 12: AboutSection

**Files:**
- Modify: `frontend/src/components/settings/sections/AboutSection.jsx`

- [ ] **Step 1: Implement**

```jsx
import { Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import SettingsSection from '../SettingsSection'

const VERSION = import.meta.env.VITE_APP_VERSION || 'dev'
const COMMIT = (import.meta.env.VITE_APP_COMMIT_SHA || 'dev').slice(0, 7)
const SUPPORT_EMAIL = 'mathewbudnik@gmail.com'

export default function AboutSection() {
  return (
    <SettingsSection
      id="about"
      icon={Info}
      title="About"
      sub="Version, legal, and contact."
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Cell label="Version">
          <div className="text-sm text-ct-cream font-semibold">{VERSION}</div>
          <div className="text-[11px] text-ct-cream/40 mt-0.5">build {COMMIT}</div>
        </Cell>
        <Cell label="Legal">
          <LinkRow to="/about/terms">Terms of Use</LinkRow>
          <LinkRow to="/about/privacy">Privacy Policy</LinkRow>
          <LinkRow to="/about/disclaimer">Disclaimer</LinkRow>
        </Cell>
        <Cell label="Support">
          <LinkRow href={`mailto:${SUPPORT_EMAIL}?subject=CoreTriage%20support`}>Email support</LinkRow>
          <LinkRow href={`mailto:${SUPPORT_EMAIL}?subject=CoreTriage%20feedback`}>Send feedback</LinkRow>
        </Cell>
      </div>
    </SettingsSection>
  )
}

function Cell({ label, children }) {
  return (
    <div className="rounded-xl bg-black/15 border border-ct-hairline px-4 py-3.5">
      <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-ct-cream/50 mb-1.5">{label}</div>
      {children}
    </div>
  )
}

function LinkRow({ to, href, children }) {
  const classes = 'block py-0.5 text-xs text-ct-cream/70 hover:text-ct-terracotta transition-colors'
  if (href) return <a href={href} className={classes}>{children} →</a>
  return <Link to={to} className={classes}>{children} →</Link>
}
```

- [ ] **Step 2: Verify legal routes**

Run: `grep -n 'about/terms\|about/privacy\|about/disclaimer\|/about' frontend/src/App.jsx | head -10`

If the app's legal pages are at different paths, update the `to=` props above to match. If the app doesn't have routed legal pages (the content lives only in `legal.js`), change the Link components to open a modal — but for v1, accept that the routes may not exist and the user can fix the wiring during smoke test.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/settings/sections/AboutSection.jsx
git commit -m "feat(settings): about section with version, legal, support"
```

---

## Task 13: DangerZoneSection (port DeleteAccountSection)

**Files:**
- Modify: `frontend/src/components/settings/sections/DangerZoneSection.jsx`

Port the existing logic from `DeleteAccountSection.jsx` into the danger-zone styled section.

- [ ] **Step 1: Implement**

```jsx
import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import SettingsSection from '../SettingsSection'
import { deleteAccount } from '../../../api'

export default function DangerZoneSection({ onDeleted, onToast }) {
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
      setError(err.message || 'Could not delete account.')
      onToast?.({ kind: 'error', message: err.message || 'Could not delete account.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingsSection
      id="danger"
      icon={AlertTriangle}
      title="Danger zone"
      sub="Irreversible account actions."
      tone="danger"
    >
      <div className="relative z-[1] flex items-center justify-between gap-4 flex-wrap p-4 rounded-2xl bg-black/30 border border-red-500/20">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-ct-cream">Delete account</div>
          <div className="text-xs text-ct-cream/50 mt-1 max-w-lg">
            Permanently remove your account and all triage history, training logs, sessions, and profile data. This cannot be undone.
          </div>
        </div>

        {!expanded ? (
          <button
            onClick={() => setExpanded(true)}
            className="px-4 py-2.5 rounded-xl bg-red-500 text-ct-cream text-sm font-bold border border-red-500 hover:bg-red-600"
            style={{ boxShadow: '0 6px 18px -6px rgba(244,114,114,0.5)' }}
          >
            I want to delete
          </button>
        ) : (
          <form onSubmit={onConfirm} className="flex items-center gap-2 flex-wrap">
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Confirm password"
              className="bg-black/30 border border-ct-hairline rounded-lg px-3 py-2 text-sm text-ct-cream focus:border-red-500/50 focus:outline-none w-48"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-red-500 text-ct-cream text-sm font-bold disabled:opacity-50"
            >
              {busy ? 'Deleting…' : 'Permanently delete'}
            </button>
            <button
              type="button"
              onClick={() => { setExpanded(false); setPassword(''); setError(null) }}
              className="px-4 py-2 rounded-lg border border-ct-hairline text-ct-cream/70 text-sm"
            >
              Cancel
            </button>
          </form>
        )}
      </div>

      {error && <p className="relative z-[1] mt-3 text-xs text-red-400">{error}</p>}
    </SettingsSection>
  )
}
```

- [ ] **Step 2: Smoke test**

Visit `/settings` and scroll to the bottom. Confirm: warm caution treatment (red border, pattern background); clicking "I want to delete" expands the password form; entering a wrong password surfaces the error; entering the right password (on a throwaway account) deletes and signs out.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/settings/sections/DangerZoneSection.jsx
git commit -m "feat(settings): danger zone section with restyled delete-account flow"
```

---

## Task 14: Slim down AccountMenu + remove DeleteAccountSection

**Files:**
- Modify: `frontend/src/components/AccountMenu.jsx`
- Delete: `frontend/src/components/settings/DeleteAccountSection.jsx`

- [ ] **Step 1: Remove `DeleteAccountSection` import + render**

In `frontend/src/components/AccountMenu.jsx`:

- Delete the line `import DeleteAccountSection from './settings/DeleteAccountSection'`
- Delete the trailing block:
  ```jsx
  {/* Danger zone */}
  <div className="px-4 pb-4">
    <DeleteAccountSection onDeleted={onLogout} />
  </div>
  ```

- [ ] **Step 2: Remove inline display-name editor + customize-avatar row**

These move to `/settings`. Find and delete:

- The `{/* Display name editor */}` block (around lines 213–267 in the file we read earlier).
- The `{/* Customize avatar */}` block (around lines 270–282).

- [ ] **Step 3: Add a `Settings` link**

In `AccountMenu.jsx`, near the existing `{/* History */}` block, **before** the History entry, add:

```jsx
{/* Settings */}
<div className="py-1 border-b border-ct-hairline">
  <button
    onClick={() => { setOpen(false); navigate('/settings') }}
    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-ct-terra-tint transition-colors"
    role="menuitem"
  >
    <Settings size={14} className="text-ct-cream/50 flex-shrink-0" />
    <span className="text-xs font-semibold text-ct-cream flex-1">Settings</span>
    <span className="text-[10px] text-ct-cream/50">Profile · climbing · billing</span>
  </button>
</div>
```

At the top of the file, add `Settings` to the lucide imports:

```js
import {
  ChevronDown, LogOut, Pencil, CreditCard, Sparkles,
  Check, X, Loader2, Shield, Mail, Trophy, Palette, Clock,
  Settings,  // ← new
} from 'lucide-react'
```

(Remove `Trophy` and `Palette` if they're no longer referenced after removing the display-name editor and customize-avatar blocks. Vite/ESLint will flag unused imports if you don't.)

- [ ] **Step 4: Delete the old DeleteAccountSection file**

```bash
git rm frontend/src/components/settings/DeleteAccountSection.jsx
```

- [ ] **Step 5: Build + smoke test**

Run: `cd frontend && npm run build 2>&1 | tail -5`

Expected: PASS, no warnings about unused imports.

Smoke test the dropdown: open the AccountMenu, confirm it now contains identity header → Settings → History → Manage/Upgrade → Coach badge (if coach) → Log out. Clicking Settings navigates to `/settings`.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/AccountMenu.jsx
git commit -m "feat(account-menu): slim dropdown; add Settings link; remove inline editors and delete-account"
```

---

## Task 15: Smoke tests for AuthShell + SettingsPage

**Files:**
- Create: `frontend/src/lib/__tests__/authShell.test.jsx`
- Create: `frontend/src/lib/__tests__/settings.test.jsx`

Vitest is already configured. These tests render the components with a minimal mock environment and assert the headings appear.

- [ ] **Step 1: Add a testing-library dep if needed**

Check if `@testing-library/react` is already installed:

```bash
grep -E '"@testing-library/react"' frontend/package.json
```

If not present, install:

```bash
cd frontend && npm install -D @testing-library/react@^16 @testing-library/jest-dom@^6 jsdom
```

- [ ] **Step 2: Configure vitest to use jsdom (if not already)**

Check `frontend/vite.config.js` for an existing `test:` block. If absent, add:

```js
// inside `defineConfig({...})`, alongside `plugins` and `build`:
test: {
  environment: 'jsdom',
  globals: true,
},
```

- [ ] **Step 3: Write `authShell.test.jsx`**

```jsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AuthShell from '../../components/auth/AuthShell'

describe('AuthShell', () => {
  it('renders eyebrow, title, subtitle, and helper', () => {
    render(
      <MemoryRouter>
        <AuthShell
          eyebrow="ACCOUNT RECOVERY"
          title="Forgot password?"
          subtitle="Enter your email."
          helper={<span>Back to sign in</span>}
        >
          <input aria-label="Email" />
        </AuthShell>
      </MemoryRouter>
    )
    expect(screen.getByText('ACCOUNT RECOVERY')).toBeInTheDocument()
    expect(screen.getByText('Forgot password?')).toBeInTheDocument()
    expect(screen.getByText('Enter your email.')).toBeInTheDocument()
    expect(screen.getByText('Back to sign in')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })
})
```

- [ ] **Step 4: Write `settings.test.jsx`**

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SettingsPage from '../../components/settings/SettingsPage'

vi.mock('../../api', () => ({
  getProfile: vi.fn().mockResolvedValue({}),
  getTrainingStats: vi.fn().mockResolvedValue({ all: { sessions: 0 } }),
  resendVerification: vi.fn(),
  setDisplayName: vi.fn(),
  saveBodyMeasurements: vi.fn(),
  saveProfile: vi.fn(),
  setLeaderboardPrivate: vi.fn(),
  deleteAccount: vi.fn(),
  openBillingPortal: vi.fn(),
}))

describe('SettingsPage', () => {
  it('renders all 8 section headings', () => {
    const user = {
      id: 1, email: 'x@example.com', display_name: 'tester',
      email_verified: true, leaderboard_private: false,
      subscription_state: { state: 'trial', days_remaining: 12 },
    }
    render(
      <MemoryRouter>
        <SettingsPage user={user} onUserChange={vi.fn()} onLogout={vi.fn()} onToast={vi.fn()} onUpgradeClick={vi.fn()} />
      </MemoryRouter>
    )
    expect(screen.getByRole('heading', { name: /Make it/i })).toBeInTheDocument()
    // The h3 headings inside SettingsSection
    expect(screen.getByText('Climbing profile')).toBeInTheDocument()
    expect(screen.getByText('Plan')).toBeInTheDocument()
    expect(screen.getByText('Security')).toBeInTheDocument()
    expect(screen.getByText('Visibility')).toBeInTheDocument()
    expect(screen.getByText('Your data')).toBeInTheDocument()
    expect(screen.getByText('About')).toBeInTheDocument()
    expect(screen.getByText('Danger zone')).toBeInTheDocument()
  })
})
```

- [ ] **Step 5: Run tests**

Run: `cd frontend && npm test -- --run 2>&1 | tail -15`

Expected: existing tests still pass + 2 new tests pass.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/lib/__tests__/authShell.test.jsx frontend/src/lib/__tests__/settings.test.jsx frontend/package.json frontend/package-lock.json frontend/vite.config.js
git commit -m "test(settings): smoke tests for AuthShell and SettingsPage"
```

---

## Self-Review Checklist

**Spec coverage:**
- §1 Routing → Task 5 (lazy route added to App.jsx)
- §2 AccountMenu slim-down → Task 14
- §3.1 Profile hero → Task 6
- §3.2 Climbing profile (read-only chips + edit modal) → Task 7
- §3.3 Plan card → Task 8
- §3.4 Security → Task 9
- §3.5 Visibility → Task 10
- §3.6 Data → Task 11
- §3.7 About → Task 12
- §3.8 Danger zone → Task 13
- §4 AuthShell + ForgotPasswordPage + ResetPasswordPage → Tasks 2, 3, 4
- §5 Data flow & API (`setLeaderboardPrivate` wrapper) → Task 1
- §9 Testing → Task 15
- §10 Delete `DeleteAccountSection.jsx` → Task 14

**Risks from spec resolved:**
- Risk #1 (`setLeaderboardPrivate` existence) — backend endpoint exists (`PATCH /api/auth/me/leaderboard-private` at `main.py:1569`). Task 1 adds the client wrapper.
- Risk #2 (`getUserHardest` for hero stat) — we read `max_grade_boulder` / `max_grade_route` from `getProfile()` instead. No new endpoint needed.
- Risk #3 (inline vs modal for climbing profile) — resolved as a modal (`EditClimbingProfileModal`). No risky refactor of `ProfileSetup`.
- Risk #4 (sessions count) — we read `stats.all.sessions` from the existing `getTrainingStats` response. No new endpoint.

**Placeholder scan:** Every step shows the exact code or command. No "TBD" or "implement later."

**Type consistency:**
- `setLeaderboardPrivate(isPrivate)` defined in Task 1 and called in Task 10 with matching argument shape (boolean → backend `{private: ...}`).
- `<SettingsSection icon={Icon} title sub tone>` defined in Task 5 and consumed in Tasks 8–13 with the same props.
- `<ProfileHero user onUserChange onToast>` defined in Task 6, props passed in Task 5.
- `<EditClimbingProfileModal profile onClose onSaved onToast>` defined in Task 7 and consumed in Task 7.

---

## Definition of Done

- `/settings` renders with all 8 sections styled as in the v2 mockup.
- Forgot-password and reset-password pages render on `AuthShell` with the dark theme + logo + ct-terracotta accents.
- AccountMenu dropdown is a slim quick-actions popover with a Settings link.
- Editing display name, height, ape index, leaderboard visibility, and climbing profile fields persists across reload.
- `Change password` button in Security routes to `/forgot-password?email=…` and pre-fills.
- Danger zone delete-account flow works end-to-end and matches the dark theme.
- `npm run build`, `npm run lint`, `npm test -- --run` all pass.
- No console errors on the new pages.
