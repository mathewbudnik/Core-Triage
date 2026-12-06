# CoreTriage design language

Written 2026-12-06. This is the rulebook for every screen. A change to the UI should be traceable to a rule here. If something needs to break a rule, change the rule first.

## What it should feel like

A well-made climbing guidebook you can touch. Calm, expert, and physical: warm paper, a contour map underneath, frosted glass on top, and real climbing photographs printed in ink. It should never feel like a generic fitness app or a startup template. When someone is hurt and scared, the app is the calm person in the room.

Three tests for any screen:

1. Can you point to the one thing this screen wants you to do or read first?
2. Does every moving thing answer something the user did, or mark the one moment the screen is about?
3. Would it still look right if the photo, the map and every animation were removed? If not, the structure is wrong and decoration is hiding it.

## Layers

Apple's Liquid Glass guidance splits the interface into a content layer and a controls layer that floats above it, and says glass belongs to controls and navigation, not content. CoreTriage follows the same split.

| Layer | What lives there | Material |
| --- | --- | --- |
| Ground | The contour map (`public/topo.svg`, fixed) | Paper colour plus faint lines |
| Content | Cards, sections, photos, lists | Frosted card (`.ct-surface`, `.ct-section`): milky fill, light blur, bright top edge |
| Controls | Header, tab bar, sidebar, sheets, modals, menus | Glass (`.ct-glass`, `.ct-glass-sheet`): stronger blur, floats, casts the deepest shadow |

Nothing in the content layer gets the controls-layer glass. Nothing sits on the map without a card unless it is a screen title or a hero.

## Hierarchy

Every screen has one focal element: a hero photo, a big title, or the primary card. Everything else steps down.

Screen anatomy, top to bottom:

1. Screen title (`.ct-display`), with an optional one-line lead under it.
2. Chapter photo, only on the screens listed under Photography.
3. The primary card: the thing the screen is for (today's exercises, the diagnosis, the plan).
4. Secondary cards, quieter: no accent fills, smaller titles.
5. Footnotes and links.

One primary button per view. A second action is a secondary (frosted) button; a third is a text link.

## Colour roles

| Colour | Hex | Use it for | Never use it for |
| --- | --- | --- | --- |
| Ink | #1c1a16 | Text, icons | |
| Ink soft | #48433a | Secondary text | Body copy you want read |
| Accent green | #2f7d5b, deep #1f5a40 | Actions, selected state, the user's own data, links | Warnings |
| Burnt orange | #b0562f | Data emphasis: high intensity, Limit sessions, map lines | Buttons, links, anything tappable |
| Sage | #3c7a4e | "This is going well" states | Actions |
| Ochre | #c98a12 | Caution, moderate intensity | |
| Danger | #b8321f | Stop signs, red flags, destructive actions | Decoration |

Green means "you can do this". Red means "stop". Orange only ever describes data.

## Type

Inter only. Eight steps replace the 20+ sizes the code used:

| Step | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| Display | 34 / 1.05 (40 on desktop) | 750 | Screen titles, landing headline |
| Headline | 28 / 1.1 | 750 | Diagnosis name, hero numbers on cards, desktop header |
| Title | 21 / 1.2 | 650 | Sheet and modal titles, phone header |
| Heading | 17 / 1.3 | 650 | Card titles (`.ct-title`), sub-sections |
| Body | 15 / 1.55 | 400 | Everything people read |
| Body small | 14 / 1.5 | 400 | Supporting copy |
| Meta | 13 / 1.4 | 500 | Labels, counts, dates |
| Fine | 12 / 1.35 | 500 | Legal, axis labels. Nothing important |

Big numerals (40px and up: the grade, the timer, stat counters) sit outside the scale on purpose. Inputs stay at 16px so iOS doesn't zoom into them.

Existing sizes snapped to the nearest step on 2026-12-06: 12.5 to 12, 13.5 to 13, 16 to 15, 18 to 17, 19, 20 and 22 to 21, 24 and 26 to 28, 30 and 32 to 34. Tailwind's `text-lg` to `text-4xl` now mean 17, 21, 28, 34 and 40. Sentence case everywhere, no tracked capitals, no em dashes.

## Shape

Three radii, picked by level, not by taste:

| Level | Radius |
| --- | --- |
| Controls: buttons, chips, segmented controls, the tab bar | Full pill |
| Inner items: inputs, list rows with a fill, thumbnails | 12px |
| Cards and photos | 20px |
| Sheets and modals | 28px top corners |

Nested shapes get smaller as they go in: a 12px item inside a 20px card sits with 8px of padding or more.

## Spacing

A 4px grid with seven steps: 4, 8, 12, 16, 24, 32, 48. Card padding 16 on phones, 20 on desktop. Gap between cards 16. Gap between a screen title and its first card 24. Gap between unrelated sections 32. If two things are related they sit closer than two things that are not; the spacing should explain the grouping without a divider.

## Photography

Real climbing photos, all printed through the same warm mono duotone (ink #1c1a16 to paper #f2ede2 through a warm grey). One treatment, applied by `frontend/scripts/duotone_photos.py` before the file is saved, so every photo looks like part of one set no matter who shot it and phones never run a filter. Show them with `components/ui/Photo.jsx`.

Where photos go, and nowhere else:

| Place | Photo | Shape |
| --- | --- | --- |
| Landing hero | A hand on rock | 4:3, beside the headline on desktop and under it on phones, with the sample result card overlapping its bottom edge |
| Home | A climber on the wall | 16:7 chapter banner |
| Train | Hangboard or wall training | 16:7 chapter banner |
| Recover | Resting on a crash pad | 16:7 chapter banner, only when nothing is being rehabbed |
| Coach | Outdoor climbing | 16:7 chapter banner |
| Empty states | Chalk, shoes, tape | Small, 1:1: Train and Progress when logged out or before a profile exists. Never on error states |

Rules:

- Never inside lists, cards that repeat, the injury check or the diagnosis. Medical screens stay clean; a photo there reads as decoration where people want facts.
- Hands, holds, chalk and backs over faces. Faces turn a photo into a stock photo.
- Photos load as a paper-coloured block and fade in over 240ms. No layout shift: the shape is fixed before the image arrives.
- Self-hosted WebP, 2x size, under 150 KB each. Credit photographers on the About page.
- Your own photos beat free ones. Any photo you take goes through the same treatment and slots straight in.

## Motion

CoreTriage is a phone app people open daily, often in pain. Motion follows Jakub Krehel's production-polish lens first (subtle, smooth, unnoticed) and Emil Kowalski's restraint second (fast, and nothing animates that the user does many times a minute).

### When something may move

| How often it happens | Motion |
| --- | --- |
| Many times a minute (typing, toggling filters, scrolling) | None, or a 120ms colour change |
| Several times a session (checking an exercise, switching tabs, opening a card) | Fast and small, 160 to 240ms |
| Once a session (opening a sheet, a new screen, a finished triage) | Considered, 240 to 400ms |
| Rarely (first launch, finishing a rehab phase) | One expressive moment is allowed |

### Tokens

Replace the loose durations in the code (11 different values today) with these, in `lib/motion.js`:

| Token | Value | Use |
| --- | --- | --- |
| `instant` | 120ms | Colour and opacity changes |
| `quick` | 180ms | Taps, toggles, small reveals |
| `standard` | 240ms | Content entering, route changes |
| `sheet` | spring, no bounce, settles in about 400ms | Sheets, modals, the tab lens |
| Ease out | `cubic-bezier(0.22, 1, 0.36, 1)` | Everything that enters |
| Ease in | `cubic-bezier(0.4, 0, 1, 1)` at 70% of the enter time | Everything that leaves |

No overshoot (`EASE.spring` today bounces past its target) except the one celebration moment.

### The recipes

- **Enter:** opacity 0 to 1, rise 8px. Blur only on sheets and the hero, never on text.
- **Exit:** opacity only, faster than the enter. People are moving on.
- **Press:** buttons scale to 0.97 while pressed (already in place).
- **Origin:** menus and sheets grow from the thing that opened them.
- **Interruptible:** tapping twice must blend, never queue.

### The moments

One designed moment per screen, and only these:

| Screen | Moment |
| --- | --- |
| Landing | Headline rises in on load; the photo is uncovered top to bottom by a clip-path wipe and the sample result settles over it, once, when they come into view |
| Tabs | The tab lens springs between icons (exists) |
| Recover | Checking an exercise: the box fills, the row settles, the count ticks up |
| Injury check | Tapping a body region fills it in 160ms; the diagnosis arrives in three quick steps (likely cause, when to see someone, the plan) about 80ms apart |
| Train | The selected-day marker slides between days in the week strip |
| Finishing a rehab phase | The one celebration: on the first visit after a new phase starts, its segment springs in with a little bounce and a line says so, once |

### Banned

- Pulsing dots, breathing buttons and glows (2 in the code today: the recording dot in `MovementAnalyzer` and the breathing ring in `ForgotPasswordPage`).
- Fade-up on every section as you scroll inside the app. Scroll reveals are for the landing page only, and only for its sections, not every paragraph.
- Staggered entrances on lists.
- Scaling cards on hover.
- Bounce on utility actions: menus, toggles, sheets.

Everything respects `prefers-reduced-motion` (the global guard in `index.css` and `useReducedTransition` already do this) and reduced transparency (solid cards, no blur).

## Where the app is today

Measured from the code on 2026-12-06:

- 20+ distinct text sizes, including 12.5px and 13.5px. Target: 7.
- 7 corner radii in use. Target: 3 plus pill.
- 11 different animation durations, and spring presets used in only 6 of 40 animated files.
- An overshooting easing curve as a shared token.
- A 250ms stagger on the diagnosis reveal, slow enough to feel like waiting.
- 2 pulsing animations. (Removed with the moments, along with the History list stagger and three springs that overshot.)
- No photos yet. The contour map and frosted cards are live. (Photos added the same day.)

## Rollout

1. **Foundations.** Type steps, radii, spacing and motion tokens in Tailwind and `lib/motion.js`, then sweep components onto them. Invisible on its own, but every later step depends on it.
2. **Photos.** Download the chosen Unsplash photos, convert to WebP, add the duotone component and the chapter banners, and credit the photographers.
3. **Moments.** Build the six moments above and remove the banned patterns.
4. **Screen pass.** Walk every screen against the three tests at the top, phone first, and fix what fails.

Sources: [Apple, Materials (Human Interface Guidelines)](https://developer.apple.com/design/human-interface-guidelines/materials), [Apple, Meet Liquid Glass (WWDC25)](https://developer.apple.com/videos/play/wwdc2025/219/), [Chrome, View transitions case studies](https://developer.chrome.com/blog/css-ui-ecommerce-vt), [Chrome, Scroll-driven animations case studies](https://developer.chrome.com/blog/css-ui-ecommerce-sda), and the motion principles of Emil Kowalski and Jakub Krehel as distilled in this project's `design-motion-principles` skill.
