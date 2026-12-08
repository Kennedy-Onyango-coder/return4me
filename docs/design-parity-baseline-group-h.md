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

### STEP 6 — Payout integrity

`artifacts/parity-payout-integrity.log`
(`--only AdminOps--payout-integrity`, same harness, same threshold).

The Payout Integrity board improved by **2.79 points at 1440** (19.20% → 16.41%)
and **4.56 points at 390** (47.67% → 43.11%). Live height went **2680 → 3046** at
1440 (ref 1522) and **2884 → 3707** at 390 (ref 3353): the board grew by the KPI
strip, filter card and footer strip the console did not have, and at the phone
width that growth closed most of the height gap (3707 against a 3353 reference)
while at 1440 the drawn frame is one short board and the live page still carries
the console title band above it.

The two worst bands at 1440 are `y=2520-2700` — the payout reconciliation and
destination-change panels **below** the board, which this slice deliberately left
where they are. The hub table itself starts at `y=1820` live against `y=565` in
the drawing, because the drawn 1440 frame is one board with no console title or
identity band above it.

Geometry of the board, live vs drawn at 1440: the hub table renders **1166 × 239**
inside a **944**-wide card, and the hub aside **384 × 86** beside it. Against the
drawn table (**738 × 280**) the columns are proportionally right (the live
content column is 1344 wide against the drawing's 1058, ×1.27) but wider in
absolute terms, because the drawn cells hold a badge and a label while these cells
hold the sentence that says what the verdict means. Every prose cell is capped
(`max-w-*`) so rows wrap instead of running one line forever — the un-capped
version measured **2771 px** of table inside the same card. The table keeps
`min-w-[56rem]` and its own `overflow-x-auto` region with `tabindex="0"`, which is
the console's existing pattern for a dense table; the *page* does not scroll
sideways at any width (document scrollWidth equals the viewport at 390, 768 and
1440).

The drawn aside is **898 px** tall and this one is 86 px, and that difference is
a harness limitation rather than a build gap: the drawing has `PDC-031` selected,
and the config's own note records that the harness has no row-selection helper
yet (the same reason the 13 detail frames are unmeasured). Unselected, the honest
thing to draw is the empty panel it shows — "Open a hub from the table…" — not a
hub nobody picked. Selecting a row in a browser fills the panel from the row
already in memory.

Drawn but deliberately not built on this board, with the reason:

| drawn | why it is absent |
|---|---|
| `Period` select | the section reads one bulk dashboard payload; there is no date range, offset or limit to ask for, so a Period control would restate the payload rather than narrow it. The filter card says the filters narrow the *loaded* hubs. |
| `Export CSV` | there is no export endpoint, so the control could not do what it says. |
| `Needs provider check` / `Pending approval` chips | those describe rows of the OTHER two queues (payout reconciliation, destination changes), which are not rows of this table; filtering by them would silently empty a table that has nothing to hide. Those queues keep their own cards and counts below the board. |
| one table mixing hubs, unresolved payouts and destination changes | folding them in would move a money control away from the panel that guards it (the rule the Ledger slice applied to settlements). |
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
| the two statements under the table (section state, launch-policy note) | the section's own sentence about whether the payload carried a readable hub list, and the policy statement, read directly under the table they describe instead of in a card of their own. |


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
```

Raw runs: `artifacts/parity-claimant.log`, `artifacts/parity-adminops.log`,
`artifacts/parity-admin.log`, `artifacts/parity-dark.log`, and the per-slice
re-measurements `artifacts/parity-claims.log` / `artifacts/parity-ledger.log` /
`artifacts/parity-payout-integrity.log`.
HTML report:
`artifacts/design-parity/index.html` (overwritten by each run, so the last run —
DarkMode — is the one on disk; the four runs above are the record).
