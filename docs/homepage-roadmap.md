# Return4me homepage roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Scope:** Public Home page, directly related SEO/social metadata, and homepage regression tests  
**Current branch:** `feat/homepage-clarity-performance`  
**Base branch:** `fix/test-baseline-english-and-windows`  
**Implementation head at verification:** `a887fa9464e75f5811689a0bcc10f9b632dbdabd`  
**Pull request:** [#13 — Improve homepage clarity, journeys and loading](https://github.com/Kennedy-Onyango-coder/return4me/pull/13) (draft, stacked on PR #12)

This is the first focused homepage roadmap for this repository; no existing project roadmap file was present in `docs/` when this batch began.

## Batch H-01 — homepage clarity, journeys and loading

**Approval:** User approved all five proposed improvements before implementation.

### Implementation status

- [x] Replace escrow / held-funds wording with accurate payment-support and in-person handover language.
- [x] Remove language implying fast, certain or guaranteed recovery; state that recovery is not guaranteed.
- [x] Keep both customer journeys visible on every hero slide: `I Lost Something` and `I Found Something`.
- [x] Keep agent recruitment in its dedicated public section rather than changing the hero's main customer actions.
- [x] Defer image URLs for inactive hero slides; prioritise the active slide image.
- [x] Add an accessible hero pause/resume control.
- [x] React to live changes in the operating-system reduced-motion preference.
- [x] Keep the reduced-motion-aware `How It Works` shortcut available.
- [x] Align homepage title, description, Open Graph, Twitter and JSON-LD metadata.
- [x] Remove the structured-data zero-price offer, which could incorrectly imply the service is free.
- [x] Add/update homepage, CTA, responsive-source, appearance, public-experience and metadata regression contracts.

### Verification evidence

**GitHub Actions run #247:** [Passed](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/45840367952)

- `npm ci --no-audit --no-fund`: passed.
- `npm run lint` (TypeScript): passed.
- Full Vitest suite: **360/360 test files passed; 6,826 tests passed; 10 skipped**.
- Production frontend and server build: passed.
- Committed-secret guard and its self-tests: passed.
- No local Windows verification has been performed by this workflow.

### Acceptance still outstanding

- [ ] Browser-rendered visual acceptance at mobile, tablet and desktop widths.
- [ ] Real browser interaction checks for navigation, carousel pause/resume, reduced-motion behaviour, image requests and horizontal overflow.
- [ ] Independent review and acceptance of PR #13.
- [ ] Retarget PR #13 to `main` after the parent draft PR #12 is accepted and merged.

The repository did not have a Playwright/Puppeteer dependency or browser automation harness. Current automated checks are source-contract and metadata regression tests; they are **not** represented as real browser or visual acceptance. Adding a pinned browser automation harness is a follow-up requirement.

## Scope and release boundary

No payment, claim, authentication, database, API, agent eligibility, payout or production behaviour was changed in H-01. PR #13 remains a draft and no merge, deployment or production release is authorised by this record.

## Next step

Complete browser-level homepage acceptance once a browser automation harness is available, then obtain independent review before changing PR #13 from draft or retargeting it to `main`.
