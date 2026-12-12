# Dark redesign, phase 1: foundation and shell

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every screen of the real app is dark and readable, with the glass sidebar and tab bar and the shared motion pieces in place, before any screen's layout is rebuilt.

**Architecture:** One token module (`src/styles/tokens.js`) holds the dark palette. `index.css` exposes it as CSS variables (RGB channels), `tailwind.config.js` points every colour name at those variables, and the shared CSS classes (`ct-surface`, `ct-glass`, buttons, type roles) are rewritten dark. Components using Tailwind colour names then go dark untouched; a guard test finds the hard-coded light colours left in components, which are swept by hand. The shell gets the mockup's glass sidebar and tab bar, and the spike's `Ring`, `CountUp`, `Segmented` and motion helpers become real components for later phases.

**Tech Stack:** React 18, Vite, Tailwind 3, framer-motion 11, Vitest + Testing Library, Phosphor icons via `src/icons.jsx`.

**Spec:** `docs/superpowers/specs/2026-12-11-dark-redesign-design.md`. Visual reference: `frontend/src/spike/` on branch `spike/dark-mockup` (served at `/mockup`), screenshots in `docs/mockups/`. The spike is a picture, not code to copy: it uses inline styles and sample data.

## Global Constraints

- Palette, exactly: `bg #08090a`, `card #121414`, `tile #1a1d1d`, `line #262a2a`, `text #f4f4f2`, `muted #9a9f9c`, `faint #808683`, `primary #3ddc84`, `on-primary #04130b`, `accent #ff7a3d`.
- Contrast: body text 4.5:1 against `card` and `tile`; large text and icons 3:1.
- Glass, exactly: `rgba(30,34,34,0.52)`, `backdrop-filter: blur(28px) saturate(180%)`, `1px solid rgba(255,255,255,0.08)` border, `inset 0 1px 0 rgba(255,255,255,0.12)` top edge. Cards are solid `card`, not glass.
- Dark only. No light theme, no theme switch.
- Icons from `src/icons.jsx` only. Selected nav item: `weight="fill"` in `primary`; otherwise regular in `muted`. No emojis.
- Card and stat-tile titles: 11px, 700, uppercase, 0.12em tracking, `muted`. Capitals nowhere else.
- Nothing glows: no coloured drop-shadows or glow on rings, buttons, the picked body region or anything else. No gradient text or buttons. The only gradient is a dark scrim on photos.
- Kept motion (user decision 2026-12-11): cards lift 2px on hover, buttons grow 3% on hover, press scale 0.97, a small settle bounce on bars, toasts and check marks, and a once-per-load card stagger 40 to 80ms apart. Cut: glows, blur on text or pages, pulsing or looping animation (the assistant's typing indicator is the one exception).
- Page change: slide 24 to 28px from the side of the tab you came from, with opacity, 240 to 300ms. No blur.
- `prefers-reduced-motion`: fills jump to their value, slides become fades. `prefers-reduced-transparency`: glass becomes solid `card`.
- No em dashes in UI text. No invented numbers on screen.
- Files under 500 lines. Never commit secrets. No `Co-Authored-By` trailer (project CLAUDE.md).

## Review Focus

1. **Text on coloured fills.** `text-cream` (39 uses) sits on `bg-accent`/`bg-accent-deep` (28, green, fine with `cream → on-primary`), `bg-danger`/`bg-red-500/90` (3, dark text on red, fine), and `bg-ink/10` (3, which becomes dark text on a dark translucent fill: unreadable). Expected: those 3 switch to `text-text`. Pinned by the contrast test in Task 1 and a check in Task 5.
2. **Reduced transparency and no backdrop-filter.** Glass over dark content with no blur becomes see-through text soup. Expected: solid `card`. Pinned by the CSS test in Task 2.
3. **Modals, menus and date pickers** keep light backgrounds through inline `rgba(255,…)` values. Expected: dark, legible. Pinned by the guard test in Task 5.
4. **Charts and SVGs** drawn with `INK` (`#1c1a16`) strokes become invisible on black (`lib/skills.js` fallback, `BodyDiagram`, `Pentagon`, `ProgressTrendGraph`). Expected: strokes in `text` or `muted`. Pinned by Task 4's tests and Task 5's guard.
5. **Phone notch and home indicator.** The browser UI colour stays beige (`theme-color #f2ede2`) and shows a light strip above the dark app. Expected: `#08090a`. Pinned by Task 1's test.

---

## Branch

Before starting, commit the spike, its screenshots, the spec and this plan to `spike/dark-mockup` (with the user's OK), so the reference exists in git. Then work on a new branch `redesign/dark-phase-1` cut from that commit, and as its first commit remove `frontend/src/spike/` and revert the `/mockup` block in `src/main.jsx`, keeping `docs/`. The spike stays readable on `spike/dark-mockup`.

### Task 1: Dark tokens, CSS variables and the Tailwind re-point

**Files:**
- Create: `frontend/src/styles/tokens.js`
- Create: `frontend/src/styles/tokens.test.js`
- Modify: `frontend/src/index.css` (`:root` block, `body`, `body::before`, focus, selection, scrollbar)
- Modify: `frontend/src/styles/brand-tokens.css`
- Modify: `frontend/tailwind.config.js` (`colors`, `boxShadow`, `borderColor`)
- Modify: `frontend/index.html` (`theme-color`)

**Interfaces:**
- Produces: `export const COLORS` (keys `bg, card, tile, line, text, muted, faint, primary, onPrimary, accent, danger`, hex strings) and `export function contrast(fgHex, bgHex): number` (WCAG ratio) from `src/styles/tokens.js`. CSS variables `--ct-<kebab-key>` holding space-separated RGB channels (e.g. `--ct-bg: 8 9 10`).
- Tailwind names after this task. New: `bg, card, tile, line, text, muted, faint, primary, on-primary, orange, danger` (`orange` is `COLORS.accent`; in Tailwind the word `accent` stays a legacy alias for green, see below). Legacy names kept as aliases so existing classes keep working: `paper, panel → bg`; `side, panel2 → tile`; `ink → text`; `ink-soft → muted`; `ink-muted → faint`; `cream → on-primary`; `accent, accent-deep, sage, sage-deep, accent2 → primary`; `accent-tint → primary / 0.12`; `ochre, accent3 → orange`; `line-strong → #34393a`. Note: the spec calls the orange "accent", but **every existing `bg-accent`, `text-accent`, `ring-accent` and `border-accent` was green and must stay green**, so Tailwind `accent` reads `--ct-primary`, and the orange is reached only as `orange`. In JS and CSS, `COLORS.accent` and `--ct-accent` are the orange; only the Tailwind class name `accent` is green. 

- [ ] **Step 1: Write the failing tests** in `src/styles/tokens.test.js`:

```js
import { readFileSync } from 'node:fs'
import { it, expect } from 'vitest'
import { COLORS, contrast } from './tokens'

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ')

it('text tokens pass 4.5:1 on card and tile', () => {
  for (const fg of ['text', 'muted', 'faint']) for (const bg of ['card', 'tile'])
    expect(contrast(COLORS[fg], COLORS[bg])).toBeGreaterThanOrEqual(4.5)
})
it('on-primary passes on primary; primary and accent pass 3:1 on card', () => {
  expect(contrast(COLORS.onPrimary, COLORS.primary)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(COLORS.primary, COLORS.card)).toBeGreaterThanOrEqual(3)
  expect(contrast(COLORS.accent, COLORS.card)).toBeGreaterThanOrEqual(3)
})
it('danger is not mistaken for accent', () => {
  expect(COLORS.danger).not.toBe(COLORS.accent)
  expect(contrast(COLORS.danger, COLORS.card)).toBeGreaterThanOrEqual(4.5)
})
it('index.css variables match tokens.js', () => {
  for (const [k, v] of Object.entries(COLORS)) {
    const name = '--ct-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
    expect(css).toContain(`${name}: ${rgb(v)};`)
  }
})
it('the contour map is gone and the browser bar is dark', () => {
  expect(css).not.toContain('topo.svg')
  expect(html).toContain('<meta name="theme-color" content="#08090a"')
})
```

- [ ] **Step 2: Run** `cd frontend && npx vitest run src/styles/tokens.test.js`. Expected: FAIL, `Cannot find module './tokens'`.

- [ ] **Step 3: Implement `tokens.js`** with the Global Constraints palette and `contrast()` (WCAG relative luminance). Pick `danger` as a red at least 4.5:1 on `card`, clearly redder and darker in feel than `#ff7a3d`; `#ff5a5f` is a starting point, so check it with the test.

- [ ] **Step 4: Rewrite the `:root` block of `index.css`** to define one `--ct-*` channel variable per token and drop the old `--color-*`, `--tier-*` and `--ct-accent-*` variables after grepping that nothing reads them (`grep -rn "var(--tier\|var(--color-\|--ct-accent" src`; repoint any reader to the new variable). Set `body` to `rgb(var(--ct-bg))` and `rgb(var(--ct-text))`, delete the `body::before` contour map, set focus to `primary`, selection to `primary / 0.28`, the scrollbar thumb to `rgba(255,255,255,0.16)`, and add `color-scheme: dark` on `:root` so native inputs and scrollbars are dark. Mirror the palette in `brand-tokens.css` (its header says to keep it in sync).

- [ ] **Step 5: Re-point `tailwind.config.js`.** Import `COLORS` from `./src/styles/tokens.js` only for the file comment; every colour entry is `rgb(var(--ct-…) / <alpha-value>)` so opacity modifiers like `bg-primary/10` work. Apply the alias list above. Replace `boxShadow.frost` with `0 1px 0 rgba(255,255,255,0.04) inset, 0 10px 30px rgba(0,0,0,0.35)` and `float` with the glass shadow `inset 0 1px 0 rgba(255,255,255,0.12), 0 10px 40px rgba(0,0,0,0.45)`. `borderColor.outline` becomes `line`. Keep the `skill` colours for Task 4.

- [ ] **Step 6: Set `theme-color` to `#08090a`** in `index.html`.

- [ ] **Step 7: Run** `npx vitest run src/styles/tokens.test.js` (PASS), then `npm test` and `npm run build` (both pass; `lib/skills.test.js` still passes because skill colours are untouched until Task 4).

- [ ] **Step 8: Measure what is left.** Run `npm run dev`, open `/home`, `/train`, `/progress`, `/coach` and `/recover` at 390px and 1440px wide, and save screenshots to `docs/mockups/phase1-before-sweep/`. List in the PR description each place that is still light or unreadable; Task 5 works from that list.

- [ ] **Step 9: Commit** `git commit -m "redesign: dark colour tokens behind every Tailwind colour"`.

### Task 2: Dark surfaces, glass, buttons and type roles

**Files:**
- Modify: `frontend/src/index.css` (`@layer components` and the three media blocks)
- Create: `frontend/src/styles/surfaces.test.js`

**Interfaces:**
- Consumes: `--ct-*` variables (Task 1).
- Produces: classes `ct-surface` (solid card, radius 20, `line` border), `ct-surface-hero` (same, used for hero cards), `ct-surface-flat` (`tile` fill), `ct-glass` and `ct-glass-sheet` (the Global Constraints glass), `ct-scrim` (`rgba(0,0,0,0.55)` plus 6px blur), `ct-label` (the card-title style), `btn-primary` (`primary` fill, `on-primary` text, 800 weight), `btn-secondary` (`tile` fill, `text`), `btn-danger`, `input-base` (`tile` fill, `line` border, `primary` focus ring). Type roles `ct-title`, `ct-display`, `ct-stat-num`, `ct-body`, `ct-meta`, `.ct-answer` re-coloured to `text`/`muted`/`faint`; `ct-eyebrow` becomes sentence-case `muted` 13px (it is used in 13 files, and capitals are reserved for `ct-label`).

- [ ] **Step 1: Write the failing test** `src/styles/surfaces.test.js`. It reads `index.css` as text and asserts:
  - the `.ct-glass` rule contains `rgba(30,34,34,0.52)` and `blur(28px) saturate(180%)`;
  - inside `@media (prefers-reduced-transparency: reduce)` and inside `@supports not (...)`, `.ct-glass`, `.ct-glass-sheet`, `.ct-surface` and `.btn-secondary` get `rgb(var(--ct-card))` and `backdrop-filter: none`;
  - `.btn-primary` uses `rgb(var(--ct-on-primary))` for text;
  - no rule in `@layer components` contains `rgba(255,252,246`, `#fffcf6`, `#f7f3ea`, `#1c1a16`, `#48433a` or `#6b6455`;
  - no `drop-shadow(` and no `box-shadow` with a coloured (non-black, non-white) rgba anywhere in the file.

- [ ] **Step 2: Run** `npx vitest run src/styles/surfaces.test.js`. Expected: FAIL on the old light values.

- [ ] **Step 3: Rewrite the component classes** listed under Produces. `btn-primary` drops its green glow shadow (nothing glows). Touch devices (`@media (hover: none)`) keep a smaller blur, 16px, for performance.

- [ ] **Step 4: Run** the test (PASS), `npm test`, `npm run build`.

- [ ] **Step 5: Commit** `git commit -m "redesign: dark cards, glass, buttons and type roles"`.

### Task 3: Shared motion pieces

**Files:**
- Modify: `frontend/src/lib/motion.js`
- Create: `frontend/src/components/ui/Ring.jsx`, `CountUp.jsx`, `Segmented.jsx`, `CardLabel.jsx`
- Create: `frontend/src/components/ui/Ring.test.jsx`, `CountUp.test.jsx`, `Segmented.test.jsx`
- Create: `frontend/src/lib/motion.test.js`

**Interfaces:**
- Produces, in `lib/motion.js` (existing exports unchanged):
  - `TIMING.ring = { duration: 1.5, ease: [0.65, 0, 0.35, 1] }` for rings and count-ups. `TIMING.fill` (0.5s) stays as it is for existing bars and Tailwind's `duration-fill`.
  - `SPRING.settle = { type: 'spring', duration: 0.5, bounce: 0.18 }` for bars, toasts and check marks.
  - `PAGE = { enter: (d) => ({ opacity: 0, x: d * 24 }), center: { opacity: 1, x: 0 }, exit: (d) => ({ opacity: 0, x: d * -24 }) }`, transition `TIMING.standard`.
  - `HOVER_LIFT = { whileHover: { y: -2 }, whileTap: { scale: 0.97 }, transition: SPRING.tab }` and `HOVER_GROW = { whileHover: { scale: 1.03 }, whileTap: { scale: 0.97 }, transition: SPRING.tab }`.
  - `stagger(i: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { ...TIMING.standard, delay: Math.min(i, 6) * 0.06 } })`.
- Produces components:
  - `Ring({ size: number, stroke: number, pct: number /* 0-100 */, color: string, track?: string, delay?: number, children })`. SVG, round caps, track `line`, `pathLength` from 0 to `pct/100` over `TIMING.ring`; opacity 0 when `pct` is 0 (no orange dot from the round cap); no filter or glow. `role="img"` and an `aria-label` prop.
  - `CountUp({ to: number, delay?: number })`: counts from 0 over `TIMING.ring`, tabular figures; renders `to` immediately under reduced motion.
  - `Segmented({ value: string, options: Array<{ value: string, label: string }>, onChange: (v) => void, id: string })`: glass pill, the selected pill slides via `layoutId={id}`, buttons with `role="tab"` and `aria-selected`.
  - `CardLabel({ children, color? })`: renders `<p className="ct-label">`.

- [ ] **Step 1: Write the failing tests.**
  - `motion.test.js`: `stagger(10).transition.delay === 0.36`; `stagger(0).transition.delay === 0`; `PAGE.enter(1).x === 24` and `PAGE.enter(-1).x === -24`; `PAGE.enter(1)` has no `filter` key; `SPRING.settle.bounce === 0.18`; `TIMING.ring.duration === 1.5`; `TIMING.fill.duration === 0.5`.
  - `Ring.test.jsx`: renders `role="img"` with the given label; with `pct={0}` the progress circle has opacity 0 once animations are skipped (`MotionGlobalConfig.skipAnimations = true` in `beforeAll`); no element has a `filter` attribute or style.
  - `CountUp.test.jsx`: with skipAnimations on, `<CountUp to={82} />` shows `82`.
  - `Segmented.test.jsx`: renders two tabs; the one matching `value` has `aria-selected="true"`; clicking the other calls `onChange` with its value.

- [ ] **Step 2: Run** `npx vitest run src/lib/motion.test.js src/components/ui`. Expected: FAIL, modules not found.

- [ ] **Step 3: Implement** the motion additions and the four components (reference: `src/spike/ui.jsx` on `spike/dark-mockup`, minus its drop-shadow and its 4px page blur).

- [ ] **Step 4: Run** the tests (PASS), `npm test`, `npm run build`.

- [ ] **Step 5: Commit** `git commit -m "redesign: ring, count-up, segmented control and motion helpers"`.

### Task 4: Dark data colours

**Files:**
- Modify: `frontend/src/lib/skills.js`, `lib/skills.test.js`, `lib/tier.js`, `lib/sessionType.js`, `lib/styleColors.js`, `tailwind.config.js` (`skill`)
- Create: `frontend/src/lib/dataColors.test.js`

**Interfaces:**
- Keeps every export's shape (`{ c, light, deep }` and `skill.color`). For dark: `c` is the readable mark colour on `card`, `light` is the brighter version (used for text on dark chips), `deep` is a dark fill for chip backgrounds. `lib/skills.js` `INK` fallback becomes `COLORS.text`.

- [ ] **Step 1: Write the failing test** `dataColors.test.js`: for every entry in the skill, tier, session-type and style-colour maps, `contrast(c, COLORS.card) >= 3`, and `contrast(light, deep) >= 4.5` (text on its own chip). Update `skills.test.js` so its expectations import from `SKILLS` instead of repeating hex, and the unknown-skill fallback expects `COLORS.text`.

- [ ] **Step 2: Run** `npx vitest run src/lib`. Expected: FAIL on the dark-on-dark entries (most `c` values, all `light`/`deep` pairs).

- [ ] **Step 3: Lift each hue for black**, the way the logo green went from `#2f7d5b` to `#3ddc84`: same hue, higher lightness and saturation for `c`; `light` lighter still; `deep` near `#1a1d1d` tinted with the hue. Keep hues distinct from each other and keep grade order readable (V0 green through V10 deep red).

- [ ] **Step 4: Run** `npx vitest run src/lib` (PASS), `npm test`, `npm run build`.

- [ ] **Step 5: Commit** `git commit -m "redesign: grade, skill and session colours lifted for the dark base"`.

### Task 5: Sweep hard-coded light colours out of components

**Files:**
- Create: `frontend/src/styles/noLightColors.test.js`
- Modify: whatever the test and Task 1's screenshot list name. Known heavy files: `components/train/ExerciseTimer.jsx`, `components/triage/PainSlider.jsx`, `components/log/SessionDetailsPanel.jsx`, `components/BodyDiagram.jsx`, `components/triage/TriageHero.jsx`, `components/triage/QualifierChip.jsx`, `components/identity/Pentagon.jsx`, `components/ui/TextureDefs.jsx`, `lib/poseDrawing.js`, and the 8 `bg-white`/`bg-black` uses.

**Interfaces:**
- Consumes: `COLORS` (Task 1) for inline styles and SVG attributes that cannot take a Tailwind class: `import { COLORS } from '../styles/tokens'`.

- [ ] **Step 1: Write the guard test** `noLightColors.test.js`. It walks `src/**/*.{js,jsx}` (skipping tests, `src/spike/`, and `src/styles/tokens.js`) and fails, listing file and line, on:
  - any of the old palette hexes: `#f2ede2 #ebe5d8 #d3c7aa #fffcf6 #f6f1e6 #fffdf8 #1c1a16 #48433a #6b6455 #2f7d5b #1f5a40 #3c7a4e #2c5e3b #c98a12 #b8321f #f7f3ea`;
  - `rgba(255,252,246`, `rgba(250,247,240`, `rgba(28,26,22`, `rgba(28, 26, 22`, `rgba(251,248,241`;
  - the classes `bg-white` and `text-black`;
  - `drop-shadow(` (nothing glows).
  An allowlist object maps `file → reason` for any value that must stay (for example `poseDrawing.js` skeleton colours drawn over video, if they read well there). Each allowlist entry must name the reason.

- [ ] **Step 2: Run** `npx vitest run src/styles/noLightColors.test.js`. Expected: FAIL with the offender list. That list plus the Task 1 screenshot notes is the work for this task.

- [ ] **Step 3: Fix offenders one folder at a time** (`components/ui`, `shell`, `triage`, `train`, `log`, `identity`, `hub`, `settings`, `auth`, top-level `components`, then `lib`). Use Tailwind names where a class works; `COLORS.*` in inline styles and SVG. Text on `primary` or `orange` fills is `on-primary`. The three `text-cream` uses on `bg-ink/10` become `text-text`. `TextureDefs` patterns use `COLORS.line` and `COLORS.muted`. Photos keep their current files (new photos are open question 1 in the spec); `Photo.jsx` placeholder becomes `bg-tile` and drops `shadow-frost`. Commit after each folder: `git commit -m "redesign: dark <folder>"`.

- [ ] **Step 4: Run** the guard (PASS), `npm test`, `npm run build`, `npm run lint` (no new errors).

### Task 6: The glass shell

**Files:**
- Modify: `frontend/src/components/shell/AppShell.jsx`, `Sidebar.jsx`, `NavItem.jsx`, `BottomNav.jsx`, `Header.jsx`, `SpecimenCard.jsx`
- Create: `frontend/src/components/shell/Ambient.jsx`
- Create: `frontend/src/components/shell/BottomNav.test.jsx`, `Sidebar.test.jsx`, `Ambient.test.jsx`
- Create: `frontend/src/components/shell/RouteTransition.jsx`, `RouteTransition.test.jsx`
- Modify: `frontend/src/App.jsx` (lines ~454-492: replace the inline `AnimatePresence`/`motion.div` wrapper with `RouteTransition`; App.jsx is at 499 lines, so this must shrink it)

**Interfaces:**
- Consumes: `ct-glass`, `ct-label` (Task 2), `PAGE`, `SPRING.tab` (Task 3).
- Produces: `Ambient({ tab: string })`. A fixed, `aria-hidden`, pointer-events-none layer at the top of the page showing `/photos/<name>.webp` with `filter: blur(70px) saturate(1.4)` and opacity 0.22, so the glass has something to blur. `name` comes from `{ home: 'home', train: 'train', coach: 'coach', recover: 'recover' }[tab] ?? 'home'`. Hidden under reduced transparency.
- Produces: `RouteTransition({ routeKey: string, children })`. Wraps children in `AnimatePresence mode="wait" initial={false} custom={dir}` and a `motion.div` keyed on `routeKey` with `PAGE` variants. `dir` is 1 when `routeKey` sits later than the previous key in `NAV_ORDER = ['home','train','progress','coach','recover']`, -1 when earlier, and 1 for keys not in the list. The existing `<Routes location={location}>` stays inside it, so the exiting page keeps rendering the old route.
- Five nav items stay as they are today (Home, Train, Progress, Coach, Recover) with their routes.

- [ ] **Step 1: Write the failing tests** (wrap renders in `MemoryRouter`):
  - `BottomNav.test.jsx`: at `/train`, the Train link has `aria-current="page"` and its icon has `data-active="true"` (the nav passes `data-active={isActive}` to the icon alongside `weight`); the other four have `data-active="false"`.
  - `Sidebar.test.jsx`: the CoreTriage wordmark and logo image render; the active row gets the fill icon; the safety line "Severe pain, numbness, or a pop you heard: see a professional." is still present.
  - `RouteTransition.test.jsx`: export the pure helper `routeDirection(prev, next): 1 | -1` and test `('home','coach') === 1`, `('coach','home') === -1`, `('home','settings') === 1`.
  - `Ambient.test.jsx`: `tab="coach"` renders `coach.webp`; an unknown tab renders `home.webp`; the root has `aria-hidden="true"`.

- [ ] **Step 2: Run** `npx vitest run src/components/shell`. Expected: FAIL (fill weight on Sidebar rows already exists, Ambient does not).

- [ ] **Step 3: Restyle the shell to the mockup** (`docs/mockups/desktop-home.jpg`, `phone-home-and-check.png`):
  - Sidebar: a floating glass panel (`m-3.5 rounded-[26px] ct-glass`), logo image plus wordmark, nav rows with the active pill sliding between rows via `layoutId="side-pill"` and `SPRING.tab`, active icon filled in `primary`, inactive `muted`. Rows nudge 3px right on hover. Coaching link, safety line and footer links stay, re-coloured.
  - BottomNav: glass capsule (`rounded-[33px] h-[66px]`), active lens `bg-white/[0.09]`, active icon fill in `primary`, label `text`; inactive `faint`. The icon does a one-time small pop when its tab becomes active (`SPRING.settle`).
  - Header: glass, title 800 weight; the Log button is `btn-primary`.
  - Render `<Ambient tab={activeTabId} />` first inside `AppShell`.
  - In `App.jsx`, replace the inline wrapper with `<RouteTransition routeKey={location.pathname.split('/')[1] || 'root'}>` around the unchanged `<Routes location={location}>`, and update the comment above it.

- [ ] **Step 4: Run** the shell tests (PASS), `npm test`, `npm run build`.

- [ ] **Step 5: Commit** `git commit -m "redesign: glass sidebar, tab bar and page slides"`.

### Task 7: Check the whole app against the spec

**Files:** none new, unless fixes are needed.

- [ ] **Step 1: Screenshots.** `npm run dev`, then each route (`/`, `/home`, `/train`, `/progress`, `/coach`, `/recover`, the history and settings views, the auth modal, the log-a-session sheet, an injury check through to a diagnosis) at 390px and 1440px. Save to `docs/mockups/phase1-after/`.
- [ ] **Step 2: Reduced motion and transparency.** Repeat three of the screens with the browser emulating `prefers-reduced-motion: reduce` and `prefers-reduced-transparency: reduce`. Expected: no slides (fades only), rings at their value, glass solid.
- [ ] **Step 3: Slop checklist.** Walk the spec's "Anti-goals" list against the screenshots: no glows, no gradient text or buttons, no emojis, capitals only in card labels, no em dashes in UI text, two hues plus data colours. Run the `design-motion-principles` skill in audit mode on the shell. Fix what fails and commit.
- [ ] **Step 4: Final run.** `npm test`, `npm run build`, `npm run lint`. All pass. Open the PR with the before and after screenshots and Task 1's list.
