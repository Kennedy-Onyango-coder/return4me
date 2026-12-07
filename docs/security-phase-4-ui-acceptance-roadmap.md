# Return4me — Phase 4 UI, Functional and Accessibility Acceptance Roadmap

Last updated: 2026-12-07
Repository: https://github.com/Kennedy-Onyango-coder/return4me
Production branch: `main`
Working branch: `security/phase-4-2-4-3-agent-admin-audit`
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
Base: PR #107 merge commit `0fd972fc14a845c97939944e37e50b8776943046`.

The user approved combining the Agent Hub audit (Batch 4.2) and Admin console/governance audit (Batch 4.3) into one isolated implementation batch. Keep the existing 4.2 and 4.3 requirements above as the acceptance checklist. Inspect actual routes, component behaviour, permissions and tests before changing code. Preserve the flat existing admin-role policy; do not invent Owner/admin privilege tiers or change the separately unresolved Owner-only category correction policy. No live provider calls, payment actions, production data, migrations, infrastructure changes or deployment.

## Baseline observations at Phase 4 start

- PR #106 merged to `main` as `f4ea3a9f21fcfb1b6d4910ffa9c82bc181b37bd6`; exact-head CI #1277 passed both jobs.
- The post-merge `main` CI run #1278 (run ID `47827529653`) was still running at phase kickoff; dependency/secret security had passed, lint/typecheck had passed, and the full test suite was running. Do not mark the post-merge run passed until every job and step completes successfully.
- Existing `scripts/audit-browser.mjs` uses a local synthetic server and synthetic data. It exercises public navigation, Finder report/tracking unavailable states, responsive widths and the claimant Track My Claim modal/focus cycle. It does not currently establish complete authenticated Agent Hub or Admin console acceptance; its Agent/Admin responsive loop displays the unauthenticated sign-in states.
- The browser audit currently reports 46 category records and no errors in `docs/browser-audit-results.json`; this is useful baseline evidence, not proof of authenticated dashboard acceptance.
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

## Known policy decisions that must not be improvised

- Finder does not choose or see recovery prices; category suggestion is advisory; Agent may correct category before submission but cannot set price; Admin governs category price.
- Found-item photo is required; lost-item photo is optional; Finder report does not require an account.
- Finder provides M-Pesa phone and email for progress updates/tracking; notifications remain email-only.
- No Finder–claimant private contact exchange.
- Claim/rejection lifecycle and Owner-only category correction are separate policy gaps; do not invent or silently change them during UI acceptance.
- Finder/Agent/Platform split remains 33%/25%/42%; Platform bears IntaSend disbursement fees.
- Automatic settlement remains subject to the configured 30-minute review deadline and every existing hold/eligibility/reconciliation safeguard; disputes pause payout; no blind retry; all-or-nothing submission remains in force.
