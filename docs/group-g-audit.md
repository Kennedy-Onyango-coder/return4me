# Group G audit — StaffAuth and Support

Base: `main` at `23026253e4935a8d637cea43611593d251afd69d`.
Branch: `group-g-staff-support`.

Audit rule: reference files are read-only acceptance artifacts. No reference JSX, HTML,
mockup-source, or page CSS has been changed. Group F files and the protected AgentView
source are not modified.

## StaffAuth — all eight states

Live sources read: `src/components/AdminView.tsx` (admin credential and pending-2FA
handlers at lines 1680–1759; session-expiry handling at 1188–1194, 1350–1357 and
1624–1630), `src/components/AgentView.tsx` (read-only audit; existing agent OTP
request/resend/verify handlers at lines 239–385 and 451–530; signed-out form at
944–1059), and `src/App.tsx` (route/shell ownership at lines 768–870 and
1027–1095). The explicit Group G exclusion prohibits editing AgentView or agent/*.

| State | Drawn elements / controls | Classification and live evidence |
|---|---|---|
| admin-password | Email, password, Continue, reset guidance, admin-only disclosure | TO IMPLEMENT in AdminView presentation. Existing POST `/api/auth/admin-login` with `username` + `passcode` is the authoritative flow (AdminView.tsx:1690–1718); do not alter payload or auth rules. |
| admin-2fa | One-time code, verify, admin identity context | IMPLEMENTED behaviour / TO IMPLEMENT drawn presentation. Existing pending token and POST `/api/auth/admin-login/verify-2fa` (AdminView.tsx:1715–1758). |
| admin-error | Inline error state | IMPLEMENTED behaviour / TO IMPLEMENT drawn presentation. Existing `authError` state and catch paths (AdminView.tsx:1690–1758). |
| admin-locked | Locked / rate-limited state | LIVE-ONLY response semantics must be preserved. Existing login failure is surfaced through `authError` (AdminView.tsx:1690–1713); no new lockout rule or client-side lockout is authorised. Server response wording/state needs endpoint audit before claiming a distinct lockout state. |
| admin-expired | Expired session notice | IMPLEMENTED behaviour / TO IMPLEMENT drawn presentation. Existing 401/403 paths clear token and set expiry copy (AdminView.tsx:1188–1194, 1350–1357, 1624–1630). |
| agent-phone | Phone input, send-code action, resend timing disclosure | IMPLEMENTED live flow, presentation-only port required. Existing sign-in request uses POST `/api/auth/request-otp` with phone only (AgentView.tsx:239–357); existing registration is a separate live mode and remains untouched. |
| agent-code | Email code, verify, resend, use-different-number | IMPLEMENTED live flow, presentation-only port required. Verify uses POST `/api/auth/verify-otp` (AgentView.tsx:451–510); resend reuses the rate-limited request endpoint (AgentView.tsx:359–385). |
| agent-error | Generic account-agnostic error and delivery guidance | IMPLEMENTED live semantics / TO IMPLEMENT drawn presentation. Existing `authError` and static anti-enumeration disclosure (AgentView.tsx:944–1059). |

**Scope constraint / decision:** AgentView is expressly protected by the user. Its existing
signed-out flow can be styled only from an enclosing App wrapper and scoped CSS; adding a
new resend timer or changing its markup/handlers would violate the explicit no-touch rule.
No new timer, auth endpoint, credential rule, role guard, or 2FA rule is introduced here.

## Support — all ten states

Live sources read: `HelpView.tsx` (public help and contact facts, component starts at
line 1; root at line 145 onward), `PrivacyView.tsx` (published legal text and privacy
request OTP handlers at lines 31–104 and legal content through line 603),
`TermsView.tsx` (published terms and anchor behaviour at lines 22–263),
`CustomerActivationView.tsx` (activation states and one-use semantics at lines 56–185),
`AgentActivationView.tsx` (verified-vs-operational distinction at lines 75–230),
`ErrorBoundary.tsx` (captured error, Sentry reporting and reload at lines 16–75),
and `App.tsx` (activation routes at lines 987–1025; legal/help routes at lines
1120–1170; public shell/footer at lines 909–917 and 1200 onward).

| State | Drawn elements / controls | Classification and live evidence |
|---|---|---|
| help | Header/nav, search, FAQ cards/disclosures, contact methods | TO IMPLEMENT drawn layout around live HelpView. Keep real FAQ and contact text (HelpView.tsx:1–284); no unsupported phone number or service-hour promise is to be added. |
| privacy | Legal heading, policy sections, data-rights request controls | TO IMPLEMENT layout only; all real published legal text and OTP verification behaviour remain unchanged (PrivacyView.tsx:31–104, 105–603). |
| terms | Legal heading and numbered terms | TO IMPLEMENT layout only; retain exact published legal text and anchor behaviour (TermsView.tsx:22–263). |
| activate-loading | Loading indicator and status text | IMPLEMENTED live state (CustomerActivationView.tsx:56–122; AgentActivationView.tsx:75–150). |
| activate-success | Customer activation success, sign-in/exit actions | IMPLEMENTED live state (CustomerActivationView.tsx:127–185). |
| activate-expired | Invalid/used/expired link notice | IMPLEMENTED live state; one-use generic failure wording is security-sensitive and retained (CustomerActivationView.tsx:143–185). |
| agent-activated | Email verified, approval/operational distinction | IMPLEMENTED live state; verified does not mean approved (AgentActivationView.tsx:173–230). |
| not-found | 404 title, return-home navigation | TO IMPLEMENT. No dedicated not-found view identified in App.tsx route rendering (lines 925–1200); route parser fallback must be inspected before wiring. |
| crash | Error heading, details, reload | IMPLEMENTED live boundary with Sentry capture and reload (ErrorBoundary.tsx:16–75); TO IMPLEMENT drawn presentation. |
| offline | Offline status/notice | TO IMPLEMENT. No dedicated offline-notice component was found in the current source tree during this audit; must not invent a retry/network action. |

## Existing app shell and styles

- Existing page CSS for `staff-auth` and `support` is already imported by
  `src/index.css:22–27`; mirrored `pages/*.css` files remain untouched.
- Support legal/help and both activation routes now have an enclosing
  `R4mPage page="support"` in `src/App.tsx`, so the existing support artboard CSS
  can scope to the correct page root. This is the first wiring step, not a claim
  that the full board port or visual parity is complete.
- Activation currently uses the public shell (App.tsx:987–1025), and Help/Privacy/Terms
  render inside the public shell (App.tsx:1120–1170). The artboard includes a header
  for Support content; the activation artboards must be checked individually for
  their intended shell/footer. Do not globally remove public chrome without that
  per-state comparison.
- No references were changed. No element has been classified DRAWN-NOT-LIVE yet;
  the help-board sample phone number and reply-hours are not live content and will
  be omitted from the live port, with correction-log evidence before any permitted
  reference correction is considered.

## Group G implementation update — shell and guard preservation

- `src/App.tsx` now derives `staffAuthEntry` only for signed-out `agent` and
  `admin` views. In those states the public navigation and footer are not rendered,
  and the public main frame uses the full-bleed branch. Authenticated dashboards
  still render through the existing DashboardShell and are unchanged.
- The unauthenticated AdminView root receives `r4m-ui` and
  `data-r4m-page="staff-auth"` only when `token` is absent. The agent route uses
  `R4mPage page="staff-auth"` only when `agentToken` is absent. AgentView itself
  remains unmodified.
- Support routes retain the public navigation/footer and use the `support` page
  scope. The copied CSS sheets remain unchanged; Group G presentation bridges live
  markup in `src/styles/r4m-ui/group-g-overrides.css`, imported at the end of
  `src/index.css`.
- Existing guard assertions re-pinned to the new scope without removing their
  behavioural checks:
  - `src/__tests__/adminConsoleUx15H.test.ts`: still checks the admin root's
    `fade-in` containing-block class and fixed lightbox geometry; now asserts the
    conditional StaffAuth class and data attribute.
  - `src/__tests__/r3PublicJourneyArtboard.test.ts`: activation root assertions
    now expect the Support page scope; activation endpoints, verified-pending
    distinction, account auth endpoints, and Help/Privacy/Terms content assertions
    remain.
  - `src/__tests__/r5AdminConsoleArtboard.test.ts`: still asserts AdminView is
    mounted in the admin artboard and retains the authenticated console shell;
    root assertion now accounts for the conditional StaffAuth scope.
- New source-contract tests:
  - `src/__tests__/groupGSupportScope.test.ts`
  - `src/__tests__/groupGMotionContract.test.ts`

No endpoint, request body, auth rule, role guard, token storage, rate limit,
anti-enumeration response, activation-token handling, or legal copy was changed.
