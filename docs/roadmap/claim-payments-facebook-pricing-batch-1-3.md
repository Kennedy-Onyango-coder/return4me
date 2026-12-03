# Claim payment, Facebook publication and pricing — Batch 1–3

**Branch:** `fix/facebook-payer-pricing-batch-1-3`  
**Base:** `main` at `22d0ff9e01163f216648e4eb9d34cb104cf79642`  
**Scope approved:** combine audit items 1–3: Facebook-only text-first publishing, claimant alternative M-Pesa payer number/session safety, and pricing consistency.

## Decisions
- Facebook is the only enabled publication destination in this phase. Telegram and X are deferred; existing history is retained.
- Payout destination policy remains Kenyan personal M-Pesa only. Till/Paybill support is deferred to a later phase.
- This batch does not change payout timing, authorize settlements, initiate payouts, inspect Render secrets, or contact live payment/social providers.

## Implemented in source
- Remove the stale generated-graphic prerequisite from both found and reunited publication retry paths. The approved text preview remains the exact content sent; the approved image policy can use the verified ordinary item photo, a protected blurred/placeholder sensitive-document preview, or text-only when the selected mode is `none`.
- Limit newly queued and approved social publication to Facebook. Telegram/X are not sent by this phase.
- Add an editable M-Pesa payer number to the private claimant dashboard while retaining the registered account phone for ownership verification.
- Prevent an active payment session for payer A from silently being reused when the claimant selects payer B. A not-yet-initiated `created` session may be expired and replaced; an initiated/uncertain session blocks a second prompt and requires status/expiry resolution.
- Keep the locked item fee authoritative for an existing item; category edits must not reprice an item already reported.

## Verification
- [ ] Focused Facebook text-first publisher and social approval tests.
- [ ] Claimant payer-number UI and payment-session mismatch tests.
- [ ] Fee-engine and locked-price regression tests.
- [ ] Exact-head CI, TypeScript, full tests, build and secret scan.
- [ ] Independent browser acceptance of Facebook approval and both claimant payment surfaces.
- [ ] Controlled IntaSend sandbox transaction remains separate and is not performed by this batch.

**Status:** implemented and merged in PR #67 after exact-head CI #892 passed. Independent browser/provider acceptance remains separate. No production provider call, money movement, Render change, migration or deployment was performed.


### CI run #1 failure and correction
- First PR check: dependency installation passed; TypeScript stopped before tests with TS2367 because the Facebook-only guard narrowed the platform type, while the legacy found-notice transport still contained Telegram/X branches.
- Corrected the found-notice retry path to call the Facebook transport directly after the explicit Facebook-only guard. This removes unreachable provider branches rather than suppressing the type error.
- The remaining test, build, browser and secret-scan steps did not run in that attempt. Awaiting a fresh exact-head run.


### CI run #2 failure analysis and correction
- TypeScript passed. The full suite reported 2 failures out of 7,123 tests (7,111 passed, 10 skipped).
- The real HTTP repeat-session test created a session for the explicit alternate payer number, then omitted `payerPhone` on the repeat request. The endpoint correctly treated omission as the registered owner number and refused to silently reuse the alternate-number session. Corrected the test to repeat with the same explicit payer number; no security guard was weakened.
- The locked-fee assertion sliced only the payment route body, but the resolver is a module-level helper immediately before the route. Corrected the assertion to inspect the complete route module for the helper and the route body for its call. No production logic change was required.
- All other tests passed in that run. Build/browser/secret checks were skipped because the test step failed. Awaiting a fresh CI run on the corrected head.
