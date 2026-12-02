# Admin Dashboard — page-to-backend contract matrix

**Programme:** [Admin Dashboard Total Redesign](./admin-dashboard-total-redesign-roadmap.md)  
**Inspected base:** `main` at `2803cd0c8b830adf1b87a4329c47eae979c0421b`  
**Feature branch:** `feat/admin-dashboard-page-redesign`  
**Purpose:** Prevent visual work from hiding or breaking a real operational capability. This matrix is an audit baseline; each row must be rechecked against the final branch head before acceptance.

## Global shell and controls

| Surface | Frontend owner | Backend contract | Guardrail |
|---|---|---|---|
| Admin sign-in / 2FA challenge | `AdminView.tsx` | `POST /api/auth/admin-login`, `POST /api/auth/admin-login/verify-2fa` | Password + TOTP flow remains the authentication gate. |
| Current administrator session | `AdminView.tsx`, `adminSession.ts` | Authenticated admin session and revocation flow | Never render bearer token or fabricate name/email/avatar/last-login. |
| Global dashboard refresh | `AdminTopBar`, `AdminView.tsx` | `GET /api/admin/dashboard` | One refresh owner; preserve request coalescing, sequence guards and truthful stale data. |
| Emergency pause controls | `AdminView.tsx` | `GET /api/admin/settings/pause-status`, `POST /api/admin/settings/pause` | Existing scopes: reports, claims, payments, payouts, handovers. Do not move into a hidden settings-only page. |
| Social publishing pause and monitor | `AdminView.tsx`, `SocialPublicationMonitor.tsx` | `POST /api/admin/settings/social-publishing-pause`, `GET /api/admin/social-publications`, `POST /api/admin/social/:id/retry` | Preserve global pause visibility; retries remain server-authorized and fail closed. |
| Navigation | `adminNavRegistry.ts`, `AdminSidebar.tsx`, `MobileDrawer.tsx` | No new endpoint | Exactly 16 wired sections; preserve keyboard/focus/drawer behaviour. |

## Sixteen page contracts

| Page / section ID | Frontend surface | Existing backend support | Audit constraints |
|---|---|---|---|
| Overview — `stats` | `OverviewStatusStrip`, `OverviewDashboardHeader`, `OverviewAttentionZone`, `OverviewMoneyZone`, `OverviewActivityZone` | `GET /api/admin/dashboard` | Metrics must be server-reported and validated; unknown is not zero; money-in-flight and terminal totals stay separate. |
| Claims — `claims` | `ClaimsAdministration`, `ClaimsFilters`, `ClaimsTable`, `ClaimDetailPanel`, `ClaimPagination` | `GET /api/admin/claims`, `GET /api/admin/claims/:claimId` | Permission-guarded safe DTOs; bounded server pagination; no invented total; preserve privacy and settlement hand-off. |
| Ledger — `ledger` | `AdminView.tsx`, settlement components and readiness helpers | `GET /api/admin/claims/:id/settlement-readiness`; `POST /api/admin/claims/:id/settlement/approve`; `POST /api/admin/claims/:id/settlement/initiate`; `POST /api/admin/claims/:id/settlement/approve-and-pay`; legacy release route retained | Approval and initiation remain separate deliberate actions; preserve permission gates, readiness, password re-authentication, reason/audit and provider-result truthfulness. |
| Disputes & Refunds — `disputes` | `AdminView.tsx` dispute and refund reconciliation panels | `GET /api/admin/disputes/:disputeId/evidence`; `POST /api/admin/disputes/resolve`; `GET /api/admin/refund-reconciliation`; `POST /api/admin/refund-reconciliation/:claimId/finalize`; `POST /api/admin/refund-reconciliation/:claimId/revert` | Unknown provider refund outcomes must not be retried automatically; failed reads must not be represented as empty; actions remain explicit and audited. |
| Payout Integrity — `payouts` | `PayoutIntegrityHubsTable`, `AgentPayoutDestinationChangesPanel`, `PayoutReconciliationPanel` | `GET /api/admin/payout-reconciliation`; destination-change list/detail/attest/approve/reject routes in payout settings service; dashboard payload for hub verdicts | Hub eligibility is not proof of funds; do not invent wallet availability; destination-change actions preserve re-authentication and audit. Existing payout-repair routes are not exposed as an unapproved shortcut. |
| Payment Webhooks — `webhook_deliveries` | `AdminWebhookDeliveriesPanel` | `GET /api/admin/webhook-deliveries` | Diagnostics are read-only; no replay, retry or payment mutation control. |
| Agents Hub — `agents` | `AdminView.tsx`, `agentDirectory.ts` | Dashboard-backed directory; `POST /api/admin/agents/:id/approve`; `POST /api/admin/agents/:id/location`; `POST /api/admin/agents/:id/geography`; `GET /api/admin/agents/:id/documents`; `POST /api/admin/agents/:id/suspend`; `POST /api/admin/agents/:id/warn`; agent stranded-item read/release endpoints | Preserve verification, geography, assignment and payout eligibility. Coordinates must accept valid zero values; never leak private documents or sensitive payout data. |
| Found Items — `found_items` | `AdminView.tsx` | Dashboard-backed item list; `POST /api/admin/items/:id/review`; `POST /api/admin/items/:id/reject`; `POST /api/admin/items/:id/flag-stolen`; `POST /api/admin/items/:id/legal-hold`; `POST /api/admin/items/:id/clear-hold` | Preserve custody, Agent verification, category provenance, reason capture and private identity boundaries. |
| Stranded Items — `stranded_items` | `StrandedItemsQueueSection`, `StrandedItemsQueueTable` | `GET /api/admin/stranded-items`; `POST /api/admin/items/:id/unassign` | Server decides releasability; one-item-at-a-time audited unassignment with reason; never release an item already physically received. |
| Lost Reports — `lost_reports` | `LostReportsAdministration` | `GET /api/admin/lost-reports`; `PATCH /api/admin/lost-reports/:id/classify`; public category read `GET /api/categories` | Read-only report visibility except the explicit classification operation; preserve claimant privacy, pagination and truthful match context. |
| Manual Review — `review` | `AdminView.tsx` | Dashboard-backed queue; `POST /api/admin/items/:id/review`; item reject/hold/stolen routes | Keep human review authoritative; reason validation; do not overwrite Agent-verified category or expose raw OCR identity. |
| Notification Outbox — `notifications` | `NotificationOutboxPanel`, `NotificationOutboxTable` | `GET /api/admin/notifications`; `POST /api/admin/notifications/:id/retry` | Retry only a server-marked retryable row after confirmation; a notification retry never replays payment/claim/handover. |
| Categories & Fees — `categories` | `AdminView.tsx` category editor and proposal review | `GET /api/admin/categories` (Admin only); `POST /api/admin/categories` (Admin or privileged platform Owner); `PUT /api/admin/categories/:id`, `PUT /api/admin/categories/:id/active`, `DELETE /api/admin/categories/:id` (Admin only); `GET /api/admin/category-proposals` and `POST /api/admin/category-proposals/:id/decision` (Admin or privileged platform Owner, requiring username + tokenVersion claims) | The category routes have an explicit role split that differs from the general Admin-only route pattern. Do not flatten or widen it during redesign. Fee preview uses shared fee engine; proposals are not authoritative until human approval; preserve verified-category provenance and fee locking. |
| Payment Strikes — `strikes` | `AdminView.tsx` | `GET /api/admin/payment-strikes`; `POST /api/admin/payment-strikes/:phone/clear` | These are claimant payment-failure strikes, not agent strikes; preserve restrictions and audit. |
| Account Security — `security` | `AdminView.tsx`, `AdministratorManagementPanel` | `POST /api/auth/admin-2fa/setup`; `POST /api/auth/admin-2fa/confirm`; `POST /api/auth/admin-2fa/disable`; `POST /api/admin/provision-admin` | Preserve current-admin session validation, 2FA, one-time provisioning and credential secrecy. |
| Audit Log — `audit` | `AuditLogPanel`, `AuditLogWindowTable` | `GET /api/admin/audit-logs` via `adminAuditLogApi.ts` | Bounded read-only window; action filter validation; no edit/delete; failed read is not an empty log. |

## Confirmed navigation/link audit findings

- All 16 registry destinations have a corresponding mounted `activeTab` renderer in `AdminView.tsx`.
- The settlement-refusal link `#settlement-row-<claimId>` has a matching settlement row ID generated from the same claim ID; it is not an orphan anchor.
- Agent map links point to Google Maps search URLs and open in a new tab with `rel="noopener noreferrer"`.
- A real coordinate display defect was found: `agent.latitude && agent.longitude` treated numeric zero as missing. It is repaired through `hasUsableCoordinates` in `src/components/admin/agents/agentDirectory.ts`, with tests for zero, malformed, missing and out-of-range values.
- No dead internal navigation destination was found in the first inventory. Each actual control still needs browser interaction acceptance on the final redesign.

## Known policy / feature gaps (not to be silently invented)

- **Agent application rejection is absent:** the Agent Hub exposes approval, suspension and warning; the backend has approve/suspend/warn but no reject endpoint or rejected agent status. The existing approve operation intentionally re-activates a suspended agent. A true rejection workflow needs an explicit decision about terminal status, appeal/re-application, data retention and applicant notification. Do not repurpose suspension or invent a rejection transition.
- **Account/session administration scope:** the current Security page contains the signed-in administrator's 2FA setup/re-enrol/disable flow and one-time additional-admin provisioning. No admin directory or cross-account session-revocation UI/endpoint was found in the inspected routes. Whether these belong in this dashboard needs an explicit security/product policy decision; do not invent account enumeration or revocation powers.

- **Category route role split:** verified in source: category-proposal list/decision and category creation accept Admin or a privileged platform Owner identity with username/tokenVersion claims; category list, edit, active-state and delete remain Admin-only. The dashboard sign-in/visibility relationship for Owner still needs a deliberate role-matrix audit. Do not silently normalize these route guards.

1. **Owner-only verified-category correction:** not implemented as a dedicated endpoint/screen in the current source. Existing Admin review must not overwrite Agent-verified category. Any future correction requires a separately approved Owner policy, mandatory reason/audit, safe fee relock and explicit treatment of existing claims/payments.
2. **Owner/Admin role discrepancy:** current server checks are Admin-only. No privilege elevation or role migration is part of this redesign.
3. **Payout repair routes:** backend proposal/confirmation routes exist but are not a normal operator shortcut in the current Payout Integrity page. Do not surface them without a separately approved workflow and permission review.

## Verification checklist

- [ ] Every frontend page reads only its intended client service / endpoint contract.
- [ ] Every write maps to a real backend route and has matching UI validation, confirmation, in-flight and outcome feedback.
- [ ] Every backend route keeps authentication, current-admin-session, role and named permission checks where applicable.
- [ ] Every displayed field is present in the safe DTO/read model and appropriate to that role.
- [ ] Every link resolves to a real section, row anchor or external destination.
- [ ] No button is inert or decorative; no mutation is accidentally exposed by a read-only panel.
- [ ] Loading, stale, error, empty, filtered-empty, retry and success states remain truthful.
- [ ] Mobile layouts preserve content, accessible table scrolling, keyboard focus and touch interaction.
- [ ] Exact-head CI and independent acceptance are recorded in the main roadmap.


## Overview page detailed audit — first phase 2 pass

- Verified the Overview uses one `GET /api/admin/dashboard` request owned by `AdminView.tsx`; page-zone components remain presentation-only and navigate through callbacks into the existing 16-section registry.
- Verified refresh behaviour retains request coalescing, monotonic request sequencing, stale-data preservation after failed refresh, and explicit retry via the shared top bar.
- Verified required metric fields are validated before a dashboard response is rendered; absent optional metrics remain unknown/em dash, while present corrupt values fail the refresh. No client-side zero defaults were introduced.
- Traced the major financial values to server-side aggregates: escrow-held fee sum and claim count are separate; total revenue includes completed platform-fee ledger rows; money-in-flight states are separate; unresolved payouts are not presented as safe to retry; payout-ineligible hub count uses the same eligibility resolver as settlement execution.
- Confirmed the attention cards route to existing Agents, Ledger, Manual Review, Disputes and Payout Integrity sections; the activity zone opens Ledger. The queue cards do not perform mutations.
- **UI defect repaired:** six peer terminal finance metrics were laid out in five desktop columns, leaving one isolated card. Changed to one/two/three columns at phone/small/desktop breakpoints; Money-in-Flight now follows the same mobile-safe progression. Added accessible labels for the two financial groups.
- **Not yet accepted:** browser visual review of all Overview states, API failure/stale-state interactions, keyboard navigation through all shortcut buttons, and independent validation against real dashboard data.


## Agents Hub detailed audit — first interaction/accessibility pass

- **Defect found:** the entire Agent card header was exposed as a `role="button"` and keyboard-operable disclosure container while also containing the real nested “View Details” button. This creates nested interactive semantics and duplicate focus/activation paths.
- **Repair:** removed button semantics and click/keyboard handling from the non-interactive card container. The existing visible “View Details / Hide Details” control is now the sole disclosure button and exposes `aria-expanded`; the expanded content remains conditionally rendered. Existing data fetches, state transitions, agent actions, service geography controls and permission boundaries are unchanged.
- Added dedicated Agent card/header/details/action styling hooks and mobile action sizing.
- **Still under audit:** agent application data, document evidence fetch, location/geography editing, stranded-item read/release, warning/suspension/approval actions, payout eligibility context, all action error/success/loading states and the missing rejection lifecycle.


### Regression repair — existing role-button count assertions
- PR #58 workflow #759 passed TypeScript but the full test suite exposed three older source-contract tests that counted the Agent disclosure wrapper as one of five `role="button"` containers. After the accessibility repair that wrapper is a native `<div>` and the existing visible disclosure is a native `<button>`, so the correct remaining count is four (three photo openers plus the claimant evidence card).
- Updated only those three stale count expectations and their comments; retained the focused new regression assertion that the Agent container is not exposed as a nested role=button. No product behavior or accessibility requirement was weakened.
- Run #759 failed with 3 test files / 3 tests failing, 403 test files passing, 7,017 tests passing and 10 skipped. Build/browser/secret steps were skipped because tests failed. The count correction is committed; a new exact-head run is required before acceptance.


## Phase 3 — Agents Hub, Lost Reports and Stranded Items combined operational audit

### Agents Hub — frontend, backend and privacy trace
- Directory rows originate from the authenticated Admin dashboard read and are mapped through the explicit safe Agent DTO. Vetting-photo URLs are intentionally excluded from the bulk payload.
- Search/status filters are local-only. The shared helper covers business name, contact phone/email, till/paybill, address and Agent ID; status options map to the existing pending/active/suspended states.
- On-demand vetting evidence uses `GET /api/admin/agents/:id/documents`, protected by JWT authentication, current-admin-session validation and the explicit Admin role check. Private object keys are converted to signed URLs; raw keys and unsigned fallback URLs are not returned.
- Approval, suspension, warning, GPS correction and service-geography correction remain separate explicit actions. Inspected mutation routes retain current-admin-session and Admin role checks. GPS/geography writes trigger the existing pending-item matcher after the write; suspension reports stranded work but does not release it.
- **Defect repaired:** the document-request cleanup effect returned early while an Agent row was expanded, so it did not register an unmount cleanup. It now always returns cleanup that aborts the request, clears the controller reference and increments the request sequence. Row changes, collapse and console unmount are covered without changing the endpoint or DTO.
- **Not added:** application rejection/status/notification lifecycle, Owner-only category correction, or role-policy changes.

### Lost Reports — read and classification contract
- Read client: `src/services/adminLostReportsApi.ts`; component: `LostReportsAdministration.tsx`; server route: `src/routes/adminLostReports.ts`.
- List read is bounded and newest-first; pagination and canonical county/unclassified filters are server-validated and composed into the same page query. Possible-match counts are computed only for active, classified reports using the shared claimability policy.
- Classification/unclassification are separate explicit PATCH actions; the client read service remains GET-only. The route validates a live category, preserves the Admin session/role boundary and records the existing audit trail.
- **Defect repaired:** on list-read failure the component cleared rows and rendered the successful zero-row empty state. It now renders an explicit unavailable state and suppresses the empty-result claim until a successful response arrives.

### Stranded Items — read and release contract
- Component: `StrandedItemsQueueSection.tsx` and pure table `StrandedItemsQueueTable.tsx`; client: `adminStrandedItemsApi.ts`; classification authority: `services/strandedItemsQueue.ts`.
- The GET response is schema-checked. A malformed rows envelope is rejected rather than interpreted as an empty queue; unreadable rows and totals/rows contradictions are surfaced as incomplete/attention states.
- Re-reads retain the last successful queue and warn when it may be stale. Server-provided releasability and custody verdicts are not recomputed in the browser.
- The sole write is one item at a time through the existing audited `POST /api/admin/items/:id/unassign` primitive. The UI requires confirmation and a policy-valid reason, blocks duplicate submissions, and always re-reads afterward. It cannot bulk-release, select a replacement hub or claim physical custody changed.
- No additional backend endpoint, schema migration, permission or financial action was introduced.

### Verification status
- Focused regression tests added for Agent evidence-request cleanup and Lost Reports failed-read/empty-state distinction.
- Exact PR #59 head CI run #46921136693 passed lint/typecheck, full tests, production build, browser keyboard/focus acceptance, responsive/route acceptance, evidence upload and secret scan. Independent product/security and real-data acceptance remain separate gates.


## Claims, Disputes & Ledger audit — 2026-12-02

### Claims trace

| Layer | Implementation | Contract / guard |
|---|---|---|
| Navigation | `adminNavRegistry.ts` → `claims` | Finance & Payments destination |
| UI | `ClaimsAdministration.tsx`, `ClaimsFilters.tsx`, `ClaimsTable.tsx`, `ClaimDetailPanel.tsx`, `ClaimPagination.tsx`, `ClaimPaymentState.tsx` | Separate list/detail loading and error state; truthful empty vs failed read; abort + sequence protection; settlement hand-off waits for loaded queue |
| Client | `adminClaimsApi.ts`, `adminClaimsApiTypes.ts`, `adminClaimsApiErrors.ts` | Validated query serialization, typed safe response handling, explicit abort/error mapping |
| Server | `routes/adminClaims.ts` | JWT + current Admin session + `claims.read` / `claims.detail` permission + Admin role; bounded strict filters/pagination |
| Data/privacy | `db.listAdminClaims`, `db.getAdminClaimDetail`, `adminSafeViews.ts` | Safe list/detail projections; no raw claimant security answers or identity-proof storage keys in list DTO |
| Tests | `adminClaimsEndpoints.test.ts`, `adminClaimsReadModel.test.ts`, `adminClaimsApi.test.ts`, `claimsAdminUiBoundary.test.ts`, Claims presentation tests | Existing endpoint, DTO, UI-boundary and presentation regression coverage |

### Disputes & Refunds trace

| Layer | Implementation | Contract / guard |
|---|---|---|
| Navigation | `adminNavRegistry.ts` → `disputes` | Finance & Payments destination |
| UI | Dispute claimant/evidence panels and resolution flow in `AdminView.tsx`; refund reconciliation panel and shared confirmation modal | Evidence fetched on demand; loading/error/empty states; final decision confirmation; refund finalize/revert confirmation and per-row processing |
| Server | `routes/adminDisputes.ts` | JWT + live Admin session + explicit inline Admin-role check (legacy pattern; unlike Claims, no named permission middleware) |
| Resolution | `db.resolveDispute` then provider refund initiation outside transaction | Transactional winner/loser decision; paid loser enters `refunding`; unknown provider outcome stays locked and is audited; no automatic retry or false completion notice |
| Reconciliation | Existing refund-reconciliation GET/finalize/revert handlers in `server.ts` | Operator must establish provider outcome before finalize/revert; no automated replay |
| Tests | dispute workflow, `refundOutcome`, `refundSimulationGate`, `refundLogSafety`, Admin refund reconciliation state tests | Preserve concurrency, unknown-outcome and no-double-refund safeguards |

### Ledger / Finance trace

| Layer | Implementation | Contract / guard |
|---|---|---|
| Navigation | `adminNavRegistry.ts` → `ledger` | Finance & Payments destination |
| UI | Settlement rows/readiness/approval/payout controls in `AdminView.tsx`; `SettlementApprovalSummary`, `SettlementPayoutConfirmation`, `SettlementApproveAndPayConfirmation`, `SettlementReadinessChecklist`, `SettlementRecipientPreview` | Approval and payout initiation are separate; combined action remains explicit; password re-verification; persisted approved amounts/legs displayed as recorded |
| Readiness | `settlementReadiness.ts`, `GET /api/admin/claims/:id/settlement-readiness` | Fail-closed; failed refresh clears prior ready result; server remains final authority |
| Mutations | `POST /api/admin/claims/:id/settlement/approve`, `.../initiate`, `.../approve-and-pay`; legacy release retained | Existing Admin permissions, reason/audit, readiness, password re-authentication and idempotency checks; no action executed during audit |
| Reconciliation | `PayoutReconciliationPanel`, `PayoutReconciliationTable`, `adminPayoutReconciliationApi.ts` | Diagnostic read; no automatic retry or provider replay |

### Audit notes

- Claims routes have named read/detail permission guards; Disputes retains its existing explicit inline Admin-role guard. This is documented as a contract difference, not changed without a separate authorization-policy decision.
- Claims/Disputes/Ledger runtime behaviour was not changed in this documentation slice.
- No confirmed runtime defect is recorded yet. Mobile/browser acceptance, representative-data validation and a deeper refund reconciliation concurrency/authorization test review remain pending.


## Admin item withdrawal and social content redesign — 2026-12-02

### Found item listing removal

| Layer | Implementation | Contract / guard |
|---|---|---|
| UI | Found Items cards in `AdminView.tsx` | Existing review/edit workflow now exposed on every card; required withdrawal reason modal; per-item in-flight guard; refresh after confirmed server response |
| Route | `POST /api/admin/items/:id/withdraw` in `server.ts` | JWT + live Admin session + explicit Admin role; reason 5–500 chars |
| Data | `db.adminWithdrawFoundItem` in `database.ts` | Transaction; existing withdrawal audit fields; audit row commits with withdrawal; no hard delete or custody/status rewrite |
| Public eligibility | `getItemsByStatus` and central `canCreateClaim` | Withdrawn rows excluded from public status listings and claim creation |
| Protected states | DB transaction | Refuses claimed, suspected-stolen, legal-hold, any claim history and unresolved disputes; accepted custody remains in place |
| Social | `SocialService.broadcastVerifiedItem`, `retryFoundNoticePost` | Blocks new found notices and manual retry after withdrawal; does not yet remotely remove a post already live at a provider |

### Lost report withdrawal

| Layer | Implementation | Contract / guard |
|---|---|---|
| UI | `LostReportsAdministration.tsx` / `WithdrawLostReportControl` | Reason modal; success/error feedback; list refresh |
| Route | `POST /api/admin/lost-reports/:id/withdraw` in `routes/adminLostReports.ts` | JWT + live Admin session + explicit Admin role; reason 5–500 chars |
| Data | `db.adminWithdrawLostReport` | Transaction sets `status='cancelled'` and existing withdrawal actor/time/reason; audit record in same transaction |
| Edit | `PATCH /api/admin/lost-reports/:id/edit`, `db.adminEditLostReport` | Active reports only; item name and coarse area/landmark only; shared safe reason policy; transaction + audit; no customer identity, document hash, private description or status edits |
| Lifecycle | Active reports only | `match_review`, resolved, cancelled and lapsed reports are refused; report history remains stored |

### Social copy and state lifecycle

- Social sensitivity is now resolved from the Agent-verified category when available, rather than OR-ing the historical item boolean (which defaults to true). This fixes ordinary categories being labelled as documents due to a stale item-level flag.
- Canonical post facts now include a non-sensitive item name plus category; sensitive-document names are omitted and category/document type is used instead.
- Facebook and Telegram show the item name/category and privacy-safe verified clues. X uses the same facts within 280 characters and preserves the secure link.
- Reunited notice uses `verified_found_area`, not raw Finder location text, and names non-sensitive items by item name/category.
- Current claimed/returned behavior is a **new closure notice**, not an edit of the original provider post. The closure copy includes non-sensitive item name/category and uses only the generalized verified area. Provider post IDs and remote edit/delete are still an open implementation gap.
- Lost-report social publishing remains disabled until explicit owner publicity consent and revocation are implemented.
