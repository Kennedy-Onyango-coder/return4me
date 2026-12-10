# Group G audit — StaffAuth and Support

Base: latest `main` at `8f3d616fc6d997f443d3f5be226dfe4430e0873e` (branch compare reports `behind_by: 0`).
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
| admin-password | Email, password, Continue, reset guidance, admin-only disclosure | PARTIAL: live auth flow now uses the drawn patterned green stage, external brand lockup, 460px white card, shield heading and recorded-access footer. Existing username/password labels and live access-restriction disclosure remain visible; exact pixel parity and remaining copy/spacing checks are still open (AdminView.tsx auth gate). Existing POST `/api/auth/admin-login` with `username` + `passcode` is the authoritative flow (AdminView.tsx:1690–1718); do not alter payload or auth rules. |
| admin-2fa | One-time code, verify, admin identity context | Existing pending-token and verify-2FA flow retained; the card now switches to the drawn Two-step check hierarchy. Wrong-code error remains inline. Test-only fixture reaches this state without changing the endpoint or code length. Existing pending token and POST `/api/auth/admin-login/verify-2fa` (AdminView.tsx:1715–1758). |
| admin-error | Inline error state | Existing generic credential error remains inline with the password form; test-only 401 fixture reaches the state. The server's anti-enumeration response is preserved. Existing `authError` state and catch paths (AdminView.tsx:1690–1758). |
| admin-locked | Locked / rate-limited state | IMPLEMENTED from the existing server rate limiter only: AdminView switches to the drawn lockout card on HTTP 429 from the existing admin password or 2FA endpoint, reads the server's `RateLimit-Reset` / `Retry-After` response header for the countdown, and returns to sign-in when that countdown expires. It adds no client attempt threshold, new server rule, endpoint, or auth policy (AdminView.tsx auth handlers; src/server.ts `adminLoginLimiter`). If the response supplies no usable reset header, no countdown is fabricated; the state remains visibly rate-limited until the page is reloaded or the server accepts another attempt. |
| admin-expired | Expired session notice | IMPLEMENTED behaviour / TO IMPLEMENT drawn presentation. Existing 401/403 paths clear token and set expiry copy (AdminView.tsx:1188–1194, 1350–1357, 1624–1630). |
| agent-phone | Phone input, send-code action, resend timing disclosure | App-owned full-bleed split photo/form frame now matches the board; the existing phone input and request-OTP flow remain in AgentView unchanged. The in-page registration mode remains reachable and is retained as live-only behaviour. Existing sign-in request uses POST `/api/auth/request-otp` with phone only (AgentView.tsx:239–357); existing registration is a separate live mode and remains untouched. |
| agent-code | Email code, verify, resend, use-different-number | Same split frame; existing emailed-code, verify, resend and different-number controls remain unchanged. Live OTP is four digits (not the six drawn) and server does not return remaining attempts; these values are not fabricated. Verify uses POST `/api/auth/verify-otp` (AgentView.tsx:451–510); resend reuses the rate-limited request endpoint (AgentView.tsx:359–385). |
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
| help | Header/nav, search, FAQ cards/disclosures, contact methods | PARTIAL: live multiword search filters all seven factual help sections; heading and search geometry are aligned, contact methods remain real. FAQ accordion/card composition and full 1180px content layout still require exact parity work (HelpView.tsx:1–284). |
| privacy | Legal heading, policy sections, data-rights request controls | PARTIAL: legal title, responsive sticky contents rail and article card added; all 10 section anchors point to original published copy. Existing data-erasure OTP/consent handlers are unchanged (PrivacyView.tsx:31–104, 105–603). Exact pixel parity remains unmeasured. |
| terms | Legal heading and numbered terms | PARTIAL: responsive sticky contents rail and article card added with 13 section anchors; exact terms copy, fee-schedule anchor and one-shot scroll behaviour retained (TermsView.tsx:22–263). Exact pixel parity remains unmeasured. |
| activate-loading | Loading indicator and status text | IMPLEMENTED live state; shared Loader2 spinner is mapped to the source `r4m-spin 1s linear infinite` timing and reduced-motion override. Browser audit uses a test-only pending fetch to hold this state (CustomerActivationView.tsx:56–122; AgentActivationView.tsx:75–150). |
| activate-success | Customer activation success, sign-in/exit actions | IMPLEMENTED live state (CustomerActivationView.tsx:127–185). |
| activate-expired | Invalid/used/expired link notice | IMPLEMENTED live state; one-use generic failure wording is security-sensitive and retained (CustomerActivationView.tsx:143–185). |
| agent-activated | Email verified, approval/operational distinction | IMPLEMENTED live state; verified does not mean approved (AgentActivationView.tsx:173–230). |
| not-found | 404 title, return-home navigation | TO IMPLEMENT. No dedicated not-found view identified in App.tsx route rendering (lines 925–1200); route parser fallback must be inspected before wiring. |
| crash | Error heading, recovery actions, support guidance | PARTIAL: existing ErrorBoundary still captures to Sentry and preserves reload; fallback now uses the drawn centred 560px recovery card, alert icon, heading, recovery actions, and collapsed technical details. Exact drawn support guidance and reference-only sample error ID are not fabricated; pixel parity remains to be measured (ErrorBoundary.tsx; group-g-overrides.css). |
| offline | Offline status/notice | TO IMPLEMENT. No dedicated offline-notice component was found in the current source tree during this audit; must not invent a retry/network action. |

## Existing app shell and styles

- Existing page CSS for `staff-auth` and `support` is already imported by
  `src/index.css:22–27`; mirrored `pages/*.css` files remain untouched.
- Support Help, Privacy, Terms, both activation routes, 404, crash and offline states have an enclosing
  `R4mPage page="support"` in `src/App.tsx`, so the existing support artboard CSS
  can scope to the correct page root. Help has a live multiword search field; Privacy and Terms use a shared responsive contents-rail/article-card structure; the static HTTP 404 document matches the 404 artboard; the offline overlay preserves the mounted route on reconnect; and the existing ErrorBoundary now uses the drawn recovery-card hierarchy. These are incremental ports, not a visual-parity claim. These are incremental ports, not a visual-parity claim.
- Activation currently uses the public shell (App.tsx:987–1025), and Help/Privacy/Terms
  render inside the public shell (App.tsx:1120–1170). The artboard includes a header
  for Support content; the activation artboards must be checked individually for
  their intended shell/footer. Do not globally remove public chrome without that
  per-state comparison.
- No references were changed. The repeated artboard-only `SCREEN` tablists are classified DRAWN-NOT-LIVE;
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
anti-enumeration response, activation-token handling, or legal copy was changed. Group G has not passed its per-state visual or motion DONE GATE.

## Reference evidence index — all 18 states

The generated JSX is the exact source for the drawn elements. The following line ranges
identify the state selectors and the primary state content; line ranges are from the
unchanged reference files.

| State | Reference file and line evidence |
|---|---|
| admin-password | `reference/jsx/StaffAuth--admin-password.tsx:8–36` screen selector; `:37–79` logo, heading, credential fields and Continue; `:80–96` disclosure/footer |
| admin-2fa | `reference/jsx/StaffAuth--admin-2fa.tsx:8–36` screen selector; `:37–79` logo, 2-step heading, code and verify controls; `:80–93` disclosure/footer |
| admin-error | `reference/jsx/StaffAuth--admin-error.tsx:8–36` screen selector; `:37–85` error banner, credential controls and help copy; `:86–99` trailing layout |
| admin-locked | `reference/jsx/StaffAuth--admin-locked.tsx:8–36` screen selector; `:37–77` locked state, support guidance and retry/exit controls; `:78–90` trailing layout |
| admin-expired | `reference/jsx/StaffAuth--admin-expired.tsx:8–36` screen selector; `:37–72` expired-session state and sign-in action; `:73–82` trailing layout |
| agent-phone | `reference/jsx/StaffAuth--agent-phone.tsx:8–36` screen selector; `:37–74` agent identity, phone field and send-code action; `:75–95` supporting copy |
| agent-code | `reference/jsx/StaffAuth--agent-code.tsx:8–36` screen selector; `:37–84` code entry, verify and resend actions; `:85–104` supporting copy |
| agent-error | `reference/jsx/StaffAuth--agent-error.tsx:8–36` screen selector; `:37–83` generic error and recovery actions; `:84–94` trailing layout |
| help | `reference/jsx/Support--help.tsx:8–36` header/nav; `:37–71` screen selector; `:72–210` help heading, search, FAQ cards and contact guidance |
| privacy | `reference/jsx/Support--privacy.tsx:8–36` header/nav; `:37–71` screen selector; `:72–166` legal title and policy layout |
| terms | `reference/jsx/Support--terms.tsx:8–36` header/nav; `:37–71` screen selector; `:72–166` legal title and terms layout |
| activate-loading | `reference/jsx/Support--activate-loading.tsx:8–36` header/nav; `:37–71` screen selector; `:72–93` loading state |
| activate-success | `reference/jsx/Support--activate-success.tsx:8–36` header/nav; `:37–71` screen selector; `:72–96` activation success state |
| activate-expired | `reference/jsx/Support--activate-expired.tsx:8–36` header/nav; `:37–71` screen selector; `:72–102` expired/invalid link state |
| agent-activated | `reference/jsx/Support--agent-activated.tsx:8–36` header/nav; `:37–71` screen selector; `:72–96` verified/approval state |
| not-found | `reference/jsx/Support--not-found.tsx:8–36` header/nav; `:37–71` screen selector; `:72–103` 404 heading, copy and destinations |
| crash | `reference/jsx/Support--crash.tsx:8–36` header/nav; `:37–71` screen selector; `:72–105` crash state, reload and support guidance |
| offline | `reference/jsx/Support--offline.tsx:8–36` header/nav; `:37–71` screen selector; `:72–96` offline state and retry action |

### Artboard-only state selectors

Every StaffAuth reference repeats the `SCREEN` tablist at lines 10–36; every Support
reference repeats the same state-switcher at lines 39–71. These are duplicated
artboard navigation controls used to switch between reference states, not application
authentication, help, privacy or terms functionality. They have no corresponding
live route/handler. They are classified DRAWN-NOT-LIVE and are not wired to a
production state-forcing control. Reference files remain unchanged; no tab strip was
removed from the drawings. If parity is blocked by these artboard-only selectors,
the exact blocker must be recorded rather than masking or deleting them.
