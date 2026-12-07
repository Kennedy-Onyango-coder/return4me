# Return4me — Phase 1 + Phase 2 Engineering Roadmap

Last updated: 2026-12-07
Repository: https://github.com/Kennedy-Onyango-coder/return4me
Production branch: `main`
Working branch: `security/phase-2-hardening`
Baseline commit: `42273fb982687697ba3dd684b36c631ad7ffec83` (2026-12-06)

Phase 1 merge: `28515c3abe0584b48c9af4b9bcac7a7e5f89bde0` (PR #101, 2026-12-07)
Phase 1 final CI: [#1238](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47785446006) — passed all gates on exact PR head `069e3d39712e1edf2ea64fd6a1e493f23b49fbfb`.
Baseline CI run: [#1233](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47683216350) — failed in test step before build/browser/responsive/secret checks.

## Operating rules (carry forward between chats)

- Work only in the exact repository above; never substitute `return4me_final`.
- GitHub-first: inspect the target branch, HEAD, open PRs and CI before every batch. Make code changes directly in GitHub on an isolated feature branch.
- Preserve every existing branch, open PR, commit, file and staged/ongoing change. Current open PRs observed at kickoff: #100, #89 and draft #13. Do not rewrite, retarget, merge or close them as part of this work.
- Do not merge to `main`, deploy, change Render settings/environment variables, run production migrations, call live payment providers, initiate payouts, move money, force-release funds, or delete production data without a separate explicit authorization.
- Never weaken/remove a security assertion merely to obtain a green workflow. Repair real defects or update obsolete tests to assert the current intended behaviour at equal or stronger strength.
- Preserve existing APIs, user journeys, financial controls, permissions, email-only notifications, original Return4me branding and responsive/low-bandwidth requirements.
- Payment invariants: Finder 33%, Agent 25%, Platform 42%; disputes pause settlement; payout initiation remains manual/admin-authorized. IntaSend fees remain platform responsibility. Audits/tests must use mocks/synthetic fixtures only.
- Sensitive identity documents remain private. Public views fail closed: sensitive photos, names, numbers and private descriptions must not leak. Finder found-item photo is mandatory; lost-item photo optional; no account required to submit a found report.
- No SMS, public Agent Portal, customer-facing AI labels, robot imagery, escrow marketing language or emojis in customer-facing UI.
- For every batch: inspect exact baseline; preserve unrelated changes; implement; run focused tests, full test suite, typecheck, production build, browser/responsive audits and all GitHub Actions; fix failures until exact-head CI is green. Report actual evidence, never infer success.
- Merge and deployment are separate approval gates. A passing PR is not authorization to merge.
- Keep this roadmap updated with completed/current/pending/blocked work and acceptance evidence.

## Phase 1 — CI baseline stabilization

Status: COMPLETED — merged to main

### Baseline evidence

Latest main commit: `42273fb982687697ba3dd684b36c631ad7ffec83`.

Latest workflow: 429 test files passed, 6 failed; 7,223 tests passed, 15 failed, 10 skipped. Typecheck passed. Build, browser audit, responsive audit and committed-secret guard were skipped because the test step failed.

Failure groups recorded from run #1233:
1. `categoryNameSwRetentionC1.test.ts` — 3 selector-predicate tests; test extracts a TypeScript-annotated callback and compiles it with JavaScript `new Function`.
2. `claimEntryAuthContract.test.ts` — 1 assertion expects an obsolete direct sign-in gate in Browse; current intended flow opens the public item detail route, whose claim action performs the session check.
3. `countyAwareSearchAndSurfacing.test.ts` — 3 source contracts expect the pre-Group-B `handleSearch` signature and pre-artboard county markup; verify real county/area parameters and canonical county options remain wired.
4. `customerDashboardUx09.test.ts` — 6 source contracts pin obsolete handler signatures, transition counts, Button counts and old presentation token counts; re-baseline against current OwnerView source without relaxing journey invariants.
5. `r1DiscoveryArtboards.test.ts` — 1 assertion expects old inline media props; current Browse uses an inline card and sensitive-media predicate. Strengthen assertion to verify the actual fail-closed branch and no sensitive URL reaches an image element.
6. `r4mFoundation.test.ts` — 1 assertion detects a mobile-only sensitive-panel override appended to the copied artboard stylesheet. Keep the handoff stylesheet byte-identical and move the responsive override to a separate scoped override file.

### Acceptance gates

- All 435+ Vitest test files pass; zero failing tests.
- `npm run lint` passes.
- `npm run build` passes.
- `npm run audit:browser` passes with synthetic data.
- `npm run audit:responsive` passes in strict mode with synthetic data.
- Committed-secret guard passes.
- Every GitHub Actions job for the exact PR head passes.
- Existing payment, claim, auth, privacy, agent and admin behaviours remain covered by regression tests.

## Phase 2 — Security hardening

Status: COMPLETE — merged to main as `5c187ef3f311aecc4e528539156d40f5348f0d05` (PR #102). PR CI #1262 passed all jobs; post-merge main CI #1263 is running its final build/browser/responsive checks.

### Scope

1. Distributed abuse controls: audit all `express-rate-limit` instances, trusted proxy assumptions, identity keying, shared-instance behaviour and fail-closed handling. Implement a durable shared store only with an idempotent schema path and tests for concurrent increments, expiry, skip-success decrement and database failure. Never store raw phone numbers or IP addresses as limiter keys.
2. Authentication/session: regression-test JWT algorithm restrictions, admin pending-2FA isolation, token-version revocation, agent active-status checks, customer session expiry/revocation, OTP expiry/attempt invalidation and safe return paths.
3. Authorization/access control: test unauthenticated, wrong-role, suspended-agent, stale-admin-token and cross-customer object access on sensitive routes.
4. Sensitive media and uploads: test malformed base64, MIME/magic-byte mismatch, oversized and decompression-bomb images, unsupported formats, Sharp re-encoding, private object keys, presigned URL expiry and fail-closed production storage configuration. Do not claim image re-encoding is equivalent to malware scanning.
5. Webhooks/payments: test signature/challenge validation, event idempotency, invoice/session/amount reconciliation, duplicate callbacks, failed/pending/confirmed transitions, payout destination checks and dispute holds using provider mocks only. No live IntaSend calls or money movement.
6. Security headers and request parsing: validate CSP, HSTS, frame protections, CORS allowlist, body-size controls and reverse-proxy IP derivation against the real frontend asset/API requirements before tightening any policy.
7. Supply chain/CI: run dependency vulnerability analysis, secret scanning independently of tests, add practical SAST/dependency gates, pin third-party GitHub Actions to immutable SHAs where feasible, and document release provenance/branch-protection checks.
8. Logging/privacy: verify redaction of OTPs, credentials, document numbers, phone numbers and payment references; review retention of historical audit data and ensure operational logs do not disclose private evidence.

### Phase 2 acceptance

- New regression tests cover each changed security boundary and fail against the vulnerable behaviour.
- No payment/provider calls; provider adapters are mocked.
- No production DB, Render or Backblaze changes are made from this branch.
- Full Phase 1 gates remain green after hardening.
- Security scan results are reported with severity, reachability, fix and residual risk; no vulnerability is declared fixed without evidence.

## Later phases

Phase 1 + 2 have been accepted and merged. Continue with the following phases on isolated branches; preserve the same approval and no-production-mutation gates.

- Phase 3: financial integrity and end-to-end payment/settlement reconciliation — IN PROGRESS on `audit/phase-3-financial-integrity`.
- Phase 4: complete public, Finder, claimant, Agent Hub and Admin UI/functional/accessibility acceptance.
- Phase 5: Render, Neon, Backblaze, email, backups, monitoring and deployment configuration verification.
- Phase 6: independent final acceptance and controlled penetration test.

## Current execution checkpoint

- [x] Confirm exact repository and main baseline.
- [x] Record open PRs and preserve them.
- [x] Create isolated branch from exact main SHA.
- [x] Repair all baseline CI failures without weakening behaviour/security contracts.
- [x] Run all Phase 1 gates to green (CI #1238, all steps passed).
- [x] Implement Phase 2 core hardening and regression tests (distributed rate limiting, upload parsing, auth/session contracts, independent CI security job).
- [x] Run all Phase 1 + 2 gates to green on exact PR head (CI #1261).
- [x] Open review PR #102 with test, security and responsive evidence.
- [x] Merge PR #102 after explicit user authorization; squash merge `5c187ef3f311aecc4e528539156d40f5348f0d05`. No deployment authorization was given.


## Phase 1 completion evidence

- PR #101 merged by squash as `28515c3abe0584b48c9af4b9bcac7a7e5f89bde0`.
- Final CI run #1238 passed: dependency installation, TypeScript typecheck, all 435 test files, production build, keyboard/focus browser acceptance, responsive/route acceptance, audit artifact upload and committed-secret guard.
- No production payment, payout, database records, Render environment variables or Backblaze settings were touched by the Phase 1 branch.

## Phase 2 implementation checkpoint (2026-12-07)

- [x] Create isolated branch `security/phase-2-hardening` from the Phase 1 merge commit.
- [x] Add a PostgreSQL-backed atomic rate-limit store with namespaced HMAC keys; apply to all 26 production express-rate-limit instances only. Local/test environments retain MemoryStore.
- [x] Add idempotent startup DDL and Drizzle/SQL schema definitions for hashed shared counters.
- [x] Harden upload parsing: strict base64/data-URL validation, pre-allocation 8MB ceiling, full PNG/GIF signatures and declared MIME/magic-byte agreement.
- [x] Add independent CI dependency-audit and secret-guard job; initial scan found 17 advisories, all remediated with compatible dependency updates; final npm audit reported 0 vulnerabilities.
- [x] Add store, upload and auth regression tests: atomic upsert, namespace HMAC privacy, parallel increment contract, expired buckets, skip-success decrement, store failure, malformed base64, MIME/magic mismatch, size ceiling, JWT algorithm/expiry/token-version and agent/admin live-session predicates.
- [x] Confirm existing webhook/payment regression coverage: existing mocked tests cover challenge verification, collection failure/acknowledgement, delivery instrumentation, provider verification failures, refund outcome classification and dispute/idempotency boundaries. No live provider calls.
- [x] Rerun full Vitest after updating stale source-level assertions to the shared limiter factory; complete build, browser/responsive audits and all CI jobs on final head.
- [x] Open review PR #102; merged only after explicit user authorization; no deployment without separate authorization.


## Phase 2 dependency remediation evidence

- Initial full npm audit found 17 vulnerabilities (1 critical, 11 high, 5 moderate) across the committed lockfile.
- Updated compatible dependency resolutions; Express `4.22.3`, Sharp `0.35.6`, Vitest/`@vitest/mocker` `4.1.12`, `proxy-addr` `2.0.8`, `qs` `6.16.2`, plus the other affected transitive packages.
- Removed unused `africastalking` SDK because the platform's supported notifications are email-only and no source import was found.
- Final remediation workflow output: `found 0 vulnerabilities`; independent CI dependency audit and committed-secret guard passed.
- The temporary branch-specific remediation workflow was removed from the final release candidate; only the standard CI workflow remains.
- First full run on upgraded dependencies: typecheck passed; 435 test files passed; 4 source-level tests failed because they asserted the old direct `rateLimit(...)` syntax. These tests are being updated to assert the named factory while preserving route and 20/15-minute policy contracts. No runtime payment/claim tests failed.


## Expanded limiter coverage review

A repository-tree and source review found 13 additional limiter instances outside `server.ts`. All are now routed through the shared production factory with distinct namespaces, preserving each existing threshold and keyGenerator:
- Customer claims: 5 (pickup-code resend, global resend, claim link, global claim-link OTP, claim-link verify)
- Lost reports: 4 (create IP/customer and match IP/customer)
- Claim polling: 2 (claim status and payment-session status; separate buckets)
- Public pickup details: 1
- Finder tracking: 1

Together with the 13 server-level limiters, the shared production store now covers 26 instances. The durable SMS/email identity-change budgets already use their own database-backed rolling-window primitive and remain independent.


## Phase 2 final acceptance evidence (2026-12-07)

- PR: [#102 — Phase 2 security hardening](https://github.com/Kennedy-Onyango-coder/return4me/pull/102)
- Exact final PR head: `62b3d02eb6efc78a91cdce275f0916a65b719713`
- Final CI: [run #1261](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47806667430) — both jobs and every step completed successfully.
- Vitest: **440 test files passed; 7,259 tests passed; 10 skipped**.
- TypeScript typecheck: passed.
- Production frontend/server build: passed.
- Browser keyboard/focus acceptance: passed.
- Responsive/route acceptance: completed; synthetic API harness integrity clean; evidence artifact uploaded.
- Dependency scan: **0 vulnerabilities** at audit level low.
- Committed-secret guard: passed; no committed credential literals found for known secret variables.
- Production rate-limit coverage: all 26 identified Express limiters now use one shared factory in production, each with a distinct namespace; tests/local previews retain MemoryStore. Existing SMS/email identity-change rolling-window limits remain database-backed and independent.
- Upload checks: strict data URL/base64 parsing, 8MB decoded-size check before buffer allocation, magic-byte validation, MIME agreement, and existing image re-encoding path.
- No real IntaSend calls, M-Pesa prompts, payout initiation, settlement, live customer records, production DB migration, Render env changes or Backblaze changes were performed.

### Responsive findings to carry into Phase 4

The responsive audit passed its harness/route acceptance but reported observations that should be fixed in the full UI/accessibility phase. Counts are aggregated across screens and viewport combinations, not unique DOM elements:
- 0 horizontal page overflow across tested widths (320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px).
- 50 element-beyond-viewport observations.
- 33 content-clipped/no-scroll observations.
- 435 text-under-12px observations.
- 580 tap-target-under-44px recommended observations.
- 2 image-overflow observations.
- Worst repeated observations: homepage at small phone widths; Admin Categories and Found Items on mobile; Overview/Agents on mobile.
These are not a clean UI sign-off. Phase 4 must deduplicate the findings by component, prioritize mobile homepage and Admin Categories/Found Items, then rerun the same responsive evidence suite.

### Residual operational risks (not verified by CI)

- Production Render/Neon/Backblaze settings remain unverified from this branch. The shared limiter table is created by the repository's idempotent startup DDL on deployment; production schema creation has not been executed here.
- The shared limiter fails closed when PostgreSQL cannot enforce a limit. This protects abuse boundaries but can make limited endpoints return errors during a Neon outage; production monitoring/alerting must cover this.
- `RATE_LIMIT_KEY_SECRET` is optional; the store falls back to `JWT_SECRET`. A dedicated stable 32+ character secret is recommended in Render before deployment, but no new required environment variable was added or configured.
- Trust-proxy hop count, live TLS/HSTS/CSP/CORS headers, Neon least-privilege role, Backblaze private-bucket policy/encryption/lifecycle/access logs, backups and email delivery are still Phase 5 verification items.
- No dedicated malware scanner was added; strict image-only allowlisting, size limits, magic-byte validation, Sharp decoding/re-encoding and pixel limits remain the current controls. Dedicated scanning/quarantine remains a residual risk to evaluate without assuming a paid service.
- No live penetration test or destructive attack simulation was performed; the next security assessment must use a controlled staging target and synthetic accounts.

### Next phase gate

Phase 3 (financial integrity and payment/settlement reconciliation) may begin after PR #102 is reviewed and merged with the user's explicit approval. Payment-provider calls and real money movement remain prohibited during tests; preserve the documented Finder 33% / Agent 25% / Platform 42% split, admin-authorized payout initiation and dispute holds.


## Phase 2 merge and post-merge evidence (2026-12-07)

- PR #102: https://github.com/Kennedy-Onyango-coder/return4me/pull/102
- Merged by squash to main: `5c187ef3f311aecc4e528539156d40f5348f0d05`.
- PR CI #1262 passed: install, typecheck, complete test suite, production build, Chromium keyboard/focus acceptance, responsive/route acceptance, audit artifact upload, dependency audit and committed-secret guard.
- Dependency audit result: 0 vulnerabilities; committed-secret guard passed.
- Post-merge main CI #1263 was running build/browser/responsive verification at the time Phase 3 started; do not treat the main run as complete until all steps report success.
- Phase 3 audit branch created from the merged main SHA: `audit/phase-3-financial-integrity`.
- Existing open PRs #100, #89 and draft #13 were preserved; none was modified by this phase transition.

## Phase 3 — financial integrity and end-to-end payment/settlement reconciliation

Status: IN PROGRESS — read-only source and test audit on `audit/phase-3-financial-integrity`; no payment code or production data changed yet.

Audit work:
- [x] Verify canonical 33% Finder / 25% Agent / 42% Platform allocation uses integer cents and residual reconciliation.
- [x] Trace category create/update and item-level locked payout shares.
- [x] Trace collection attempt -> pending ledger receipt -> authenticated provider confirmation -> amount/session reconciliation -> escrow transition.
- [x] Trace durable settlement approval, 30-minute review window, payout initiation gates, per-leg idempotency, provider status reconciliation and settlement finalization.
- [x] Confirm no provider calls, money movement, production DB changes or Render/Neon/Backblaze configuration changes were made.
- [ ] Reconcile automatic 30-minute approval requirement with current code: current path requires an explicit admin approval and a separate authenticated initiation. Resolve the approved product policy before implementing any automatic action.
- [ ] Add/extend end-to-end synthetic tests across category fee -> payment -> ledger -> settlement -> payout status, including duplicates, race conditions, partial/unknown provider outcomes, disputes, destination drift, category-price edits and stale/legacy data.
- [ ] Verify payout percentages and booked amounts across all category creation/update, item verification, claim, handover, ledger and Admin/Agent/claimant displays.
- [ ] Verify settlement timing and auto-approval/auto-initiation behaviour against the user's confirmed policy; keep dispute/legal holds and payout pause fail-closed.
- [ ] Validate manual payout reconciliation and recovery without resubmitting an unknown/accepted provider transaction.
- [ ] Update financial runbooks and launch readiness with exact CI/test evidence and explicitly unverified merchant-account items.
- [ ] Run focused money-path tests, full Vitest, typecheck, build, browser/responsive audits and all CI on the exact PR head.
- [ ] Open review PR; merge only after the user authorizes; no production deployment, migration, provider call or money movement without separate authorization.

### Initial Phase 3 audit findings

1. **Allocation calculation:** `calculateCategoryPayoutSplit()` uses integer cents; Finder and Agent are rounded and Platform receives the residual. The canonical percentages are 33/25/42. Category create/update routes call the canonical calculator; database policy repair also normalizes category rows to those percentages.
2. **Locked shares and ledger binding:** settlement uses item-locked shares when present. The payout integrity gate compares the planned amount and destination to the immutable payout ledger rows and refuses drift rather than silently recalculating a historical obligation. Legacy items without complete locks need explicit edge-case regression coverage.
3. **Collection truth:** an STK request books a pending `payment_received` row; simulation is restricted to explicit development/test environments; only the authoritative, amount/session-bound confirmation path can transition a claim to `escrow_held`. A prompt accepted/sent is not treated as collected funds.
4. **Payout truth:** provider batch acceptance remains pending, not paid. Per-leg idempotency and status reconciliation are separate; provider status lookup is authoritative, identity-bound and followed by a database compare-and-swap. Unknown outcomes are not automatically retried.
5. **Settlement controls:** current code requires a durable administrator approval with reason, an elapsed `settle_at`, current admin session/permissions and password re-authentication before initiation. It also enforces wallet routing, payout pause, dispute/legal holds, approval snapshots and payout-row integrity.
6. **Policy discrepancy requiring owner decision:** current code's 30-minute window makes a claim eligible for review; it does NOT automatically create the approval. `isAutomaticSettlementCandidate()` itself requires `settlement_approved_at`, and the approval route requires an authenticated admin plus reason. Confirm whether the approved policy is (A) auto-approve at 30 minutes but keep payout initiation admin-authorized, or (B) auto-approve and automatically initiate the payout after 30 minutes when all safety gates pass. Do not infer this from the timer.
7. **Merchant-account boundary:** the code and mocked tests do not verify Return4me's actual IntaSend merchant account, wallet IDs, KES currency/capabilities, payout endpoint behaviour, BP103 approval, settlement-to-working-wallet transfer, fees/limits, or webhook retry semantics. These remain account-owner/provider verification tasks. No live call is authorized by this audit.
8. **Operational boundary:** the settlement snapshot migration runbook is documented as NOT executed; live database schema state and Render environment values remain unverified. No migration or deployment has been performed.

