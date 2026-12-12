# Phase 7: Coach

Part of the dark redesign (`2026-12-11-dark-redesign-design.md`). This phase rebuilds the Coach page to the mockups `docs/mockups/desktop-coach.jpg` and `docs/mockups/phone-coach.jpg`.

## Why

Today Coach is a plain list of three options. Each one opens a separate full-page view with a light-theme header. The mockup puts the 1:1 coaching offer first, as a photo card, with the assistant one tap away. On desktop, the assistant sits open beside the card, so a question costs nothing.

On 2026-12-12 the user chose to keep the existing chat endpoint: no streaming, no backend change ("go with 1, make the calls").

## Goals

- **Header:** label `COACH` and the h1 `Get help with your climbing`.
- **The coaching card:** the coach photo with a dark scrim, a `Replies within two days` badge, a 1:1 offer, and `Get in touch` (or `Open chat` for subscribers).
- **Two option rows:** `Ask the assistant` (Free) and `Analyze a clip` (Beta).
- **The assistant panel:**
  - starter questions;
  - green question bubbles and card answer bubbles;
  - typing dots while the answer is really being fetched;
  - the answer fades in;
  - a pill input with a round send button.
- **Desktop (from 1024px):** the panel sits open in a right column.
- **Below 1024px:** the panel opens as its own screen with a back arrow.

## Non-goals

- No backend or `api.js` change. No streaming.
- The 1:1 coaching chat, the coach inbox, the coaching sign-up modal and the clip analyzer keep their behaviour. They get a dark-token pass only, with no redesign of their internals.

## Anti-goals

- **Fake streaming:** no typing out an answer that has already arrived.
- **Dots that lie:** the dots show only while the request is in flight.
- **Losing what works today:**
  - the log-in gate (chat needs an account);
  - the 1000-character limit and its counter;
  - the profile line ("Your profile is included: …");
  - the 429 daily-limit message from the server;
  - the "AI is resting" note;
  - the connection error copy;
  - sending only the last 10 user questions as history;
  - the `k` prop;
  - markdown answers with the same allowed elements, links opening in a new tab;
  - the general-guidance disclaimer;
  - the role-based first view: the coach sees the inbox, a subscriber sees the coach chat, everyone else sees the page.
- **Photos elsewhere:** the coach photo is the only photo on the page (parent spec).

## Layout

- **Shell title:** blanked on `/coach`. The page renders its own header (`COACH` label, then h1) on the main view and on the phone assistant screen, so there's one h1.
- **Sub-views keep their own headers:** the coach chat, inbox and analyzer each have a header bar with Back; their title text becomes the page's h1 for that view.
- **Desktop main view:** `grid grid-cols-[1fr_1fr] gap-4` (the mockup's columns are near equal) inside `max-w-5xl`.
  - Left column: the coaching card, then the two rows.
  - Right column: the assistant panel, with a fixed height of `min(640px, calc(100vh - 200px))` and an inner scroll.
  - On desktop, the `Ask the assistant` row focuses the panel's input instead of navigating.
- **Below 1024px:** one column with the card and the two rows. `Ask the assistant` swaps the page to the assistant screen: the header stays, and the panel fills the rest, with a back arrow in its own header. The browser back button isn't wired; this is in-page state, as today.
- **Conversation persistence:** the conversation lives in `CoachTab` (a `useAssistantChat` hook). Going back on phone and reopening keeps it, as does crossing 1024px. Leaving the Coach tab clears it, as today.

## Coaching card

- **Photo:** `coach.webp`, full bleed, `rounded-xl`, with a bottom-to-top dark gradient scrim so text reads at 4.5:1.
- **Badge** (top left): a glass pill with a `Clock` icon and `Replies within two days`.
- **Content:**
  - label `WORK WITH ME 1:1` in `text-primary`;
  - h2 `Send me your project. I'll write back with what I'd try.`;
  - body `I've climbed for nearly a decade, up to V13 outside, and I set routes for a living.`;
  - a `btn-primary` with a `Mail` icon and `Get in touch`, or `Open chat` with a `MessageCircle` icon for subscribers and the coach.
- **Click:** calls today's `handleSelectCoach` (modal for non-subscribers, chat view for subscribers).

## Option rows

Each row is a `card` button with an icon tile, a title with a small tag, a one-line body and a `ChevronRight`.

| Row | Icon tile | Title | Tag | Body |
|---|---|---|---|---|
| Ask the assistant | `MessageCircle`, green | `Ask the assistant` | `Free`, green | `Technique, training or a sore finger, answered right away.` |
| Analyze a clip | `PlayCircle` | `Analyze a clip` | `Beta`, orange | `See your body position drawn frame by frame. The video stays on your device.` |

When logged out, the analyzer row's click opens log-in, as today.

## Assistant panel

- **Container:** `card`, flex column.
- **Header:**
  - the logo (`/logo.png`, 32px squircle) with a small green dot;
  - `Assistant`, then `Answers right away` in muted type;
  - on the phone screen, a back button (`ArrowLeft`, aria-label `Back to the coach page`) before the logo.
- **Empty state** (no messages), bottom-aligned:
  - h2 `Ask about your climbing.`;
  - three chips: `My ring finger hurts after crimping`, `How do I get better at slopers?`, `Is it OK to climb with a sore elbow?`. A tap sends the question; when logged out, it opens log-in instead;
  - the profile line when present.
- **Messages:**
  - The user's are right-aligned bubbles, `bg-primary text-on-primary rounded-2xl` with a smaller bottom-right corner.
  - The assistant's are left-aligned `bg-tile` (or `ct-glass`) bubbles in `text-ink`, rendered as markdown with the existing allowed elements.
  - Errors use `text-danger`.
- **Waiting:** while the request is in flight, a left-aligned bubble shows three dots pulsing in sequence (`TIMING`-based, or a CSS keyframe), with sr-only text `Writing an answer`. Under reduced motion the dots are static.
- **Reply:** the new answer bubble enters with opacity 0 → 1 and y 8 → 0 (`TIMING.standard`, via `useReducedTransition`). Earlier bubbles don't re-animate.
- **Scrolling:** the list scrolls to the bottom when a message is added and when the dots appear.
- **Input:**
  - a rounded-full pill: input `Ask about technique, training or an injury`, or `Log in to ask` when logged out;
  - a 36px round `bg-primary` send button with the `Send` icon, aria-label `Send`, disabled while empty, over the limit or waiting;
  - when logged out, the existing "Log in to ask a question" line above it;
  - the counter and the disclaimer stay below, in `text-[12px] text-ink-muted`.

## Motion

Use `lib/motion.js`. Under reduced motion everything is instant. The phone swap between the main view and the assistant screen is a cross-fade (`TIMING.quick`). There's no blur.

## Other views (token pass only)

`CoachChat.jsx`, `CoachChatView.jsx`, `CoachInbox.jsx`, `CoachInboxView.jsx` and `CoachingModal.jsx` get these changes:
- Light-theme classes are replaced: `bg-paper` → `bg-tile`; `text-accent-deep` → `text-primary`; `bg-accent text-cream` → `btn-primary`; `bg-accent/15 border-accent/25` → `bg-primary/15 border-primary/25`.
- `Replies within 24–48 hours` becomes `Replies within two days`, which also removes the en dash.
- View header titles become h1 (`1:1 coaching`, `Coach inbox`), as noted under Layout.

There are no behaviour changes, and existing tests keep passing.

## Testing

- **`useAssistantChat`:**
  - send appends the question, sets waiting, and appends the answer;
  - the resting note;
  - 429 uses the server message;
  - other errors use the connection copy;
  - history is only user messages, the last 10;
  - send is ignored while waiting or when empty;
  - logged out calls `onLoginClick` and doesn't send.
- **`AssistantPanel`:**
  - the empty state with three chips, and a chip sends;
  - the dots render (with sr-only text) only while waiting;
  - user and assistant bubbles render;
  - the send button is disabled states;
  - the counter appears past 800 characters;
  - the logged-out line;
  - the back button only when `onBack` is passed.
- **`CoachTab`:**
  - one h1 on the main view;
  - desktop shows the panel beside the card;
  - on phone, `Ask the assistant` opens the panel, Back returns, and the conversation is kept;
  - the coach role opens the inbox;
  - a subscriber opens the coach chat;
  - `Get in touch` opens the coaching modal;
  - the analyzer row when logged out calls log-in.
- Existing `CoachingModal` tests keep passing.

## Files

- **New:**
  - `hooks/useAssistantChat.js` and its test;
  - in `components/coach/`: `AssistantPanel.jsx`, `CoachingCard.jsx`, `CoachOptionRow.jsx`, plus tests.
- **Rewritten:** `CoachTab.jsx`.
- **Edited:** `App.jsx` (title blank on coach), plus the token-pass files.
- **Removed:** `ChatPicker.jsx` and `AIChatView.jsx`, once their behaviour is covered.

## Calls I made (the user said "make the calls")

1. **No streaming.** Real typing dots, then a fade-in.
2. **A starter chip sends right away,** as the mockup implies. The old list only filled the input.
3. **Conversation state is lifted into `CoachTab`,** so phone back-and-forth keeps it.
4. **On desktop, `Ask the assistant` focuses the open panel.**
5. **The coach chat's reply-time copy matches the card:** `two days`.
6. **The old "Things people ask" list and the article-sources sentence are dropped** in favour of the mockup's empty state. The profile line stays.

## Decisions from the builder check

1. **The analyzer gets the token pass too.** `MovementAnalyzerView.jsx`'s header bar changes from `bg-paper` to `bg-tile`, and its title becomes an h1. Its internals aren't touched.
2. **Back from any sub-view** (coach chat, inbox, analyzer) lands on the main Coach page. That includes subscribers and the coach, who start on a sub-view. For the coach role, the card's button reads `Open inbox` and opens the inbox. For subscribers it reads `Open chat` and opens the coach chat.
3. **Breakpoints.** The two-column layout starts at 1024px (`useMediaQuery('(min-width: 1024px)')` from `hooks/useIsDesktop.js`). Between 768 and 1024px, the sidebar shell shows with one column and the phone swap; that's intended. Tests mock `matchMedia`.
4. **The window scrolls, not `<main>`,** so the panel's height is set explicitly:
   - desktop: `min(640px, calc(100vh - 200px))`;
   - the phone assistant screen: `max(420px, calc(100dvh - 260px))`, tuned in the browser so the input sits just above the bottom nav.
   - The message list scrolls inside the panel.
5. **Out of scope:** the header's `Log a session` button and avatar chip come from the shell (`shell/Header.jsx`) and need no work here.
6. **A different user resets the conversation.** When `user?.id` changes, the conversation, the input and the profile context reset.
7. **The profile-context fetch lives in `useAssistantChat`,** keyed on `user?.id`. It doesn't re-fire across the phone swap.
8. **A starter chip when logged out** puts the question in the input and opens log-in. After logging in, one tap on send asks it.
