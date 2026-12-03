# Automatic settlement and end-to-end workflow — Batch 4–6

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Branch:** `feat/settlement-auto-initiation-workflow-4-6`  
**Base:** `main` after PR #67 merge (`b278ec3254e778ab91a5a1d2100753f34dc8c845`)  
**Status:** implementation in progress; exact-head CI and independent acceptance pending. Not production-ready.

## Approved policy

- The handover review/dispute window is 30 minutes.
- An Admin can authorize the exact booked finder/agent payout rows immediately after handover; a reason is mandatory and the approval snapshot is durable.
- Time alone never authorizes payment. The automatic executor only initiates a claim after the 30-minute deadline AND a persisted Admin approval.
- Disputes, legal/fraud holds, payout pause, recipient eligibility, ledger/approval drift, wallet routing and provider outcomes remain hard gates.
- Facebook remains the only enabled social destination. A completed handover removes live found notices and queues a reunited notice for Admin approval; Telegram/X are not retried.

## Implementation plan

1. Settlement policy and executor: 30-minute deadline, early Admin approval, one-minute automatic executor, database release CAS, safe untouched-row preflight and no automatic resubmission of provider outcomes.
2. Admin/Agent/Claimant reconciliation: show approval, review deadline, payout processing and confirmed completion consistently; keep a guarded Admin recovery path.
3. Handover/social closure: preserve pickup-code and custody checks, idempotent ledger booking, found-post takedown and Facebook-only reunited approval queue.
4. Integrated acceptance: real HTTP tests for early approval/no early payment, due automatic initiation, dispute and hold blocks, pause, destination/ledger drift, ambiguous provider outcomes, duplicate scheduler races, dashboard state and social closure.

## Source changes so far

- Added shared `src/config/settlementPolicy.ts` with a fixed 30-minute review window and 60-second sweep cadence.
- Admin approval can be recorded as soon as a valid handover enters `pending_settlement`; it still snapshots the exact ledger rows and total.
- Settlement executor now scans due claims, requires Admin approval, acquires the existing database CAS, verifies both payout legs are positively untouched, and calls the existing guarded executor.
- Claims already in `releasing` are included in the Admin settlement projection; claimant and Agent copy describes the 30-minute review and automatic payout.
- Reunited social publication retry is restricted to Facebook; handover still triggers live found-post takedown and an Admin-approved closure notice.

## Verification

- [ ] Focused policy and approval-window tests.
- [ ] Automatic sweep tests, including multi-instance CAS and no duplicate provider request.
- [ ] Dispute, suspected-stolen/legal hold, pause, recipient, ledger, wallet and provider-unknown refusal tests.
- [ ] Admin, Agent and Claimant state projection/rendering tests.
- [ ] Facebook found-post takedown and reunited-notice Admin approval/retry tests.
- [ ] Exact-head typecheck, full tests, build, browser keyboard/focus, responsive/route audit and secret scan.
- [ ] Independent sandbox/provider verification and production configuration review.

## Explicit exclusions

No live IntaSend request, payout, database migration, Render environment inspection/change, production deployment, live Facebook post or production data mutation is performed by this source batch. CI success alone is not independent acceptance or production authorization.
