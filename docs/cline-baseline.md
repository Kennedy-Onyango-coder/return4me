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
