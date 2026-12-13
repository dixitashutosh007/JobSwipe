# HANDOFF_STATUS.md

_Last updated: 2026-12-13 · Branch: `dev` · Author: Claude (milestone 2: LTM Cloud & Infra demo dataset)_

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

## 🌱 Pre-seeded demo data: LTM Cloud & Infra market (milestone 2)

Source of truth: `src/data/cloud-market-seed.json`, generated deterministically by
`node scripts/generate-cloud-market-seed.mjs` (edit the generator, never the JSON). `src/data/seed.ts` is a thin typed
wrapper over the JSON; a future Firestore seed script should read the same JSON. localStorage key bumped to
`jobswipe-demo-v2` (the v1 key is deleted on load) so old demo state never masks the new data.

- **Hiring leads (3, all `companyName: "LTM"`):** Priya Nair (TA Lead India, the demo Hiring Lead, owns the 13 offshore
  roles), Jordan Ellis (Americas, 5 roles), Hannah de Vries (UK & Europe, 2 roles).
- **Roles (20):** 2026 market-shaped titles, experience bands, must-haves (≤5) and salary bands.
  - Bangalore (Hybrid): Technical Architect 16–20, Cloud Architect 10–14, AI Engineer (GenAI) 6–10, SRE 5–9.
  - Pune (Hybrid): AWS Cloud Engineer 6–10, DevOps Engineer 6–10, FinOps Lead 5–9.
  - Mumbai (Hybrid): Presales Solution Architect 8–10, Cloud Migration Lead (VMware→Azure) 10–14, Azure Infra Engineer 5–8.
  - Noida: System Administrator 4–6 (On-site), Cloud Support L2 4–6, Cloud Security Engineer 6–10.
  - Onsite/US: AWS Alliance Sales (Remote, any US state) 10–15, Client Partner BFSI New York 16–18, Cloud Architect
    Life Sciences Jersey City 12–16, Migration Program Manager Dallas 12–16, Cloud Operations Lead Tampa 10–14.
  - Onsite/Europe: Client Partner London 16–18, Azure Cloud Architect Amsterdam 10–15.
- **Talent (100, fictional):** 5 targeted per role: 2 strong fits, 2 partial fits (1 yr under or overqualified, fewer
  must-haves, compatible but different work mode) and 1 edge profile removed by a hard filter for that role (other city,
  too junior, remote-only or zero skill overlap). Cross-matching gives 175 of 2,000 seeker×role pairs passing hard
  filters (45 high ≥75, 88 mid, 42 low); 11 talent have an empty deck on purpose (remote-only or no local opening).
- **Demo Talent Aarav Mehta** (Senior SRE, Bangalore, 9 yrs, Hybrid): deck of 3 = Site Reliability Engineer (90%,
  Hiring Team Interested), Cloud Architect (68%, Hiring Team Interested), AI Engineer (60%). Technical Architect is
  filtered (experience) and Pune/Mumbai/Noida roles are filtered (city).
- **Pre-staged swipes (22):** Priya → Aarav on SRE + Cloud Architect; a strong and a partial applicant already
  right-swiped each of 7 Priya roles (Technical Architect: Ritu Pandey, Sneha Shetty; AWS Engineer: Abhishek Bhat,
  Suresh Mishra; DevOps: Vikram Thakur, Farah Mathew; AI Engineer: Nikhil Malhotra, Neha Kulkarni; Cloud Support:
  Varun Shah, Sneha Agarwal; Presales: Tanvi Shah, Imran Verma; Migration Lead: Arjun Shah, Gurpreet Patil);
  applicants on 4 onsite roles; Jordan → Samantha Murphy (NJ architect), Hannah → Lotte Smit (Amsterdam).
- Review copies for humans: `roles.csv` and `candidates.csv` in the project files (`demo-data/`).

### 60-second demo walkthrough
1. `npm run dev` → opens as **Talent (Aarav)**. Top card: Site Reliability Engineer, 90% fit, "Hiring Team Interested".
2. Swipe right → **It's a Match!** → *Send a message* → tap an icebreaker → simulated reply arrives in ~1.4 s.
3. **Profile → Hiring Lead** → you're Priya; the match overlay fires for her side too. Active role defaults to
   *Technical Architect – Cloud & Infra* (5 candidates). Top card Abhishek Pillai (97%); swipe right on Ritu Pandey
   (2nd card, she already applied) → match.
4. **Profile → Demo tools** lets you become any of the 100 candidates or the 3 hiring leads. **Reset demo data**
   restores seeds.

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
| `talent-deck.spec` | `card-stack[data-count=3]`; top `card-title` = "Site Reliability Engineer"; 2× `badge-hiring-team-interested`; "Technical Architect – Cloud & Infra" and Pune/Mumbai/Noida roles never appear (hard filters) |
| `talent-match.spec` | `swipe-interested` → `match-modal` visible → `match-send-message` → `chat-view`; `icebreaker-0` → 1 `chat-message-mine`, then a `chat-message-theirs` within 3 s |
| `drag-swipe.spec` | mouse drag top card +250px → `stamp-interested` opacity > 0 mid-drag; release → match modal |
| `pass-rewind.spec` | `swipe-pass` → count −1; `swipe-rewind` → count +1 and same title back on top |
| `details-sheet.spec` | `swipe-details` → `details-sheet` with `details-description`; `details-sheet-close` hides it |
| `persona-switch.spec` | `tab-profile` → `persona-hiring-lead` → `demo-banner` text includes "HIRING LEAD"; `active-job-selector` visible |
| `recruiter-match.spec` | as Hiring Lead on "Technical Architect – Cloud & Infra": `card-stack[data-count=5]`; `swipe-pass` (Abhishek Pillai) → `swipe-interested` (Ritu Pandey) → `match-modal` |
| `unread.spec` | after a match + message from the other persona, `matches-unread-badge` shows; opening chat clears it |
| `roles.spec` | `job-create` → fill `job-title`, `job-skills` → `job-save` → new `job-row-*`; `job-toggle-*` off removes it from `active-job-selector` |
| `profile.spec` | edit `profile-city` to "Pune" and save → Discover deck changes (Bangalore SRE/Cloud Architect cards filtered out) |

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
- Firestore seed script (`scripts/seed-firestore.ts` using the Admin SDK + `src/data/cloud-market-seed.json`: write
  `recruiters`+`seekers` to `users`, `jobs` to `jobs`, `swipes` to `swipes` with ids from `swipeId()`).
- The fitment engine has no country/relocation concept: an On-site candidate in India passes a Remote US role if skills
  overlap. The seed avoids this by giving the US sales role sales-specific must-haves; consider a `country` field later.
- Tighten `firestore.rules` (field validation, limit swipe reads to participants, prevent `unreadCounts` tampering) and
  consider moving match creation to a Cloud Function trigger for stronger guarantees.
- Avatar upload (Firebase Storage) — `avatarUrl` currently falls back to generated initials.
- Unit tests for `src/lib/matching/*` (pure functions; Vitest suggested).
- Push notifications for new matches/messages (Capacitor Push + FCM).
- Pagination for jobs/talent queries once data grows (currently streams whole collections).
