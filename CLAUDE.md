# CLAUDE.md

@AGENTS.md

## Claude execution rules

1. **Read `AGENTS.md` and `HANDOFF_STATUS.md` first.** AGENTS.md is canonical; if this file and AGENTS.md disagree, AGENTS.md wins.
2. **Branch:** work on `dev` (or a `claude/*` branch merged into `dev`). Never commit to `main`; never push to `staging`
   unless explicitly asked.
3. **Static export only.** Before adding any Next.js feature, confirm it works with `output: "export"`. No Server Actions,
   no `cookies()`/`headers()`, no request-time route handlers, no `next/image` optimization.
4. **Firebase stays behind `src/services/`.** UI imports `@/services/matchService` only, and every new backend method
   must be implemented in both `firebaseBackend.ts` and `demoBackend.ts`.
5. **Pure matching logic.** `src/lib/matching/*` must stay deterministic and side-effect free.
6. **Test ids.** Every new interactive control gets a stable `data-testid`, documented in AGENTS.md §10.
7. **Before every commit run:** `npm run typecheck && npm run lint && npm run build`. Do not commit if any fail.
8. **After each milestone** update `HANDOFF_STATUS.md` (what changed, what's pending, what to test).
