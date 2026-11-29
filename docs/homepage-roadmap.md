# Return4me homepage roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Scope:** Public Home page, directly related SEO/social metadata, and homepage regression tests  
**Current branch:** `feat/homepage-lost-found-marketplace`  
**Base branch:** `main`  
**Previous implementation:** H-01 / PR #13 (historical; see its original acceptance record below)  
**Current implementation head:** pending final H-02 verification commit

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


## Batch H-02 — marketplace-first homepage

**Approval:** User approved the marketplace redesign preview and explicitly required the existing Return4me logo and brand identity to remain unchanged.

### Implementation scope

- [x] Keep the existing official wordmark at `/assets/logo_wordmark_transparent.png`; do not replace it with text, a generated mark or a new logo.
- [x] Retain the existing Return4me photographic assets, semantic appearance tokens, typography and shared UI primitives.
- [x] Move the live found-item discovery surface directly below the hero and trust strip.
- [x] Replace the four-item homepage preview with the complete public, privacy-masked found-item result set; paginate cards locally in groups of nine.
- [x] Add marketplace search and category, county, sub-county and neighbourhood filters using the existing public DTO fields and canonical Kenya geography catalogue.
- [x] Add a dedicated Lost Something view with a clear report entry point.
- [x] Preserve lost-report privacy: customer lost reports are not public listings and must not be exposed through homepage cards or a new anonymous endpoint.
- [x] Keep sensitive-document photos and descriptions masked; expose only existing public recognition clues.
- [x] Keep the existing public item-detail link and claim/authentication handoff.
- [x] Reduce the hero's vertical footprint so marketplace discovery appears sooner, while retaining the accessible carousel and reduced-motion behaviour.

### Verification

**GitHub Actions run #399:** [Passed](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46254861060)

- `npm ci`: passed using the exact lockfile versions.
- `npm run lint` (TypeScript): passed.
- Full Vitest suite: **370/370 test files passed; 6,793 tests passed; 10 skipped**.
- Frontend and server production build: passed.
- Browser keyboard/focus acceptance using synthetic data: passed.
- Strict responsive and route acceptance using synthetic data: passed.
- Committed-secret guard and its self-tests: passed.
- Official Return4me wordmark remains `/assets/logo_wordmark_transparent.png`; the existing brand assets and visual tokens were retained.
- PR #25 merged into `main` on 2026-11-29. Merge commit: `326c724b781da5dcb063b506c1db6f6145a4b523`.
- Local Windows verification: pending user pull and local commands.
- Independent manual visual review on real devices: pending; CI browser audits use synthetic data and do not replace this review.
- Production acceptance/deployment: not performed or authorised by this batch.

### Acceptance boundary

The Lost Something view intentionally does not show individual lost reports. The existing lost-report API is authenticated and owner-scoped; publishing those reports would violate the current privacy contract. The homepage instead offers a dedicated private reporting entry point. A public lost-item catalogue would require a separately approved consent and public-DTO design before any lost report could be displayed.

### Next step

Pull the merged `main` branch and complete local Windows verification plus independent real-device visual review. Keep production deployment separate and unauthorised until those acceptance steps are complete.
