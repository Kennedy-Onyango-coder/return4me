# Group D pre-implementation audit

Base `main`: `7356b0ddc9dceb49a1e19bb67a8f09aa80c0b619`.

> **SUPERSEDED for `/sign-in`.** The Site A rows below (lines 17-27) audit the
> page as it was when this document was written: the two-account chooser. That
> page no longer exists — `/sign-in` is the drawing's full-bleed split artboard
> and runs the customer flow in place, so the tabs, phone field, code step and
> register form are implemented rather than removed, and the sample copy the
> drawing itself carried has been corrected to the copy the page really prints.
> `docs/drawing-corrections.md` §"The Auth page" carries the current rows and the
> measurements; this file stays as the audit of record for how the page started.

## Audited files
- Drawing JSX: `design/return4me-design-handoff/reference/jsx/{Auth--sign-in,Auth--sign-in-code,Auth--register,BecomeAgent--default}.tsx`
- Drawing HTML: matching four files under `reference/html/`
- Source mocks: `mockup-source/Auth.dc.html`, `mockup-source/BecomeAgent.dc.html`
- Drawing CSS: `styles/pages/auth.css`, `styles/pages/become-agent.css`
- Live: `src/components/SignInView.tsx` (132 lines), `src/components/BecomeAgentView.tsx` (340 lines)
- Existing structural audit: `tools/parity.config.mjs:1678-1748` (GROUP D).

## Element inventory

| Element | Classification | Exact evidence and treatment |
|---|---|---|
| Sign-in split layout, Nairobi user photo, Return4me wordmark, left-side message | TO IMPLEMENT | Drawing `reference/jsx/Auth--sign-in.tsx:8-22`; live chooser is centered grid `SignInView.tsx:43-51`. Rebuild the live page as the split layout and reuse the supplied photo/logo. |
| “Welcome back”, Sign in/Register tabs, phone field, “Send sign-in code” | DRAWN-NOT-LIVE | Drawing `Auth--sign-in.tsx:28-54`; `SignInView.tsx:18-28,39-42` says this page does not authenticate and has no credential/session logic. Remove these inert controls from the reference only; do not add phone, code or register UI. |
| “Owners, finders, agents and administrators all sign in here. You're taken to the right dashboard for your role.” | DRAWN-NOT-LIVE | Drawing `Auth--sign-in.tsx:21`. The public chooser has only Owner/Claimant and Agent choices; Admin uses the separate `/console` gate (`src/App.tsx:266-271`). Removed this inaccurate statement from the reference. |
| “Enter your phone number and we’ll email you a one-time code.” | DRAWN-NOT-LIVE | Drawing `Auth--sign-in.tsx:32`. The public chooser does not request credentials; the phone/email-code flows remain on the destination account surfaces. Removed from the reference. |
| “Tracking a claim needs a Return4me account.” | IMPLEMENTED | Drawing `Auth--sign-in.tsx:59`; kept as a compact helper in `src/components/SignInView.tsx`. |
| “You're returned to where you were straight after signing in.” | DRAWN-NOT-LIVE | Drawing `Auth--sign-in.tsx:59`. The current Owner/Claimant handoff calls `navigate('/account', 'home')` (`src/App.tsx:1125-1128`), so the public chooser does not promise a return-to-origin flow. Removed this unsupported promise from the reference. |
| Sign-in-code code step and resend control | DRAWN-NOT-LIVE | Drawing `Auth--sign-in-code.tsx:28-68`; live `/sign-in` has no code step (`SignInView.tsx:18-28)). Remove inert state from reference. |
| Register tab, name/phone/email fields, consent checkbox and register CTA | DRAWN-NOT-LIVE | Drawing `Auth--register.tsx:28-86`; live `SignInView.tsx:18-28` has no registration form. Agent registration belongs to `/agent_portal`; claimant authentication remains on `/account`. Remove inert form controls from reference only. |
| Owner / Claimant choice | LIVE-ONLY | Exact live copy at `SignInView.tsx:51-64`: “Owner / Claimant”; “For people who lost something, want to claim a found item, or are tracking a claim they already started.”; “Search for a lost item”; “Claim a found item you own”; “Track or continue a claim”; “Continue as Owner / Claimant”; “You sign in with your phone number and a one-time code sent to your verified email address.” Keep compactly in form half. |
| Agent choice | LIVE-ONLY | Exact live copy at `SignInView.tsx:73-85`: “Agent”; “For registered Return4me agents, or anyone applying to become one. Agents receive drop-offs, store items safely and hand them back to verified owners.”; “Agent applications are reviewed and vetted before an account is activated.”; “Continue as Agent”; “Sign-in and new applications for agents are handled on the same secure page.” Keep compactly in form half. |
| “Not an agent yet?” cross-link | LIVE-ONLY | Exact live copy/action at `SignInView.tsx:94-97`: “See what the work involves and what is required before you apply.” / “Become an Agent”. Keep existing callback. |
| Become Agent hero and CTA to `/agent_portal` | IMPLEMENTED | Drawing `BecomeAgent--default.tsx:37-66`; live `BecomeAgentView.tsx:147-174` already owns truthful public explanation and callback. Restyle to drawing shell; retain callback. |
| Agent handover photo and “Verified Return4me Partner Point” panel | TO IMPLEMENT | Drawing `BecomeAgent--default.tsx:67-87`; live page currently has no photo/panel (`BecomeAgentView.tsx:147-205`). Add the existing `/assets/return4me-agent-handover-1440w.webp`; label is descriptive, not a claim that any applicant is verified. |
| Three “Why join” cards | IMPLEMENTED | Drawing `BecomeAgent--default.tsx:90-130`; live `whyPoints` at `BecomeAgentView.tsx:64-78,176-205`. Use existing truthful live copy in drawn card structure. |
| Four-step “From drop-off to handover” rail | TO IMPLEMENT | Drawing `BecomeAgent--default.tsx:133-193`; live `BecomeAgentView.tsx` has a three-stage application review, not a public operational rail. Use the existing AgentView handover/custody/identity/payout wording for the four operational steps; retain the three actual approval stages separately as live-only. |
| “What you'll need” checklist | IMPLEMENTED | Drawing `BecomeAgent--default.tsx:195-231`; live `requirements` at `BecomeAgentView.tsx:100-119,236-270`. Keep current truthful requirements, including mandatory ID and shop-front photos; do not copy unsupported drawing limits or agreement wording. |
| Application form fields/uploads and “Submit application” (the agreement checkbox itself is a live requirement on /agent_portal and is retained in the checklist) | DRAWN-NOT-LIVE | Drawing `BecomeAgent--default.tsx:234-350`; live `BecomeAgentView.tsx:45-51` and `AgentView` own the only registration flow at `/agent_portal`. Remove inert form fields/uploads/submit from the reference only; preserve the actual agreement requirement in the public checklist. |
| Four-question FAQ shell | TO IMPLEMENT | Drawing `BecomeAgent--default.tsx:351-407`; live page currently has no FAQ component. Add collapsed disclosures only with answers reused verbatim from existing live copy; no invented amounts, fees, dates or policy. |
| Footer placeholder links (`href="#"`) | DRAWN-NOT-LIVE | Drawing `BecomeAgent--default.tsx:408-434`; placeholders have no destination. Remove inert placeholder links from reference only; retain real app navigation. |
| Three-stage review and email verification notes | LIVE-ONLY | Exact live copy at `BecomeAgentView.tsx:121-145,272-305`: “Your business details and location are checked.”; “Your national ID document and shop-front photograph are checked securely by an authorised administrator.”; “You are notified by email once you are activated.”; “An administrator approves your application before you can receive any item.”; “You must verify your email using the link we send you. An administrator separately reviews your application and approves it. Both steps must be complete before you can operate.” Preserve in compact disclosure/helper copy. |


| Existing three responsibility statements | LIVE-ONLY | Exact copy at `BecomeAgentView.tsx:40-53`: “Finders drop items off at your premises using a drop-off code. You check the item in and hold it securely until its owner collects it.”; “Before releasing anything you confirm the owner’s identity and their collection code. Every handover happens face to face, at your premises.”; “When an item is collected, the agent receives a share of the recovery fee for that handover.” Preserve these live responsibilities in the compact side panel. |
| “Back to Sign In” action | LIVE-ONLY | Exact copy/action at `BecomeAgentView.tsx:272`; preserve the existing `onSignIn` callback. |

## Non-negotiable implementation constraints
- SignInView remains a chooser only. Owner/Claimant → `/account` (cookie session + emailed one-time code); Agent → `/agent_portal` (token + emailed code). No auth logic added.
- BecomeAgentView keeps `onContinueToAgentPortal` and `onSignIn`; `/agent_portal` remains the only agent registration surface.
- Never edit `design/.../styles/pages/*.css` or `src/styles/r4m-ui/pages/*.css`; add scoped `src/styles/r4m-ui/entry-overrides.css` only.
- Keep one h1, labelled landmarks, visible focus, no emoji, no overflow at 390–1440px.
- Reference corrections remove only inert controls; JSX/HTML/mockup-source and corresponding CSS copies stay in sync, with design and src `styles/pages` copies byte-identical.
- If a guard's selector changes, re-pin to drawn markup without removing any behavioural assertion.

No implementation files have been changed in this audit commit.

## Branch integration checkpoint

The branch was created from main `7356b0ddc9dceb49a1e19bb67a8f09aa80c0b619`. Main subsequently advanced with the independently merged Group F board commit `6f896c04c2bb372969ac8a498aa0d8007a7a8b76`; that main commit was merged into this branch with a normal two-parent merge commit `20c613b5006c5e99cbf196678b894af645d6d716`. Group F files and its `index.css` imports are retained. The Group D entry override import was added without removing any of those imports. No force-push was used.
