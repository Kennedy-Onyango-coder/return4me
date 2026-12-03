# Admin Dashboard Total Redesign Roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base branch:** `main`  
**Base commit:** `6c88ebade69a57015ca3b944d84f6f6d40578dc0`  
**Feature branch:** `feat/admin-dashboard-total-redesign`  
**Scope:** Complete new template and page-by-page redesign of the authenticated Admin Console, from Overview through Audit Log.  
**Release status:** In progress. Source implementation, CI acceptance, independent product/security acceptance and production readiness are separate gates.

## Non-negotiable implementation rules

1. Redesign every destination in the existing navigation registry; do not silently omit, rename, or invent a page.
2. Preserve all existing working functionality, data fields, API contracts, filters, pagination, action semantics, loading/error/stale/empty states and audit attribution.
3. Audit each page end-to-end: sidebar destination → page UI → client request/service → server route → permission/session guard → persistence/read model → response DTO → UI feedback.
4. Fix broken links, dead buttons, missing UI affordances, missing backend support, misleading empty states and incomplete responsive/accessibility behaviour where evidence confirms a defect.
5. Add backend routes or schema changes only when a real functional gap is established. Reuse existing services and policy checks; never invent placeholder data or weaken authorization.
6. Preserve the current Admin-only authorization boundary pending a separately approved Owner/Admin role-policy reconciliation. Do not elevate Owner or change role checks as part of a visual redesign.
7. Preserve financial controls: no implicit payout, settlement, refund, provider replay, payment mutation, or financial permission expansion.
8. Preserve security controls: current-admin session checks, 2FA, provisioning constraints, session revocation, reason capture, audit logging and least-privilege DTOs.
9. No customer-facing AI labels, AI badges, robot imagery, AI-styled UI, escrow claims, or new Swahili UI. Preserve the original Return4me logo, forest-green/amber/cream brand palette and Plus Jakarta Sans / JetBrains Mono typography. Maintain the 12px minimum text floor.
10. No production deployment, production migration, live provider action, money movement, live social publishing or legacy-data scrub is included or implied.

## Baseline inspection — 2026-12-02

- Confirmed repository and default branch: `Kennedy-Onyango-coder/return4me`, `main`.
- Confirmed exact base HEAD: `6c88ebade69a57015ca3b944d84f6f6d40578dc0` (merge of PR #56).
- Created feature branch `feat/admin-dashboard-total-redesign` from that exact commit.
- Existing navigation registry contains **16 destinations** across Overview, Finance & Payments, Recovery Operations, Platform Settings and Security & Access.
- Existing `src/components/AdminView.tsx` is approximately **430 KB** and remains the integration owner for session/token state, request lifecycles, permissions and many page renderers. It must be decomposed incrementally behind regression contracts; a blind rewrite would risk losing financial/security workflows.
- Existing reusable Admin modules include Claims, Lost Reports, Payout Integrity, Payment Webhooks, Notification Outbox, Account Security, Audit Log, Stranded Items, Social Publication Monitor, Overview zones, shared table frame and desktop/mobile navigation shells.
- Existing roadmap `docs/admin-console-unified-redesign-roadmap.md` documents earlier partial work and outstanding table/state consistency tasks. This programme supersedes its unfinished visual scope but preserves all its security and financial constraints.
- Confirmed pre-existing policy discrepancy: current endpoint guards explicitly require role `admin`; prior product discussions describe Owner as final authority. This redesign will not resolve that discrepancy by silently widening access.

## Target design direction

A distinct, premium operational workspace rather than a generic dashboard template:
- Persistent forest-green navigation rail with clearly grouped destinations, active-page indicator, collapse support and accessible mobile drawer.
- Warm neutral workspace canvas, crisp white content surfaces, restrained amber for attention, semantic status colours, clear typography and strong information hierarchy.
- Consistent page header, breadcrumbs/context, action placement, filters, data-density rules, table frame, detail surfaces and feedback patterns.
- Overview is an operational command centre: verified live metrics, priority queues, recovery activity and carefully separated financial facts; never fabricate missing figures.
- Each page is designed around its real operator task and existing data, not forced into one generic card/table layout.
- Responsive behaviour is designed for low-cost Android and narrow screens; dense tables retain every column through accessible horizontal scrolling rather than hiding data.
- Keyboard navigation, visible focus, reduced motion, semantic landmarks, labels, announcements and touch-target sizing are part of the design contract.

## Complete page inventory and acceptance ledger

Every destination below is mandatory. Status values: **Not started**, **Auditing**, **Implementing**, **Implemented—CI pending**, **CI passed—independent acceptance pending**, **Accepted**.

| # | Navigation destination | Section ID | Primary audit scope | Status |
|---:|---|---|---|---|
| 01 | Overview | `stats` | Dashboard metrics, attention queues, activity, finance truthfulness, refresh/stale states, shortcuts | Implementing — command-centre and zone redesign in progress |
| 02 | Claims | `claims` | Search/filter, pagination, detail, claim lifecycle, settlement hand-off, privacy | Implementing — shared page surface applied; page audit pending |
| 03 | Ledger | `ledger` | Ledger rows, pending settlements, readiness, approval vs payout actions, reconciliation | Implementing — shared page surface applied; page audit pending |
| 04 | Disputes & Refunds | `disputes` | Dispute decisions, refund reconciliation, failure states, reason capture, no accidental retry | Implementing — shared page surface applied; page audit pending |
| 05 | Payout Integrity | `payouts` | Hub eligibility, unresolved payouts, destination-change review, read/write boundaries | Implementing — shared page surface applied; page audit pending |
| 06 | Payment Webhooks | `webhook_deliveries` | Provider callback diagnostics, filters, details, read-only boundary | Implementing — shared page surface applied; page audit pending |
| 07 | Agents Hub | `agents` | Directory, search/status, profile expansion, verification, geography, assignment, payout eligibility | Implementing — shared page surface applied; page audit pending |
| 08 | Found Items | `found_items` | Item queue, custody/verification, detail, review/hold actions, category provenance | Implementing — shared page surface applied; page audit pending |
| 09 | Stranded Items | `stranded_items` | Eligibility explanation, safe unassignment, required reasons, custody locks | Implementing — shared page surface applied; page audit pending |
| 10 | Lost Reports | `lost_reports` | Report lifecycle, matching context, status, claimant privacy and navigation | Implementing — shared page surface applied; page audit pending |
| 11 | Manual Review | `review` | Review queue, safe detail, decisions, reason capture, verified-category protection | Implementing — shared page surface applied; page audit pending |
| 12 | Notification Outbox | `notifications` | Delivery state, truthful read failures, retry eligibility, idempotency and feedback | Implementing — shared page surface applied; page audit pending |
| 13 | Categories & Fees | `categories` | Category governance, fee engine preview, effective state, provenance, approval boundaries | Implementing — shared page surface applied; page audit pending |
| 14 | Payment Strikes | `strikes` | Claimant payment-strike records, restriction context, safe actions and filters | Implementing — shared page surface applied; page audit pending |
| 15 | Account Security | `security` | 2FA enrolment, provisioning, session/access controls, password/credential handling | Implementing — shared page surface applied; page audit pending |
| 16 | Audit Log | `audit` | Bounded audit reads, filters, actor/target attribution, pagination, immutable/read-only semantics | Implementing — shared page surface applied; page audit pending |

## Delivery phases

### Phase 0 — Architecture, baseline and design system
- [x] Inspect repository, exact main HEAD, existing Admin navigation registry and existing roadmap.
- [x] Create the dedicated feature branch from the exact inspected main commit.
- [x] Record all 16 pages and the safety/acceptance contract in this roadmap.
- [ ] Map every section renderer and its service/API/backend dependencies.
- [ ] Map every sidebar and in-page link/action to a real route or intentional state transition.
- [ ] Establish the new shell, design tokens, page frame, page header, feedback patterns and responsive contracts.
- [ ] Add cross-dashboard visual and route regression tests.

### Phase 1 — Overview and shared shell
- [ ] Rebuild the full desktop/tablet/mobile shell and navigation.
- [ ] Rebuild Overview as the first complete page.
- [ ] Verify all existing emergency controls, social-publishing pause state, global refresh, session identity and sign-out remain correctly scoped.
- [ ] Verify metrics never default unknown/missing values to zero and no private or financial data leaks into inappropriate surfaces.

### Phase 2 — Recovery operations
- [ ] Redesign and audit Agents Hub.
- [ ] Redesign and audit Found Items.
- [ ] Redesign and audit Stranded Items.
- [ ] Redesign and audit Lost Reports.
- [ ] Redesign and audit Manual Review.
- [ ] Redesign and audit Notification Outbox.
- [ ] Verify Finder → Agent → Admin → Claimant workflow continuity where Admin actions affect that lifecycle.

### Phase 3 — Finance & Payments
- [ ] Redesign and audit Claims.
- [ ] Redesign and audit Ledger.
- [ ] Redesign and audit Disputes & Refunds.
- [ ] Redesign and audit Payout Integrity.
- [ ] Redesign and audit Payment Webhooks.
- [ ] Verify all money-moving actions retain deliberate confirmation, re-authentication, readiness checks, permission gates and audit reasons.

### Phase 4 — Platform Settings and Security
- [ ] Redesign and audit Categories & Fees.
- [ ] Redesign and audit Payment Strikes.
- [ ] Redesign and audit Account Security.
- [ ] Redesign and audit Audit Log.
- [ ] Confirm all privileged actions remain Admin-gated; Owner policy discrepancy remains unchanged unless separately approved.

### Phase 5 — Integration and acceptance
- [ ] Complete page-by-page route/API/permission/DTO coverage matrix.
- [ ] Fix all verified broken links, inert controls, missing states and backend gaps.
- [ ] Run targeted tests for every changed page and every repaired backend contract.
- [ ] Run exact-head TypeScript/lint, full Vitest suite, production build, browser keyboard/focus, responsive/route audit and secret guard.
- [ ] Inspect browser evidence at phone, tablet, laptop and wide desktop sizes in light and dark themes.
- [ ] Verify no page is missing from navigation, no route is orphaned, no control is decorative/inert, and no table data is hidden on mobile.
- [ ] Record exact CI run, commit, test counts, browser evidence and remaining acceptance gaps.
- [ ] Independent user/product/security acceptance remains separate from source implementation and CI success.

## Page audit record template

For each page, record:
- Existing UI and all reachable controls/links.
- Frontend components and local state ownership.
- Client services, request/response shapes and error handling.
- Backend routes, middleware, role/permission checks and persistence/read models.
- Functional parity: retained, repaired, newly surfaced, intentionally read-only, or blocked.
- Missing/broken controls and the exact source-level repair.
- Loading, stale, error, empty, filtered-empty, success and retry state behaviour.
- Accessibility and responsive evidence.
- Focused regression tests and exact test outcomes.
- Acceptance status and any blocked dependencies.

## Current position

- **Completed:** baseline repository/branch inspection, 16-page navigation inventory, initial constraints and delivery ledger; dedicated feature branch created.
- **Current:** Phase 0 architecture and complete section-to-backend mapping; then Phase 1 shell/Overview implementation.
- **Pending:** all 16 page redesigns, end-to-end audits, targeted regression tests, full CI and independent acceptance.
- **Blocked:** none identified yet. Any newly discovered dependency or policy ambiguity will be recorded before implementation crosses that boundary.

## Verification and local hand-off

Do not claim a check passed unless its exact command/workflow completed successfully on the exact commit being reported. For local Windows verification after changes:

```powershell
git switch feat/admin-dashboard-total-redesign
git pull --ff-only origin feat/admin-dashboard-total-redesign
npm ci
npm run lint
npm test -- --run
npm run build
git rev-parse HEAD
git status --short
```

If the repository scripts differ, inspect `package.json` and use the actual scripts; do not guess. Do not use destructive Git commands or overwrite existing local changes.


## Phase 0/1 implementation record — first shell and page-surface slice

**Branch HEAD at record time:** `b6847ca2311aabe6a089a20ebe2f47b9d1cb5064`.

### Implemented in source
- Added the new scoped Admin workspace design layer in `src/index.css`: forest-green persistent desktop navigation, grouped navigation labels, amber active indicator, warm neutral content canvas, cleaner top bar and page-heading hierarchy, consistent operational surfaces, table header treatment, focus styles, dark-theme adjustments, reduced-motion handling and responsive breakpoints.
- Applied the new workspace/content/page classes in `src/components/AdminView.tsx` while leaving the existing 16 section IDs, event handlers, data bindings, API calls, action confirmation flows and permission/session ownership in place.
- All 16 existing destinations now have explicit page-surface identities: `stats`, `claims`, `ledger`, `disputes`, `payouts`, `webhook_deliveries`, `agents`, `found_items`, `stranded_items`, `lost_reports`, `review`, `notifications`, `categories`, `strikes`, `security`, `audit`.
- Updated `MobileDrawer` with a dedicated styling hook; its existing portal, Escape handling, focus trap/restore, scroll lock, accessible dialog semantics and section-selection callback remain intact.
- Added `src/__tests__/adminDashboardTotalRedesign.test.ts` to assert all 16 page wrappers, new shell classes, mobile drawer accessibility wiring, global emergency controls, sign-out and refresh wiring.

### First backend/route inventory findings
- All 16 destinations are already registered and mounted in `AdminView.tsx`; the redesign does not need a parallel route tree.
- Confirmed existing backend support includes:
  - Overview/global controls: `GET /api/admin/dashboard`, pause-status and pause mutation, social-publication read/retry and publishing-pause mutation.
  - Agents: dashboard-backed directory plus agent approval, location, geography, document, suspension/warning and stranded-item endpoints.
  - Found Items/Manual Review: dashboard-backed item read plus review, reject, stolen-property and legal-hold transitions.
  - Stranded Items: `GET /api/admin/stranded-items`, audited per-item unassign and existing agent-scoped stranded-item reads.
  - Claims: permission-guarded `GET /api/admin/claims` and `GET /api/admin/claims/:claimId`.
  - Disputes/Refunds: admin dispute evidence/resolve and refund-reconciliation read/finalize/revert endpoints.
  - Ledger: dashboard/claim data plus settlement readiness, approval, initiate and approve-and-pay routes with existing permission/re-authentication controls.
  - Categories: category list/create/update/active/delete plus category-proposal list/decision.
  - Payment Strikes: list and clear endpoints.
  - Payout Integrity: reconciliation and payout-destination-change read/attest/approve/reject endpoints.
  - Payment Webhooks: read-only delivery diagnostics endpoint.
  - Notification Outbox: bounded read and guarded single-row retry.
  - Account Security: admin 2FA setup/confirm/disable and controlled additional-admin provisioning.
  - Audit Log: bounded `GET /api/admin/audit-logs` read.
- Existing role/session guards remain in the current server and extracted route modules. No new backend endpoint, schema, migration or role permission was added in this slice.
- Known governance dependency remains: the dedicated Owner-only verified-category correction workflow is not present in the current scope; Admin review must not overwrite Agent-verified category. This redesign will surface the existing state clearly but will not invent or authorize an Owner endpoint.

### Acceptance state
- Source writes completed: AdminView page identities, scoped design CSS, mobile drawer styling hook and focused regression test.
- **Not yet run:** TypeScript/lint, targeted Vitest, full test suite, production build, browser keyboard/focus, responsive/route acceptance, secret guard, rendered visual review and local Windows verification.
- Workflow run for the current branch head has not yet been observed. A successful source commit is not evidence that CI passed.
- Page-by-page functional/backend audit is still in progress; no page is marked accepted yet.

### Next implementation actions
1. Complete the section-by-section frontend → service → backend → permission → DTO map.
2. Inspect each page's actual controls, state transitions, data/error states and internal links; record concrete defects before repairing.
3. Complete the redesigned Overview and global shell details, then continue through all remaining pages in the inventory.
4. Add targeted tests for each repaired page/backend contract and run exact-head CI before requesting review.


## Additional audit evidence and CI failure repair — 2026-12-02

### Page/backend contract inventory
- Added `docs/admin-dashboard-route-contract-matrix.md`, mapping all 16 destinations to their existing frontend components, backend routes and operational/security guardrails.
- Confirmed the settlement-refusal shortcut uses a real matching `settlement-row-<claimId>` target; the anchor is not broken.
- Confirmed the Agent Hub's Google Maps links open external Maps search destinations with `noopener noreferrer`.
- Confirmed the Agent Directory's previous truthiness check hid valid latitude/longitude values containing numeric zero. Replaced it with tested `hasUsableCoordinates` validation; zero, numeric strings and valid coordinate boundaries are accepted, while blank, malformed and out-of-range values are rejected.
- Found an important category role nuance: category proposal list/decision and category creation allow Admin or a privileged platform Owner identity with username/tokenVersion claims; category list, update, active-state and delete remain Admin-only. This role split is documented in the contract matrix and is intentionally unchanged pending a deliberate role/route matrix review.
- The Manual Review UI explicitly states that Agent-verified category corrections require Owner authorization and that a dedicated correction screen is not yet available. This remains a documented governance gap, not a feature to fake in the redesign.

### Exact-head CI failure analysis
- Initial PR #57 workflow [#46908293584](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46908293584), run #742, failed during TypeScript before tests/build/browser checks.
- The sole typecheck failure was in `src/components/admin/agents/agentDirectory.test.ts`: the new coordinate regression cases referenced `filterAdminAgents` and `hasUsableCoordinates`, but a test-import cleanup had removed the module import.
- Restored the import explicitly in commit `1ff6ffb2f5bc49f56391c1438794dd954f27b055`. No production code or authorization was changed to address the failure.
- Subsequent runs #743–#747 were cancelled as newer commits superseded their tested heads; they are not passing evidence.
- Workflow [#46909625493](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46909625493), run #748, was observed pending on the route-matrix commit. A newer source/test commit followed it, so it cannot certify that later head.
- Current acceptance: the import correction is committed, but **no exact latest-head CI pass has yet been recorded**. TypeScript, tests, build, browser audits and secret guard remain pending for the latest branch head.

### Updated implementation state
- **Completed source slices:** dedicated programme roadmap, route-contract matrix, shared Admin shell redesign, page-surface identities on all 16 destinations, mobile drawer styling hook, Overview command-centre and zone styling, Audit Log surface styling, zero-coordinate fix and focused source regression tests.
- **Current:** page-by-page audit and redesign, beginning with Overview and continuing through operational, finance, settings and security pages.
- **Pending:** detailed UI/action/API/permission/DTO audit and repairs for every page; final latest-head CI; browser visual and accessibility acceptance; independent product/security acceptance.


## Merge checkpoint and next approved implementation phase — 2026-12-02

### Phase 0/1 merge evidence
- PR [#57 — Complete Admin Dashboard redesign and workflow audit](https://github.com/Kennedy-Onyango-coder/return4me/pull/57) was marked ready and merged after exact-head CI passed.
- Merged commit: `2803cd0c8b830adf1b87a4329c47eae979c0421b`.
- Tested head: `c67708b676365bc2ecca3d955b5f6461869df54e`.
- Workflow [#757](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46911243792) completed successfully. Its job confirms dependency installation, TypeScript/lint, full Vitest suite, frontend/server production build, browser keyboard/focus acceptance, responsive/route acceptance, browser evidence upload and committed-secret guard all passed.
- No deployment, production database change, role change, migration or live operational action was performed.

### Source completed by the merged phase
- New Admin workspace shell and visual foundation, 16 page-surface identities, responsive mobile drawer styling and preservation of the original Return4me wordmark.
- Initial Overview command-centre and Audit Log surface styling.
- Shared operational page controls/table styling, global pause and social-monitor surface refinement.
- Agent directory coordinate-zero handling fixed and covered by regression tests.
- Manual Review verified-category correction boundary is made visible without introducing an unauthorised correction action.
- The 16-page route/backend contract matrix and initial findings are recorded in `docs/admin-dashboard-route-contract-matrix.md`.

### Accurate completion status
- **Merged and CI-verified:** the initial shell/foundation and selected shared/Overview/Audit Log styling slice only.
- **Not complete:** the requested total redesign of all 16 destinations. The page-surface wrappers and shared styling are not a substitute for page-by-page redesign or functional acceptance.
- **Current phase:** detailed page-by-page redesign and end-to-end audit of every existing Admin destination, from Overview through Audit Log.
- **Pending:** each page's complete UI redesign, control/link audit, frontend-service-backend-DTO-permission trace, missing feature/endpoint diagnosis, safe repairs, focused regression tests and final independent acceptance.

### New working branch
- `feat/admin-dashboard-page-redesign`, created from merged `main` at `2803cd0c8b830adf1b87a4329c47eae979c0421b`.
- Continue on this branch; do not amend or reopen PR #57.
- Preserve all existing functionality, role/session guards, financial controls, privacy boundaries and data contracts unless a separately approved requirement explicitly changes them.

### Next execution sequence
1. **Overview:** inspect and redesign every Overview zone, metric, activity feed, attention queue, finance summary, global control, link, loading/error/stale/empty state and refresh path; trace each displayed figure to its API/read model and verify role boundaries.
2. **Agents:** fully audit application review, directory, verification, geography, service sites and all action flows; do not invent application rejection or lifecycle semantics without an explicit policy decision.
3. Continue in navigation order through Found Items, Stranded Items, Claims, Disputes, Ledger/Finance, Manual Review, Categories & Fees, Payment Strikes, Payout Integrity, Webhook Deliveries, Notification Outbox, Account Security and Audit Log.
4. For each page, update the page audit record template above with exact components, APIs, DTOs, permissions, controls, states, defects, fixes and focused test evidence.
5. Run targeted tests as each page is completed; run exact-head full CI and inspect browser evidence at mobile, tablet, laptop and wide desktop sizes in light and dark themes before requesting the next merge.

### Policy decisions deliberately not assumed
- A true Agent application-rejection state is not present in the current data model (current statuses are pending, active and suspended). It requires an explicit lifecycle/reapplication decision before adding a new status or applicant notification.
- Owner-authorised verified-category correction is not implemented; the current redesign must preserve the guard and clearly expose the limitation, not fabricate an endpoint.
- Existing category route role differences remain as recorded in the route-contract matrix; no privilege broadening is authorised by a visual redesign.


## Phase 2 — Overview detailed redesign and audit (in progress)

### Overview finance workspace
- **Defect found:** the terminal financial position contains six peer metrics, but the old layout used five desktop columns. At wide desktop sizes this produced a visually unbalanced final row containing one isolated card. The Money-in-Flight panel also used a two-column mobile grid that compressed lengthy financial labels and explanations on narrow phones.
- **Repair:** the six terminal metrics now use one column on narrow phones, two on small/tablet widths and a balanced three-column desktop grid; Money-in-Flight uses the same responsive progression. This avoids the orphan metric and protects the reading width of the financial figures and their explanatory copy.
- Added explicit accessible section labels for Financial Position and Money in Flight. No metric definitions, DTO fields, backend aggregation, money semantics, navigation targets or permissions changed.
- Added regression coverage to `src/__tests__/adminDashboardTotalRedesign.test.ts` for the responsive grids and accessible labels.
- **Still under audit:** metric-to-query lineage, queue count semantics, status/staleness/error states, every Overview shortcut, refresh/retry behaviour and browser rendering at phone/tablet/desktop widths. The Overview is not yet marked complete.


### Phase 2 — Agents Hub interaction/accessibility repair (in progress)
- Found and repaired nested interactive semantics in the Agent directory: the row container no longer masquerades as a button around a real disclosure button. The visible View Details/Hide Details control is the single keyboard-accessible disclosure trigger and exposes its expanded state.
- Applied dedicated Agent card, header, details and action styling hooks with mobile full-width action controls.
- Focused regression coverage added to the Admin redesign contract test.
- The full Agents Hub functional/backend audit remains in progress; no application rejection state or endpoint was added.


### Regression repair — existing role-button count assertions
- PR #58 workflow #759 passed TypeScript but the full test suite exposed three older source-contract tests that counted the Agent disclosure wrapper as one of five `role="button"` containers. After the accessibility repair that wrapper is a native `<div>` and the existing visible disclosure is a native `<button>`, so the correct remaining count is four (three photo openers plus the claimant evidence card).
- Updated only those three stale count expectations and their comments; retained the focused new regression assertion that the Agent container is not exposed as a nested role=button. No product behavior or accessibility requirement was weakened.
- Run #759 failed with 3 test files / 3 tests failing, 403 test files passing, 7,017 tests passing and 10 skipped. Build/browser/secret steps were skipped because tests failed. The count correction is committed; a new exact-head run is required before acceptance.


## Phase 3 — Combined operational recovery surfaces (2026-12-02)

**Branch:** `feat/admin-agent-operations-audit`  
**Base:** merged PR #58 at `a4ee1d290b6d537b43a15d10157094778d5b8406`  
**Scope:** combined operational pass across Agents Hub, Lost Reports and Stranded Items, preserving existing role, custody and privacy boundaries.

### Completed source changes
- Agents Hub: fixed the verification-document request lifecycle so every expanded-row request registers cleanup. Changing Agent rows, collapsing the row or unmounting the Admin console aborts the request and invalidates its sequence; the on-demand endpoint and private-document DTO remain unchanged.
- Lost Reports: fixed a false-empty state. A failed list read no longer renders the successful no-reports empty-state message; it shows an explicit unavailable state until a successful response arrives.
- Added focused regression assertions for both defects.

### Combined page/backend audit findings
- **Agents:** safe dashboard DTO; local search/status filtering; on-demand private evidence route; Admin-session/role guards on inspected mutations; GPS/geography correction; approve/suspend/warn; suspension reports stranded work but does not release it. Agent-card stranded context is read-only.
- **Lost Reports:** bounded pagination, canonical county and unclassified filters, possible-match counts restricted to classified active reports and shared claimability rules; separate audited classify/unclassify mutation; read client remains GET-only.
- **Stranded Items:** validated read model, malformed/incomplete response states, server-owned custody/releasability verdict, last-successful-read preservation, individually confirmed reason-bearing unassign action and post-action re-read. No bulk release or replacement-hub selection.

### Deliberately unchanged
- No Agent application rejection state, appeal/reapplication rules or applicant notification was invented.
- No Owner-only verified-category correction endpoint or UI was added.
- No Admin/Owner permission widening, database migration, production action, financial action or deployment was performed.

### Current status
- **Source:** two confirmed defects repaired; the other page audits document their existing safe read/action boundaries.
- **Focused regression tests:** added.
- **CI passed:** exact PR #59 head `09d7aa4ed20deea3433f39a95a3b8e7dbab2b85d` completed workflow run [#46921136693](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46921136693): dependency install, TypeScript/lint, full test suite, production build, browser keyboard/focus acceptance, responsive/route acceptance, browser evidence upload and secret scan all passed.
- **Pending:** independent real-data/product/security acceptance remains pending; continue the remaining Admin destinations in navigation order.


## 2026-12-02 — Claims, Disputes & Refunds, and Ledger/Finance audit (in progress)

**Audited base:** `main` at `ce4734107bb0d3cdea1f6716ecd03ffc85779bf7`  
**Audit branch:** `audit/admin-claims-disputes-finance`

### Claims

- Frontend: `ClaimsAdministration.tsx`, `ClaimsFilters.tsx`, `ClaimsTable.tsx`, `ClaimDetailPanel.tsx`, `ClaimPagination.tsx`, and `ClaimPaymentState.tsx`; integrated by `AdminView.tsx`.
- Client: `adminClaimsApi.ts`, `adminClaimsApiTypes.ts`, and `adminClaimsApiErrors.ts`.
- Server: `routes/adminClaims.ts`; list/detail use JWT authentication, live Admin-session validation, named `claims.read` / `claims.detail` permission guards, and an explicit Admin role check.
- Existing contract is read-only and bounded. Query validation rejects malformed/repeated numeric and filter values; response DTOs use the safe claim projections. Claim lifecycle mutations remain on their separately guarded transition/action routes.
- The Claims screen tracks list and detail loading/errors independently, aborts superseded requests, sequence-guards late responses, distinguishes initial loading, failed reads, true empty results and filtered-empty results, and provides the Ledger hand-off only when the settlement queue has actually loaded. An unknown settlement queue is not represented as “no settlement”.
- Focused tests already present: `adminClaimsEndpoints.test.ts`, `adminClaimsReadModel.test.ts`, `adminClaimsApi.test.ts`, `claimsAdminUiBoundary.test.ts`, and the Claims presentation tests.

### Disputes & Refunds

- Frontend: dispute claimant/evidence panels and resolution flow remain integrated in `AdminView.tsx`; refund reconciliation state and confirmation use the shared modal.
- Server: `routes/adminDisputes.ts` registers on-demand evidence read and dispute resolution. Both use JWT authentication, live Admin-session validation and an explicit `req.user.role === 'admin'` check. Unlike Claims, these routes use the legacy inline role check rather than named permission middleware; this is an existing authorization-contract difference, not a permission expansion in this audit.
- Resolution validates the dispute and winning claim, rejects already-resolved/concurrent transitions, records the acting administrator and performs the dispute transaction before any provider interaction.
- A paid losing claimant is locked in `refunding`; provider initiation responses are treated as unknown unless there is authoritative transaction settlement proof. Unknown outcomes remain locked, are audited, do not notify refund completion and are never automatically retried. Definite provider rejection follows the existing explicit refund-lock revert path.
- Refund reconciliation is a separate operator workflow: list unresolved refunds, then explicitly finalize (provider-confirmed executed) or revert (provider-confirmed not executed). Both outcomes require confirmation; request processing disables the originating row and the UI refreshes authoritative state after completion.
- Evidence is fetched only when a dispute is opened; the UI distinguishes loading, unavailable/error and a successful empty evidence list.
- Existing safety tests include dispute workflow, refund outcome, refund simulation gate, refund log safety and reconciliation state tests. No live provider request was made during this audit.

### Ledger / Finance

- Frontend: pending settlement rows and their detail/readiness surfaces are integrated in `AdminView.tsx`; supporting presentation and confirmation components live under `components/admin/settlement/`. Payout reconciliation is a separate read-only panel under `components/admin/payouts/`.
- The supported settlement lifecycle is deliberately split: approval (reason + audit, no money movement), payout initiation (separate confirmation, own Admin password re-verification and server readiness checks), and the explicitly named “Approve & pay” combined action (single confirmation and password re-verification). Legacy release route remains for compatibility but is not presented as a second UI shortcut.
- Readiness is server-authoritative and fail-closed. A failed refresh clears any prior “ready” result; an absent or unreadable readiness record does not enable initiation. Refusal reasons are surfaced from the server.
- Approved payout totals and covered ledger rows are rendered from persisted server approval evidence, not recomputed in the browser. Missing/mismatched/unreadable ledger rows are shown as blocked states and the server refuses payout.
- Payout reconciliation reads remain diagnostic; no provider replay, automatic retry, payout repair shortcut, refund, settlement or payment mutation was executed.

### Confirmed status and remaining work

- **Confirmed from source:** the above route/component/service boundaries and the listed fail-closed financial controls.
- **No new functional defect confirmed in this audit slice yet.** This is a traceability and control audit, not an independent acceptance decision.
- **Implemented in this audit branch:** documentation correction for PR #59 exact-head CI evidence and this Claims/Disputes/Ledger route-to-UI trace. No runtime source, API contract, schema, permission or payment behaviour changed in this documentation-only slice.
- **Pending:** targeted exact-head CI for this branch; deeper UI/browser acceptance at mobile/tablet/desktop; verification against representative real Admin data; a focused review of refund reconciliation request races and route authorization tests; independent product/security acceptance.
- **Blocked / explicitly out of scope:** live IntaSend reconciliation, money movement, production database changes, role-policy expansion, and production deployment.


## 2026-12-02 — Admin item lifecycle and social publishing redesign (implementation in progress)

**Base:** PR #60 merged at `32a4251cd094b9af187cb7df7de65b4fec56b480`  
**Branch:** `feat/admin-item-lifecycle-social-redesign`

### Admin Found Items — controlled removal from public discovery

- Added `POST /api/admin/items/:id/withdraw`, protected by JWT, live Admin-session validation, explicit Admin-role check and a required 5–500 character reason.
- The database operation is transactional and audit-logged. It writes the existing `items.withdrawn_at`, `withdrawn_by` and `withdrawal_reason` fields; it does not hard-delete the row or rewrite custody, item status, claims, payment or audit evidence.
- The database refuses removal for claimed, suspected-stolen or legal-hold items, any item with claim history, and any item with an unresolved dispute. An item accepted at an Agent hub can have its public listing hidden, but its physical custody assignment remains unchanged.
- Public status-based item listing excludes withdrawn rows, the central claimability rule refuses them, and new social broadcasts / manual found-notice retries are blocked after withdrawal.
- Added an Admin card action with a reason modal, per-item in-flight protection, success/error feedback and dashboard refresh.
- Exposed the existing Found Item review/edit workflow on every Found Item card, not only rows already flagged for review; the existing backend verification/category/custody guards still control which edits can be saved.
- Regression coverage added in `src/__tests__/adminItemWithdrawal.test.ts`.

### Admin Lost Reports — controlled withdrawal from active matching

- Added `POST /api/admin/lost-reports/:id/withdraw`, protected by the current Admin session and explicit Admin-role check, with a required reason.
- Only reports still in `active` status can be withdrawn through this action. Reports already in match review, resolved or otherwise closed are refused for separate case handling.
- Withdrawal sets the existing `status='cancelled'` plus `withdrawn_at`, `withdrawn_by` and `withdrawal_reason`, with the write and audit record in one transaction. The customer-owned report remains stored; no hard delete occurs.
- Added a reason-confirmation modal and action feedback in `LostReportsAdministration.tsx`.
- Added a narrow Admin correction flow for active Lost Reports: item name, coarse location area and landmark. Every save requires a shared-policy reason, rejects contact/ID data in the reason, writes a transactional audit record and refuses non-active/withdrawn reports. Category classification remains separate; customer identity, document hashes, private descriptions and case status are not editable.

### Social post content — item-specific and privacy-aware copy

- Root cause found for ordinary items being labelled as documents: social sensitivity used `item.is_sensitive_document || category.is_sensitive_document`, while the historical item flag defaults to true. The verified category now authoritatively determines sensitivity when available; the item flag is only a fallback for legacy calls without a category. This prevents a stale item flag from forcing an ordinary category into the document template.
- The canonical social facts now carry an optional public item name for non-sensitive items. Facebook, Telegram and X formats show the item name alongside the Agent-verified category.
- Sensitive-document item names are deliberately omitted; the public category/document type is the label, and only existing masked recognition clues may appear. Sensitive document photos remain withheld.
- The X formatter includes the item name when the 280-character budget permits while preserving the secure claim link and privacy statement.
- The reunited/closed notice now uses the verified, generalized found-area field rather than raw Finder location text, and identifies a non-sensitive item by its item name and category.
- Withdrawn found items cannot enter a new broadcast or be manually retried for a found notice.

### Social publishing gaps still open — do not mark complete

- Current publisher sends a new `reunited_notice` after successful handover; it does not edit the original Facebook/Telegram/X post. The closure text now names the non-sensitive item and category and uses a generalized verified area. Existing provider post IDs are not yet consistently captured and reconciled across all three provider transports.
- Therefore this batch does **not** claim that an already-live external Facebook post is removed or edited when an item is withdrawn/claimed. Return4me public discovery and future publication/retry are blocked; external provider takedown/edit must be implemented and verified separately.
- Lost reports remain private by default. No automatic social publication of a customer-owned Lost Report is enabled; explicit, durable, revocable publicity consent and moderation remain prerequisites.
- A real provider post/image template is not yet rendered and uploaded by the production publisher. The visual reference is a design target; the next social batch must build the actual item-specific branded media composition, preview it in Admin, and validate provider-specific rendering.

### Verification and acceptance

- **Source implementation:** found/lost edit and withdrawal flows plus item-specific copy are implemented in this branch; exact-head CI pending.
- **Independent browser acceptance:** pending at mobile, tablet and desktop widths, including Found/Lost removal modal, list refresh and public search/match disappearance.
- **Data acceptance:** pending representative records; test items with claims, disputes, Agent custody, legal hold and claimed status must be verified against protected outcomes.
- **External social acceptance:** pending provider post-ID persistence, original-post edit/takedown, claimed/returned closure, idempotency, and separate non-production provider smoke tests. No real provider call has been made in this batch.
- **Production readiness:** not accepted; no deployment, production migration, payment, refund, payout or live social publication was performed.


---

## Social publication approval gate and Admin operations — 2026-12-02

**Verified base:** `main` and `feat/social-post-lifecycle-admin-ops` both point to merge commit `2850609dcf19fadbe84561e5312fe617b46bdfe3` (PR #61). The working branch is clean at that base before this phase.

### Approved product policy

The product owner has explicitly selected **Admin approval before every new social post is sent to any platform**. Agent verification is necessary for eligibility, but it is not publication authorization.

Required lifecycle per platform:
1. Agent verifies the item and the server validates verified category, locked Admin fee, custody, withdrawal and review state.
2. The server builds a privacy-safe platform preview and creates a durable pending-approval record. It must not call Facebook, Telegram or X.
3. Admin reviews the exact platform-specific content and media preview, then explicitly approves or rejects with attributable audit history.
4. Only an approved record can atomically transition to an in-flight provider attempt.
5. Confirmed success, definite failure and unknown provider outcome remain distinct. Unknown outcomes require reconciliation and must never be blindly auto-retried.
6. Approval is platform-specific; one platform's approval or success must not authorize another platform.

This gate covers all new Return4me social notices, including found and reunited notices. Lost Reports remain private and are not added to social publication.

### Existing-post and external-action boundary

The approval gate does not retroactively remove or edit posts already live on provider accounts. Provider edit/takedown controls remain separate, explicit Admin actions with a reason, provider capability checks, confirmation and audit records. A Return4me withdrawal only blocks Return4me discovery and future publication; it is not proof that an external post was removed.

### Implementation and acceptance checklist

- [ ] Add durable approval state and actor/time/reason fields with matching Drizzle schema, runtime schema-sync DDL and canonical SQL schema.
- [ ] Change every new publication entry point so it queues a per-platform approval record and makes zero provider calls.
- [ ] Add Admin-only pending-approval read, approve and reject routes with current Admin-session checks, compare-and-swap transitions, required reasons where appropriate, and audit events.
- [ ] Ensure approved publication is the only code path that can invoke provider transports; retries must retain the original approval and remain idempotent.
- [ ] Capture provider post identifiers internally on confirmed success; do not expose raw provider identifiers, credential-bearing errors or storage URLs in general monitor DTOs.
- [ ] Build exact per-platform previews, including the sensitive-document masked text and branded placeholder image; never include original sensitive document photos or agent phone numbers.
- [ ] Redesign the Social Publication monitor around pending approval, published, retryable, permanent-failure and unknown states with clear empty/loading/error states and responsive layouts.
- [ ] Audit external edit/takedown eligibility and implement only provider-supported operations; preserve a truthful manual fallback where API permissions/capabilities are absent.
- [ ] Audit remaining Admin destinations through Settings and Audit Log, including UI, client service, server route, permission, persistence, response DTO, action feedback and test evidence.
- [ ] Add tests proving no provider call occurs before approval, rejection cannot publish, duplicate/concurrent approvals cannot double-send, and unknown outcomes are not auto-retried.
- [ ] Run lint, focused tests, full test suite, build, browser/responsive audits and all GitHub Actions on the exact PR head. No merge, production migration, deployment, live publishing or provider smoke test without the user's explicit authorization.

### Confirmed baseline findings

- `social_publications.provider_post_id` already exists, and `recordSocialPublicationResult` already accepts an optional provider ID; current provider transport callers do not consistently persist it.
- `getRecentSocialPublications` intentionally excludes raw provider IDs and raw provider error strings. Preserve this boundary.
- The current broadcast service invokes provider transports directly after Agent verification; this is the central gate that must change.
- Runtime schema sync is maintained in `src/db/index.ts`; schema changes must be added there and mirrored in `src/db/schema.ts` and `sql/schema.sql`.
- Existing unknown-outcome handling is intentionally manual-only. Preserve it.
- The current Admin monitor only supports read/refresh/manual retry and does not yet provide an approval queue or platform preview.

### Current phase status

- Completed: PR #61 merged; exact base verified; approval policy confirmed by the product owner; current social transport, persistence, route, schema-sync and monitor paths inspected.
- In progress: implement the durable per-platform approval lifecycle and Admin review experience.
- Pending: provider ID capture, external edit/takedown controls, remaining Admin page audits through Audit Log, integrated acceptance and exact-head CI.
- Blocked: no known blocker. No production provider calls or data migrations are authorized by this phase.


## Phase 1 follow-on — Overview, Publication Activity and text-first post templates

**Implementation branch:** `feat/admin-overview-publication-text-templates`  
**Base:** `main` at `1ce0b15d15d8744763ac693b371c1c753ce7c699` (PR #65 merge)  
**Scope:** Reorganise publication operations into a dedicated Admin page, simplify the Found Items category filter, and replace generated social graphics with clean platform-formatted text previews.

### Implemented in source

- Added `social` to the canonical Admin navigation registry as a dedicated **Publication Activity** destination under a Publishing group.
- Removed the publication monitor from the global console shell so it no longer appears scattered across every Admin section.
- Added a clear Overview link card to Publication Activity. The global social-publishing emergency pause remains in the shell and keeps its existing server-enforced behaviour.
- Mounted the existing bounded monitor on its own page; search, platform/status filters, pagination, per-platform approvals, edit/takedown, retries, reconciliation, audit reasons and hidden provider error details remain intact.
- Removed the generated 1200 × 1200 branded graphic from the approval path. Admin now reviews the exact text preview and approves it with the existing preview hash and reason.
- Kept the existing item-media policy: ordinary items may use their verified item photo; sensitive documents may use only the separate blurred preview or approved placeholder. No original sensitive document image is sent.
- Reworked Facebook and Telegram copy into a readable text hierarchy with a clear heading, short introduction, concise labelled facts, privacy note and claim call-to-action. X remains within its 280-character limit and uses the same facts.
- Replaced the Found Items `Quick Categories` chip row with one labelled dropdown. It retains the same `itemCategoryFilter` state and the same filtering behaviour.

### Safety and behaviour retained

- Every platform publication remains `awaiting_admin_approval` until an Admin approves that platform.
- Approval still requires the current preview hash, a 5–500 character reason, the current Admin session and an unpaused publishing state.
- No provider send occurs before the approval transition.
- Sensitive names/document numbers remain masked; private contact details remain excluded; the original sensitive image remains protected.
- The social emergency pause remains global and fail-safe.
- No provider error details, provider identifiers, payout, payment or settlement controls were exposed or changed.
- No production migration, live provider action, production configuration change or deployment was performed.

### Acceptance evidence to collect

- [ ] Targeted social formatter and publication monitor regression tests.
- [ ] Admin navigation/Overview/Quick Categories regression tests.
- [ ] Exact-head TypeScript/lint, full Vitest suite and production build.
- [ ] Browser keyboard/focus and responsive/route acceptance.
- [ ] Secret scan.
- [ ] Confirm each platform preview renders readable text and the item-media privacy policy remains enforced.

**Status:** Source implementation committed to the feature branch; exact-head CI and independent product acceptance pending. No merge or deployment is authorised by this roadmap update.


### CI run #880 failure analysis and repair

- Run #880: TypeScript passed; tests failed with 8 assertions across 5 files (7,099 passed, 10 skipped). Build and browser steps were skipped because the test step failed.
- Root cause: the new `social` destination had been added to the canonical registry and rendered with a page guard, but the AdminView wired-section inventory and responsive browser-audit tab list still reflected the previous 16-section set. Several older regression tests also hard-coded the previous section count/order.
- Corrected the AdminView wired inventory, responsive audit tab list, and regression expectations to include **Publication Activity** as the 17th section.
- Updated the social post time label to explicitly read `EAT (Kenya time)` in the long-form Facebook and Telegram previews; X retains the compact EAT label to preserve its 280-character cap.
- No production logic was weakened, no authorization checks were relaxed, and no social provider call or production action was made.
- **Rerun:** CI run #885 is now in progress against HEAD `43d8d6084cc7fadd7adf17e6d6b9c67a604555bd`. Full acceptance remains pending.


### CI run #886 failure analysis and repair

- Run #886 on commit `b33ac2c7de121579982f12a569d206caf1c80d88`: dependency installation and TypeScript/lint passed; Vitest reported **7,106 passed, 10 skipped, 1 failed** across 411 files.
- The sole failure was `src/__tests__/dashboardCrossSurfaceBatch8.test.ts`: the Admin navigation registry correctly added the new **Publishing** group for Publication Activity, but the older expected group-label list still omitted it.
- Updated the regression assertion to include `Publishing` between `Recovery Operations` and `Platform Settings`. This aligns the test with the actual navigation structure; no application behaviour or authorization was changed.
- Build, browser keyboard/focus acceptance, responsive/route acceptance and secret scan were skipped by CI after the test failure. They remain unverified until a complete exact-head run passes.
- **Repair commit:** `02a2f98ae4e63c62d2556a5843007f40962240fc`. Awaiting exact-head CI; PR #66 remains open and unmerged.
