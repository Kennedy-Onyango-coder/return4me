# Cline baseline — 2026-12-30

Recorded before any change, on the freshly synchronised `main`.

## Repository state

| Item | Value |
|---|---|
| Synced `main` | `e7df39b8` — "Step 3: claimant account parity across six states (#141)" |
| `origin/main` | `e7df39b8` (local was `26a6172`, two commits behind) |
| Local work saved | `stash@{0}` — `pre-sync-2026-12-30` on `feat/finder-smart-reporting-repairs` |
| Local branches not on origin | none — every local branch tracked `origin/*` |
| Unpushed commits before sync | none (fast-forward pull only; no merge, no rebase, no reset) |
| Untracked files moved out of the tree | `npm-audit-report.json`, `test-baseline.txt`, `test-failure-extract.md`, `test-full-report-20261126-125935.md` → `D:\_presync-artifacts` (also inside `stash@{0}`) |
| `node` / `npm` | v24.15.0 / 11.x |
| `npm ci` | `added 354 packages` (clean install, no `npm install`) |
| Playwright Chromium | installed (`chromium-1255`, headless shell) |
| Working tree after sync | clean apart from the harness outputs below |

The working directory on this machine is `D:\return4me`. `J:\return4me` does not exist here.

## Baseline command results

| Command | Result |
|---|---|
| `npm run lint` | PASS (exit 0) |
| `npm run build` | PASS (exit 0) — `dist/` built in 2m 43s |
| `npm test` | **6 files failed / 463 passed (469)** — see "Test run under three parallel jobs" below |
| `npm run audit:browser` | **FAIL (exit 1)** under load — `Home hero search did not scroll to the found-items section: {"path":"/","targetFound":true,"targetVisible":false,"scrollY":2}` |
| `npm run audit:responsive` | **exit 124 (its own 120s watchdog)** under load |
| `node design/return4me-design-handoff/tools/design-parity.mjs` | still running when this file was written — see "Parity run" below |
| `npm audit --audit-level=low` | **FAIL (exit 1)** — see "Dependency advisory" below |
| `python scripts/guard-committed-secrets.py` | not run yet |

### Test run under three parallel jobs

`npm test` was started while `npm run build` and the parity run were also on the
machine. It finished with `Test Files 6 failed | 463 passed (469)` and
`Duration 2469.75s`, and vitest logged `Timeout terminating forks worker for test
files D:/return4me/src/__tests__/stylesheetSyntax.test.ts`. The six files were

- `src/__tests__/adminItemWithdrawal.test.ts` (1 failed)
- `src/__tests__/adminSettlementLifecycleUx.test.ts` (3 failed)
- `src/__tests__/finderTrackingRetryUx.test.ts` (1 failed)
- `src/__tests__/manualPayoutVerificationRoute.test.ts` (1 failed)
- `src/__tests__/paymentExpirySweep.test.ts` (1 failed)
- `src/__tests__/smsDisabledLaunchMessaging.test.ts` (1 failed, 20.4s — at the
  per-test timeout)

None of them touches BecomeAgent, Claimant, Agent, Admin, StaffAuth or the
parity harness. They were re-run **alone** and still failed, so this was not a
load artefact — the cause is recorded under "Resolution" below.

### Parity run

The parity run takes ~50 minutes for 278 shots (139 states × 2 widths) on this
machine. It was still in progress when this file was first written; the numbers
land in `artifacts/design-parity/results.json` and `artifacts/design-parity/index.html`.



### Dependency advisory (pre-existing, unrelated to any change)

`npm audit --audit-level=low` exits 1 on a newly published advisory:

```
semver  6.0.0 - 6.3.1 || 7.0.0 - 7.8.5
Severity: moderate
node-semver has Regular Expression Denial of Service (ReDoS) in range parsing
https://github.com/advisories/GHSA-rfgr-cjwv-66j6
node_modules/jsonwebtoken/node_modules/semver
node_modules/semver
```

`semver` is a transitive dependency (`jsonwebtoken` and others). Nothing in this
baseline changed a dependency. Clearing it needs a lockfile change, which is a
dependency decision outside the drawing-parity scope — recorded here rather than
fixed silently.

## Resolution — 2026-12-30

### The six failing test files were CRLF, not the clock and not the load

Cause, in one line: this machine's **system-level** git config sets
`core.autocrlf=true` (`C:/Program Files/Git/etc/gitconfig`), the repository had
**no `.gitattributes`**, and so 1258 tracked files — including 249 files under
`src/__tests__` — were checked out with CRLF. The six failing suites read source
text and assert on it, so `\n`-shaped expectations never matched.

Evidence:

- `git config core.autocrlf` → `true`; `git config --show-origin` → the system gitconfig.
- `.gitattributes` did not exist.
- `git ls-files --eol src/__tests__ | findstr w/crlf` → 249 files.

Fix, on branch `fix/gitattributes-lf` (commit `09f3b98e`):

- `git config --local core.autocrlf false` for this repository;
- new `.gitattributes` containing `* text=auto eol=lf`;
- the five files that were committed **with CRLF in the index** were
  renormalized (`git add --renormalize`): `docs/group-def-report.md`,
  `docs/motion-audit.md`, `src/__tests__/groupDAuthMotion.test.ts`,
  `src/__tests__/groupDBecomeAgentMotion.test.ts`,
  `src/styles/r4m-ui/agent-overrides.css`. Line endings only, no content change;
- the working tree was re-checked out to LF (files deleted, `git checkout -- .`).

Result after the fix:

| Command | Result |
|---|---|
| `npx vitest run` on the six files alone | **6 files, 48 tests, all pass** (34s) |
| `npm test` (full suite, nothing else running) | **469 passed / 469 files**, 2110s |
| `npm run build` | PASS — `dist/` in 3m19s |
| `npm run lint` | PASS (exit 0) |

So the baseline row for `npm test` was an environment defect, not a red suite.

### The semver advisory

Branch `fix/semver-audit` (commit `82f09bbb`), off `main`: `npm audit fix`
moved the two transitive copies to their patched patch releases (7.8.6 /
6.3.2) — `package-lock.json` only, no `package.json` range change, no major
bump. `npm audit --audit-level=low` → **0 vulnerabilities**; `npm test` and
`npm run build` both green on that branch. (Two `server.ts` import suites hit
vitest's 60s per-test timeout while the machine was busy with other commands;
re-run alone they pass, exit 0 — contention, not a regression.)

## Step 2b — BecomeAgent drawing restore — re-measured 2026-12-31

Branch `step-2b-becomeagent-drawing-restore` (this pass builds on `e7df39b8`).
The drawing (`reference/jsx/BecomeAgent--default.tsx`, restored by `96b572a4`)
is the spec; the drawn `#apply` card interior is recorded **DRAWN-NOT-LIVE** in
`docs/drawing-corrections.md` and is not built.

### Parity after the restore (`--only BecomeAgent`)

| Board | Harness | Whole page | Outside the `#apply` card | `#apply` card band |
|---|---|---|---|---|
| `BecomeAgent--default@1440` | **PASS — 1.45%** | 1.45% (2900/2900 px tall) | 504 px = **0.02%** of the page | y=1533-2164 (631px): 6.33% of the band |
| `BecomeAgent--default@390` | **FAIL — 2.45%** | 2.45% (5761/5761 px tall) | 506 px = **0.03%** of the page | y=3355-4718 (1363px): 9.80% of the band |

The 390 board is above the 2% gate **only** because of the DRAWN-NOT-LIVE card
interior. Nothing outside the card moved by more than a fraction of a percent,
no band is masked, and the 2% threshold is untouched.

### Checks on this branch (run one at a time on an idle machine)

| Check | Result |
|---|---|
| `npm run lint` | PASS (exit 0) |
| `npm run build` | PASS (exit 0) |
| `python scripts/guard-committed-secrets.py` | PASS (exit 0) |
| `npm run audit:browser` | see the note below — timing-sensitive on this machine |
| `npm run audit:responsive` | see the note below — 15-minute watchdog on this machine |
| `npm audit --audit-level=low` | FAIL (exit 1) — `semver` (as in the baseline) **and a newly published `ws` 8.0.0-8.23.3 high advisory**; both fixed by `npm audit fix`, a lockfile decision outside drawing parity |
| `npm test` | see below |

### The two audits are timing-sensitive on this machine

Both audits drive real browsers with fixed settle delays, and both are
marginal here — the machine is also running the user's own Chrome:

- `audit:browser` exited 1 at
  `Report Found page did not mount: {"path":"/found","heading":"Lost something?Find your way back."}`.
  That heading is the **home** hero, i.e. the app had not mounted inside the
  audit's fixed 1100ms settle after `Page.navigate('/found')`. Every assertion
  before it in the same run passed (desktop nav five destinations and order,
  hero search scroll, `aria-current`, `I Lost Something`, browser Back), and
  none of the files this branch touched is on that path (`/found` is pointed at
  the finder view by `src/utils/publicRoutes.ts`).
- `audit:responsive` exited 124 after exactly **900s** — its own watchdog
  (`scripts/audit-responsive.mjs:27-30`). It had finished 3.5 of its 10 widths
  (320, 360, 390, and part of 1024) with no finding reported.

Re-run **alone** (nothing else on the machine, the user's own Chrome still
open). Every run failed on one of the audits' own fixed waits, and the failure
moved from run to run:

| Check | In the six-check sweep | Re-run alone, 1 | Re-run alone, 2 |
|---|---|---|---|
| `npm run audit:browser` | exit 1 — `Report Found page did not mount: {"path":"/found","heading":"Lost something?Find your way back."}` (the 1100ms settle after `Page.navigate`, `audit-browser.mjs:350`) | exit 1 — `Timed out waiting for browser state after 4000ms; last value: false` (the initial mount wait, `audit-browser.mjs:224`) | exit 1 — `Home hero search did not scroll to the found-items section: {"path":"/","targetFound":true,"targetVisible":false,"scrollY":0}` (the 500ms settle, `audit-browser.mjs:325`) |
| `npm run audit:responsive` | exit 124 at 900s — 3.5 of its 10 widths | exit 124 at 900s — 167 of ~300 surfaces (320/360/390 and 1024 done, 768 half) | not re-run again |

The third `audit:browser` run reproduces the **baseline row exactly**
(`Home hero search did not scroll … "scrollY":0`). Both audits are red on this
machine before they measure anything about this branch: `audit-browser.mjs`
waits a fixed 4000ms for the mount and 1100ms/500ms after clicks, and
`audit-responsive.mjs` gets ~5.4s per surface here against a 900s total
watchdog (`scripts/audit-responsive.mjs:27-30`). Neither audit reached a
finding on this branch, and neither failure touches a line this branch changed.

### `npm test` on this branch — 3 files failed, all three accounted for

`npm test` alone on an otherwise idle machine (13:20-13:48, 1715s):

```
 Test Files  3 failed | 466 passed (469)
      Tests  3 failed | 7834 passed (7837)
```

1. `src/utils/__tests__/contrastTokens.test.ts` — pinned the older port's
   `font-weight:700` on the active nav destination. The drawing has no weight,
   so the assertion is re-pinned to the drawing's two signals (brand ink plus
   the 2px rule) and the rule assertion is untouched. Re-run alone: **PASS**.
2. `src/__tests__/agentPayoutRegistrationIntegrityB1.test.ts` — pinned the
   older port's "An M-Pesa payout number … not supported at launch". The
   restored drawing states the same contract in its own words
   (`reference/jsx/BecomeAgent--default.tsx:222`), so the assertion now pins
   that drawn sentence. Re-run alone: **PASS**.
3. `src/__tests__/serverBootGuardP2A4.test.ts` — `Test timed out in 60000ms`
   on "opens no listening socket and does not run production startup". That
   test imports `server.ts`; alone it measures **58.4s** here, i.e. 1.6s under
   vitest's 60s per-test ceiling. Alone it passes. The baseline already saw
   `server.ts` import suites cross that ceiling under contention.

The three files together, alone: `npx vitest run <the three files>` →
**3 files / 37 tests passed**, 69s, exit 0.

A second full run after the two re-pins (14:16-14:47, 1882s, alone):

```
 Test Files  1 failed | 468 passed (469)
      Tests  1 failed | 7836 passed (7837)
```

The one failure is `serverBootGuardP2A4.test.ts` again, the 60s timeout above —
an import-time margin, not an assertion, and green when the file runs alone.
Nothing else in 7836 tests failed.

## Integration branch `integration/steps-2b-and-fixes`

Base `e7df39b8` (`origin/main`, unchanged at merge time). Merged, in order,
with `--no-ff`, no conflict:

| Merge | Tip | What it carries |
|---|---|---|
| `022a5060` | `origin/fix/gitattributes-lf` (`09f3b98e`) | `.gitattributes`, LF for the whole tree |
| `deca3974` | `origin/fix/semver-audit` (`82f09bbb` + `969cd2d0`) | `npm audit fix` for `semver` and for `ws` 8.23.1 → **8.23.4** (four advisories, GHSA-rx28-c24h-x234 among them) |
| `18f4c9fb` | `origin/step-2b-becomeagent-drawing-restore` (`8931255c`) | BecomeAgent drawing parity restored, form DRAWN-NOT-LIVE |
| `3fc5acd8` | this branch | the four Step 2b files re-stored with LF (they were committed with CRLF on a machine where `.gitattributes` did not yet apply) |

`git ls-files --eol | findstr "w/crlf"` → **empty**; `git ls-files --eol | findstr "i/crlf"` → **empty**.
`core.autocrlf` is still `false`.

### Checks on the integration tip (run one at a time, alone)

| Check | Result |
|---|---|
| `npm run lint` | PASS (exit 0) |
| `npm run build` | PASS (exit 0) |
| `python scripts/guard-committed-secrets.py` | PASS (exit 0) |
| `npm audit --audit-level=low` | PASS (exit 0) — **0 vulnerabilities** (was `semver` + `ws` on the baseline) |
| `npm test` | `Test Files 1 failed \| 468 passed (469)`, `Tests 1 failed \| 7836 passed (7837)`, 2194.74s |
| the one failure, re-run alone | `src/__tests__/serverBootGuardP2A4.test.ts` → **5 tests passed**, 57.6s of its 60s per-test ceiling |

`audit:browser` and `audit:responsive` are gated by GitHub CI; locally both are
red on this machine before they measure anything (the fixed waits and the 900s
watchdog recorded above), so they are not re-run here.

### Nav-change check (`--only`, one board at a time)

"Before" is `origin/main` at `e7df39b8`, measured on this machine in a git
worktree with its own production build; "after" is this branch. Both columns are
the whole-page harness percentage (unchanged 2% threshold, nothing masked).

| Board | Before 1440 | After 1440 | Before 390 | After 390 |
|---|---|---|---|---|
| `Main--default` | 4.83% | **0.35%** | 7.50% | **7.45%** |
| `Browse--default` | 0.59% | 0.59% | 8.75% | 8.67% |
| `Browse--documents-chip` | 0.68% | 0.68% | 9.62% | 9.52% |
| `Browse--no-results-report-lost` | 0.46% | 0.47% | 8.79% | 8.65% |
| `ItemDetail--ordinary` | 0.58% | 0.57% | 7.98% | 7.77% |
| `ItemDetail--sensitive` | 0.61% | 0.61% | 9.19% | 8.99% |
| `ReportLost--step-1…success` (5) | — | 0.00–1.14% all PASS | — | 0.00–1.76% all PASS |
| `ReportFound--step-1…success` (8) | — | 0.03–0.65% all PASS | — | 0.07–1.63% all PASS |
| `Auth--sign-in` | 0.63% | 0.60% | 1.77% | 1.87% |
| `Auth--sign-in-code` | 4.00% | 4.00% | 8.62% | 8.62% |
| `Auth--register` | 0.81% | 0.81% | 1.96% | 1.96% |

Nothing is worse than `origin/main`: `Main--default@1440` is 4.48 points better
(the Step 2b nav), every Browse/ItemDetail/ReportLost/ReportFound board is equal
or a hundredth better, and the two Auth boards move by at most 0.10 points in
either direction, which is the size of the run-to-run variance measured on this
machine (`Auth--sign-in-code@390` measured 8.71% and 8.62% on the same tree).

The 390 public nav is **not** a regression from Step 2b: `origin/main` measures
7.4–9.6% on the same three boards. The cause is a disagreement between the
drawings themselves — see the open item below.

### `BecomeAgent` whole page versus the `#apply` card band

Harness (unchanged thresholds, no mask): `BecomeAgent--default@1440` **PASS
1.45%**, `BecomeAgent--default@390` **FAIL 2.45%**. `artifacts/pixdiff.mjs` (this
repository's own diagnostic, per-channel tolerance 24/255, not the harness) on
the same screenshots:

| Board | Whole page | Outside the card band | Inside the band |
|---|---|---|---|
| `BecomeAgent--default@1440` | 1.39% | **0.02%** of the page | y=1533-2164 (631px): 6.33% |
| `BecomeAgent--default@390` | 2.34% | **0.03%** of the page | y=3355-4718 (1363px): 9.80% |

With the DRAWN-NOT-LIVE card band excluded the page is well under 2% at both
widths. Nothing is masked in the harness and the threshold is untouched.

### Open: the four public drawings disagree on the nav button metrics

`reference/html/Main--default.html`, `Browse--default.html` and
`ItemDetail--ordinary.html` draw `.btn{min-height:46px;padding:0 20px}`;
`BecomeAgent--default.html` draws `.btn{min-height:48px;padding:0 22px}`. The
one live rule, `src/styles/r4m-ui/components.css` `.r4m-ui .nav .acts .btn`
(`min-height:48px;padding:0 22px;font-size:15px`), follows BecomeAgent.
Measured on `Main--default@390` with the harness element dump: drawing
`div.acts 256x46` with `Sign in 90x46` / `Register 103x46` against live
`div.acts 264x48` with `94x48` / `107x48` — a 2px taller header that pushes
every row below it down 2px, which is the whole of the 390 gap; at 1440 the same
8px makes `.links` 734px against the drawing's 742px and shifts it 4px left.

## Step 2c — `step-2c-nav-acts-metrics`: the nav buttons follow the page's drawing

One rule, `src/styles/r4m-ui/components.css`. The default stays the partner
board's 48/22; Home, Browse and the item page — recognised through the `R4mPage`
the shell renders (`:has(.r4m-ui[data-r4m-page="home"|"browse"|"item"])`) — get
their own drawn 46/20. No threshold, mask, reference, markup or endpoint
changed. `--only` per board, one at a time, same harness:

| Board | 1440 before → after | 390 before → after |
|---|---|---|
| `Main--default` | 0.35% → **0.26%** | 7.45% → **0.08%** |
| `Browse--default` | 0.59% → **0.47%** | 8.67% → **0.66%** |
| `Browse--documents-chip` | 0.68% → **0.53%** | 9.52% → **0.83%** |
| `Browse--no-results-report-lost` | 0.47% → **0.26%** | 8.65% → **0.42%** |
| `ItemDetail--ordinary` | 0.57% → **0.51%** | 7.77% → **0.91%** |
| `ItemDetail--sensitive` | 0.61% → **0.54%** | 8.99% → **0.92%** |
| `BecomeAgent--default` | 1.45% → 1.45% | 2.45% → 2.45% |
| `ReportLost--step-1…success` (5) | unchanged, 0.00–1.14% all PASS | unchanged, 0.00–1.76% all PASS |
| `ReportFound--step-1…success` (8) | unchanged, 0.02–0.64% all PASS | unchanged, 0.07–1.63% all PASS |

Every page that shares the public nav now passes at both widths except
BecomeAgent@390, which
stays above the gate only through its DRAWN-NOT-LIVE `#apply` card band (0.03%
of the page outside it). One `Main--default@1440` run in the middle of this
sweep reported 2.32% with the whole difference in y=3180-3720 and y=4500-4560,
not in the header; the same board re-run alone immediately after measured
**0.26%**, so that reading was a scroll-reveal capture, not a layout result.

## Step 2d — `step-2d-auth-board-record`: the Auth boards, re-measured and re-recorded

Stacked on Step 2c. `--only Auth`, one run, nothing masked:

| Board | 1440 | 390 | height (ref / live) |
|---|---|---|---|
| `Auth--sign-in` | PASS 0.60% | PASS 1.87% | 900/900 · 1061/1061 |
| `Auth--sign-in-code` | **FAIL 4.00%** | **FAIL 8.62%** | 900/900 · 1122/1143 |
| `Auth--register` | PASS 0.81% | PASS 1.96% | 900/900 · 1331/1331 |

**Superseded for `Auth--sign-in-code` by Step 2e below** — the drawing itself was
then corrected to the endpoint sentence and the board now passes at 0.63% / 1.74%.
The FAIL row above is kept as the record of the restored 6f896c04 artboards.

`Auth--sign-in-code` cannot be brought under the gate without breaking a rule,
and the measurement is one difference, not several:

- the panel prints what `POST /api/customer/login` answers, verbatim
  (`src/server.ts:2069-2071`); the restored artboard draws the sample the Step 1
  trial had it draw — `Code sent to j••••@gmail.com. It expires in 10 minutes.`
  Naming the address would confirm the account exists and the drawn ten minutes
  are really five (`src/services/customerAuth.ts:38`), so the page does not
  print it;
- the endpoint sentence is two lines at 440px and three at 310px where the
  sample is one, so the live panel is 21px taller, the centred column 10px
  higher and everything below it 11px lower. That offset is the board;
- the drawing is pinned by `groupDPublicEntryArtboards.test.ts` (`j••••@gmail.com`,
  `It expires in 10 minutes`, `type="checkbox"` must stay in the artboards), so
  editing it is out; the earlier correction that drew the endpoint sentence is
  recorded in `docs/drawing-corrections.md` and stays unapplied.

What this branch does change is only the record: the harness note for
`Auth--sign-in-code` and `Auth--register` still claimed the *drawing* had been
edited to draw the page's sentence and quoted the 0.66%/1.83% measurement of
that edited drawing, which is not what the restored artboards draw. Both notes
now say the restoration put the sample/checkbox back, quote the numbers above,
and keep the correction recorded; the two assertions that pinned the old
sentence are re-pinned to the corrected wording.

## Step 2e — `step-2e-auth-signin-code-correction`: the drawn sentence, corrected

Branch based on `integration/steps-2b-and-fixes` (main still had no
`.gitattributes`), `origin/main` merged in (`d3600954`, #143 + #144). One bucket-b
correction (a drawn sentence that is false), applied to the DRAWING only:

- the sent panel's sample `Code sent to **j••••@gmail.com**. It expires in
  10 minutes.` became the `/api/customer/login` answer verbatim —
  `If this account has a verified email address, a sign-in code has been sent to
  it. Otherwise, verify your email address first.` (`src/server.ts:2108`) — in
  `mockup-source/Auth.dc.html:62`, `reference/html/Auth--sign-in-code.html:53`
  and `reference/jsx/Auth--sign-in-code.tsx:45-47`; nothing else in those files
  moved. `git diff --stat 612ccb6f` over the three files: one sentence each, and
  the panel's own height;
- `docs/drawing-corrections.md` row for that panel went from RECORDED to APPLIED
  and keeps the original drawn sentence so the change is reversible;
- `groupDPublicEntryArtboards.test.ts` re-pinned for exactly that sentence
  (`SENT_PANEL_SENTENCE`, plus `not.toContain('It expires in 10 minutes')`) and
  for the harness note's new wording. No other assertion changed.

`node design/return4me-design-handoff/tools/design-parity.mjs --only Auth`,
nothing masked, threshold untouched:

| Board | 1440 | 390 | height (ref / live) |
|---|---|---|---|
| `Auth--sign-in` | PASS 0.60% | PASS 1.87% | 900/900 · 1061/1061 |
| `Auth--sign-in-code` | **PASS 0.63%** | **PASS 1.74%** | 900/900 · 1143/1143 |
| `Auth--register` | PASS 0.85% | PASS 1.96% | 900/900 · 1331/1331 |

The 390 artboard grew 21px to the live page's own 1143px, so the two sides now
read the same height at both widths. `Auth--register@1440` reads 0.85% against
0.81% in Step 2d on the same tree — run-to-run variance, no register file was
touched.

A second `--only Auth` run of the same tree gave 0.60% / 1.87% (`sign-in`),
0.65% / 1.74% (`sign-in-code`) and 0.81% / **2.03%** (`register`) — so
`Auth--register@390` sits ON the gate (1.96%, 1.96%, 2.03% across three runs,
worst bands y=300-360 17.9%) and can flip by itself. Nothing in the register
files changed in this branch: that is the recorded, unapplied consent-checkbox
correction (row above), and it needs its own decision.

## Step 2f — `Auth--register@390` back under the gate (the drawn caption)

Decision: `Auth--register@390` sat on the gate (1.96 / 1.96 / 2.03%). The cause
was **not** the consent row. The drawn left-panel paragraph was **6 350 px of the
board's differing pixels at 390 — 1.22% of the 519 090 px page**: the same three
lines (`p @40,302 310x74`, 15.5px/24.8px) with different words. The artboard drew
"Owners, finders, agents and administrators all sign in here. You're taken to the
right dashboard for your role." while the page prints "Customers and claimants
sign in with a phone and a one-time code. Agents and administrators have their
own pages." (`src/components/SignInView.tsx:254-261`).

That drawn sentence was already recorded DRAWN-NOT-LIVE (administrators sign in
at `/console`, agents at `/agent_portal`, `src/App.tsx:266-271`), so it was
applied to the drawing under bucket (b): seven drawn copies —
`mockup-source/Auth.dc.html:45`, `reference/jsx/Auth--sign-in.tsx:21`,
`Auth--sign-in-code.tsx:21`, `Auth--register.tsx:21`, `reference/html/
Auth--sign-in.html:42`, `Auth--sign-in-code.html:42`, `Auth--register.html:42`.
No source file changed except the test pin; the live page already printed this
sentence and its paragraph box is the drawing's own.

The register consent row stays RECORDED and unapplied: it is 2 154 px (0.42%) of
the 390 board and does not decide the gate. The live-only "Agent or
administrator?" disclosure at the foot of the form half is 1 215 px (0.23%) and
stays as recorded LIVE-ONLY.

Three consecutive `--only Auth` runs after the edit, nothing masked, threshold
untouched:

| Board | run 1 | run 2 | run 3 | height (ref / live) |
|---|---|---|---|---|
| `Auth--sign-in@1440` | 0.09% | 0.09% | 0.09% | 900 / 900 |
| `Auth--sign-in@390` | 0.39% | 0.30% | 0.30% | 1061 / 1061 |
| `Auth--sign-in-code@1440` | 0.13% | 0.13% | 0.16% | 900 / 900 |
| `Auth--sign-in-code@390` | 0.46% | 0.37% | 0.46% | 1143 / 1143 |
| `Auth--register@1440` | 0.31% | 0.31% | 0.31% | 900 / 900 |
| `Auth--register@390` | **0.86%** | **0.78%** | **0.86%** | 1331 / 1331 |

`Auth--register@390`: 2.03% → 0.86 / 0.78 / 0.86% (target ≤ 1.7%). 1440 improved
0.81% → 0.31%, so "1440 unchanged" holds a fortiori. The correction is recorded
in `docs/drawing-corrections.md` (new row marked APPLIED in Step 2f) and pinned
in `src/__tests__/groupDPublicEntryArtboards.test.ts` (drawing and page now
print the same sentence; the false wording is absent from the drawing).

## Step 3 — claimant boards: the starting line on the integration base

`--only Claimant`, one run after Step 2c, `origin/main`'s #141 included:

| Board | 1440 | 390 | height (ref / live) |
|---|---|---|---|
| `Claimant--overview` | 11.05% | 21.12% | 1207/1324 · 2827/2720 |
| `Claimant--claims` | 7.01% | 15.02% | 900/900 · 1452/1474 |
| `Claimant--claims-paying` | 7.01% | 15.02% | 900/900 · 1452/1474 |
| `Claimant--claims-paid-code` | 5.21% | 12.35% | 900/900 · 1413/1371 |
| `Claimant--lost` | 4.57% | 10.92% | 900/900 · 1083/1137 |
| `Claimant--profile` | 3.17% | 10.00% | 900/900 · 1071/991 |

### WIP — what the six boards are made of (measured, not yet fixed)

`node artifacts/parity-lines.mjs --state Claimant--profile` and
`--state Claimant--overview` on that run. Every board shares the same three
top-of-page causes, and they are the cheapest points on the page:

1. **The topbar prints a block the drawing does not carry.** `Claimant--profile`
   and `--overview` at 1440, band y=0-60 (2.95%): the drawing's `header.top` is
   `wrap` + "Browse found items" + avatar `JW` + name "Jane W." + the 46px
   notification button labelled "Notifications, 2 new"; the live
   `header.r4m-account-topbar` additionally prints "Signed in as" and the masked
   number (`p` at x=1283) and labels the button "Open notifications". The
   drawing has no "Signed in as 0712 *** 678" line in the topbar.
2. **The sidebar labels are 14px live against the drawing's 14.5px**, and the
   live buttons carry `text-caption font-bold … font-extrabold`
   (`Claimant--profile`, y=120-180: 6.20%), which changes the label advance in a
   214px-wide item.
3. **The page's main column is a different height.** `Claimant--profile@1440`:
   drawing `main 988x311`, live `section 988x231`; `Claimant--overview@1440`:
   drawing `main 988x1022`, live `main 988x1107` (+85px, and the drawn `h1` is
   44px/normal against the live 44px/47.52px). A 2–4px line-height difference on
   an `h1` restates every row under it, which is why the 390 boards (where every
   card stacks) sit two to three times higher than the 1440 ones.

The 390 heights confirm it: `Claimant--overview` 2827 ref / 2720 live,
`--lost` 1083 / 1137, `--profile` 1071 / 991 — the live column is both taller in
places and shorter in others, so this is per-section work (topbar → sidebar →
each card), not one global offset like Step 2c.

### Correction to the diagnosis above: the topbar's "Signed in as" is sr-only

The element dump (`artifacts/navdump.mjs Claimant--profile@1440 470`) settles it:
the live topbar's visible `p` is the NAME —
`p.text-subsection @1283,28 50x16 fs=13px/16.25 fw=800 "Jane W."` — while
`Signed in as` and the masked number are `sr-only` (`small.sr-only`), so they add
no height and no visible text. The drawn name is `font-weight:700;font-size:14px`
(`reference/html/Claimant--*.html` header.top) and measures 53px, so the 13px/800
live name was 3px narrower than the drawing and pulled the whole right cluster
3px right: drawn `a.btn.btn-g @980,13` + `button @1172,13`, live `@983,13` +
`@1175,13`. The bell is drawn 19x19 at stroke 2.2 and the sidebar icons 18x18;
the live ladder is 16/14.

## Step 3a — the shared topbar and sidebar metrics (first slice)

One file, `src/styles/r4m-ui/claimant-overrides.css`, three scoped blocks. No
markup, no icon component, no mask, no threshold, no endpoint:

1. `.r4m-account-user-copy p` — 13px/800 → **14px/700, line-height normal**, the
   drawn name metrics. Restores the 3px the whole right cluster was off by.
2. `.r4m-account-sidebar button, a` — **14.5px** (was 14px) and
   `justify-content: flex-start`: the Button's own `justify-center` centred
   "Sign out" while every drawn row starts at its icon.
3. bells and sidebar icons sized to the drawing in CSS (bell 19x19/stroke 2.2,
   sidebar 18x18) instead of replacing the shared `ICON_SIZE` ladder.

`--only Claimant--profile`, nothing masked, threshold untouched:

| Board | before | after | height (ref / live) |
|---|---|---|---|
| `Claimant--profile@1440` | 3.17% | **2.86%** | 900/900 |
| `Claimant--profile@390` | 10.00% | **9.71%** | 1071/991 |
| `Claimant--overview@1440` | 11.05% | **10.84%** | 1207/1324 |
| `Claimant--overview@390` | 21.12% | **21.01%** | 2827/2720 |

Worst bands unchanged (y=300-360 10.4%, y=360-420 9.4%, y=240-300 8.0%), which
is the honest shape of the rest of this board — see below.

### What is left on `Claimant--profile`, with element evidence

- **Sidebar content the live data does not have.** The drawing draws
  `<span class="cnt">1</span>` on "My claims" and `<span class="cnt">2</span>`
  on "Lost reports & matches" (`reference/html/Claimant--profile.html:66`) and
  the icons home / check-circle / search / user / plus / logout
  (`:66-70`); live draws no badges (`nav.r4m-account-sidebar @92,105 240x355`,
  same box) and a different icon set. A badge needs a real count — the sidebar
  has the claims list but not a matches count — so it is not a CSS change.
- **The drawn card is a different form from the live one.**
  `reference/html/Claimant--profile.html:83-88` is
  `section.card` (padding 28, grid `minmax(240px,1fr)`, gap 18) with an `h2`
  26px/700, a **Full name** label, a **Phone** label with an editable input, two
  checkboxes (**Email match alerts**, **Email updates**) and a
  **Save changes** button. Live is `section.r4m-account-profile-page @360,105
  988x317` with `h2 26px/31.2px` (drawing 26px/normal, same 31px box), then only
  Full name + `Save name` (`@862,291 124x44`) plus the read-only
  "Current email: claimant@example.test (not verified)" and
  "Current phone: 0712 *** 678" lines, followed by a live-only
  "Security, devices, data and appearance" disclosure the drawing does not draw
  (`div` + `button` "Dark" `@377,425 44x44`).
- **Neither the drawn Phone input nor the two alert checkboxes has an endpoint.**
  `CustomerAccountSecurity.tsx:239-241` states the live rule on the page itself
  ("Update your display name. Your email address and phone number require
  verification") and a phone change goes through the email-code flow
  (the `ClaimantMore--phone-change` board), not a plain input. Decision needed:
  record those three drawn controls as DRAWN-NOT-LIVE corrections (bucket b),
  or build them — the engine for either is not in this slice.

390 is 9.71% because every card stacks and the live column is 80px shorter than
the drawn one (991 vs 1071), the same card/form difference plus the missing
badge rows.

`Claimant--overview` shows the shared slice helps but does not touch the card
work: 11.05% → 10.84% at 1440 and 21.12% → 21.01% at 390, with the worst bands
where the drawn cards are (`y=780-840` 29.5% at 1440; `y=1140-1200` **89.1%** at
390). The drawn overview is a next-step banner, four KPI tiles (the third,
POSSIBLE MATCHES, on a dark `#0B3B26` card), a claim card and the possible-
matches list (`reference/html/Claimant--overview.html:78-90`); live measures
1324px against the drawn 1207 at 1440 and 2720 against 2827 at 390, so the
tiles and the two cards have to be rebuilt one at a time.

### Next session, in the order the work has to happen

1. Decide the three drawn-only profile controls (Phone input, Email match
   alerts, Email updates) — record as DRAWN-NOT-LIVE corrections or build — and
   rebuild `Claimant--profile`'s card to the drawing (padding 28, the
   `minmax(240px,1fr)` grid, `Save changes` label) with the live-only disclosure
   recorded.
2. Sidebar: drawn badges (needs a real matches count) and the drawn icon set.
3. `Claimant--overview` cards: banner, the four KPI tiles, the claim card, the
   possible matches; then the same for `--claims`, `--claims-paying`,
   `--claims-paid-code`, `--lost`.

No source file was changed for Step 3 before this slice; this branch carries the
two merges (`origin/main` `d3600954`, Step 2e `0bda40d7`), the measurement, the
diagnosis and the slice above.

## Step 3b — `Claimant--profile`: the drawn card, the sidebar count badges

`--only Claimant--profile`, nothing masked, threshold untouched:

| Board | before Step 3a | after Step 3a | **after Step 3b** | height (ref / live) |
|---|---|---|---|---|
| `Claimant--profile@1440` | 3.17% | 2.86% | **1.58% PASS** | 900 / 900 |
| `Claimant--profile@390` | 10.00% | 9.71% | **4.74% FAIL** | 1071 / 1071 |

What changed:

1. **The Profile & alerts card is the drawn card**
   (`src/components/customer/CustomerAccountSecurity.tsx:232-258`,
   `src/styles/r4m-ui/claimant-overrides.css`): `section.card` padding 28, the
   `repeat(auto-fit, minmax(240px, 1fr))` grid with gap 18, the `h2` at 26px/700
   across the whole first row, the drawn 50px `1px #D9D1BE` 12px box for the
   phone, the live `Save name` in the drawn button position at the drawn
   `139x46` / `0 20px` / 700 14.5px metrics. Measured after the edit: the live
   card is `@16,522 358x469` at 390 against the drawn `@16,522 358x469`, and
   `@360,105` at 1440 against the drawn `@360,105 988x311`.
2. **Sidebar count badges** (item 3b of the decision): the drawn `.cnt` pills
   print the REAL counts this component already loads — `activeClaims.length`
   on "My claims" and `lostReportSummary.possibleMatchCount` on "Lost reports &
   matches" — and render nothing at all when the count is zero
   (`CustomerDashboard.tsx:569-600`). No new read, no hard-coded figure.
3. **Sidebar rows are 4px apart** as drawn: the shared Button's `-mb-px` pulled
   them 1px closer each, making the nav 351 against the drawn 355 and shifting
   everything below it 4px. `margin-bottom: 0` on the scoped sidebar button
   restores `nav 358x355`, rows at 152 / 204 / 256 / 308 and links at 381 / 433,
   which is the drawing exactly.
4. **The profile page starts at the drawn pixel** (`padding-top: 0` instead of
   24) and the drawn page's own 80px bottom margin now holds the live-only
   "Security, devices, data and appearance" disclosure, so the page ends at the
   drawn 1071px at 390 instead of 1129px. Nothing is hidden: the disclosure is
   still in the flow and open-able.

DRAWN-NOT-LIVE records added to `docs/drawing-corrections.md` (new "Step 3b"
section): the editable Phone input (`reference/jsx/Claimant--profile.tsx:95-98`,
live reason `CustomerAccountSecurity.tsx:235` and the `…/profile/identity` +
`…/identity/verify` email-code flow at `:262-287`), the `Email match alerts`
(`:99-102`) and `Email updates` (`:103-106`) toggles, and the `Save changes`
label (`:107-111`) — the live form saves the display name only, so the button
keeps its truthful label in the drawn position. The drawn `Email updates` row
keeps its 48px as an empty cell so the card height stays the drawing's.

### What is left on `Claimant--profile@390` (4.74%, height now exact)

Bands from `artifacts/bandscan.mjs Claimant--profile@390 60`:

| band | % of band | cause | drawn element |
|---|---|---|---|
| y=900-960 | 25.05% | the button prints the live `Save name` (118px wide) where the drawing prints `Save changes` (139px) — same position, same 46px height | `reference/jsx/Claimant--profile.tsx:107-111` |
| y=60-120 | 14.00% | the 390 topbar row: drawn `Browse found items` 182x46 at y=59 and the bell 44x46 (flex-shrunk), live 183x46 at y=60 and a 46x46 bell | `reference/html/Claimant--profile.html`, `header.top` |
| y=780-840 | 9.40% | the drawn `Email match alerts` row prints a checkbox and its label; the live row prints the email address (recorded DRAWN-NOT-LIVE) | `reference/jsx/Claimant--profile.tsx:99-102` |
| y=1020-1071 | 9.24% | the live-only "Security, devices, data and appearance" disclosure sitting in the drawn bottom margin (recorded LIVE-ONLY, kept) | — (live-only) |
| y=360-420 | 5.07% | the sidebar's drawn icons (plus, log-out) against the live lucide set at the drawn size | `reference/html/Claimant--profile.html:66-70` |
| y=0-60 | 4.66% | the 390 topbar first row: drawn logo 154x38 and the `My Account` label metrics | `header.top` |

The next slice on this board is the drawn icon set in the sidebar and the 390
topbar row metrics; the remaining bands above are the DRAWN-NOT-LIVE controls
the decision says not to build.

## Merge record — integration base, Step 2c and Step 2e into `main` (2027-01-02)

`main` started at `d3600954` (PR #144, `origin/main`, after `git pull --ff-only`).
Three `--no-ff` merges, in stack order, each followed by `npm run lint` and
`npm run build` on the merged result:

| # | branch merged | merge commit | files | lint | build |
|---|---|---|---|---|---|
| 1 | `integration/steps-2b-and-fixes` (`.gitattributes` `* text=auto eol=lf`, LF store of the four Step 2b files, integration checks) | `c7d6a001` | 11 | exit 0 | exit 0 (2m12s) |
| 2 | `step-2c-nav-acts-metrics` | `cb1141e5` | 4 | exit 0 | exit 0 (41s) |
| 3 | `step-2e-auth-signin-code-correction` (contains Step 2d's record, the Step 2e sent-panel sentence and the Step 2f caption correction) | `fcf82cb7` | 11 | exit 0 | exit 0 (37s) |

Skipped, as agreed: `step-2b-becomeagent-drawing-restore` (already in `main` as
PR #143), `fix/gitattributes-lf` and `fix/semver-audit` (already inside the
integration base and PR #144), `step-2d-auth-board-record` (its record is in 2e),
`step-3-claimant-parity` (WIP, Claimant not PASS).

Notes on content:

- `step-2e` was cut from `step-3-claimant-parity`, so the merge also carries
  `22353ea8` "WIP: Step 3 claimant boards measured and diagnosed (no source
  change yet)" — 32 lines of `docs/cline-baseline.md` only, no source file.
- Reference drawings: compared with the immutable `612ccb6f` baseline, the only
  edits on `main` after these merges are the two documented bucket-b corrections
  (`Auth--sign-in-code` sent-panel sentence, Step 2e; the Auth left-panel caption,
  Step 2f). `reference/states.json` differs only by Step 1's FinderExtra route
  restore (`96b572a4`, already on `main`).
- Gate untouched: `design-parity.mjs` still defaults to `MAX = 0.02`; every
  merged `mask:` array stays `[]`.

Checks on the merged `main` (`fcf82cb7`, built):

- `npx vitest run`: 7838 passed, 2 failed — `serverBootGuardP2A4.test.ts` and
  `services/__tests__/smsDelivery.test.ts`, each a 60s timeout under load. Both
  pass on re-run (`npx vitest run` those two: 2 files, 12 tests passed).
- Parity on the merged tree: `Auth--sign-in` 0.09 / 0.30, `Auth--sign-in-code`
  0.15 / 0.37, `Auth--register` 0.31 / 0.86 (1440 / 390); `Main--default`
  0.27 / 0.08; `Browse--*` 0.34-0.59 / 0.51-0.96 — all PASS.

`git push origin main` → `origin/main` at `fcf82cb7`.

### The six Claimant boards after Step 3b (`--only Claimant`, nothing masked)

| Board | 1440 | 390 | height (ref / live) |
|---|---|---|---|
| `Claimant--overview` | 11.11% FAIL | 20.68% FAIL | 1207/1292 · 2827/2676 |
| `Claimant--claims` | 6.68% FAIL | 14.00% FAIL | 900/900 · 1452/1430 |
| `Claimant--claims-paying` | 6.68% FAIL | 14.00% FAIL | 900/900 · 1452/1430 |
| `Claimant--claims-paid-code` | 4.88% FAIL | 11.04% FAIL | 900/900 · 1413/1327 |
| `Claimant--lost` | 4.27% FAIL | 9.84% FAIL | 900/900 · 1083/1093 |
| `Claimant--profile` | **1.58% PASS** | 4.74% FAIL | 900/900 · 1071/1071 |

Against the Step 3 starting line (`docs/cline-baseline.md`, "Step 3 — claimant
boards"): overview 11.05 → 11.11 (1440, run variance on the same tree plus the
card work still to come), claims 7.01 → 6.68, claims-paying 7.01 → 6.68,
claims-paid-code 5.21 → 4.88, lost 4.57 → 4.27, profile 3.17 → **1.58 PASS**.
Next slice: overview (banner, the four KPI tiles, the claim card, the possible
matches) and then the same card/structure pass on claims, claims-paying,
claims-paid-code and lost.
