# Drawing corrections — bucket (c) registry

A bucket (c) correction is a place where the artboard draws something the live app
does not do: a control with no endpoint behind it, a figure no payload can supply,
or a queue/column that does not exist. The rule is: **never build it**, and correct
the drawing instead.

This file is the list to take back to the canvas. Two columns matter:

- **status `RECORDED`** — the decision is logged with its evidence and the live
  build deliberately omits the element, but `reference/jsx`, `reference/html` and
  `mockup-source` have **not** been edited yet. The canvas still shows it.
- **status `APPLIED`** — the element has been removed/adjusted in the three drawing
  copies (and their styles), and the board re-measured.

Nothing in group H has been `APPLIED` yet (the last change under
`design/return4me-design-handoff/reference/jsx` is the delta-3 import, `d7a903a`).
Everything below is `RECORDED`, and that is deliberate: removing a drawn element
moves the reference geometry, so it is done in one pass per board once the live
port is final, not per measurement.

Evidence lives in `docs/design-parity-baseline-group-h.md` (§STEP 3–6 tables) and
`artifacts/mockup-corrections/<board>.md` (gitignored working notes).

---

## `AdminOps--ledger` — STEP 5

| element the drawing shows | why it is not built | status |
|---|---|---|
| `PLATFORM SHARE HELD · KES 3,150` tile | no endpoint and no payload field states a held total; summing `platformFee` in the browser would manufacture a financial figure. The live tile prints the classifier's recorded-activity count instead. | RECORDED |
| `Export CSV` | there is no export endpoint, so the control could not do what its label says. | RECORDED |
| one 6-column table mixing settlements and transactions | settlements carry their own approval/payout guards and re-authentication steps in the live card; folding them into the read-only transactions table would move money controls away from those guards. | RECORDED |
| clickable `<tr tabindex="0" aria-selected>` | restated as a real `<button>` on the row reference, so the same action is reachable and announced by a keyboard. Accessibility restatement, not a look change. | RECORDED |
| settlement-stage chips (automatic payout due / blocked / payout processing / completed) | those stages describe a SETTLEMENT row; the chips filter the transactions the table prints, and the settlement card keeps its own live counts. | RECORDED |

## `AdminOps--payout-integrity` — STEP 6

| element the drawing shows | why it is not built | status |
|---|---|---|
| one 6-column queue mixing the handover queue, the hub verdict queue and a destination-change request | three different queues behind three different reads. The row the drawing selects (`PDC-031`) is a destination-change request, and this board's table holds hub verdicts. | RECORDED |
| `Kind` and `Amount` columns | they are destination-change request fields; a hub verdict row carries neither. | RECORDED |
| aside `Approve change` / `Reject change` + `HISTORY` | those controls already exist for that queue, behind stronger guards than this board has: `src/routes/agentPayoutSettings.ts:605` (`/api/admin/agent-payout-destination-changes/:changeId/approve`), `:740` (`…/reject`), `:502` (`…/attest`), rendered by `src/components/admin/payouts/AgentPayoutDestinationChangesPanel.tsx`, which re-authenticates the administrator and writes an audit entry before either decision. A second copy on the hub board would sit outside those guards, so the drawn aside is corrected, not ported. | RECORDED |
| the aside's eight change fields (`Kind`, `Current`, `Proposed (masked)`, `Format check`, `Phone-call attestation`, `Phone verification`, `Expires`, `Activated`) | destination-change request fields. The live aside leads with `Hub eligibility`, the hub name and agent reference, then verdict, class, masked destination and the money owed. | RECORDED |
| the tiles' sample figures | mockup numbers are samples. The live tiles print a count the payload actually carries; no figure is copied from the drawing. | RECORDED |

## `AdminOps--webhooks` — STEP 7 (item 6, notes only so far)

| element the drawing shows | why it is not built | status |
|---|---|---|
| four KPI tiles: `RECEIVED, 24H` 212 · `AUTHENTICATED` 209 · `REJECTED` 2 · `UNRESOLVED SESSIONS` 1 | `GET /api/admin/webhook-deliveries` returns a bounded page only — `src/routes/adminWebhookDeliveries.ts:224` documents the response as `{ success, data: AdminWebhookDeliveryView[], pagination: { limit, offset, hasMore } }` and `:300` returns exactly that. There are no totals and no 24-hour window, so none of the four figures can be printed without inventing it; counting the loaded page (≤25 rows, `hasMore` possibly true) and labelling it "received, 24h" would state a figure the page does not know. | RECORDED |
| free-text search box over every field | the route filters by `status`, `eventCategory`, `claimId`, `paymentSessionId`, `providerInvoiceId` and an arrival window (`src/routes/adminWebhookDeliveries.ts:254`–`:300`) — not by free text across diagnostic or delivery id. The `Claim reference` input is the lookup the route really has. | RECORDED |
| `Authenticated` / `Rejected` filter chips as server filters | `authenticated` is a column, not a query parameter (see the same route). It can only narrow the rows already loaded, so the chips would have to say they narrow the loaded page — the payout board's client-side chips are the honest precedent. | RECORDED |
| `All` chip | the live `All statuses` / `All categories` defaults already mean "no filter", and `Clear` resets both plus the claim reference. A third control would say the same thing twice. | RECORDED |
| footer strip `3 of 3 shown` | the drawable count is a page window; the live strip prints the real one, `Showing N–M records · page size 25` (`src/components/admin/payments/AdminWebhookDeliveriesPanel.tsx:218`). Keep the live wording; only its position inside the card is a difference. | RECORDED |

---

## Not corrections — drawn things this build CAN do

Kept here so the canvas is not edited by mistake. These are implementation gaps
(bucket (a)), not drawing excesses:

| board | element | why it is buildable |
|---|---|---|
| `AdminOps--webhooks` | the row detail `<aside>` (`WH-7710` + `Received / Delivery / Authentication / References / Session resolution / Diagnostic`) | every drawn field is already on the row: `AdminWebhookDeliveryView` carries `receivedAt`, `id`, `provider`, `eventTopic`, `authenticated`, `claimId`, `paymentSessionId`, `providerInvoiceId`, `sessionResolution`, `diagnostic`. Selecting a row and filling the panel issues **no request** and the drawn panel has no controls, so nothing about it is non-live. |
| `AdminOps--webhooks` | footer strip inside the card | the shared `AdminDataTable` already renders its strip inside the card; the live panel paints its pager outside it. |
| `AdminOps--ledger`, `AdminOps--claims`, `AdminOps--payout-integrity` | footer strip inside the card | same shared primitive; ported on the claims and payout boards already. |

## When a correction is applied

Each `APPLIED` pass touches exactly three copies plus their styles, and keeps the
`pages/` copy byte-identical to the design copy (the foundation guard checks that):

1. `design/return4me-design-handoff/reference/jsx/AdminOps--<board>.tsx`
2. `design/return4me-design-handoff/reference/html/AdminOps--<board>.html`
3. the matching `mockup-source` page + `styles/pages` copy

After that the board is re-measured at 1440 and 390 and the new reference height
and pixel ratio are written into `docs/design-parity-baseline-group-h.md`. Never
restyle anything else in the drawing while removing the element.
