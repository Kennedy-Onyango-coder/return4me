# Return4me three-dashboard experience audit and redesign roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base branch:** `main`  
**Base commit:** `0c611ed876f36569f4508fa342bd0456bca4a4de`  
**Feature branch:** `feat/dashboard-cross-surface-batch-8`  
**Scope:** Claimant (`/account`), Agent (`/agent_portal`), Admin (`/console`) dashboards; preserve all current functionality and brand identity.  
**Status:** Combined Batch 7 (Claimant notification interaction recovery + Admin refresh clarity) is merged to `main`. Combined Batch 8 implementation is present on PR #46. Its first exact-head workflow #542 failed in three brittle source-contract assertions after dependency installation and TypeScript/lint passed. Test-only corrections were pushed to the feature branch; the corrected PR head must pass a fresh exact-head workflow before merge. Not production-ready.

## Non-negotiable product and engineering constraints

- Keep the official Return4me wordmark at `/assets/logo_wordmark_transparent.png` and the existing deep-green / restrained-orange / warm-cream palette, semantic appearance tokens, Plus Jakarta Sans, and shared UI primitives.
- No AI-themed visual language, AI labels, generated-looking decorative effects, chatbot motifs, sparkle graphics, or AI-style gradients.
- Keep the platform English-only; no SMS; customer notifications use email and in-app only.
- Preserve role and permission boundaries, current APIs, claim/custody state machines, payment and payout authorization, reconciliation, audit evidence, private Backblaze/S3 objects, and Admin-only access to ID documents.
- No fabricated metrics, sample records, invented statuses, fake live indicators, or placeholder operational data.
- No new database migrations, external services, money movement, provider calls, production configuration changes, or permission widening without a separate, explicit policy/implementation basis.
- Every visible control must have a real, authorized action. Loading, stale, empty, error, retry, success, disabled, and destructive-confirmation states must remain truthful.
- Responsive design must support small Android screens, keyboard use, screen readers, reduced motion, and low-bandwidth operation.

## Confirmed baseline

- Main was inspected at `55a65c40bc5b39112ba7108131772575b265835c`; run #492 for that exact SHA completed successfully.
- Claimant composition root: `src/components/CustomerDashboard.tsx`; current section keys are Overview, My Lost Reports, My Claims, Notifications. Lost-report list/matches and notification centre are delegated to dedicated components. Claim/payment flows are child-owned and have separate API boundaries.
- Agent composition root: `src/components/AgentView.tsx`; presentation hub: `src/components/agent/AgentHub.tsx`; operational state/actions are owned by `useAgentOperations`. Existing work includes assigned drop-off review, custody/handover queues, verification/rejection, evidence capture, earnings, payout settings and business profile. The Agent hub is intentionally presentation-only.
- Admin composition root: `src/components/AdminView.tsx` (large integration component); navigation metadata: `src/components/admin/shell/adminNavRegistry.ts`; shell components include desktop sidebar, mobile drawer and top bar. Registry currently defines 16 sections:
  1. Overview
  2. Claims
  3. Ledger
  4. Disputes & Refunds
  5. Payout Integrity
  6. Payment Webhooks
  7. Agents Hub
  8. Found Items
  9. Stranded Items
  10. Lost Reports
  11. Manual Review
  12. Notification Outbox
  13. Categories & Fees
  14. Payment Strikes
  15. Audit Log
  16. Security & Access
- Shared authenticated shell: `src/components/dashboard/DashboardShell.tsx`. It owns presentation only; App owns identity, session, appearance state and callbacks.
- Design tokens are documented in `docs/design-system.md`; authoritative values live in `src/index.css`. The official brand direction is deep green, restrained orange, warm cream, white/light surfaces and dark-mode equivalents.
- Existing no-AI-residue guard: `src/__tests__/aiResidueSweep.test.ts`. Existing suites cover claimant journeys, Agent queue/reliability/accessibility, Admin sections/permissions/privacy/financial metric integrity, dashboard shell, appearance, focus and responsive contracts. Vitest currently runs in Node; source-contract tests are not equivalent to full live browser acceptance.

## Audit matrix and workstreams

### Claimant dashboard

**Confirmed missing dashboard surface — account privacy and security controls.** The authenticated backend has customer-scoped routes for:
- listing active/revoked sessions and device labels (`GET /api/customer/sessions`);
- revoking all other sessions while preserving the current session (`POST /api/customer/sessions/revoke-others`);
- exporting the authenticated customer's allow-listed data (`GET /api/customer/data-export`);
- updating the customer's display name (`PATCH /api/customer/profile`);
- requesting email/phone identifier changes and verifying the new identifier (`POST /api/customer/profile/identity`, `POST /api/customer/profile/identity/verify`);
- requesting irreversible account erasure after proving a one-time login challenge and explicit confirmation (`POST /api/customer/account/erasure`).

The current claimant UI composition (`CustomerAccountView` + `CustomerDashboard`) exposes sign-in/registration, overview, lost reports, claims and notifications, but does not call these account-management routes or provide a dedicated security/settings surface. The backend route tests and database tests exist, but the dashboard does not expose the corresponding self-service controls. This is a high-priority **missing capability with an existing backend contract**, not a reason to create new endpoints. The next Claimant batch will implement a dedicated Account & Security section with session visibility/revoke-others, privacy data export, profile-name editing and verified email/phone change. Account erasure will be added only with a deliberate, clear re-authentication/irreversibility flow that explains financial/audit records are retained; it will never be a casual one-click action. Any delivery failure or missing verified email must be displayed honestly, not as successful verification.

Preserve:
- Account/session gate and sign-out/session-expiry behaviour.
- Overview's one page-level heading and existing claims-only summary source.
- Lost-report ownership in `LostReportsSection`; found-item matches and item opening route.
- Claims, claim-link OTP request/verification, claim status vocabulary and payment action self-gating.
- Notification centre's customer-safe read model; no delivery ledger, provider retry, private contact or admin concepts.
- Masked phone display and no identity data in browser storage.

Audit / candidate improvements (must be proven against source and tests before implementation):
- Make the next useful claimant action and its real status/deadline easier to find without creating duplicate data requests.
- Improve distinction between active and historical reports/claims, empty states, loading/error/retry states, and long lists on mobile.
- Clarify report lifecycle and claim progress using only server-confirmed states; never invent an ETA or recovery guarantee.
- Improve notification priority/read state and settings discoverability only where existing APIs support them.
- Review account security/profile information discoverability; add no edit action without a supported authorized API.
- Validate all section navigation, deep links, back/forward behaviour, touch targets and one-H1/landmark semantics.

### Agent dashboard

Preserve:
- Agent session/activation and verification gates.
- Work queue, expected drop-offs, holding pickups, lookup, item verification/rejection, handover and evidence actions.
- Existing custody transitions and server-owned eligibility.
- Earnings read model and masked payout destination; payout registration/update authorization and confirmation.
- Signed business-photo URL; private ID-document exclusion and admin-only on-demand access.
- AgentHub remains presentation-only; operations hook remains action/state owner.

Audit / candidate improvements:
- Ensure urgent/next operational work is the first and clearest content, with truthful counts and queue refresh/error/stale feedback.
- Make queue grouping, due/age context, location context and next action understandable without calculating eligibility or distance independently of server data.
- Improve handover evidence capture on mobile, camera/file failure recovery, upload constraints and per-item busy/disabled states.
- Improve payout setup completeness and masked destination explanation without exposing full destination data or adding payout initiation.
- Clarify profile completeness/verification state only from authoritative fields; do not add unsupported profile-edit or rating claims.
- Check whether agents need a safe work-history/support/help path; add only if a current backend read/action contract exists, otherwise record as a separate product/API proposal.

### Agent dashboard

**Confirmed product/API gap — agent business-profile self-service.** The active Agent self read model provides the current business name, location, signed shop-photo URL and payout summary, but the inspected Agent API exposes operational queue/verification/handover routes and payout-destination change routes only. There is no supported self-service mutation contract for changing business identity, service geography, address or shop photo. The redesign must not add fake edit buttons or write directly to the database. Record profile/service-area editing, if required, as a separately scoped API/product change with owner/admin approval, audit history and impact review on dispatch eligibility.

**Preserved Agent contracts:** `GET /api/agents/queue`; operational POSTs for verify item, confirm/reject drop-off, confirm viewing and confirm handover; `GET /api/agents/payout-settings`; agent-scoped payout change request/read/phone-attestation endpoints. Admin-only payout destination attestation/approval/rejection routes remain in Admin surfaces and are not exposed to Agents. The Agent Hub stays presentation-only; payout settings remains a separately mounted, self-contained component.

### Admin dashboard

Preserve all 16 registered sections, section access, Admin role gates, 2FA and provisioning, audit log immutability, financial lifecycle semantics, read-only webhook diagnostics, notification retry semantics, payout repair safeguards, manual-review governance, and all existing destructive confirmations.

Audit / candidate improvements:
- Provide consistent section orientation, breadcrumbs/group context, filter persistence where safe, clear empty/error/stale/retry states and predictable table behaviour.
- Ensure global refresh does not imply that independently scoped data was refreshed when it was not.
- Improve queue prioritisation and actionable context without deriving new financial/operational authority from display metrics.
- Ensure tables work on narrow screens without hiding critical actions, identifiers, statuses, or audit context.
- Make destructive, financial and privileged actions explicit, reasoned, confirmable, auditable and role-gated.
- Review Admin vs Owner policy discrepancy against current server authorization. Do not widen access: current documented route policy is Admin-only and product Owner authority must be reconciled before any authorization changes.
- Verify all 16 sections are wired and accessible from desktop/mobile navigation, with no duplicate or inert navigation.

**Confirmed governance constraint — Owner authority must not be inferred from the dashboard design.** Existing Admin API routes and the current role/session policy are Admin-gated. The earlier role-separation roadmap records a mismatch with the desired Owner-final-authority product policy. Do not expose Owner-only controls, promote Owner sessions to Admin, or widen payout/security/financial permissions as part of a UI redesign. Resolve the role model and route-to-permission matrix as a separate explicit governance change.

### Shared dashboard shell and design foundation

- Retain official logo, original brand palette, typography, semantic light/dark tokens and approved UI primitives.
- Build role-aware workspace structure without creating new auth/session ownership or a second navigation registry.
- Ensure header controls remain visible/reachable at 320px and do not collide with identity, appearance, exit-site or sign-out actions.
- Respect `prefers-reduced-motion`, forced-colors, focus visibility, 44px product touch target, minimum 12px type and existing theme semantics.
- No remote font dependency may be newly introduced; current font strategy must degrade safely when offline.

## Findings classification

Each finding will be marked:
- **Confirmed defect:** reproducible in source/automated tests or an existing API contract mismatch.
- **UX improvement:** existing functionality is correct but poorly discoverable, ordered or presented.
- **Missing capability — backend supported:** existing authorized API supports the capability, but dashboard omits a useful presentation/action.
- **Product/API proposal:** useful but requires a new endpoint, schema, policy, service, role or external provider; not silently added in this redesign.
- **Deployment acceptance:** requires real credentials, private objects, provider sandbox, or a deployed environment and cannot be proven by source tests alone.

## Delivery batches

1. **Audit baseline and shared workspace foundation** — complete the detailed source/route/test matrix; establish shared role-specific workspace layout and visual regression guards.
2. **Claimant workspace** — redesign while preserving all claimant contracts; close confirmed UX defects and supported omissions.
3. **Agent field operations** — redesign operational workspace and mobile evidence interactions; preserve custody and payout boundaries.
4. **Admin operations centre** — redesign all 16 sections and navigation, including responsive data tables and high-risk action affordances.
5. **Cross-dashboard hardening** — no-AI visual residue, brand token, accessibility, responsive, navigation, state/error and regression checks.
6. **PR acceptance** — run relevant tests, typecheck, production build, browser/responsive audits and CI on exact PR head. Merge only after exact-head CI passes; report any deployment-only acceptance separately.

## Current progress

- [x] Confirm PR #38 merge and main baseline.
- [x] Confirm main CI run #492 passed for SHA `55a65c40bc5b39112ba7108131772575b265835c`.
- [x] Inspect dashboard composition roots, shared shell, design-system documentation, Admin navigation registry and existing regression-test inventory.
- [x] Create feature branch from the verified main SHA.
- [ ] Complete endpoint/action/permission mapping for every claimant section. (Initial composition-root review complete; route-level matrix pending.)
- [ ] Complete endpoint/action/permission mapping for every Agent section. (Initial composition-root and operational hook ownership review complete; full endpoint/permission matrix pending.)
- [ ] Complete endpoint/action/permission mapping for all 16 Admin sections. (Registry confirms 16 sections; per-section contract matrix pending.)
- [ ] Complete current responsive/accessibility/browser baseline and record exact findings.
- [x] Implement first Agent workspace foundation slice: persistent desktop operations rail with the same four existing anchor destinations; mobile retains horizontal scrolling navigation. No new navigation destination, state, request or handler.
- [ ] Complete Claimant and Admin feature-by-feature audit before their redesign batches.
- [ ] Implement remaining Claimant, Agent and Admin redesign batches.
- [ ] Extend tests and run all relevant checks.
- [ ] Open PR; exact-head CI/browser acceptance; merge only after pass.

## Acceptance evidence

This roadmap is updated per batch. A source-level pass is not reported as live browser acceptance. A successful CI run is not reported as proof of deployed Backblaze/S3 credentials, private-object existence, email delivery, M-Pesa provider operation or production readiness.


## CI correction — mobile Agent workspace navigation (2026-12-01)

- **Failed run:** CI #498 (`46609144016`) at commit `3cf92561f49487718140fc6283aeb1198abd34b6`.
- **Failure:** `src/__tests__/threeDashboardExperienceFoundation.test.ts` expected the Agent section navigation to provide horizontal overflow, but `AgentHub.tsx` used `flex-wrap`. This was a real responsive implementation gap, not a reason to weaken the test.
- **Correction:** commit `a274d30ee33b8a24308f4006c5ed8562430aab57` changes the mobile navigation to a non-wrapping, horizontally scrollable row with non-shrinking, non-wrapping links; desktop retains its vertical operations rail and visible overflow.
- **Scope:** presentation-only. No data, API, session, role, permission, custody, payout, or payment behaviour changed.
- **Verification:** exact-head CI is pending; keep PR #39 open and do not merge or advance to the next dashboard batch until all required CI checks pass. Independent visual review and local Windows verification remain separate acceptance items.


## Follow-up CI correction — Agent navigation contract alignment (2026-12-01)

- **Failed run:** CI #500 (`46610412582`) at commit `8c00ea85bfa1ea5a950abd01cfe189f2b77194e3`.
- **Findings:** TypeScript passed; Vitest reported 3 failing test files (6,875 passed, 10 skipped). The failures exposed two mismatches: the responsive audit prohibited raw `overflow-x-auto` utility classes on the AgentHub source, while the dashboard foundation test expected a `target:` object contract that the implementation does not use (it uses an array of section IDs and hash anchors). A third assertion in the Agent UX suite treated any horizontal scrolling as page overflow.
- **Implementation correction:** Agent navigation now uses the scoped `.r4m-agent-nav` CSS class. Its rail scrolls horizontally on narrow screens and switches to visible overflow at the desktop breakpoint; the navigation links remain non-shrinking, readable, keyboard-focusable anchors. No fixed/minimum viewport width was introduced.
- **Test corrections:** contracts now assert the actual array/hash-anchor structure; the Agent UX viewport test distinguishes the intentional section rail from fixed-width page overflow. The shared responsive audit continues to reject unlabelled scrolling containers.
- **Commits:** `33e863269f077c6b588ef5bc3d5920efb454f136`, `833558cdae3a48479f3692b376f54ce125531065`, `da28fd2bba5ed0afa0df491a09a104fa285504ac`, `dd686dc8ed62de7b6558b161a1ce56c35c862d23`.
- **Verification:** awaiting exact-head CI. PR #39 remains open; do not merge or start another dashboard batch until all required checks pass.


## Merge acceptance — shared three-dashboard foundation (2026-12-01)

- **PR:** #39 — [Redesign claimant, agent and admin dashboard workspaces](https://github.com/Kennedy-Onyango-coder/return4me/pull/39).
- **Merged:** squash merge commit `3a9f6702b2bbea3aa8df7fbc57316497aa575fba` on `main`.
- **Exact-head CI:** run #503 (`46611528662`) passed for PR head `9f8c0a5581b33b8b9d4a775f4dc3d09161284612`; the single `Lint, test, build` job completed successfully.
- **Scope accepted:** shared dashboard baseline/roadmap and the Agent mobile/desktop section-navigation foundation. This is not acceptance of the remaining Claimant, Agent, or Admin redesign work, and it is not production-readiness evidence.

## Combined Batch 2A + 3A — Claimant Account & Security / Agent handover camera reliability (2026-12-01)

### Claimant Account & Security surface

- Added a dedicated `Account & Security` destination to the existing authenticated Claimant dashboard. It is a fifth allow-listed section; section state remains in the existing query-parameter navigation and the account/session boundary is unchanged.
- Added a presentation component at `src/components/customer/CustomerAccountSecurity.tsx` using the existing authenticated customer-account contracts:
  - session/device listing, with current/other/revoked state and a safe device label;
  - explicit confirmation before signing out all other sessions (the current device is retained);
  - allow-listed JSON account-data export as a user-initiated download;
  - display-name update through the existing profile PATCH route;
  - email/phone change request and six-digit verification through the existing identity-change routes.
- Extended the existing safe customer response with the customer's email and a boolean verification state. No email verification timestamp, OTP, token, session hash or raw User-Agent is returned.
- Profile and identity changes are reflected in the parent account state only after the server returns a successful customer profile.
- An expired session uses the existing session-expired callback and returns the user to the existing sign-in boundary.
- Account erasure is deliberately **not** exposed in this batch. It remains an irreversible action requiring a separate explicit product/UX acceptance and re-authentication review.
- No new API route, database schema, migration, notification channel or browser-storage persistence was added.

### Agent field-evidence reliability

- Audited the existing Agent queue feedback path: manual refresh, in-progress indication, and a contextual refresh-failure message with retry already exist. No duplicate refresh loop or new queue request was added.
- Fixed handover camera resource lifecycle in `src/hooks/useAgentOperations.ts`:
  - camera tracks are stopped when the hook unmounts;
  - tracks are stopped when a handover succeeds and its modal closes;
  - a stream is stopped if the preview element is unavailable;
  - capture is refused with an actionable message until the video frame has non-zero dimensions.
- File-upload evidence remains optional and retains its existing format/size validation and server-side authority. Pickup-code verification order, handover eligibility, custody transition and settlement semantics are unchanged.

### Tests and acceptance

- Added `src/__tests__/customerAgentDashboardBatch2.test.ts` for the new dashboard section, existing API usage, safe profile fields, session-expiry handling, no browser storage, identity verification, and camera cleanup lifecycle.
- **Current implementation head at this roadmap update:** tests and documentation are being assembled; exact-head CI, full TypeScript/Vitest/build acceptance, and browser/responsive review are still pending.
- No merge, deployment, production configuration, provider, payment, payout, role, or permission change is included in this batch.


### CI correction — Claimant dashboard legacy UX-08 assertions (2026-12-01)

- First exact-head run #46614767750 (`08a91232bdd02f865318b32cd3e08cfb6fc5ba3a`) failed during Vitest after TypeScript passed: 6,884 passed, 3 failed, 10 skipped.
- All three failures were stale UX-08 source-contract assertions in `src/__tests__/customerDashboardUx08.test.ts`, which still assumed four account sections and one session-expiry callback. The new Account & Security destination correctly adds a fifth section and its own authenticated session-expiry handling.
- Updated those assertions to require the five-section allow-list/order, five shared page-heading references, and two explicit session-expiry callback pass-throughs (Lost Reports and Account & Security). No production code was weakened or changed for this correction.
- Corrective commit: `4143042c847d958bf4707e3cdd3a1f4b1f057fa0`.
- Exact-head CI for this correction is pending. Build, browser keyboard/focus, responsive/route and secret-guard acceptance remain unverified until the workflow completes.


## Merge acceptance — combined Claimant Account & Security / Agent camera reliability (2026-12-01)

- **PR:** #40 — [Add claimant account security and harden Agent handover camera](https://github.com/Kennedy-Onyango-coder/return4me/pull/40).
- **Merged:** squash merge commit `9783baf968b37eb3fcdc2579f92639af337e41f2` on `main`.
- **Exact-head CI:** run #46625570356 passed for PR head `a4fab298ca576b3cb718dedb46ce424dfc0ae7a1`. Dependency installation, TypeScript, full Vitest suite, production build, Chromium keyboard/focus, responsive/route acceptance, browser evidence upload and secret guard all passed.
- **Scope accepted:** claimant Account & Security surface and Agent handover camera resource lifecycle. This does not constitute acceptance of the remaining Claimant/Agent redesign or Admin operations-centre redesign, and it is not production-readiness evidence.

## Combined Batch 2B + 3B — Claimant session-boundary / Agent queue identity hardening (2026-12-01)

### Confirmed defects from source audit

- **Claimant — authenticated claims 401 handling:** the claims list, claim-link request, claim-link verification and unlink actions used the customer session cookie but did not consistently return HTTP 401 to the existing account session-expired boundary. This could leave the user on a stale signed-in surface with a generic request error after the session had expired.
- **Agent — stale queue response / identity isolation:** the queue loader accepted whichever network response resolved last. If an Agent token changed while a request was in flight, a response from the previous identity could overwrite the current queue/profile/earnings state. The hook also retained the previous agent's queue/profile/earnings data when the token was cleared or changed until a later successful load.

### Implementation in this batch

- Claimant claims reads and all three authenticated claim-link/unlink mutations now route a 401 through the existing `onSessionExpired` callback. The latest callback is held in a ref so callback identity changes do not trigger duplicate claim requests. Existing routes, methods, request bodies, cookie credentials, status vocabulary and ownership rules remain unchanged.
- Agent queue requests now carry a monotonically increasing request identity and are accepted only while both the request identity and token still match the current Agent identity. Stale success, failure and finally handlers cannot overwrite current state or clear the active request's loading state.
- On every Agent token boundary, the hook invalidates in-flight queue reads and clears prior queue rows, holding items, business profile, earnings and queue errors before loading the newly authenticated Agent. No polling, extra endpoint, browser storage or role/session change was added.
- No payment, payout initiation, custody transition, matching, location, dispatch or notification behaviour changed.

### Regression coverage and acceptance

- Added `src/__tests__/customerAgentDashboardBatch3.test.ts` for all four claimant 401 paths, existing cookie-only session handling, Agent request sequencing, stale response rejection and prior-agent state clearing.
- Existing Agent workspace contract continues to use the single `agentApi.getQueue(token)` source and token-driven refresh; no timer or duplicate queue read was introduced.
- **Current source implementation:** changes are prepared on `feat/claimant-agent-workspace-batch-3`. Exact-head CI and browser/responsive acceptance are pending until the PR is opened and its workflow completes.
- **Next:** finish the remaining Claimant and Agent feature-by-feature UX/API audit, then the separate Admin operations-centre batch covering all 16 registered sections. Admin/Owner permission policy remains unchanged and must be reconciled separately before any authority changes.


### CI failure correction — Batch 2B + 3B (2026-12-01)

- **Failed exact-head run:** #510 (`46628483940`) for PR #41 head `ad51a5c15baa5a0cd5e38093ea64b5c42f2c2611`. Dependency installation and TypeScript passed; Vitest failed in `customerAgentDashboardBatch3.test.ts`; build and browser acceptance were skipped.
- **Root cause:** the token-boundary regression test searched for an exact adjacency between the effect opening and request-sequence invalidation. An explanatory comment made that formatting-sensitive search return `-1`; the actual token-boundary reset, including `setAgentStatus('pending')`, was already present in the hook.
- **Correction:** changed the regression test to locate the effect from its request-sequence invalidation statement, retaining checks for clearing queue/profile/earnings, resetting status, and loading the new token's queue.
- **Corrective commits:** `e2b3f69b862b3aa156ca44baf05015181451c570` (hook file retained with no behavioral change) and `22f371e36d7f03d71f88a02f6e5daadfba9af5a7` (test locator correction).
- **Acceptance status:** source/test correction committed to the PR branch; a new exact-head workflow must pass before this batch is accepted. No merge or deployment is authorized by this correction.


### Second CI failure correction — Batch 2B + 3B (2026-12-01)

- **Failed exact-head run:** #512 (`46630140476`) for head `fe0ce9b895d5a28ec9efece5321ce83a11f69afc`. Dependency installation and TypeScript passed; Vitest reported 6,889 passed, 3 failed, 10 skipped.
- **Root cause:** three pre-existing Agent source-contract tests encoded the former queue effect (`useEffect(() => { void fetchQueues(); }, [token])`) and prohibited `setAgentStatus('pending')` anywhere in the composed Agent source. Batch 3 intentionally moved queue loading into a token-boundary effect that invalidates in-flight requests, clears previous-agent state, resets the view to pending for a new identity, and loads the new token's queue. The failure-path test's blanket prohibition did not distinguish that safe identity reset from the original defect (setting pending because a queue request failed).
- **Correction:** updated both queue-effect assertions to verify request invalidation, conditional fetch for the current token, and the `[token]` boundary. Updated the status regression to require the pending reset inside the identity effect while explicitly prohibiting it in the queue request's catch/failure path.
- **Corrective test commits:** `51c246a3ed69d2136c44713a1f23e9b648fc6cd3`, `7348f69eb42098f38ad94613c4cad2c4c593e520`, `744d9e844335e7249ca8232f62a3177387a97e03`.
- **Acceptance status:** test corrections committed to the PR branch. Await a fresh exact-head workflow; no merge or deployment until all required checks pass.


## Merge acceptance — combined Claimant session-boundary / Agent queue identity hardening (2026-12-01)

- **PR:** #41 — [Harden Claimant session expiry and Agent queue identity](https://github.com/Kennedy-Onyango-coder/return4me/pull/41).
- **Merged:** squash merge commit `67a29673ad65f9bf20160ccb567b8f375b2b1995` on `main`.
- **Exact-head CI:** workflow #515 (`46631347786`) passed for PR head `5f18cf7087b05a54fcbc907cb1664ee741f8e297`; the `Lint, test, build` job completed successfully.
- **Accepted scope:** claimant claims/link/unlink 401 handling returns to the existing session-expired boundary; Agent queue responses are token/request-sequence bound and prior identity data is cleared at token boundaries.
- This is source/CI acceptance only, not deployed-service or production-readiness evidence.

## Combined Batch 4 — Claimant claims and notification error recovery (2026-12-01)

### Confirmed defects and implementation

- **Claims initial-load failure was not rendered.** `CustomerDashboard` recorded `loadError`, but did not display it. With no claims data, the component could fall through to the “No claims linked yet” empty state after a failed read, confusing unavailable data with a genuine empty account.
- The Claimant claims section now renders the recorded error as an alert with a real “Refresh claims” action. If the first claims read failed and no data exists, it renders a recovery panel rather than the empty-account state. The retry reuses the existing `loadClaims` function and endpoint.
- **Notification initial-load/history failures had no retry control**, and a failed first read could still render an empty inbox/history message. The notification error now includes a retry action that reuses the existing tab-scoped `load` function. If no notification data has loaded and the read failed, the empty state is suppressed until a successful read.
- Existing notification rows remain visible if a later refresh fails; the error and retry appear alongside the last successfully loaded data.
- The shared `Banner` already supplies the assertive error announcement, so the retry wrapper does not create a second nested alert/live region.

### Preserved boundaries

- No API route, request method/body, notification channel, database schema, migration, role, permission, session, claim lifecycle, custody, payment, payout or provider behaviour changed.
- Agent queue order and action eligibility remain server-owned. The Agent workspace already has separate queue empty states, per-queue counts, an explicit next-step summary, refresh status and retry; this audit found no justification to duplicate those mechanisms or invent deadlines. Remaining Agent item-context and field-evidence review stays pending.
- No SMS behaviour or preference was added. Existing notification preferences continue to reflect the server-provided configurable channels.

### Regression coverage and acceptance

- Added `src/__tests__/claimantDashboardRecoveryBatch4.test.ts` to pin visible claims-load recovery, prevention of false empty states, notification retry, suppression of false empty inbox/history states, and preservation of existing API/service reads.
- **Current feature branch:** `feat/claimant-notification-recovery-batch-4`.
- **Source commits:** `52b521649ba8484690c7ccc9419940388d69ee65` (claims recovery), `1d7933c7f0b4ec9f0b1f477eba2924e084db130b` (notification retry/accessibility), `fa08e8ca52e6232cb077da1bb6b03d06b7393315` (regression tests), `80bc724043a3518ab38f9da0aad321598eedc5e3` and `525639ceb15567548fe49256f7320cd4732d0148` (single initial-load error announcement and regression assertion).
- **Acceptance:** exact-head CI, full tests, TypeScript, build and browser/responsive checks are pending. Do not merge until all required checks pass.


## Merge acceptance — Combined Batch 4 Claimant claims and notification recovery (2026-12-01)

- **PR:** #42 — [Improve Claimant claims and notification recovery](https://github.com/Kennedy-Onyango-coder/return4me/pull/42).
- **Merged:** squash merge commit `5126ecff4734fe4fd9c53c5afb828365cba8401c` on `main`.
- **Exact-head CI:** workflow #519 — the exact-head workflow passed; run `46643245474` passed for PR head `373b1b70ffaac3ebd7725205cfa44b70876b70f3`. TypeScript, full test suite, build, browser keyboard/focus, responsive/route, evidence upload and secret guard were successful.
- **Accepted scope:** visible claimant claims-read recovery; notification active/history retry; no false empty state on failed initial reads; no nested duplicate alert.
- Source/CI acceptance does not imply deployment or production readiness.

## Combined Batch 5 — Claimant lost-report list recovery and match retry audit (2026-12-01)

### Confirmed defects and implementation

- **Initial lost-report list failure was misrepresented as an empty account.** `loadReports` set `reports=[]` for any failed list request, after which the view rendered “You haven't reported a lost item yet”. That was inaccurate: a failed read is not evidence that the customer has no reports.
- The failed-read path now preserves `reports === null` on the initial load, suppressing the empty-account state until a successful response establishes a real empty list.
- **Refresh failure discarded previously loaded reports.** The same unconditional reset also erased the last successful list when a later refresh failed. The failure path now leaves the prior list untouched while showing an error and retry action.
- The report-list error banner reuses the existing `loadReports({ isRefresh: true })` path and presents an explicit retry action. No new endpoint or parallel request path was added.
- Audited per-report possible-match failure states: the existing component already distinguishes authentication, forbidden, not-found, rate-limited and transient failures; retry is exposed only for retryable cases, while auth returns to sign-in. No duplicate retry or bypass of the customer rate limiter was introduced.

### Preserved boundaries

- No report creation, report lifecycle, matching/scoring, claim, ownership, item disclosure, Agent contact, geography, rate-limit, API, database, migration, role, permission, session, notification, payment, payout or provider behaviour changed.
- Existing candidate language remains “possible match”; the normal claim/ownership verification remains the only path to establish ownership.
- Agent queue ordering and action eligibility remain server-owned and unchanged.

### Regression coverage and acceptance

- Added `src/__tests__/lostReportsRecoveryBatch5.test.ts` covering initial-load empty-state accuracy, explicit list retry, preservation of last successful data after refresh failure, match error retry policy, and existing claim-navigation boundaries.
- **Feature branch:** `feat/lost-reports-recovery-batch-5`.
- **Source commits:** `276600b596140e85e10d4fc921660d9acbaf86c3` (list recovery and stale-data preservation), `df71a7908371d9cca5f3fb477362d971e6582a49` (initial regression tests), `4d3ba9a3cc68c0e895f03a67874f9a8a69883d1f` (correct failure-branch test boundary).
- **Failed exact-head workflow:** #521 (`46646701548`) at initial PR head `a15cc3ae2f1dc03484da8696011c3c44156fbba5`. TypeScript passed; Vitest reported 6,902 passed, 10 skipped, and one failure in this new test file.
- **Root cause:** the preservation test sliced the component from the failed-result `if` through the later `// Newest first` comment. That range unintentionally included the subsequent successful-result path, where `setReports(list)` is correct. The source failure branch itself did not clear the prior list.
- **Correction:** the test now ends its inspected slice immediately before the successful-result path. It continues to assert that the failure branch does not call `setReports(...)`, sets the error, and clears the refresh indicator. No production component logic was changed for this test-only correction.
- **Second correction failed:** workflow #522 (`46647720917`) at head `1b2c8c67eb65d647e3cccc014a15757e9851c4aa`. TypeScript passed; Vitest again reported 6,902 passed, 10 skipped, and one failure in the same preservation test. The attempted comment-based delimiter was removed by the test's `stripComments` helper, so the delimiter search returned `-1` and the slice included the success path. This was a test-harness defect, not a lost-report component regression.
- **Further correction:** commit `8915e4352aaa6c22a3eabaf29864ae24d48a304c` now bounds the assertion using the explicit `return;` inside the failed-response branch and asserts that both boundary markers were found before inspecting it. This keeps the assertion limited to the actual failure branch and protects against another silent `slice(start, -1)`.
- **Acceptance:** latest exact-head workflow is pending; do not merge until TypeScript, the full test suite, build and browser/responsive checks pass on that exact head.


## Batch 5 acceptance update — Claimant lost-report recovery (2026-12-01)

- **PR:** #43 — [Fix Claimant lost-report loading and refresh recovery](https://github.com/Kennedy-Onyango-coder/return4me/pull/43).
- **Exact-head workflow:** #523, run [46648790630](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46648790630), completed successfully for head `9f1197553e1b6e4eda55e5d3176bb396505e24fe`. The required `Lint, test, build` job completed with success.
- This successful run validates the current PR head before this roadmap-only acceptance update. The roadmap update itself creates a new PR head and must receive its own exact-head CI before merge.
- **Status:** implementation and prior exact-head CI passed; PR remains open and unmerged. No deployment or production-readiness claim is made.
- **Next dashboard work:** continue the Claimant experience audit with claims-progress presentation, found-item match discovery/navigation, notification discoverability/read states, and mobile list/error/empty-state usability. Then complete Agent work-queue context and handover evidence review before the 16-section Admin dashboard audit. Preserve all existing API, authorization, ownership, claim, custody, payment and payout boundaries.


## Merge acceptance — Combined Batch 5 Claimant lost-report recovery (2026-12-01)

- **PR:** #43 — [Fix Claimant lost-report loading and refresh recovery](https://github.com/Kennedy-Onyango-coder/return4me/pull/43).
- **Merged:** squash merge commit `6780f9b23e7bd0770ab855d82acc073e54c9abab` on `main`.
- **Exact-head CI:** workflow #524, run [46650999658](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46650999658), passed for roadmap-update head `a4e4c9cecb4d298faf9dd8410d924fc2a7c3270f`. The required `Lint, test, build` job completed successfully.
- **Accepted scope:** initial lost-report load failures no longer masquerade as an empty account; failed refreshes preserve the last successful list; retry reuses the existing list loader.
- Source/CI acceptance is not deployment or production-readiness evidence.

## Combined Batch 6 — Claimant notification settings and Agent queue context (2026-12-01)

### Confirmed issues and changes

- **Customer notification preferences exposed a retired SMS option.** The customer preference contract now exposes only `email` and `in_app`. Historical SMS delivery rows and old SMS preference records are retained as historical data; they are not shown as current customer settings, and attempts to create a new SMS preference are rejected. The existing notification dispatcher already rejects historical SMS event definitions for live dispatch; no provider call or database migration was added.
- **Preference loading failures were indistinguishable from a genuinely empty preference list.** The Notification Centre now has explicit loading/error/retry feedback, preserves the last successful preferences on refresh failure, and exposes a visible “Notification preferences” label instead of an icon-only entry point.
- **Claim-link copy contradicted the actual route.** The dashboard said a code would be texted to a phone number, while the route sends the claim-link OTP to the signed-in customer's verified email. The copy now accurately describes verified-email delivery.
- **Agent queue reported-date context was too coarse and browser-locale dependent.** Existing `created_at` data is now presented as a semantic `time` element with an en-GB date and time. Invalid/missing values are omitted. No deadlines, queue priorities, sorting, or eligibility are inferred.

### Preserved boundaries

- No database migration, API route, delivery provider call, SMS provider activation, claim/ownership/custody transition, Agent queue ordering, payout/payment action, permission, role or private-data disclosure was added or changed.
- Email and in-app remain the only current customer notification preference channels. Historical SMS ledger rows are not rewritten or deleted.
- The Agent Hub remains presentation-only; it reads only the existing server-provided `created_at` field. No new fetch, local queue ranking, fabricated due date or timer was added.
- Original Return4me branding, English-only UI, low-bandwidth and small-screen constraints remain in force.

### Regression coverage and acceptance

- Updated `src/__tests__/batch1NotificationRoutesHttp.test.ts` and `src/db/__tests__/batch1NotificationUserLayer.test.ts` to assert email-only outbound preferences, rejection of new SMS preference writes, and harmless handling of legacy SMS preference rows.
- Added `src/__tests__/claimantAgentUxBatch6.test.ts` for notification channel policy, preferences recovery, verified-email claim-link copy, and truthful Agent timestamp presentation.
- Extended `src/__tests__/agentDashboardUx13.test.ts` to guard the reported timestamp presentation.
- **Feature branch:** `feat/claimant-agent-ux-batch-6`.
- **Base:** `main` at `6780f9b23e7bd0770ab855d82acc073e54c9abab`.
- **Acceptance:** PR #44 was merged after exact-head workflow #536 (run `46656108461`) passed on `df2e25c4fc9651842dd9fd9b5c8b3ea7ddbc9a42`; see the merge acceptance record below.

### Remaining work after Batch 6

1. Complete the remaining Claimant lifecycle, found-match discoverability, notification read-state and mobile usability audit.
2. Complete the Agent queue/handover evidence and support/work-history contract review.
3. Audit and redesign all 16 Admin sections, preserving Admin/Owner authorization boundaries.
4. Run cross-dashboard regression and independent acceptance. Production readiness remains unapproved.


### Batch 6 CI failure investigation and corrections (2026-12-01)

- **Failed run:** [workflow 46654421529](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46654421529), PR head `27e854044a5cf290971713783abed361760580ff`.
- **Result:** TypeScript passed; test suite reported 5 failed files / 6 failed tests, with 6,906 passing and 10 skipped.
- **Confirmed root cause 1 — real HTTP route-order defect:** the generic GET route `/api/customer/notifications/:id` was registered before the static `/api/customer/notifications/preferences` route. Express therefore treated the word `preferences` as a notification ID and returned the 404 response. The preference route is now registered before the dynamic ID route; the HTTP regression test explicitly asserts status 200 before checking the email/in-app channel contract.
- **Confirmed root cause 2 — stale Agent source-contract tests:** three existing tests asserted the previous date-only JSX and incorrectly prohibited all `toLocaleString` calls. Batch 6 intentionally adds a date-and-time `<time>` element; tests now assert the semantic time element and hour/minute context. The earnings test continues to ensure monetary values use the shared formatter and no currency literal is introduced.
- **Confirmed root cause 3 — old notification tests still wrote SMS preferences:** two legacy producer tests called `setCustomerPreference(..., 'sms', ...)` even though Batch 6 correctly rejects retired channels. They now exercise the existing essential-category protection through the supported email channel; the dedicated legacy-SMS rejection and compatibility tests remain.
- **No weakening of product safeguards:** no SMS delivery was re-enabled, no historical rows were deleted, no essential notification can be suppressed, and no Agent queue or payment behaviour was changed.
- **Corrections pushed:** route-order fix `12e1ee3a`; HTTP regression assertion `47f9eba2`; Agent source-contract test corrections and producer-test channel updates also pushed to this feature branch.
- **Current acceptance:** rerun on the latest PR head is required. Do not merge until TypeScript, all tests, build, browser keyboard/focus, responsive/route, evidence and secret checks pass on the exact same head.



## Merge acceptance — Combined Batch 6 Claimant notifications and Agent queue context (2026-12-01)

- **PR:** #44 — [Improve Claimant notification settings and Agent queue context](https://github.com/Kennedy-Onyango-coder/return4me/pull/44).
- **Merged:** squash merge commit `69c8efde964ac9b451654d80ef683bd14d1f010f` on `main`.
- **Exact-head CI:** workflow #536, run [46656108461](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46656108461), passed on head `df2e25c4fc9651842dd9fd9b5c8b3ea7ddbc9a42`. TypeScript/lint, full tests, build, Chromium keyboard/focus, responsive/route, browser evidence upload and secret guard all passed.
- **Accepted:** customer notification preferences expose email and in-app only; legacy SMS preference rows are retained but not offered or newly writable; preference read errors have retry feedback; claim-link copy accurately describes verified-email delivery; Agent queue reported timestamps use existing server data in semantic en-GB date/time presentation.
- No production deployment, provider delivery, financial operation or production-readiness claim is made.

## Combined Batch 7 — Claimant notification interaction recovery + Admin refresh clarity (2026-12-01)

### Confirmed issues and implementation

- **Notification tab cache contamination:** one shared notification array served both Active and History. If the second tab's read failed, previously loaded rows from the first tab could remain visible under the wrong tab. Batch 7 keeps independent last-successful caches for Active and History; a failure cannot display the other tab's records.
- **Notification open failures were silently swallowed:** the open action now reports a customer-safe error, re-reads server state to account for a response that may have been lost after the server processed the request, and disables duplicate open actions while a request is in flight.
- **Admin refresh scope was ambiguous:** the persistent top-bar action called the existing `GET /api/admin/dashboard` loader, not a refresh for the active section's independently loaded data. Its visible and loading labels now say “Refresh overview” / “Refreshing overview data”. The handler and endpoint are unchanged.

### Preserved boundaries

- No new endpoints, schema, migration, storage, polling, notification provider, SMS, claim transition, payment/payout action, custody action, role, permission or Admin/Owner governance change.
- Notification state remains server-owned; successful data is cached only in component memory for the relevant tab.
- Admin refresh remains bound to the existing overview payload and does not imply that section-specific records were refreshed.
- Original Return4me branding, English-only UI, email + in-app notification policy, and low-bandwidth/mobile constraints remain.

### Regression coverage and acceptance

- Added `src/__tests__/notificationCentreRecoveryBatch7.test.ts` for tab isolation, explicit open failure feedback and duplicate-open protection.
- Added `src/__tests__/adminRefreshScopeBatch7.test.ts` for truthful Admin overview refresh labelling and unchanged endpoint wiring.
- Updated `src/components/customer/NotificationCentre.tsx` and `src/components/admin/shell/AdminTopBar.tsx`.
- **Branch:** `feat/dashboard-ux-batch-7-notification-recovery`.
- **Base:** `main` at `69c8efde964ac9b451654d80ef683bd14d1f010f`.
- **Acceptance:** PR #45 was merged after exact-head workflow #540 (run `46660080290`) passed on `574ebf0e8b81ac2b7b58ad3895c718e9392d757a`; see the merge acceptance record below.

### Next combined batch after Batch 7 acceptance

1. Claimant lifecycle and possible-match discovery/navigation, including mobile list readability and truthful per-item states.
2. Agent queue/handover evidence usability and support/work-history contract audit; implement only against existing authorized APIs.
3. Begin the Admin 16-section operations-centre audit in grouped areas (Finance & Payments, Recovery Operations, Platform Settings, Security & Access), with section-specific refresh/stale/error behaviour and responsive table review.
4. Preserve the existing Admin-only route permissions until the Admin/Owner governance policy is resolved separately.


## Merge acceptance — Combined Batch 7 Claimant notification recovery + Admin refresh clarity (2026-12-01)

- **PR:** #45 — [Improve Claimant notification recovery and Admin refresh clarity](https://github.com/Kennedy-Onyango-coder/return4me/pull/45).
- **Merged:** squash merge commit `0c611ed876f36569f4508fa342bd0456bca4a4de` on `main`.
- **Exact-head CI:** workflow #540, run [46660080290](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46660080290), passed on head `574ebf0e8b81ac2b7b58ad3895c718e9392d757a`. Lint/typecheck, full tests, build, Chromium keyboard/focus, responsive/route acceptance, evidence upload and secret guard all passed.
- **Accepted:** Active and History notification caches are isolated; failed notification opens produce visible error and retry controls and prevent duplicate in-flight opens; the Admin top-bar action accurately identifies the overview snapshot it refreshes.
- No production deployment, provider delivery, financial operation or production-readiness claim is made.

## Combined Batch 8 — Claimant lifecycle + Agent handover evidence + Admin 16-section audit (2026-12-01)

### Claimant — lifecycle clarity, report identity and possible-match discovery

- Every database-backed claim status now has a customer-safe lifecycle explanation alongside its existing label and badge. The descriptions are tied to the existing status vocabulary; no new claim state, action, deadline or transition is introduced.
- Active and historical claims are sorted newest-first using the existing server `created_at` field, without changing server order or state.
- Lost-report cards now lead with the reporter-entered `item_name`, show the category separately, explicitly label reports with a null `category_id` as awaiting classification, and display a last-updated date when it differs from the report date.
- An active report whose possible matches have not yet been checked now visibly says “Not checked yet” before the panel is expanded. Existing rate-limited match lookup, server-owned candidate DTO, read-only matching and public item ownership journey remain unchanged.
- Existing report list retry, match lookup retry, single-expanded-report interaction, 3-report bounded pre-load and 401 session-expiry boundary remain intact.

### Agent — handover evidence usability and API contract audit

- Handover photo preview controls were only revealed on pointer hover. On touch devices and keyboard-only navigation, retake/replace controls were therefore not reliably discoverable. They are now visible, labelled, 44px-minimum actions below the preview: Retake photo, Choose another, and Remove photo.
- The preview now has an explicit attached-state announcement. The photo remains optional; camera, file validation, size/type limits, server-side validation, pickup-code verification order and handover submission are unchanged.
- Audited the Agent operational route modules: the available Agent surface includes queue reads, item verification/drop-off actions, confirm-viewing, confirm-handover and payout-settings operations. No Agent work-history read API/DTO or dedicated support-ticket API/DTO exists in the audited modules. No fabricated history panel, dead support link or unauthorised endpoint was added. A future support/work-history feature requires a separately approved API, access-control, data-retention and product contract.

### Admin — 16-section operations-centre audit

The existing five navigation groups and all 16 registered destinations were reviewed. No section, route, role, permission, endpoint, mutation or Admin/Owner governance rule was changed.

| Section | Existing data/action ownership and audit outcome |
|---|---|
| Overview | Shared `GET /api/admin/dashboard` snapshot; existing loaded-at/stale/error/retry behaviour retained. Top-bar “Refresh overview” remains explicitly scoped. |
| Claims | `ClaimsAdministration` owns its authenticated read and section lifecycle; settlement navigation is passed in from the parent. |
| Ledger | Shared dashboard snapshot plus per-claim settlement-readiness reads; existing password re-authentication, approval reason, confirmation and audit controls retained. Added shared snapshot freshness context. |
| Disputes & Refunds | Dedicated refund-reconciliation read and retry; dispute evidence is loaded on demand. Refresh does not send money or replay a provider request. |
| Payout Integrity | Shared dashboard snapshot plus separately loaded payout-destination-change and unresolved-payout panels; snapshot age/stale warning remains explicit. |
| Payment Webhooks | Dedicated read-only panel with status/category/claim filters, pagination and its own refresh/error states; no callback replay. |
| Agents Hub | Shared dashboard snapshot for directory/filter data; agent document and stranded-item details are separate on-demand reads. Added shared snapshot freshness context. |
| Found Items | Shared dashboard snapshot with existing status/category/flag/search filters and operational actions. Added shared snapshot freshness context. |
| Stranded Items | Dedicated abortable queue read, its own refresh, stale-row preservation and single-item reasoned release confirmation. |
| Lost Reports | Dedicated read-only `LostReportsAdministration` panel; no report-editing control introduced. |
| Manual Review | Shared dashboard snapshot plus existing category/assignment candidate reads and audited correction flow. Added shared snapshot freshness context. |
| Notification Outbox | Dedicated bounded read, filters and explicit confirmation for eligible message retry; message retry never replays the business action behind it. |
| Categories & Fees | Dedicated category/proposal reads, fee-engine preview and existing category governance actions retained. |
| Payment Strikes | Dedicated list read/reload and existing claimant-strike controls retained. |
| Audit Log | Dedicated bounded newest-first, read-only audit panel; no edit/delete action. |
| Security & Access | Existing 2FA and controlled administrator-provisioning flows retained; no access widening. |

- The four additional snapshot-backed sections (Agents Hub, Found Items, Ledger, Manual Review) now show the time of the last successful dashboard read, active refresh state, and explicit stale warning after a failed refresh. This component never claims that independently loaded child panels have been refreshed.
- Existing wide tables remain inside named, keyboard-focusable horizontal scroll regions; existing child panels continue to own their filters, pagination, loading, empty, stale and retry states.
- Existing five groups remain Finance & Payments, Recovery Operations, Platform Settings, and Security & Access, plus Overview. The 16-section count and guarded render coverage are regression-tested.

### Preserved boundaries

- No new endpoint, schema, migration, external service, provider call, polling loop, storage, claim/custody transition, payment/payout action, notification channel, role or permission change.
- No customer-facing AI or escrow language; no SMS; customer notifications remain email and in-app only.
- Original Return4me logo, brand palette, English-only UI, low-cost Android and low-bandwidth constraints remain.
- Admin routes remain Admin-only pending separate, explicit Admin/Owner governance approval.
- No production deployment or production-readiness claim.

### Regression coverage and acceptance

- Added `src/__tests__/dashboardCrossSurfaceBatch8.test.ts` for Claimant lifecycle ordering, report identity/unclassified state, possible-match discoverability, Agent handover photo controls/API gap, all 16 Admin sections and dashboard snapshot freshness.
- Extended `src/__tests__/claimStatusVocabulary.test.ts` so every database claim status must have a non-empty, non-raw customer-facing explanation.
- Updated `src/components/claimStatus.ts`, `src/components/CustomerDashboard.tsx`, `src/components/customer/LostReportsSection.tsx`, `src/components/customer/PossibleMatches.tsx`, `src/components/AgentView.tsx`, and `src/components/AdminView.tsx`.
- Added `src/components/admin/shared/AdminSnapshotFreshness.tsx`.
- **Branch:** `feat/dashboard-cross-surface-batch-8`.
- **Base:** `main` at `0c611ed876f36569f4508fa342bd0456bca4a4de`.
- **Acceptance:** exact-head CI, lint/typecheck, full tests, build, Chromium keyboard/focus, responsive/route, evidence and secret checks pending. Do not merge until all required checks pass on the same head.

### Next work after Batch 8

1. Define a separate, approved Agent support/work-history API and UI contract (if required), including ownership, safe fields, pagination, retention and email/in-app notification behaviour.
2. Continue Admin operational testing against synthetic data and verify each section's real endpoint freshness and permission boundaries.
3. Conduct independent end-to-end acceptance of the three dashboards, then a separate production-readiness review.

## Batch 8 CI failure investigation and correction — 2026-12-01

- **PR:** #46, branch `feat/dashboard-cross-surface-batch-8`.
- **Failed exact-head run:** workflow #542, run `46664515120`, head `ef6a9231a313e47e9f0c9c8108c6ea4bc374a558`.
- **Result:** dependency installation passed; `npm run lint` / TypeScript passed; Vitest reported 3 failed test files / 3 failed tests, 388 passed files, 6,923 passed tests and 10 skipped. Build and browser/responsive/secret checks were skipped because the test step failed.
- **Failure 1:** `claimStatusVocabulary.test.ts` rejected the ordinary English word `rejected` when it appeared in the valid customer-facing explanation for the `rejected` status. The assertion now rejects raw status equality and snake-case tokens rather than legitimate English wording.
- **Failure 2:** `dashboardCrossSurfaceBatch8.test.ts` had a brittle exact-string assertion for active/historical claim ordering. The corrected assertion normalizes whitespace and checks that both lists use `.sort(newestFirst)`.
- **Failure 3:** the same cross-surface test expected a documentation sentence on one line. The component comment wraps the sentence across lines; the corrected assertion normalizes whitespace before matching it.
- **Correction scope:** test assertions only. No application component, API, database, role, permission, claim/custody, payment, payout or notification behaviour was changed to silence the failures.
- **Acceptance:** corrected PR head must pass lint/typecheck, the full test suite, build, Chromium keyboard/focus, responsive/route, evidence and secret checks on that same exact SHA. Do not merge before all required checks pass.


## Batch 8 workflow #544 follow-up — 2026-12-01

- **Run:** #544 (`46666246269`), exact head `ebed757719a7f6f0def6e19457ac001cc68e998a` — failed in Vitest; dependency installation and TypeScript/lint passed. Build, Chromium and responsive acceptance were skipped.
- **Failure 1:** legacy `customerDashboardUx08.test.ts` still asserted the old unsorted `activeClaims` and `historyClaims` expressions. The implementation intentionally sorts both lists newest-first; update the stale assertions to require `.sort(newestFirst)`.
- **Failure 2:** the Batch 8 freshness assertion attempted whitespace normalization with an incorrectly escaped regular expression, so the line break in the component comment remained. Replace it with a regex that explicitly accepts whitespace and the comment-line `*` separator.
- **Counts:** 2 failed test files / 2 failed tests; 389 passed test files; 6,924 passed tests; 10 skipped.
- **Scope:** update only regression assertions to accurately describe implemented sorting and wrapped documentation. Do not alter product behaviour or weaken permissions, privacy, financial controls or notification boundaries.
- **Next acceptance:** run full workflow on the corrected exact head; require all tests, build, browser keyboard/focus, responsive/route, evidence and secret checks to pass before merge.


## Category verification and Admin-owned pricing rebuild — implementation checkpoint

**Approved design:** Finder submits a mandatory photo and item details without selecting a category or seeing category/item pricing. Server-side photo analysis may suggest only an active category. The assigned Agent physically inspects the item, confirms or changes the category, and may propose a missing category. Admin/Owner approve proposals, create the active category and configure its recovery price. Agent requests cannot set prices.

### Source changes implemented
- [x] Added separate untrusted photo suggestion ID and confidence fields, with runtime migration and SQL bootstrap parity.
- [x] Finder report never trusts a client category or price; it persists no final category and no report-time price. Photo classification is performed server-side and saved separately. Optional Finder category proposals are stored separately after the report exists.
- [x] Finder UI offers neutral item-type selection/suggestion and optional category proposals without displaying fees. The Finder-selected category and photo suggestion remain separate, unverified values.
- [x] Removed category fees and payout shares from the public category DTO used by Finder/Agent.
- [x] Agent verification pre-fills the photo suggestion, allows correction, requires physical inspection, and calculates the fee only from the active Admin/Owner category configuration.
- [x] First verified category/price snapshot is stored with the item; historical locks are preserved. Sensitive-document handling follows the Agent-selected category.
- [x] Added assigned-Agent category proposals; Admin/Owner review and existing category-creation/pricing controls remain the only activation path.
- [x] Claim creation and payment use the verified category; new unclassified reports cannot become claimable without a positive locked fee.
- [x] Claimant-safe views expose the verified category label and item-specific locked fee/splits; the Finder report and public category list do not expose category pricing.
- [x] Social publication now requires an Agent-verified category, positive locked fee and no outstanding Admin review. Facebook/Telegram templates use a modern verified-item layout and omit prices/payout shares.

### Acceptance still pending
- [ ] TypeScript/lint, full unit/integration suite, migration checks, production build and browser workflows on the exact PR head.
- [ ] Regression coverage for unclassified report, photo suggestion unavailable, Agent correction, Agent proposal, Admin approval/category pricing, price lock immutability, claimant fee display, social fail-closed and social privacy.
- [ ] Verify the 47-county report workflow, photo privacy/Backblaze storage, existing payment reconciliation and historical claims remain unchanged.
- [ ] Independent acceptance and production release authorization remain separate; no production actions are authorized by this implementation.


## Finder-to-Agent-to-Admin-to-Claimant-to-social closure — follow-on batch

**Trace status:** source-level integration repairs are in progress on `feat/finder-agent-admin-social-e2e` after PR #55 was merged.

- Finder document type now crosses the report API and is available to Agent/Admin as explicitly unverified context.
- Agent queue and Admin dashboard use separate safe DTOs. Agent does not receive Finder contacts, raw OCR identity, hashes, tracking tokens, GPS or financial data. Admin receives category provenance, suggestion confidence and allow-listed non-sensitive attributes without raw Finder OCR or full document numbers.
- Agent physical verification writes document-number HMACs and masked public clue variants, not plaintext. New successful verification clears legacy OCR identity columns and stores audit identity values as HMACs.
- Claimant views receive a safe non-sensitive item name; sensitive item attributes and identity details remain private.
- Admin review cannot overwrite an Agent-verified category. Releasing a previously held, already Agent-verified item now resumes the same guarded social publisher.
- Existing category proposal lifecycle remains Finder/Agent proposal → Admin/Owner decision → Admin-priced category creation → Agent refreshes categories on opening verification.

**Still required before acceptance:** controlled historical plaintext scrub plan, exact-head CI, disposable PostgreSQL migration run, provider/sample-image tests, security and authorization tests, browser/device and accessibility acceptance, and confirmation that all social platforms record a successful/failed/paused attempt correctly. No production operation is authorised.


### Claimant matching and social retry integrity (follow-on batch)

- The Finder's non-sensitive item name is included in claimant lost-report text corroboration and is displayed in both possible-match cards and the authenticated Customer Dashboard claim summary. Sensitive-document labels remain excluded. Finder structured attributes remain visible only to Agent/Admin and are not used as automated matching evidence until a separately Agent-verified attribute set exists.
- Social publishing under the global pause now records idempotent retryable platform rows, visible in the Admin Social Publication Monitor. Automatic retries re-check Agent custody, Admin hold, physical verification, verified category and locked fee before any provider call.
- Admin review cannot release an Agent-held item to publication until the verified category and positive locked recovery fee are present. A released held item re-enters the existing publisher; existing retryable rows remain subject to the idempotent retry sweep.
- Both initial found notices and later reunited notices are visible to Admin when deferred by the global pause.


**Open governance gap:** no Owner-only verified-category correction/repricing workflow currently exists. The manual Admin review path is fail-closed and cannot overwrite an Agent-verified category. A dedicated workflow needs explicit Owner authority, mandatory reason/audit, safe fee re-locking and defined treatment of existing claims/payments before it can be implemented.
