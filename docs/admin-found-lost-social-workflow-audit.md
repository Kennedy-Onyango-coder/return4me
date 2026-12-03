# Admin Found Items, Lost Reports and Social Publishing Workflow Audit

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Audit branch:** `audit/admin-found-lost-social-workflow`  
**Audited baseline:** `main` at `c1f28c9c8e228dbbfa06c63cc1973026a34bfbfd` (PR #64 merged)  
**Date:** 2026-12-03  
**Audit type:** Read-only source, route, DTO, UI and regression-test trace  
**Status:** Findings recorded; implementation and independent acceptance remain pending.

## 1. Executive summary

The core Finder → Agent → Admin → claimant → social moderation path exists and is connected across the frontend, Express routes, services and persistence. The main lifecycle controls are generally conservative: a found item is not publicly claimable until an Agent physically verifies and accepts it; claimant ownership is separately verified; new social posts wait for explicit Admin approval; and withdrawals preserve the underlying operational/audit record.

The audit found four material operational gaps:

1. The Found Items UI expects a `withdrawn_at` field that its Admin-safe item DTO does not return. The withdrawn-state badge/action branch therefore cannot reliably reflect the persisted withdrawal state.
2. Admin has no archive/delete-from-dashboard workflow for test or duplicate Found Items or Lost Reports. Existing withdrawal only removes a listing from public discovery or active matching and deliberately retains the record.
3. Social edit/takedown outcomes marked uncertain have no in-app reconciliation action. The monitor tells the Admin to verify externally, but the row remains stuck in the uncertain state.
4. The social monitor loads a fixed latest 50 records and provides no search, filter or pagination, limiting access to older records.

No application source, schema, migration, production setting, external provider or customer record was changed during this audit.

## 2. End-to-end workflow trace

### A. Finder creates a found-item report

1. `POST /api/items/report` is registered by `src/routes/finderReport.ts`.
2. The server validates the required photo, found date, location, Kenyan phone and email before creating the item. It persists the found date, original photo reference, separate sensitive-preview reference, document hash and Finder/location data.
3. A private, high-entropy Finder tracking link is issued and sent through the email notification boundary. If automatic Agent matching cannot find an eligible hub, an Admin reassignment email is queued.
4. New reports are not publicly claimable at creation time.

**Observed controls:** required fields are server-validated; Finder does not need a platform account; raw document identifiers are not returned through public item views; tracking uses a private bearer token rather than the public item ID.

### B. Agent receives and verifies custody

1. `GET /api/agents/queue` provides the authenticated Agent's assigned queue.
2. The Agent uses `POST /api/agents/verify-item` to record the verification decision.
3. `POST /api/agents/confirm-dropoff` checks assignment, verification completion and physical verification before changing the item to `at_agent`.
4. Only after that transition does the route call `SocialService.broadcastVerifiedItem()`.

**Observed controls:** the Agent must be active and assigned to the item; a pending or unperformed physical verification blocks drop-off confirmation. The public search uses the `at_agent` state and the central claimability predicate, so a newly submitted or unverified report is not listed as claimable.

### C. Admin reviews Found Items

- `GET /api/admin/dashboard` loads the Admin item directory through `toAdminSafeItemView()`.
- The Found Items UI supports filtering/search, editing through `POST /api/admin/items/:id/review`, and removing a listing through `POST /api/admin/items/:id/withdraw`.
- The review route validates categories, preserves Agent-verified category boundaries, and enforces assignment eligibility, geography acknowledgement and custody rules.
- Withdrawal is transactional and reasoned. It refuses protected statuses, claim history and unresolved disputes, records actor/reason/time, and calls social takedown for linked found notices.
- Public search and public item detail use the central claimability check; `canCreateClaim()` rejects an item with `withdrawn_at`.

**Important distinction:** withdrawal is not deletion. It removes public availability while preserving the item, custody and audit history.

### D. Claimant discovers and claims a found item

- `GET /api/items/search` and `GET /api/items/:id/public` return the public-safe item projection.
- The public projection suppresses the original image and private description for sensitive documents.
- Claim submission is authenticated through the customer boundary and rechecks central claimability.
- The claim OTP route first proves the submitted phone matches the claim's registered owner phone, then sends the code to the verified email associated with that owner. Verification transitions only from `pending_verification` to `awaiting_agent_confirmation`.
- Agent viewing confirmation and handover routes check claim state and physical custody. Successful handover creates a reunited social publication request.

**Observed controls:** an OTP or a possible match is not proof of item ownership by itself; the in-person Agent verification remains part of the handover workflow. Public pickup details are behind a phone-ownership check.

### E. Social publication and moderation

- Agent-confirmed found notices and successful-handover reunited notices enter durable per-platform publication records.
- New publication rows begin in `awaiting_admin_approval`; the queueing path does not call provider transports.
- Admin loads a privacy-safe preview and branded graphic. Approval requires the current preview hash, valid stored graphic and a reason; only then does the provider transport run.
- Rejection is reasoned and audited.
- Live edit is supported for Facebook and Telegram; X does not support in-place editing.
- Admin withdrawal and successful claimant handover invoke takedown handling for linked found notices.
- Provider uncertainty is kept separate from normal retry states to avoid duplicate external posts.

**Lost-report publishing:** although the shared post formatter can represent a LOST notice, the current application has no lost-report publishing trigger. This is consistent with the existing privacy boundary that customer lost reports are private and must not be publicly discoverable. Do not add public Lost Report publishing as part of this audit's remediation.

## 3. Findings and recommended remediation

### F-01 — Withdrawn Found Item state is missing from the Admin-safe DTO
**Severity:** High  
**Evidence:**
- `src/components/AdminView.tsx` checks `item.withdrawn_at` to show “Removed from public listings” instead of the withdrawal action (around line 4907).
- `src/services/adminSafeViews.ts`, `toAdminSafeItemView()`, does not include `withdrawn_at`, `withdrawn_by` or a safe withdrawal timestamp/reason field.
- `GET /api/admin/dashboard` maps all items through that DTO.
- `src/__tests__/adminItemWithdrawal.test.ts` verifies the database withdrawal and public exclusion, but does not pin the Admin DTO/UI field contract.

**Impact:** after a successful withdrawal, the Admin card cannot reliably render its withdrawn badge and can continue offering “Remove from public listings”; a repeat action then receives a server-side 409. The item also remains in the all-items Admin result set, as intended for history, but its withdrawal state is not represented to the UI.

**Remediation:** add only safe withdrawal metadata to the Admin item DTO; display a clear withdrawn badge and reason/time where appropriate; add a dedicated “Removed” filter or archive grouping; add a regression test proving the DTO field and UI branch agree. Do not expose withdrawal metadata in public/Agent/customer DTOs.

### F-02 — No safe archive workflow for test/duplicate Found Items or Lost Reports
**Severity:** High  
**Evidence:**
- Found Items has edit and public-listing withdrawal, but no item-delete/archive endpoint or action.
- Lost Reports has limited correction, classification and active/unmatched withdrawal. `src/routes/adminLostReports.ts` explicitly has no delete or general status-transition endpoint.
- `src/__tests__/adminItemWithdrawal.test.ts` explicitly asserts that withdrawal does not call database deletion and preserves history.
- Lost Report withdrawal changes an active report to `cancelled`; the report row remains available to the owner and Admin.

**Impact:** test and duplicate records can be removed from public discovery or active matching, but cannot be cleanly hidden from the operational dashboard while retaining the required audit record. The current Lost Reports table also has no keyword search and no explicit active/withdrawn filter, making cleanup harder as the dataset grows.

**Remediation:** implement a reversible, reasoned **Archive from operational views** action, not a hard DELETE. Keep the record and immutable history. Require a current Admin session, explicit confirmation, actor and reason; use transactional compare-and-swap; refuse records with claims, disputes, handover/custody or legal holds. For Lost Reports, initially allow only active, unmatched records. Add archived/active filters and keyword search. Preserve owner access and privacy for archived Lost Reports unless a separately approved retention policy says otherwise. No bulk delete.

### F-03 — Uncertain social edit/takedown outcomes cannot be reconciled in the Admin UI
**Severity:** High  
**Evidence:**
- `src/components/admin/social/SocialPublicationMonitor.tsx` renders explanatory text for `edit_unknown` and `takedown_unknown`; neither branch offers a reconciliation action.
- `POST /api/admin/social/:id/takedown` records `takedown_unknown` on an unknown provider response and instructs the Admin to check the platform before retrying.
- The current Admin social routes provide approval, rejection, edit, takedown and retry, but no dedicated reconciliation transition for an uncertain edit/takedown.

**Impact:** an Admin can inspect the external platform manually, but cannot record the confirmed result back into the publication lifecycle through the product. The publication can remain stuck in an uncertain state and is difficult to operate safely at scale.

**Remediation:** add an explicit, reasoned and audited reconciliation action with controlled outcomes (for example, confirmed still live, confirmed removed, or confirmed edit applied/not applied). Require the Admin to record the external verification basis. Do not automatically replay an uncertain provider action. Define allowed state transitions and concurrency checks in the database before exposing the UI action.

### F-04 — Social publication monitor is limited to the latest 50 rows
**Severity:** Medium  
**Evidence:**
- `SocialPublicationMonitor.tsx` always requests `/api/admin/social-publications?limit=50`.
- The API accepts a bounded limit but the component exposes no pagination, search or status/platform filter.

**Impact:** older publications can fall outside the visible window, making it harder to locate a specific item, inspect its post lifecycle or complete a takedown reconciliation.

**Remediation:** add bounded server-side pagination (stable cursor or limit/offset with deterministic ordering), item-reference search, platform/status filters and clear empty/loading/error states. Keep provider IDs and raw provider errors out of the response.

### F-05 — Lost Reports operational triage has limited discovery controls
**Severity:** Medium  
**Evidence:**
- `LostReportsAdministration.tsx` offers county and unclassified-only filters plus bounded pagination.
- `adminLostReportsApi.ts` does not send a keyword search parameter; the route has no corresponding validated search contract.
- The table presents active-row correction, classification and withdrawal controls, while non-active rows show “No action”.

**Impact:** administrators cannot quickly locate a known test report/reference or isolate withdrawn/cancelled rows through a dedicated filter.

**Remediation:** add strict, bounded search by public report reference and safe item name; add status/active/withdrawn filters. Do not search private descriptions, document hashes, contact details or other protected fields.

## 4. Security and privacy controls to preserve

- Never hard-delete claim, payment, custody, dispute, handover or audit evidence as a routine Admin cleanup action.
- Keep Lost Reports private; no anonymous Lost Report list, search endpoint or social publishing.
- Keep Finder phone/email, customer identity, document hashes, OCR identity, precise coordinates and private notes out of public DTOs.
- Sensitive-document public item views must continue returning no original photo/private description. Social previews must use the dedicated blurred preview or neutral placeholder, never the original document photo.
- Keep the Finder → Agent → Admin and claimant ownership checks server-enforced; UI controls are not authorization.
- Keep new social posts unsent until an Admin explicitly approves the exact current preview/graphic.
- Never automatically retry an uncertain provider edit/takedown or risk duplicate external publication.
- No payout, settlement, refund, payment provider, production migration or deployment action belongs in this remediation batch.

## 5. Test and acceptance coverage reviewed

Existing relevant regression suites include:
- `src/__tests__/adminItemWithdrawal.test.ts`
- `src/__tests__/adminLostReportsEndpoints.test.ts`
- `src/__tests__/adminLostReportsUi.test.ts`
- `src/__tests__/socialPublicationMonitor.test.ts`
- `src/services/__tests__/adminSafeItemView.test.ts`
- `src/services/__tests__/socialApprovalGate.test.ts`
- `src/services/__tests__/socialPublicationEligibility.test.ts`
- `src/__tests__/lostReportRoutes.test.ts`
- `src/__tests__/lostReportMatchesRoutes.test.ts`
- `src/__tests__/lostReportEmailNotification.test.ts`

This was a source-level audit only. Tests were inspected but **not executed** during this audit. PR #64's exact-head CI passed before this audit; that CI result is not acceptance evidence for any remediation listed here.

## 6. Recommended implementation sequence

1. **Batch A — Found Items state correctness:** fix the missing withdrawal metadata in the Admin-safe DTO, add withdrawn filter/badge, and test the successful withdrawal → dashboard refresh → public exclusion contract.
2. **Batch B — Safe cleanup/archive:** add reversible archive for eligible test/duplicate Found Items and active unmatched Lost Reports; add reason capture, protected-case refusal, search and status filters. Retain audit and owner access.
3. **Batch C — Social reconciliation and history navigation:** add audited reconciliation for uncertain provider outcomes and bounded pagination/search/filter for social publications.
4. **Batch D — Full regression:** exercise Finder submission, assignment/manual queue, Agent verification/drop-off, Admin edit/withdraw/archive, public discovery/claim, OTP email verification, Agent handover, social approval/rejection/edit/takedown/reconciliation. Run focused tests, full Vitest, TypeScript, build, Chromium keyboard/focus, responsive/route audit and secret scanning on the exact PR head.

**Release gate:** source implementation, exact-head CI, independent product/security acceptance and production readiness remain separate. No production deployment or migration is authorised by this audit.
