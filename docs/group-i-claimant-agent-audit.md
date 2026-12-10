# Group I — Claimant extras and Agent states: live-contract audit

Base: `main` at `0525771da16eda892eb4565ae1e5a84a845e13f5`.
Branch: `group-i-claimant-extras-agent-states`.

## Scope lock

Port only the ClaimantMore and AgentStates boards in `design/return4me-design-handoff/NEW_SCREENS.md` and `CLINE_PROMPT_NEW_SCREENS.md`.

- ClaimantMore: notifications (including empty/history/preferences), Account & Security, verified email/phone change, data deletion, claim payment states, and link-this-claim.
- AgentStates: application vetting, rejection, payout destination change pending, and policies/support.

Do not create a client-only status or imply an action succeeded unless the authoritative server response says so. Any drawn state without a corresponding live behaviour must be listed as unavailable; do not invent a route, policy, status, delivery channel, approval, or payment result.

## Claimant live contract

| Surface | Live source | Confirmed contract / constraints |
|---|---|---|
| Notifications | `src/components/customer/NotificationCentre.tsx`, `src/routes/customerNotifications.ts`, `src/services/customerNotificationsApi.ts` | Authenticated server-backed active and history lists; opening marks a notification read through the API; preferences are loaded and saved separately. Grouping is presentation-only. The server derives notification state from authoritative claim/payment/report rows. |
| Account profile | `src/components/customer/CustomerAccountSecurity.tsx`, `src/routes/customerAccount.ts` | Display name update is authenticated. Email/phone are changed only through a pending identity-change request and a six-digit email code. Email change code goes to the new email; phone change code goes to the current verified email. Existing identity remains active until successful verification. |
| Sessions | Same files | Authenticated session/device listing and a single “sign out other devices” operation. No arbitrary per-session revoke endpoint is exposed. |
| Data export | Same files | Authenticated server-generated data export. |
| Data deletion | Same files; `POST /api/customer/account/erasure` | Irreversible account erasure requires the current phone's login-purpose code plus explicit confirmation. PII is redacted and customer claim links removed; claims, ledger and audit history remain. Do not portray a request as completed before server confirmation. |
| Claim payment | `src/components/customer/ClaimPaymentAction.tsx`, `src/routes/claimPayments.ts` | Only server-payable `pending_payment` claims expose the payment action. The client uses the existing ownership-auth, claim-bound payment session, initiate and status endpoints. Amount is server-computed; browser never declares payment success. Prompt/poll/wait/error/confirmed presentation must remain tied to the returned session/claim state. |
| Link this claim | `src/routes/customerClaims.ts` and the customer account claim view | Requires a signed-in customer, exact owner-phone match, verified account email, rate-limited emailed OTP, and claim-specific security answers. The dedicated link flow deliberately avoids the public claim verification route so linking cannot mutate claim lifecycle. Existing links and links owned by another customer are handled distinctly without claim enumeration. |

## Agent live contract

| Surface | Live source | Confirmed contract / constraints |
|---|---|---|
| Application pending | `src/components/AgentView.tsx`, `src/server.ts` agent queue/status contract | The view distinguishes positive `AGENT_PENDING_APPROVAL` responses from request failures. A failed queue request must never be presented as vetting. The existing pending state is informational and offers no work access. |
| Email activation | `src/components/AgentView.tsx` and agent activation routes | Email verification and administrator approval are separate gates. The email-pending screen must not be collapsed into vetting-pending. |
| Rejection | Agent status/queue contract and admin agent lifecycle | The current AgentView does not expose a confirmed, typed rejection state in the inspected queue-error branch (it explicitly maps pending, suspended, and generic unavailable). Before implementing the drawn rejection artboard, trace the persisted agent status, safe DTO and response code end-to-end. If no authoritative rejection state/reason is returned to the agent, report the board as not live-backed; do not infer rejection from a generic 403 or failed fetch. |
| Payout change pending | `src/components/agent/PayoutSettingsCard.tsx`, `src/routes/agentPayoutSettings.ts` | Authenticated active agent may submit a Personal M-Pesa phone destination proposal. It remains pending and the current destination remains in use. Current build has no real phone-code delivery adapter; endpoint explicitly returns `503`, `code_sent: false`, and `destination_verified: false` for phone verification. Activation requires phone-call attestation and a different administrator's approval. Never display a code as sent or new destination as active. |
| Policies/support | `docs/AGENT_CODE_OF_CONDUCT.md`, `docs/claims-and-payments.md`, `docs/DATA_RETENTION_POLICY.md`, and current published legal/support pages | Use existing published/approved copy only. The Code of Conduct and Data Retention Policy are explicitly drafts awaiting review; do not present drafts as approved binding policies. Link to authoritative live pages and report any mockup card with no published destination. |

## Design and parity sources

- `design/return4me-design-handoff/NEW_SCREENS.md`
- `design/return4me-design-handoff/CLINE_PROMPT_NEW_SCREENS.md`
- `design/return4me-design-handoff/reference/states.json`
- `design/return4me-design-handoff/reference/jsx/ClaimantMore--*.tsx`
- `design/return4me-design-handoff/reference/jsx/AgentStates--*.tsx`
- `design/return4me-design-handoff/styles/pages/account-more.css`
- `design/return4me-design-handoff/styles/pages/agent-states.css`

Reference JSX/CSS are read-only. Preserve exact class names, layout, responsive behaviour and page-wide effects. The SCREEN tabs are harness-only state selectors, not live UI tabs. Measure every supported state at 1440px and 390px; record visual diff percentages and reference/live heights.

## Implementation gates

1. Complete end-to-end mapping for each state/control to a current route, handler and safe DTO.
2. Reuse the existing authenticated customer and agent components/services; do not duplicate security/payment state machines.
3. Add only test-only fixtures through `design/return4me-design-handoff/tools/parity.config.mjs`; never mask whole sections or modify production behaviour to satisfy a fixture.
4. Preserve email OTP, rate limits, ownership checks, session revocation, erasure confirmation, safe claim DTOs, payment idempotency/reconciliation, agent approval and payout dual-control rules.
5. Record drawn states with no live behaviour in the PR evidence rather than inventing support.
6. Run full typecheck/lint, tests, production build, dependency/secret security, browser acceptance, 1440/390 visual parity and previously passing board regressions.
7. Keep PR draft/unmerged until the complete Group I DONE GATE and CI are green.
