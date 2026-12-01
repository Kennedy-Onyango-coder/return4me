# Combined category and social operations acceptance — C1–C5

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base branch:** `main`  
**Base commit:** `62d0591f7a49bb40207c8d570e49c286eed9686f`  
**Feature branch:** `feat/combined-category-social-acceptance-c1-c5`  
**Status:** Implementation in progress; exact-head CI and independent acceptance pending. Do not merge or deploy until the acceptance gates below are satisfied.

## Consolidated batch scope

This batch combines C1, C2, C3, C4 and C5. The category implementation from PR #47 is already merged to `main`; this batch re-audits its complete lifecycle and adds the remaining social operations controls.

### C1 — Category lifecycle and dashboard acceptance

Existing implementation carried forward from merged PR #47:

- Finder submits the mandatory found-item photo and details without selecting a category and without seeing category fees or payout shares.
- Photo classification is advisory and limited to active category IDs. A missing/low-confidence/unavailable suggestion does not block a valid report.
- The assigned Agent physically inspects the item, confirms or changes the category, and cannot set pricing.
- Agent/Finder category proposals remain separate from the live taxonomy.
- Admin/Owner governance and the existing category creation/pricing path are the only activation route.
- Claimant views and payment authorization use the Agent-verified category and immutable item-specific fee snapshot.
- Social publication fails closed unless verification, category, positive locked fee and review gates are satisfied.

Acceptance tests to rerun on this batch head:

- `categoryArchitectureBatch1.test.ts`
- `categoryArchitectureBatch2.test.ts`
- `categoryPropagationHttp.test.ts`
- `categoryNameSwRetentionC1.test.ts`
- `categoryProposalGovernance.test.ts`
- `foundItemCategoryValidation.test.ts`
- `lifecycleHttpE2E.test.ts`
- Relevant Finder, Agent, Claimant and Admin dashboard browser/route checks.

C1 remains unaccepted until the exact-head CI and independent end-to-end review pass.

### C2 — Admin category governance and pricing

Existing category/pricing implementation is retained without weakening its controls:

- Admin-configured category pricing remains authoritative.
- Agents cannot set or override recovery prices or payout shares.
- A new report's fee snapshot is created at authoritative verification; existing item/claim financial snapshots are not retroactively repriced.
- Claimant confirmation and M-Pesa amount use the server-side locked amount.
- Category proposal decisions remain audited and do not create an active category or invent a fee.

Acceptance tests to rerun:

- `categoryPricingAuthority.test.ts`
- `categoryFeePreview.test.ts`
- `categoryProposalGovernance.test.ts`
- `categoryPropagationHttp.test.ts`
- PostgreSQL migration/schema parity and category lifecycle integration checks.

No production migration or financial operation is part of this batch.

### C3 — Facebook, Telegram and X publishing readiness

Existing production safeguards remain:

- One canonical set of privacy-transformed post facts feeds Facebook, Telegram and X formatters.
- Finder free text is sanitized; public recognition requires Agent-verified facts.
- Sensitive-document photos are not published.
- Missing production credentials fail closed; development sandbox output is not treated as a production provider delivery.
- Provider success, explicit HTTP rejection and network uncertainty are distinct outcomes.

Added `src/services/__tests__/socialProviderTransport.test.ts` to exercise all three provider transport paths with deterministic mocked responses for:
- provider acceptance (published);
- HTTP 429 (retryable failure);
- HTTP 401 (permanent failure);
- network timeout (unknown outcome).

These are transport-contract tests, not live provider smoke tests. Actual Facebook Page, Telegram channel and X account verification still requires owner-configured credentials, account permissions and a separately approved non-production smoke test. This implementation does not send a real public post.

### C4 — Retry, monitoring and lost-item publishing design

#### Retry and reconciliation implementation

- Added a shared retry-existing-slot helper. It updates the already claimed (item, platform, publication type) row and never claims a second idempotency slot.
- Automatic retry rows are claimed with an atomic compare-and-swap before the provider call, so two application instances cannot both retry the same due row. Manual retry uses the same single-winner transition and an allow-list for supported notice types/platforms.
- A worker lease expires after 30 minutes. An abandoned `retrying` row is moved to `unknown` for manual provider reconciliation, never automatically resent after a possible provider acceptance.
- Added reunited-notice retry using the original reunited notice formatting and provider transport closures.
- Added a shared `retryPublication` dispatcher for `found_notice` and `reunited_notice`.
- The automatic sweep handles both supported notice types and continues to exclude `unknown` and `permanent_failure` from automatic retry.
- The emergency social-publishing pause is checked by the sweep and manual retry route. A pause defers work without resetting the publication row.
- Admin manual retry remains behind current Admin-session authentication and an explicit Admin role check.

#### Admin publication monitor

- Added a bounded read-only `GET /api/admin/social-publications?limit=50` endpoint (1–100 rows), with no-store response headers and current Admin-session authorization.
- The database projection deliberately excludes raw provider error text and provider post IDs. It exposes only a boolean error indicator, status, platform, notice type, attempt count and timestamps.
- Added an Admin console activity panel with manual refresh and a review/retry action. An unknown outcome prompts the operator to reconcile the provider account before retrying because the original post may already have landed.
- The panel does not poll continuously and does not reveal provider credentials or raw error bodies.

#### Lost-item publishing — safety design, not enabled

The current lost-report system is private and customer-owned. The existing lost-report formatter can render `LOST` copy, but that alone is not authorization to publish a customer's report.

**Decision:** no lost report is published automatically or by an Admin until explicit, durable, revocable publicity consent is designed and implemented.

A future lost-report publication must require all of the following:

1. The authenticated report owner explicitly opts in to public social sharing, with a clear explanation of the fields that may be disclosed and the platforms involved.
2. Consent is recorded with timestamp, policy/version and actor; withdrawal prevents future publication and triggers a defined takedown/review process for already-published notices.
3. Admin moderation approves the public-safe projection before publication. A category assignment alone is not consent.
4. The public projection excludes customer identity/contact data, exact coordinates/address, document-number hashes, private photos by default, internal matching details and unverified free text.
5. Only a generalized last-reported area and bounded, sanitized item description may be used. The public copy must never imply that a possible match is verified.
6. Publication is separately idempotent per lost report and platform, with provider post references retained privately for takedown/reconciliation.
7. The owner can see publication state and withdraw consent without losing the private lost report or its matching workflow.

**Not implemented in this batch:** no `lost_notice` publisher, no public lost-report opt-in, no new lost-report database fields, and no social publication of customer-owned lost reports. This remains a separately gated follow-up because consent, retention, revocation and provider takedown semantics must be implemented together rather than approximated.

### C5 — Final regression and release readiness

The batch CI must pass on the exact final PR head:

- `npm ci`
- `npm run lint` (TypeScript)
- `npm test` (full Vitest suite)
- `npm run build`
- `npm run audit:browser`
- `npm run audit:responsive` with strict mode
- committed-secret guard
- PostgreSQL test/migration verification where a disposable PostgreSQL service is available.

The previous PR #47 CI result is not substituted for a new exact-head run. Browser audits must be inspected for harness failures, clipping, keyboard/focus defects and touch-target regressions. A passing source test does not substitute for actual rendered browser evidence.


### Latest responsive-audit remediation — 1 December 2026

The exact-head workflow run `46727653884` (PR #48 head before this remediation: `be8dea6a8124c23ac8b265351e285a4ab3920140`) passed TypeScript, the full Vitest suite and production build. The browser keyboard/focus audit also passed. The responsive/route audit failed its harness-integrity gate because the new Admin publication monitor called `GET /api/admin/social-publications` 144 times and the synthetic server had no matching fixture, returning 501.

**Remediation committed to this feature branch:**
- Added a read-only synthetic fixture for `GET /api/admin/social-publications` using the exact `{ publications: [] }` response envelope consumed by the Admin monitor.
- The fixture respects a bounded 1–100 limit and deliberately contains no provider IDs, raw errors, or live publication data.
- Added source-invariant tests that pin the endpoint mock, bounded query handling and privacy-safe empty fixture.

**Remaining browser observations (not the cause of this run's non-zero exit):**
- The audit recorded 543 controls below the preferred 44×44 CSS-pixel target size, concentrated in the Admin Categories section; these are recommendations, not the WCAG 2.2 24×24 blocking threshold used by strict mode.
- Four content-clipping observations appeared in the Admin Agents section at phone widths. Content clipping is currently reported but is not in the strict blocking-kind set. These should be inspected and remediated as UX work; they must not be hidden by changing audit thresholds.
- Strict acceptance failed specifically because of the unmocked endpoint. Re-run the full exact-head workflow after this fix to establish whether any other blocking issue remains.

**Status:** source remediation committed; exact-head CI and responsive browser acceptance pending. No merge, deployment, production migration or live social publication.


### Follow-up regression-test correction — 1 December 2026

Run #626 (`46730235996`) reached the test stage after dependency installation and TypeScript passed. The suite reported 6,958 passed, 10 skipped and one failed. The only failure was in the newly added fixture privacy assertion: its 700-character source slice ended before the explanatory privacy comment, although the endpoint fixture and bounded limit were present.

**Correction committed:** `3f0cd8d0d952a1956cefe10bbf29e08d4248f8a5`. Both fixture assertions now inspect the complete endpoint block, ending at the next Admin route. The checks still require the synthetic empty response, bounded 1–100 limit, and absence of provider post IDs/raw error fields; no audit thresholds or application behavior were weakened.

**Status:** corrected test committed; exact-head workflow rerun pending. Build and browser audits were skipped in run #626 because the test stage failed. No merge or production action.

## Protected boundaries

- Original Return4me logo, colors and visual identity remain.
- English-only customer-facing UI; no AI-themed customer presentation.
- No Finder–claimant private contact channel.
- No public Agent Portal.
- No customer-facing escrow claims.
- No provider payment, settlement, payout, refund, production migration or deployment.
- No live Facebook, Telegram or X publication during CI.
- No production readiness claim until independent acceptance and owner release authorization.

## Current batch progress

| Area | Source state | Acceptance state |
|---|---|---|
| C1 category lifecycle | Existing merged implementation re-audited | Pending exact-head and independent dashboard acceptance |
| C2 category governance/pricing | Existing merged implementation retained | Pending exact-head and PostgreSQL acceptance |
| C3 provider transport | Deterministic mocked transport tests added | Pending CI; live provider smoke test requires owner credentials/approval |
| C4 found/reunited retry | Implemented in this batch | Pending exact-head tests |
| C4 Admin monitor | API, safe DB projection and console panel added | Pending exact-head tests and browser review |
| C4 lost-item publication | Safety design documented; deliberately not enabled | Blocked pending explicit consent/takedown design implementation |
| C5 regression | CI workflow is the release gate | Pending exact-head workflow and independent acceptance |

## Change log

- Added reunited-notice retry through the original transport path, without a second idempotency claim.
- Updated the automatic retry sweep to dispatch found and reunited notices, while skipping unsupported publication types and claiming each row atomically.
- Applied the emergency publishing pause to automatic and manual retry.
- Added the bounded Admin-only publication monitoring endpoint.
- Added the Admin publication activity monitor with manual refresh and guarded retry.
- Added provider transport tests for success, 429, 401 and network-unknown outcomes across Facebook, Telegram and X.
- Added monitoring security and UI wiring regression tests.

**Release rule:** keep this PR unmerged until the exact final head passes the required workflow and the category, privacy, social and browser acceptance evidence has been independently reviewed.


### Run #628 failure diagnosis and correction — 1 December 2026

Run #628 (`46731439253`) checked out the PR merge ref at head `1b3c774b50da9f9583a0fdc4513e86f2888d51a7`. Dependency installation and TypeScript passed. The full suite reported 6,958 passed, 10 skipped and one failed. The failing assertion again concerned the social-publications synthetic fixture: it searched for the privacy explanation inside the route slice, but the explanation is intentionally placed immediately before the route. The endpoint response, bounded limit and privacy exclusions themselves were correct.

**Correction:** the test now checks the explanatory privacy comment in the complete audit-harness source, while retaining route-local assertions for the synthetic empty response, bounded limit, and absence of `provider_post_id` and `last_error`. This tests the real source layout instead of requiring comments to be inside a particular code block.

**Status:** correction committed; a fresh CI run is required. Run #627 was cancelled; run #628 failed at the single test above. Build and browser acceptance were skipped because the test command failed. PR remains open and unmerged; no deployment, production migration or live social post.


### Run #629 audit — 1 December 2026

Run #629 (`46732734531`) checked out PR merge commit `305fb25a8eccdb673a9be727b346615f1e1b747a`, containing feature head `947a166d7d02f0321210281c4e4c6bb720cee6db`. Dependency installation and TypeScript passed. Vitest reported 6,958 passed, 10 skipped and one failed; 393 of 394 test files passed. The sole failure was the privacy-comment assertion in `responsiveUxBatchC.test.ts`: it expected the phrase `No provider IDs...` as one uninterrupted string, but the source wraps the comment across two lines (`No` then `// provider IDs...`). This is a test-source matching defect, not an endpoint or application runtime failure. Build, Chromium audits and secret guard were skipped by the workflow after the test command exited non-zero.

**Correction:** use a whitespace-tolerant regular expression for the intentionally wrapped comment. Keep route-level assertions for the synthetic `{ publications: [] }` response, the 1–100 bounded limit, and exclusion of `provider_post_id` and `last_error`. No workflow thresholds or application behavior are relaxed.

**Status:** correction committed; exact-head CI rerun required. PR #48 remains open and unmerged. No production migration, deployment, payment movement or live social publication.


### Run #630 test-pattern audit — 1 December 2026

During review of the Run #630 rerun, the new whitespace-tolerant assertion itself was found to be over-escaped: it would match a literal backslash-s rather than whitespace. Corrected the regex literal to use `\s*` and escaped literal slashes as `\/\/`, so it matches the actual two-line source comment. This was caught before relying on Run #630's result; the run may be superseded by the corrected commit. The endpoint and its route-local privacy assertions remain unchanged.


### Run #630 TypeScript failure and follow-up correction — 1 December 2026

Run #630 (`46733761869`) failed before Vitest: `npm run lint` reported TS1127 invalid-character errors on the newly added regex literal in `responsiveUxBatchC.test.ts`. The assertion's escaped slash/backslash sequence was malformed in the committed TypeScript source. No tests ran in that workflow.

**Correction:** removed the fragile regex entirely and assert the stable privacy-comment text after the line break (`provider IDs, errors, or live publication data are fabricated.`). The endpoint route assertions continue to check the actual synthetic response, bounded limit and absence of provider identifiers/raw errors. This avoids regex escaping and does not weaken application or CI behavior.

**Status:** corrected source committed; fresh exact-head workflow required. No merge or production action.


### Run #632 committed-secret guard failure and correction — 1 December 2026

Run #632 (46734042697) checked out the PR merge ref containing feature head 6c9ca6e46e1d79f3e2d160efbe388c09dc5407a2. TypeScript passed, the full Vitest suite passed, the production build passed, and both Chromium keyboard/focus and responsive/route acceptance passed. The responsive audit recorded 543 controls below the 44px recommended target and four content-clipping observations; these are follow-up UX findings, not the workflow failure. The harness integrity check was clean.

The sole failed step was scripts/guard-committed-secrets.py. It correctly flagged four test-only environment literals in socialProviderTransport.test.ts because their values looked like credential strings, even though they were synthetic mocks.

**Correction:** changed only the four mocked secret values to explicit MY_TEST_ONLY_... placeholders, matching the scanner's documented placeholder convention. The secret guard remains enabled and unchanged; no credential checks, thresholds or application behavior were weakened.

**Status:** correction committed as 53820b02d4ffdd423e26e38a828b0c0352d31a96. Roadmap updated; exact-head CI rerun required. PR #48 remains open and unmerged until that run passes and independent acceptance is reviewed. No production migration, deployment, payment movement or live social publication.
