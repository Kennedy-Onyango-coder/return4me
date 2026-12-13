# Group E — claimant account audit

**Audit performed before implementation.** Base `main`: `3374db0398d5a325135021abfd699b2f2ebf3dde`. Branch: `group-e-claimant-account`.

## Sources compared

Drawings:
- `design/return4me-design-handoff/reference/jsx/Claimant--overview.tsx`
- `design/return4me-design-handoff/reference/jsx/Claimant--claims.tsx`
- `design/return4me-design-handoff/reference/jsx/Claimant--claims-paying.tsx`
- `design/return4me-design-handoff/reference/jsx/Claimant--claims-paid-code.tsx`
- `design/return4me-design-handoff/reference/jsx/Claimant--lost.tsx`
- `design/return4me-design-handoff/reference/jsx/Claimant--profile.tsx`
- `design/return4me-design-handoff/styles/pages/account.css`

Live implementation:
- `src/components/CustomerDashboard.tsx`
- `src/components/customer/ClaimPaymentAction.tsx`
- `src/components/customer/NotificationCentre.tsx`
- `src/components/customer/PossibleMatches.tsx`
- `src/components/customer/LostReportsSection.tsx`
- `src/components/customer/CustomerAccountSecurity.tsx`

Parity configuration is `design/return4me-design-handoff/tools/parity.config.mjs`.

## Live information architecture

- `CustomerDashboard.tsx:92-97`: live sections are exactly `overview`, `lost`, `claims`, `notifications`, `security`; section is preserved in `?section=`.
- `CustomerDashboard.tsx:500-546`: labelled account navigation and one page-level `h1`.
- `CustomerDashboard.tsx:652-685`: dispatch for lost, security, notifications and claims.
- The drawn Profile state maps to live Security. Claims-paying and claims-paid-code are states within Claims, not routes.
- Preserve Notifications as a live-only section. There is no “Items you found” tab; do not add one.

## Element-by-element disposition

Legend: **TO IMPLEMENT** = reproduce the drawn structure using existing live data/actions. **LIVE-ONLY** = retain existing live capability/copy not represented in the drawing. **DRAWN-NOT-LIVE** = inert or unsupported drawing affordance; do not invent behaviour.

| Board | IMPLEMENTED / TO IMPLEMENT | LIVE-ONLY (retain) | DRAWN-NOT-LIVE (do not build) |
|---|---|---|---|
| Claimant overview (reference JSX lines 8-326) | Account header/brand, section navigation, greeting/next-step panel, four KPI cards, claim summary/status/timeline, payment panel through the existing payment action, possible-match cards from real match data. | Notifications centre; security/session/data controls; claim refresh/retry and authoritative claim/payment status; loading/error/empty states. | Hardcoded identity, claim/item refs, locations, dates, totals, match counts and payment values; inert header notification bell; static M-Pesa input/button as a replacement for live payment flow. |
| Claimant claims (reference JSX lines 8-~220) | Claims list/detail hierarchy, claim status and timeline from real claim records. | Refresh/error/empty handling, ownership/auth guards, payment lifecycle messages and recovery behaviour. | Sample claim references, agent/item details, amounts, dates/statuses and unbound action affordances. |
| Claimant claims-paying (reference JSX lines 8-~220) | Claims layout in unpaid state, wired to existing `ClaimPaymentAction`. | Payment-session expiry/retry, payer-phone validation, claim-window and escrow disclosures. | Drawing-only editable payment field/button as a new endpoint or payment mechanism; sample payment values. |
| Claimant claims-paid-code (reference JSX lines 8-~230) | Claims layout in paid/escrow/collection-code state; render only server-authorized code state through existing contract. | Existing claim status/authorization and code visibility rules. | Static example collection code, fake countdown/progress or invented code lifecycle. |
| Claimant lost (reference JSX lines 8-~150) | Lost-report list, report summary, possible-match state/cards; create/edit only through existing handlers. | Existing report wizard, bounded match fetching, loading/error/retry/empty states, session-expiry handling and match-not-confirmed warnings. | Static report refs, locations, dates, candidates and match labels; invented match scoring or endpoints. |
| Claimant profile (reference JSX lines 8-~120) | Profile/security visual hierarchy mapped to live Security; existing name update and verified email/phone change flows. | Signed-in devices, revoke-other-sessions, data export, email verification requirements and security notices. | Drawing-only preference toggles unless an existing API/handler is confirmed; sample name/phone and direct unverified identity editing. |

## Exact LIVE-ONLY and DRAWN-NOT-LIVE evidence

- **LIVE-ONLY notifications:** `CustomerDashboard.tsx:92-97,119-123,671-683`; `NotificationCentre.tsx:228-407` (active/history tabs, preferences, read state, server-backed notifications). Keep this capability even though there is no separate notification artboard.
- **LIVE-ONLY account security:** `CustomerAccountSecurity.tsx:224-325` (profile details, verified identity change, signed-in devices, session revocation, data export). Preserve all copy and safeguards.
- **LIVE-ONLY lost-report behaviour:** `LostReportsSection.tsx:148-210,216-269,286-371,419-527`; `PossibleMatches.tsx:197-239,242-358` (bounded match loading, honest error states, “not confirmed as yours” language).
- **LIVE-ONLY payment protections:** `ClaimPaymentAction.tsx:393-476` (validated payer number, status polling/retry, claim/payment-session windows, escrow disclosure). Do not replace with static artboard controls.
- **DRAWN-NOT-LIVE notification bell:** `Claimant--overview.tsx:22-28`, a static button with no handler. Keep the actual notifications section separately; do not invent a header action.
- **DRAWN-NOT-LIVE sample profile/payment/claim values:** `Claimant--overview.tsx:30-34,92-148,161-170,194-260,273-326`; equivalent sample values occur in claims/payment boards. Bind only real account/claim data; never expose unmasked identity numbers or document images.
- **DRAWN-NOT-LIVE profile preference toggles:** `Claimant--profile.tsx:93-108`. Wire only if an existing preferences API/handler is confirmed; do not invent persistence.

## Guard and parity plan

- Preserve existing customer auth, claim/payment, lost-report, notifications and account-security guards. Re-pin only selectors/structure that must change; retain every behavioural assertion and document each touched guard and reason.
- Group E states: `Claimant--overview`, `Claimant--claims`, `Claimant--claims-paying`, `Claimant--claims-paid-code`, `Claimant--lost`, `Claimant--profile`. Use the existing routes/fixtures in parity config. No masks authorized by this audit.
- DONE GATE still includes Group D states and previous ReportLost, ReportFound, Home, Browse and ItemDetail re-runs, the complete specified test matrix and green CI. Pixel parity remains unverified until executed at 1440px and 390px.

## Non-negotiable constraints

No endpoint, route, prop, callback, navigation target, validation, auth, audit, test contract, role, payment/payout policy, production config, workflow or migration changes. No public identity/document data. One `h1`, labelled landmarks, visible focus, no horizontal overflow at 390px–1440px. No emoji. No other group work after Group E.

## Styling protection

`design/return4me-design-handoff/styles/pages/account.css` and `src/styles/r4m-ui/pages/account.css` must remain byte-identical. All live styling changes belong only in the new `src/styles/r4m-ui/claimant-overrides.css`.


## Implementation guard re-pins (no behavioural assertion removed)

- `src/__tests__/customerDashboardOverview.test.ts`: changed the former “no href attributes” assertion because the drawn account shell requires fixed navigation links. The replacement asserts the exact static destinations `/`, `/lost` and `/report-lost`, and rejects dynamic customer/claim-derived hrefs. The same suite still asserts one page h1, the existing claims endpoint sequence, no dashboard-owned lost-report read, masked phone, one sign-out handler, and allowlisted section URL state.
- `src/__tests__/customerDashboardUx08.test.ts`: updated the expected navigation order to `overview → claims → lost → security → notifications`, matching the drawing while retaining all five live destinations; updated the heading assertion to recognize the overview greeting with the section-table title used for every other section. Existing assertions for one h1, five labelled sections, keyboard-operable section buttons, one nav map, focus/ARIA structure, customer-name outline, masked phone, no browser storage, approved copy, and the next-step derivation remain.
- No test file or behavioural assertion was deleted. No endpoint, request order, callback, authentication boundary, or customer-safe DTO was changed.


## CI failure repair — responsive and icon contracts

The first Group E full-suite run (workflow `48499731182`, commit `b4f2581`) failed five assertions in four test files. The failures exposed real integration drift and one overly broad source-count assertion; they were not waived:

- Restored the reviewed mobile account-section strip as a horizontally scrollable, button-based navigation at widths up to 900px. The existing desktop rail remains vertical. The one-file exception in `responsiveUxBatchC.test.ts` is now satisfied by the actual nav markup, not by changing the guard.
- Restored the exact 236px desktop rail contract in `claimant-overrides.css` and declared the matching responsive grid utility in the layout markup; the existing 900px breakpoint still stacks the layout.
- Kept the live combined claims summary available to assistive technology as a screen-reader summary alongside the visible KPI cards; it continues to derive only from the already-loaded active/history claim arrays.
- Corrected the two icon accessibility tests to count actual JSX icon elements and assert each one has `aria-hidden="true"`. The avatar remains separately hidden from assistive technology because its initials duplicate the adjacent customer identity. The exact ten-icon expectation in `customerDashboardUx08.test.ts` remains unchanged.
- No API calls, endpoint paths, callbacks, authentication, payment, report, notification or security behaviour changed.

Re-run is in progress on the latest branch head. No merge is authorized until the complete workflow and the Group E parity gate pass.

## Step 3 claimant parity work — current implementation

- The account artboard owns the only visible account header. `DashboardShell` no longer adds its generic dark header, main padding or generic footer around `/account`; agent and admin shell variants are unchanged.
- The existing appearance preference control remains available in the claimant header and on the signed-out account gate. Its state and persistence remain App-owned.
- The Overview now renders the first active claim through the existing `renderClaimCard` and `ClaimPaymentAction`, so its payment state/action remains server-authoritative.
- The Overview reuses the single `LostReportsSection` instance in compact `summaryOnly` mode for real possible-match candidates. The component still owns `listMyLostReports`, its bounded sequential match lookups and the existing candidate DTO. Switching Overview ↔ Lost changes presentation only; it does not mount a second component or introduce an endpoint.
- `dashboardShellBoundary.test.ts` now pins the claimant-only shell chrome exception. `customerDashboardOverview.test.ts` pins the claim card and summary-mode match surface while retaining the original one-heading, masked-identity, fixed-navigation and no-dashboard-owned-lost-report-read assertions.
- The two account artboard stylesheets were checked byte-for-byte before this work and remain untouched. All new live styling stays in `src/styles/r4m-ui/claimant-overrides.css`.
- The six-state parity command is now part of CI: `node design/return4me-design-handoff/tools/design-parity.mjs --only Claimant`, followed by a report of every >2% 60px band. The threshold remains 2%; no masks are configured.

Parity status is pending the full CI run on the current Step 3 PR head. No measurement is claimed PASS until that run reports it at both 1440px and 390px.
