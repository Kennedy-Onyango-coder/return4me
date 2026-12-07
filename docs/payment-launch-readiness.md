# Payment and payout launch readiness

This document records what has actually been verified about the collection and
payout lifecycle after Batches 1.1, 2 and 3, and what has not. It is written for
an operator deciding whether the money path may be declared operational.

**This review did not initiate a provider request, payout, refund, wallet transfer or
settlement, and did not mutate production data or configuration.** The account owner
has separately supplied the production observations recorded below: a KES 368
settlement-to-working-wallet transfer and a test STK collection. These are owner-
supplied dashboard observations, not operations performed by this review or proof
that B2C payouts have completed.

## Owner-supplied production account observations (2026-10-19)

These observations were supplied by the account owner in an earlier conversation.
They are not a claim that this code review contacted IntaSend or performed the
operations.

- The live settlement wallet showed `can_disburse=false`.
- The live **Return4me Payouts** working wallet showed `can_disburse=true`.
- The owner confirmed the Render disbursement-wallet ID matched the working wallet
  and that the deployed `NODE_ENV` was `production`.
- The owner reported moving **KES 368** from the settlement wallet to the working
  wallet through IntaSend intra-wallet transfers, with no fee observed on that
  transfer. This single observation does not establish a universal fee schedule.
- A live test STK collection appeared in the settlement wallet. The application’s
  default STK request omitted `wallet_id`, so this is consistent with the current
  request shape; collection-wallet selection remains unverified.
- No successful live B2C payout, transaction ID, TS100 status, M-Pesa receipt
  reference, payout charge, or authoritative payout-status lookup was supplied.
- Earlier sandbox B2C testing was blocked because the sandbox wallet had
  `can_disburse=false` and account security credentials restricted full testing.
- An earlier wallet-list API attempt returned `authentication_failed` /
  “Invalid token header. No credentials provided”; that failure is not evidence
  that the live wallet itself is unavailable.

## The five categories

| Category | Meaning |
| --- | --- |
| **Automated test** | An executable assertion in this repository passed on the exact committed bytes. |
| **Static inspection** | The behaviour was read in the source and is pinned by a source-contract test; no runtime exercised it. |
| **Sandbox** | Verified against an IntaSend sandbox account. A complete B2C payout has not been verified; sandbox disbursement capability/security restrictions blocked it. |
| **Production configuration only** | The code's handling of configuration was inspected; the live deployment's values were not read by this work. |
| **Unverified / blocked** | Needs provider support, credentials, a dashboard action or a production observation. |

## 1. Verified by automated tests

- Collection → webhook → escrow, including amount reconciliation, duplicate and
  out-of-order delivery, and the payment-window expiry race
  (`lifecycleHttpE2E`, `paymentReconciliation`, `webhookAmountReconciliation`,
  `paymentConfirmationOrdering`).
- Payout initiation contract: documented endpoint, per-leg idempotency key,
  BP103 "Preview and approve" handling, ambiguous (5xx/408) outcomes
  (`payoutInitiationContract`).
- Pre-submission gates and their ordering — destination policy, booked-ledger
  amount/destination integrity, approval snapshot, simulation refusal, wallet
  routing — all before the per-row submission markers and the provider call
  (`payoutGateOrdering`, `settlementAuthorizationEnforcement`).
- Approval durability: CAS-guarded approval, snapshot written in the same
  transaction, repeat approval cannot rewrite who/when/what, ineligible claims
  report their real reason (`settlementAuthorizationSnapshot` db suite,
  `settlementReconciliation`).
- Payout integrity: an attempt that does not match its booked ledger row, or the
  approval's total/rows, sends nothing, marks nothing submitted and returns the
  claim to `pending_settlement` (`settlementPayoutAuthorization`, including the
  ledger-row drift case).
- Wallet routing: a missing/placeholder payout wallet and a payout wallet that
  equals the settlement wallet both refuse before any provider request
  (`walletRouting`, `walletRoutingEnforcement`, `payoutInitiationContract`).
- Schema parity: the new approval-snapshot columns are declared in the drizzle
  schema, the bootstrap SQL and the idempotent migration
  (`settlementAuthorizationEnforcement`, `schemaSyncIdempotency`).


### Current merged-main CI result (2026-12-07)

The strongest current result is main CI [run #1263](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47810320316), after PRs #101 and #102 were merged:

- **440/440 Vitest files passed; 7,259 tests passed; 10 skipped.**
- TypeScript typecheck passed.
- Production frontend/server build passed.
- Browser keyboard/focus acceptance passed.
- Responsive/route acceptance passed; the synthetic API harness integrity check was clean and evidence artifacts were uploaded.
- Independent dependency audit and committed-secret guard passed.
- Phase 2's final dependency audit reported **0 vulnerabilities** at audit level low.

The older 286-file / 170-failure result below was a historical run from an earlier code baseline. It is superseded by the exact-main CI evidence above and must not be presented as the current test status.

## 2. Verified by static inspection

- **No second money path.** There is no wallet-balance read, wallet-list call or
  intra-wallet transfer anywhere in `src/`; the only money-moving calls are the
  STK collection, the payout batch and the refund, each in one place
  (`walletRoutingEnforcement`).
- **Wallet routing cannot silently fall back.** In production, a missing,
  blank or placeholder-shaped working-wallet ID refuses the payout, and a
  declared settlement-wallet identity that equals the payout wallet refuses it
  too — before any marker and before the request body exists.
- **Approval and initiation are separate operations.** The approval route writes
  no money and calls no provider; initiation requires the durable approval plus an
  elapsed `settle_at` plus a release CAS. `approve-and-pay` is a wrapper over the
  same two steps, not a third path.
- **No PII in the new records.** Approval audit rows carry the total and ledger
  row ids; wallet refusals carry masked wallet IDs; payout attempts carry masked
  destinations. No full phone number or wallet ID is written to `audit_log`.
- **Unknown provider outcomes are not retried.** A 5xx/408 is recorded as
  `unknown`, a non-2xx refusal as `rejected`, acceptance as `accepted`; none is
  reported as paid, and a row that may have moved money is never resubmitted
  automatically.
- **The Admin Console does not overclaim.** The confirmation steps say the action
  *starts* payout processing, that nothing has been sent yet, and that the
  provider's result is reported separately; the locked figure is now labelled a
  **claim fee** rather than an amount "released" (it includes the platform share).


## 3. Verified in sandbox

**Nothing.** No IntaSend sandbox credentials were used in this work, and no
sandbox request was made. Every provider interaction described above was exercised
against a stubbed `fetch` (mocked tests), not against the provider.

## 4. Verified in production configuration only

- The boot log reports whether a payout wallet is configured and whether a
  settlement-wallet identity is declared, without printing either value.
- Production payouts require `INTASEND_DISBURSEMENT_WALLET_ID`; the placeholder
  value shipped in `.env.example` is rejected by the same convention as every other
  credential.
- The live deployment's actual environment values were **not** inspected by this
  work; whether they are configured correctly is an operator verification.


## 5. Still unverified or blocked

| Item | Why it is unverified | What would verify it |
| --- | --- | --- |
| `POST /send-money/initiate/` against this merchant account | The path is documented, but no request has ever been made with real credentials | A sandbox payout to a controlled number, then a production observation |
| Whether collections can settle into a chosen wallet | The default STK body omits `wallet_id`; a valid `INTASEND_COLLECTION_WALLET_ID` appends it only in production, while a placeholder refuses before the request. This request-path behaviour is covered by stubbed-fetch tests; IntaSend acceptance for this merchant account remains unverified | Keep the selector unset until written provider confirmation and a separately authorized controlled test verify the destination |
| Settlement→working-wallet transfer | Documented but never executed against this account; no documented idempotency key | A sandbox `intra_transfer` with balance checks before and after |
| Wallet balances and statements | The application never reads them | An authenticated wallet list/statement read |
| Webhook delivery semantics under provider retry | Modelled and tested locally; provider retry behaviour is not observed | A sandbox webhook replay |
| Rate limiting across instances | **Closed in Phase 2 code:** all 26 identified production Express rate-limit instances use the shared PostgreSQL-backed store with distinct namespaces; local/test environments retain MemoryStore. Production schema creation and live Neon behaviour remain deployment-verification items. | Phase 5 production verification of the idempotent startup DDL, Neon availability and fail-closed monitoring |
| Approval-time destination snapshot | Destinations are bound via the immutable ledger row, not copied onto `claims` | Accepted design; no further verification needed |
| Admin Console display of the approved total | **Closed in the Gates 1–6 queue.** The console now shows the PERSISTED `settlement_authorized_total` and the exact `role:id` rows the approval covered, each annotated with the amount booked on its ledger row. A legacy, half-written or unreadable snapshot is named as unavailable — it is never replaced by the claim fee or a fresh sum. Display only: the refusal is still `compareSettlementAuthorization()` | Nothing further for display; the remaining unverified item is the provider contract above |

## 6. Required manual configuration and deployment steps

1. Apply the Batch 3 migration before deploying its code — full procedure,
   preflight queries, backup/restore proof, verification queries, smoke tests,
   rollback rules and go/no-go conditions in
   [`settlement-snapshot-migration-runbook.md`](settlement-snapshot-migration-runbook.md):
   ```sql
   ALTER TABLE claims ADD COLUMN IF NOT EXISTS settlement_authorized_total NUMERIC(10,2);
   ALTER TABLE claims ADD COLUMN IF NOT EXISTS settlement_authorized_ledger_ids TEXT;
   ```
2. Confirm `INTASEND_DISBURSEMENT_WALLET_ID` is a real KES working wallet with
   `can_disburse: true`.
3. Optionally declare `INTASEND_SETTLEMENT_WALLET_ID` so the payout/settlement
   identity check is active; leave it empty if the ID is unknown.
4. Leave `INTASEND_COLLECTION_WALLET_ID` empty (the default) unless IntaSend has
   confirmed that `wallet_id` is accepted on the STK endpoint for this merchant
   account. If it is later enabled, use a real KES wallet ID and a production
   `NODE_ENV` of exactly `production`; a placeholder refuses collections.
5. Keep the working wallet funded through the documented operator procedure; no
   code path moves collected float.
6. Complete the provider checklist in
   [`intasend-provider-verification.md`](intasend-provider-verification.md) —
   merchant/wallet identity, collection routing, settlement→working transfer
   mechanics, fees and limits, payout idempotency and finality, webhook delivery
   semantics, and the support questionnaire for everything the published contract
   does not answer. **None of it is done yet.**

## 7. Remaining risks

- **Approvals recorded before Batch 3** carry no snapshot and are paid bound to
  their booked ledger rows (`SETTLEMENT_AUTHORIZATION_SNAPSHOT_MISSING`). That is
  deliberate (approval is immutable), but it is a weaker guarantee than a new
  approval.
- **Refused payouts require operator remediation.** A destination/ledger/approval
  mismatch leaves the claim in `pending_settlement` with nothing sent; correcting
  the underlying data is a database/provider action, not a console control.
- **The provider contract remains the largest unverified dependency.** Until a
  sandbox payout succeeds, "the payout works end to end" is not a claim this
  repository can make.
