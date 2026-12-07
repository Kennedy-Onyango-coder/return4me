# Phase 3 — financial integrity and payment lifecycle audit

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Branch:** `audit/phase-3-financial-integrity`  
**Base:** `5c187ef3f311aecc4e528539156d40f5348f0d05` (PR #102 merge)  
**Audit type:** source and automated-test contract review; no live payment provider, database or production action.

## Executive assessment

The repository already contains substantial financial controls. The principal code-level paths inspected are category fee allocation, item-level locked shares, M-Pesa collection, webhook/status confirmation, durable settlement approval, payout submission, per-transaction reconciliation and ledger finalization. The strongest design property is that a request being accepted is not treated as proof that money moved.

This audit does **not** certify the live IntaSend merchant account or the production wallet configuration. Those require account-owner/provider evidence and a controlled sandbox exercise.

## Verified from source

### 1. Category fee and allocation

- Canonical allocation is Finder 33%, Agent 25%, Platform 42%.
- `calculateCategoryPayoutSplit()` converts the fee to integer cents, rounds Finder and Agent shares, and assigns the residual to Platform. This ensures the three shares sum exactly to the configured total even when the fee creates fractional cents.
- Category create/update paths call this calculator. Database policy repair also recalculates configured category shares against the canonical percentages.
- Settlement prefers item-locked shares. The settlement payout integrity gate compares each intended amount and destination to the booked payout ledger row and refuses a mismatch; it does not silently rewrite the historical ledger obligation.

**Remaining test target:** prove the entire chain for newly created and edited categories, already-reported items, items verified after a category price change, legacy rows without complete locked shares, and odd-cent totals. Confirm the Admin, claimant and Agent displays all show the same persisted values and never independently recalculate a different split.

### 2. Collection and claim payment

- The STK path writes a `payment_received` ledger row as `pending` when the prompt is initiated.
- A simulated prompt is restricted to explicit development/test environments; missing or placeholder credentials in any other environment fail closed.
- A payment becomes authoritative only after the canonical confirmation path binds the provider invoice/session to the claim and reconciles the expected amount. The transition to `escrow_held` is guarded by a database compare-and-swap.
- Duplicate/out-of-order callbacks do not create duplicate receipts or repeat escrow side effects. Provider status reconciliation is the recovery path if a callback is missed.

**Remaining test target:** full route-level tests for alternative payer phone handling, session ownership, stale/expired sessions, duplicate invoice IDs, exact amount/currency and decimal precision, delayed confirmation after claim expiry, callback/status races, and email notification side effects. Keep provider calls mocked.

### 3. Settlement and payout

- A settlement approval is a durable, reason-bearing admin action, recorded with an immutable amount/ledger-row snapshot.
- Initiation is separate and requires current admin authentication/session, permission and password re-authentication, the elapsed review deadline, and a database CAS.
- The executor re-reads claim/item/agent/category/ledger state; it enforces payout pause, legal/dispute holds, wallet routing, booked amount/destination integrity, payout method policy, approval snapshot and row-level submission eligibility.
- Each payout leg has its own idempotency identity. A provider-accepted batch remains pending; a provider status lookup must positively identify the same batch and transaction before the ledger row can be completed.
- Unknown/accepted outcomes are not automatically resubmitted. Reconciliation is read-only with respect to the provider and uses a CAS to record verified completion.
- Settlement finalization requires every required payout leg to be verified complete; partial or unresolved payouts must not be represented as fully released.

**Remaining test target:** run full claim-to-payout synthetic E2E with partial batch outcomes, duplicate and out-of-order status results, identity/amount/account mismatch, a changed recipient destination, paused payouts, disputes/legal holds arriving during processing, concurrent admin attempts, provider timeout after submission, and a restart between submission and reconciliation.

## Material policy gap — automatic 30-minute approval

The shared settlement policy defaults the review window to 30 minutes. However, the current implementation only marks the claim eligible for review after the deadline. It does **not** automatically create the durable settlement approval:

- `isAutomaticSettlementCandidate()` requires both an elapsed `settle_at` and an existing `settlement_approved_at`.
- The approval endpoint requires an authenticated administrator, a permission and a non-empty reason.
- The initiation endpoint is a separate admin-authenticated and password-reconfirmed operation.

This means a claim can remain pending indefinitely if an administrator is unavailable. It is a policy mismatch if the intended behaviour is automatic approval at 30 minutes.

Before implementing automation, the exact policy must distinguish automatic approval from automatic provider payout. These are different risk decisions. No automated approval or payout behaviour is being introduced by this audit.

## Merchant-account verification — blocked outside source code

The following cannot be proven by unit tests or static source inspection:

- The configured working wallet exists, is KES-denominated and has `can_disburse` enabled.
- The configured payout endpoint and idempotency behaviour work for this merchant account.
- Whether a `BP103` response requires out-of-band approval and how the merchant account performs it.
- Whether STK collection can select a wallet using `wallet_id`.
- Settlement-to-working-wallet transfer direction, fees, limits and actual balance effects.
- Provider webhook retry semantics and the real status response shape for this account.

No live provider request, balance read, STK prompt, payout, refund, wallet transfer or production data mutation was performed.

## Environment and migration verification

- The settlement authorization snapshot runbook says the migration is reviewed/documented but **not executed**.
- The live Neon schema state, Render deployment SHA/environment values, Backblaze settings and provider wallet IDs have not been read by this branch.
- Do not run DDL, change environment variables or deploy as part of the repository audit. Use the documented preflight/backup/restore process and a separately authorized maintenance window.

## Phase 3 acceptance plan

1. Confirm the 30-minute automatic approval versus payout initiation policy.
2. Add a comprehensive synthetic E2E matrix for category → item lock → claim payment → ledger → settlement → provider status → finalization.
3. Repair any demonstrated code defects and add tests that fail against the defective behaviour; do not loosen financial invariants.
4. Review admin payout reconciliation and operator repair paths for replay, stale-state and PII exposure.
5. Run focused financial suites, full Vitest, lint/typecheck, build, browser and responsive acceptance, dependency audit and secret guard on the exact PR head.
6. Document merchant-account verification separately as blocked until account-owner/provider sandbox evidence is supplied.

## Safety boundary

All tests use synthetic fixtures and mocked provider responses. No real M-Pesa prompts, IntaSend requests, refunds, wallet transfers, payouts, forced releases, production migrations, production database writes or Render changes are included.
