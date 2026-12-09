# Decisions log — drawing vs live app

Every place the artboard and the live console disagree gets one row here, with the
bucket that was applied:

- **(a) implementation gap** — the drawing is right, the live page is wrong: fix the live page.
- **(b) live extra** — the live page has a function or sentence the drawing lacks: keep it, rendered inside the drawn structure.
- **(c) drawing excess** — the drawing shows what the app cannot do: never build it; correct the drawing (see `docs/drawing-corrections.md`).

"Evidence" is where the proof is, not where the disagreement is.

---

## Group H item 5 — `AdminOps--payout-integrity`

| board / state | element | bucket | evidence | what was done |
|---|---|---|---|---|
| payout-integrity @1440 | the five drawn columns did not fit the card they sit in: the table laid out at **896 px inside a 734 px card** and the fifth column sat behind a scrollbar on a desktop where the drawing shows it | (a) | `artifacts/probe-payouts.mjs` geometry probe (table `scrollWidth` 896 vs card `clientWidth` 734 before the fix; 734 = 734 after) | `table-fixed` + explicit `<colgroup>` 16/19/19/25/21 on `PayoutIntegrityHubsTable.tsx`, with `min-w-[40rem]` so a phone still scrolls instead of crushing columns |
| payout-integrity @1440 and @390 | no cell on the board could wrap: `src/styles/r4m-ui/pages/admin.css` paints every admin `th`/`td` `white-space:nowrap` through a two-class element selector that out-specifies utility classes, so `whitespace-normal` on the `<td>` lost silently | (a) | same probe: `getComputedStyle(td).whiteSpace === 'nowrap'` with the utility class present | one scoped rule in `admin-sections.css` for `.r4m-admin-hub-verdicts th, td` (`white-space:normal`, `overflow-wrap:anywhere`), leaving every other admin table as it was |
| payout-integrity, hub rows | the drawing's rows print a verdict; the live row printed the fail-closed "not evaluated" state because the fixture had no `payout_eligibility` payload | (a) harness, not page | `payoutIntegrityBoard.ts:12` maps the `payout_integrity` / `payout_eligibility` whitelisted shape; the scene had no fixture supplying it | `payoutVerdicts: true` knob in `parity.config.mjs`, scoped to the one scene, feeding only the whitelisted fields (`eligible`, `risk_class`, `masked_destination`, `summary`, `pending_earnings`, `pending_earnings_count`) |
| payout-integrity | aside `Approve change` / `Reject change` + eight change fields | (c) | `src/routes/agentPayoutSettings.ts:605` approve, `:740` reject, `:502` attest, rendered by `AgentPayoutDestinationChangesPanel.tsx` with re-authentication before either decision | corrected in the drawing: that aside belongs to the destination-change queue the drawn row (`PDC-031`) comes from, not to the hub verdict board |
| payout-integrity | `Kind` / `Amount` columns, and one queue mixing handovers, hub verdicts and a destination change | (c) | three separate reads; the drawn selected row is a `PDC-` request | corrected in the drawing; the live board keeps the hub verdict queue and links out to the other two |
| payout-integrity | live tiles print what each number means, and every prose cell is a sentence the drawing has no equivalent for (masked-number note, `Class:` token, "report, not a control", refused-vs-unreadable, owed-count) | (b) | `PayoutIntegritySummary.tsx`, `PayoutIntegrityHubDetail.tsx`, `PayoutIntegrityHubsTable.tsx` | kept, rendered inside the drawn tiles/cells at the drawn size; never removed to gain pixels |

## Group H item 6 — `AdminOps--webhooks` (audit stage)

| board / state | element | bucket | evidence | what was done |
|---|---|---|---|---|
| webhooks | four KPI tiles (`RECEIVED, 24H`, `AUTHENTICATED`, `REJECTED`, `UNRESOLVED SESSIONS`) | (c) | `src/routes/adminWebhookDeliveries.ts:224` documents the payload as `{ data, pagination: { limit, offset, hasMore } }`; `:300` returns exactly that — no totals, no 24 h window | recorded as a drawing correction; tiles stay out until a count endpoint exists |
| webhooks | free-text search over every field | (c) | same route: filters are `status`, `eventCategory`, `claimId`, `paymentSessionId`, `providerInvoiceId`, arrival window | recorded; the `Claim reference` input is the lookup the route really has |
| webhooks | `Authenticated` / `Rejected` chips as server filters | (c) as drawn / buildable as a client-side narrowing | `authenticated` is a column in `AdminWebhookDeliveryView`, not a query parameter | if built, it narrows the loaded page and says so, the way the payout chips already do |
| webhooks | `All` chip | (c) | live `All statuses` / `All categories` defaults plus `Clear` already express it | recorded as a duplicate control |
| webhooks | `3 of 3 shown` footer text | (b) | `AdminWebhookDeliveriesPanel.tsx:218` prints the real window, `Showing N–M records · page size 25` | keep the live wording; move the strip inside the card |
| webhooks | row detail `<aside>` and in-card footer strip | (a) | `AdminWebhookDeliveryView` already carries every drawn field; `AdminDataTable` already renders its strip inside the card | **to build** in this item: a real `<button>` on the row fills the aside from the row in memory, no request, no control |
| webhooks | `Evidence-only view; it cannot replay callbacks or move money` and the per-cell `Retryable: Unknown` / `Not checked` / `No topic` / `No diagnostic recorded` / `Incomplete` lines | (b) | `AdminWebhookDeliveriesPanel.tsx:137`, `:195`, `:198`, `:202`, `:203` | kept: they state what the panel may not do and what a null actually means |
