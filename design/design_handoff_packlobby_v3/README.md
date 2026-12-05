# Handoff: Packlobby app redesign (v3)

## Overview
Packlobby is a group-trip planner: a recommended packing list that friends split between them, a shared expense ledger, a noticeboard and timed reminders. This bundle contains the v3 redesign of every screen and state (31 phone screens, 390 × 844), in journey order:
1 Arrive · 2 Plan a trip · 3 Pack together · 4 Expenses · 5 Notes and reminders · 6 System states.

The original working build is `reference/Packlobby-original.html` (single-file app, dark theme). Its **behaviour, copy and data model are the source of truth**; v3 changes the visual design and some screen structure (listed under "Behaviour changes vs. the original build").

## About the design files
The `.dc.html` files are **design references built in HTML**, not production code. Recreate them in the target codebase using its own framework and patterns. If there is no codebase yet, the original build is a single plain HTML/JS file, so a small React (Vite) or SvelteKit PWA is a sensible choice. Open `Packlobby Screens v3.dc.html` in a browser to view all screens (it loads `support.js` and the child component files beside it). Each screen has an annotation under it explaining its behaviour.

## Fidelity
**High fidelity.** Colours, type, radii, spacing and copy are final. Recreate pixel-accurately. Phone frames, the status bar and the dark presentation canvas are presentation only; do not build them.

## Design tokens
**Colours**
- Canvas (screen bg): #EFEFED
- Surface (cards): #FFFFFF
- Field / secondary fill: #F2F2F0 · muted divider: #F0F0EE · track: #ECECE9 / #E2E2DF
- Ink: #111111 · Primary button: #0E0E0E (text #FFFFFF)
- Secondary text: #55554F · Muted text: #6B6B66 · Placeholder: #8F8F8A · Outline (neutral): #D6D6D2 · dashed: #BDBDB8
- Accent, terracotta ("needs your action" only): #B4532A · Accent soft bg: #F5E4DA · Accent text on soft bg: #7A3318 / #8A3A1A
- Warm sand (secondary highlight: latest note, "Your share" tile): #E9E1D6
- Friend avatar colours: You #111 (white text) · Asha #EBD5C6 · Kabir #CFE1D6 · Meera #D9D4EC · unknown friend #E4E4E0. Card tints for the Who tab: Asha #F8EEE8 · Kabir #ECF4EF · Meera #F1EFF9
- Frosted glass on photos: rgba(255,255,255,.22) + backdrop-filter: blur(10px) + 1px rgba(255,255,255,.3) border; white text
- Photo scrims: linear-gradient(to top, rgba(0,0,0,.6), transparent 55%) (+ top scrim rgba(0,0,0,.28) → transparent 32% when controls sit on top)

**Typography:** Outfit (Google Fonts) 300/400/500. JetBrains Mono 500 only for the copy-list export box.
- Screen title 19–21px/400 · Hero title 28px/400, letter-spacing -0.01em · Big numbers 30–44px/300
- Body 15–16px/400, line-height 1.45 · Labels and meta 13px/400 #6B6B66 (do not go below 13px or lighter than #6B6B66) · Tab labels 11px

**Radius:** pills/buttons 999px · item rows 24px · cards 28–30px · hero photo 32px · feature card 34px · sheets 40px · thumbnails 14–20px
**Shadows:** card 0 6px 16px rgba(0,0,0,.04) · raised/expanded 0 18px 36px -16px rgba(0,0,0,.28) · photo 0 18px 36px -18px rgba(0,0,0,.45) · floating bar/sheet 0 14px 34px rgba(0,0,0,.14) / 0 20px 60px rgba(0,0,0,.3) · circle button 0 6px 14px rgba(0,0,0,.07), inset 0 1px 0 #fff
**Spacing:** screen side padding 14–18px; vertical gap between blocks 12–20px; card padding 14–18px; content bottom padding 120px (clears the tab bar)

## Component rules
- **One filled black button per screen.** Secondary actions are outlined (1.5px #111) or text. Destructive actions are accent text; the armed state is a full-width accent-outlined pill on the accent soft bg.
- **Buttons:** primary 54–56px tall, pill. Inline/compact 36–44px. Circle icon buttons 40–46px.
- **Tab bar (TabBarV3):** floating pill, 18px from the sides, 22px from the bottom, 5 tabs (List, Who, Money, Notes, Alerts), icon plus 11px label on every tab; the active tab is a black pill with white content.
- **Trip header (TripHeroV3):** `full` (240px photo with back button, Copy invite link, ··· menu, title, subtitle and avatar stack) on the List tab only. `mid` (150px, no people row) is the scroll in-between state. `slim` (back button, 40px photo thumbnail, title/subtitle, invite icon, ···) on every other tab and when scrolled.
- **Packing row (PackListV3):** compact by default: 26px round checkbox, name (up to 2 lines, then ellipsis), sub-line, ×qty, 30px owner avatar (dashed "+" when unclaimed). Tap expands in place: qty stepper, Remove (accent), "Who brings it" avatar picker. Row states: none, mine, minePacked, other (checkbox locked), otherPacked, askMe (accent outline + I'll bring it / Can't), asked (waiting), stale (accent sub-line: quantity changed since ticked).
- **Banners/toasts:** dark pill (#0E0E0E, white text, white ✓ circle), positioned 102px from the bottom (just above the tab bar), 3s auto-dismiss. Used for: You joined the trip. · Invite link copied. Send it to your friends. · Added <expense>. · Trip deleted.
- **Persistent warnings** (offline, view-only, conflict): accent soft bg card with a small accent dot.
- **Empty states:** one line of text plus dashed "ghost" rows previewing the content. **Loading:** skeletons shaped like the real layout, shown only after 300ms.
- **Bottom sheets** (··· menu, reminder pop-up): white, 40px radius, 12px from the sides, over a dim rgba(20,22,21,.38) + blur(3px).

## Screens
See the annotation under each screen in the HTML. Summary:
- 1.1 First open: logo, one-line tagline, fanned trip photos over the name field (inline black Save name), ghost empty trip card, invite tip, outlined Plan a new trip.
- 1.2 Home: greeting with avatar and edit-name pencil, outlined + (new trip), stacked feature card for the newest trip (black Open trip), 2-up grid of older trips.
- 1.3 Invite link: full-bleed trip photo, frosted name card, white Save name.
- 2.1 Create trip: its own screen; trip type and weather as chip rows, nights stepper, toggles; conflict note under Weather; Create trip pinned to the bottom.
- 2.2 / 2.3 Invite: success banner, or fallback outlined link box when the clipboard is blocked.
- 2.4 / 2.5 Trip details: the owner can edit (auto-save after 300ms); friends see a locked tag and the note at the top.
- 3.1 List tab: full hero, progress-ring card, compact rows. 3.1b scroll in-between. 3.2 scrolled, slim bar. 3.3 expanded row. 3.4 add custom item. 3.5 Who (person row filter plus tinted cards). 3.6 all packed (black ring card with Copy list). 3.7 ··· menu (Trip details, Copy list, Unpack my items, Restore removed, Delete trip).
- 4.1–4.3 Money: Total spent (photo tile) and Your share (sand tile), quick-add, ledger rows, Paid and share list, inline edit with accent validation.
- 5.1 Notes (sand "Latest" card, composer, list). 5.2 Reminders ("Next up" photo card with relative time, composer, list). 5.3 Reminder bottom sheet.
- 6.1 Offline/view-only. 6.2 Delete armed. 6.3 Trip deleted. 6.4 Copy list, clipboard blocked. 6.5–6.7 Empty notes, reminders, Who. 6.8 Loading. 6.9 Busy list (search plus category chips past ~30 items, long names).

## Behaviour changes vs. the original build
- The name is set once, then shown as a greeting; the pencil reopens it.
- Plan a new trip is a separate screen with a pinned CTA (it was at the bottom of home).
- Copy list / Unpack my items / Restore removed / Delete trip / Trip details move into the ··· menu.
- Packing rows are collapsed by default and expand on tap.
- Who tab: tapping a person filters to them.
- New: confirmation banners, loading skeletons, empty-state ghosts, search and category filter for long lists, "Your share" stat, "Next up" reminder card.
- Unchanged rules (from the original): nights 1–60; 40 extra items max; notes 500 chars / 100 max; two-tap delete confirms (trip 4s, expense/note 5s); reminders polled every 5s, missed ones from the last 24h queue; equal-split shares only, no who-owes-whom; owner-only editing of trip details and delete.

## State
Trip { id, name, type, nights, weather, intl, laundry, camera, ownerId, members[] } · Item { id, name, category, qty, note, ownerId|null, askedId|null, packed, packedQty } · Expense { id, what, amount, paidBy } · Note { id, text, authorId, createdAt } · Reminder { id, text, at, authorId, dismissedBy[] }. UI: activeTab, scroll-collapse state of the header, expandedItemId, menuOpen, armedDelete (with a timer), toast queue, connection/permission mode.

## Assets
`assets/*.jpg`: trip photos from Unsplash (Unsplash License, free to use, no attribution required). Goa (Kakolem hillside, Palolem palms), Manali, Spiti road and village, Mumbai Marine Drive. Replace them with your own or per-trip uploads in production. Icons are simple inline SVG strokes (1.6–2px); swap in your icon set (e.g. Lucide) with matching weight.

## Files
- `Packlobby Screens v3.dc.html`: all screens (main reference)
- `TripHeroV3.dc.html`, `TabBarV3.dc.html`, `PackListV3.dc.html`, `TripControlsV3.dc.html`: shared components
- `support.js`: runtime needed to open the .dc.html files in a browser
- `assets/`: photos
- `reference/Packlobby-original.html`: the original working app (behaviour and copy source)
