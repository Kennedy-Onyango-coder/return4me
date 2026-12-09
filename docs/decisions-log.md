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

### Group H item 6 — build stage: what measuring the browser changed

| board / state | element | bucket | evidence | what was done |
|---|---|---|---|---|
| webhooks @1440 | the whole section rendered *below* the console shell, after `.r4m-admin-content-column` had closed: a ~650px empty band and a 1344px-tall card | (a) | `artifacts/probe-webhooks-ancestry.mjs` walked the section's ancestor chain and found no `.r4m-admin-content-column`; parity screenshot `AdminOps--webhooks@1440.live.png` at the time | section moved back inside the content column, at the same nesting level as `payouts`, so the board and its aside sit side by side as drawn |
| webhooks @1440 | six drawn columns overflowed the drawn card: the table laid out at **801px inside 734px**, so `Diagnostic` was clipped at the card edge | (a) | `artifacts/probe-webhooks-widths.mjs`: per-cell used width vs the widest unbreakable run (`signature_mismatch` 151px, `span:Authenticated` 126px, `AUTHENTICATION` header 106px), plus `frame.scrollWidth` 801 vs `clientWidth` 734 | `table-fixed` + `<colgroup>` 15/24/20/14/13/14 and `min-w-[45rem]`; after: frame 734 = 734, columns 103/176/147/103/103/103 |
| webhooks @1440 and @390 | drawn sheet's `.r4m-admin-page tbody td` padding (16px a side) out-specified Tailwind's `px-2`, costing 96px of the card and splitting `signature_mismatch` at `mismat`/`ch` | (a) | same probe: `getComputedStyle(td).paddingLeft === '16px'` with `px-2` on the cell; after the scoped rule, `8px` and the token sits on one line (`lines: 1`) | scoped `padding-left/right:8px` on `.r4m-admin-webhook-deliveries th, td` in `admin-sections.css` (the drawn board's cells are 8px) |
| webhooks | header words split mid-word (`AUTHENTIC`/`ATION`, `REFERENC`/`ES`) once the columns were narrowed | (a) | first `table-fixed` attempt, reverted; `overflow-wrap:anywhere` shrinks a cell's min-content to one character | `overflow-wrap:normal` on `th` + `break-word` on `td` (keeps min-content at the longest whole word, so a column is never squeezed below a word it must hold) and `letter-spacing:0` on `th` for the two 14-letter headers |
| webhooks | the row's status pill (`authentication rejected`, two words in one nowrap pill) sat in the Delivery cell and set that column's width floor; the drawing prints its chips in the **Authentication** column | (a) | `AdminOps--webhooks.tsx` draws `Authenticated` + `Incomplete` beside the authentication field | chip moved to the Authentication column and worded by `webhookAuthenticationLabel`; the raw status is kept as words under it (`Status: …`) beside `Retryable:` |
| webhooks | a second heading + second lede between the page title and the filter row, which the drawing does not have | (a) | drawing goes title → lede → tiles → filters → board | heading kept `sr-only` (it names the section for `aria-labelledby` and for `adminWorkspaceTableFoundation.test.ts`); `Refresh` moved into the filter row, so the re-read is kept as a control |
| webhooks @1440 | harness measured the dashed empty aside while the artboard draws it OPEN on `WH-7710` | (a) harness | drawing, both widths | `parity.config.mjs` selects the first delivery before capturing, as `AdminOps--payout-integrity` already does for its hub row; the page still opens with nothing selected |
