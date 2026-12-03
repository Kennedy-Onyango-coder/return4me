# Admin workflow and Finder document-submission remediation roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Implementation branch:** `fix/admin-archive-social-reconciliation-national-id-submit`  
**Base:** `main` at `c1f28c9c8e228dbbfa06c63cc1973026a34bfbfd`  
**Status:** Implementation complete for F-01–F-05 and National ID submission defect; exact-head CI and independent acceptance pending. No production migration or deployment performed.

## Completed in this batch

- [x] Root cause identified for National ID submission error: the document-number control-character regular expression was double-escaped and matched ordinary digits.
- [x] Added explicit ASCII control-character validation in `src/services/documentNumberValidation.ts`.
- [x] Wired Finder report submission through the validator without altering identifier values, preserving leading zeroes and ordinary punctuation.
- [x] Added regression tests for numeric National ID values, leading zeroes, punctuation, optional blank values, control characters, and the existing 120-character limit.

## Current implementation scope

1. **F-01 — Found Item withdrawal state:** add safe withdrawal metadata to the Admin-only DTO, visible withdrawn state, and a filter; prove public and Agent/customer DTOs remain unchanged.
2. **F-02 — Reversible archive:** add reasoned, actor-attributed archive/restore for eligible unclaimed, unencumbered Found Items and active unmatched Lost Reports. Keep all records and audit/custody/claim/payment history. Refuse protected cases; no hard DELETE and no bulk delete.
3. **F-05 — Lost Reports discovery:** add bounded search by public report reference and safe item name, plus explicit active/withdrawn/archived filters. Never search private descriptions, contact details, hashes or OCR identity.
4. **F-03 — Social reconciliation:** add audited Admin recording of externally verified edit/takedown outcomes. Never automatically replay an uncertain provider action.
5. **F-04 — Social publication history:** add bounded server-side pagination, item-reference search, platform/status filters and clear loading/error/empty states.
6. **Finder National ID submission:** verify OCR → editable/reviewed preview → payload → server validation → hash persistence. Test National ID and the other supported document identifier formats; raw identifiers must never enter public DTOs, logs, audit entries, or social content.
7. **End-to-end acceptance:** Finder → Agent assignment/verification → Admin review/archive → public-safe search/claim → claimant verification → Agent handover → Admin-approved social lifecycle.

## Acceptance gates

- Focused regression tests for every finding and for numeric National ID submission.
- Full Vitest suite, TypeScript/typecheck, production build, Chromium keyboard/focus, responsive/route acceptance, and secret scanning on the exact PR head.
- Verify all new social posts remain `awaiting_admin_approval` and no provider calls occur before approval.
- Verify uncertain provider outcomes are reconciled by an Admin record only; no automatic external replay.
- Verify archive/restore never hard-deletes or alters custody, claim, dispute, payment, settlement or audit history.
- Verify no payment-provider, payout, refund, production migration, production configuration or deployment action is performed in this batch.

## Progress

| Workstream | Status | Evidence |
|---|---|---|
| National ID validator root cause and regression | Implemented; CI pending | `src/services/documentNumberValidation.ts`, `src/services/__tests__/documentNumberValidation.test.ts` |
| F-01 withdrawn DTO/UI | Implemented; CI pending | Admin DTO and parser now preserve withdrawn_at/withdrawal_reason; existing withdrawn-state UI renders correctly |
| F-02 reversible archive/restore | Implemented; CI pending | Additive schema + idempotent sync, Admin routes/UI, audit events, strict eligibility guards, operational filters, owner access preserved, matching excludes archived reports/items |
| F-03 social reconciliation | Implemented; CI pending | Admin-only route, transaction/CAS DB transition, required verification basis, audit event and UI outcome controls; no provider calls |
| F-04 social pagination/search/filters | Implemented; CI pending | Bounded DB page, server filter validation, UI controls and page navigation; focused source-contract test updated |
| F-05 Lost Reports search/status filters | Implemented; CI pending | Server query, route validation, GET client, UI controls, endpoint and UI regression assertions updated |
| Full Finder-to-social regression | Pending | Not yet run |

**Release distinction:** implementation, exact-head CI, independent acceptance and production readiness are separate gates. This branch is not merged and no production action is authorised.
