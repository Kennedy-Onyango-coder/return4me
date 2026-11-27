# Return4me navigation roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main` at `6ffe38cd35990668e72a06b76ba234a3c7d942a0`  
**Approved scope:** N-01 Public navigation, N-02 Customer account, N-03 Agent workspace, N-04 Admin console, N-05 cross-platform acceptance.  
**Batching decision:** combine N-01 + N-02, then N-03 + N-04 where changes remain independently reviewable. N-05 is a cross-cutting acceptance pass.

## N-01 + N-02 — Public navigation and customer account

**Implementation status:** merged into `main` by PR #15 at `6ffe38cd35990668e72a06b76ba234a3c7d942a0` after the complete CI quality gate passed.

- [x] Add dedicated, addressable `/privacy` and `/terms` public paths through the existing route registry.
- [x] Expose the public mobile drawer and bottom tab bar as named navigation landmarks.
- [x] Move focus to the persistent main landmark after selecting a public drawer destination.
- [x] Allowlist customer account sections and reflect the selected section in `/account?section=...`.
- [x] Preserve only a validated `next` return destination when changing account sections.
- [x] Support browser Back/Forward for account-section selection.
- [x] GitHub Actions typecheck passed on first attempt.
- [x] Full GitHub Actions rerun passed after updating dependent route, metadata, sitemap and navigation contracts (PR #15 run 45849854967; all required checks green before merge).
- [ ] Browser validation at 320, 360, 390, 430, 1024, 1280 and 1440px.
- [ ] Verify keyboard focus, landmarks, route refresh and customer-session boundaries.

**Security boundary:** the account query accepts only `overview`, `lost`, `claims`, or `notifications`. It carries no claim data, phone number, OTP, session token or authorization. Server-side customer authentication remains authoritative.

## N-03 + N-04 — Agent and Admin navigation

**Implementation status:** implemented on PR #16, full GitHub Actions quality gate passed; ready for merge into `main`.

- [x] Agent workspace: added concise responsive section navigation for Work Queue, Handovers, Earnings and Payout Settings, with the operational queue first and anchors to the existing operational areas.
- [x] Preserved AgentView/AgentHub action handlers, custody transitions, payout policies, data sources and server authorization.
- [x] Admin desktop and mobile destinations now render from the shared `ADMIN_NAV_GROUPS` registry; duplicate hard-coded desktop definitions were removed.
- [x] Aligned Manual Review label and Categories icon with the registry.
- [x] Added allowlisted `/console?section=...` state with browser Back/Forward support; navigation state remains presentation-only and does not grant access.
- [x] Preserved existing Admin session, passcode, 2FA and server authorization boundaries.
- [x] GitHub Actions run 45853759444 passed: typecheck, full tests (362 test files; 6,834 passed, 10 skipped), frontend/server build and committed-secret guard.
- [ ] Browser visual and interaction acceptance (covered by N-05).

### N-03 + N-04 CI evidence — run 45853759444

- Dependency installation: passed.
- TypeScript typecheck: passed.
- Vitest: 362/362 test files passed; 6,834 passed, 10 skipped (6,844 total).
- Frontend and server build: passed.
- Committed-secret guard and its self-tests: passed.
- Browser visual/interaction acceptance is intentionally not claimed; it remains N-05.

## N-05 — Cross-platform acceptance

**Status:** pending.

- Browser tests at mobile, tablet and desktop widths.
- Keyboard-only traversal, Escape/focus restoration, visible focus and accessible landmark/current-section announcements.
- Direct URL, refresh, Back/Forward and no-horizontal-overflow checks.
- Verify unauthenticated users cannot access private dashboard content and navigation never substitutes for server authorization.
- Record exact CI and browser results; source-contract tests are not visual acceptance.

## Release and merge policy

Each implementation pair is reviewed and tested on a feature branch. Merge to `main` only after the full required GitHub Actions workflow passes and the relevant browser checks are recorded. No deployment or production action is included in this roadmap.

### First CI attempt — run 45849854967

- Dependency installation: passed.
- TypeScript typecheck: passed.
- Vitest: 354/361 test files passed; 6,820 passed, 10 skipped, 10 failed.
- Failure causes: old customer-dashboard tests prohibited all URL state; old public-drawer tests expected `role=group`; public route tests expected Privacy/Terms to remain at `/`; SEO metadata and sitemap fixtures did not yet include the newly addressable pages.
- Build and secret guard were skipped because the test step failed.
- The corrected PR passed the full workflow and was merged only after all checks were green.
