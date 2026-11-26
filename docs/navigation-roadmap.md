# Return4me navigation roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main` at `862d6c45c12deb150e8b12c541a7f2e73559abfc`  
**Approved scope:** N-01 Public navigation, N-02 Customer account, N-03 Agent workspace, N-04 Admin console, N-05 cross-platform acceptance.  
**Batching decision:** combine N-01 + N-02, then N-03 + N-04 where changes remain independently reviewable. N-05 is a cross-cutting acceptance pass.

## N-01 + N-02 — Public navigation and customer account

**Implementation status:** source changes prepared on `feat/navigation-public-account`; first CI attempt found dependent source-contract, route metadata and sitemap tests that still encoded the previous navigation contract. Fixes are being applied before rerunning CI.

- [x] Add dedicated, addressable `/privacy` and `/terms` public paths through the existing route registry.
- [x] Expose the public mobile drawer and bottom tab bar as named navigation landmarks.
- [x] Move focus to the persistent main landmark after selecting a public drawer destination.
- [x] Allowlist customer account sections and reflect the selected section in `/account?section=...`.
- [x] Preserve only a validated `next` return destination when changing account sections.
- [x] Support browser Back/Forward for account-section selection.
- [x] GitHub Actions typecheck passed on first attempt.
- [ ] Rerun full tests after updating dependent route, metadata, sitemap and navigation contracts.
- [ ] Build and committed-secret guard (skipped after the first test failure).
- [ ] Browser validation at 320, 360, 390, 430, 1024, 1280 and 1440px.
- [ ] Verify keyboard focus, landmarks, route refresh and customer-session boundaries.

**Security boundary:** the account query accepts only `overview`, `lost`, `claims`, or `notifications`. It carries no claim data, phone number, OTP, session token or authorization. Server-side customer authentication remains authoritative.

## N-03 + N-04 — Agent and Admin navigation

**Status:** approved, pending implementation after N-01/N-02 checks.

- Agent workspace: provide concise section navigation for Work Queue, Handovers, Earnings and Payout Settings, with the operational queue first. Preserve all existing action handlers, custody transitions, payout policies and server authorization.
- Admin console: render desktop and mobile destinations from the same registry, eliminating label/icon/order drift. Preserve the current 14-section set and existing role/2FA gates. Add allowlisted, URL-backed section selection only if it can be integrated without weakening route/session boundaries.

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
- These failures are being fixed as compatibility updates; no merge is permitted until the complete workflow passes.
