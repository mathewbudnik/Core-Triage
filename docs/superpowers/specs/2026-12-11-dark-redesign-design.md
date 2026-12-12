# CoreTriage dark redesign

Replaces the "frosted paper" look in `2026-12-06-design-language.md`. Where the two disagree, this one wins. Its type scale, spacing, radii and motion tokens still hold unless changed below.

The approved reference is the throwaway mockup on branch `spike/dark-mockup` (`frontend/src/spike/`, served at `/mockup`). Screenshots are in `docs/mockups/`. The mockup is a picture of the target, not code to copy: it uses inline styles and sample data.

## Why

The light, warm build read as bland: muted sepia stock photos, a contour map used as wallpaper, and screens that all looked like "photo, headline, green button". Hand-drawn SVG art and marked-up photos were tried and rejected as amateur. The user wants CoreTriage to look and feel like a proven, polished fitness product. On 2026-12-11 they picked a dark, Whoop-style direction and called the mockup "infinitely better".

Whoop is the model because its loop ("how recovered am I, how hard can I push today") is CoreTriage's loop in another sport.

## Goals

- Every screen in the app, phone and desktop, moves to the dark look in the mockup.
- Two colours: logo green as primary, burnt orange as accent, on a near-black base.
- Big glanceable numbers on simple cards; data that animates to its value.
- Dark liquid glass on the chrome: sidebar, tab bar, sheets, toasts, segmented controls.
- Solid icons for the selected state, regular icons otherwise.
- Motion that makes navigation and tapping feel good, within the anti-slop rules below.
- Nothing that reads as AI-made.

## Non-goals

- No new features beyond what the mockup shows of existing ones. The only new thing is Readiness, and it waits on a decision (open question 1).
- No changes to triage logic, rehab content, the training-plan generator or the API, except what Readiness needs.
- No light mode. Dark only (decision below).
- No hand-drawn illustration of any kind.

## Anti-goals: the AI-slop checklist

The redesign fails, however good it looks, if any of these ship. Every phase ends by checking its screens against this list.

**Visual**
- No gradient text, gradient buttons or gradient washes. The only gradient allowed is the dark scrim over a photo, there to keep text readable.
- No glow blobs or decorative blurred colour behind content. The blurred photo behind the glass chrome is the one exception. Nothing glows: not rings, not the picked body region, not buttons.
- No emojis. Icons come from `frontend/src/icons.jsx` only.
- No hand-drawn SVG illustrations, mascots or drawn-on photos.
- No left-border accent cards, no pill soup (at most one tag per card), no box inside a box inside a box.
- No more than two hues. Green and orange do the talking. Grade colours (`lib/tier.js`) and the skill colours stay only where they carry data (the grade chip, the pentagon), and get dark-mode versions.
- Spaced-out capital labels are short titles for a card or a stat tile (see Type), at most a few words. Never in buttons, body copy or sentences.

**Copy**
- No em dashes in UI text. Plain, specific, first person for coaching ("I set routes for a living").
- No invented numbers in production. Every figure on screen comes from the user's data. An empty state says so plainly instead of showing a sample.
- No hype words ("unlock", "supercharge", "journey", "level up").

**Motion**
- No motion without a cause. Everything that moves either shows a change of state (a tab changed, a value arrived, a block was ticked) or shows where something came from (a card expanding into its detail).
- No looping animation, except the typing indicator while the assistant is actually working.
- Entrance choreography plays once when a screen first loads, never again on every scroll or re-render.
- The kept motion (hover lift, small settle bounce, entrance stagger) is applied the same way on every screen through shared helpers, not picked per screen.
- Respect `prefers-reduced-motion` (fills jump to their value, slides become fades) and reduced transparency (glass becomes solid).

## Decisions

### Colour

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#08090a` | Page |
| `card` | `#121414` | Cards |
| `tile` | `#1a1d1d` | Wells inside cards, inactive chips |
| `line` | `#262a2a` | Dividers, empty ring and bar tracks |
| `text` | `#f4f4f2` | Primary text |
| `muted` | `#9a9f9c` | Secondary text |
| `faint` | `#808683` | Tertiary text. Lifted from the mockup's `#5f6462`, which is 3.1:1 on `card`; this is 5.0:1 on `card` and 4.6:1 on `tile` |
| `primary` | `#3ddc84` | Logo green, lifted for black. Primary buttons, selected states, good values |
| `on-primary` | `#04130b` | Text on green |
| `accent` | `#ff7a3d` | Burnt orange, lifted for black. Injuries, warnings, high load, the thing to watch |
| `danger` | to be picked in phase 1 | Red-flag symptoms only; must be clearly different from `accent` in lightness as well as hue |

Today `tailwind.config.js` holds most colours as literal hex; only `accent` reads a CSS variable. Phase 1 moves every colour to CSS variables in `index.css` and `styles/brand-tokens.css` and points the Tailwind names (`paper`, `card`, `ink`, `line`, `accent` and so on) at them, so components using those classes go dark without being touched. The rest still need hand work: about 225 hex values in components and `lib/`, 64 `rgba(` values, 8 `bg-white`/`bg-black` classes, the `frost` and `float` shadows (built on bright white highlights), `cream`, `TextureDefs` and the contour map. The phase 1 plan starts by flipping the variables on the real app and screenshotting the main screens, to measure how much is left before estimating it.

Dark only (user's decision, 2026-12-11): the app drops the light theme. Keeping both would double every check for a look nobody asked for. Because every colour is a variable, a light theme can come back later without a rewrite.

### Glass

One recipe, as a CSS class: translucent `rgba(30,34,34,0.52)`, `backdrop-filter: blur(28px) saturate(180%)`, a 1px `rgba(255,255,255,0.08)` border and a bright 1px top edge. It is used for the sidebar, the phone tab bar, sheets and modals, toasts, segmented controls, and tags laid over photos. Cards are solid, not glass. Glass needs something to blur, so the app shell keeps a heavily blurred, dimmed copy of the current screen's photo behind the top of the page (the mockup's `Ambient`). The contour map is retired.

### Type

Inter only, as now. Headings 800 weight with tight tracking. Big numbers use tabular figures. Card and stat-tile titles are 11px, 700, uppercase, 0.12em tracking, in `muted`. That is the one place capitals are used, and it replaces the old eyebrow style everywhere else.

### Icons

Phosphor through `icons.jsx`. Selected tab or sidebar row: `weight="fill"` in `primary`. Everything else: regular, in `muted`, or bold at 16px and below. Icons inside a coloured chip use fill.

### Photography

Full-colour, hard-lit climbing photos: hands, holds, chalk, backs, as before. The warm duotone pass (`frontend/scripts/duotone_photos.py`) is dropped, so the current files need their colour originals (open question 2). Photos appear only where the mockup shows them: the session card on Home, the coaching card on Coach, the landing hero, and the ambient blur behind the chrome. Never on the injury check or the diagnosis. A dark scrim keeps text on photos readable at 4.5:1.

### Motion

Tokens stay in `lib/motion.js`: `instant` 120ms, `quick` 180ms, `standard` 240ms, the no-bounce `sheet` spring, ease-out to enter and ease-in to leave. Added:

- `fill`: 1.5s, `cubic-bezier(0.65, 0, 0.35, 1)`, for rings and count-ups (Whoop's timing). Bars use the same 1.5s or a no-bounce spring.
- `page`: tab changes slide 24 to 28px from the side of the tab you came from, with opacity, in 240 to 300ms, on phone and desktop.

The moments, one or two per screen:

| Screen | Moment |
| --- | --- |
| Shell | Selected pill glides between tabs and sidebar rows; the tab icon switches to solid |
| Home | Rings fill and their numbers count up once on load; tapping the hero card expands it into its 7-day detail and shrinks back |
| Injury check | Tapping a region fills it in 160ms and a sheet or side panel slides in; Front and Back turn the figure |
| Train | The selected-day marker slides; ticking a block fills its check and the session ring advances; finishing the session is a celebration |
| Progress | Switching Boulder and Route swaps the headline grade; bars and the pyramid re-flow to new values |
| Coach | Your message appears; the typing dots show while the reply is really being fetched; the reply streams in |
| Rehab | Finishing a phase is a celebration (kept from the old spec) |

### Kept and cut from the mockup

The mockup broke several rules of the 2026-12-06 spec. The user decided on 2026-12-11:

| In the mockup | Decision |
| --- | --- |
| Cards lift 2px on hover; buttons grow 3% on hover | Keep |
| Bars, toasts and check marks settle with a small bounce | Keep |
| Cards rise in one after another; short lists stagger | Keep, once per screen load, 40 to 80ms apart |
| Rings and the picked body region glow | Cut. Rings are flat; the picked region is solid orange with a lighter outline |
| Pages blur as they slide; the Progress grade blurs as it swaps | Cut. Slide and fade only |
| The current plan week pulses | Cut. The current week is marked by colour and weight |

## Approaches considered

1. **Re-point the tokens, then rebuild screen by screen (chosen).** Phase 1 flips the colour variables and the shell, so the whole app is dark and usable at once. Each later phase rebuilds one screen to the mockup's layout. The app is never half light and half dark, and each phase ships on its own.
2. **Build a new component set from the spike and swap screens in one at a time.** Cleaner components, but the app would be part light and part dark for weeks, and screens not yet swapped would look broken.
3. **Rewrite everything in one branch.** One big switch with no mixed state, but a very large change that is hard to review and test, and nothing ships until all of it is done.

## Phases

Each phase is its own plan and its own pull request, ending with the slop checklist, the existing test suite, and screenshots at phone and desktop width.

1. **Foundation and shell.** Colour variables and the Tailwind re-point; glass, card and label classes; motion tokens; shared pieces from the spike rebuilt as real components (`Ring`, `CountUp`, `Segmented`, press and entrance helpers); the desktop sidebar and phone tab bar restyled; hard-coded colours replaced. Every screen is dark and readable at the end, even before its layout changes.
2. **Readiness.** The score, its inputs and the API (see Readiness below).
3. **Home**, with the real Readiness ring.
4. **Injury check**: the body map in dark, the picked-region sheet and side panel, and the diagnosis screens.
5. **Train.**
6. **Progress.**
7. **Coach**, wired to the real assistant and coaching flow.
8. **Everything else**: Recover, History, Settings, auth and the other modals, the landing page.

## Testing

- The existing Vitest suite passes after every phase. Tests that assert on old class names or colours are updated, not deleted.
- Every changed screen is checked in the browser at 390px and 1440px wide, with reduced motion on and off.
- Text contrast is checked against the tokens above: 4.5:1 for body text, 3:1 for large text and icons.
- Each phase closes with an audit of its screens using the `design-motion-principles` skill's audit mode, plus the slop checklist.

## Readiness

The user chose a new Readiness score (2026-12-11): one number from 0 to 100 answering "how hard can I push today?", built only from data the app already stores. Inputs: the state of any active injury and its rehab phase, recent training load against the user's own average, and rest days. Its exact formula, weights and the API shape are designed in its own spec before phase 2 is planned. It must be explainable: the detail view lists each input and how much it moved the score, as in the mockup. With too little data (a new user) it shows an empty state, not a guess. It is training guidance, not medical advice, and the copy says so where it matters.

## Open questions

1. **Photos.** The current photos were made sepia before saving, so the colour originals have to come from Unsplash again, or from a shoot of your own. A shoot at Momentum would look best and would be the only truly unique option. Needed by phase 3.

## Left to the builder

Exact component names and file layout, how the spike's inline styles map onto Tailwind classes, the `danger` red, dark versions of the grade and skill colours, and the order hard-coded colours are swept within phase 1.
