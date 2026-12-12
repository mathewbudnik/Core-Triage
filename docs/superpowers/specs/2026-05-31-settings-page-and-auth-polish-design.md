# Settings Page + Auth Pages Polish — Design Spec

**Status:** Approved by user 2026-05-31 (after v2 mockup iteration)
**Mockups:** `.superpowers/brainstorm/20170-1780203999/content/settings-v2.html`, `auth-v1.html`

## Problem

Two surfaces created during Week 1 production-readiness work feel off and don't match the rest of the app:

1. **AccountMenu dropdown.** A 288 px-wide popover packs 8 sections (header, display-name editor, customize-avatar row, history, billing, coach badge, log out, delete-account card). Each section has its own divider. The added `DeleteAccountSection` uses light-theme classes inside the dark dropdown. The information feels scattered, and the dropdown is doing the job of a settings page.

2. **`ForgotPasswordPage` and `ResetPasswordPage`.** These were shipped as quick stubs with `bg-black`, `text-gray-600`, `border-gray-300`, no logo, no brand color. They look like a different product.

The user also asked for a *robust, premium-feeling* settings surface that meets the requirements any major app provides — not a row of identical cards.

## Goals

- Move account configuration out of the dropdown into a dedicated `/settings` page.
- Make the settings page feel premium and on-brand: identity-first hero, varied section treatments, climbing-themed visual flavor.
- Ship **functional-only** rows. No "Coming soon" placeholders. Anything that needs new backend stays out of scope.
- Bring the auth pages onto the CT visual system (dark theme, logo, terracotta accents, framer-motion fade-in).

## Non-Goals

- Email-change flow (needs new backend).
- Sign-out-everywhere / session enumeration (no session tracking yet).
- Two-factor authentication.
- Notification preferences UI (no backend store).
- Real `/api/me/export` endpoint — Plan B may add. For v1 we use a `mailto:` request.
- `member_since` / `last_login` display — `/api/auth/me` doesn't return these yet, so skip.
- Theme switching / language preferences.
- Sub-routes per settings section (e.g., `/settings/profile`). One page with vertical scroll is enough.

---

## 1. Routing and File Structure

- New lazy route: `/settings` (matches the lazy-load pattern used by `/history`).
- `AccountMenu` gets a new `Settings` link that navigates there.
- Auth pages keep their existing routes (`/forgot-password`, `/reset-password`).

```
frontend/src/components/settings/
  SettingsPage.jsx                    ← route component; renders header + sidebar nav + 8 sections
  SettingsSidebar.jsx                 ← sticky left nav (desktop), hidden on mobile
  SettingsSection.jsx                 ← small reusable: icon + title + sub + children
  sections/
    ProfileHero.jsx                   ← hero card: avatar, stats strip, inline edits
    ClimbingProfileSection.jsx        ← grade strip, weekday picker, attribute grid
    SubscriptionSection.jsx           ← gradient card, trial progress bar
    SecuritySection.jsx               ← status-dot rows
    PrivacySection.jsx                ← single visibility card with toggle
    DataSection.jsx                   ← mailto-based data export
    AboutSection.jsx                  ← version, legal, support
    DangerZoneSection.jsx             ← restyled delete-account flow

frontend/src/components/auth/
  AuthShell.jsx                       ← shared wrapper: dark bg, gradient, centered card, logo
  ForgotPasswordPage.jsx              ← rewritten to use AuthShell
  ResetPasswordPage.jsx               ← rewritten to use AuthShell
```

`frontend/src/components/settings/DeleteAccountSection.jsx` is **removed**. Its logic moves into `DangerZoneSection.jsx` (same flow, dark-theme styling).

`AccountMenu.jsx` no longer imports or renders `DeleteAccountSection`.

---

## 2. AccountMenu Dropdown — Slim Quick-Actions Menu

The dropdown becomes a focused nav popover. It does **not** contain settings UI itself.

**Order, top to bottom:**

1. Identity header — avatar (clickable → `AvatarPickerModal`), display name, tier badge, trial countdown if applicable, email. *Unchanged.*
2. **`Settings`** — new row. Links to `/settings`. `Settings` lucide icon. Replaces the inline display-name editor, customize-avatar row, and any other config that lived in the dropdown.
3. **`History`** — kept.
4. **`Manage subscription`** *(paid)* or **`Upgrade to Pro`** *(free / trial / expired)* — kept.
5. Coach badge row — kept (read-only status).
6. **`Log out`** — kept.

Removed from the dropdown:
- Inline display-name editor (now on `/settings`)
- "Customize avatar" row (avatar is still clickable in both the dropdown header and on `/settings` — both open the existing `AvatarPickerModal`)
- "Delete account" card (now in `/settings` Danger zone)

---

## 3. Settings Page Layout

### Page shell

- Lazy-loaded route component (`<Route path="/settings" element={<SettingsPage />} />` inside the existing Suspense wrapper).
- App's existing top bar and bottom nav stay visible. No new chrome.
- Two-column grid on desktop (≥ 920 px): 220 px sticky sidebar + main content. Collapses to single-column on mobile (sidebar hidden).
- Max content width: 920 px (within a 1140 px outer container that includes the sidebar).
- Subtle radial gradient on the page background (teal at top-left, terracotta at bottom-right, very low opacity). Matches the mockup's atmosphere.

### Page header

- Eyebrow `SETTINGS` in 11 px tracking-wide uppercase.
- Title `Make it yours.` — *yours* uses the terracotta gradient (`linear-gradient(90deg, #d97757, #f0a875)`).
- Subtitle: "Profile, climbing style, subscription, and privacy — all in one place."

### Sidebar nav

- Sticky at `top: 78px` (below the top bar).
- Eight items: Profile · Climbing · Plan · Security · Visibility · Data · About · Danger zone (last one colored red).
- Each item: small lucide icon + label. Hover: subtle background. Active: terracotta soft background + 3 px left border.
- Click → smooth-scroll to the corresponding section ID.
- Scroll-spy: when a section enters the viewport, its nav item becomes active.

### Section variety

Each section uses a unique visual treatment so the page doesn't read as a wall of identical cards. All sections share the same color palette and spacing rhythm.

#### 3.1 Profile (hero)

- Aurora gradient background (teal at top, terracotta at bottom).
- 96 × 96 px squircle avatar with terracotta shadow. Clickable → `AvatarPickerModal`.
- Name in 26 px / 800 weight + inline tier badge (`Trial` / `Active` / `Coaching` / `Expired`).
- Email row beneath the name with a verified badge (or "Resend verification" button if `!user.email_verified`).
- 4-up stat strip:
  - **Sessions** — count from `getSessions().length` or a dedicated count endpoint if one exists. Falls back to 0 if no data.
  - **Day streak** — from `get_training_stats`. Already in the response.
  - **Current grade** — from `getUserHardest()` (boulder OR route, whichever has data; prefer the user's `primary_discipline`).
  - **Climbing since** — *skipped for v1*. The `/api/auth/me` endpoint does not return `created_at` and we said no new backend. Replace with a 4th stat we already have, e.g. **Goal** (the `goal_grade` from profile).
- Inline editable rows below the stat strip:
  - Display name (3–20 chars, `[A-Za-z0-9_-]`, same validation as today)
  - Height (cm/in toggle wired to `unit_preference`; persists in cm via `saveBodyMeasurements`)
  - Ape index (cm with sign, ±)

#### 3.2 Climbing profile (data dashboard)

- Section card with icon + title.
- **Grade strip** — 3-column layout: Current → arrow → Goal. Colors by tier: V0–V3 teal, V4–V6 amber, V7–V9 terracotta, V10+ danger-red. The arrow gradient runs current → goal.
- **Training days picker** — 7-day strip (M T W T F S S). Active days highlighted with terracotta background and a small glowing dot under the letter. Click to toggle (persists immediately via `saveProfile`).
- **Attribute grid** — 3-column on desktop, 2-column on mobile. Cards for Experience, Discipline, Max route, Session length, Primary goal. Equipment and Weaknesses appear as wrapping chip tags (teal for equipment, amber for weaknesses).
- **`Edit climbing profile`** button — opens the existing `ProfileSetup` wizard pre-filled with current values, OR (simpler) inlines edit affordances within the section. We pick **inline editing** for v1 — clicking a card flips it into an editor with the existing field components from `ProfileSetup` (e.g., `NumberSlider`, multi-select chips). On blur or explicit save, persist via `saveProfile`.

#### 3.3 Plan / Subscription (premium card)

- Section card with icon + title.
- Inside: a `sub-hero` card with a layered terracotta gradient and a soft radial-glow burst in the top-right corner.
- Plan name + tier badge ("Free Trial" + `Trial` chip; "Pro" + `Active` chip; "Coaching" + `Coaching` chip; etc.).
- Sub-line: start date + end date if trial; next billing date if active.
- **Primary action button** — `Upgrade to Pro` (calls existing `createCheckoutSession('pro')`) for free/trial/expired users; `Manage subscription` (calls existing `openBillingPortal()`) for paid users. Sparkle icon, terracotta gradient, raised shadow that lifts on hover.
- **Trial progress bar** — only shown during trial. Track fills teal → terracotta as days elapse. Labels: "X of 14 days used" left, "Y days remaining" right.
- **Plan benefits** — three inline check bullets: Unlimited AI chat · Personalized training plans · Movement Analyzer.

#### 3.4 Security

- Two status-dot rows in compact pill cards (not full-width sections):
  - Email verification status. Green dot + "VERIFIED" pill if `user.email_verified`. Amber dot + `Resend verification` button if not. Uses existing `resendVerification` API.
  - Password. Always green dot. Right-side button `Change password` → navigates to `/forgot-password?email={user.email}`. Forgot-password page reads the `email` query param and pre-fills the input.

#### 3.5 Visibility (was: Privacy)

- One large card with a teal eye icon, heading "Show me on the leaderboard," explanatory text, and an oversized toggle (44 × 24 px). Toggle glows terracotta when ON.
- Wires to `setLeaderboardPrivate` (existing — verify in `api.js`; if not present, add a one-line wrapper around the existing backend `set_leaderboard_private`).

#### 3.6 Data

- Section card with icon + title.
- One row: "Request a data export" + sub "We'll email a copy of your sessions, training logs, and profile within 30 days." Button `Email a request` opens `mailto:mathewbudnik@gmail.com?subject=Data%20export%20request%20—%20{user.email}&body=…`. Fully functional via the user's mail client. No backend.

#### 3.7 About

- Three-column grid (single column on mobile). Each cell is a small dark card with a small uppercase label and content:
  - **Version** — `VITE_APP_VERSION` value, falling back to "dev". Shown as e.g. "0.4.2 · build {first 7 chars of `VITE_APP_COMMIT_SHA` or `dev`}".
  - **Legal** — three text links: Terms of Use, Privacy Policy, Disclaimer. Routes are the existing legal/about routes in the app.
  - **Support** — `Email support` link (`mailto:mathewbudnik@gmail.com`) and `Send feedback` link (also `mailto:` with a different subject).

#### 3.8 Danger zone

- Warmer styling: red-tinted gradient background, red border, faint hatched stripe pattern in the background (very low opacity).
- One destructive action: `Delete account`. Two-state UI inside this section:
  - **Collapsed** (default): heading + description + a red `I want to delete` button.
  - **Expanded** (after clicking the button): password input + `Permanently delete` button + `Cancel` button. Same flow as the current `DeleteAccountSection`, restyled.
- Browser `confirm()` before submit. On success: clear `sessionStorage.ct_token` + `localStorage.ct_token`, call `onLogout()`, `window.location.assign('/')`. Same logic as today.

---

## 4. Auth Pages (Forgot Password + Reset Password)

### `AuthShell` wrapper

Used by both pages. Provides:

- Full-viewport dark background with the same atmospheric gradient + dot-grid texture as the settings page.
- Centered card (max-width 440 px) with subtle backdrop blur and a soft radial glow at the top.
- Brand row at the top of the card: CT logo (32 × 32, gradient teal → terracotta) + "CoreTriage" wordmark (gradient text).
- Standard slots: `eyebrow`, `title` (can render gradient on emphasized words), `subtitle`, `children` (form), `helper` (footer link).
- Framer-motion fade-in on mount (`initial={{ opacity: 0, y: 8 }}, animate={{ opacity: 1, y: 0 }}, duration: 0.25`).

### Form styling (used by both pages)

- Label: 10 px / 700 weight / uppercase / `text-ct-moss`.
- Input: `bg-black/30 border-ct-hairline rounded-xl px-3.5 py-3 text-ct-cream`. On focus: terracotta border + soft 3 px terracotta glow ring.
- Primary button: terracotta gradient, with an arrow icon, lifts on hover with stronger shadow.
- Hint card below the form: subtle dark card with an info icon + small text (e.g., "Reset links expire in 60 minutes. They work once.").

### `ForgotPasswordPage`

- **Form state:**
  - Eyebrow: `ACCOUNT RECOVERY`
  - Title: "Forgot your **password**?" (gradient on *password*)
  - Subtitle: "No worries. Enter the email tied to your account and we'll send a link to set a new one."
  - Email input (reads `?email=` query param to pre-fill from the Security section's `Change password` button)
  - Primary button: `Send reset link` (with arrow icon)
  - Hint card: link expiry info
  - Helper line: "Remembered it? [Back to sign in](/)"
- **Submitted state:**
  - Animated email icon (teal soft background, pulse ring animation)
  - Title: "Check your inbox"
  - Body: "If an account exists for that address, a reset link is on its way. It'll arrive within a minute and expires in 60."
  - Email pill showing the address that was used
  - Secondary button: `Open Gmail` (links to `https://mail.google.com`). *Detection of the mail provider from the email domain is nice-to-have but out of scope; we always link to Gmail since that's the modal user.* — Actually, since this is GENERAL, link to `https://mail.{domain}` if it's a known provider, else fall back to a generic "Open your inbox" with no link. **Decision:** open `https://mail.google.com` if the domain is `gmail.com`, else hide the button. Cleaner than guessing.
  - Hint card: spam-folder reminder + a "try a different email" link that resets to the form state
  - Helper line: "Back to [sign in](/)"

### `ResetPasswordPage`

Same shell, simpler content:

- Eyebrow: `RESET PASSWORD`
- Title: "Set a new **password**" (gradient on *password*)
- Subtitle: "At least 8 characters, with a number and a symbol."
- Password input (`type="password"`)
- Primary button: `Set new password`
- Helper line: nothing extra — on success, navigate to `/login?reset=success` as before.
- **Token-missing state** (when `?token=` is empty): same shell, title "Invalid reset link," subtitle pointing to `/forgot-password`.

---

## 5. Data Flow and API

**No new backend.** All sections reuse existing endpoints:

| Surface | API call |
|---|---|
| Display name | `setDisplayName` (existing) |
| Avatar | `setAvatar` via `AvatarPickerModal` (existing) |
| Email verification | `resendVerification` (existing) |
| Body measurements | `saveBodyMeasurements` (existing) |
| Climbing profile | `getProfile` + `saveProfile` (existing) |
| Subscription | `openBillingPortal`, `createCheckoutSession` (existing) |
| Password change | navigate to `/forgot-password?email=…` (uses existing `forgotPassword`) |
| Leaderboard visibility | `setLeaderboardPrivate` — **verify in api.js**. If absent, add a one-line wrapper calling the existing backend endpoint. |
| Account deletion | `deleteAccount` (shipped Week 1) |
| Data export | client-side `mailto:` — no API call |

If `setLeaderboardPrivate` doesn't exist in `api.js`, add:

```js
export const setLeaderboardPrivate = (private_) =>
  request('PATCH', '/api/auth/me/leaderboard-private', { private: private_ })
```

(Verify the backend endpoint name first.)

---

## 6. Loading and Error States

- Page-level: `Suspense` fallback (existing `RouteLoading` component) while the route chunk loads.
- Profile data is read from the `user` prop already passed by `App.jsx` (no additional fetch). Climbing profile and stats need a `getProfile()` + `getTrainingStats()` fetch on mount with a small `Loader2` spinner inside the affected sections only — the rest of the page renders immediately.
- Save actions show inline spinners on their respective buttons (existing pattern). Errors surface as toasts via the existing `onToast` handler.
- Edit-conflict: optimistic update + revert on error (matches the existing `handleSaveName` pattern in `AccountMenu`).

---

## 7. Accessibility

- All interactive elements have keyboard focus rings (terracotta tint on focus, matching the existing input style).
- Sidebar nav is a `<nav>` with `aria-label="Settings sections"`; each anchor uses an in-page hash link, so keyboard `Tab` + `Enter` navigates as expected.
- Inline editors expose `aria-label` matching their visual label.
- Toggle uses `role="switch"` + `aria-checked`.
- Danger-zone destructive button has `aria-describedby` pointing at the help text.
- Reduced motion: respect `prefers-reduced-motion: reduce` — disable framer-motion fade-in and any pulse animations.

---

## 8. Mobile Considerations

- Below 920 px viewport: sidebar nav hidden, sections stack vertically with the same internal layouts.
- Hero stats grid collapses to 2 × 2 below 600 px.
- About-grid collapses to single column below 720 px.
- Inputs and toggles already use min 16 px font on mobile to prevent iOS zoom-on-focus.

---

## 9. Testing

- **Vitest unit tests:** smoke-render `<SettingsPage>` with a mock user, assert each section's heading is present; render the `AuthShell` with title and verify it composes; render `ForgotPasswordPage` with `?email=test@example.com` and confirm the input is pre-filled.
- **No new backend tests** — endpoints reuse existing tested helpers.
- **Manual smoke test:**
  - Click avatar → dropdown opens → `Settings` link navigates to `/settings`.
  - Each section loads with real data from the user account.
  - Each interactive control persists correctly (display name, height/ape, leaderboard toggle, training days).
  - `Change password` button navigates to `/forgot-password?email=…` and pre-fills.
  - Delete account flow completes end-to-end on a throwaway user.
  - Forgot-password form on mobile renders without layout shift; success state shows the email pill correctly.

---

## 10. File-by-File Touch List

**New files:**
- `frontend/src/components/settings/SettingsPage.jsx`
- `frontend/src/components/settings/SettingsSidebar.jsx`
- `frontend/src/components/settings/SettingsSection.jsx`
- `frontend/src/components/settings/sections/ProfileHero.jsx`
- `frontend/src/components/settings/sections/ClimbingProfileSection.jsx`
- `frontend/src/components/settings/sections/SubscriptionSection.jsx`
- `frontend/src/components/settings/sections/SecuritySection.jsx`
- `frontend/src/components/settings/sections/PrivacySection.jsx`
- `frontend/src/components/settings/sections/DataSection.jsx`
- `frontend/src/components/settings/sections/AboutSection.jsx`
- `frontend/src/components/settings/sections/DangerZoneSection.jsx`
- `frontend/src/components/auth/AuthShell.jsx`

**Modified files:**
- `frontend/src/App.jsx` — add lazy `SettingsPage` import + route.
- `frontend/src/components/AccountMenu.jsx` — slim down dropdown; add `Settings` link; remove `DeleteAccountSection` import and render.
- `frontend/src/components/auth/ForgotPasswordPage.jsx` — rewrite using `AuthShell`; read `?email=` param.
- `frontend/src/components/auth/ResetPasswordPage.jsx` — rewrite using `AuthShell`.
- `frontend/src/api.js` — add `setLeaderboardPrivate` if missing.

**Deleted:**
- `frontend/src/components/settings/DeleteAccountSection.jsx` — logic moves into `DangerZoneSection.jsx`.

---

## 11. Out of Scope (Explicit)

The following are intentionally NOT in this spec and will not be implemented in this plan:

- Email change flow.
- Two-factor authentication.
- Notification preferences.
- Sign-out-everywhere.
- Real backend data-export endpoint (Plan B may add).
- `created_at` / `last_login` display.
- Settings sub-routes.
- Theme switching.
- Language preferences.
- A "premium-tier-only" badge anywhere.

---

## Risks and Open Questions

1. **`setLeaderboardPrivate` API existence.** Need to verify before implementation. If the backend doesn't expose a partial-update endpoint for that flag, we either add one (small backend touch — acceptable scope creep) or call the larger `saveProfile` with all fields. Plan should resolve this in its first task.

2. **`getUserHardest` for the hero stat.** Need to confirm this endpoint exists and returns a grade we can display. If not, fall back to showing the user's `max_grade_boulder` or `max_grade_route` directly from profile.

3. **Inline editing in Climbing profile.** Pulling the `ProfileSetup` wizard's individual field components into a different host may surface dependencies on wizard step state. If too entangled, fall back to "Edit climbing profile" opening a focused modal that wraps `ProfileSetup` in edit mode. Decision deferred to the implementation plan's investigation step.

4. **Sessions count for the stat strip.** No dedicated count endpoint today. Either fetch a `limit=1000` and use length (cheap-ish), or add a tiny `/api/sessions/count` endpoint (scope creep). Plan should pick the simplest approach that doesn't degrade page load.

---

## Self-Review

- **Placeholder scan:** none. Each section names concrete components, endpoints, and behaviors.
- **Internal consistency:** Section 1 lists file structure; sections 3 and 4 describe those files' behavior; section 10 reconfirms. `DeleteAccountSection` removal mentioned in three places consistently. AccountMenu dropdown changes described once authoritatively in section 2.
- **Scope check:** Single implementation plan can ship this (~10–14 tasks). Each section is small and independent. Auth pages share `AuthShell`, so they ship together.
- **Ambiguity check:**
  - "Climbing since" stat replaced with "Goal" — explicit decision recorded.
  - Inline vs modal editing for Climbing profile — explicit decision (inline first, modal fallback) recorded as risk #3.
  - `setLeaderboardPrivate` — explicit fallback recorded as risk #1.

Spec is concrete and implementable.
