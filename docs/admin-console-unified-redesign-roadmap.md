# Admin Console unified redesign roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main` at `d1821c073c8c2476b157255563a7e4ab9a56dcd6`  
**Feature branch:** `feat/admin-console-unified-redesign`  
**Scope:** Consolidated implementation of the Admin Console audit and redesign  
**Release status:** In progress; not merged; not production-ready.

## Delivery approach

The original six batches are consolidated into three phases on one branch and one PR:

1. **Foundation and financial safety:** refund read-state integrity, exhaustive route audit, payment webhook diagnostics, and an explicit privileged-role policy review.
2. **Unified console redesign:** grouped navigation, a dedicated Security & Access workspace, and a clean operational dashboard with consistent responsive patterns.
3. **Integration and acceptance:** modularization where safe, role-by-role and browser acceptance, accessibility, CI evidence, and local verification instructions.

## Findings confirmed during source audit

- The console had 14 wired sections. Payment webhook-delivery records had a backend read endpoint and a named Admin read permission but no visible section.
- Refund reconciliation converted a failed first read into an empty array. The UI could consequently claim there were no refunds awaiting reconciliation when the server had not successfully answered.
- The Admin route audit used a manually maintained list of extracted route modules and omitted `PATCH` from its method matcher. This could allow a new extracted endpoint to escape the static audit.
- Administrator 2FA and one-time second-administrator provisioning were embedded in the Overview rather than a dedicated security workspace.
- The top bar already provides a global dashboard refresh; redundant page-level refresh controls should be removed only after their distinct loading and data scopes are verified.
- `AdminView.tsx` is a large integration component. It should be decomposed incrementally after the section contracts are pinned, not rewritten in one pass.

## Privileged-role policy discrepancy — do not widen access implicitly

The archived `docs/archive/ROLE_SEPARATION_PLAN.md` describes a flat `admin` privilege model and explicitly says the `owner` role in the session model is not a platform SuperAdmin tier. The current authorization service grants no Admin permissions to a principal whose role is `owner`, and sensitive endpoints retain explicit `role === 'admin'` checks.

This differs from the product policy previously discussed for Return4me (platform Owner as final authority). No endpoint grants or role checks are being widened in this implementation until the intended platform Owner identity is reconciled with the current database/session model and the route-to-role matrix is explicitly captured. In particular, payout-repair proposal/confirmation permissions remain deliberately ungranted to every role.

## Implementation evidence

### Phase 1 — foundation and financial safety

- [x] Created a dedicated feature branch from the recorded `main` baseline.
- [x] Added a read-only Payment Webhook Deliveries panel over `GET /api/admin/webhook-deliveries`.
- [x] Added Payment Webhooks to the Finance navigation and mounted the panel as its own section.
- [x] Moved administrator 2FA and one-time administrator provisioning out of Overview into Security & Access.
- [x] Moved Audit Log navigation into Security & Access.
- [x] Changed refund reconciliation to retain the last successful rows and expose read failures; empty-state copy now requires a successful read.
- [x] Expanded the static admin route audit to read every `src/routes/*.ts` module and recognize GET, POST, PUT, PATCH and DELETE routes.
- [x] Added regression tests for refund reconciliation error states and the read-only webhook panel.
- [x] Updated section-set and registry parity tests for the new destinations.
- [ ] Verify all extracted route modules pass the expanded authorization scanner.
- [ ] Run full TypeScript, automated test, build and browser acceptance on the exact PR head.
- [ ] Review the role discrepancy and obtain explicit approval for any platform Owner elevation or role migration.

### Phase 2 — unified console redesign

- [x] Establish separate Security & Access navigation.
- [x] Establish a dedicated payment webhook diagnostics workspace.
- [x] Reshape Overview into a responsive operational command centre: attention queues first, financial summary beside recent ledger activity on wide screens, with live validated figures only; remove the duplicated audit timeline.
- [x] Remove the duplicate page-title refresh action; the contextual top bar remains the single global dashboard refresh.
- [ ] Standardize table density, filters, empty/error/loading states and mobile overflow across operational sections.
- [ ] Verify desktop sidebar collapse and mobile drawer remain keyboard-accessible.

### Phase 3 — integration and acceptance

- [ ] Split the integration responsibilities in `AdminView.tsx` into smaller section components/hooks without changing API contracts.
- [ ] Add role-by-role endpoint and UI acceptance once the Owner/Admin role model is resolved.
- [ ] Run Chromium keyboard/focus and responsive/route audits with synthetic data.
- [ ] Confirm no payment-provider calls, payout actions, refunds, or other money movement were introduced by the diagnostics UI.
- [ ] Update this roadmap with exact workflow run, test counts, changed files and acceptance evidence.
- [ ] Open one PR; do not merge until CI passes and the user explicitly approves.

## Safety constraints

- Webhook diagnostics are read-only. No replay, retry, mark-resolved or payment mutation is exposed.
- Refund reconciliation never auto-retries or moves money on a read failure.
- Existing payout-repair permissions remain denied by default.
- Existing authentication, session-revocation, audit-trail and financial controls must be preserved.
- No deployment, production migration, provider operation or merge is authorized by this roadmap.

## Verification record

No local Windows run has been performed from this environment. GitHub Actions must be checked against the final branch head before reporting tests as passed. Passing CI is necessary but does not establish independent product acceptance or production readiness.


## CI failure follow-up — 2026-11-30

- Latest completed CI run before this correction: [#46315175977](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46315175977), head `68d3542b07d8b3fc5acedab44be7102d22a1e08d`.
- Dependency installation and TypeScript typecheck passed. Test result: 6,843 passed, 10 skipped, 1 failed across 377 test files.
- Sole failure: `src/__tests__/adminConsoleUx15.test.ts` compared the live `ADMIN_SECTION_IDS` against the static `ADMIN_TABS` list in `scripts/audit-responsive.mjs`; the latter omitted `webhook_deliveries` and `security`.
- Correction committed: `a11ae6030ef98feb40013d96e0479203eebf07ea` updates the responsive browser audit's tab list to the exact 16-section registry order. No route authorization, payment, payout, database, or production behaviour was weakened or changed.
- Acceptance status: source correction committed; exact-head CI rerun pending. Build and browser acceptance are not yet accepted until that run completes successfully.


## CI failure follow-up — second rerun — 2026-11-30

- Exact-head workflow [#46361290921](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46361290921), head `33770873fad44475769b63ba81ecb57577b0329a`, completed with failure. Typecheck passed; tests reported 6,843 passed, 10 skipped and 1 failed across 377 files. Build and browser acceptance were skipped.
- The responsive-audit section mismatch was no longer failing. The new sole failure was `src/__tests__/n10bSharedBudgetRegression.test.ts`: an admitted email identity-change request returned 202 (delivery not accepted) rather than 200.
- Source tracing confirmed the test configured its capture adapter through an extensionless `notificationService` import while `emailOtp.ts` imports `notificationService.ts`. The test fixture now imports both notification modules using the same explicit `.ts` specifiers, counts actual capture-adapter calls, and asserts exactly three provider calls for the three admitted requests. The rate-limit policy, route response semantics, and production notification code were not weakened or changed.
- Test correction commit: `1e00694b3b0a0ccb8dc2c1284d6b3020045d2720`.
- Acceptance status: this is a targeted test-fixture correction based on the module wiring found in source; it is **not yet verified**. A fresh exact-head CI run must pass before build/browser acceptance or PR merge can be considered.


## CI failure follow-up — responsive audit harness — 2026-11-30

- Exact-head workflow [#46362035513](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46362035513) completed with failure after TypeScript, all automated tests, frontend/server build, and browser keyboard/focus acceptance passed.
- The only failing step was responsive/route acceptance. The audit recorded nine calls to `GET /api/admin/webhook-deliveries` as `unmocked-api-endpoint` and returned exit code 1. This was a harness fixture gap, not a failed application route: the route exists and its documented response envelope is `{ success: true, data, pagination: { limit, offset, hasMore } }`.
- Corrected `scripts/audit-responsive.mjs` in commit `c6830cf2332154d0f78e7ede9b030213d4b8904f` with a read-only, synthetic, contract-valid webhook delivery fixture. The fixture contains no real provider payload, phone number, or live payment data and allows the audit to measure the populated Payment Webhooks table rather than a 501 error state.
- The browser audit's small-target and clipping findings remain separate UX findings; they were not the explicit cause of this run's non-zero exit. They must remain visible in the evidence and be addressed in the responsive consistency phase where appropriate.
- Acceptance status: **corrected in source, not yet verified**. Rerun full CI against the new exact head. Do not merge until the responsive/route acceptance and all other required checks pass. No production API, database, permission, payout, or payment behavior was changed.


## Phase 3 acceptance — PR #31 merged — 2026-11-30

- PR [#31](https://github.com/Kennedy-Onyango-coder/return4me/pull/31) was explicitly approved, marked ready for review, and squash-merged to `main`.
- Merge commit: `0de2231333629c46e1cdd456b5c72edc5c05e031`.
- Exact PR-head CI: [workflow #46365634885](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46365634885), PR head `573a70d5815c7eca33f5f28b6856db355f9ab74b`; completed **success**.
- TypeScript `npm run lint`: passed.
- Automated tests: **377 test files passed; 6,844 tests passed; 10 skipped; 0 failed**.
- Production build `npm run build`: passed (Vite frontend and bundled server).
- Browser acceptance: keyboard/focus acceptance passed; responsive/route acceptance passed across **292 screen/viewport captures**. Harness integrity was clean: every API call mocked, no blank captures, Agent queue fixture contract matched.
- Secret guard passed; no committed credential literals were found.
- Evidence artifact: [return4me-navigation-browser-audits](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46365634885/artifacts/15352174345).
- Responsive evidence still reports **4 content-clipping findings**, all on expanded Admin Agent Directory cards at phone widths, and **547 controls below the 44px recommended target size**. These were non-blocking in this workflow: no target below 24px, page-level horizontal overflow, or table-cut-without-scroll finding. The clipping cases and highest-frequency compact controls are carried into the next responsive consistency batch.
- No Owner/Admin privilege elevation, role migration, payout permission expansion, provider operation, money movement, production migration, or deployment was included. The existing role discrepancy remains open; access is unchanged.

## Next batch — Admin Console responsive consistency

1. Fix the four verified mobile clipping cases in the expanded Agent Directory card without hiding information or removing keyboard-accessible expand/collapse.
2. Standardize operational table containers, density, headers, row spacing, keyboard-scroll regions, and narrow-screen behavior. Preserve all columns and values.
3. Review compact controls surfaced by the audit, prioritizing high-frequency Admin Console controls. Distinguish the 44px design recommendation from the 24px WCAG 2.2 AA minimum; do not indiscriminately inflate dense data controls.
4. Verify loading, stale-data, error, empty, filtered-empty and retry states remain truthful and consistent without changing API or authorization semantics.
5. Add focused regression tests, run TypeScript, full tests, production build, keyboard/focus and responsive/route acceptance, then record exact evidence.

Acceptance remains incremental. Reconcile the role model before any role-based permission changes; do not widen financial or privileged access in this UI batch.


### Responsive consistency batch — first implementation slice — 2026-11-30

- Created branch `fix/admin-console-responsive-consistency` from main after the PR #31 acceptance record.
- Corrected the expanded Agent Directory card's narrow-screen layout: the expanded panel and its grid/columns can shrink; contact identifiers and long addresses wrap; location selects and map links are constrained to the available width; mobile padding is reduced without removing content.
- Preserved the existing agent location, service-geography, stranded-item and other operational controls. No endpoint, request, permission, payout or financial behavior changed.
- Added `src/__tests__/adminAgentDirectoryResponsive.test.ts` to pin the mobile wrapping constraints and preserve operational controls.
- Source commits: `c90e4c493cbcf58a5d8edf25ec8566ad5fa136d1`, `ba21183f1f0a816460f354194023afb0c370d8b8`, and test-scope refinement `d533c0151a1ff3a00f0fd044f567187243988481`.
- Acceptance: **implementation committed; not yet verified**. Full CI and browser responsive acceptance must confirm that the four Agent Directory clipping findings are gone before this slice is accepted.


## Admin dashboard modernization — combined batch — 2026-11-30

- Previous responsive consistency PR [#32](https://github.com/Kennedy-Onyango-coder/return4me/pull/32) was marked ready and squash-merged after exact-head CI run [#46367394379](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46367394379) completed successfully on head `3802b1b9636ac75e89e39b789fd445828f545a11`. Merge commit: `e840e2db07c64cdb47f2fd76f4a9b5b35a559a5a`.
- New combined implementation branch: `feat/admin-dashboard-modernization`, based on that merge.
- Added a command-centre header with a clear operational hierarchy and direct shortcuts to the existing Agents, Claims and Ledger sections. It is presentation/navigation only and does not fetch or mutate data.
- Refined the attention queue cards and section hierarchy while preserving the server-reported figures, truthful unknown-value rendering and existing navigation callbacks.
- Clarified the financial summary heading and explicitly reinforced that confirmed/held and in-flight figures are separate; no wallet-balance or available-funds figure is invented.
- Improved the recent activity table's narrow-screen scroll contract and accessible caption while retaining its five-row bound and existing ledger values.
- Added focused regression coverage for dashboard hierarchy, shortcuts, financial truthfulness and the read-only boundary.
- No API, schema, migration, authentication, authorization, role, payout, provider, payment, notification or production behavior changes.
- Acceptance: **implementation in progress; exact-head CI, full tests, build, keyboard/focus, responsive/route audit and secret guard are pending**. Do not merge this batch until all required checks pass.


## Admin Overview modernization — PR #33 accepted — 2026-11-30

- PR [#33](https://github.com/Kennedy-Onyango-coder/return4me/pull/33) was squash-merged after the user confirmed its workflow passed and exact-head verification was rechecked.
- Exact-head CI [#46369765647](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46369765647) completed **success** on `4cbc148a7287ae00319455bf9ea55b7f6fd27ef9`.
- Merge commit: `39cc0209738e3c182e9c7d96c33bd9c74fa354b2`.
- Dashboard command header, existing-section shortcuts, attention-zone hierarchy, financial-position clarity, responsive recent activity and focused regression tests are now on main.
- This presentation-only batch did not change APIs, database schema, permissions, payments, payouts, notifications or provider behavior.

## Next batch — shared Admin workspace table foundation — 2026-11-30

- Branch: `feat/admin-workspace-table-foundation`, created from the post-PR #33 `main`.
- Introduced `AdminTableFrame`, a shared presentation-only wrapper for dense operational tables. It standardizes the surface, responsive horizontal scrolling, named keyboard-reachable region and visible keyboard focus.
- Migrated the Claims, Audit Log, Notification Outbox, Payment Webhooks and Payout Reconciliation tables to the shared frame.
- Preserved native table semantics, all existing columns/values, existing row actions (where already present), filtering and pagination. Added minimum table widths where needed so narrow screens scroll rather than squeeze or hide columns.
- Added regression tests for shared-frame accessibility, all five integrations, retained native table semantics, mobile column preservation and non-mutation boundaries.
- No API, schema, migration, auth, authorization, role, payout, settlement, refund, notification delivery or provider behavior changes. Webhook diagnostics remain read-only; notification retry remains governed by the existing panel and server flags.
- Acceptance: **implementation in progress; exact-head CI, TypeScript, full test suite, build, keyboard/focus and responsive/route browser audits, and secret guard pending**. Do not merge until all checks pass.


## CI failure follow-up — shared table wrapper contract — 2026-11-30

- Exact PR #34 workflow [#46406447268](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46406447268), merge-test SHA `48f8f45060bf6c1ccf8d098d1f6fbcab101b040f` (PR head `be81c5060089d89795ac25f7ae2c6762b75f0a0e`), completed with failure.
- TypeScript passed. The automated suite reported **6,861 passed, 10 skipped, 1 failed** across 380 files. The sole failure was the existing `responsiveUxBatchC.test.ts` assertion that required `r4m-scroll-x`, `role="region"` and `tabIndex={0}` to appear directly in `ClaimsTable.tsx`.
- The new shared `AdminTableFrame` intentionally owns those wrapper/accessibility attributes, so the old assertion was coupled to the pre-refactor markup rather than the rendered contract. Updated the regression test to inspect the shared frame alongside the Claims table consumer; it still verifies the consumer's accessible region name and requires the shared implementation to supply the scroll class, region role and keyboard tab stop.
- No application behavior, permissions, table data, or operational actions were changed by this test-only correction.
- Acceptance: correction committed; rerun full exact-head CI is required. Do not merge until the full test suite, build, browser acceptance and secret guard pass.


## Shared Admin workspace table foundation — PR #34 accepted — 2026-11-30

- PR [#34](https://github.com/Kennedy-Onyango-coder/return4me/pull/34) was squash-merged after the user confirmed its workflow passed and the exact PR head was independently rechecked.
- Exact-head workflow [#46409406525](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46409406525) completed **success** on `e5d50311772eca1576b8b1d7235808f0a09f3e82`.
- TypeScript, the complete automated test step, production build, Chromium keyboard/focus acceptance, responsive/route acceptance, browser evidence upload and secret guard all completed successfully.
- Merge commit: `6d9863f68d7bac74e0952ecd9524273572481884`.
- The shared `AdminTableFrame` now wraps Claims, Audit Log, Notification Outbox, Payment Webhooks and Payout Reconciliation tables. Native table semantics, values, existing actions, filters and pagination were preserved.
- CI success is recorded for this exact head; independent local Windows verification and production readiness remain separate.

## Next combined batch — Admin workspace consistency and Agent Directory refinement — 2026-11-30

- Branch: `feat/admin-workspace-consistency`, created from merge commit `6d9863f68d7bac74e0952ecd9524273572481884`.
- Extract the Agent Directory's client-side filtering into a pure, independently tested helper. It retains the existing searchable fields (business name, phone, email, till/paybill, address and agent ID) and status semantics, while safely ignoring optional values that are not strings.
- Improve Agent Directory result feedback: distinguish a genuinely empty directory from filters with no matches, report the visible result count, and provide a clear-filters action when a search/status filter is active.
- Align the Agent Directory filter surface and Claims filter, loading, and pagination surfaces with the shared appearance tokens and responsive container conventions.
- Preserve Claims server-side search semantics, debounce, filter application, pagination window (no fabricated total), stale/error handling, request cancellation and read-only boundary.
- Keep all Agent Directory expansion, verification-document on-demand loading, geography, assignment, payout eligibility and existing operational actions intact.
- Add unit regression coverage for search fields, status composition, whitespace, non-string optional values and source-array immutability.
- No API, schema, migration, authentication, authorization, role, payment, payout, settlement, refund, notification, provider or production behavior changes.
- Acceptance: implementation in progress; exact-head TypeScript, full tests, production build, Chromium keyboard/focus and responsive/route audits, and secret guard are pending.

### Deferred within the wider Admin Console roadmap

- Continue splitting `AdminView.tsx` by extracting cohesive presentational/derived responsibilities only after the Agent Directory filtering contract is pinned by tests. Do not move session/token ownership, privileged actions, API request lifecycles, authorization decisions, or payment/settlement state without separate contract tests.
- Audit other operational sections for missing loading, stale-data, error, empty, filtered-empty and retry distinctions; Claims and Audit Log already implement several of these states, so avoid duplicating their existing capabilities.
- Any Owner/Admin role-model reconciliation remains a separate explicit policy decision. No role widening is included in this batch.


## CI failure correction — Agent Directory filter contract — 2026-11-30

- PR #35 exact-head workflow [#46411789317](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46411789317) failed after TypeScript passed. The automated suite reported **380 test files passed, 1 failed; 6,865 tests passed, 10 skipped**. Build and browser acceptance were skipped because the test step failed.
- Sole failure: `src/__tests__/adminAgentTabFreshness.test.ts` asserted that the status predicate remained inline in `AdminView.tsx`. PR #35 deliberately extracted that predicate into `src/components/admin/agents/agentDirectory.ts`; the assertion was stale and did not indicate a regression in the status behavior.
- Corrected the regression test to verify that `AdminView.tsx` delegates to `filterAdminAgents` and that the helper's `all` status branch includes every agent status, including pending applications. Dashboard refetch and in-flight deduplication assertions remain intact.
- Test-only correction commit: `eac496a3a3af31980b581879f7e84670d8378b79`.
- No application behavior, endpoint, role, authorization, payment, payout, notification, provider or production configuration was changed.
- Acceptance: correction committed; a fresh exact-head CI run is required. Build, browser acceptance and secret guard remain pending until that run completes successfully. Do not merge PR #35 on the basis of the failed run.


## Admin workspace consistency and Agent Directory refinement — PR #35 accepted — 2026-11-30

- PR [#35](https://github.com/Kennedy-Onyango-coder/return4me/pull/35) was squash-merged after the corrected exact-head CI completed successfully.
- Initial exact-head workflow [#46411789317](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46411789317) exposed one stale static regression assertion after the filter extraction. The test was corrected to assert the extracted helper contract, preserving dashboard freshness and in-flight deduplication coverage.
- Corrected exact-head CI workflow [#46415327849](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46415327849) completed **success** on PR head `58745bf7d0183d723f13a50b8d465b31e227fb2c`.
- All workflow steps passed: dependency install, TypeScript/lint, full test suite, production frontend/server build, Chromium keyboard/focus acceptance, responsive/route acceptance, browser evidence upload and committed-secret guard.
- Squash merge commit: `8753742fd227279891d3bc1c8c2267748df2ea73`.
- Included Agent Directory filter extraction and unit tests, distinct true-empty/filtered-empty feedback, live result count and clear-filters actions, responsive appearance refinements, and shared Claims appearance-token refinements.
- No API/schema/migration/auth/authorization/role/payment/payout/settlement/refund/notification/provider or production behavior changes.
- CI acceptance is recorded for the exact merged head. Independent local Windows verification, independent visual review and production readiness remain separate.

## Current roadmap position after PR #35

- Completed and merged: PR #34 shared Admin workspace table foundation; PR #35 Agent Directory filter contract and Admin/Claims workspace consistency.
- Next: audit remaining Admin operational surfaces for consistent loading, stale-data, error, empty, filtered-empty and retry states; continue safe, contract-tested decomposition of `AdminView.tsx`.
- Guardrails: do not move session/token ownership, privileged actions, authorization decisions, API request lifecycles or payment/settlement state without separate contract tests. Owner/Admin role reconciliation remains a separate policy decision.
