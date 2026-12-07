# Return4me — Phase 3 Financial Integrity and Payment Reconciliation

Last updated: 2026-12-07  
Repository: https://github.com/Kennedy-Onyango-coder/return4me  
Production branch: `main`  
Working branch: `security/phase-3-3-provider-evidence-followup`  
Current main SHA: `4e9f59574cf740d618ed215b0666798a4eef0de9`

## Operating rules

- Work only in `Kennedy-Onyango-coder/return4me`; never substitute `return4me_final`.
- GitHub-first: inspect branch, HEAD, open PRs and CI before every batch.
- Preserve unrelated work and open PRs #100, #89 and draft #13.
- No live IntaSend calls, M-Pesa prompts, payouts, refunds, wallet transfers, money movement, production migrations, production data changes, Render/Neon/Backblaze settings changes or deployment without separate explicit authorization.
- Tests use provider mocks and synthetic data only.
- Never mark a payment/payout complete from HTTP 2xx, callback text, accepted batch, or ambiguous provider response. Only the canonical collection confirmation CAS and authoritative payout reconciliation may confirm completion.
- Preserve Finder 33% / Agent 25% / Platform 42%; Platform bears IntaSend disbursement fees.
- Preserve automatic system approval and payout initiation after the configurable 30-minute handover review period when every safeguard passes. Admin may authorize immediately after handover, but that approval does not bypass the review deadline. Routine Admin approval is not required.
- Disputes, suspected-stolen/legal holds, payout pause, recipient eligibility, ledger/approval drift, wallet routing, simulation restrictions and provider uncertainty remain hard stops.
- Preserve no-blind-retry behaviour for accepted, submitting, unknown and otherwise unresolved payout outcomes.
- Keep the current all-or-nothing payout submission policy. Independent Finder/Agent submission is design-only and has no user approval.
- Maintain this roadmap with completed/current/pending/blocked work and exact CI evidence.

## Baseline verification

- Phase 1 PR #101 merged: `28515c3abe0584b48c9af4b9bcac7a7e5f89bde0`.
- Phase 2 PR #102 merged: `5c187ef3f311aecc4e528539156d40f5348f0d05`.
- Phase 3 PR #103 merged: `9f0cf635ffea4d2ef608852136361dfeddb85e6e`.
- Phase 3 CI #1269 passed both jobs and every step: settlement-worker behavioural tests, full Vitest suite, typecheck, production build, browser keyboard/focus audit, responsive/route audit, dependency audit and committed-secret guard.
- Post-merge main CI #1263 passed both jobs and every step:
  - 440/440 Vitest files passed
  - 7,259 tests passed; 10 skipped
  - typecheck and production build passed
  - browser keyboard/focus and responsive/route audits passed
  - dependency audit and committed-secret guard passed
- Phase 2 final dependency audit: 0 vulnerabilities at audit level low.
- Existing PRs #100, #89 and draft #13 remain open and untouched.

## Phase 3 audit findings

### A. Settlement policy and execution

Status: IMPLEMENTED IN MAIN; approved policy and documentation alignment complete.

- PR #69 implemented automatic approval and automatic payout initiation after the configured review window.
- `releaseDueSettlements()` runs at startup and every 60 seconds.
- When no approval exists, it performs read-only readiness checks, then records `SYSTEM_AUTO_REVIEW_WINDOW` approval with the durable total/ledger-row snapshot.
- It then acquires the database release CAS and calls the same guarded payout executor.
- Admin may approve immediately after handover; the database allows a non-system approval when `settle_at` exists. The release CAS still requires the deadline to have elapsed.
- Routine eligible claims do not depend on an Admin being online.
- The actual code and `docs/claims-and-payments.md` reflect this approved policy. The older Batch 4–6 roadmap and several source comments incorrectly described mandatory Admin approval; those are being corrected.

### B. Financial safeguards verified in source

Status: IMPLEMENTED; covered by unit, database, HTTP and source-contract tests.

- Collection amount is reconciled against the persisted payment session and provider evidence before `paid_at`/escrow is written.
- Collection confirmation uses the canonical atomic claim/session compare-and-swap; duplicate/out-of-order callbacks cannot repeat the side effects.
- Late provider-confirmed payment recovery is narrowly gated and audited.
- Settlement approval stores a durable snapshot of the exact booked payout rows and total.
- The executor re-reads claim/item/ledger state and checks holds, payout pause, destination policy, booked amount/destination integrity, approval snapshot, wallet routing and simulation restrictions before submission.
- Payout rows have per-leg outcomes and stable idempotency keys. Accepted/unknown/submitting outcomes are unresolved and are not automatically resubmitted.
- Provider payout callbacks trigger an authoritative status lookup; callback status text is not trusted as proof.
- A payout leg is confirmed only when provider transaction ID, receipt reference, account, amount, currency, status code and claim narrative match exactly one local ledger row.
- A claim is finalized only when every required Finder and Agent payout leg is confirmed completed.
- The current payout submission policy remains all-or-nothing. Per-leg reconciliation does not imply permission for partial submission.

### C. Account evidence supplied by the owner

Status: PARTIALLY ACCOUNT-CONFIRMED; B2C payout proof remains blocked.

Owner-supplied observations from 2026-10-19:
- Production settlement wallet showed `can_disburse=false`.
- **Return4me Payouts** working wallet showed `can_disburse=true`.
- Render's disbursement-wallet ID matched the working wallet; deployed `NODE_ENV=production`.
- Owner reported a KES 368 transfer from settlement to working wallet using IntaSend intra-transfer; no fee was observed on that transfer.
- A live test STK collection appeared in the settlement wallet. The default STK request omits `wallet_id`, so the app does not direct collections to the working wallet.
- No successful live B2C payout, transaction ID, TS100, M-Pesa receipt reference, payout charge or authoritative payout status lookup has been supplied.
- Earlier sandbox B2C testing was blocked by `can_disburse=false` and account security credential restrictions. A wallet-list API attempt returned `authentication_failed` / “Invalid token header. No credentials provided”.

Do not infer a universal fee schedule from one KES 368 transfer. Do not claim full provider acceptance from wallet dashboard evidence alone.

### D. Documentation inconsistencies identified

Status: COMPLETE — corrections merged in PR #103.

- `docs/roadmap/settlement-auto-initiation-workflow-batch-4-6.md` said Admin approval was mandatory, contradicting the approved policy and live source implementation.
- `docs/payment-launch-readiness.md` still described the old 286-file/170-failure run as the strongest test result and said production rate limits were process-local. Both are superseded by Phase 2 and main CI #1263.
- `docs/intasend-provider-verification.md` said no wallet dashboard observations existed, despite owner-supplied production wallet and KES 368 transfer evidence.
- Several source comments in `src/server.ts` and `src/db/database.ts` still describe the former manual-only settlement flow. Correct comments without changing runtime behaviour.

### E. Unresolved policy and provider questions

- Independent Finder/Agent payout submission: no user decision exists. The design note `docs/independent-payout-legs-design.md` recommends separate provider batches, but it is not approved. Preserve all-or-nothing submission.
- IntaSend payout initiation and status endpoints have not been verified against this merchant account with a successful B2C transfer.
- Provider TS100 status, M-Pesa receipt reference, payout fee, idempotency behaviour, retry schedule and webhook delivery semantics remain unverified for this account.
- Whether the STK endpoint honours an optional `wallet_id` for this merchant account remains unverified; keep `INTASEND_COLLECTION_WALLET_ID` disabled unless provider confirmation and a controlled test exist.
- Live Neon schema creation for the shared limiter table and production monitoring remain Phase 5 deployment checks, not part of this phase.

## Implementation batches

### Batch 3.1 — policy, evidence and documentation alignment

- [x] Mark PR #102 merged and Phase 3 active in the security roadmap.
- [x] Correct the Batch 4–6 settlement policy document to reflect automatic system approval, early Admin approval, and no routine Admin dependency.
- [x] Refresh payment launch readiness evidence with current CI and Phase 2 shared limiter implementation.
- [x] Record owner-supplied wallet observations without exposing IDs or credentials.
- [x] Correct stale source comments in settlement executor/database code without changing runtime behaviour.
- [x] Run focused financial tests and full CI on exact PR #103 head; CI #1269 passed.

### Batch 3.2 — automatic settlement and payment reconciliation test hardening

- [x] Add direct behavioural coverage for the background automatic settlement worker (preflight blockers, system approval, early Admin approval, deadline, CAS race, pause, holds and provider uncertainty).
- [x] Review existing coverage for collection callback acknowledgement, missed-webhook recovery, late-payment recovery and duplicate-session CAS behaviour (`webhookCollectionAcknowledgementC1`, `paymentReconciliation`, `paymentConfirmationRecovery`, `paymentConfirmedSessionRecovery`, `paymentExpiryRaceGuard`).
- [x] Review payout status parsing and strict transaction-to-ledger evidence matching (`payoutStatusClassification`, `payoutReconciliation`, `batch1PayoutWebhookHttp`).
- [x] Add stubbed-fetch tests for the real IntaSend payout-status adapter: exact request contract, evidence-field mapping, secret-safe logging, missing credentials, HTTP/transport/JSON failures, mismatched batch identity and malformed response shape.
- [x] Review no-automatic-resubmission safeguards for unknown/accepted/submitting/rejected/legacy-null outcomes (`payoutStatusClassification`, `automaticSettlementExecutor`, `payoutReconciliation`, payout repair eligibility tests).
- [x] Run exact-head PR #104 CI #1273: both `Lint, test, build` and `Dependency and secret security` passed; PR #104 merged by squash as `d36f5f366c3c6be72e9080720d444460e02b05a4`.

### Batch 3.3 — provider acceptance preparation and controlled verification

Status: PREPARATION DOCUMENTATION MERGED (PR #105); live/account acceptance BLOCKED pending owner/provider action.

- [x] Re-review payout initiation contract tests: exact `POST /send-money/initiate/` path, per-leg idempotency keys, stable retry identity, `requires_approval:"NO"`, BP103 unresolved handling, exact transaction binding and no success inferred from HTTP 2xx.
- [x] Re-review payout status adapter tests added in PR #104: exact `POST /send-money/status/` request, tracking-ID identity, evidence-field mapping and fail-closed provider/transport/response handling.
- [x] Re-review optional STK collection-wallet selector: default four-field payload, production-only valid fifth `wallet_id`, placeholder refusal, no sandbox leakage and secret-safe logging.
- [x] Correct stale documentation/source comments that incorrectly said the STK request could never carry `wallet_id`; provider acceptance remains explicitly unverified.
- [x] PR #105 passed exact-head CI #1275 (both `Lint, test, build` and `Dependency and secret security`) and merged by squash as `4e9f59574cf740d618ed215b0666798a4eef0de9`.
- [x] Re-reviewed webhook challenge handling and durable delivery logging: the challenge is not stored in the delivery record or logged; the route authenticates the configured challenge with timing-safe comparison, while provider HMAC/retry/replay semantics remain unverified.
- [ ] Obtain a sandbox B2C working wallet with `can_disburse=true` and usable security credentials, or an owner-approved controlled production-test plan.
- [ ] Verify payout initiation, per-transaction idempotency and authoritative status lookup against the merchant account; retain masked batch/transaction evidence.
- [ ] Verify TS100 plus receipt reference, account, amount, currency and narrative mapping against provider-returned evidence.
- [ ] Verify webhook authentication, delivery/retry semantics, ordering and duplicate replay.
- [ ] Obtain written answers for actual provider fees, limits, settlement timing, transfer idempotency and working-wallet float requirements.
- [ ] Keep `INTASEND_COLLECTION_WALLET_ID` unset until written provider confirmation and a separately authorized controlled collection test.
- [ ] No live provider call, collection, payout, transfer or production configuration change is included in this preparation batch.

### Later phases

- Phase 4: public, Finder, claimant, Agent Hub and Admin UI/functional/accessibility acceptance; carry forward responsive observations from Phase 2.
- Phase 5: Render, Neon, Backblaze, email, backups, monitoring and deployment configuration verification.
- Phase 6: independent final acceptance and controlled penetration test.

## Current checkpoint

- [x] Confirmed exact production repository `Kennedy-Onyango-coder/return4me`; no `return4me_final` work.
- [x] PRs #101, #102, #103 and #104 merged; PR #104 Batch 3.2 exact-head CI #1273 passed both jobs.
- [x] PR #105 Batch 3.3 provider acceptance preparation passed exact-head CI #1275 and merged as `4e9f59574cf740d618ed215b0666798a4eef0de9`.
- [x] Created isolated follow-up branch `security/phase-3-3-provider-evidence-followup` from the exact PR #105 merge commit.
- [x] Re-reviewed payout initiation/idempotency/BP103, status lookup, STK selector and webhook challenge/durable-delivery paths; no provider call or money movement was performed.
- [x] Corrected the source comment and provider/readiness documentation for the production-only optional collection wallet selector.
- [x] Identified provider-only acceptance blockers: B2C-enabled sandbox wallet and credentials (or separately approved controlled test), provider written confirmation for STK `wallet_id`, webhook signing/retry/replay contract, and transfer/payout fees/limits/timing.
- [ ] Obtain owner/provider prerequisites before any account-level acceptance; no live test or production action is authorized by this roadmap update.
- [ ] Run the post-merge main CI #1277 to completion; at last check its dependency/secret job passed and the lint/test/build job was still running.
