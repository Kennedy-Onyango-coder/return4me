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


## Batch H-03 / UX-04 — compact homepage, agent registration and shared form controls

**Approval:** User approved the platform typography direction and requested the homepage navbar/hero refresh. Additional explicit requirements: retain the original Return4me logo, use an existing Return4me hero image from the repository assets, reduce hero height, and make the Register action open agent registration.

### Source implementation
- [x] Preserve the original `/assets/logo_wordmark_transparent.png` wordmark; no logo replacement or generated mark.
- [x] Retain the existing Return4me photographic slide assets and responsive WebP sources; the first slide uses the existing Nairobi found-ID hero image.
- [x] Recompose the hero as a compact editorial split layout: warm brand surface and readable text on the left, real photography on the right, with light/dark theme-aware scrim treatment.
- [x] Reduce the hero's minimum height from 420/460/500px to 350/380/410px while retaining the existing accessible carousel, pause/resume, reduced-motion and slide navigation behaviour.
- [x] Add a clear Register action to desktop navigation and the mobile drawer; wire it directly to the existing `/agent_portal` agent registration/sign-in surface. The existing Become an Agent explainer link remains available.
- [x] Refine shared Input, Select and Textarea primitives with clearer labels, 48px single-line controls, stronger border affordance, subtle elevation and more comfortable multiline fields. Preserve caller-owned values, input types, validation and accessibility wiring.
- [x] Add regression coverage for the logo, registration route, responsive hero asset/layout and shared field styling.
- [ ] Exact-head GitHub Actions: pending.
- [ ] Browser-rendered visual acceptance at mobile, tablet and desktop widths: pending.
- [ ] Independent manual review and local Windows verification: pending.
- [ ] Production readiness/deployment: not assessed or authorised.

### Acceptance boundary
No customer authentication, agent eligibility, approval, payout, item, claim, API or database logic is changed. Register only navigates to the existing agent portal; it does not create a new registration mechanism or bypass agent onboarding/approval. The four existing carousel images, pause/resume control, keyboard behaviour and reduced-motion support remain intact.

### Next step
Run exact-head CI and review any failures before asking for visual acceptance. Keep merge and production deployment separate from source implementation and CI.


### CI failure audit and corrective commit — 2026-12-02

The first exact-head workflow run #46832898740 failed in the Vitest suite after TypeScript lint passed. The failure audit identified stale source-contract assumptions plus one genuine off-rhythm hero utility:

- [x] Changed the compact hero's vertical padding from `py-9` (36px) to `py-8` (32px), preserving the compact responsive height while restoring the 8-point spacing rhythm.
- [x] Updated hero-height assertions to test the responsive minimum-height tokens independently of utility ordering.
- [x] Updated the shared-container count to reflect the six remaining homepage container instances after the compact hero composition.
- [x] Updated the brand-surface contract: the refreshed hero now uses a theme-aware semantic background; only the final CTA remains a fixed brand-green surface.
- [x] Updated the scrim contract to reject fully opaque stops while permitting the near-opaque mobile text-legibility stops used by the intentional split composition.
- [x] Corrected the public-surface tests to select the desktop Sign In Button after the newly added Register Button, rather than accidentally asserting Sign In's variant against Register.
- [ ] Re-run exact-head GitHub Actions after the corrective commits; build, browser checks and the secret guard remain pending until the test job passes.

**Failure evidence:** [Run #46832898740](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46832898740) — TypeScript lint passed; Vitest failed; build and browser acceptance were skipped.  
**Corrective source commits:** compact spacing and regression-contract updates are on `feat/homepage-typography-navbar-hero-refresh`; the next workflow result is the acceptance evidence for this repair.


### Second CI failure audit — 2026-12-02 (run #46834502729)

The corrected branch passed TypeScript lint but the full test suite reported **5 failed / 6,960 passed / 10 skipped** across 396 files. The failures were stale source-level expectations exposed by the final markup and shared-input changes; no runtime application test reported a defect.

- [x] UX-14 admin-auth control-floor test now expects the shared Input's 48px `h-12` control, matching the approved shared primitive.
- [x] Homepage Batch 6 CTA test now matches the actual mobile-stacked / desktop-row class ordering.
- [x] Homepage typography/registration test now asserts the responsive hero height tokens independently, rather than relying on the previous combined class ordering.
- [x] UX-03 headline test now checks the full semantic body-copy class used by the refreshed hero.
- [x] UX-03 width contract now explicitly permits the intentional 58% desktop photo panel and verifies the copy column remains `w-full max-w-xl`; it still rejects arbitrary max-width and horizontal overflow hacks.
- [ ] Exact-head CI rerun, build, browser acceptance and secret guard remain pending.

**Failure evidence:** [Run #46834502729](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46834502729) — lint passed; 5 test assertions failed; 6,960 tests passed; build and browser checks were skipped.  
**Corrective commits:** `158644e`, `dfd9c33`, `05e501f`, `30f683f` on `feat/homepage-typography-navbar-hero-refresh`.


### H-03 merge record — 2026-12-02

- [x] PR #50 merged into `main` at `57efe8c7c4b264a6886bc87f2aaeeb6e736da2bd`.
- [x] The user confirmed the final workflow passed before requesting the merge. The merge was accepted by GitHub against the exact reviewed PR head `21655f05ef9fbc6b6ecf1bb9914e2f0c881b6631`.
- [ ] Exact workflow run ID and URL: not captured in the available repository status response; do not infer a run identifier.
- [ ] Independent rendered visual acceptance and local Windows verification remain pending.
- Production deployment remains unauthorised.


## Batch H-04 — hero CTA contrast and trust-strip cleanup

**Request:** Correct the low-contrast “I Found Something” hero action, shift the pale hero-image fade slightly left to reveal more of the existing photography, and remove “M-Pesa Supported” from the trust strip directly below the hero.

### Implementation
- [x] Change the secondary hero CTA from translucent white text-on-photo styling to the shared solid-surface outline button, giving it a readable foreground and visible border in light and dark themes.
- [x] Shift the desktop hero scrim fade left (clear image transition now completes earlier) while retaining the solid text-side blend and the existing mobile-specific treatment.
- [x] Remove the “M-Pesa Supported” trust-strip item and its now-unused icon import; payment instructions elsewhere in the product are unchanged.
- [x] Add regression coverage for the CTA variant, removal of the trust-strip wording/icon and scrim stop positions.
- [ ] Exact-head CI, TypeScript, full tests, production build and browser acceptance: pending.
- [ ] Independent rendered review on desktop/mobile and local Windows verification: pending.
- [ ] Production readiness/deployment: not assessed or authorised.

### Scope boundary
No logo, brand palette, hero photography, hero copy, navigation, registration route, payment flow, claim flow, authentication, API or database behaviour is changed. This is a homepage presentation-only correction.


### H-04 CI failure analysis and repair

- **Failed run:** [#46853528953](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46853528953) — dependency install and TypeScript/lint passed; test suite failed, so build and browser acceptance were skipped.
- **Root causes:** stale test contracts still required the removed “M-Pesa Supported” trust-strip item; one expected the previous scrim comment; the hero hierarchy test required the former inverse button variant; the new regression assertion incorrectly rejected inverse buttons anywhere on the full homepage (a separate lower-page CTA legitimately still uses it).
- **Repairs:** scope hero CTA assertions to actual carousel markup; assert the outline variant only for the hero's secondary action; update scrim wording and left-shift stop assertions; update trust-strip contract boundaries to the new final item (“In-person handovers”) without restoring the removed payment wording.
- [ ] Exact-head CI rerun and all downstream browser/build checks: pending.

### H-04 second CI failure analysis and repair — 2026-12-02

- **Failed run:** [#46855271741](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46855271741) — TypeScript/lint passed; **396/397 test files passed, 6,960 tests passed and 10 skipped**; the build and browser acceptance steps were skipped after the test failure.
- **Root cause:** `src/__tests__/homepageClarityPerformanceBatch6.test.ts` still asserted that `HomeView.tsx` must contain the removed `'M-Pesa Supported'` trust-strip label. This was an outdated contract, not an application defect.
- [x] Updated the legacy payment-language test to assert that the removed trust-strip label is absent, while retaining checks for the remaining “In-person handovers” trust item and accurate M-Pesa fee-support wording.
- [ ] Exact-head CI rerun; full tests, production build, browser keyboard/focus and responsive/route acceptance, browser evidence upload, and secret guard remain pending.
- [ ] Independent rendered review and local Windows verification remain pending.
- Production deployment remains unauthorised.

**Repair commit:** `9611ec01ad81271301203fb0cf594d6ae4e4ab06`.
