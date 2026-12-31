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
