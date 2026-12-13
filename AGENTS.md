# AGENTS.md — JobSwipe canonical rules

This file is the single source of truth for every coding agent (Claude, Google Antigravity, OpenCode, Codex…)
working on this repository. Read it fully before changing code. Keep it current after every milestone.

## 1. Product in one paragraph

JobSwipe is a mobile-first, Tinder/Hinge-style **bidirectional job matchmaking** app.
**Talent** (job seekers) swipe on Job Cards; **Hiring Leads** (recruiters) pick one of their active jobs and swipe on
Talent Profiles for it. When `Talent → Job X == right` **and** `Hiring Lead (Job X) → Talent == right` (either order),
a match is created atomically, an **"It's a Match!"** overlay fires, and a realtime 1:1 chat scoped to that job unlocks.
If the Hiring Lead swipes right first, that job is boosted to the top of the talent's deck with a
**"Hiring Team Interested"** badge.

## 2. Branch strategy

`dev` (agent coding, Claude) → `staging` (Playwright E2E + preview verification, Antigravity/OpenCode) → `main` (release).
**Never commit directly to `main`.** Merges go through PRs; CI must be green.

## 3. Hard technical constraints (static export + Capacitor)

The app ships as a **pure static bundle** in `out/` that is deployed to Firebase Hosting / AWS Amplify and wrapped by
Capacitor for iOS/Android. Therefore:

- `next.config.ts` **must** keep `output: "export"` and `images: { unoptimized: true }`.
- **Forbidden:** Server Actions (`"use server"`), Route Handlers that run at request time, `cookies()` / `headers()`,
  middleware, ISR/revalidate, dynamic routes without `generateStaticParams`, and default `next/image` optimization
  (use plain `<img>`), `next/font/google` fetches at build time are discouraged (we use the system font stack).
- All data access is client-side through `src/services/` (Firebase JS SDK or Local Demo Mode).
- Navigation is a single static route (`/`) with in-app tab state, so deep links work inside Capacitor `file://`
  / `capacitor://` origins without server rewrites.
- Do not access `window`/`localStorage` during render; do it in effects or inside services.

## 4. Stack

Next.js 16 (App Router) · React 19 · TypeScript 5.9 (strict) · Tailwind CSS v4 (`@import "tailwindcss"`, theme tokens in
`src/app/globals.css`) · Framer Motion · Lucide React · Firebase JS SDK v13 (Auth + Firestore). ESLint 9 flat config
with `eslint-config-next`.

## 5. Directory map

```
.
├── AGENTS.md                 ← you are here (canonical rules)
├── CLAUDE.md                 ← Claude-specific execution rules, imports this file
├── HANDOFF_STATUS.md         ← progress log + next actions for the next agent
├── .github/workflows/ci.yml  ← npm ci → typecheck → lint → build (PRs to staging/main, pushes to dev/staging)
├── next.config.ts            ← output: 'export', images.unoptimized, trailingSlash
├── firebase.json             ← Hosting (public: out) + Firestore rules/indexes
├── firestore.rules           ← baseline security rules
├── .env.example              ← NEXT_PUBLIC_FIREBASE_* (leave API key empty for demo mode)
├── public/                   ← manifest.webmanifest, icon.svg
├── scripts/                  ← generate-cloud-market-seed.mjs (deterministic demo dataset generator)
└── src/
    ├── app/
    │   ├── layout.tsx        ← metadata, viewport (viewportFit: cover)
    │   ├── page.tsx          ← <AppProvider><AppShell/></AppProvider>
    │   └── globals.css       ← Tailwind v4 + palette tokens + safe-area helpers
    ├── types/domain.ts       ← Firestore data models + LIMITS + deterministic id helpers
    ├── data/seed.ts          ← typed wrapper over cloud-market-seed.json (LTM Cloud & Infra: 3 hiring leads, 20 roles, 100 talent, 22 swipes)
    │   (regenerate the JSON with `node scripts/generate-cloud-market-seed.mjs`; never hand-edit it)
    ├── lib/matching/
    │   ├── fitment.ts        ← hard filters + weighted 0–100 fitment score (pure)
    │   └── deck.ts           ← deck builders, priority boost, mutual check (pure)
    ├── services/
    │   ├── matchService.ts   ← ONLY import surface for UI; picks backend by env
    │   ├── types.ts          ← MatchBackend interface
    │   ├── firebaseBackend.ts← Auth + Firestore onSnapshot + transactional matching
    │   └── demoBackend.ts    ← localStorage-backed demo with cross-tab sync
    └── components/
        ├── AppProvider.tsx   ← global state (auth, profile, jobs, swipes, matches, tabs, celebration)
        ├── AppShell.tsx      ← 430px viewport frame, demo banner, bottom tabs, toast
        ├── AuthScreen.tsx    ← Email/Password + Google (Firebase mode only)
        ├── BottomSheet.tsx   ← draggable drawer
        ├── ui.tsx            ← Avatar, LogoMark, FitmentBadge, LocationPill, SkillChip, PromptBlock, EmptyState
        ├── discover/         ← DiscoverTab, SwipeCard, CardContent, ActionDock, DetailsSheet, ActiveJobSelector
        ├── matches/          ← MatchesTab, ChatView, MatchOverlay, icebreakers
        └── profile/          ← ProfileTab, PersonaSwitcher, SeekerProfileEditor, JobManager, fields
```

## 6. Service abstraction & Local Demo Mode

- UI code imports from `@/services/matchService` only. **Never import `firebase/*` outside `src/services/`.**
- `loadMatchService()` returns `FirebaseBackend` when `NEXT_PUBLIC_FIREBASE_API_KEY` is set, otherwise `DemoBackend`.
  Both are dynamically imported so the Firebase SDK is code-split away from demo builds.
- Demo Mode persists to `localStorage` key `jobswipe-demo-v2` (bump the key whenever seeds change), syncs across tabs via the `storage` event, auto-signs in
  as the seeded Talent (Aarav Mehta) or Hiring Lead (Priya Nair, TA Lead for LTM Cloud & Infra India), and simulates up to 3 counterpart chat replies.
- Persona Switcher: demo mode swaps between the two demo identities; Firebase mode flips `users/{uid}.activeRole`.

## 7. Firestore schema (`src/types/domain.ts`)

| Collection | Doc id | Fields |
|---|---|---|
| `users/{uid}` | auth uid | `uid, name, avatarUrl, headline, currentCity, activeRole ('seeker'\|'recruiter'), targetRole, experienceYears, workMode ('Remote'\|'Hybrid'\|'On-site'), expectedSalary, noticePeriod, skills[{name, core}] (≤8, first 4 core), highlights[{prompt, answer≤160}]×2, bio` |
| `jobs/{jobId}` | auto | `jobId, recruiterId, recruiterName, companyName, roleTitle, isActive, city, workMode, minExperience, maxExperience, mustHaveSkills (≤5), salaryBand, pitch (≤220), highlights×2, fullDescription` |
| `swipes/{swipeId}` | `${actorId}_${targetId}_${jobId}` | `actorId, targetId, jobId, direction ('left'\|'right'), createdAt` — talent swipes use `targetId = jobId`; hiring-lead swipes use `targetId = seekerUid` |
| `matches/{matchId}` | `${jobId}_${seekerId}` | `matchId, jobId, jobTitle, companyName, recruiterId, seekerId, fitmentScore, createdAt, lastMessage` + denormalized `seekerName, seekerAvatarUrl, recruiterName, lastMessageAt, unreadCounts{uid:n}` |
| `matches/{matchId}/messages/{id}` | auto | `senderId, text, createdAt, read` |

Deterministic swipe/match ids make the mutual check a pair of point reads inside one Firestore **transaction**
(`FirebaseBackend.recordSwipe`), so a match is created exactly once regardless of who swipes last.

## 8. Matching & fitment engine (`src/lib/matching/`)

Hard filters (card never enters the deck):
1. **Work mode conflict** — Remote talent accepts Remote only; Hybrid accepts Remote/Hybrid; On-site accepts all.
2. **City mismatch** on Hybrid/On-site roles (case-insensitive).
3. **Experience floor** — talent more than 1 year below `minExperience`.
4. **Zero overlap** with `mustHaveSkills` (normalized: lowercase, alphanumerics plus `+#`).

Fitment score (integer 0–100): **Skills 50%** (each matched must-have earns 1, or 1.5 if it's one of the talent's top-4
core skills, out of 1.5 per must-have) + **Experience 25%** (in band = 1, 1 yr under = 0.5, overqualified −0.1/yr floor 0.5)
+ **Location/Work mode 25%** (exact mode 0.5 / compatible 0.3, plus 0.5 for same city or remote role).

Deck order (talent): "Hiring Team Interested" boosted cards first, then fitment desc, then id. Recruiter deck: fitment desc.

## 9. Design system

Mobile shell `max-w-[430px] mx-auto h-[100dvh]`, framed on desktop (`sm:` rounded border + shadow), full-bleed on mobile,
`pt-safe` / `pb-safe` helpers for `env(safe-area-inset-*)`. Palette: canvas `#FAFAFA`, cards `#FFFFFF` + slate-200 border,
ink `#0F172A`, accent indigo `#4F46E5`, emerald `#10B981` (Interested/Match), rose `#F43F5E` (Pass).

## 10. Test hooks (`data-testid`)

Keep these stable; Playwright depends on them.

| Area | Test ids |
|---|---|
| Shell | `app-shell`, `app-loading`, `demo-banner`, `bottom-nav`, `tab-discover`, `tab-matches`, `tab-profile`, `matches-unread-badge`, `toast` |
| Discover | `discover-tab`, `discover-persona-label`, `active-job-selector`, `card-stack` (`data-count`), `swipe-card-top`, `swipe-card-1`, `swipe-card-2`, `swipe-card-exiting`, `card-title`, `card-fitment`, `badge-hiring-team-interested`, `stamp-interested`, `stamp-pass`, `card-view-full-details`, `deck-empty`, `discover-go-roles` |
| Dock | `action-dock`, `swipe-rewind`, `swipe-pass`, `swipe-details`, `swipe-interested` |
| Details | `details-sheet`, `details-sheet-close`, `details-description` |
| Match | `match-modal`, `match-fitment`, `match-send-message`, `match-keep-swiping` |
| Matches/Chat | `matches-tab`, `matches-list`, `match-item-{matchId}`, `match-unread-badge`, `chat-view`, `chat-back`, `chat-title`, `chat-messages`, `chat-message-mine`, `chat-message-theirs`, `icebreakers`, `icebreaker-{0..2}`, `chat-input`, `chat-send` |
| Profile | `profile-tab`, `profile-display-name`, `persona-switcher`, `persona-talent`, `persona-hiring-lead`, `seeker-profile-editor`, `profile-*` fields, `profile-save`, `profile-workmode-{remote,hybrid,on-site}` |
| Roles | `job-create`, `job-list`, `job-row-{jobId}`, `job-toggle-{jobId}`, `job-edit-{jobId}`, `job-editor-sheet`, `job-editor`, `job-title`, `job-company`, `job-city`, `job-min-exp`, `job-max-exp`, `job-workmode-*`, `job-salary`, `job-skills`, `job-pitch`, `job-highlight-{0,1}`, `job-description`, `job-save` |
| Demo/Auth | `demo-identity-select`, `demo-reset`, `auth-screen`, `auth-name`, `auth-email`, `auth-password`, `auth-submit`, `auth-google`, `auth-toggle-mode`, `auth-error`, `sign-out` |

Keyboard: ←/→ swipe, ↑ opens details (desktop only).

## 11. Mandatory verification (every commit to `dev` / `staging`)

```bash
npm ci
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm run build       # next build → static export in out/
```

All three must pass with zero errors. CI (`.github/workflows/ci.yml`) enforces this on PRs to `staging` and `main`.

## 12. Agent etiquette

- Update `HANDOFF_STATUS.md` (completed / pending / test targets) after every milestone.
- Keep business logic pure and in `src/lib/`; keep I/O in `src/services/`.
- Add new interactive controls with a `data-testid` and list it in §10.
- Don't add dependencies that require a Node server at runtime.
