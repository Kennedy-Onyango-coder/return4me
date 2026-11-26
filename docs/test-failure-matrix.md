# Full-suite failure matrix (Gate 4)

## GitHub Actions baseline — 2026-11-26 (run 45802095623)

Run: https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/45802095623
Branch: `fix/test-baseline-english-and-windows`
Tested head: `dfcd0e3f3e9db082de38b732c505c5e2ab9c45e9` (PR merge checkout
`a7d814c3fb8480f38333af456b27f4153e179df3`).

- **359 test files:** 324 passed, 35 failed.
- **6,835 tests:** 6,688 passed, 138 failed, 9 skipped.
- `npm ci`: passed.
- `npm run lint` (`tsc --noEmit`): passed.
- `npm test`: failed.
- Build and secret-scan steps were skipped because the test step failed.

The 35 failing files reported by Vitest were:

```
src/__tests__/adminConsoleUx15CDE.test.ts
src/__tests__/adminConsoleUx15Closure.test.ts
src/__tests__/adminConsoleUx15F.test.ts
src/__tests__/adminTwoFactorEnrollmentUx.test.ts
src/__tests__/agentEmailActivationFrontendN4.test.ts
src/__tests__/agentHubComprehensionBatch4B1.test.ts
src/__tests__/agentHubExtractionBatch4.test.ts
src/__tests__/agentHubModernizationBatch4B3.test.ts
src/__tests__/agentHubReliabilityBatch3.test.ts
src/__tests__/agentRegistrationUx12.test.ts
src/__tests__/agentSignInUx11.test.ts
src/__tests__/becomeAgentUx10.test.ts
src/__tests__/categoryPropagationHttp.test.ts
src/__tests__/claimRouteLimiterCoverage.test.ts
src/__tests__/countyAwareSearchAndSurfacing.test.ts
src/__tests__/countySelectorExactPlace.test.ts
src/__tests__/customerAuthUx07.test.ts
src/__tests__/customerDashboardUx09.test.ts
src/__tests__/customerEmailActivationFrontendN3.test.ts
src/__tests__/emailOtpFinalReview.test.ts
src/__tests__/homepageCtaJourneyBatch5.test.ts
src/__tests__/homepageUx03Hierarchy.test.ts
src/__tests__/ownerDashboardWorkspaces.test.ts
src/__tests__/ownerPickupDetailsState.test.ts
src/__tests__/phase16ProductRemediation.test.ts
src/__tests__/publicClueStyleConfig.test.ts
src/__tests__/publicHelpBatch13.test.ts
src/__tests__/publicItemDetailUx06.test.ts
src/__tests__/publicNavigation.test.ts
src/__tests__/seoPageIntegrationP2.test.ts
src/db/__tests__/batch3AssignmentHistorySchema.test.ts
src/services/__tests__/logMasking.test.ts
src/services/__tests__/publicRecognition.test.ts
src/services/__tests__/socialPostContent.test.ts
src/utils/__tests__/designSystemTokens.test.ts
```

Initial classification from assertion output:
- **Localization/API drift:** multiple UI tests still require Swahili strings, bilingual dictionaries, `lang` props, and legacy component/hook shapes. These expectations must be reconciled with the approved English-only interface and current extracted modules; preserve meaningful accessibility, validation, security, and interaction assertions.
- **Confirmed source defect:** Telegram description sanitization was HTML-escaped twice. The formatter now uses one sanitization/escaping pass.
- **Privacy policy correction:** public names now expose at most two masked name parts; later parts are omitted to avoid disclosing name length. The `public_clue_style='none'` contract suppresses all identity clues.
- **Test-boundary corrections:** webhook log and assignment DDL tests used fixed source slices / incorrect delimiters; these are being made structure-aware.
- **Remaining investigation:** the SEO HTTP test observed 404 for a route expected to be registered; verify the actual mounted route and test environment before changing the route or weakening the integration assertion.

Follow-up changes pushed after this run (not yet verified by a new CI run):
- `src/services/publicRecognition.ts`: cap published masked name parts at two.
- `src/services/socialPostContent.ts`: remove Telegram description double escaping.
- Associated recognition/social tests updated to the approved masking/escaping policy.
- Webhook log test inspects the allow-listed payload object rather than a fixed 1,500-character slice.
- Assignment-history schema test now bounds runtime DDL extraction at its template-literal delimiter.
- Design-system prose assertions normalize whitespace.
- Public navigation and `public_clue_style='none'` tests aligned with English-only / strict no-identity-clue policies.

**Acceptance state:** implementation follow-up is in progress. No post-fix CI result is recorded here. No merge, independent acceptance, or production release is authorized by this record.


## Current Windows full-suite follow-up — 2026-11-26

The latest user-run Windows full-suite result on `fix/test-baseline-english-and-windows`
was:

- **359 test files:** 319 passed, 40 failed.
- **6,836 tests:** 6,673 passed, 163 failed.
- **Duration:** 794.30 seconds.
- A worker also timed out while running
  `src/__tests__/refundFinalizeConcurrencyGuard.test.ts`.

This is a newer run and a different test inventory from the historical Gate 4
286-file / 36-failure result below. The two runs must not be combined or treated
as the same baseline.

### Follow-up implementation committed

The following source/test corrections have been made on this branch after the
Windows run. They are implementation changes only; **none is marked test-passed
until the corresponding tests are rerun on the updated commit**.

- Tightened public recognition masking: every name part is masked; national-ID
  clues preserve at most the first two characters; passport, driving-licence and
  generic clues preserve at most the first character; card clues retain the
  PCI-style last-four format; `none` still suppresses the clue.
- Corrected the claim-status privacy tripwire to inspect the serialized response
  DTO, not the private `owner_phone` read used internally for ownership proof.
  The test now also pins customer authentication before the dedicated poll limiter.
- Aligned polling tripwires with the actual English throttle-message function
  and the current authenticated route middleware order.
- Aligned claim-status and verification-profile tests with the English-only UI.
- Pointed typography/radius/spacing prose assertions at
  `docs/design-system.md`, the document that owns those explanations, while
  retaining CSS-token assertions against `src/index.css`.
- Removed duplicate local focus-ring suppression from the shared `Tabs`
  primitive so it relies on the global keyboard-focus rule.
- Replaced the refund-log test's fixed 2,000-character slice with a method-bounded
  inspection, and removed forbidden browser-storage API names from provisioning
  client commentary.

### Verification status and remaining work

- The earlier targeted result (78 tests across four files, plus lint and build)
  was recorded **before** these follow-up commits and is not evidence for the
  updated source.
- No post-change local Windows test result or GitHub Actions run has yet been
  recorded for this commit.
- The supplied failure excerpts identify additional copy/localization,
  UI-contract, escaping, and worker-timeout failures. The complete 40-file
  failure-header list has not been reconstructed from the excerpts, so those
  failures remain open rather than being presumed stale or harmless.
- Next acceptance step: pull this branch, run the targeted suites covering the
  changed files, then rerun the full suite and record the exact remaining
  failing-file list before making further changes.


This is the per-file categorisation of the **historical full-suite run** recorded in
[`payment-launch-readiness.md`](payment-launch-readiness.md): 286 files,
**250 passed / 36 failed**, 5,480 tests, **5,310 passed / 170 failed**, exit 1.

## How the numbers were produced

- Counts are **measured**, not derived from the aggregate: every `FAIL` block in
  `r4m-review-logs/b4-full.log` was parsed and grouped by file
  (`g4-perfile.txt`, `g4-fail-titles.txt`). The 36 per-file counts sum to exactly
  **170**, and the 170 parsed error lines sum to exactly **170** — so no count below
  is an inference from the totals.
- Category is assigned from the assertion text of each failure
  (`g4-fail-errors.txt`). It is an interpretation of evidence, not a separate test
  run.
- The run was captured on the Batch 4 working tree recorded as commit `786525e`
  (`b4-head.txt`). The ledger already notes that the run predates two console-copy
  edits in that batch and that the affected components were re-tested afterwards.
- **It has not been re-run at HEAD.** HEAD is `d3e1660`; nothing below claims a
  post-G2 full-suite result.

## Categories

| Code | Category | What the assertion shows |
| --- | --- | --- |
| `COPY` | Bilingual / localization copy drift | Source is expected to contain a `t('en','sw')`, `en ? … : …` or `lang`-selected string that is absent. |
| `MASK` | Public-recognition masking policy | The masked output differs from the expected policy (e.g. `'Kennedy O******'` vs `'K****** O******'`). |
| `CONTRACT` | Component contract / export shape | A prop, export, default export or type is expected and missing. |
| `WINDOW` | Stale source-slice assertion | The test slices a fixed number of characters from a function start; the slice no longer contains the statement it asserts. |
| `UI-STATE` | UI state / markup assertion | A state string, badge text or bounded-loading rule is asserted. |
| `ESCAPE` | Content escaping | Rendered HTML must escape a value (`&lt;a href=`). |
| `ROUTE` | Route / rate-limit copy | A route's export shape or the user-visible 429 branch is asserted. |

## Matrix

| # | Test file | Fail | Category | Reproduced at baseline? | Touches changed money/admin code? | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `src/__tests__/adminConsoleUx15Closure.test.ts` | 2 | COPY | **Yes** — `12a3c20` worktree, same 2 failures | No — reads `DisputeClaimantPanel` copy; admin *console* only, not money path | Open, baseline-attributed | `expected 'function DisputeClaimantPanel({…' to contain 'aria-label={en ? 'View…` |
| 2 | `src/__tests__/adminConsoleUx15F.test.ts` | 2 | COPY | **Yes** — same 2 | No — agent-warning copy | Open, baseline-attributed | `expected 'open={agentWarnPrompt !== null}…' to contain 'title={lang === 'en' ?…` |
| 3 | `src/__tests__/adminLostReportsUi.test.ts` | 3 | COPY | **Yes** — same 3 | No — lost-reports admin copy / county labels | Open, baseline-attributed | `expected 'import React, { useCallback…' to contain …`, `'All Counties'` |
| 4 | `src/__tests__/adminTwoFactorEnrollmentUx.test.ts` | 13 | COPY | **Yes** — same 13 | **Admin code, but not the payment path** — 2FA enrollment copy/QR/recovery strings | Open, baseline-attributed | `to contain 'en ? 'Enable 2FA' : …'`, `to match /Kunakili hakupatikani/` |
| 5 | `src/__tests__/phase16ProductRemediation.test.ts` | 2 | COPY | **Yes** — same 2 | No — "Track My Claim" / signed-out copy | Open, baseline-attributed | `to contain 'Kufuatilia claim…'`, `'Hujaingia.'` |
| 6 | `src/components/admin/claims/__tests__/claimsPresentation.test.ts` | 1 | COPY | Not re-run at baseline. Documented as pre-existing by the string-absence check in the completion ledger (`HEAD=0`, `WORK=0`); its sources are unchanged by this ladder | No — claim presentation label | Open, **documented** pre-existing (not test-reproduced here) | `expected 'Unknown — historical snapshot unavailable…' to contain 'Haijulikani'` |
| 7 | `src/__tests__/agentEmailActivationFrontendN4.test.ts` | 3 | COPY | Not established | No — reads `AgentRegistrationView.tsx` (unchanged) | Open, origin unclassified | `to contain 'const t = (en: string,…'`, `expected ['agentEmailHelp:'] to have a length of 2 but got 1` |
| 8 | `src/__tests__/agentHubComprehensionBatch4B1.test.ts` | 3 | COPY | Not established | No | Open, origin unclassified | `to contain 'label: lang === 'en' ?…`; `'agentPendingPaymentNote:` absent` |
| 9 | `src/__tests__/agentHubExtractionBatch4.test.ts` | 6 | CONTRACT + COPY | Not established | No | Open, origin unclassified | `AgentHubProps is … to include 'lang'`; `expected 'No Claim Information' to be 'Hakuna Taarifa ya Dai'` |
| 10 | `src/__tests__/agentHubModernizationBatch4B3.test.ts` | 2 | CONTRACT + COPY | Not established | No | Open, origin unclassified | `expected 1 to be 2`; `expected 'import React from 'react';…' to contain …` |
| 11 | `src/__tests__/agentHubReliabilityBatch3.test.ts` | 4 | COPY | Not established | No | Open, origin unclassified | `missing operational sink: setOperationError(lang === 'en' ?…`; badge label mismatch |
| 12 | `src/__tests__/agentRegistrationUx12.test.ts` | 10 | COPY | Not established | No | Open, origin unclassified | `to contain 'tr('Continue',…`; `expected 0 to be greater than 0` (live guards) |
| 13 | `src/__tests__/agentSignInUx11.test.ts` | 12 | COPY | Not established | No | Open, origin unclassified | Bilingual sign-in strings absent (`t(…)`/`en ? …` forms) |
| 14 | `src/__tests__/becomeAgentUx10.test.ts` | 13 | COPY | Not established | No | Open, origin unclassified | Bilingual onboarding strings absent |
| 15 | `src/__tests__/categoryPropagationHttp.test.ts` | 1 | ROUTE | Not established | No — `AgentView` default export shape | Open, origin unclassified | `expected 'import React, { useState…' to match /export default function …/` |
| 16 | `src/__tests__/claimStatusPollingRateLimit.test.ts` | 1 | ROUTE | Not established | No — reads `src/routes/claimPayments.ts` (unchanged) | Open, origin unclassified | `a 429 branch must surface a user-visible message` |
| 17 | `src/__tests__/claimStatusVocabulary.test.ts` | 3 | COPY | Not established. Reads `server.ts`/`db/*` (changed by this ladder), but the asserted labels are **untouched** (`0` diff hits) and live in `src/components/claimStatus.ts` (unchanged) | Reads changed files; asserted behaviour is unrelated to the snapshot work | Open, origin unclassified | `expected 'Awaiting Payout Release' to be 'Inasubiri Malipo Kutolewa'` |
| 18 | `src/__tests__/countyAwareSearchAndSurfacing.test.ts` | 1 | COPY | Not established | No | Open, origin unclassified | `to match /aria-label=\{lang === 'en' …/` |
| 19 | `src/__tests__/countySelectorExactPlace.test.ts` | 3 | COPY | Not established | No | Open, origin unclassified | `to contain 'locLabel: 'Mahali…`; `label={t('Exact…` |
| 20 | `src/__tests__/customerAuthUx07.test.ts` | 6 | COPY | Not established | No | Open, origin unclassified | `to contain 'hint={t('We emailed the…`; `account gate: expected 0 to be greater than 0` |
| 21 | `src/__tests__/customerDashboardUx09.test.ts` | 13 | COPY | Not established | No | Open, origin unclassified | `expected 'const CLAIM_STEPS: { en: string }[] =…' to contain '{ en: 'Confirm', sw:…` |
| 22 | `src/__tests__/customerEmailActivationFrontendN3.test.ts` | 2 | COPY | Not established | No | Open, origin unclassified | `to contain 'const t = (en: string,…'`, `'label={t('` |
| 23 | `src/__tests__/emailOtpFinalReview.test.ts` | 3 | COPY | Not established | No | Open, origin unclassified | `to contain 'barua pepe…'`, `'Hauthibitishi umiliki wa…'`, `'Nambari ya Simu…'` |
| 24 | `src/__tests__/lostReportWizardUx04.test.ts` | 17 | COPY + UI-STATE | Not established | No | Open, origin unclassified | `missing copy: What did you lose?`; `expected 5 to be 3` (submit actions); `to contain 't('Submit lost…` |
| 25 | `src/__tests__/ownerDashboardWorkspaces.test.ts` | 1 | COPY | Not established | No | Open, origin unclassified | `to contain 't('Active claims',…` |
| 26 | `src/__tests__/ownerPickupDetailsState.test.ts` | 1 | UI-STATE | Not established | No | Open, origin unclassified | `no unbounded "Fetching..."` assertion fails to match |
| 27 | `src/__tests__/publicClueStyleConfig.test.ts` | 2 | MASK | Not established | No — masking module unchanged | Open, origin unclassified | `expected null to be 'K****** O******'`; `expected '•••• 5678' to be '12******'` |
| 28 | `src/__tests__/publicHelpBatch13.test.ts` | 4 | COPY | Not established | No — mentions `payments.ts` only in comments; reads view copy | Open, origin unclassified | `to contain 't('Your one-time code…`; `expected 0 to be greater than or equal to 30` |
| 29 | `src/__tests__/publicItemDetailUx06.test.ts` | 15 | COPY | Not established | No | Open, origin unclassified | `missing Swahili copy: Bidhaa haipatikani`; `expected 1 to be greater than or equal to 24` |
| 30 | `src/__tests__/publicNavigation.test.ts` | 2 | COPY | Not established | No | Open, origin unclassified | `to match /signin: \{ en: '[^']+',…`; `expected 1 to be greater than or equal to 2` |
| 31 | `src/components/customer/__tests__/lostReportUxBoundary.test.ts` | 2 | COPY | Not established | No | Open, origin unclassified | `to contain 't('Report something…`; `'t('recorded',…` |
| 32 | `src/config/__tests__/verificationProfiles.test.ts` | 1 | CONTRACT | Not established | No — profile config, not payments | Open, origin unclassified | `TypeError: Cannot read properties of undefined (reading 'verify')` |
| 33 | `src/services/__tests__/logMasking.test.ts` | 1 | WINDOW | **Yes, by source invariance** — the test file is unchanged and its assertion slice covers the refund function, no hunk of which was touched by `6857bc3..HEAD` (hunks at 9/112/122/921 only) | **Reads `payments.ts` and `server.ts`**, but not the changed regions | Open, pre-existing with source-level proof; **masking itself is present** | `refund disbursement log statement not found`; the 2,000-char slice ends before the statement's closing `);` (log sits 1,921 chars in, statement spans past 2,000) |
| 34 | `src/services/__tests__/publicRecognition.test.ts` | 13 | MASK | Not established | No — `publicRecognition.ts` unchanged | Open, origin unclassified | `expected 'Kennedy O******' to be 'K****** O******'`; `expected '********' to be 'A*******'` |
| 35 | `src/services/__tests__/socialPostContent.test.ts` | 1 | ESCAPE | Not established | No | Open, origin unclassified | `expected '<b>RETURN4ME — FOUND ITEM</b>…' to contain '&lt;a href='` |
| 36 | `src/utils/__tests__/publicRouteAddressability.test.ts` | 1 | COPY | Not established | No | Open, origin unclassified | `expected 'import React, { useState…' to match …` (route/console copy) |

## Totals

| Category | Files | Failures |
| --- | --- | --- |
| `COPY` (bilingual/localization drift) | 25 | 124 |
| `COPY` + `UI-STATE` | 1 | 17 |
| `CONTRACT` + `COPY` | 2 | 8 |
| `MASK` | 2 | 15 |
| `ROUTE` | 2 | 2 |
| `UI-STATE` | 1 | 1 |
| `CONTRACT` | 1 | 1 |
| `WINDOW` | 1 | 1 |
| `ESCAPE` | 1 | 1 |
| **Total** | **36** | **170** |

The two large clusters are the same class the ledger already described: a test
expects the bilingual (`t('en','sw')`, `en ? … : …`, `lang`-selected) form of a
string and the shipped source has a single-language or differently-worded form
(149 failures across 28 files, of which 8 failures in two files also assert
component contracts), and public-recognition masking where the shipped mask no
longer matches the policy the test pins (15 failures across 2 files).

## Scope and limits of the baseline attribution

**What is actually established.**

- **5 files / 22 failures are baseline-attributed with a measured comparison.**
  `adminConsoleUx15Closure` (2), `adminConsoleUx15F` (2), `adminLostReportsUi` (3),
  `adminTwoFactorEnrollmentUx` (13) and `phase16ProductRemediation` (2) were run in
  an eight-file set **at `12a3c20` and at HEAD**, and both runs reported the same
  file list and the same total: `22 failed | 182 passed (204)` with
  `5 failed | 3 passed (8)` files
  (`g2-worktree-8files-summary.txt`, `g2-final-state.txt`). The per-file counts above
  are independently consistent with that total (2+2+3+13+2 = 22).
- **1 file is documented as pre-existing by static evidence.**
  `claimsPresentation` — the expected strings are absent from both HEAD and the
  working tree (`HEAD=0`, `WORK=0` in the completion ledger) and the Programme 1
  diff removes no matching line. That is string-level evidence, **not** a test run
  at baseline.
- **1 file is pre-existing by source invariance.** `logMasking` — the test file is
  unchanged and the only hunk of `payments.ts` this ladder touched are at lines
  9/112/122/921; the refund function the assertion slices (and its masking call,
  `maskPhoneForLog(t.account)`) is byte-identical. The failure is the test's fixed
  2,000-character window, not a masking regression.
- **No failing suite exercises the changed money path.** None of the 36 files imports
  `services/payments`, `config/settlementAuthorizationSnapshot`,
  `config/walletRouting`, `config/settlementApprovalDisplay` or `payoutOutcomes`
  (grep across all 36; `publicHelpBatch13` mentions `payments.ts` only in comments).
  Two suites read changed files at all, and both are addressed above.

**What is NOT established.**

- **30 files / 147 failures have no baseline evidence.** They are marked "origin
  unclassified". An untouched test file is *not* proof that its failure predates
  this work; it only means the failure was not caused by a change to that file.
- **The full suite was never run at HEAD.** It was also never run at the baseline
  commit. Only eight files have been compared across the two trees.
- Category assignment is an interpretation of assertion text, not a second
  execution. Two files (`agentHubExtractionBatch4`,
  `agentHubModernizationBatch4B3`) mix contract and copy assertions, and
  `lostReportWizardUx04` mixes copy and state assertions.

**Missing evidence, stated exactly.**

1. A full-suite result at `12a3c20` (baseline) — never captured.
2. A full-suite result at `d3e1660` (HEAD) — never captured.
3. Per-file baseline results for the 30 unclassified files.
4. A complete test-file → source-file import graph; only `readFileSync` targets and
   money-path imports were inspected.

**How to close it** (a separate, explicitly authorised task): create a worktree at
`12a3c20` with a usable `node_modules`, run the 30 unclassified files there, run the
same 30 at HEAD, and record both exit codes and both per-file counts. Do not infer
the result from this document.

## What this audit did not do

- No failure was fixed, skipped, re-pinned or silenced.
- No UI, 2FA, modal, photo-remediation or recognition test was touched.
- No payment, payout, wallet or settlement code was changed.
- No full-suite run was started merely to reproduce a number already recorded.

## Post-G2 targeted results (for contrast only)

These are the runs that *were* performed after the G2 changes, and they are not a
full-suite substitute:

| Run | Result | Exit |
| --- | --- | --- |
| `g2-tests4` — G2 suites plus guards (10 files) | 184/184 tests passed | 0 |
| `g2-tests5` — settlement/payout guards (7 files) | 118/118 tests passed, 0 `FAIL` lines | 0 |
| `g2-worktree-8files` at baseline `12a3c20` and at HEAD | 22 failed / 182 passed (204), same 5 files both times | 1 |
| `tsc --noEmit` | no diagnostics | 0 |

The 22 failures in the third row are the baseline-attributed cluster above; they are
**not** a regression and they remain open.


## Follow-up repair batch — 2026-11-26

Changes pushed after the first baseline and before the next full CI result:

- English-only UI cleanup:
  - `HomeView.tsx`: removed the fixed `lang='en'` switch and Swahili carousel/CTA/status branches; preserved the English labels and accessible slide names.
  - `PublicItemView.tsx`: removed its translation helper and stopped rendering `name_sw`; the stored `name_sw` field/data is untouched.
  - `LocationFirstField.tsx`: changed `actionLabel` and `explanation` from bilingual tuples to English strings; updated Finder, lost-report and agent-registration callers and the component contract test.
  - `AdminView.tsx`: removed Swahili category-form action labels.
  - `AgentView.tsx`: removed remaining Swahili location/email prompts and agent-form validation messages.
- English-only regression assertions updated for customer auth/activation, public Help, public item detail, homepage navigation/carousel, owner claim journey, Agent Hub and registration/sign-in surfaces.
- `phase16ProductRemediation`, workspace and pickup-details tests now assert current English-only component contracts.
- The privacy and claim-flow assertions remain in place; no payment, provider, payout, or claim lifecycle behaviour was changed in this batch.

Verification history:
- Run `45807112047` (branch head before the latest regex fixes) failed at typecheck because three newly edited tests contained incorrectly escaped regex literals, and the public-item privacy fixture was scoped inside a different test suite.
- Those syntax/fixture issues were corrected in subsequent commits. They have **not yet been verified by a new completed CI run**.
- Latest known branch head at the time of this note: `0f1103f060ece4f8a630768f182cbfae3a7ef95f`.

**Acceptance state:** source and test repair is still in progress. Full-suite, build and secret-scan results remain pending. Draft PR #12 remains unmerged. No independent acceptance or production release is recorded.


## Full-suite repair checkpoint — GitHub run 45809894989

Tested branch head: `19fc8959b5cafeb9c803cda6c5511881a0ee6a21`.

- `npm ci`: passed.
- `npm run lint` / TypeScript: passed.
- `npm test`: **345/359 files passed; 14 files failed**.
- **6,787 passed, 31 failed, 10 skipped** (6,828 total).
- Build and secret scan were not reached because the test step failed.

The 14 remaining files at that checkpoint were:
`adminTwoFactorEnrollmentUx`, `agentRegistrationUx12`, `agentSignInUx11`,
`becomeAgentUx10`, `categoryPropagationHttp`, `claimRouteLimiterCoverage`,
`countySelectorExactPlace`, `customerDashboardUx09`, `emailOtpFinalReview`,
`homepageBrowseDiscoveryBatch4`, `homepageUx03Hierarchy`,
`phase16ProductRemediation`, `publicExperience`, and
`publicItemDetailUx06`.

Repairs pushed after that checkpoint (pending a fresh full CI run):
- Reconciled the remaining tests with English-only labels, current extracted route modules, and the current multiline AgentView prop signature.
- Removed the remaining visible Swahili category-management labels and the Name (Swahili) editor from AdminView. The legacy `name_sw` column and stored values remain untouched; existing values are still carried through edit state/payload rather than being migrated or deleted.
- Corrected the public item test's DTO field matcher to support optional chaining and aligned date/action/loading-label assertions with the English-only component.
- Updated homepage retry/back-link, customer claim-stage, agent registration/sign-in, county selector and email OTP assertions to the actual current source contracts.
- Fixed the public item privacy test fixture scope and the newly added regex matchers.

**Next verification:** run the complete workflow again against the latest branch head. The current 14-file checkpoint is not an acceptance result for the follow-up changes. Build, secret scanning, independent acceptance and production readiness remain pending.


## Full-suite checkpoint — GitHub run 45812605757

Tested branch head: `b3bd69033c0421f5641e5a2157b9e25246877d98`.

- Dependency installation: passed.
- `npm run lint` / TypeScript: passed.
- `npm test`: **349/359 files passed; 10 files failed**.
- **6,777 passed, 14 failed, 10 skipped** (6,801 total).
- The failures were concentrated in stale English-only/source-contract assertions and mismatched UX guide assertions; the stranded-agent assignment-history test was no longer failing in this run.
- Build and secret scanning were skipped because the test step failed.

## Follow-up repair — current work

- Keep the admin category editor English-only while preserving the legacy `name_sw` database value internally on edit; allow new categories to use an empty legacy value instead of requiring a Swahili UI field.
- Update stale source-level test contracts to the current English-only labels and current component signatures.
- Correct the AgentView and public-item accessibility regex matchers so they test the actual JSX markup.
- Align the owner claim guide count with its five actual lifecycle stages and verify the semantic colour token against the CSS theme variable.
- No payment, provider, payout, claim lifecycle, assignment eligibility or security policy is being weakened or changed by these test-contract updates.

**Verification state:** these edits are pending a new full GitHub Actions run. Build, secret scanning, independent acceptance and production readiness remain pending. Draft PR #12 remains open and unmerged.


## Full-suite checkpoint — GitHub run 45817998837

Tested branch head: `6b1c32d1817149c0e1cea01fdc00ed21d21a90bb`.

- Dependency installation: passed.
- `npm run lint` / TypeScript: passed.
- `npm test`: **357/359 files passed; 2 files failed**.
- **6,816 passed, 2 failed, 10 skipped** (6,828 total).
- Remaining failures were limited to an incorrectly escaped AgentView prop-signature matcher and an incorrect UX-09 title count (the guide has five rows plus its type declaration).
- Build and secret scanning were skipped because the test step failed.

## English-only category boundary follow-up — current work

- Remove the legacy `name_sw` field from the public category DTO and from social-post rendering; retain the database column and existing stored values.
- New admin-created categories use an empty `name_sw` value to satisfy the existing NOT NULL storage constraint.
- Admin category updates preserve `existing.name_sw` server-side and do not accept a replacement from the form/API.
- Remove the legacy form state and request field from AdminView.
- Add regression assertions for public DTO omission, English-only social copy, new-category defaults and preservation of existing values.
- Correct the two remaining source-contract test matchers noted above.

**Implementation commit:** `cdb41555ef5194c2b26a98a1ce6554fa9e26792d` (14 files).

**Verification — GitHub run 45819013561:** dependency installation and TypeScript passed; 357/359 test files passed, with 6,813 tests passed, 2 failed and 10 skipped. The remaining failures were stale expectations in the category propagation test (it expected the public DTO to expose `name_sw`) and the UX-09 guide test (the title and `what` type counts were mismatched). Build and secret scanning were skipped because the test step failed.

**Current follow-up:** only those two test assertions and this report are being updated. The category API/public-copy changes are implemented; the corrected full suite, build, secret scan, independent acceptance and production readiness remain pending. Draft PR #12 remains open and unmerged.


## GitHub Actions guard failure audit — 2026-11-26

Run [45819729135](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/45819729135)
on PR #12 tested branch head `ce892932c31c1fb9bdb47d8f1896a4d5da793e46`.

- Dependency installation: passed, with a non-fatal npm engine warning for
  `africastalking@0.8.0` because runner npm is below its declared minimum.
- `npm run lint` / TypeScript: passed.
- `npm test`: passed; user-provided local output records **359/359 test
  files and 6,825/6,825 tests passed**.
- `npm run build`: passed. Vite reported a non-fatal approximately 682 kB
  vendor chunk; the Express server bundle completed.
- Committed-secrets guard: failed. The old regex treated variable identifiers
  such as `FAKE_INTASEND_KEY`, `CHALLENGE` and `PREVIOUS_CHALLENGE` as
  literal credential values. It flagged ten test files. Two test fixtures
  also contained unlabelled literal values.

Corrective changes:
- Replace the broad grep expression with
  `scripts/guard-committed-secrets.py`. It scans quoted source assignments
  and unquoted assignments in real `.env*` files, distinguishing variable
  references from literal values.
- Run built-in scanner self-tests for variable references, explicit test-only
  placeholders, source literals, real dotenv files, and the excluded
  `.env.example` template.
- Mark the two non-production fixture values with `MY_TEST_ONLY_`.
- Report only file, line and variable name in CI output; never print a
  detected credential value.

The npm engine and Vite chunk-size messages are warnings, not the cause of
this failed run. No other job or step failed in run 45819729135.

**Verification status:** the correction requires a fresh GitHub Actions run.
No merge, independent acceptance, or production release is recorded or
authorized.
