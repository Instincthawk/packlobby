# Packlobby (v3)

Free, shared group-trip packing app: recommended packing list that friends split between them, shared expenses, notes, in-app reminders. One static HTML file, Firebase (anonymous guest auth, optional Google / email sign-in, Firestore, project `packlobby-app`, Spark plan), hosted on GitHub Pages at https://packlobby.app/ (custom domain since 2026-12-05; the old https://instincthawk.github.io/packlobby/ forwards there; repo `Instincthawk/packlobby`). Domain registered at Namecheap (account packlobby.app@gmail.com), DNS: 4 A + 4 AAAA to GitHub Pages, `www` CNAME to instincthawk.github.io, GitHub verification TXT. Domain verified in the Instincthawk GitHub account; Firebase Auth authorized domains include packlobby.app and instincthawk.github.io. Invite links are `#join=<tripId>`. Owner: Roy (Hyderabad).

## Layout
- `src/head.html` CSS (tokens at top, later `<style>` blocks are overrides) · `src/body.html` static markup + form mounts
- `src/items.js` packing rules (ITEMS array) · `src/a.js` state, helpers, writes · `src/b.js` rendering (header, tab bar, list, who, money, notes, alerts, menu) · `src/c.js` home/create/join, navigation, events, init
- `build.js` bundles Firebase adapter (`firebase/src`) with esbuild, embeds photos from `img/`, writes `dist/index.html`. `--shim` swaps Firebase for an in-memory stand-in (`firebase/shim`) and writes `dist/test.html` for tests.
- `design/design_handoff_packlobby_v3/` the design handoff (README = tokens and rules; `reference/Packlobby-original.html` = original behaviour/copy).
- `qa/` Playwright tests: `qa_v3.js` (multi-user flows), `explore.js` (edge cases), `user.js` (two-person walkthrough). Run `npm run test`.

## Setup
`npm run install:all`, then `npx playwright install chromium`, then `npm run test`. Deploy: pushing to `main` runs `.github/workflows/deploy.yml`, which builds and publishes `dist/index.html` to GitHub Pages. One-time setup: GitHub repo > Settings > Pages > Source = GitHub Actions. Manual fallback: upload `dist/index.html` as `index.html` to the repo. Never push without Roy asking. Firebase needs no redeploy unless `firebase/firestore.rules` changes (then paste in the console Rules tab, or `firebase deploy --only firestore:rules`).

## Data model (Firestore, unchanged since v2)
`trips/{id}` {name, ownerId, settings{type,nights,climate,intl,laundry,camera}, createdAt}; subcollections `members` {joinedAt,name}, `items`, `expenses`, `notes`, `reminders`, `itinerary`; `users/{uid}/trips/{tripId}` private index. Rules: trip id acts as capability; only owner edits trip/deletes; members write items/expenses/notes/reminders.

## Rules of the app (keep)
Nights 1-60; 40 custom items max; notes 500 chars/100 max; reminders 100 chars/50 max, polled every 5s, missed ones from last 24h shown; equal-split shares only (no who-owes-whom); two-tap deletes (trip 4s, expense/note/reminder 5s); name is required before creating or joining (stored in localStorage + member doc).

## Accounts (added after v3)
- Everyone starts as an anonymous guest. "Sign in or create account" (home screen) upgrades the guest: Google via `linkWithPopup`, email via `linkWithCredential`. The uid does not change, so trips stay. Code: `firebase/src/fbstore.js` (`authApi`), UI in `src/c.js` (search "account: sign in").
- Signing in to a *different* existing account switches uid and reloads. If the guest has trips, they are carried over first (`signInCarrying` / `moveTrips` in `fbstore.js`): the account is signed in on a side Firebase app (in-memory auth) while the guest stays signed in, the account joins each trip, the guest's items / expenses move to the account, notes, reminders and Plan stops are re-posted by the account (the `_days` doc is re-saved by it), ownership is handed over, the guest leaves; then `updateCurrentUser` makes the account the signed-in user. Nothing switches if a step fails, and a retry skips what already moved. Needs the two rules additions (owner may set `ownerId` to an existing member; an expense's `by` may hand it to an existing member). Test: `node qa/carry.js 390 844 m` (32 checks, part of `npm test`). Sign out = `signOut` + reload, which creates a fresh guest.
- The first-open order matters: `auth.authStateReady()` runs BEFORE `signInAnonymously`, otherwise a saved real account is replaced by a new guest on every load.
- Display name is stored in the account (`updateProfile`) so a new phone can pre-fill it.
- Firebase console setup: Authentication > Sign-in method > enable Email/Password and Google (set a support email); Authentication > Settings > Authorized domains must list every host that serves the app. No Firestore rules change.
- Test build uses `firebase/shim/auth.js` (accounts in localStorage, identity in sessionStorage). `node qa/auth.js 390 844 a m` runs the login flows (42 checks).
- Delete account (home screen, signed-in only): re-authenticates first (password, or Google popup), then per trip: if the user owns it and ticked "also delete the trips I created" the whole trip is purged (sub-documents first, trip document last, because the rules check ownership through it); otherwise they leave it (their items are freed, their notes and reminders removed, member entry deleted; expenses stay so group totals add up). Then the private trip list, then `deleteUser`, then reload as a fresh guest. Every step skips what is already gone, so a retry after a failure is safe. Code: `deleteAccount` / `purgeTrip` / `leaveTrip` in `fbstore.js`, UI "delete account" in `c.js`. Tests: `node qa/delete.js 390 844 x m` (42 checks).
- Guests have no account, so no delete option; clearing site data removes a guest's local identity. Other people's index entries for a purged trip are cleaned up automatically the next time they open the app.
- Not yet verified against real Firebase / real iPhone: Google popup inside an installed iPhone web app may be blocked (the UI falls back to a message suggesting email).

## Legal pages
- `legal/privacy.html`, `legal/terms.html`, `legal/delete-account.html` are standalone pages (own CSS, relative links). `build.js` copies them into `dist/` next to index.html (fails if `__CONTACT_EMAIL__` is left in) and folds them into the service-worker build id. Support email: packlobby.app@gmail.com.
- Linked from a small footer (`legalLinks()` in `a.js`) on the home screen and in the trip menu: plain same-tab links, 44px tall. The service worker precaches them; offline, only the app's own address falls back to the saved app page.
- delete-account.html must match the real delete flow (`deleteAccount` in fbstore.js, sheet in c.js). Checks are in `qa/pwa.js` (58 checks total).

## Installable app (PWA)
- The build now writes a small site, not one file: `dist/index.html`, `dist/sw.js`, `dist/manifest.webmanifest`, `dist/icons/*`. All of them must be deployed together (the workflow copies `dist/` minus `test.html`). Source of the extras lives in `pwa/`; `build.js` stamps a build id into `sw.js` so old caches are dropped on each release.
- All paths are relative (`start_url` and `scope` are `./`), so it works under GitHub Pages' `/packlobby/` and at a domain root. When the domain moves, nothing here changes.
- `sw.js`: pages network-first (4 s timeout, then the saved copy), fonts and own icons stale-while-revalidate, everything else (Firebase, Google sign-in) is not intercepted. Offline you get the app shell only; trip data is not cached (no Firestore offline persistence yet, deliberately: queued writes would change the "could not save" behaviour).
- Install prompts on the home screen (`installCard` in `c.js`): Chrome/Android uses the `beforeinstallprompt` event ("Install"); iPhone Safari gets a "Share, Add to Home Screen" hint; hidden when already installed (`display-mode: standalone` / `navigator.standalone`) or after "Not now" (`localStorage packlobby_install_x`).
- Icons: `node pwa/make-icons.js` redraws them (white suitcase, orange zip line, on the logo's near-black). PNGs are committed.
- Tests: `node qa/pwa.js` (33 checks; serves `dist/` over http, checks Chrome's own installability report, offline open, iPhone hint). It needs `node build.js --shim` first.

## Known gaps / next
- Firestore rules test: `npm run test:rules` (qa/rules.js, 86 checks incl. Plan stops and the guest -> account carry-over order) runs on the local emulator under the demo project `demo-packlobby`, never the real one. Needs Java (Microsoft OpenJDK 21, installed via winget) and firebase-tools (devDependency). Not part of `npm test` or the deploy workflow.
- Live two-phone test done 2026-12-05 (two separate guest browsers on the real site): join, Plan add/edit/tick/+ Day/delete all sync in under 1 s, data survives reload, owner delete works. "Could not save" was reported once on the live v2 (cause unknown; v3 now shows the error code).
- Desktop layout (900px and wider) lives in the last `<style>` block of `src/head.html`: left tab rail, two columns per tab, wider home/create. `#lside`/`#lside2` in `src/body.html` are `display:contents` on phones, so the mobile layout is unchanged.
- Photos are Unsplash set from the design, downscaled; swap for own photos if wanted.
- Roy handles Packlobby name/domain/trademark/store checks.

- Plan tab (itinerary): six tabs List, Who, Money, Plan, Notes, Alerts. `trips/{id}/itinerary/{stopId}` {title<=80, cat act|see|must|eat, day 0-61 (0 = Ideas), time "HH:MM" or "", place<=80, note<=200, map<=300, done, by, addedAt}; doc `_days` {count,by} stores days added with "+ Day". Days shown = max(nights+1, _days.count, highest stop day), max 61; 300 stops max (client). Any member adds/edits/ticks/deletes; `by` never changes. Maps link: URL extracted from pasted share text, must be https and a Google Maps host (maps.app.goo.gl, maps.google.com, google.*/maps, goo.gl/maps), otherwise rejected; with no link, "Open in Maps" searches the place text. Faded example stops (Plan) and example note (Notes) show only when empty, are never saved, and vanish on tap/focus. Leaving members' stops stay; owner trip purge removes `itinerary` (SUBS in fbstore.js). If rules are not yet published the Plan tab shows a notice instead of an error toast. Tests: `node qa/plan.js 390 844 p m` (69 checks, also run at 320 and 1280). Rules block `match /itinerary/{s}` in firebase/firestore.rules must be published in the Firebase console (covered by `npm run test:rules`).

