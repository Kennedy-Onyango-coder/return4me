# Return4me navigation roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main` at `fad600ca300b6e5ecb868ff38928a37ec0f0f03e`  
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

**Implementation status:** merged into `main` by PR #16 at `fad600ca300b6e5ecb868ff38928a37ec0f0f03e` after fresh GitHub Actions run 45951625116 passed.

- [x] Agent workspace: added concise responsive section navigation for Work Queue, Handovers, Earnings and Payout Settings, with the operational queue first and anchors to the existing operational areas.
- [x] Preserved AgentView/AgentHub action handlers, custody transitions, payout policies, data sources and server authorization.
- [x] Admin desktop and mobile destinations now render from the shared `ADMIN_NAV_GROUPS` registry; duplicate hard-coded desktop definitions were removed.
- [x] Aligned Manual Review label and Categories icon with the registry.
- [x] Added allowlisted `/console?section=...` state with browser Back/Forward support; navigation state remains presentation-only and does not grant access.
- [x] Preserved existing Admin session, passcode, 2FA and server authorization boundaries.
- [x] GitHub Actions run 45951625116 passed after the roadmap update: dependency installation, typecheck, full test suite, frontend/server build and committed-secret guard.
- [ ] Browser visual and interaction acceptance (covered by N-05).

### N-03 + N-04 CI evidence — run 45951625116

- Dependency installation: passed.
- TypeScript typecheck: passed.
- Vitest: 362/362 test files passed; 6,834 passed, 10 skipped (6,844 total).
- Frontend and server build: passed.
- Committed-secret guard and its self-tests: passed.
- Browser visual/interaction acceptance is intentionally not claimed; it remains N-05.

## N-05 — Cross-platform acceptance

**Status:** merged into `main` by PR #17 at `559d2c94901e3ac0346d58db6f0c317e0e7e9ad7` after CI run 45988508509 (run #271) passed all checks.

- [x] Reuse the existing synthetic-data DevTools browser harnesses rather than introducing an unneeded Playwright dependency.
- [x] Make both browser harnesses portable across Windows Edge and CI Chromium through `R4M_BROWSER_EXECUTABLE` and configurable ports.
- [x] Add CI browser execution after the production build and retain JSON evidence as a workflow artifact.
- [x] Add strict failure conditions for blank/unmounted screens, runtime errors, horizontal page overflow, sub-24px targets, clipped tables, distorted images and unmocked API calls.
- [x] Fixed CI run 45986295131 browser-startup failure: the DevToolsActivePort parser used double-escaped newline/digit regexes, so a valid Chromium port was never recognized. Corrected the line split and numeric-port validation in `scripts/audit-browser.mjs` (commit `8ab6f522fca899aeae06a7c880cd7fa1494be0fb`).
- [ ] Pass the new browser keyboard/focus audit on the CI runner after the parser fix; full rerun is pending.
- [ ] Pass the responsive/route audit at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px.
- [ ] Inspect all findings and remediate confirmed UI regressions without changing role, custody or payment semantics.
- [ ] Verify direct URLs, refresh and Back/Forward for public, customer, Agent and Admin sections.
- [ ] Complete manual assistive-technology review; automated DOM checks do not replace screen-reader testing.

**Safety boundary:** both browser audits serve the production frontend build against deterministic synthetic API fixtures. They do not connect to PostgreSQL, real customer/Agent/Admin accounts, IntaSend, SMS/email providers or production records. Client-side synthetic identity is for rendering only; server authorization remains covered by the existing security/API tests.

## Release and merge policy

Each implementation pair is reviewed and tested on a feature branch. Merge to `main` only after the full required GitHub Actions workflow passes and the relevant browser checks are recorded. No deployment or production action is included in this roadmap.

### Historical first CI attempt — run 45849854967

- Dependency installation: passed.
- TypeScript typecheck: passed.
- Vitest: 354/361 test files passed; 6,820 passed, 10 skipped, 10 failed.
- Failure causes: old customer-dashboard tests prohibited all URL state; old public-drawer tests expected `role=group`; public route tests expected Privacy/Terms to remain at `/`; SEO metadata and sitemap fixtures did not yet include the newly addressable pages.
- Build and secret guard were skipped because the test step failed.
- The corrected PR passed the full workflow and was merged only after all checks were green.


### N-05 CI failure analysis — run 45986295131

- Dependency installation, TypeScript typecheck, full Vitest suite and production frontend/server build: passed.
- Chromium executable discovery: passed (`/usr/bin/google-chrome`).
- Browser keyboard/focus audit: failed because the DevToolsActivePort parser used over-escaped regular expressions (`\\\\r?\\\\n` and `^\\\\d+$`) and therefore rejected the numeric port value.
- Responsive/route audit and committed-secret guard: skipped after the browser step failed.
- Corrective source change: parser now splits actual CR/LF sequences and validates digits with `/^\\d+$/`. A fresh Actions run must pass both browser audits and the remaining gate before merge.


### N-05 final CI and merge evidence — run 45988508509 (run #271)

- Dependency installation: passed.
- TypeScript typecheck: passed.
- Full Vitest suite: passed.
- Frontend and server build: passed.
- Chromium discovery: passed.
- Browser keyboard/focus acceptance: passed.
- Responsive and route acceptance: passed with strict mode enabled.
- Browser audit evidence artifact `return4me-navigation-browser-audits` uploaded successfully (21,423 bytes; 14-day retention).
- Committed-secret guard: passed.
- PR #17 merged into `main` on 2026-11-27 at `559d2c94901e3ac0346d58db6f0c317e0e7e9ad7`.
- Remaining independent acceptance: manual screen-reader/assistive-technology review. This is not represented as completed by automated browser checks.

## Post-merge local verification follow-up — 2026-11-28

**Status:** corrective source and regression-test changes are committed on `fix/windows-assignment-event-order`; GitHub Actions acceptance is pending. No deployment or production operation is included.

- [x] Confirmed the UX-15 navigation marker exists in the current AdminView source. The failing Windows test read source files without normalising CRLF, so its LF-only JSX marker could not match a Windows checkout. The test read helper now normalises CRLF to LF before source-contract slicing.
- [x] Corrected assignment-event chronology at the write boundary. Before inserting an event, the transaction reads the item's existing history and assigns a `created_at` strictly later than the latest prior event. This removes reliance on random event IDs when JavaScript Date timestamps collide within one millisecond.
- [x] Added a regression assertion that the same item's `assigned` and `unassigned` history entries remain in chronological order, including same-millisecond writes.
- [x] Reviewed the reported 15px desktop width difference against `scripts/audit-responsive.mjs`: the strict check computes overflow as `Math.max(0, document.documentElement.scrollWidth - window.innerWidth)`. A document width 15px below the outer viewport is not horizontal overflow; the audit does not report it as such.
- [x] GitHub Actions run #276 (46129041022) on head `11b8059a816c439188dd994061f40c0a7966c297`: TypeScript, full Vitest suite, frontend/server build, Chromium discovery, browser keyboard/focus audit, strict responsive/route audit, browser evidence upload and committed-secret guard all passed.
- [x] Reviewed the CI evidence: the corrected PR head has one successful quality-gate job and no failed or skipped quality-gate steps. PR #18 remains unmerged pending the user's separate merge authorization.
- [ ] Independent manual screen-reader/assistive-technology review remains outstanding.

### Follow-up CI correction — 2026-11-28

- [x] Investigated failed GitHub Actions run #274 (46127128537). Dependency installation and TypeScript passed; Vitest failed one source-contract assertion in batch3AssignmentHistorySchema.test.ts because it still prohibited any third direct table read.
- [x] Corrected the invariant rather than weakening the architecture: it now explicitly permits exactly two application read APIs and one transaction-local chronology lookup inside the sole append-only writer. The test verifies that the third read is made through the caller's transaction handle and is scoped to the same item id; all other direct table reads remain prohibited.
- [x] Reran the complete GitHub Actions workflow on the updated PR head: run #276 (46129041022) passed every quality-gate step, including build, both browser audits, evidence upload and committed-secret guard.
- [x] Kept PR #18 unmerged; merge remains a separate approval decision. Independent manual screen-reader/assistive-technology review remains outstanding.


### Successful corrective CI rerun — run #276 (46129041022)

- Head: `11b8059a816c439188dd994061f40c0a7966c297` on `fix/windows-assignment-event-order`.
- The sole `Lint, test, build` job completed successfully.
- Dependency installation, TypeScript typecheck, full Vitest suite, frontend/server build, Chromium discovery, browser keyboard/focus audit, strict responsive/route audit, browser evidence upload and committed-secret guard all passed.
- No quality-gate steps were failed or skipped.
- PR #18 remains open and unmerged pending separate merge authorization; no deployment or production operation was performed.
- Manual screen-reader/assistive-technology review remains an independent acceptance item.


---

## NAV-01 + NAV-02 + NAV-03 + NAV-04 — Premium global navigation redesign

**Approved scope:** premium visual direction; retain the existing Return4me logo; mobile bottom navigation with a single More disclosure; retain Light/Dark/System preferences and App-owned persistence.

**Implementation status:** implemented on `feat/premium-navbar-redesign`; PR #28 remains open and unmerged. Automated CI acceptance passed on exact PR head `118efcbfeb04ca487e2e9dcb3c0c859028d087c5`. The base is `main` at `a528bc0bfbf11f4d02ff072f5cc5b9eb502690a1`.

- [x] Confirmed the current default branch and base SHA before editing.
- [x] Confirmed no open navbar-related pull request conflicts.
- [x] Preserved the existing wordmark asset and App-owned appearance state.
- [x] Upgraded header chrome, spacing, desktop navigation grouping, active-state surfaces, drawer geometry and mobile bottom-bar treatment using existing semantic appearance tokens.
- [x] Replaced the compact native appearance select with an accessible Light/Dark/System segmented control; the shared component remains stateless and uses the existing callback contract.
- [x] Avoided duplicate mobile menu triggers: the header disclosure is tablet-only; the mobile bottom bar owns the phone-sized More disclosure.
- [x] Kept Escape focus restoration tied to the actual trigger that opened the menu, including the bottom-bar More control.
- [x] Raised the desktop active destination to a contrasting elevated surface inside the muted navigation capsule.
- [x] Kept customer account-cookie state distinct from Agent/Admin token sessions; kept Admin visibility gated; did not add Agent Portal to public navigation.
- [x] Targeted navbar, appearance, route, session and responsive source-contract tests passed in the full CI suite.
- [x] Full typecheck, full Vitest suite, production build, browser keyboard/focus audit and strict responsive/route audit passed in CI run #437.
- [x] Remediated the source-contract failures and corrected the phone browser audit to exercise the visible More control; exact-head CI run #437 passed.
- [ ] Complete independent manual mobile/tablet/desktop visual and screen-reader review; automated CI is not a substitute.
- [ ] Merge only after all required workflows pass and after separate user merge authorization.

**Acceptance boundary:** implementation on the feature branch is not independent acceptance and is not production readiness. No deployment, database migration, credential change, notification change or authentication-policy change is included.


### NAV-01–04 CI failure and corrective pass — run #433

- [x] Investigated failed Actions run #433 (46298394420) on head c245d697f333dad11588e60f8de19bc1f309f08a.
- [x] Dependency installation and TypeScript typecheck passed.
- [x] Full test run reached 6,778 passed / 10 skipped; 2 tests failed and one suite failed during source-contract setup (373 test files total).
- [x] Root causes isolated to stale source-contract expectations after the approved redesign: logo class ordering, legacy native-select options, prior drawer/tab-bar class anchor, obsolete 48px-vs-44px test assumptions, old utility tray/container/header class names, and the former menu-trigger ref used for Escape focus.
- [x] Corrected implementation/test contracts to retain the actual UX requirements: native logo button, 44px minimum touch targets, stateless Light/Dark/System controls, drawer boundary, focus return to the opening trigger, and current responsive layout.
- [ ] Fresh complete Actions rerun must pass all tests, build, Chromium keyboard/focus, responsive/route audits and secret guard before next batch is considered unblocked.
- [ ] Manual visual and screen-reader acceptance remains outstanding.


- [x] Kept all new navbar corner treatments on the established radius ladder (`rounded-standard` / `rounded-full`) rather than adding raw `rounded-xl` values.
- [x] Updated active desktop-link and typography source contracts to assert the new elevated active surface and rounded navigation capsule.


### NAV-01–04 browser acceptance correction — run #436

- [x] Dependency installation, TypeScript typecheck, full Vitest suite, production build and Chromium discovery passed on head `493fe1b514e1f316444238f8e2f93884292f8150`.
- [x] Browser keyboard/focus audit reached the real application and correctly detected that its phone test still selected the compact header's hidden `Open menu` button instead of the new phone bottom-bar `More navigation options` control. The disclosure closed, but focus could not return to a hidden trigger.
- [x] Updated the synthetic browser audit to open, close and verify focus on the visible phone `More` control. The focus-restoration requirement is unchanged; only the test now targets the approved phone navigation affordance.
- [x] Added a regression contract preventing the browser audit from reverting to the hidden header trigger on phone layouts.
- [ ] Fresh complete workflow must pass browser keyboard/focus, responsive/route acceptance, evidence upload and committed-secret guard before the navbar batch is unblocked.


### Exact-head automated acceptance — CI run #437

- [x] Workflow: [#437 passed](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46300047299) on commit `118efcbfeb04ca487e2e9dcb3c0c859028d087c5`.
- [x] Dependency installation and `npm run lint` (TypeScript) passed.
- [x] Vitest: **373/373 test files passed; 6,806 tests passed; 10 skipped; 0 failed**.
- [x] Frontend/server production build passed.
- [x] Chromium keyboard/focus browser audit passed, including Escape dismissal and focus restoration to the visible phone More control.
- [x] Strict responsive/route browser audit passed. Harness integrity was clean: no unmocked API endpoint, blank capture, or Agent queue fixture mismatch.
- [x] Browser evidence artifact `return4me-navigation-browser-audits` uploaded successfully (20,571 bytes).
- [x] Committed-secret guard and self-tests passed.
- [ ] Independent human visual and screen-reader acceptance remains outstanding.
- [ ] Local Windows verification remains pending.
- [ ] PR #28 remains open and unmerged; no production deployment is authorised.

**Automated acceptance is green; independent acceptance and production readiness are not implied.**
