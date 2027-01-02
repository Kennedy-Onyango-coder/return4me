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

## `AdminOps--found-items` — STEP 9 (item 8)

| element the drawing shows | why it is not built | status |
|---|---|---|
| `Period` select: `Last 30 days` / `Last 7 days` / `Today` / `This year` | the section reads ONE bulk dashboard snapshot. `toAdminSafeFoundItemView` (`src/services/adminSafeViews.ts:360-420`) carries `created_at` but no per-item activity window, and the board has no server list to page by date. The drawn `Record view` select is where the archived/withdrawn axis lives; a second `created_at` window would silently hide items from a workspace that claims to list them (the same refusal the Agent Hub board made about its `Last 30 days`). | RECORDED |
| `Export CSV` | no route in this build exports anything, and a browser-side CSV of the loaded page would be a new data-egress surface with no audit row behind it. The drawn slot holds the one control this card really has (`Clear filters`). | RECORDED |
| a `Review status` select (`All Items` / `Normal` / `Flagged` / `Suspected Stolen` / `Legal Hold`) beside the live `Review Flag` select | the live card already asks the review question (`item-flag-filter`: `All Items` / `Flagged for Review` / `Normal`, a VISIBLE labelled control pinned by `adminConsoleSectionChrome.test.ts`), and `Suspected Stolen` / `Legal Hold` are STATUS values this console prints in the Status column and filters through the drawn chips. Two selects over one field would be one question with three faces; the drawn `Flagged` chip supplies the one-click state. | RECORDED |
| the aside's `HISTORY` block (`Status: At agent station — Today`) | no endpoint returns a found-item status history. The row carries `created_at`, `archived_at` and `withdrawn_at` and nothing else, and a timeline synthesised from those would be an invented audit trail (the same refusal the webhook and agent-hub panels made). The panel prints those facts under `RECORD`. | RECORDED |
| footer strip `5 of 5 shown` | the drawable count is a page window; the live strip prints the real one (`Showing 1–3 of 3 loaded items`) with a working pager. Only its position inside the card was a difference, and that is now the drawn position. | RECORDED |
| the sample `Item` and `Category` values (`National ID Card`, `Paper Punch`, `Sensitive document`, `Electronics`, …) | mockup rows. The live cells print the finder's `item_name` / `reported_document_type` and the VERIFIED category name, and say `Item name not recorded` / `Awaiting agent verification` when the payload carries neither. No value is copied from the drawing. | RECORDED |

## `AdminOps--stranded` — STEP 10 (item 9)

| element the drawing shows | why it is not built | status |
|---|---|---|
| `OLDEST` tile (`6 days`) | `GET /api/admin/stranded-items` reports four totals — `{ stranded, releasable, custody_review_required, hubs }` (`src/services/adminStrandedItemsApi.ts:329-345`) — and no oldest-age figure. The rows carry `assignedAt` / `ageHours` / `ageLabel` per item, so an "oldest" could only be the client-side maximum of the rows this read returned, printed as if it described the whole queue. The server's own fourth figure (`Hubs affected`) keeps that slot. | RECORDED |
| `Period` select: `Last 30 days` / `Last 7 days` / `Today` / `This year` | the route has no arrival window and the queue is "what is stranded NOW". A date window over the loaded rows would let an operator read a narrowed list as proof that nothing older is stranded — the same refusal the found-items and agent-hub boards made about their own date selects. | RECORDED |
| `Export CSV` | no route in this build exports anything, and a browser-side CSV of a custody queue is a new data-egress surface with no audit row behind it. The drawn slot holds the one control this card really has (`Clear filters`). | RECORDED |
| the `Item` column (`Umbrella`, `Jacket`) | **the queue DTO carries no name for the item.** `StrandedQueueViewRow` (`src/services/adminStrandedItemsApi.ts:130-166`) has `itemId`, `status`, `statusLabel`, `countyLabel`, `administrativeUnitId`, the hub fields, `assignedAt` / `ageHours` / `ageLabel`, `custody`, `releasable`, `refusal`, `reviewRequired`, `canRelease` — and nothing that names the thing. The drawn pair `Reference · Item` is therefore ONE column (`Reference`, with the row's status beneath it); a name would need a new field on the server response. | RECORDED |
| the aside's `HISTORY` block (`Status: Safe to return now — Today`) | no endpoint returns a stranded-item history: the row carries the newest assignment timestamp and the server's classification time, and nothing earlier. A timeline synthesised from those would be an invented audit trail (the same refusal the webhook, agent-hub and found-items panels made). The panel prints what the row does carry under `RECORD`. | RECORDED |
| footer strip `2 of 2 shown` | the drawable count is a page window; the live strip prints the real one (`Showing 1–2 of 2 loaded items`) with a working pager. Only its position inside the card was a difference, and that is now the drawn position. | RECORDED |
| the sample row values (`R4M-512ABD`, `Kamukunji Print Hub (suspended)`, `3 Dec`) | mockup rows. The live cells print the reference the server sent, the hub's own name plus its standing badge (and `Hub <id>` when the hub record could not be read), and the assignment timestamp in the server's format. No value is copied from the drawing. | RECORDED |

## `AdminOps--lost-reports` — STEP 11 (item 10)

| element the drawing shows | why it is not built | status |
|---|---|---|
| the `1 possible match` / `No matches` / `Archived` CHIPS as drawn (four chips: `All`, `1 possible match`, `No matches`, `Archived`) | the console already asks the archived question as a SERVER filter (`admin-lost-archive`: `Operational reports` / `Archived` / `All reports`). A client-side `Archived` chip over one server page cannot answer it — it would show the archived rows of the current page and read as "the archived reports". The three chips this board prints (`All`, `With possible matches`, `No matches`) select states the ROWS themselves carry, and the drawn fourth question keeps its server control in the card. | RECORDED |
| `Export CSV` | no route in this build exports anything, and a browser-side CSV of customer lost reports is a new data-egress surface with no audit row behind it (the same refusal the claims, payout, found-items and stranded boards made). The drawn slot is not replaced by a decorative button. | RECORDED |
| the `Period` select (`Last 30 days` / `Last 7 days` / `Today` / `This year`) | the list endpoint takes `search`, `county`, `unclassified`, `status` and `archive` and no date window (`src/services/adminLostReportsApi.ts:122-146`). A client-side date window over one page would hide reports from a workspace that claims to list them, and the lost date is already a column an operator can read. | RECORDED |
| the `ACTIVE REPORTS 312` / `UNCLASSIFIED 2` / `WITH POSSIBLE MATCHES 9` / `ARCHIVED 148` figures | `GET /api/admin/lost-reports` returns one bounded page and a `hasMore` flag — **no totals** (`routes/adminLostReports.ts:262-266`). The four tiles therefore count the rows this read returned and each one says `counted from the loaded rows`, so a page count can never be read as the size of the queue. | RECORDED |
| the aside's `HISTORY` block (`Status: 1 possible match — Today`) | no endpoint returns a lost report's timeline; the row carries `created_at`, `updated_at`, `archived_at`, the lost window and the match count. A timeline synthesised from those would be an invented audit trail (the same refusal the webhook, agent-hub, found-items and stranded panels made). The panel prints what the row does carry under `RECORD`. | RECORDED |
| footer strip `4 of 4 shown` | the drawable count is a page window; the live strip prints the real one (`Showing 1–4 of this server page; end of the matching set`) with a working pager over the server's own `limit` / `offset` / `hasMore`. Only its position inside the card was a difference, and that is now the drawn position. | RECORDED |
| the aside's two actions as drawn (`Archive record`, `Withdraw report`) | the console performs FOUR audited writes on this screen (classify / edit / withdraw / archive-or-restore) and each keeps its own reason-required confirmation and its own route. They live in the panel's action row instead of the drawing's two buttons: `Edit`, `Withdraw report`, `Archive`, or `Restore` on an archived report — with `Archive` disabled exactly where the server refuses it (a matched report). | RECORDED — action row |
| the sample rows (`LR-5521`, `Brown leather wallet`, `Wallet`, `Nairobi City / Westlands`, `28 Nov, 14:00`) | mockup rows. The live cells print the server's reference, the reporter's own `item_name` (or `Not provided`), the verified category name (or `Unclassified`), the county and administrative unit, the lost window and the match pill. No value is copied from the drawing. | RECORDED |

## `AdminOps--manual-review` — STEP 12 (item 11)

| element the drawing shows | why it is not built | status |
|---|---|---|
| `Export CSV` | no route in this build exports anything, and a browser-side CSV of flagged found items — references, finder numbers, reputation counts — is a new data-egress surface with no audit row behind it (the same refusal the claims, payout, found-items, stranded and lost-reports boards made). The drawn slot carries the one control this card actually has, `Clear filters`. | RECORDED |
| the drawn "block a poorly rated HUB" | this console has no hub-reputation block: nothing on the admin DTO carries a hub's reputation and no route lifts such a block. What it does have is the FINDER reputation block (`handleClearReputation` → audited `POST /api/admin/reputations/:phone/clear`, opened through the shared confirmation). The panel therefore names the finder's standing (`N rejected of M reports`) and keeps the console's own `Clear reputation block` where the row carries a block AND a number to clear. | RECORDED — finder, not hub |
| the `Why flagged` cell (`No hub in range`, `Hub has poor reputation`, …) | **no field stores why a row was flagged.** `flagged_reason` / `review_reason` do not exist on the admin item DTO, so the cell is DERIVED from facts the row does carry, in one fixed precedence (`needs_manual_agent_reassignment` → finder reputation block → no hub → no verified category → the flag itself). The panel prints a line saying the sentence is derived; presenting a synthesised string as a stored reason would be an invented audit trail. | RECORDED — derived, and said so |
| the four KPI tiles (`FLAGGED ITEMS 40` / `WITHOUT A HUB 8` / `WITH A HUB 32` / `CATEGORY PROPOSALS 6`) | the dashboard read is one bulk snapshot with no flagged-item totals, so the first three tiles count the rows this read returned that are on this board (flagged, neither archived nor withdrawn). The fourth tile counts the pending category proposals the Categories tab already loads, and its hint says where those are decided. No tile is a control. | RECORDED |
| the record page's `HISTORY` block | no endpoint returns a flagged item's timeline; the row carries `created_at`, the assignment metadata and the finder's reputation counts, and nothing earlier. A timeline synthesised from those would be an invented audit trail (the same refusal the webhook, agent-hub, found-items, stranded and lost-reports panels made). The panel prints what the row does carry under `RECORD`. | RECORDED |
| footer strip `2 of 2 shown` | the drawable count is a page window; the live strip prints the real one (`1–25 of 27 flagged items shown`) with a working pager over the loaded rows. Only its position inside the card was a difference, and that is now the drawn position (`AdminDataTable`). | RECORDED |
| the sample rows (`R4M-4812KQ`, `National ID Card`, `No hub in range`, `1.2 km`, `6 Dec`) | mockup rows. The live cells print the server's reference, the finder's own item name (or `Item name not recorded`), the derived reason, the assignment pill, the stored assignment distance (or the drawn dash — never `0 km`) and the reported date. No value is copied from the drawing. | RECORDED |
| `Period` select (`Last 30 days` / `Last 7 days` / `Today` / `This year`) | **kept**, because these rows DO carry a date the drawing's control can window on: `created_at`, the reported date the table prints. Two limits are stated in the module: a row whose timestamp this snapshot does not carry matches no bounded period (it cannot be shown to be inside a window), and the window runs over the loaded rows, not over a server query. | APPLIED — with the stated limit |

## `AdminOps--outbox` — STEP 13 (item 12)

| element the drawing shows | why it is not built | status |
|---|---|---|
| the `SENT, 24H` tile (`1,204`) | `GET /api/admin/notifications` reads ONLY failure rows — the route asks `db.listNotificationEventsByStatus` for `retryable_failure`, `permanent_failure`, `unknown` and legacy `failed` (`src/server.ts:6231-6265`). A delivered row is not in this window at all, so a `sent in 24h` figure cannot be counted from it and must not be approximated. That tile's slot states the READ instead (`Newest 200 max`), and the fourth drawn tile (`WINDOW`) keeps its meaning. | RECORDED |
| the `Bounced` chip | this console has no bounce state: a provider bounce is recorded as `permanent_failure` (the N9 retry policy never rebuilds it) and `bounced` is not a column, an event or a status anywhere in the schema. Printing a `Bounced` chip would invent a state an operator could then search for and never find. The three chips this board prints (`All`, `Can re-send`, `Needs a person`) narrow the loaded rows by the SAME predicate the re-send control uses. | RECORDED — chip vocabulary |
| `Export CSV` | no route in this build exports anything, and a CSV of notification recipients, event types and provider errors is a new data-egress surface with no audit row behind it (the same refusal the claims, payout, found-items, stranded, lost-reports and manual-review boards made). The drawn slot carries the one control this card actually has, `Clear filters`. | RECORDED |
| `Search failed notifications` as a server search | the route validates three parameters — `status`, `eventType`, `channel` (`src/server.ts:6246-6258`) — and has no free-text parameter. The search therefore narrows the rows this read RETURNED, and the card says so in words rather than presenting a filtered page as the answer to a server question. | RECORDED — scope stated in the card |
| the aside's `HISTORY` block (`Status: Failed — Today`) | no endpoint returns a notification's timeline. The row carries `created_at`, `updated_at`, `sent_at`, `next_attempt_at`, `attempt_count`, `retry_attempt_count`, `provider`, `retry_class` and `business_reference`, and nothing earlier. A timeline synthesised from those would be an invented audit trail (the same refusal every panel in this group made). The panel prints what the row does carry under `RECORD`. | RECORDED |
| the sample rows (`Today 09:58`, `Payment received`, `a••••@gmail.com`, `3`, `Failed`; `Possible match`, `2`, `Bounced`) | mockup rows. The live cells print the server's own recorded-at label, the raw event-type code, the server's MASKED recipient reference, the channel, the recorded attempt history and the stored status. No value is copied from the drawing, and the recipient can never be a full address or number — the row type has no field for one. | RECORDED |
| `Period` select (`Last 30 days` / `Last 7 days` / `Today` / `This year`) | **kept**, because these rows carry `createdAt`, the timestamp the table prints. The window runs over the loaded rows and a row whose timestamp this read does not carry matches no bounded period — it cannot be shown to be inside a window. | APPLIED — with the stated limit |
| the drawn `FAILED, 7 DAYS` / `RE-SENT` tiles | kept as counts of the rows this read returned (`Failed, 7 days` is `createdAt` inside the window; `Re-sent` is `retryAttemptCount > 0`), each hinted as a count of the loaded rows. The contract has no totals, so no tile may describe the whole outbox. | APPLIED — counted from the loaded rows |







## `AdminOps--categories-fees` — STEP 14 (item 13)

| element the drawing shows | why it is not built | status |
|---|---|---|
| `Export CSV` | no route in this build exports anything, and a CSV of the category table is the platform's pricing configuration — fees, payout splits, ceiling percentages, reference replacement values — leaving the server with no audit row behind it. The drawn slot carries the one control this card actually has, `Clear filters`. | RECORDED |
| the `Last 30 days` select (`Last 7 days` / `Today` / `This year`) | the `categories` table has **no timestamp column at all** (`src/db/schema.ts:50-120`: id, names, fees, engine config, flags, clue style, sort order, active). A category cannot be placed in a period, so any option here would silently select everything and read as a window that does not exist. The slot carries `Order` (server order / customer fee high→low / items high→low / name), the one discrete choice these rows support. | RECORDED — slot repurposed |
| `DEFAULT CUSTOMER FEE KES 300` tile | no category is the platform default: a new item is priced by the category it is reported in (`resolveItemLockedPricing`), and the seed's fees differ per category. A tile claiming a default would invent a pricing rule. The tile prints the MOST COMMON locked fee across the loaded rows, hinted with how many rows it was counted from. | RECORDED — label states the figure |
| the KPI figures `24` / `9` / `3` | `GET /api/admin/categories` returns the whole taxonomy (`db.getCategoriesWithUsage`) with **no totals**: it is an array, not a paged envelope. The tiles therefore count the rows this read returned and say so (`in this read`, `of the 3 loaded`), and `3` pending proposals is counted from the proposals read. | RECORDED — counted from the loaded rows |
| `Recovery fee ceiling` printed as `KES 300` | the column behind it is `ceiling_percent` (`numeric(5,2)`, default `10.00`) — a PERCENTAGE of the Admin-owned reference replacement value, not an amount. Printing the drawn `KES 300` would be a fabricated figure; the panel prints `10%`, and the ceiling's effect is visible in the `Customer fee` cell because that cell is the fee engine's own output. | RECORDED — units corrected |
| the three per-row actions (`Edit pricing` / `Deactivate` / `Delete`) in the table | the drawn table has six columns and no `Action` cell: the drawing puts those three controls in the aside. They are the panel's actions, calling the console's existing handlers (`resetCategoryForm`, `handleToggleCategoryActive`, `handleDeleteCategory` → confirmation `Modal`), so no decision gained a second path. `Delete` is absent for a canonical category (the server answers 409) and disabled with the reason when `item_count > 0`. | APPLIED — moved, not dropped |
| the legacy `Finder Share` / `Agent Share` / `Platform Share` columns | not on the drawing. The split is printed in the panel's `RECORD` block, with the sentence that says the platform-wide 33/25/42 policy sets it and it is not editable per category. | APPLIED — moved, not dropped |
| the separate `Finder and Agent category proposals` card above the table | the drawing's FOURTH ROW is a proposal (`Stationery (proposal)`, pill `Pending proposal`), so proposals are rows of this table and their review actions live in the panel. Keeping the card would have listed the same records twice — the old page's shape, not the drawing's. | APPLIED — folded into the board |
| a proposal's `Items 2` and `Customer fee —` | a proposal holds no items and prices nothing before an administrator creates it. The row prints an em dash in the ID, Sensitive, Customer fee and Items cells, and the panel prints `Suggested times` (how many times that name was proposed), which is what the number actually counts. | RECORDED — figure relabelled |
| the aside's `HISTORY` block (`Status: Active — Today`) | no endpoint returns a category's history, and the row carries no timestamp. A timeline synthesised from `is_active` would be an invented audit trail (the refusal every panel in this group made). The panel prints `RECORD` (pricing model · payout split · customised · elevated review) and says there is no history endpoint. | RECORDED |
| `4 of 4 shown` | the live strip prints the real window over the rows this read returned (`1–4 of 4 rows this read returned`) with a working pager, inside the card as drawn. The endpoint has no pagination, so the strip must not read as a database page. | APPLIED — with the live wording |
| the sample rows (`24` categories, `National ID Card 212`, `Phones 168`, `Stationery 0`) | mockup rows. The live cells print the server's own name, id, `item_count`, the fee the engine would lock and the lifecycle state. The parity scene supplies the drawing's three categories plus its proposal through `DRAWN_CATEGORIES`, because the harness's default answer for this endpoint was the PUBLIC category shape (no fee, no item count, no lifecycle state). | RECORDED |

## `AdminOps--payment-strikes` — STEP 15 (item 14)

| element the drawing shows | why it is not built | status |
|---|---|---|
| `Export CSV` | no route in this build exports anything, and a CSV of a strike table is a list of phone numbers with a payment-failure history — personal data leaving the server with no audit row behind it. The drawn slot carries the one control this card actually has, `Clear filters`. | RECORDED |
| `CLEARED, 30 DAYS` tile | the read (`db.getAllPaymentStrikes`) returns the aggregate `claim_payment_strikes` row plus `active_strike_count`. It carries `is_cleared_by_admin`, but the only per-clear timestamp (`legacy_cleared_at`) records LEGACY clears, and a fully cleared phone is filtered out of the read entirely (`strike_count > 0 || active > 0`) — so "cleared in the last 30 days" cannot be computed from it. The tile prints `CLEARED BY ADMIN`, the rows this read returned that the server marked cleared, and its hint says which figure that is. | RECORDED — label states the figure |
| the `Last 30 days` default in the period select | a row whose `last_strike_at` was never recorded is kept in EVERY period, because hiding a restriction because its timestamp is missing would hide a person the gate may still be blocking. Defaulting to a window would therefore hide rows on first paint for no reason the operator chose; the select opens on `All time`. | RECORDED — default changed |
| the two KPI figures `11` / `2` | `GET /api/admin/payment-strikes` returns an ARRAY with no totals. The tiles count the rows this read returned (`in this read`) and say so. | RECORDED — counted from the loaded rows |
| the `STRIKE LIMIT 3` tile | kept, because it is the one figure that is NOT a count: `PAYMENT_STRIKE_RESTRICTION_THRESHOLD` is the configured threshold the server enforces, and the board prints that constant (mirrored in `strikesBoard.ts` and pinned to the policy module by a test). | APPLIED |
| the panel's `USR-3311` id line | no admin endpoint returns a user id for a strike row — `claim_payment_strikes` is keyed by the phone number. The panel prints the stored number there instead of inventing an identifier. | RECORDED — id line is the phone |
| the empty `Action` cells on both drawn rows | the drawing reserves the column and paints nothing in it (its one clear control lives in the aside). It carries the console's existing per-row `Clear strikes`, so the six drawn columns are all real and the old row capability is not dropped. Both the cell and the panel call ONE callback. | APPLIED — column filled, not dropped |
| the aside's `HISTORY` block (`Status: Blocked from claims — Today`) | the individual strike records (`claim_payment_strike_records`) do carry a real timeline, but NO admin endpoint returns them. A timeline synthesised from `last_strike_at` would be an invented audit trail. The panel prints `RECORD` (raw strike count · before the window · cleared by admin · active window) and says there is no history endpoint. | RECORDED |
| the masked phone `0733 ••• 551` as the ONLY form of the number | kept in the table and the title, but the panel prints the WHOLE number. The old console printed it in full, and clearing a strike is an action against one customer, so the number the server keys on stays visible where the operator confirms the action. | APPLIED — mask kept in the row, number restored in the panel |
| the sample rows (3 active strikes, `4 Dec`) | mockup rows. The live cells print the server's `active_strike_count`, the policy limit, the state the gate would enforce and the UTC day of `last_strike_at`. The parity scene supplies the drawing's two records through `DRAWN_STRIKES`, because the harness's default answer for this endpoint was an empty list. | RECORDED |



Kept here so the canvas is not edited by mistake. These are implementation gaps
(bucket (a)), not drawing excesses:

| board | element | why it is buildable |
|---|---|---|
| `AdminOps--webhooks` | the row detail `<aside>` (`WH-7710` + `Received / Delivery / Authentication / References / Session resolution / Diagnostic`) | every drawn field is already on the row: `AdminWebhookDeliveryView` carries `receivedAt`, `id`, `provider`, `eventTopic`, `authenticated`, `claimId`, `paymentSessionId`, `providerInvoiceId`, `sessionResolution`, `diagnostic`. Selecting a row and filling the panel issues **no request** and the drawn panel has no controls, so nothing about it is non-live. |
| `AdminOps--webhooks` | footer strip inside the card | the shared `AdminDataTable` already renders its strip inside the card; the live panel paints its pager outside it. |
| `AdminOps--ledger`, `AdminOps--claims`, `AdminOps--payout-integrity`, `AdminOps--stranded`, `AdminOps--found-items`, `AdminOps--lost-reports` | footer strip inside the card | same shared primitive; ported on the claims, payout, found-items, stranded and lost-reports boards already. |
| `AdminOps--lost-reports` | the row detail `<aside>` (`LR-5521` + pill, the eight field pairs, the note, `RECORD`, the classification select and the action row) | every drawn field is on the row (`AdminLostReportListView`), the four writes are the console's existing reason-required controls, and selecting a row issues **no request**. The record's own status is the sub-line under the reference (the drawn cell carries the reference alone) and the old `Exact place` / `Created` columns are the panel's `Area and landmark` / `Created` pairs, so no column's information was dropped. |
| `AdminOps--stranded` | the row detail `<aside>` (`Reference · status pill · Hub holding it · Administrative unit · Assigned · Custody · Review`, the note, and `Return to queue`) | every drawn field is on the row, the ONE action is the console's existing `handleRequestRelease` → reason-required confirmation → audited `POST /api/admin/items/:id/unassign`, and selecting a row issues **no request**. The custody sentence, the standing badge and the server's `refusal` ride inside the drawn cells instead of the drawn one-liners. |

## When a correction is applied

Each `APPLIED` pass touches exactly three copies plus their styles, and keeps the
`pages/` copy byte-identical to the design copy (the foundation guard checks that):

1. `design/return4me-design-handoff/reference/jsx/AdminOps--<board>.tsx`
2. `design/return4me-design-handoff/reference/html/AdminOps--<board>.html`
3. the matching `mockup-source` page + `styles/pages` copy

After that the board is re-measured at 1440 and 390 and the new reference height
and pixel ratio are written into `docs/design-parity-baseline-group-h.md`. Never
restyle anything else in the drawing while removing the element.

---

## Six second-pass sheets: dropped duplicate global keyframes; the global ones already ship

The six second-pass page sheets installed ahead of their ports (`account-more`,
`agent-states`, `finder-extra`, `staff-auth`, `support`, `emails`) each
re-declared the platform's **global** animation names at the sheet root. A page
layer must not repaint an animation that already ships, so every
`@keyframes r4m-rise` and `@keyframes r4m-pulse` block is removed from **both**
copies — `design/return4me-design-handoff/styles/pages/<page>.css` and
`src/styles/r4m-ui/pages/<page>.css` — which stay byte-identical to each other
(checked after the edit: `design == src` for all six).

| removed from each of the six sheets | the declaration the page now resolves to |
|---|---|
| `@keyframes r4m-rise` ×2 (an 18px copy and a 16px copy) | `src/styles/r4m-ui/pages/admin-sections.css` (`translateY(16px)`), imported at `src/index.css:16`. The 16px copy sat *after* the 18px one inside each sheet, so the shipped value was already 16px — this removal is provably paint-neutral, not a 16→18px fix. |
| `@keyframes r4m-pulse` ×1 (orange `rgba(234,122,28,…)`) | the same file, whose body is identical — the global one keeps it. |

Audited and deliberately **left in place**, because neither can change a shipped paint:

| name | why it stays |
|---|---|
| `r4m-pop` ×2, `r4m-flip` ×1, `r4m-fade` ×1, `r4m-spin` ×1 | body-for-body identical to the declaration the page already resolves to (`base.css` for `pop`/`flip`, `admin-sections.css` for `fade`/`spin`), so re-declaring them is a no-op on every page. |
| `r4m-scan` ×1 | declared nowhere else in `src/` — it is this handoff's own vocabulary (it also appears in `design/…/styles/pages/dark-mode.css`), so it cannot shadow anything. It stays with the sheets it belongs to. |

Evidence (measured after the edit, `npm run build` → `dist/`):

| state | 1440 | 390 | ref / live page height |
|---|---|---|---|
| `Main--default` | 0.49% PASS | 0.49% PASS | 4599 / 4599 px, 9247 / 9247 px |
| `ItemDetail--ordinary` | 0.43% PASS | 1.39% PASS | 1062 / 1062 px, 2093 / 2093 px |
| `ItemDetail--sensitive` | 0.47% PASS | 1.38% PASS | 1033 / 1033 px, 2161 / 2161 px |

`r4mFoundation.test.ts` (design copy == src copy, imported by `index.css`) 9/9,
`npm run lint` and `npm run build` both exit 0.

Status: APPLIED (both copies, all six sheets).

---

## GROUP F — `Agent`, `AgentStates`, `SocialPosts` (audit stage)

Audits: `artifacts/audit/Agent.md`, `AgentStates.md`, `SocialPosts.md`. Nothing in
this group has been `APPLIED` yet: the drawn elements below are `RECORDED`, and they
are removed in one pass per board once that board's port is final (the same rule as
group H — removing an element moves the reference geometry, so it is done once,
against a settled live layout, not per measurement).

### `Agent--queue` · `--handovers` · `--earnings` · `--payout`

| element the drawing shows | why it is not built | status |
|---|---|---|
| the toolbar `Last 30 days` period select | `/api/agents/queue` takes no window: it returns what is in the agent's queue NOW (`src/services/agentApi.ts`, `GET /api/agents/queue`). A client-side window over the loaded rows would let an agent read a narrowed list as proof that nothing older is waiting. | RECORDED |
| an export control on the queue toolbar | no route in this build exports anything, and a browser-side CSV of an agent's queue is new data egress with no audit row behind it. | RECORDED |
| `Withdraw now` on the earnings frame | no agent endpoint initiates a payout; amounts only leave through the admin settlement path. The live card prints `totalEarned` / `pendingSettlementEarnings` and both are server-computed. | RECORDED |
| the `Instant payout` switch and the `Bank account` tab on the payout frame | `config/payoutDestinations.ts` pays Personal M-Pesa only, and `/api/agents/payout-settings` returns ONE masked Personal M-Pesa destination. A bank tab would offer a destination the executor refuses. | RECORDED |
| the per-row overflow menu on the handovers frames | no endpoint behind it: the row carries exactly two actions, `Confirm viewing` and `Confirm handover`. | RECORDED |

### `AgentStates`

| element the drawing shows | why it is not built | status |
|---|---|---|
| the whole `Application rejected` screen (reason from the reviewer, `What to fix`, `Fix and resubmit`, `Decision — Rejected on 6 Dec by Amina Yusuf`) | **no live state exists.** The queue error card knows three headings — pending approval, account suspended, hub unavailable (`AgentView.tsx:1223-1227`) — and no agent endpoint or DTO carries a rejection reason, a reviewer, a decision time or a re-application path (`AgentApiError` carries a message and a code only). Building it would invent all four. | RECORDED — board not ported |
| `Edit my application` on the vetting frame | the registration wizard renders only while signed out (`AgentView.tsx:953` gates it on `!token`) and no agent endpoint patches a submitted application. | RECORDED |
| the `Application received 5 Dec, 14:02` / `Documents checked` / `Site check` timeline with timestamps | no endpoint returns an application-status history; the live card prints the three process steps as text. The port keeps the steps and prints no timestamp it cannot source. | RECORDED |
| `Cancel this change` on the payout frame | `agentApi` has no cancel endpoint (only `GET /api/agents/payout-settings` and `POST …/change-request`); cancelling a destination change is an administrator action. | RECORDED |
| the drawn `Equity bank ••• 6621` requested destination | bank destinations are not supported by the payout policy at all; the live notice prints `masked_proposed_destination` for a Personal M-Pesa number. | RECORDED |
| `Contact support` / `Policies & support` | **kept**: already live as a link row on the hub (`AgentView.tsx:1387-1399`, incl. `mailto:support@return4me.co.ke`). The port restyles it, it does not rebuild it. | APPLIED — kept, restyled |

### `SocialPosts` — all five frames

| element the drawing shows | why it is not built | status |
|---|---|---|
| the five template canvases (`feed 4:5`, `square 1:1`, `story 9:16`, plus the Telegram and X caption variants) | the board is an **export studio** (`Social post templates`, `Exports at 1080 × 1350`, `reference/jsx/SocialPosts--feed.tsx:16-62`). The artwork is produced at export time by a design tool; the app has no renderer, so a React canvas would be a second, drifting source of the published look. | RECORDED — whole board |
| the `Image size` and `Caption for` segmented controls | they switch between the five drawn states; nothing live consumes the choice — no export call, no caption record, no platform target. | RECORDED |
| the export-dimensions strip | there is no export endpoint; printing dimensions the app cannot produce is a claim about a capability it does not have. | RECORDED |
| everything else on the board (sample listings, captions) | mockup copy; the live console never composes public captions in the browser. | RECORDED |

Status: APPLIED (both copies, all six sheets).

## Group D — public auth entry and Become Agent

### Auth artboards: live account choices versus inert sign-in/register controls

| Exact drawing copy / element | Classification | Evidence and correction |
|---|---|---|

| “Owners, finders, agents and administrators all sign in here. You're taken to the right dashboard for your role.” | DRAWN-NOT-LIVE | `reference/jsx/Auth--sign-in.tsx:21`. The public chooser has only Owner/Claimant and Agent choices; Admin uses the separate `/console` gate (`src/App.tsx:266-271`). Removed the inaccurate statement. |
| “Enter your phone number and we’ll email you a one-time code.” | DRAWN-NOT-LIVE | `reference/jsx/Auth--sign-in.tsx:32`. The chooser never requests credentials; phone/email-code authentication remains on `/account` and `/agent_portal`. Removed from the reference. |
| “You're returned to where you were straight after signing in.” | DRAWN-NOT-LIVE | `reference/jsx/Auth--sign-in.tsx:59`. The current handoff uses `navigate('/account', 'home')` (`src/App.tsx:1125-1128`); it does not promise a return-to-origin flow. Removed this unsupported promise. |
| “Tracking a claim needs a Return4me account.” | IMPLEMENTED | `reference/jsx/Auth--sign-in.tsx:59`; retained as the compact helper in `src/components/SignInView.tsx`. |
| “Welcome back” | DRAWN-NOT-LIVE | `design/return4me-design-handoff/reference/jsx/Auth--sign-in.tsx:28-31`. The live chooser heading is “Sign in to Return4me” (`src/components/SignInView.tsx:49-52`); the drawn title is not an authentication state. The reference keeps the page-level sign-in heading only. |
| “Sign in”, “Register” tabs | DRAWN-NOT-LIVE | `reference/jsx/Auth--sign-in.tsx:35-42`, `Auth--sign-in-code.tsx:35-42`, `Auth--register.tsx:35-42`. The public chooser has no modes or tab state (`SignInView.tsx:18-28,39-42)); the account surfaces own their respective auth paths. Removed from the reference states. |
| “Phone number”, placeholder “07XX XXX XXX”, “Send sign-in code” | DRAWN-NOT-LIVE | `reference/jsx/Auth--sign-in.tsx:46-54`. `SignInView.tsx:18-28` explicitly forbids credentials or session logic on this page. Removed; no phone field or code request was added. |
| “Verification code”, “Back to phone”, “Resend code” | DRAWN-NOT-LIVE | `reference/jsx/Auth--sign-in-code.tsx:54-68`. The public route has no code step; `SignInView.tsx:18-28` hands off to `/account` and `/agent_portal`. Removed from the reference state. |
| Register form fields “First name”, “Last name”, “Phone number”, “Email address”, consent checkbox and “Create account” | DRAWN-NOT-LIVE | `reference/jsx/Auth--register.tsx:46-86`. The live chooser does not register; customer auth is on `/account`, agent registration on `/agent_portal`. Removed from the reference state. |
| “Owner / Claimant”; “For people who lost something, want to claim a found item, or are tracking a claim they already started.”; “Search for a lost item”; “Claim a found item you own”; “Track or continue a claim”; “Continue as Owner / Claimant”; “You sign in with your phone number and a one-time code sent to your verified email address.” | LIVE-ONLY | `src/components/SignInView.tsx:51-64`. Kept in the split form half; Owner/Claimant callback remains unchanged. |
| “Agent”; “For registered Return4me agents, or anyone applying to become one. Agents receive drop-offs, store items safely and hand them back to verified owners.”; “Agent applications are reviewed and vetted before an account is activated.”; “Continue as Agent”; “Sign-in and new applications for agents are handled on the same secure page.” | LIVE-ONLY | `src/components/SignInView.tsx:73-85`. Kept in the split form half; Agent callback remains unchanged. |
| “Not an agent yet?”; “See what the work involves and what is required before you apply.”; “Become an Agent” | LIVE-ONLY | `src/components/SignInView.tsx:94-97`. Kept with the existing Become Agent callback. |

### Auth artboards — GROUP D re-pin: documented copy corrections (not applied to immutable baseline)

The rows above describe the older two-account chooser. The live `/sign-in`
route now runs the customer flow in place, using the existing authentication
endpoints and session rules. The live implementation therefore contains the
phone/code/register flow, but Step 1 explicitly restores the reference JSX, HTML
and mockup source byte-for-byte from immutable commit `6f896c04`.

That restoration reinstates the original sample email (“Code sent to
j••••@gmail.com. It expires in 10 minutes.”) and the consent checkbox in the
reference drawings. These remain DRAWN-NOT-LIVE / false sample elements; they
must not be implemented in the live flow. The corrections below were
**RECORDED — immutable 6f896c04 restoration** and unapplied in Step 1; ONE of
them has since been applied to the drawing by product decision in Step 2e — the
sent-panel sentence (row marked APPLIED, which keeps the original drawn sentence
so the change is reversible). Every other row still stands as recorded and
unapplied. Historical parity measurements in the rows describe the previously
edited drawings and are not current measurements against the restored baseline.

| Exact drawing copy / element | Classification | Evidence and correction |
|---|---|---|
| “Sign in” / “Register” tabs with the sliding thumb | IMPLEMENTED | `reference/jsx/Auth--sign-in.tsx:35-42`. Supersedes the tab row above: the tablist now switches the drawn form itself (`src/components/SignInView.tsx:280-310`), keyboard included (ArrowLeft / ArrowRight, `SignInView.tsx:93-100`). |
| “Phone number”, placeholder “07XX XXX XXX”, “Send sign-in code” | IMPLEMENTED | `reference/jsx/Auth--sign-in.tsx:46-54`; `SignInView.tsx:328-344,391-401`. Posts the existing `POST /api/customer/login` with the number normalized exactly as `services/auth.ts` normalizes it; no endpoint, validation rule or session rule is added. |
| “6-digit code”, “Change number”, “Verify and sign in”, “Didn’t get it? Resend code in 0:45” | IMPLEMENTED | `reference/jsx/Auth--sign-in-code.tsx:52-70`; `SignInView.tsx:405-464`. The code is checked by the existing `POST /api/customer/login/verify`; the 45-second countdown is real and the resend only becomes a control when it reaches zero. |
| Register fields “First name”, “Last name”, “Phone number”, “Email address”, “Create account” | IMPLEMENTED | `reference/jsx/Auth--register.tsx:44-73,86-88`. The drawn two name fields compose the ONE `fullName` the existing `POST /api/customer/register` contract takes (`SignInView.tsx:106-116,315-367`). Registration is not a session: the server creates an INACTIVE account and mails an activation link, so “Create account” ends on the pending panel (`SignInView.tsx:140-145,467-479`), not on a dashboard. |
| Consent row “By creating an account you agree to the Terms and Privacy Policy.” | RECORDED — immutable 6f896c04 restoration | The drawing used to draw a 20px consent CHECKBOX inside a 26px label row (“I agree to the Terms of Use and Privacy Policy.”, `reference/jsx/Auth--register.tsx` as generated before this correction). No register contract accepts a consent field, so a tick could either do nothing or add a refusal the server does not have; the live row is a statement that the account holder agrees, which is what the terms and privacy pages already say. The immutable baseline drawing still contains the checkbox and the original consent sample. The live page keeps the truthful statement; the checkbox/sample-copy correction remains recorded but unapplied under Step 1. The previous edit had drawn that statement itself — the same `<p>`, the same 13.5px/1.5 type, the same 26px row, the same two links (`/terms`, `/privacy`) — so the two pages agree glyph for glyph instead of differing by a control the page cannot render: `mockup-source/Auth.dc.html:74`, `reference/html/Auth--register.html:55`, `reference/jsx/Auth--register.tsx:74-78`; live `src/components/SignInView.tsx:370-382`. Nothing about the register request, its fields or the session changed. Why the live wording is also the wording that fits: the sentence measures 411.5px inside the drawing’s own 440px column (28.5px of slack, one 26px line), while the drawing’s old label makes it 454.5px — 14.5px past the column, so the old wording wraps, the drawn 26px row becomes 40.5px and every centred pixel below it moves. The link therefore reads “Terms”. Historical measurement against the previously edited drawing: 0.64% at 1440 (900 ref / 900 live) and 1.51% at 390 (1331 ref / 1331 live). This is not a measurement against the restored 6f896c04 baseline. Re-measured on the restored drawings (Step 2d, `--only Auth`, nothing masked): **0.81%** at 1440 (900 ref / 900 live) and **1.96%** at 390 (1331 ref / 1331 live) — the checkbox the page cannot render costs less than the gate at both widths. |
| Sent panel “If this account has a verified email address, a sign-in code has been sent to it. Otherwise, verify your email address first.” | APPLIED — documented correction (bucket b: a drawn sentence that is false) | The drawing used to draw a sample, “Code sent to **j••••@gmail.com**. It expires in 10 minutes.”, and two of its claims cannot be printed. Naming the address confirms the account exists — `/api/customer/login` deliberately answers with the sentence above instead (`src/server.ts:2061-2071`, the string at `:2106-2109`) — and the drawn ten-minute life is really five (`src/services/customerAuth.ts:38`, `CUSTOMER_OTP_TTL_MS = 5 * 60 * 1000`). The panel prints the endpoint message verbatim and is not re-worded in the client, because that sentence is the endpoint’s designed guidance to the account itself (“the generic response below tells it, without telling anyone ELSE anything, that email verification is the thing to do next”, `src/server.ts:2069-2071`); a one-line client-side substitute was measured (0.84% at 1440, 2.38% at 390) and rejected for dropping the “otherwise verify your email address first” branch for exactly the accounts that need it. **APPLIED in Step 2e**: the three drawing files now draw that endpoint sentence verbatim, so the artboard no longer contains the masked-address and ten-minute sample. The correction is made to the drawing only — the live page prints the endpoint's generic response, unchanged, in the same panel `<div>`, so the panel, the centred column above it and the resend line below it are the drawing’s own geometry on both sides: `mockup-source/Auth.dc.html:62`, `reference/html/Auth--sign-in-code.html:53`, `reference/jsx/Auth--sign-in-code.tsx:45-47`; live `src/components/SignInView.tsx:411-413`. The sentence the drawing used to carry, kept here so the change is reversible: `Code sent to <b>j••••@gmail.com</b>. It expires in 10 minutes.` Nothing about the login request, the code check or the countdown changed. The statement is two lines at 440px and three at 310px, so the drawing’s 390 page grew 21px to 1143px — the height the live page already had — and the resend line and the closing note now sit on the same rows on both sides instead of 21px apart. Historical measurement against the previously edited drawing: 0.66% at 1440 (900 ref / 900 live) and 1.83% at 390 (1143 ref / 1143 live). This is not a measurement against the restored 6f896c04 baseline. Re-measured on the restored drawings (Step 2d, `--only Auth`, nothing masked): **4.00%** at 1440 (900 ref / 900 live) and **8.62%** at 390 (1122 ref / 1143 live). The 21px was the panel itself — the endpoint sentence is two lines where the drawn sample is one — and it is now the drawing's own height too: with the correction applied, Step 2e (`--only Auth`, nothing masked) measures **0.63%** at 1440 (900 ref / 900 live) and **1.74%** at 390 (1143 ref / 1143 live), both PASS. Reversal is the sentence above put back into the three files at the lines named; nothing else in this correction changed. |
| Left-panel paragraph “Owners, finders, agents and administrators all sign in here. You're taken to the right dashboard for your role.” | APPLIED — documented correction (bucket b: a drawn sentence that is false) | `reference/jsx/Auth--sign-in.tsx:21`, `reference/jsx/Auth--sign-in-code.tsx:21`, `reference/jsx/Auth--register.tsx:21`; `reference/html/Auth--sign-in.html:42`, `reference/html/Auth--sign-in-code.html:42`, `reference/html/Auth--register.html:42`; `mockup-source/Auth.dc.html:45`. The sentence was already recorded DRAWN-NOT-LIVE in the GROUP D re-pin table above ("The public chooser has only Owner/Claimant and Agent choices; Admin uses the separate `/console` gate (`src/App.tsx:266-271`). Removed the inaccurate statement."). It is false of the live page: administrators sign in at `/console`, agents at `/agent_portal`, and this page signs customers in with a phone number and a one-time code (`src/components/SignInView.tsx:328-344,391-405`), so no single sign-in here leads every one of those roles "to the right dashboard". **APPLIED in Step 2f**: the seven drawn copies (three jsx, three html, one mockup source) now print the live sentence verbatim — `Customers and claimants sign in with a phone and a one-time code. Agents and administrators have their own pages.` (`src/components/SignInView.tsx:254-261`) — inside the same `<p>` box (15.5px/1.6, max-width 480px, margin 12px 0 0), so the artboard and the page agree glyph for glyph: the drawn box measured 310x74 (three lines) at 390 and two lines at 1440 before the change, and both sides measure the same after it. The sentence the drawing used to carry, kept here so the change is reversible: `Owners, finders, agents and administrators all sign in here. You're taken to the right dashboard for your role.` Nothing about the page, its endpoints, its fields or its session changed — the live page already printed this sentence. Why it had to be the drawing: at 390 the drawn paragraph was 6 350 of the board's differing pixels (1.22% of the 519 090px page) — the same three lines, different words — which alone kept `Auth--register@390` at 2.03% and `Auth--sign-in@390`/`Auth--sign-in-code@390` just under the gate. Re-measured after the edit (`--only Auth`, three consecutive runs, nothing masked, threshold untouched): at 390 `Auth--register` **0.86% / 0.78% / 0.86%**, `Auth--sign-in` 0.39% / 0.30% / 0.30%, `Auth--sign-in-code` 0.46% / 0.37% / 0.46%; at 1440 `Auth--register` 0.31% on all three runs (was 0.81%), `Auth--sign-in` 0.09%, `Auth--sign-in-code` 0.13–0.16%; page heights 900/900, 1061/1061, 1143/1143, 1331/1331 on every run. The register consent row stays recorded-unapplied above: it is 2 154px (0.42%) of the 390 board and does not decide the gate. |

### Become Agent artboard: single registration surface and truthful content

| Exact drawing copy / element | Classification | Evidence and correction |
|---|---|---|
| “Apply to become an agent” linked to `#apply`; application form “Agent application”; “Business name”; “Contact person”; “County”; “Area / landmark”; “Personal M-Pesa number”; “Opening hours”; “National ID photograph”; “Shop-front photograph”; “Submit application” | DRAWN-NOT-LIVE — CORRECTED | `src/__tests__/becomeAgentReferenceCopies.test.ts:10-17` pins the absence in all three reference copies. The inert CTA and application form are removed from `reference/jsx/BecomeAgent--default.tsx`, `reference/html/BecomeAgent--default.html` and `mockup-source/BecomeAgent.dc.html`. The public explanation delegates to the existing `/agent_portal` registration surface (`src/components/BecomeAgentView.tsx:45-53`); no second form or upload control is built. |
| Placeholder footer links “Agent Partner Agreement”, “Code of Conduct”, “Claims and Handover”, “Fees and Payouts”, “Complaints”, “Contact Support” with `href="#" ` | DRAWN-NOT-LIVE — CORRECTED | Replaced with the real shared footer destinations and current operator/support disclosure in `reference/html/BecomeAgent--default.html:166-171` and `mockup-source/BecomeAgent.dc.html:153-158`. The footer structure remains; dead destinations are not left as inert links. `src/__tests__/becomeAgentReferenceCopies.test.ts:38-47` guards the destinations and disclosures. |
| Agreement requirement and acknowledgement | IMPLEMENTED | The corrected public checklist now states the real Terms of Service, Agent Partner Agreement, Agent Code of Conduct and Privacy Policy acknowledgement at `reference/html/BecomeAgent--default.html:115`, `reference/jsx/BecomeAgent--default.tsx:222` and `mockup-source/BecomeAgent.dc.html:117`. The public page has no checkbox; the actual registration consent remains on `/agent_portal` (`src/components/AgentView.tsx:1128-1139`). |
| “Your business details and location are checked.”; “Your national ID document and shop-front photograph are checked securely by an authorised administrator.”; “You are notified by email once you are activated.” | IMPLEMENTED IN DRAWN PANEL | Preserved in the existing `What you'll need` panel at `reference/html/BecomeAgent--default.html:118-124`, `reference/jsx/BecomeAgent--default.tsx:227-235` and `mockup-source/BecomeAgent.dc.html:120-126`. The real application review stages remain explicit; they are not removed for visual fit. |
| “An administrator approves your application before you can receive any item.”; “You must verify your email using the link we send you. An administrator separately reviews your application and approves it. Both steps must be complete before you can operate.” | IMPLEMENTED IN DRAWN PANEL | Both disclosures remain in the approval block at `reference/html/BecomeAgent--default.html:124-125`, `reference/jsx/BecomeAgent--default.tsx:233-234` and `mockup-source/BecomeAgent.dc.html:126-127`. |
| “Your share of the service fee is paid to a personal M-Pesa phone number, using M-Pesa Send Money. Enter the number exactly as it appears in M-Pesa so the payment reaches you.” | IMPLEMENTED IN DEFAULT FAQ | Exact answer is present at `reference/html/BecomeAgent--default.html:142`, `reference/jsx/BecomeAgent--default.tsx:265-266` and `mockup-source/BecomeAgent.dc.html:168`. No amount or percentage is introduced. |
| “This records your payout as pending settlement — funds are not released until the dispute window closes and settlement is approved and initiated.” | LIVE-ONLY | `src/components/AgentView.tsx:1523-1528`. Reused verbatim as the answer to “When do I get paid?”; no timing or payout-policy change. |
| “Before an item leaves your premises you confirm the owner’s identity and their collection code. The handover is a guarded moment between two people in one place — never an arrangement between strangers.” | LIVE-ONLY | `src/components/BecomeAgentView.tsx:29,119`. Reused verbatim as the answer to “What if the wrong person collects an item?” |
| “Your payout destination is where Return4me sends your commission. Changing it is a reviewed process: a new number is never used until an administrator has called it and confirmed you control it, and a second, different administrator has approved the change. No verification code is sent in this deployment.” | LIVE-ONLY | `src/components/agent/PayoutSettingsCard.tsx:188-193`. Reused verbatim as the answer to “Can I change my payout number later?”; no change request or verification flow is created on this page. |


| “Finders drop items off at your premises using a drop-off code. You check the item in and hold it securely until its owner collects it.”; “Before releasing anything you confirm the owner’s identity and their collection code. Every handover happens face to face, at your premises.”; “When an item is collected, the agent receives a share of the recovery fee for that handover.” | IMPLEMENTED IN DRAWN CARD GRID | These three live responsibilities occupy the existing Why join card grid at `reference/html/BecomeAgent--default.html:90-92`, `reference/jsx/BecomeAgent--default.tsx:95-115` and `mockup-source/BecomeAgent.dc.html:92-94`. They remain in the drawn section structure, not a separate hidden or compact side panel. |
| “Back to Sign In” | IMPLEMENTED IN DRAWN FAQ COLUMN | The existing return action is inside the FAQ column at `reference/html/BecomeAgent--default.html:137`, `reference/jsx/BecomeAgent--default.tsx:252` and `mockup-source/BecomeAgent.dc.html:135`; the live `onSignIn` callback is unchanged. |

### Step 2 application status — APPLIED

The documented BecomeAgent corrections are now applied consistently to all three source copies. The inert application CTA/form and upload/consent controls are absent; the real review stages, approval disclosures, responsibility cards, FAQ return action and truthful default payout answer remain inside their existing drawn sections. Placeholder footer anchors were replaced with the actual public destinations and operator/support disclosure. The four FAQ answers remain available in the mockup source's state data, while only the first answer is expanded in the default board. The app-owned appearance preference control is relocated from the global navbar to the existing hero action group on this page; the preference state/cycle handler is unchanged (`src/components/Navbar.tsx:40,75,196`, `src/App.tsx:1024,1288`, `src/components/BecomeAgentView.tsx:139`). The public header actions now follow the drawn order and variants on this route. The parity gate remains 2% at 1440px and 390px; no section is masked.
### Retained agent upload guidance

| Exact live copy | Classification | Evidence and treatment |
|---|---|---|
| “Required: upload a clear, readable photo, up to 5MB.”; “The ID photo is kept private and visible only to authorised reviewers.” | IMPLEMENTED | Exact live upload guidance in `src/components/AgentView.tsx:770-835`. Preserved in the public checklist; the ID privacy sentence is not removed to gain space. |


## Claimant account boards — Group E (audit before port)

The following differences are **RECORDED**. They are not authorization to remove live functionality. The claimant drawings remain reference-only until the live port is measured.

### LIVE-ONLY — preserve verbatim

| Live-only copy / behaviour | Evidence in live source | Required treatment |
|---|---|---|
| “Choose which optional email updates you receive. Your in-app notification history remains available here.” | `src/components/customer/NotificationCentre.tsx:289` | Keep the notification preferences explanation and its email/in-app category settings. |
| “No new notifications”; “Your past notifications will appear here.” | `src/components/customer/NotificationCentre.tsx:376-382` | Keep active/history empty states. |
| “Update your display name. Your email address and phone number require verification before they can change.” | `src/components/customer/CustomerAccountSecurity.tsx:230-231` | Keep profile edit limits and verification explanation. |
| “A verification code is sent by email. Your existing sign-in details remain active until verification succeeds.” | `src/components/customer/CustomerAccountSecurity.tsx:243-244` | Keep identity-change verification and current identity until success. |
| “Review devices signed in to your account. You can sign out all other devices while keeping this one active.” | `src/components/customer/CustomerAccountSecurity.tsx:276-277` | Keep device/session review and guarded revoke-other-sessions flow. |
| “Download a copy of the personal account data Return4me makes available to you.” | `src/components/customer/CustomerAccountSecurity.tsx:320-324` | Keep data-export capability. |
| “You may use a different Kenyan M-Pesa number from the phone registered to your claim. The claim owner phone is still used to verify your account.” | `src/components/customer/ClaimPaymentAction.tsx:403-408` | Keep payer-phone distinction and validation. |
| “Your claim stays open for … after the agent confirms the item. A single M-Pesa prompt only stays valid for … — if one expires, your claim is still open and you can ask for a new prompt.” | `src/components/customer/ClaimPaymentAction.tsx:469-476` | Keep separate claim/payment-session windows, retry and escrow disclosure. |
| “We will keep using the information in this report to identify potential matches as eligible found items enter the system.” | `src/components/customer/LostReportsSection.tsx:353-357` | Keep truthful no-match/empty state and existing report workflow. |
| “One possible match — not confirmed as yours” / “N possible matches — not confirmed as yours” | `src/components/customer/PossibleMatches.tsx:236-240` | Keep the explicit unconfirmed-match warning. |
| The Notifications section, active/history tabs, read state, preferences and server-backed notification list | `src/components/CustomerDashboard.tsx:92-97,119-124,674-681`; `NotificationCentre.tsx:228-407` | Keep Notifications as a live-only account section. Do not remove it because no separate artboard exists. |
| Signed-in device/session management, identity verification and personal data export | `CustomerAccountSecurity.tsx:224-325` | Keep the complete live Security capability when mapping the Profile drawing. |

### DRAWN-NOT-LIVE — do not implement as new behaviour

| Drawing element / exact sample copy | Evidence in reference | Reason / correction |
|---|---|---|
| “Notifications, 2 new” bell button | `design/return4me-design-handoff/reference/jsx/Claimant--overview.tsx:22-28` | Static button has no handler. Keep the real Notifications section in the sidebar; do not invent a header notification action. |
| “Jane Wanjiru” and “0712 345 678” profile defaults | `reference/jsx/Claimant--profile.tsx:91-98` | Sample identity values are not user data. Render live profile fields only; current phone remains masked and identity changes require verification. |
| “Email match alerts” and “Email updates” checkboxes plus “Save changes” | `reference/jsx/Claimant--profile.tsx:99-111` | These are two aggregate toggles with no matching two-boolean persistence contract. Existing notification preferences are category/channel-specific (email/in-app); do not invent a mapping or persist the drawing's sample checked state. Keep the real notification preferences UI in Notifications. |
| “0712 345 678” editable M-Pesa input and “Pay with M-Pesa” placeholder | `reference/jsx/Claimant--overview.tsx:252-265`; `reference/jsx/Claimant--claims.tsx:192-200` | Sample number and inert drawing control cannot replace `ClaimPaymentAction`, which owns payer validation, prompt creation, polling and recovery. |
| Static sample claim/item references, agent/location, dates, fee, match candidates and counts | `reference/jsx/Claimant--overview.tsx:92-148,161-170,273-326`; `Claimant--claims.tsx:97-200`; `Claimant--lost.tsx:90-138` | Bind only the existing customer-safe claim/report/match DTO fields. Do not copy sample values or expose sensitive document data. |
| Static “Hide code” example and sample collection code | `reference/jsx/Claimant--claims-paid-code.tsx:186-216` | Do not create a client-side code or countdown. Only display a code if the existing server-backed claim contract and live authorization rules permit it. |

Status: **RECORDED**. No drawing files or mirrored `styles/pages/account.css` were changed as part of this audit. Any future reference correction must be made only under the agreed drawing-correction rule and re-measured; no broad masks are authorized.

### Additional unsupported overview samples

| Drawing element / sample | Evidence in reference | Reason / correction |
|---|---|---|
| Overview KPI sample values: “LOST REPORTS 1”, “POSSIBLE MATCHES 2”, “FINDER REWARDS KES 0”, “1 pending handover” | `reference/jsx/Claimant--overview.tsx:116-148` | Lost-report totals are owned by `LostReportsSection` and are not loaded by the dashboard; the existing matches read is per report and rate-limited; no authoritative finder-reward aggregate is available in the claimant DTO. Do not invent or duplicate reads to fill these tiles. |
| Five-step claim timeline with sample timestamps and progress labels | `reference/jsx/Claimant--overview.tsx:175-245`; `Claimant--claims.tsx:115-179` | The customer-safe claim projection carries current status and timestamps, not a full status-event history. Keep the live status and payment action; do not synthesize a historical timeline. |
| “Pay recovery fee” amount, claim reference and agent/location sample | `reference/jsx/Claimant--overview.tsx:161-170,240-265` | Display only the fields actually present on the customer-safe claim projection and the payment component's own server-backed state; sample amounts, references and agent data are never copied. |

---

### Step 3b — `Claimant--profile`: the card built to the drawing, three controls not built

The Profile & alerts card is now drawn: `section.card` padding 28, the
`repeat(auto-fit, minmax(240px, 1fr))` grid with gap 18, the `h2` at 26px/700
across the whole first row, the Full name field and the button row spanning the
card (`src/components/customer/CustomerAccountSecurity.tsx:232-258`;
`src/styles/r4m-ui/claimant-overrides.css`, `r4m-account-profile-card` block).
The drawing itself is **not** edited for this board. What the drawing draws and
the page does not build:

| drawn element | evidence in the drawing | why the live page does not build it | status |
|---|---|---|---|
| editable `Phone` input | `reference/jsx/Claimant--profile.tsx:95-98`; `reference/html/Claimant--profile.html:85` | a phone number is not a plain profile field: the page's own rule is "Update your display name. Your email address and phone number require verification before they can change." (`src/components/customer/CustomerAccountSecurity.tsx:235`), and a change runs `POST /api/customer/profile/identity` with an email code and `POST …/identity/verify` (`:262-287`). A free input could not persist anything, and wiring it to the change flow would skip the verification gate. The drawn input slot therefore prints the live masked number as a read-only box of the drawn 50px/12px/`1px #D9D1BE` size, with no input appearance and no editing. | DRAWN-NOT-LIVE |
| `Email match alerts` checkbox | `reference/jsx/Claimant--profile.tsx:99-102` | there is no two-boolean notification contract: the live preferences are category/channel pairs in `src/components/customer/NotificationCentre.tsx:228-407` ("Choose which optional email updates you receive…"). Persisting one aggregate boolean would invent a setting the notifier does not read. The drawn slot carries the live **email** line instead (label + address + verified state), at the drawn row height. | DRAWN-NOT-LIVE |
| `Email updates` checkbox | `reference/jsx/Claimant--profile.tsx:103-106` | same as above. The row is not built and no control replaces it; its drawn 48px row is kept as an empty grid cell (`div.r4m-account-profile-slot`, `aria-hidden`) so the card keeps the artboard height at both widths. | DRAWN-NOT-LIVE |
| `Save changes` label | `reference/jsx/Claimant--profile.tsx:107-111` | the only write this form performs is the display name (`POST /api/customer/profile`, `saveProfile`), so the button prints the live `Save name` in the drawn button position and drawn metrics (46px, `0 20px`, 700 14.5px). Labelling it `Save changes` would promise the phone and the two toggles it cannot save. | DRAWN-NOT-LIVE — live label kept |

Still live-only on this board, unchanged and recorded above: the
"Security, devices, data and appearance" disclosure (identity change, signed-in
devices, data export, appearance) under the drawn card, inside the drawn page
width.

---

## GROUP D — BecomeAgent: the drawing authority restored

The Step 2 port rewrote the three reference copies (`reference/jsx`, `reference/html`,
`mockup-source`) to match the page it had built instead of building the page the
artboard draws. The rule is the other way round: the drawing is the specification,
and only a documented (a)/(b) correction may change it. Every one of those edits is
reverted, the three copies are the immutable `612ccb6f` artboard again, and the live
page now prints the drawn sentences. Reverted, in full:

| element the port had rewritten | what the drawing says (restored) |
|---|---|
| three "Why join" card titles and bodies | `Earn on each handover` · `New people through your door` · `Simple tools`, with the drawn bodies |
| the hero action group | `Apply to become an agent` (`href="#apply"`) then `Agent sign in` |
| the `#apply` section | the drawn card: eyebrow `Apply`, `Agent application`, the drawn paragraph, the drawn form, both upload rows and `Submit application`. The frame, eyebrow, heading and paragraph are printed verbatim; the form itself is NOT built (see the DRAWN-NOT-LIVE record below) |
| the cream "What you'll need" panel | the drawn five requirements; the port's added `How your application is approved` block is gone |
| the FAQ head and answer | eyebrow, `Agent FAQ` and the drawn answer to *How much do I earn per handover?*; no `Back to Sign In` button |
| the footer | the board's own partner footer (`Agent Partner Agreement`, `Code of Conduct`, `Claims and Handover`, `Fees and Payouts`, `Complaints`, `Contact Support`) |
| handover step 4 | `Your commission is booked, then paid once the dispute window closes.` |

`src/components/PublicFooter.tsx` gained the `agentPartner` variant that renders the
drawn footer, and `src/components/PublicFooter.tsx` still renders Main's four-column
footer everywhere else.

### DRAWN-NOT-LIVE - the drawn application form (bucket (c))

The `#apply` card is drawn; its **form is not built**. The fields stay in the three
reference copies at `612ccb6f` (the drawing is not edited to fit the code) and stay
out of the live page, which prints the drawn card frame, eyebrow, heading and
paragraph plus the three things registration really is and one primary real link to
`/agent_portal`.

| drawn element | evidence in the reference copies (all at `612ccb6f`) | why the live page does not build it |
|---|---|---|
| the `#apply` section, its card and its `<form>` | `reference/jsx/BecomeAgent--default.tsx:234-350` (card `:235`, eyebrow/heading/paragraph `:237-245`, `<form>` `:247`, `</form>` `:348`); `reference/html/BecomeAgent--default.html:120-139` (`</form>` `:137`); `mockup-source/BecomeAgent.dc.html:123-142` (`</form>` `:140`) | the card frame, eyebrow, heading and paragraph are printed verbatim; the form controls have no live behaviour to attach to |
| `Business name` (`jsx:249-253`), `Contact person` (`:254-259`), `County` select (`:260-281`), `Area / landmark` (`:282-287`), `Personal M-Pesa number` (`:288-293`), `Opening hours` (`:294-299`) | jsx as listed; `html:128-133`; `dc:131-136` | six fields whose values would be thrown away on submit. `Contact person` and `Opening hours` have no column in the registration contract at all (`src/components/AgentView.tsx`), and adding two would be a migration, which is out of scope |
| `National ID photograph` upload (`jsx:300-315`) and `Shop-front photograph` upload (`:316-331`) | jsx as listed; `html:134-135`; `dc:137-138` | an identity document may only be collected by the real, secured registration at `/agent_portal`. A public page that takes an ID photograph with no upload endpoint behind it is a liability, not a feature |
| consent checkbox and `Submit application` (`jsx:332-347`) | jsx as listed; `html:136`; `dc:139` | consent is recorded by the registration that persists it (`src/components/AgentView.tsx`). A checkbox here would record nothing and would suggest an application had been filed |

The registration contract, the consent record and the secured upload flow all live at
`/agent_portal`, so the live card carries the real three-step description of that
registration and one primary button (`href="/agent_portal"`) to it. Nothing is
collected, uploaded, stored or sent from this page. The drawn hero action
"Apply to become an agent" is a real link to `/agent_portal` for the same reason
(`reference/jsx/BecomeAgent--default.tsx:57-62` draws it as `href="#apply"`, an anchor
into the form that is not built).

Two measured divergences remain, and both are the page being MORE than the
drawing rather than less — each is recorded here rather than corrected on the canvas:

| drawn element | status | why it stays as the page prints it |
|---|---|---|
| six `href="#"` footer placeholders, and the two `href="#"` agreement links in the form | RECORDED — destinations answered | an `href="#"` control cannot work live. Each label keeps the drawn wording and points at the destination that answers it: `/legal/index.html#agent-agreement`, `…/#agent-code`, `…/#claims`, `…/#complaints`, plus the existing `Fees and Payouts` and `Contact Support` handlers. |
| `Contact person` and `Opening hours` form fields | DRAWN-NOT-LIVE — see the record above | the drawn form is not built at all; both fields are listed with the other drawn form controls above and stay in the drawing only |
| the appearance control | RECORDED — app-owned control the board omits | the BecomeAgent artboard draws no theme control in its nav (Main and Browse both draw one, e.g. `reference/html/Main--default.html:106`). The app's own preference control is not printed on this route (`showAppearanceControl={currentView !== 'becomeAgent'}`, `src/App.tsx`), so the nav is the board's; the control returns on every other route. |

### Live source restored to the drawing (no drawing edit)

Live-code divergences measured against the drawing and fixed at the source, not
on the canvas:

| drawn detail | live code before | fix |
|---|---|---|
| the signed-out account button reads `Sign in` — `reference/jsx/BecomeAgent--default.tsx:33-35`, and the second drawn board that shows the pair (sentence case, lowercase `i`) | `src/types.ts` printed `signInBtn: 'Sign In'`. The capitalised form appears in no drawing, and the two glyphs have different advance widths: the outline button measured 1px wider, which pushed `.acts` and the whole `.links` row 1px left at 1440 and produced the 3.67% nav band | `signInBtn: 'Sign in'` in `src/types.ts`; `publicNavigation.test.ts` re-pinned with the reason above it |
| `.links a` labels sit at the padding edge of their (flex-stretched) box — `mockup-source/BecomeAgent.dc.html:23-24` | `.r4m-ui .links button` used `align-items:center`. A `<button>` centres its label, so on the 390px stacked nav — where the `.links` row is 74px tall — the live labels sat 18px below the drawing's, a 10.81% band, with every box measuring the same | `align-items:flex-start` on `.r4m-ui .links button` (`src/styles/r4m-ui/components.css`). At 1440 the row height equals the label height, so centre and top coincide and the desktop strip is unchanged |
| the active destination is ink + rule only — `mockup-source/BecomeAgent.dc.html:26-27` is `.links a.on{color:#0B3B26}` plus the 2px `::after` | `.r4m-ui .links button[aria-current="page"]` also added `font-weight:700`. The bolder label measured 1px wider (`Become an Agent` 153 against 152), which shifted the centred `.links` row 1px left and left a 2.5% nav band at 1440 | weight removed; the active marker stays ink + rule (`components.css`). `publicChromeUx02.test.ts` re-pinned to the drawn rule |
| the drawn pages set no `text-rendering` (their body is `font-family…;-webkit-font-smoothing:antialiased`, e.g. `mockup-source/BecomeAgent.dc.html:14`) | the app's global `body{text-rendering:optimizeLegibility}` was inherited by the public header, which sits outside the ported page root, so every nav glyph advance was set a shade wider — the boxes measured identical, the paint did not (4.6% of the 390px nav band) | `.r4m-ui .nav,.r4m-ui .nav *{text-rendering:auto}` — the same value each ported page already applies to itself |
| sections stack with no vertical margin: every drawn section is `paddingTop:110px` and nothing else (`reference/jsx/BecomeAgent--default.tsx:88,131,352`) | `.ba-how{margin-top:-1px}` (plus a `top:1px` phone counter-shift) and `.ba-faq{margin-top:2px}` sat in `entry-overrides.css` as patches for a 1px offset that no longer existed; they moved "How it works", the `#apply` card, the FAQ and the footer 1px off the drawing | both patches removed from `src/styles/r4m-ui/entry-overrides.css`; no test pinned them |
| the drawn handover step 2 prints straight quotes: `The item shows as "in your custody" until the owner claims and pays.` (`reference/jsx/BecomeAgent--default.tsx:163`) | `BecomeAgentView.tsx` printed typographic quotes (`\u201C…\u201D`) | the view now prints the drawn sentence verbatim |
| the drawn `#apply` card at 390 is 3465.4 → 4717.9 (1252.5px) | the card's `min-height` at `max-width:960px` was 1253px, which put the drawn FAQ 1px low | `min-height:1252.5px` in the phone rule — the drawn box, to the half pixel; whole pixels were measured first and each moved the FAQ 1px the other way |
| the wrapped mobile nav label sits at the padding edge — the drawing's `.links a` inherits `text-align:start` | Chrome's UA stylesheet gives every `<button>` `text-align:center` (the port's sub-760px rule even restated it), so each wrapped line was centred inside its button: "I Lost" started at 206 against the drawing's 186, "Browse found items" broke into three centred lines, 4.6% of the 390px nav band | `text-align:start` on `.r4m-ui .links button` (and the redundant sub-760px `text-align:center` dropped) — the button now lays out its label exactly as the drawn anchor does |
| the nav's two closing buttons are **46px tall with `0 20px` padding** in `Main--default.html`, `Browse--default.html` and `ItemDetail--ordinary.html`, and **48px with `0 22px`** in `BecomeAgent--default.html` (and the ReportLost / ReportFound / Support boards, which draw the same header) | one live rule, `.r4m-ui .nav .acts .btn{min-height:48px;padding:0 22px;font-size:15px}`, followed the partner board, so the three discovery pages drew 2px taller than their own artboard (harness dump of `Main--default@390`: drawing `div.acts 256x46`, `Sign in 90x46`, `Register 103x46`; live `264x48`, `94x48`, `107x48`). The whole header grew, so every row below it moved down 2px — Main 7.45%, Browse 8.67/9.52/8.65%, ItemDetail 7.77/8.99% at 390 — and at 1440 the same 8px shrank `.links` to 734px against the drawing's 742px and pushed the centred strip 4px left | the default stays the partner board's 48/22; `Main`/`Browse`/`item` are recognised through the `R4mPage` the shell renders (`.r4m-ui[data-r4m-page="shell"]:has(.r4m-ui[data-r4m-page="home"|"browse"|"item"]) .nav .acts .btn{min-height:46px;padding:0 20px}`, `src/styles/r4m-ui/components.css`). Main 0.26%/0.08%, Browse 0.47–0.53%/0.42–0.83%, ItemDetail 0.51–0.54%/0.91–0.92%; BecomeAgent, ReportLost and ReportFound unchanged |

### Measured after the restore (2026-12-31)

`node design/return4me-design-handoff/tools/design-parity.mjs --only BecomeAgent`
against the immutable `612ccb6f` copies, harness thresholds and masks untouched:

| board | harness result | page height (ref / live) | every band outside the `#apply` card | the `#apply` card band |
|---|---|---|---|---|
| `BecomeAgent--default@1440` | **PASS — 1.45%** | 2900 / 2900 | all under 2%; 504 px of 3 267 360 outside the card (**0.02%**) | y=1533-2164 (631px): 6.33% of the band |
| `BecomeAgent--default@390` | **FAIL — 2.45%** | 5761 / 5761 | all under 2%; 506 px of 1 715 220 outside the card (**0.03%**) | y=3355-4718 (1363px): 9.80% of the band |

The 390 board is above the 2% gate for one reason only: the interior of the
`#apply` card, whose drawn form is DRAWN-NOT-LIVE (recorded above). The card's
outer box is the drawing's to the pixel (`min-height` 521px at 1440, 1252.5px at
390) and nothing outside it moved by more than a fraction of a percent. No band
is masked, and the card region is compared like every other band.

Status: **APPLIED** — revert only. No other drawing was edited for this pass.

