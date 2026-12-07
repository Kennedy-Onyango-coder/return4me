# Automatic settlement and end-to-end workflow — Batch 4–6

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Original implementation PR:** [#69](https://github.com/Kennedy-Onyango-coder/return4me/pull/69)  
**Merge commit:** `d97530aa7e66121b5374898c23e2ad3eb08291f4`  
**Current audit baseline:** `main` at `5c187ef3f311aecc4e528539156d40f5348f0d05` (2026-12-07)  
**Status:** IMPLEMENTED AND MERGED. Code-level CI acceptance is green. Provider/account acceptance remains partially blocked and is tracked in `docs/security-phase-3-financial-integrity-roadmap.md`.

## Approved policy — authoritative

- The handover review/dispute window defaults to **30 minutes** and is configurable with `RETURN4ME_SETTLEMENT_REVIEW_WINDOW_MINUTES` (1–1,440 minutes). Each claim retains the deadline stored at handover.
- An Admin may record a durable approval immediately after a valid handover, with a mandatory reason and a snapshot of the exact booked payout rows and total. This early approval does **not** bypass the review deadline.
- If no Admin approval is recorded, the system automatically records `SYSTEM_AUTO_REVIEW_WINDOW` approval after the deadline, but only after the same fail-closed readiness checks pass.
- The automatic executor then acquires the database release compare-and-swap and initiates eligible payouts. Routine claims do not depend on an Admin being online to approve or initiate.
- Admin controls remain available for exceptional review and recovery. They are not the normal trigger.
- Disputes, suspected-stolen/legal holds, payout pause, invalid recipients, missing or mismatched ledger rows, approval-snapshot drift, unsafe wallet routing, simulation restrictions and unresolved provider outcomes block unsafe processing.
- Payout completion is recorded only from authoritative provider evidence. An accepted request, HTTP 2xx or ambiguous response is not proof of payment.

## Implementation verified in the merged source

1. Shared configurable review policy with a 30-minute default and 60-second settlement sweep.
2. Durable automatic approval with the same total/ledger-row snapshot used for Admin approval.
3. Read-only readiness checks before automatic approval, followed by a database release CAS and final executor checks.
4. Revalidation of claim status, item holds, payout pause, Personal M-Pesa destination policy, booked amount/destination integrity, approval snapshot, simulation policy and wallet routing before submission.
5. Per-ledger-row submission outcomes and provider identifiers. Unknown, accepted, submitting and rejected outcomes are not blindly resubmitted.
6. A claim is finalized as `released` only when every required Finder and Agent payout row is confirmed completed.
7. Admin, Agent and claimant status projections explain the review window, automatic processing and exceptional recovery.
8. Handover social closure remains Facebook-only; the reunited notice requires Admin publication approval. Telegram/X remain deferred.

## Important policy distinction

The implementation currently submits the required Finder and Agent legs under the existing **all-or-nothing submission policy**, while tracking and reconciling each ledger leg independently. The separate design note `docs/independent-payout-legs-design.md` proposes one provider batch per leg, but that change is **design-only and has not been approved by the user**. Do not implement partial/independent submission, add a partial-paid claim state, or change the all-or-nothing rule without an explicit product decision.

## Verification evidence

- PR #69 merged on 2026-12-03. It implemented automatic approval and guarded automatic payout initiation; no production payout, migration, Render change or deployment was performed by that PR.
- The current production branch CI after Phase 2 merge is [run #1263](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47810320316): both jobs and every step passed.
- Current main CI: 440/440 Vitest files passed; 7,259 tests passed; 10 skipped; typecheck, production build, browser keyboard/focus audit, responsive/route audit and committed-secret guard passed.
- Existing tests include automatic settlement source-contract coverage, early Admin approval without early payout, database concurrency/CAS, readiness blockers, payout-gate ordering, per-leg reconciliation, ambiguous outcomes and no-blind-retry behaviour.
- No live IntaSend payout or provider status lookup was performed by these CI runs. Provider account verification remains separate.

## Remaining acceptance work

- Add direct behavioural/integration coverage for the background automatic settlement worker; current worker coverage includes source-contract assertions plus the underlying policy, readiness, database and HTTP tests.
- Keep provider sandbox verification blocked until the merchant account has a funded test wallet with `can_disburse: true` and the provider credentials/security restrictions permit B2C testing.
- Confirm the live provider's payout status response, per-transaction TS100 evidence, receipt reference, duplicate/idempotency behaviour and webhook delivery semantics before claiming full provider acceptance.
- Do not perform production payout, refund, wallet transfer, migration, Render change or deployment without separate explicit authorization.
