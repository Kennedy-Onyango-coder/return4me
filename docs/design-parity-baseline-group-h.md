# Group H — design-parity BASELINE for the signed-in boards

Harness-only run of `design/return4me-design-handoff/tools/design-parity.mjs`
against the production build (`dist/`), with the new test-only `page.route`
fixtures in `tools/parity.config.mjs`. Nothing in `src/`, the API, auth, role
guards, re-auth or any endpoint was touched; no POST/PATCH is ever issued, no
migration, no config, no payment/payout policy change.

Threshold is unchanged (2% of pixels). "FAIL" here means **these states were
never measured before** — it is a baseline, not a regression list.

## What is measured (26 states × 2 widths = 52 rows)

| state | @1440 diff | height (ref/live) | @390 diff | height (ref/live) |
|---|---|---|---|---|
| Claimant--overview | 19.14% | 1207 / 1061 | 22.10% | 2827 / 1123 |
| Claimant--claims | 14.34% | 900 / 1061 | 28.91% | 1452 / 1336 |
| Claimant--claims-paying | 16.18% | 900 / 1300 | 31.64% | 1452 / 1849 |
| Claimant--claims-paid-code | 12.72% | 900 / 1061 | 26.09% | 1413 / 1175 |
| Claimant--lost | 11.38% | 900 / 1061 | 28.43% | 1083 / 1123 |
| Claimant--profile | 10.89% | 900 / 1198 | 22.03% | 1071 / 1470 |
| Admin--default | 24.07% | 1627 / 2676 | 40.70% | 3663 / 4908 |
| Admin--publishing-paused | 20.86% | 1689 / 1739 | 42.80% | 3743 / 1975 |
| AdminOps--overview | 20.91% | 1668 / 2676 | 39.27% | 4277 / 4908 |
| AdminOps--claims | 19.95% | 1349 / 1405 | 42.27% | 3293 / 2502 |
| AdminOps--ledger | 19.94% | 1337 / 2070 | 46.47% | 3292 / 3322 |
| AdminOps--disputes | 24.45% | 1225 / 1405 | 50.75% | 3157 / 2361 |
| AdminOps--payout-integrity | 19.20% | 1522 / 2680 | 47.67% | 3353 / 2884 |
| AdminOps--webhooks | 17.95% | 1178 / 1809 | 45.54% | 2972 / 2138 |
| AdminOps--agent-hub | 22.90% | 1207 / 1405 | 45.04% | 3169 / 2610 |
| AdminOps--found-items | 21.86% | 1405 / 2978 | 44.57% | 3471 / 4896 |
| AdminOps--stranded | 24.69% | 1178 / 1990 | 55.79% | 2896 / 2447 |
| AdminOps--lost-reports | 21.49% | 1311 / 1405 | 43.26% | 3218 / 2065 |
| AdminOps--manual-review | 17.67% | 1253 / 1947 | 47.16% | 3053 / 2844 |
| AdminOps--outbox | 17.68% | 1178 / 2021 | 46.48% | 3020 / 2452 |
| AdminOps--categories-fees | 18.97% | 1359 / 1617 | 43.43% | 3247 / 2363 |
| AdminOps--payment-strikes | 18.04% | 1178 / 1405 | 45.07% | 2789 / 1703 |
| AdminOps--administrators | 13.29% | 1178 / 2282 | 49.36% | 2925 / 2575 |
| AdminOps--audit-log | 21.53% | 1178 / 1977 | 48.92% | 2955 / 2214 |
| DarkMode--dark | 53.83% | 1215 / 4599 | 54.85% | 2032 / 9247 |
| DarkMode--light | 44.56% | 1215 / 4599 | 46.99% | 2032 / 9247 |

Every row is FAIL by the 2% threshold. That is expected on a first measurement
of boards that changed wholesale in Delta 3, and the numbers are only useful as
a starting line — none of them is a claim that the app regressed.

## Re-measurement after the STEP 3-6 ports

The admin screens ported onto the drawn artboard so far were measured again from
the production build, with the same harness and the same threshold:

| state | @1440 before → after | live height (ref) | @390 before → after | live height (ref) |
|---|---|---|---|---|
| AdminOps--overview (STEP 3) | 20.91% → **19.35%** | 2834 (1668) | 39.27% → **35.59%** | 5202 (4277) |
| AdminOps--claims (STEP 4) | 19.95% → **18.92%** | 1449 (1349) | 42.27% → **41.38%** | 2581 (3293) |
| AdminOps--ledger (STEP 5) | 19.94% → **15.80%** | 2668 (1337) | 46.47% → **36.18%** | 4300 (3292) |
| AdminOps--payout-integrity (STEP 6) | 19.20% → **16.41%** | 3046 (1522) | 47.67% → **43.11%** | 3707 (3353) |
| AdminOps--found-items (STEP 9) | 21.86% → **16.90%** | 2111 (1405) | 44.57% → **43.49%** | 3562 (3471) |
| AdminOps--lost-reports (STEP 11) | 21.49% → **18.05%** | 2347 (1311) | 43.26% → **39.34%** | 3998 (3218) |
| AdminOps--manual-review (STEP 12) | 17.67% → **18.73%** | 2834 (1253) | 47.16% → **40.88%** | 3461 (3053) |
| AdminOps--outbox (STEP 13) | 17.68% → **16.04%** | 2282 (1178) | 46.48% → **38.52%** | 3833 (3020) |
| AdminOps--categories-fees (STEP 14) | 18.97% → **14.30%** | 2332 (1359) | 43.43% → **40.47%** | 3776 (3247) |

All of them remain far above the 2% threshold, and that is the expected shape of
this comparison: the drawing is one board, while the live console wraps the same
content in its own title band, sidebar and identity band, and the phone width
additionally reflows the console's 9 columns against the drawing's 6. For a
slice, the direction and the delta are the signal; the raw pairs are
`artifacts/parity-overview-owed.txt` and `artifacts/parity-claims.txt`.

What moved between the two Claims numbers is presentational only: the drawn table
card and its footer strip (the pager now sits inside the card), the drawn filter
card, and the shared drawer chrome. The request the section makes, the columns it
shows and the audit a detail read triggers are untouched.

### STEP 5 — Ledger

`artifacts/parity-ledger.log` (`--only AdminOps`, same harness, same threshold).

The Ledger board improved by **4.14 points at 1440** and **10.29 points at 390**,
and it is the first slice of this group where the live page got TALLER rather
than shorter (2070 → 2668 at 1440, 3322 → 4300 at 390): the drawn board adds a
four-tile KPI strip, a filter card and a footer strip that the console did not
have, and the settlement card keeps its full paragraph and per-row controls. The
height gap against the drawing therefore moved the wrong way (+1331 px at 1440,
+1008 px at 390) even though the painted-pixel ratio improved, which is why the
two numbers are reported separately rather than collapsed into one verdict.

Drawn but deliberately not built on this board, with the reason:

| drawn | why it is absent |
|---|---|
| `PLATFORM SHARE HELD · KES 3,150` tile | no endpoint and no payload field states a held total; summing `platformFee` in the browser would manufacture a financial figure. Replaced by the classifier's `payout activity recorded` count. |
| `Export CSV` | there is no export endpoint, so the control could not do what it says. |
| one 6-column table mixing settlements and transactions | the console renders settlements as their own card with the real approval/payout guards and their re-authentication steps; folding them into the transactions table (and its read-only drawer) would move money controls away from those guards. |
| clickable `<tr aria-selected>` | the row's reference is a real `<button>`, which is reachable and announced by a keyboard. |
| settlement-stage chips (automatic payout due / blocked / payout processing / completed) | those stages describe a SETTLEMENT row, not a transaction row; the chips filter the transactions by the direction the table already prints, and the settlement card keeps its own live counts. |

### STEP 6 — Payout integrity (Group H item 5)

`artifacts/parity-payout-integrity.log`
(`--only AdminOps--payout-integrity`, same harness, same threshold); the last
run is `artifacts/tmp-parity3.txt` and the per-state images are
`artifacts/design-parity/AdminOps--payout-integrity@{1440,390}.*.png`.

| measurement | @1440 | @390 |
|---|---|---|
| baseline (first measurement) | 19.20% · 1522 ref / 2680 live | 47.67% · 3353 / 2884 |
| after the STEP 6 port | 16.41% · 1522 / 3046 | 43.11% · 3353 / 3707 |
| after the item-5 corrections below | **17.22% · 1522 / 2682** | **40.85% · 3353 / 4326** |

The 1440 ratio moved 0.81 points the *wrong* way between the second and third
rows and that is correct, not a regression: the run behind row 2 measured the
section's **fail-closed** state (no `payout_eligibility` in the fixture, so every
tile was an em dash and every row said the console could not read a verdict),
which is fewer and shorter lines than the drawn board prints. Row 3 measures the
board the artboard actually draws — a readable `Payable` verdict, the risk class,
the summary, `KES 450.00 across 1 payout row(s)` — and its height came down from
3046 to 2682 against the drawing's 1522. At 390 the ratio improved 2.26 points
while the page got taller (3707 → 4326) for the same reason: the phone board now
prints the verdict sentences inside a five-column table that scrolls inside its
card, where the drawing clips a six-column table at the card edge.

Two defects were found and fixed by measuring the browser instead of the diff
(full detail and the root cause of each in
`artifacts/mockup-corrections/payout-integrity.md` §5):

- **the fifth drawn column was unreachable on a desktop card that had room for
  it.** An auto-layout table sizes its columns by their longest unbreakable
  content; this one laid out at **896px inside a 734px card**, so
  `Earned, not yet paid` sat behind a horizontal scroll nobody would look for.
  Fixed with `table-fixed` + an explicit `<colgroup>` (16/19/19/25/21), keeping
  `min-w-[40rem]` so the phone still scrolls instead of crushing five columns.
- **no cell on the board could wrap at all.** `src/styles/r4m-ui/pages/admin.css`
  paints every admin cell `white-space: nowrap` under a two-class element
  selector, which out-specifies any utility class on the cell — `whitespace-normal`
  on the `<td>` lost silently. A scoped rule in `admin-sections.css` (STEP 7
  block) restores wrapping for `.r4m-admin-hub-verdicts` only, plus
  `overflow-wrap: anywhere` for the risk-class token
  (`refused_destination_not_a_personal_mpesa_phone`) that has no spaces in it.

Geometry after those fixes, measured by `artifacts/probe-payouts.mjs` (same
fixture, same build, at 1440): content column **1052** wide at x=336; board card
1052; table/scrolling frame **734 client = 734 scroll** (nothing to scroll at
desktop); columns **117 / 139 / 139 / 184 / 154**; selected aside **300** wide at
x=1088 and 558 tall; `document.scrollWidth` = 1440, so nothing overflows the page
at any width. Against the drawing's 738px card and 300px aside that is the drawn
geometry, reached with five columns instead of six.

**This state cannot reach the 2% threshold, and that is a documented outcome
rather than an unfinished port.** The drawing is one short board — 1522px of page
at 1440 — whose table is a single six-column queue mixing three different
queues, and whose aside is a destination-change request with
`Approve change` / `Reject change` and a `HISTORY` block. The live page is the
console's own page: identity and title bands, tiles that each carry a sentence
saying what the count means, the hub board, and then the destination-change and
provider-reconciliation panels as their own guarded sections below it. Every
prose cell on the board is a sentence the drawing has no equivalent for (the
table under "Copy the drawing does not carry" below). Matching the drawing's
pixels would mean deleting those sentences — the ones that say a masked number is
a mask, that an unreadable verdict must not borrow the refusal sentence, and that
this screen cannot change where a hub is paid — or drawing an `Approve` control
this build does not have. Neither is a parity fix; both are recorded as
corrections to the drawing instead.

The hub table still sits below the drawing's y=565: the live console stacks its
identity band, the pause switches and the section strip above the section, which
is what puts the worst residual bands at `y=2160-2280` (the two panels under the
board, drawn nowhere on this artboard).

The drawn aside is **898 px** tall and this one is 558 px. Part of that is the
drawing's content (eight destination-change fields plus `HISTORY` plus two
buttons, none of which a hub verdict row carries), and part of it was the harness:
the config now selects the first hub row before capturing, so the panel is the
"hub selected" state the artboard draws rather than the dashed empty one. The row
the drawing selects (`PDC-031`) is a destination-change row this table does not
hold, so the reachable equivalent is a hub row — a correction to the drawing, not
a defect in the page.

Drawn but deliberately not built on this board, with the reason:

| drawn | why it is absent |
|---|---|
| `Period` select | the section reads one bulk dashboard payload; there is no date range, offset or limit to ask for, so a Period control would restate the payload rather than narrow it. The filter card says the filters narrow the *loaded* hubs. |
| `Export CSV` | there is no export endpoint, so the control could not do what it says. |
| `Needs provider check` / `Pending approval` chips | those describe rows of the OTHER two queues (payout reconciliation, destination changes), which are not rows of this table; filtering by them would silently empty a table that has nothing to hide. Those queues keep their own cards and counts below the board. |
| one table mixing hubs, unresolved payouts and destination changes | folding them in would move a money control away from the panel that guards it (the rule the Ledger slice applied to settlements). The drawn six columns keep their two rows-per-queue shape; the live table's five columns are `Reference · Hub · Payout destination (masked) · Launch-policy verdict · Earned, not yet paid`. |
| drawn columns `Kind` and `Amount (KES)` | a hub verdict row has no `Kind` (the row IS a hub) and no single `Amount` — it has money already earned and not paid, printed in the fifth column. Both drawn columns exist only because the drawn table mixes three queues. |
| aside `Approve change` / `Reject change` + `HISTORY` | those belong to the destination-change queue the aside's row (`PDC-031`) came from. That queue's controls live in `AgentPayoutDestinationChangesPanel`, which re-authenticates the administrator and writes an audit entry before either decision; a second copy on this board would be a money control outside that guard. |
| aside's eight change fields (`Kind`, `Current`, `Proposed (masked)`, `Format check`, `Phone-call attestation`, `Phone verification`, `Expires`, `Activated`) | they are destination-change request fields. A hub verdict row carries none of them; the live aside leads with `Hub eligibility`, the hub's business name and its agent reference, then the verdict, the class, the masked destination and the money owed. |
| KPI figures `41 / 2 / 1 / 1` | sample data. Live figures are counted from the rows the payload returned; `Destination changes` deliberately prints the em dash and says why — that queue is read one page at a time by its own panel, so this screen holds no count for it. |
| four tiles with a label and a number and nothing else | each live tile carries a sentence saying what its own number means (see the copy table below): a count that cannot be trusted silently is worse than a taller tile. |
| clickable `<tr aria-selected>` | the row's reference is a real `<button>` inside `<th scope="row">`, which a keyboard can reach and a screen reader announces. |
| correction / "fix destination" controls | this board states verdicts; it does not change where a hub is paid. The copy says so on every refused, unreadable and eligible row. |

One copy rule carries the whole board: a verdict the console **could not read**
is never given the refusal sentence. A refused hub reads "Settlement refuses this
hub as it stands"; an unreadable one reads that nothing here knows whether
settlement would pay it, and to treat it as not payable until a human checks it.
Both are counted as `cannot be paid`, because that is how the section's own
summary counts them — nothing unreadable is ever counted as payable, and no
unreadable value is ever rendered as `0`.

Copy the drawing does not carry, and should gain if it is ever re-exported —
these are the lines the live board says that the mockup has no equivalent for:

| live-only line | what it protects |
|---|---|
| `Verdicts read from the dashboard at <time>.` (above the board, `aria-live`) | every verdict on the screen is the age of the payload it came from; a failed refresh says the figures are an OLDER reading, and an unrecorded time says the age is unknown rather than implying freshness. |
| `Hubs the launch payout policy would pay as they stand` and `N of these carry a verdict this console cannot read` | the first tile states what the count MEANS, and the tile says how much of its own number the console could not read instead of leaving the operator to trust it. |
| `Open a hub from the table to read its launch-policy verdict… Opening a hub issues no request.` | the unselected aside states the panel is empty because nothing is selected — not because there is nothing to say — and that opening one reads nothing new. |
| `Masked. The full number is never sent to this screen.` (destination cell) | states that the cell's value is a mask, so a short number is not read as the number; `(none)` instead reads `No destination is recorded for this hub.` |
| `Class: <risk_class>` (verdict cell) | the exact token the executor used, so an operator can grep for the class instead of trusting a paraphrase. |
| `This build provides no control that corrects a stored destination or method, so this screen cannot change where this hub is paid. This panel only reports the verdict the settlement executor applies.` (aside, payable hub) | says the panel is a report, not a control — the answer to "why can't I fix this here". |
| the refused / unreadable statements under the verdict pill | a refused hub reads what settlement does with it; an unreadable one says nothing here knows, and must not borrow the refusal sentence. |
| `N payout row(s) recorded as owed and not yet paid out.` (owed cell) | says what the count counts, so a row count is not read as a payout count. |
| the two statements under the table (section state, launch-policy note) | the section's own sentence about whether the payload carried a readable hub list, and the policy statement, read directly under the table they describe instead of in a card of their own. |

Those lines are also why a live row is ~153px tall against the drawing's ~50: the
drawing prints a pill and a label, the live cell prints the pill, the class token
and the sentence that says what the verdict does and does not entitle the operator
to do.


### STEP 7 — Payment webhooks (Group H item 6)

`--only AdminOps--webhooks`, same harness and threshold; the last run is
`artifacts/parity-webhooks-9.log` and the per-state images are
`artifacts/design-parity/AdminOps--webhooks@{1440,390}.*.png`. Geometry comes from
`artifacts/probe-webhooks.mjs` and `artifacts/probe-webhooks-widths.mjs` (same
fixture, same `dist/`, 1440 and 390).

| measurement | @1440 | @390 |
|---|---|---|
| baseline (audit stage) | 17.95% · 1178 ref / 2328 live | 45.36% · 2972 / 2791 |
| after the STEP 7 port | 14.36% · 1178 / 2328 | 45.36% · 2972 / 2791 |
| after the item-6 corrections below | **19.99% · 1178 / 1567** | **45.20% · 2972 / 2959** |

**The 1440 ratio moved 5.6 points the wrong way while the page got much closer to
the drawing, and the reason is the harness, not the page.** The 14.36% row was
measured while the section was still rendered *outside* the console's content
column (below the shell, ~650px of empty cream), so the overlay compared mostly
cream against mostly cream. Moving the section into the column — the drawn
position — means the overlay now compares a table against a table offset by the
drawn KPI strip and the live-only control bands above the page header. The live
page is also 761px shorter than it was (2328 → 1567) because the section no longer
repeats the page's own heading and lede.

The whole console measures in that band at this stage, so the number is in family:
`claims 18.92%`, `overview 19.35%`, `audit-log 20.49%`, `manual-review 16.18%`,
`payment-strikes 16.68%` at 1440 (calibration run: `artifacts/parity-admin-all.log`),
and 41–46% at 390 for every one of them. What the drawing has above this section
and the live page does not — four KPI tiles — is unbuildable (`adminWebhookDeliveries.ts:224`
returns `{ data, pagination }`, no totals and no 24h window), and what the live page
has above it and the drawing does not is the console's identity band, the pause
switches and the section strip. That fixed vertical offset is the residual.

Two defects were found and fixed by measuring the browser:

- **the section rendered outside the console's content column.** It sat after
  `.r4m-admin-content-column` closed, which is what produced a ~650px empty band
  and a 1344px-tall card in the first screenshot. It is back inside the column, at
  the same nesting level as `payouts`, so the board lands beside the aside.
- **the six drawn columns did not fit the drawn card, and the sixth was
  unreachable.** Auto layout sizes a column to its longest unbreakable run, so
  `signature_mismatch` (151px), a nowrap `Authenticated` pill (126px) and the four
  uppercase header words laid the table out at **801px inside a 734px card**: the
  Diagnostic column — the reason this board exists — was clipped at the card edge
  with no scrollbar to hint at it. Fixed with `table-fixed` + an explicit
  `<colgroup>` (15/24/20/14/13/14, measured from the words themselves) and
  `min-w-[45rem]` (720px, narrower than the card, so the desktop card never scrolls
  and the phone still does). Two supporting corrections are in the STEP 7 CSS block:
  the drawn sheet pads every admin cell 16px under a selector that outranks
  Tailwind's `px-2`, which alone cost 96px of the card; and
  `overflow-wrap:break-word` on `td` / `normal` on `th` keeps a header word whole
  while still letting a sentence wrap (the sibling verdict table needs
  `overflow-wrap:anywhere` for its one unbreakable risk-class token, which would
  split these headers).

Geometry after the fixes, measured at 1440: content column **1052** wide at x=336;
board card **736** at x=336; scrolling frame **734 client = 734 scroll** (nothing to
scroll at desktop); columns **103 / 176 / 147 / 103 / 103 / 103**; aside **300** wide
at x=1088 — 98 tall and dashed when nothing is open, 562 tall on a delivery;
`document.scrollWidth` = 1440, so nothing overflows the page. Against the drawing's
738px card and 300px aside that is the drawn geometry with the drawn six columns. At
390 the card is 358, the frame scrolls a 720px table inside it, and the aside stacks
under it — the drawing's phone artboard does the same.

Also aligned with the drawing in this step:

- **the chip belongs in the Authentication column.** The drawing prints
  `Authenticated` there, with `Incomplete` beside it on the delivery that is not
  fully reconciled. The live row carried the same words as a badge in the Delivery
  cell, where the raw enum (`authentication rejected`) was 188px of a 734px card.
  The chip moved to the column it describes; the raw status is still printed, as
  words, under the chips (`Status: authentication rejected`), beside `Retryable:`.
- **the duplicated heading and lede were removed.** The drawing prints one lede
  between the page title and the filter row; the section printed a second heading
  and a second near-identical paragraph directly under the page's own. The `h2` stays
  for the section's accessible name and for the guard that names this panel, but it
  is `sr-only`; the one control that row carried (`Refresh`) moved into the filter
  row, where the drawing puts the section's single action.
- **the timestamp prints as two whole lines** (day, then time), because a 103px
  column broke `2/11/2026,` mid-token.
- **the harness now selects a row before capturing**, exactly as
  `AdminOps--payout-integrity` does: the artboard draws its aside OPEN on `WH-7710`,
  not dashed and empty. The page itself still opens with nothing selected, and that
  dashed state is covered by the rendering test.

Drawn but deliberately not built on this board, with the reason:

| drawn | why it is absent |
|---|---|
| four tiles `RECEIVED, 24H 212` / `AUTHENTICATED 209` / `REJECTED 2` / `UNRESOLVED SESSIONS 1` | `src/routes/adminWebhookDeliveries.ts:224` returns `{ data, pagination: { limit, offset, hasMore } }`: there is no total, no count per outcome and no 24h window to read. Printing any of those four numbers would fabricate a figure. |
| free-text `Search by claim, invoice or ses…` | the route filters on `status`, `eventCategory`, `claimId`, `paymentSessionId`, `providerInvoiceId` and an arrival window. The live `Claim reference` input is the lookup the route really has. |
| `All` / `Authenticated` / `Rejected` chips | `authenticated` is a column of `AdminWebhookDeliveryView`, not a query parameter, so a chip could only narrow the loaded page — and `All` restates what `All statuses` + `Clear` already express. |
| `Last 30 days` select | this section sends no window control; a fabricated default would silently hide older evidence. |
| `Export CSV` | there is no export endpoint, so the control could not do what it says. |
| aside `HISTORY` / `Status: Authenticated · Today` | a delivery has no history endpoint, and inventing one entry would be a figure. The row's own timestamps and the resolution sentence say what happened. |
| `3 of 3 shown` | the live footer prints the real window (`Showing 1–3 records · page size 25`) and the pager, and it now sits inside the card as drawn. |

Copy the drawing does not carry, kept rather than deleted for pixels:

| live-only line | what it protects |
|---|---|
| `Status: <raw enum>` under the authentication chips | the chip words (`Authenticated` / `Rejected` / `Not checked`) come from the row's `authenticated` boolean; the status is a different field (`reconciled`, `collection_failure_recorded`, …). Dropping it would hide why the callback was accepted or refused. |
| `Retryable: Yes / No / Unknown` | whether the provider may still deliver this callback; `Unknown` is stated, never guessed. |
| the mono `outcomeCode` line (`matched_claim`, `signature_mismatch`) | the exact token the server recorded, so an operator can grep logs instead of trusting a paraphrase of the diagnostic. |
| `Not checked` / `No topic` / `No diagnostic recorded` / `—` | an absent value is stated in words; a null `authenticated` means no challenge was configured, which is not a rejection. |
| the dashed panel's `Select a delivery to read the fields it arrived with… issues no request.` | says the panel is empty because nothing is selected, not because there is nothing to say, and that opening a row reads nothing new. |

### STEP 8 — Agent Hub (Group H item 7)

The board measured **22.90% at 1440** (1207 ref / 1405 live) and **45.04% at 390**
(3169 / 2610) on the baseline. It is now **18.14% at 1440** (1207 / 1825) and
**45.49% at 390** (3169 / 3215): the 1440 board is 4.8 points closer, the phone
pair is within half a point but its heights are now nearly equal (3215 against
3169, where the live board used to be 559px shorter than the drawing).

What was actually wrong, and what changed:

- **the board was a stack of cards, not the drawn table.** The six drawn columns
  (`Business · Phone · Rating · Total earned · Flags · Status`) did not exist, and
  the row was an expander. `components/admin/agents/AdminAgentHubTable.tsx` is the
  drawn table on the shared `AdminDataTable` + `AdminTableFrame`; the reading
  decisions ("missing is not zero", "no review is not five stars") live once, in
  `agentHubBoard.ts`, so the table and the panel cannot disagree.
- **there was no panel.** `components/admin/agents/AdminAgentHubDetail.tsx` is the
  drawn 300px aside, filled from the row already in memory — opening a hub issues
  no request. Its controls call `handleApproveAgent` / `handleSuspendAgent` /
  `openAgentWarnDialog`, the handlers the console already owns, so no decision
  gained a second path.
- **there was no pager.** The drawn footer strip (`4 of 4 shown` + Previous/Next)
  is now the card's own footer, over the loaded hubs (25 a page); the live wording
  is kept (`Showing 1–25 of 48 loaded hubs`), as on the other ported boards.
- **the card that used to expand in place** is now the full record under the
  board, opened by the panel's `View full details and photos` button. Location,
  service geography, held items, warnings, photographs and decision controls are
  all still there, and the verification photographs are still fetched for that one
  hub only (`GET /api/admin/agents/:id/documents` — the one request the probe
  records).
- **the panel opened empty, and the drawing opens it filled.** The artboard
  shows `AGT-0121` — its first row — already in the aside, so the board now opens
  on the first hub the filters return. "Nobody has chosen yet" (`undefined`) is
  kept apart from "the administrator closed it" (`null`), so the drawn opening
  state and a `Close` control that really closes are both real; a hub the current
  filters stop returning falls back to the first visible one, so the panel never
  describes a row that is not in the table beside it, and moving the selection
  closes the full record below the board rather than leaving it on a different
  hub. The parity capture consequently takes no row click: the drawn state is the
  default state.

Measured geometry at 1440 (`artifacts/probe-agenthub.mjs`): content column 1052
@x=336, board 1052, table card **736** (drawn 738), frame 734 = 734 (no clipping),
columns **198 / 103 / 81 / 103 / 117 / 132** against the drawn 202 / 99 / 79 /
102 / 121 / 133, aside **300** @x=1088, `document.scrollWidth` 1440. At 390 the
card is 358 wide and the table scrolls inside its frame (704 vs 356), the tested
`AdminTableFrame` contract, rather than dropping a column.

Drawn but deliberately not built on this board, with the reason:

| drawn | why it is absent |
|---|---|
| filter chips `All` / `Pending approval` / `Active` / `Suspended` | the four KPI tiles above them already set exactly that state, with `aria-pressed`, and `adminRecoveryWorkspaceBatch.test.ts` pins those tiles as the quick filters. The `All Statuses` select is the same state's second, guarded control; a third row of chips would be one state with three faces. |
| `Last 30 days` | the directory filters on `search` + `status` and the payload carries no activity window; a client-side `created_at` window would hide hubs from a directory that claims to list them. |
| `Export CSV` | no export route exists, and a browser-side CSV of the loaded page would be data egress with no audit row. The drawn slot holds the real `Clear filters` control. |
| `Missing: ID photo` in Flags | the photographs are not in the bulk payload; the cell prints only what the row proves (`Needs geocoding`, `Warned 2×`), and the missing-photograph sentence is printed where the documents were actually read. |
| the aside's `HISTORY` block | no status-history endpoint exists. `created_at` / `last_warning_at` / `last_warning_reason` are printed under `RECORD` instead of a synthesised timeline. |
| `4 of 4 shown` | the live strip prints the real window and the pager, inside the card as drawn. |

Live-only content kept rather than deleted for pixels: the launch-policy verdict
chip and the owed total in the panel (same `readPayoutIntegrityHubRow` mapper as
the Payout Integrity board), the payout target, `Suspend agent` / `Re-Activate
agent` beside the drawn `Approve agent` / `Issue warning`, and the freshness line.

### STEP 9 — Found items (Group H item 8)

`artifacts/parity-founditems.txt` (`--only AdminOps--found-items`, same harness,
same threshold), geometry from `artifacts/probe-founditems.mjs`.

| state | @1440 before → after | live height (ref) | @390 before → after | live height (ref) |
|---|---|---|---|---|
| AdminOps--found-items | 21.86% → **16.90%** | 2111 (1405), was 2978 | 44.57% → **43.49%** | 3562 (3471), was 4896 |

The board itself, as drawn: a four-tile KPI strip (`Items in operations` / `At agent
station` / `Flagged` / `Legal hold`, counted from the rows this dashboard read
returned), the filter card with the drawn five chips, the six-column table
`Reference · Item · Category · Agent station · Reported · Status` inside the shared
table card with its footer strip (`Showing 1–3 of 3 loaded items` + `Previous` /
`Next`), and the 300px `<aside>` describing the selected item. The old card stack is
not gone: it is the item's **full record**, opened from the panel's `View full
details and photos` and rendered below the board.

Measured geometry at 1440: content column 1052 @x=336, KPI strip 1052×81 with four
tiles, filter card 1052×254, board 1052, table card **736** (drawn 738), frame
**734 = 734** (no clipping), columns **103 / 154 / 117 / 147 / 73 / 140**, aside
**300** @x=1088, `document.scrollWidth` 1440. At 390 the card is 358 wide, the table
scrolls inside its frame (709 vs 356) instead of dropping a column, the panel stacks
under the card, and `document.scrollWidth` stays 390.

What the probe (and the two probes before it) proved about behaviour:

- **the panel is filled on first paint.** The drawing shows `R4M-342KFJ` already in
  the aside, so the board opens on the first item the filters return, and the parity
  capture needs no `after` hook at all. `undefined` ("nobody has chosen") is kept
  apart from `null` ("the administrator closed it"), so the drawn opening state and
  a `Close` control that really closes both exist: after `Close`, the probe records
  `asideEmpty: true`, `rowExpanded: "false"` and `scrollWidth` 1440 (390 at the phone
  width), and the panel stays dashed until a row is picked.
- **no request in any interaction the drawing implies.** Opening the section, opening
  the panel, pressing `View full details and photos` and pressing a chip all issue
  **zero** requests (the probe's recorder stays empty; the only non-asset requests it
  ever saw are the console's pre-existing `GET /api/categories` mount read). The full
  record renders as ONE card under the board (`cards: 1`, `dialogs: 0`).
- **the drawn chip row narrows without a request.** `Flagged` is pressed and the
  footer strip re-states the same window; the filter card says, in words, that it
  filters the rows already loaded.

Drawn but deliberately not built on this board, with the reason:

| drawn | why it is absent |
|---|---|
| `Period` select (`Last 30 days` / `Last 7 days` / `Today` / `This year`) | the payload is one bulk snapshot and carries no per-item activity window; the `Record view` select already asks the archive question, and a second date window would hide items from a workspace that claims to list them. |
| `Export CSV` | no export route exists, and a browser-side CSV of the loaded page would be data egress with no audit row. The drawn slot holds the real `Clear filters` control. |
| a separate `Review status` select | the live `Review Flag` select is that exact question (`flaggedForReview`), and `adminConsoleSectionChrome.test.ts` pins it as a VISIBLE labelled control. The drawn `Flagged` chip was added beside it, so the one-click state exists without a third face. |
| the aside's `HISTORY` block | no found-item status-history endpoint exists. `created_at` / `archived_at` / `withdrawn_at` are printed under `RECORD` instead of a synthesised timeline. |
| `5 of 5 shown` | the live strip prints the real window and the pager, inside the card as drawn. |

Live-only content kept rather than deleted for pixels: the `Flagged` pill beside the
status pill, `Clear hold` / `Restore` for the two states the drawing's five examples
never show, the sensitive-document note (the DTO's own default), the
`No Assigned Agent (Error)` words for an unreachable hub, the freshness line, and the
full record below the board with its photographs, OCR/verified identity, attributes,
location, finder reputation and every guarded control. Nothing was dropped in the
move — only relocated beside the drawn columns.


The `payoutVerdicts` fixture knob in `parity.config.mjs` was extended to this
state for the same documented reason as payout-integrity: a hub row only carries a
launch-policy verdict when the payload supplies one, and the fail-closed
`Verdict not readable by this console` reading — a real state, covered by the
rendering tests — is not what the artboard compares against.

### STEP 10 — Stranded items (Group H item 9)

`artifacts/parity-stranded.txt` (`--only AdminOps--stranded`, same harness, same
threshold), geometry from `artifacts/probe-stranded.mjs` (1440 and 390, with the
drawing's two rows supplied to the queue read).

| state | @1440 before → after | live height (ref) | @390 before → after | live height (ref) |
|---|---|---|---|---|
| AdminOps--stranded (scene's own fixture, EMPTY queue) | 24.69% → **25.31%** | 1598 (1178), was 1990 | 55.79% → **48.15%** | 2706 (2896), was 2447 |
| AdminOps--stranded (fixture now supplies the drawing's two rows) | **20.42%** | 2088 (1178) | **42.90%** | 3617 (2896) |

Two rows, two fixtures, on purpose:

- **Row 1 is the only honest before→after** for the scene as it stood: the console
  fixture answered `GET /api/admin/stranded-items` with an EMPTY queue, so the drawn
  six-column table, its panel and its pager could never be on screen. At 1440 the
  score moves 0.62pp the WRONG way because the drawn board area now carries a KPI
  strip, the filter card and an empty-queue statement where the drawing has a
  populated table — a different layout, not a matching one. At 390 it improves by
  7.6pp and the live height drops by 253px.
- **Row 2 is the board as drawn.** `parity.config.mjs` now hands this one scene the
  drawing's two rows (`DRAWN_STRANDED_QUEUE`, the same documented reason the payout
  board's `payoutVerdicts` knob exists: make the fixture supply the state the
  artboard is in, instead of comparing a populated drawing against an empty screen).
  No "before" exists for that fixture — the scene never carried rows before this
  item — so the row states one number and says so.

Geometry at 1440 (probe, with those two rows): content column **1052 @x=336**, KPI
strip **1052×81** (four tiles: `Stranded items 2` / `Safe to return now 1` / `Need a
human decision 1` / `Hubs affected 1`), filter card **1052×172**, board 1052, table
card **736** (drawn 738), frame **734 = 734** (nothing clipped), columns
**110 / 147 / 110 / 95 / 125 / 147** (`table-fixed`, every cell `white-space:normal`
+ `overflow-wrap:break-word` + 10px a side — the STEP 10 rules in
`admin-sections.css`), footer strip inside the card (`Showing 1–2 of 2 loaded items`
+ `Previous` / `Next`), aside **300 @x=1088**, `document.scrollWidth` 1440. At 390 the
card is 358, the table scrolls inside its frame (704 vs 356) instead of dropping a
column, the panel stacks under it, and `document.scrollWidth` stays 390.

The tab also MOVED. It used to be mounted as a sibling of the console's content
column (measured: section box x=48, w=1344, y=1344 — below the whole console, 1344px
wide), which is why nothing about this board could ever sit where the drawing puts
it. It is now inside `r4m-admin-content-column`, immediately before its closing tag,
which is what produces the 1052 column and the 300px aside above. The three
`--stranded > dl` grid rules in `index.css` sized the old four-figure `<dl>` and are
removed with it (the shared `.r4m-admin-workspace-metrics` rules in the same media
blocks are untouched).

What the probe proved about behaviour, with the drawing's rows on screen:

- **the panel is filled on first paint** — the drawing shows `R4M-512ABD` already in
  the aside, so the board opens on the first row the filters return (`undefined` =
  nobody chose, kept apart from `null` = the operator closed it). After `Close` the
  probe records `asideEmpty: true`, `rowExpanded: "false"`, `document.scrollWidth`
  1440 (390 at the phone width), and the panel stays dashed until a row is picked.
- **the drawn single action is the console's existing guarded path, and it sends
  nothing.** Pressing `Return to queue` opens the reason-required confirmation
  (`dialogs: 1`, naming the item and the hub); `Cancel` closes it (`dialogs: 0`).
  Neither press issues a request — the probe's recorder only ever saw the console's
  pre-existing `GET /api/categories` mount reads.
- **the drawn chips narrow the loaded rows without a request.** Pressing
  `Needs a human custody decision` leaves one row and the strip re-states it
  (`Showing 1–1 of 1 loaded items`).

Drawn but deliberately not built on this board, with the reason (full register:
`docs/drawing-corrections.md`):

| drawn | why it is absent |
|---|---|
| `OLDEST` tile (`6 days`) | the endpoint reports four totals and no oldest-age figure; an "oldest" computed from the loaded rows would be printed as a queue statistic. `Hubs affected` (the server's own fourth figure) keeps the slot. |
| `Period` select (`Last 30 days` / `Last 7 days` / `Today` / `This year`) | the route has no arrival window and the queue is "what is stranded NOW"; a date window over the loaded rows would let an operator read a narrowed list as proof that nothing older is stranded. |
| `Export CSV` | no export route exists, and a browser-side CSV of a custody queue is data egress with no audit row. The drawn slot holds the real `Clear filters` control. |
| the `Item` column (`Umbrella`, `Jacket`) | the queue DTO carries no name for the item. The drawn `Reference · Item` pair is one column here, with the row's own status beneath the reference. |
| the aside's `HISTORY` block | no stranded-item history endpoint exists. The panel prints what the row carries (hub record read/unreadable + standing, the server's releasable verdict, the classification time) under `RECORD`. |
| `2 of 2 shown` | the live strip prints the real window (`Showing 1–2 of 2 loaded items`) and the pager, inside the card as drawn. |

Live-only content kept rather than deleted for pixels: the server's custody SENTENCE
and its tone (inside the drawn Custody cell and the panel's Custody pair), the hub's
standing badge and `Hub <id>` for a hub record that could not be read, the "hub record
could not be read" note, the server's `refusal` sentence beside the disabled action,
the four read banners (`unreadableRows`, totals-contradict-rows, first-read failure,
stale rows), the headline, `Refresh`, and the reason-required confirmation `Modal`.

### STEP 11 — Lost reports (Group H item 10)

`artifacts/parity-lostreports-drawn.txt` and `artifacts/parity-lostreports-empty.txt`
(`--only AdminOps` and `--only AdminOps--lost-reports`, same harness, same threshold),
geometry from `artifacts/probe-lostreports.mjs` (1440 and 390, with the drawing's four
reports supplied to the list read).

| state | @1440 before → after | live height (ref) | @390 before → after | live height (ref) |
|---|---|---|---|---|
| AdminOps--lost-reports (fixture now supplies the drawing's four reports) | 21.49% → **18.05%** | 2347 (1311), was 1405 | 43.26% → **39.34%** | 3998 (3218), was 2065 |
| AdminOps--lost-reports (the scene's own answer: an empty page) | 21.49% → **18.76%** | 2834 (1311) | 43.26% → **44.96%** | 2823 (3218) |

The "before" pair on this scene was never a board. `parity.config.mjs` answered
`GET /api/admin/lost-reports` with `{ reports: [], total: 0, page: 1, totalPages: 1 }`,
which is not the shape `fetchAdminLostReports` reads (`{ data, pagination }`), so the
section rendered its "the latest read failed" state: a 1405px page at 1440 holding a
banner and nothing else. The fixture now answers in the endpoint's own shape
(`routes/adminLostReports.ts:262-266`) and, for this one scene, supplies the four
reports the artboard draws (`DRAWN_LOST_REPORTS` + a `lostReports` knob — the
`strandedQueue` / `payoutVerdicts` precedent). The populated reading is the one that
compares a board with a board; the empty reading is kept because it is the state a
console with no lost reports really renders, and it is the *taller* screen of the two
at 1440 (2834 vs 2347) only because the drawn frame is a single board while the live
console wraps it in its own title band, sidebar and identity band.

At 390 the empty page scores 1.70pp WORSE than before and the live height grows by
758px: the drawn phone frame is 3218px of populated table and panel, while an empty
console page is 2823px of chrome, KPI tiles, filter card and an empty-state card, so
the two screens share almost no content rows. With the drawing's rows supplied the
same width scores **39.34%** (3998 live).

Geometry at 1440 (probe, with those four reports): content column **1052 @x=336**, KPI
strip **1052×102** (four tiles: `Active reports 3` / `Unclassified 1` / `With possible
matches 1` / `Archived 1`, each hinted `counted from the loaded rows`), filter card
**1052×228**, board 1052, table card **736** (the drawing's own basis is 738-740),
frame **734 = 734** (nothing clipped), columns **103 / 139 / 117 / 139 / 117 / 117**
(`table-fixed`, every cell `white-space:normal` + `overflow-wrap:break-word` + 10px a
side — the STEP 11 rules in `admin-sections.css`), footer strip inside the card
(`Showing 1–4 of this server page; end of the matching set` + `Previous` / `Next`),
aside **300 @x=1088**, `document.scrollWidth` 1440. At 390 the card is 358, the table
scrolls inside its frame (704 vs 356) instead of dropping a column, the panel stacks
under it (y=2955 against the card's y=2400), and `document.scrollWidth` stays 390.

What the probe proved about behaviour, with the drawing's rows on screen:

- **the panel is filled on first paint** (`LR-5521`): the board opens on the first row
  the chips return, keeping `undefined` (nobody chose) apart from `null` (the operator
  closed it). After `Close` the probe records `asideEmpty: true` and
  `rowExpanded: "false"`, and the panel stays dashed until a row is picked.
- **the drawn action is the console's existing guarded path, and it sends nothing.**
  Selecting `LR-5519` (no possible match) enables `Archive`; pressing it opens the
  reason-required confirmation naming the report (`dialogs: 1`), and `Cancel` closes it
  (`dialogs: 0`). On `LR-5521` the same button is disabled, because a matched report
  cannot be archived from here. The probe's request recorder finished EMPTY — opening
  a report, opening the confirmation, cancelling it and closing the panel issue no
  request at all.
- **the drawn chips narrow the loaded rows without a request.** Pressing
  `With possible matches` leaves one row of the four.

Drawn but deliberately not built on this board, with the reason (full register:
`docs/drawing-corrections.md`):

| drawn | why it is absent |
|---|---|
| the `Archived` chip (the drawing prints four) | the console already asks the archived question as a SERVER filter (`admin-lost-archive`); a client-side chip over one page cannot answer it. The three chips printed select states the loaded rows carry. |
| `Export CSV` | no export route exists, and a browser-side CSV of customer lost reports is data egress with no audit row. |
| the `Period` select | the list endpoint takes `search` / `county` / `unclassified` / `status` / `archive` and no date window; the lost date is already a column. |
| the four KPI figures (`312`, `2`, `9`, `148`) | the endpoint returns one bounded page and `hasMore`, no totals. The tiles count the loaded rows and say so. |
| the aside's `HISTORY` block | no lost-report history endpoint exists. The panel prints what the row carries under `RECORD`. |
| `4 of 4 shown` | the live strip prints the real window over the server's own pagination, inside the card as drawn. |
| the drawn two actions (`Archive record`, `Withdraw report`) | the console performs four audited writes on this screen (classify, edit, withdraw, archive/restore); all four live in the panel's action row with their existing confirmations, and the row carries none. |

Live-only content kept rather than deleted for pixels: the reporter's own item name
(with `Not provided` when absent), the `Unclassified` badge, the county / sub-county
pair with the area and landmark beneath it, the `Identifier recorded` pair, the drawn
panel's extra `Area and landmark` and `Created` pairs (the old two columns), every
classification/edit/withdraw/archive failure and success banner, the workspace context
line, `Refresh`, and the three reason-required confirmation `Modal`s.

### STEP 12 — Manual review (Group H item 11)

`artifacts/probe-manualreview.mjs` (1440 and 390, the drawing's three flagged rows
supplied through the dashboard read: one handed to the default backup hub, one
holding a hub, one with no hub and a blocked finder). The parity gate was run for
this one scene: `node design/return4me-design-handoff/tools/design-parity.mjs
--only AdminOps--manual-review`.

| state | @1440 before → after | live height (ref) | @390 before → after | live height (ref) |
|---|---|---|---|---|
| AdminOps--manual-review | 17.67% → **18.73%** | 1253 (2834), was 1947 | 47.16% → **40.88%** | 3053 (3461), was 2844 |

At 390 this is a 6.28pp improvement, and it is the number that matters most: the
phone frame went from a stack of full-detail cards to the drawn board — KPI strip,
filter card, a six-column table that scrolls inside its frame with every column
intact, and the panel stacked under it.

At 1440 the same port costs 1.06pp. The cause is structural, not a regression in
what is drawn: the page now renders the board the drawing paints (a 119px KPI
strip, a 226px filter card and a 943px board) where the old page rendered three
detail cards and a 120px metric row, so the live page grew from 1947 to 2834 against
a 1253px artboard. The board's own row height is set by its `<aside>` (943px) while
the three-row table card is 311px, so the card ends short of the panel — the drawing
has the same asymmetry with a shorter panel. Sibling boards sit at 18.05% (found
items), 20.49% (audit log) and 21.49% (lost reports) on the same gate, so this board
is inside the family.

Geometry at 1440 (probe): content column **1052 @x=336**, KPI strip **1052×119**
(`Flagged items 3` / `Without a hub 1` / `With a hub 2` / `Category proposals 0`,
the fourth hinted `Pending, decided on the Categories tab`), filter card **1052×226**
(one search field, the drawing's three chips, `Period` + `Clear filters`), board
1052, table card **736** (the drawing's own basis is 738), frame **734** with all six
columns inside it — **110 / 147 / 191 / 154 / 73 / 59** (`table-fixed`, every cell
`white-space:normal` + `overflow-wrap:break-word` + 10px a side, the STEP 12 rules in
`admin-sections.css`) — footer strip inside the card (`1–3 of 3 flagged items shown`
+ `Previous` / `Next`), aside **300 @x=1088**, `document.scrollWidth` 1440. At 390 the
card is 358, the table keeps its 704px floor and scrolls inside its 356 frame instead
of dropping a column, the panel stacks under it (y=2613 against the card's y=2257),
and `document.scrollWidth` stays 390. The frame reports 15px of inner slack at 1440
(749 vs 734): no cell's box crosses the frame's right edge and nothing is clipped, so
it is scrolling headroom rather than a lost column.

What the probe proved about behaviour, with the drawing's rows on screen:

- **the panel is filled on first paint**: the board opens on the first row of the
  page, keeping `undefined` (nobody chose) apart from `null` (the operator closed it).
  After `Close` the probe records `asideEmpty: true` and `aria-expanded="false"`.
- **selecting a row describes THAT row, and sends nothing.** Choosing `R4M-803YAI`
  (no hub, blocked finder) fills the panel with `Finder has poor reputation` /
  `No hub assigned` and offers `Clear reputation block`, because the endpoint that
  lifts a finder block is keyed by the finder's number. The probe's request recorder
  finished **empty**: opening, closing, selecting and pressing a chip issue no request.
- **the drawn chip narrows the loaded rows without a request.** `Needs manual
  reassignment` leaves one of the three rows and the strip says `1–1 of 1 flagged
  items shown`.
- **the panels are the record page's entrance, not a second write path.**
  `Reassign agent` and `Remove assigned agent` open the existing review form (the
  reason the server requires lives there); only `Reject as spam` and
  `Clear reputation block` act, and both go through the console's own confirmation.

Drawn but deliberately not built on this board, with the reason (full register:
`docs/drawing-corrections.md`):

| drawn | why it is absent |
|---|---|
| `Export CSV` | no export route exists, and a browser-side CSV of flagged items — references, finder numbers, reputation counts — is data egress with no audit row. The slot carries the real `Clear filters` control. |
| the "poorly rated HUB" block | no hub reputation exists on the admin DTO and no route lifts such a block; the console's reputation block is the FINDER's (`POST /api/admin/reputations/:phone/clear`), and the panel names the finder instead. |
| a stored `Why flagged` reason | no `flagged_reason` / `review_reason` field exists. The cell is DERIVED in a fixed precedence and the panel prints the line saying so; a synthesised string presented as a stored reason would be an invented audit trail. |
| the four KPI figures (`40`, `8`, `32`, `6`) | the dashboard read is one bulk snapshot with no flagged totals, so the tiles count the rows this read returned; the fourth counts pending category proposals and its hint says where those are decided. |
| the aside's `HISTORY` block | no flagged-item history endpoint exists. The panel prints what the row carries under `RECORD`. |
| `2 of 2 shown` | the live strip prints the real window (`1–3 of 3 flagged items shown`) with a working pager, inside the card as drawn. |

Live-only content kept rather than deleted for pixels: the `Flagged for review` pill
(the state that puts a row on this board), the derived-reason line, the `RECORD`
block (hub · method · evidence confidence · finder · reputation), `Clear reputation
block`, and the record page itself — unchanged, opened by `View full details and
photos` / `Reassign agent` / `Remove assigned agent`.


### STEP 13 — Notification Outbox (Group H item 12)

`artifacts/probe-outbox.mjs` (1440 and 390, the drawing's two failure rows supplied
through the scene's own `notificationOutbox` fixture). The parity gate was run for
this one scene: `node design/return4me-design-handoff/tools/design-parity.mjs
--only AdminOps--outbox`.

| state | @1440 before → after | live height (ref) | @390 before → after | live height (ref) |
|---|---|---|---|---|
| AdminOps--outbox | 17.68% → **16.04%** | 1178 (2282), was 2021 | 46.48% → **38.52%** | 3020 (3833), was 2452 |

Both widths improved: **1.64pp at 1440** and **7.96pp at 390**, and the live page grew
at both (2021 → 2282 and 2452 → 3833) because it now renders the board the drawing
paints instead of a bare seven-column table with four labelled selects above it.

The before-number was also measured against the wrong fixture. Until this step the
harness answered `GET /api/admin/notifications` with
`{ notifications: [{ status: 'delivered', … }] }` and no `createdAt`, and the route
returns only the four FAILURE statuses, so the console painted
`Unrecognised status — delivered` in every cell and `Not recorded` in the rest. The
16.04% above is the first reading of this board against a state an operator can
actually reach: the scene now supplies the drawing's own two rows
(`Failed, 7 days 2` / `Re-sent 0` / `Retryable now 1` / `Read window`), in the
endpoint's own envelope.

Geometry at 1440 (probe): content column **1052 @x=336**, KPI strip **1052×137**,
filter card **1052×396** (one search field, the drawing's three chips — `All` /
`Can re-send` / `Needs a person` — then five selects: status, event type, channel,
period, rows per page, then `Clear filters` + `Refresh` + the scope note), board
1052, table card **736**, frame **734** with all six columns inside it —
**139 / 184 / 154 / 73 / 95 / 88** (`table-fixed`, every cell `white-space:normal` +
`overflow-wrap:break-word` + 10px a side, the STEP 13 rules in
`admin-sections.css`) — footer strip inside the card (`1–2 of 2 rows this read
returned · page 1 of 1` + `Previous` / `Next`), aside **300 @x=1088**, and
`document.scrollWidth` 1440. At 390 the card is 358, the table keeps its 704px floor
and scrolls inside its 356 frame (`scrollWidth` 725) instead of dropping a column, the
panel stacks under the card (y=2938 against the card's y=2648), and
`document.scrollWidth` stays 390.

The filter card is the one drawn element this board pays for: the drawing paints one
row of controls, and the live card carries five SELECTS because status, event type and
channel are the server's own validated filters and the period and page size are the
console's. At 390 those five stack, which is why the phone live height is 3833 against
a 3020 drawing.

What the probe proved about behaviour, with the drawing's rows on screen:

- **the panel is filled on first paint**: the board opens on the first row of the
  page (`MSG-88101`, `Retryable failure`, the provider error as the note, `Re-send`
  offered), keeping `undefined` (nobody chose) apart from `null` (closed). After
  `Close` the probe records `asideEmpty: true` and `aria-expanded="false"`.
- **selecting a row describes THAT row, offers what the server would accept, and
  sends nothing.** The second row (`Permanent failure`) fills the panel with its own
  error, `Sent at Not recorded` and the server-mirrored refusal
  (`Only a retryable failure can be re-sent`), with **no** `Re-send` control. The
  probe's request recorder finished **empty**: opening, closing, selecting, pressing a
  chip and merely OPENING the retry confirmation issue no request.
- **the drawn chip narrows the loaded rows without a request.** `Needs a person`
  leaves one of the two rows and the strip says `1–1 of 1 rows this read returned`.
- **the panel's action is the existing confirmation, not a second path.** Pressing
  `Re-send` opens the same `Re-send this notification?` dialog the old per-row button
  opened (masked recipient, event, channel, recorded time, "the payment, handover or
  claim action … is NOT replayed"); `Cancel` closes it and nothing is sent.

Drawn but deliberately not built on this board, with the reason (full register:
`docs/drawing-corrections.md`):

| drawn | why it is absent |
|---|---|
| `SENT, 24H` (`1,204`) | the route returns only the four FAILURE statuses, so a delivered row is never in this read. That tile's slot states the read window instead (`Newest 200 max`, hinted with the loaded row count). |
| the `Bounced` chip | a bounce is stored as `permanent_failure`; `bounced` is not a status, a column or an event anywhere in the schema. The chips select retry eligibility instead (`All` / `Can re-send` / `Needs a person`), the same predicate the `Re-send` control uses. |
| `Export CSV` | no export route exists, and a CSV of recipients, event types and provider errors is data egress with no audit row. The slot carries `Clear filters`. |
| the aside's `HISTORY` | no endpoint returns a notification timeline. The panel prints what the row carries under `RECORD` (provider · rebuild class · business reference · next automatic attempt · sent at · last updated). |
| the four KPI figures (`4`, `9`, `1,204`, `Last 7 days`) | the read has no totals: three tiles count the rows this read returned and say so, the fourth states the window. |

Live-only content kept rather than deleted for pixels: the status MEANING sentence
(a short label is not the whole story — "Unknown outcome" says a resend risks a
duplicate), the server-cap notice, the stale-read warning, the retry-result banner,
the two empty states (server-empty and filters-hide-everything), `Refresh` and the
last-read line.

### STEP 14 — Categories & Fees (Group H item 13)

`node design/return4me-design-handoff/tools/design-parity.mjs --only
AdminOps--categories-fees` against the production build. The scene supplies the
drawing's own three categories plus its fourth-row proposal through new
`categories` / `categoryProposals` options in the harness (`DRAWN_CATEGORIES`),
because the default answer to `GET /api/admin/categories` in that file was the
PUBLIC category shape — which carries no fee, no item count and no lifecycle state.

| state | @1440 before → after | live height (ref) | @390 before → after | live height (ref) |
|---|---|---|---|---|
| AdminOps--categories-fees | 18.97% → **14.30%** | 1359 (2332), was 1617 | 43.43% → **40.47%** | 3247 (3776), was 2363 |

The board is now the drawn one: a four-tile KPI strip, the filter card, ONE
data-table card holding the six drawn columns (`Name · ID · Sensitive · Customer
fee · Items · Active`) with its footer strip, and the 300px panel beside it. The
live page was a proposals card above a nine-column table whose every row carried
`Edit` / `Deactivate` / `Delete`; those three actions are now the panel's, where
the drawing paints them, and the two payout-share columns moved into the panel's
`RECORD` block beside the sentence that says who sets them.

At 390 the 3-point gain is the drawn shape rather than a shorter page: the phone
board grew from 2363 to 3776 because the panel stacks under the table instead of
being absent, and the table keeps its 44rem floor inside the 356px frame instead
of dropping a column.

The new modules are `src/components/admin/categories/categoriesBoard.ts` (the pure
read model: rows, chips, order, paging window, tiles, tri-valued selection and the
panel's statements, priced by the SAME `resolveItemLockedPricing` the server locks
a new item with) and `AdminCategoryTable.tsx` / `AdminCategoryDetail.tsx` /
`AdminCategoriesPanel.tsx` (presentation only — no `fetch`, no request, no state
the console owns). `AdminView` keeps the priced-category editor and every mutation
handler; the panel calls them as callbacks.

Correctness found while porting:

- **a fee cell that could disagree with the fee engine.** The board computes the
  locked fee once per cell through the model, and the panel prints the ceiling as
  the PERCENTAGE it is stored as — the drawing's `Recovery fee ceiling KES 300` is a
  ceiling VALUE, but the column is `ceiling_percent` (10 by default), and printing
  `KES 300` there would be a fabricated number.
- **an empty board that would have claimed the taxonomy is empty.** A failed
  `GET /api/admin/categories` left `adminCategories` at whatever it held, and the old
  section rendered `No categories found on the server.` for the first-read failure.
  `dataError` cannot stand in for this (a failed DELETE sets it too), so `AdminView`
  now tracks `adminCategoriesReadFailed` and the board renders the failure INSTEAD of
  the empty state, marking the rows stale when it still has some.
- **the proposals card listed the same rows twice.** The drawing's fourth row IS a
  proposal, so proposals are rows of this table and their panel carries the
  note-to-reject textarea, `Approve and set pricing` / `Reject proposal`, and the
  approved → `Create category and set pricing` flow with the already-in-taxonomy
  check. Nothing that card did was dropped.
- **the harness could measure the wrong page.** `openAdminSection` clicked
  `.r4m-admin-nav > button[index]` after a fixed 400ms wait; when the session strip
  had not rendered that far it clicked `undefined`, the console stayed on Overview,
  and the capture scored Overview against this drawing (**18.72%**, live 2834 — the
  Overview board). The helper now waits for the button to exist first, exactly as
  the probes do. Re-running `AdminOps--outbox` after the change reproduces its
  recorded 16.04% / 38.53%, so the fix does not move any other state.

Drawn but deliberately not built on this board, with the reason (full register:
`docs/drawing-corrections.md`):

| drawn | why it is absent |
|---|---|
| `Export CSV` | no export route exists, and a CSV of the taxonomy is the platform's pricing configuration leaving the server with no audit row. The slot carries the real `Clear filters` control. |
| the `Last 30 days` select | the `categories` table has no timestamp column at all (`src/db/schema.ts:50-120`), so any period option would silently select everything. The slot carries `Order` (server order / fee high→low / items high→low / name), the one discrete choice these rows support. |
| `DEFAULT CUSTOMER FEE KES 300` tile | no category is the default — a new item is priced by the category it is reported in. The tile prints the most common LOCKED fee across the loaded rows and how many rows it was counted from. |
| the three KPI figures `24` / `9` / `3` | the endpoint returns the whole taxonomy with no totals, so the tiles count the rows this read returned and say so (`in this read`, `of the 3 loaded`). |
| the separate proposals card | the drawing's fourth row is a proposal; listing proposals twice was the old page's shape, not the drawing's. |
| a proposal's `Items 2` and `Customer fee —` | a proposal holds no items and prices nothing before it is created. Its suggestion count is printed as `Suggested times` in the panel, where the label is true. |
| the aside's `HISTORY` | no category history endpoint exists. The panel prints `RECORD` (pricing model · payout split · customised · elevated review) and says there is no history endpoint. |
| `4 of 4 shown` | the live strip prints the real window (`1–4 of 4 rows this read returned`) with a working pager, inside the card as drawn. |

Live-only content kept rather than deleted for pixels: the `Customised` and
`Elevated review` flags (the old row's badges), the payout split, both refusal
sentences (`Cannot delete: 212 items are categorised under it.` and the canonical
`deactivate only` note), the status band above the card, `Refresh`, `Add category`,
and the priced-category editor itself (unchanged, opened by `Add category` /
`Edit pricing`).

### STEP 15 — Payment Strikes (Group H item 14)

`node design/return4me-design-handoff/tools/design-parity.mjs --only
AdminOps--payment-strikes` against the production build. The scene supplies the
drawing's own two records (three active strikes / two) through a new `strikes`
option in the harness (`DRAWN_STRIKES`), because the default answer to
`GET /api/admin/payment-strikes` in that file was an EMPTY list — a state that can
only ever paint the empty card.

| state | @1440 before → after | live height (ref) | @390 before → after | live height (ref) |
|---|---|---|---|---|
| AdminOps--payment-strikes | 18.04% → **17.36%** | 2071 (1178), was 1405 | 45.07% → **43.26%** | 3334 (2789), was 1703 |

The board is now the drawn one: a four-tile KPI strip, the filter card, ONE
data-table card holding the six drawn columns (`User phone number · Active strikes
· Status limit · Blocked from claims · Last strike · Action`) with its footer
strip, and the 300px panel beside it. The live page was a single bordered card
with a four-column table and a `Reload list` button above it.

Both widths improved, and the page got TALLER by 666 px at 1440 and 1631 px at 390
because the drawing's board (strip + filter card + panel) is more page than the old
single card — the same trade the ledger and categories ports made. The 1440 gain is
small because the console's live-only chrome above the board (administrator band,
five pause strips, breadcrumb) occupied the top ~460 px in BOTH runs, so the new
content lands where the drawing's frame has content but the old page did not; the
worst bands are the table rows at `y=1200-1380`.

The new modules are `src/components/admin/strikes/strikesBoard.ts` (the pure read
model: rows, chips, period windows, paging, tiles, tri-valued selection and the
panel's statements, with the restriction compared against the same policy constant
the server enforces) and `AdminPaymentStrikeTable.tsx` /
`AdminPaymentStrikeDetail.tsx` / `AdminPaymentStrikesPanel.tsx` (presentation only —
no `fetch`, no request, no state the console owns). `AdminView` keeps
`fetchPaymentStrikes` and the guarded `handleClearStrikes` (confirmation modal →
audited `POST`, then a reload); the table and the panel both call it through ONE
prop.

Correctness found while porting:

- **the old strike table read fields the endpoint never returns.** It printed
  `strike.phone` and `strike.count`; `db.getAllPaymentStrikes()` spreads the
  `claim_payment_strikes` row, so the keys are `phone_number` and `strike_count`
  (plus the derived `active_strike_count`). Against real data every phone cell was
  `undefined`, the row's React key was `undefined`, and the threshold ladder
  `undefined >= 3` was always false — so every row rendered "undefined Strike(s)"
  inside a `Clear` pill, whatever the person's real count. The board reads the
  fields the payload carries.
- **the old table decided the restriction from the wrong number.** `strike_count`
  is the raw aggregate the database's own comment marks as "NOT the restriction
  gate"; the claims gate reads `getActivePaymentStrikeCount()` →
  `active_strike_count`. A phone with 5 historical strikes and 1 active one was
  shown as "Blocked from claims" by the old ladder and is not blocked. The board
  states the restriction from `active_strike_count` and keeps the aggregate in the
  panel's `RECORD` block, labelled `Raw strike count`.
- **an empty board that would have claimed nobody has strikes.** A failed
  `GET /api/admin/payment-strikes` left `paymentStrikes` at whatever it held, and
  the section rendered `No active payment strikes recorded on the platform.`
  `dataError` cannot stand in for the read (a failed clear sets it too), so
  `AdminView` now tracks `paymentStrikesReadFailed`: the board states the failure
  instead of the empty state and marks last-good rows stale when it has some.
- **a guard that had stopped checking anything.** `adminProgramme1Sections.test.ts`
  sliced the Audit Log section from `{activeTab === 'audit' && (` to
  `{activeTab === 'notifications' && (`; `notifications` is now rendered BEFORE
  `audit` in `AdminView`, so `sliceBetween` threw while the file loaded and the
  whole suite failed to collect. The end marker is the section rendered after
  `audit` (`security`), so the assertions run again.

Drawn but deliberately not built on this board, with the reason (full register:
`docs/drawing-corrections.md`):

| drawn | why it is absent |
|---|---|
| `Export CSV` | no export route exists, and a CSV of phone numbers with payment-failure history is personal data leaving the server with no audit row behind it. The slot carries the real `Clear filters` control. |
| `CLEARED, 30 DAYS` tile | the aggregate row carries `is_cleared_by_admin` but the only per-clear timestamp (`legacy_cleared_at`) records LEGACY clears, and a fully cleared phone is filtered out of this read (`strike_count > 0 || active > 0`). The tile prints `CLEARED BY ADMIN` — the rows the server marked cleared in this read — rather than inventing a window. |
| the `Last 30 days` default | a row whose `last_strike_at` was never recorded is kept in every period, so defaulting to a window would hide restrictions on first paint. The select opens on `All time` and keeps both windows. |
| `Today` / `This year` in the period select | a strike is active for five days, so neither window can select anything `All time` / `Last 7 days` / `Last 30 days` do not. |
| the panel's `USR-3311` id line | no admin endpoint returns a user id for a strike row — the record IS the phone key. The line prints the stored phone instead of inventing an identifier. |
| the empty `Action` cells | the drawing reserves the column and paints nothing in it. It carries the console's existing per-row clear, so the six drawn columns are all real and the old row capability is not lost. |

Live-only content kept rather than deleted for pixels: the WHOLE phone number (the
drawn table and title are masked; the old table showed it in full, and clearing a
strike is an action against one customer), the raw aggregate and frozen legacy
counts in `RECORD`, the status band above the card, `Refresh`, the read's failure
states, and the confirmation modal itself.



## How to read these, per identity



- **Claimant.** Lowest @1440 numbers on the board (10.89–19.14%). The shared
  worst bands are `y=0-60` (95%) and, at 390, `y=60-120` (78%): the drawn
  account frames carry their own app header, while `/account` still renders the
  public site header and footer. `hideChrome` is deliberately NOT applied here —
  it is opt-in for signed-in-only pages whose drawings have no chrome at all,
  and this board's difference is a product decision to make, not a harness
  detail to suppress. `Claimant--overview@390` also shows ref 2827 vs live 1123:
  the phone drawing stacks the lost-report and claim cards, the live overview
  shows only the next step.
- **AdminOps.** Tightest spread of the console (13.29–24.69% at 1440). At 390 the
  numbers are 39–56% and ref/live heights differ in both directions (`claims`
  3293/2502, `stranded` 2896/2447): the drawn phone frames are taller, wider
  tables than the console's mobile layout, so the phone comparison is dominated
  by table-to-card reflow, not by paint.
- **Admin--default / Admin--publishing-paused.** `Admin--default` is the Overview
  section under the drawing's own props, and `publishing-paused` renders
  1689 ref / 1739 live at 1440 — the closest like-for-like height on the board,
  so its 20.86% is the most comparable console number here.
- **DarkMode.** 44–55% with ref 1215 / live 4599 (1440) and 2032 / 9247 (390):
  the live home page is ~3.8× the drawn frame's height, so this number is
  dominated by page length, not by the theme. Treat the pair as "the dark theme
  exists and paints" plus a standing item: define what a DarkMode comparison is
  allowed to compare when the drawing is one screen of a long page. Both
  variants use the app's own persistence (`return4me.appearance` → `data-theme`),
  not injected CSS.

## Deliberately NOT measured (29 states), with reasons

| states | count | reason |
|---|---|---|
| Agent--queue, --handovers, --handovers-verified, --earnings, --payout | 5 | the live agent hub is ONE page (queue, drop-offs, handovers, earnings and payout settings are stacked sections, not tabs), so a full-page capture cannot be paired with one of five drawn frames. The hub is measured as the page it is by `scripts/audit-responsive.mjs`. |
| 13 AdminOps detail/dialog frames (claims-settle-dialog, dispute-adjudication, payout-reauth-dialog, agent-hub-detail, agent-hub-pending-detail, agent-warn-dialog, found-item-detail, found-photo-zoom, found-reassign-dialog, found-withdraw-dialog, lost-classify-dialog, manual-review-detail, categories-form-dialog) | 13 | each opens from a row action inside its section; the harness has section helpers but no row/dialog helper, so measuring one would report its parent section against a detail drawing. |
| AdminPublishing--* (6), SocialPosts--* (5) | 11 | the drawings are a publications workspace (queue / published / failed tabs, feed / square / story / Telegram / X previews). The live console mounts one Social section, and the only publication envelope asserted anywhere in the repo is the empty one — a filled queue would be a fixture being measured, not the app. |

These 29 report `SKIPPED` with the reason in the HTML report rather than
`NOT MAPPED`, so no state silently disappears from the table.

## Reproduce

```
npm run build
node design/return4me-design-handoff/tools/design-parity.mjs --only Claimant
node design/return4me-design-handoff/tools/design-parity.mjs --only AdminOps
node design/return4me-design-handoff/tools/design-parity.mjs --only Admin
node design/return4me-design-handoff/tools/design-parity.mjs --only DarkMode
node design/return4me-design-handoff/tools/design-parity.mjs --only AdminOps--lost-reports
```

Raw runs: `artifacts/parity-claimant.log`, `artifacts/parity-adminops.log`,
`artifacts/parity-admin.log`, `artifacts/parity-dark.log`, and the per-slice
re-measurements `artifacts/parity-claims.log` / `artifacts/parity-ledger.log` /
`artifacts/parity-payout-integrity.log` / `artifacts/parity-stranded.txt` /
`artifacts/parity-lostreports-drawn.txt` and `artifacts/parity-lostreports-empty.txt`.
HTML report:
`artifacts/design-parity/index.html` (overwritten by each run, so the last run —
DarkMode — is the one on disk; the four runs above are the record).
