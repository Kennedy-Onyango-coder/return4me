# Return4me — Phase 4 UI, Functional and Accessibility Acceptance Roadmap

Last updated: 2026-12-07
Repository: https://github.com/Kennedy-Onyango-coder/return4me
Production branch: `main`
Working branch: `security/phase-4-1-4-4-cross-surface-acceptance`
Phase 4 baseline: `0fd972fc14a845c97939944e37e50b8776943046` (PR #107 merge)

## Operating rules

- Work only in `Kennedy-Onyango-coder/return4me`; never substitute `return4me_final`.
- GitHub-first: inspect the target branch, HEAD, open PRs and CI before each batch.
- Preserve open PRs #100, #89 and draft #13; do not rewrite, retarget, merge or close them.
- Preserve current Return4me logo, colors, premium visual language, minimum 12px typography, low-bandwidth/low-cost Android support and responsive layouts.
- Preserve email-only notifications; no SMS, public Agent Portal, customer-facing AI labels, robot imagery, escrow marketing language or emojis.
- Preserve all existing workflows, APIs, permission boundaries, payment invariants, private-media rules and claim lifecycle semantics. Visual acceptance must not invent policy.
- No live provider calls, M-Pesa prompts, payouts, refunds, wallet transfers, production data changes, migrations, Render/Neon/Backblaze changes or deployment without separate explicit authorization.
- Use synthetic data and provider mocks only. Never expose credentials, private identity data, payout destinations or bearer tokens in audit artifacts.
- For each implementation batch: inspect first; isolate changes; add regression coverage; run focused tests, full Vitest suite, lint/typecheck, production build, browser keyboard/focus audit, responsive/route audit, dependency/secret checks and all exact-head GitHub Actions; repair failures before moving to the next batch.
- A green PR is not authorization to merge. Merge only after the user's explicit approval.

## Phase 4 scope and order

Phase 4 validates the real end-to-end experience across public, Finder, claimant, Agent Hub and Admin surfaces. It is an acceptance and repair phase, not a visual rewrite by default.

### Batch 4.1 — public, Finder and claimant journeys

- [ ] Audit public navigation, homepage, browse/search, item details, report-lost entry, sign-in/activation and public help/legal routes.
- [ ] Audit Finder found-item report, image/camera flow, OCR/manual correction, geography, required contact fields, submission, tracking-link delivery and tracking-link revocation.
- [ ] Audit claimant account, lost-report wizard, possible matches, claim lookup, payment-state messaging, notifications and account security.
- [ ] Verify unauthenticated, expired-session, invalid-link, rate-limited, offline, retry and empty/error states.
- [ ] Verify keyboard order, focus movement/restoration, accessible names, live announcements, contrast/zoom and responsive layouts at 320–1920px.
- [ ] Add tests for every confirmed defect without weakening existing privacy or workflow assertions.

### Batch 4.2 — Agent Hub and agent lifecycle

- [ ] Audit application, email activation, pending/rejected/active/suspended states and role/ownership enforcement.
- [ ] Audit required ID/shop-photo upload, private previews, queue loading/empty/error/retry, item verification/correction, rejection, viewing and handover actions.
- [ ] Audit payout destination display/masking and settings, document upload progress, per-item busy states and stale-session behaviour.
- [ ] Verify no Agent UI action bypasses server authorization, claim CAS, dispute/hold or payout safeguards.
- [ ] Test keyboard/focus, responsive layouts, accessible status/error announcements and synthetic authenticated Agent Hub states.

### Batch 4.3 — Admin console and governance

- [ ] Audit every Admin section from Overview through Audit Log, including navigation, permissions, loading/empty/error/retry and stale-data states.
- [ ] Verify destructive actions have clear confirmation and truthful outcomes; deleted/archived records leave active lists only after server confirmation.
- [ ] Verify category governance/pricing, claims, agents, disputes, settlements, payouts, notifications, social publication and audit-log views against backend permissions and state transitions.
- [ ] Verify financial surfaces remain read-only unless an existing, separately authorized action is explicitly intended; no provider calls or money movement in this phase.
- [ ] Test owner/admin separation, pending 2FA, expired/revoked sessions, focus management, table semantics, keyboard navigation and mobile/tablet layouts.

### Batch 4.4 — cross-surface regression and acceptance

- [ ] Trace Finder → Agent → Admin → claimant → backend → notification/social paths end to end with synthetic data.
- [ ] Verify shared status/copy consistency, privacy boundaries, accessibility, route restoration, slow-network behaviour and no horizontal overflow.
- [ ] Publish exact test/browser evidence and unresolved blockers; update the production-readiness decision without claiming live provider acceptance.


## Phase 4.1 merge checkpoint

- Initial Finder required-field validation repair merged through PR #107.
- Merge commit: `0fd972fc14a845c97939944e37e50b8776943046`.
- Exact-head PR validation run #1281 / run ID `47831730864`: both `Lint, test, build` and `Dependency and secret security` completed successfully.
- The initial validation repair closes the whitespace-only found-location and non-sensitive description defects. It does NOT by itself mark every public/Finder/claimant acceptance item in Batch 4.1 complete; the broader public/Finder/claimant checklist remains open for cross-surface acceptance.

## Combined implementation batch — 4.2 + 4.3

Working branch: `security/phase-4-2-4-3-agent-admin-audit`.
Base: PR #110 merge commit `aa04109d6b22fc3ea58de92f71836ceb9df0f335`.

The user approved combining the Agent Hub audit (Batch 4.2) and Admin console/governance audit (Batch 4.3) into one isolated implementation batch. Keep the existing 4.2 and 4.3 requirements above as the acceptance checklist. Inspect actual routes, component behaviour, permissions and tests before changing code. Preserve the flat existing admin-role policy; do not invent Owner/admin privilege tiers or change the separately unresolved Owner-only category correction policy. No live provider calls, payment actions, production data, migrations, infrastructure changes or deployment.

## Baseline observations at Phase 4 start

- PR #106 merged to `main` as `f4ea3a9f21fcfb1b6d4910ffa9c82bc181b37bd6`; exact-head CI #1277 passed both jobs.
- The post-merge `main` CI run #1278 (run ID `47827529653`) was still running at phase kickoff; dependency/secret security had passed, lint/typecheck had passed, and the full test suite was running. Do not mark the post-merge run passed until every job and step completes successfully.
- Existing `scripts/audit-browser.mjs` uses a local synthetic server and synthetic data. It exercises public navigation, Finder report/tracking unavailable states, responsive widths, the claimant Track My Claim modal/focus cycle, and authenticated synthetic Agent Hub/Admin read-only views. It also checks the Agent queue error/retry path. This is browser acceptance evidence for those states, not proof that every authenticated action, governance permission or production integration is accepted.
- The browser audit previously reported 46 category records and no errors in `docs/browser-audit-results.json`; treat that as historical baseline evidence only. The expanded synthetic authenticated Agent/Admin checks are now present in the audit script.
- Existing focused coverage includes Finder camera/GPS focus recovery, lost-report presentation/privacy boundaries, Agent Hub payout-number masking, Admin Overview metric validation and shared design-system primitive contracts. Expand coverage only after confirming gaps against the actual shipped code.
- Initial component inspection found large integration surfaces (`AdminView.tsx`, `AgentView.tsx`, `FinderView.tsx`, `CustomerDashboard.tsx`). Size alone is not a defect; prefer focused extraction only where a verified bug or testability/accessibility issue justifies it.

## Batch 4.1 — initial Finder input-validation repair

Status: IMPLEMENTED ON THE ISOLATED BRANCH; exact-head validation pending.

Source audit found two required-field edge cases:

- A whitespace-only exact found location passed the browser's truthiness check and the API's raw truthiness check. It could be used for agent matching and persisted as a meaningless location.
- For an explicitly selected non-sensitive category, whitespace-only description passed the browser check because the raw string was truthy, then was trimmed to an empty value in the request payload. The server did not independently enforce the UI's stated requirement.

Repairs on the Phase 4.1 branch:

- Finder stage validation now checks trimmed description and exact-place values.
- The submitted exact-place value is trimmed at the boundary.
- The server derives a trimmed location and uses it consistently for required-field validation, agent matching, persistence and notification payloads. The Finder's actual wording is preserved; only surrounding whitespace is removed.
- The server rejects a blank description for an explicitly selected non-sensitive category before photo classification/OCR. It also checks the final resolved category after optional photo classification, covering suggested non-sensitive categories.
- Added HTTP lifecycle cases for whitespace-only location and non-sensitive description, and strengthened Finder/category source-contract assertions.

Files changed:
- `src/components/FinderView.tsx`
- `src/routes/finderReport.ts`
- `src/__tests__/foundItemJourneyUx05.test.ts`
- `src/__tests__/foundItemCategoryValidation.test.ts`
- `src/__tests__/lifecycleHttpE2E.test.ts`

No provider call, payment, payout, production data change, migration, infrastructure change or deployment was performed. This batch does not change category pricing or Finder/Agent/Admin permissions.

## Current checkpoint

- [x] Confirmed exact repository and main baseline after PR #106.
- [x] Confirmed open PRs #100, #89 and draft #13 remain open and untouched.
- [x] Created isolated Phase 4.1 branch from exact main SHA.
- [x] Inspected the existing browser audit and representative Finder, claimant, Agent and Admin tests/components.
- [ ] Complete post-merge main CI #1278 and record exact final result.
- [ ] Run focused Finder validation tests, the full suite, lint/typecheck, build and browser/responsive audits on the exact Phase 4.1 head; fix any failures.
- [ ] Run exact-head acceptance and record test counts, browser evidence and CI run IDs.
- [ ] Obtain separate merge approval after all checks pass.


## PR #108 — Agent/Admin browser acceptance checkpoint

- PR #108 merged to `main` as `d2321ce6f7575382c1110da87d83502761bed719`.
- Its scope added authenticated synthetic Agent Hub and Admin console browser acceptance, including a synthetic Agent queue failure/retry path. The existing 4.2 and 4.3 detailed acceptance checklists remain open; this checkpoint does not claim every Agent or Admin workflow is complete.
- The post-merge main push run #1291 failed only at the Chromium DevTools startup check; typecheck, all 7,280 tests, build, dependency audit and secret guard had passed. PR #109 addresses that runner issue.

## PR #109 — CI browser startup repair checkpoint

- PR #109 merged to `main` as `d8dd80349885417cc3b1b90c176dbaf4e9e66366` from exact head `ff3cbd33260f2d226ff7ab699115c13423e9158d`.
- Exact-head PR CI run #1292 / run ID `47898128341` completed successfully.
- A separate post-merge `push` run for merge commit `d8dd80349885417cc3b1b90c176dbaf4e9e66366` was not present when checked. Do not describe post-merge CI as independently passed; the merged code has exact-head PR CI evidence.

## Combined implementation batch — 4.1 + 4.4

Working branch: `security/phase-4-2-4-3-agent-admin-acceptance`.
Base: PR #109 merge commit `d8dd80349885417cc3b1b90c176dbaf4e9e66366`.

The user approved combining the remaining public/Finder/claimant acceptance (4.1) with cross-surface regression and acceptance (4.4). Preserve the 4.1 and 4.4 checklists above. The existing HTTP lifecycle suite already exercises the synthetic found-item → public discovery → claimant claim/OTP → assigned Agent → email notification/payment/settlement boundaries; expand only where a verified gap remains. The browser audit already covers synthetic public routes and authenticated Agent/Admin read-only states; do not mistake those fixtures for production provider acceptance.

### Confirmed defect under repair

- The Finder private tracking page displayed “Check your connection and try again” after a transient initial request failure, HTTP 5xx response or HTTP 429, but the unavailable state had no retry control. The failure message was also not exposed through an alert live region.
- Repair: expose a retry button only for retryable network/5xx/429 failures while the in-memory fragment token remains available. Invalid, expired or revoked links remain non-retryable and continue to use the generic unavailable message. Mark the unavailable-state error as an alert. Keep the token out of state, storage, page copy and audit output.
- Add component contract coverage and a synthetic browser check that begins with a 503, retries successfully, and verifies that the token is not rendered.

### Current batch checkpoint

- [x] Confirmed PR #109 merge and exact main HEAD.
- [x] Preserved open PRs #100, #89 and draft #13; all remain untouched.
- [x] Created this isolated branch from merge commit `d8dd80349885417cc3b1b90c176dbaf4e9e66366`.
- [x] Confirmed the existing browser harness uses a synthetic server, blocks external network access and uses synthetic dashboard tokens only.
- [x] Confirmed the existing HTTP lifecycle suite covers Finder report, public discovery, claimant authentication/OTP, Agent authorization, email delivery and guarded settlement transitions.
- [x] Implemented Finder tracking retry state and component-level regression assertions.
- [x] Added a synthetic browser outage → retry → recovery check without a real token or production API.
- [ ] Run focused Finder tracking tests, full Vitest, lint/typecheck, build, browser audit, responsive/route audit, dependency audit and secret guard on the exact batch head.
- [ ] Review every failure and repair before opening/merging a PR; record exact-head GitHub Actions results.
- [ ] Keep the remaining 4.1 and 4.4 checklist items open until evidence proves each one.


## Known policy decisions that must not be improvised

- Finder does not choose or see recovery prices; category suggestion is advisory; Agent may correct category before submission but cannot set price; Admin governs category price.
- Found-item photo is required; lost-item photo is optional; Finder report does not require an account.
- Finder provides M-Pesa phone and email for progress updates/tracking; notifications remain email-only.
- No Finder–claimant private contact exchange.
- Claim/rejection lifecycle and Owner-only category correction are separate policy gaps; do not invent or silently change them during UI acceptance.
- Finder/Agent/Platform split remains 33%/25%/42%; Platform bears IntaSend disbursement fees.
- Automatic settlement remains subject to the configured 30-minute review deadline and every existing hold/eligibility/reconciliation safeguard; disputes pause payout; no blind retry; all-or-nothing submission remains in force.


### CI runner startup incident — PR #110 attempt 1

- Workflow run #1293 / ID `47900379166` targeted exact head `bf2fa3aa114676d45e565766e8b1f6bd710a3371` and ended with GitHub Actions conclusion `startup_failure`.
- GitHub returned zero jobs for the run and zero check runs for the commit. This means no repository workflow step, test, build or browser audit executed; it is not evidence of an application-code test failure.
- GitHub rejected the failed-job retry endpoint because the run cannot be retried. A new commit is therefore being used to request a fresh PR workflow run without altering application behavior.
- Do not mark any acceptance checks complete or merge until a new exact-head run executes and passes.


### Browser audit failure diagnosis and repair — PR #110 run #1294

- Fresh workflow run #1294 / ID `47903494544` executed on exact head `135e05db1cea746d455a8582bfc0af9fc5a02412`.
- Dependency audit and secret guard passed. Typecheck, the full Vitest suite and production build passed. The browser audit failed at the new Finder tracking retry assertion; responsive/route audit was skipped because the browser step failed.
- Root cause: the audit first mounted `/found/track` without a fragment to capture the safe invalid-link state, then navigated to the same document URL with only a fragment token. Fragment-only navigation does not remount the React component, while the tracking component intentionally reads its bearer fragment once on initial mount. The component therefore correctly retained the invalid-link state; the synthetic 503 retry scenario had not actually initialized.
- Repair commit `d9b6152e38a0cf60b243a7463ae9eed958553662`: await confirmation that the synthetic 503 mode endpoint returned HTTP 204, then force a full document reload after setting the synthetic fragment so the browser audit exercises the actual first-mount behavior. No production component behavior or security boundary was weakened.
- Pending: rerun full CI on the repaired exact head, inspect all jobs and browser/responsive evidence, then update this checkpoint with exact results. PR #110 remains open and must not be merged without explicit approval.


## PR #110 — Phase 4.1 + 4.4 merge checkpoint

- PR #110 merged to `main` as `aa04109d6b22fc3ea58de92f71836ceb9df0f335`.
- Exact-head PR workflow #1295 / run ID `47904977944` passed both jobs: typecheck, full Vitest, production build, browser keyboard/focus acceptance, responsive/route acceptance, dependency audit and secret guard.
- Post-merge main push workflow #1296 / run ID `47908444908` was still running when the next batch was started; dependency/secret security passed, while the lint/test/build job was still in progress. Record its final result only after completion.

## Combined implementation batch — 4.2 + 4.3 (refreshed after PR #110)

Working branch: `security/phase-4-2-4-3-agent-admin-acceptance`.
Base: exact main merge commit `aa04109d6b22fc3ea58de92f71836ceb9df0f335`.

- [x] Confirmed production repository, exact main SHA, and preserved open PRs #100, #89 and draft #13.
- [x] Created this isolated branch from the PR #110 merge commit.
- [x] Inspected current Agent Hub, payout settings, Agent document routes, Admin navigation registry, Admin console action-state model, Audit Log panel and existing security/acceptance tests.
- [x] Confirmed existing tests already cover Agent document privacy, active-agent route ownership, payout settings integrity, Agent queue reliability, Admin route authorization, destructive-action in-flight state, payout confirmation and payout-integrity read models.
- [x] Extended the synthetic browser audit to verify that the authenticated Agent Hub displays only the masked payout destination and never the synthetic unmasked destination.
- [x] Extended the synthetic browser audit to visit all 17 registered Admin sections and assert the page heading, active navigation marker and absence of horizontal overflow at desktop width. The audit invokes no mutation actions and uses only synthetic zero-value data.
- [ ] Validate the expanded browser audit syntax and behavior in exact-head CI; repair any fixture or navigation failures.
- [ ] Complete the detailed Agent lifecycle and Admin governance audit against actual backend routes and permissions; add focused tests only for confirmed gaps.
- [ ] Run focused tests, full Vitest, lint/typecheck, production build, browser keyboard/focus, responsive/route, dependency and secret checks on the exact PR head.
- [ ] Keep all unverified lifecycle and governance acceptance items open; do not infer completion from navigation smoke tests.
- [ ] Obtain explicit merge approval after all exact-head checks pass.

