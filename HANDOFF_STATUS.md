# HANDOFF_STATUS.md

_Last updated: 2026-12-12 · Branch: `dev` · Author: Claude (milestone 1: initial build)_

## Verification status

| Command | Result |
|---|---|
| `npm run typecheck` | ✅ 0 errors |
| `npm run lint` | ✅ 0 errors, 0 warnings |
| `npm run build` | ✅ static export to `out/` (`/`, `/_not-found`, `/icon.svg`) |
| Headless smoke test (Playwright, demo mode) | ✅ talent swipe → match → chat; rewind; persona switch; hiring-lead match; role creation; no console errors |

## ✅ Completed (milestone 1)

- **Foundation:** Next.js 16 App Router + TS strict, Tailwind v4, Framer Motion, Lucide React; `output: "export"`,
  `images.unoptimized`, `trailingSlash`. ESLint 9 flat config. CI workflow (`.github/workflows/ci.yml`).
- **Domain model** (`src/types/domain.ts`) matching the Firestore schema in AGENTS.md §7.
- **Matching engine** (`src/lib/matching/`): hard filters (work mode, city, experience floor, must-have overlap),
  weighted 0–100 fitment score, talent/recruiter deck builders, "Hiring Team Interested" boost.
- **Services** (`src/services/`): `MatchBackend` interface, `FirebaseBackend` (Email/Password + Google auth,
  `onSnapshot` listeners, transactional mutual-match creation, unread counters), `DemoBackend` (localStorage,
  cross-tab sync, simulated replies). Auto-selected by `NEXT_PUBLIC_FIREBASE_API_KEY`.
- **Discover:** draggable 3-card stack with spring physics, drag-velocity tilt, INTERESTED/PASS stamps and edge glow;
  scrollable Hinge-style card body (2 highlight prompts); "View Full Details" bottom sheet; floating dock
  (Rewind, Pass, Details, Interested); Active Job Selector for Hiring Leads; keyboard ←/→/↑.
- **Matches:** full-screen "It's a Match!" overlay with confetti (also fires for matches the other side completed),
  matches carousel + list with unread badges, tab badge, realtime 1:1 chat, 3 one-tap smart icebreakers.
- **Profile / Roles:** 1-tap Persona Switcher, talent profile editor (skills ≤8 with first 4 core, 2 highlights ≤160 chars),
  multi-role creator/editor with active toggles, demo identity picker and reset.
- **Firebase config:** `firebase.json` (Hosting from `out/`), `firestore.rules` (baseline), `firestore.indexes.json`.
- **PWA basics:** `manifest.webmanifest`, SVG icon, `viewportFit: cover`, safe-area padding.

## 🌱 Pre-seeded demo data (`src/data/seed.ts`)

- **Recruiters (3):** Priya Nair (Nimbus Cloud, the demo Hiring Lead), Daniel Okafor (Helix Data), Sofia Alvarez (Orbit Pay).
- **Roles (6):** Senior Platform Engineer, Site Reliability Engineer (Nimbus); Data Platform Engineer, ML Engineer (Helix);
  Senior Frontend Engineer, Cloud Security Engineer (Orbit).
- **Talent (8):** Aarav Mehta (demo Talent), Meera Iyer, Rohan Kapoor, Zara Khan, Ethan Brooks, Ananya Rao,
  Lucas Ferreira, Kavya Menon. Varied cities, work modes, experience and stacks so hard filters visibly exclude cards.
- **Pre-staged swipes:**
  - Priya → Aarav (Senior Platform Engineer) and Daniel → Aarav (Data Platform Engineer). As **Talent**, these two cards
    show first with the "Hiring Team Interested" badge; swiping right on either creates an instant match.
  - Meera → Senior Platform Engineer and Ethan → Site Reliability Engineer. As **Hiring Lead** (Priya), swiping right on
    Meera (Platform role) or Ethan (SRE role) creates an instant match.

### 60-second demo walkthrough
1. `npm run dev` → opens as **Talent (Aarav)**. Top card: Senior Platform Engineer, 100% fit, "Hiring Team Interested".
2. Swipe right → **It's a Match!** → *Send a message* → tap an icebreaker → simulated reply arrives in ~1.4 s.
3. **Profile → Hiring Lead** → you're Priya; the match overlay fires for her side too. Pick *Senior Platform Engineer*,
   pass Ethan, swipe right on Meera → match.
4. Open a second tab to watch localStorage cross-tab sync. **Profile → Demo tools → Reset demo data** restores seeds.

## 🔥 Firebase setup (switch off demo mode)

1. Create a Firebase project; add a **Web app**; enable **Authentication → Email/Password** and **Google**;
   create a **Cloud Firestore** database (production mode).
2. `cp .env.example .env.local` and fill every `NEXT_PUBLIC_FIREBASE_*` value from the web app config.
3. `npm i -g firebase-tools && firebase login && firebase use <project-id>`
4. `firebase deploy --only firestore:rules,firestore:indexes`
5. `npm run build && firebase deploy --only hosting` (serves `out/`).
6. Add your Hosting domain (and `localhost`) under Auth → Settings → Authorized domains.
7. Firestore starts empty: create a few accounts, set one to Hiring Lead via the Persona Switcher and create roles.
   (A seeding script is a pending task below.)

## ⏭️ Next actions for Antigravity / OpenCode (`staging`)

### A. Playwright E2E (priority 1)
Install `@playwright/test`, add `playwright.config.ts` with `webServer: { command: "npx serve out -l 4173", port: 4173 }`
after `npm run build`, mobile viewport (`devices["iPhone 14"]`). Use only the `data-testid`s in AGENTS.md §10.
Clear `localStorage` in `beforeEach` for deterministic seeds. Target specs:

| Spec | Steps / assertions |
|---|---|
| `talent-deck.spec` | `card-stack[data-count=4]`; top `card-title` = "Senior Platform Engineer"; `badge-hiring-team-interested` visible; ML Engineer and Cloud Security never appear (hard filters) |
| `talent-match.spec` | `swipe-interested` → `match-modal` visible → `match-send-message` → `chat-view`; `icebreaker-0` → 1 `chat-message-mine`, then a `chat-message-theirs` within 3 s |
| `drag-swipe.spec` | mouse drag top card +250px → `stamp-interested` opacity > 0 mid-drag; release → match modal |
| `pass-rewind.spec` | `swipe-pass` → count −1; `swipe-rewind` → count +1 and same title back on top |
| `details-sheet.spec` | `swipe-details` → `details-sheet` with `details-description`; `details-sheet-close` hides it |
| `persona-switch.spec` | `tab-profile` → `persona-hiring-lead` → `demo-banner` text includes "HIRING LEAD"; `active-job-selector` visible |
| `recruiter-match.spec` | as Hiring Lead on Senior Platform Engineer: `swipe-pass` (Ethan) → `swipe-interested` (Meera) → `match-modal` |
| `unread.spec` | after a match + message from the other persona, `matches-unread-badge` shows; opening chat clears it |
| `roles.spec` | `job-create` → fill `job-title`, `job-skills` → `job-save` → new `job-row-*`; `job-toggle-*` off removes it from `active-job-selector` |
| `profile.spec` | edit `profile-city` to "Pune" and save → Discover deck changes (Bengaluru Hybrid role filtered out) |

### B. Capacitor wrapping (priority 2)
1. `npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android @capacitor/status-bar @capacitor/keyboard`
2. `npx cap init JobSwipe app.jobswipe.mobile --web-dir out`
3. `npm run build && npx cap add ios && npx cap add android && npx cap sync`
4. Status bar: overlay webview with light style; the app already pads `env(safe-area-inset-*)`.
5. **Google sign-in on native:** `signInWithPopup` does not work inside Capacitor webviews. Add
   `@capacitor-firebase/authentication`, and in `FirebaseBackend.signInWithGoogle()` branch on `Capacitor.isNativePlatform()`
   to use native sign-in then `signInWithCredential`. Keep this inside `src/services/`.
6. Add `android/` and `ios/` to the ESLint ignore list (already present) and document the build in AGENTS.md.

### C. Pending product/tech items
- Firestore seed script (`scripts/seed-firestore.ts` using the Admin SDK + `src/data/seed.ts`).
- Tighten `firestore.rules` (field validation, limit swipe reads to participants, prevent `unreadCounts` tampering) and
  consider moving match creation to a Cloud Function trigger for stronger guarantees.
- Avatar upload (Firebase Storage) — `avatarUrl` currently falls back to generated initials.
- Unit tests for `src/lib/matching/*` (pure functions; Vitest suggested).
- Push notifications for new matches/messages (Capacitor Push + FCM).
- Pagination for jobs/talent queries once data grows (currently streams whole collections).
