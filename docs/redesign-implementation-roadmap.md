# Return4me platform redesign — implementation operating roadmap

**Status:** Active. User-approved on 2026-12-05.
**Design source of truth:** `design/return4me-design-handoff/` — `mockup-source/*.dc.html` is authoritative for markup, copy, layout, CSS values and motion; `styles/r4m-ui.base.css` and `styles/pages/*.css` are copied unchanged. PNG exports are visual-comparison references only; when a PNG differs from the source artboard, the source wins.
**Implementation baseline:** Always re-audit the current `main` head before each batch. The baseline at approval was `d14b7863672dc3fefc2a24a5f6d9a42446e23943`.

This is the durable operating contract for all subsequent redesign batches and continuation chats. Existing focused roadmaps remain authoritative for their feature domains; this document coordinates the visual redesign without superseding their product, security, payment, privacy, or API contracts.

## Non-negotiable delivery loop

For every batch:

1. Audit the latest repository state, open PRs, changed files, relevant roadmap docs, and current CI before editing.
2. Map the relevant artboard details to existing routes/components and identify missing states or functions. Preserve all existing capabilities unless the user explicitly approves a change.
3. Implement directly in the GitHub repository in a small, cohesive batch.
4. Run focused tests plus the repository's required CI checks: typecheck (`npm run lint`), Vitest (`npm test`), production build (`npm run build`), and the configured browser keyboard/focus and responsive/route acceptance checks.
5. Merge/push to `main` only after checks pass on the exact commit being merged. Never force-push or overwrite a newer `main` head.
6. Report the batch scope, changed files, commit, exact test outcomes, and live URL/refresh instruction.
7. Stop and wait for the user to inspect the live site before beginning the next batch.

Do not claim a check passed unless its result is visible for the exact commit. If CI is pending or unavailable, pause before merging. Do not deploy manually, alter production configuration, run migrations, or perform provider/financial operations as part of a visual batch without separate explicit authorization.

## Visual fidelity contract

- Match the supplied mockups, not an approximate interpretation: typography family, optical sizing, weights, sizes, line heights, letter spacing, casing, spacing, geometry, color, border, radius, shadows, responsive behavior, icons, imagery, and micro-interactions.
- Mockup typography: **Bricolage Grotesque** for display/headings; **Plus Jakarta Sans** for body and interface text; **JetBrains Mono** for technical identifiers. Match the font weights and variable optical-size settings used by the HTML artboards. Keep font loading efficient with swap behavior.
- Respect the existing design-system token source `src/index.css`, semantic appearance tokens, named typography ladder, spacing/radius/elevation rules, accessibility and reduced-motion policy. If the mockup needs a value not represented in the system, document and test the deliberate extension rather than scattering literals.
- Reproduce the mockup's transitions and animations while honoring `prefers-reduced-motion`, keyboard operation, focus visibility, touch targets, and responsive layouts.
- Compare all ten exported artboards: `Main`, `Browse`, `ItemDetail`, `ReportLost`, `ReportFound`, `BecomeAgent`, `Auth`, `Claimant`, `Agent`, and `Admin`. The ZIP export may omit hidden/editor-managed dependencies; verify assets and runtime behavior instead of assuming the export is complete.

## Consolidated implementation phases

Phases may be combined into 3–4 tightly scoped batches when dependencies and tests make that safe. Keep user review checkpoints between batches.

### Phase A — foundations and public discovery
- Typography and design tokens; shared page/shell primitives; navbar/footer; homepage; browse/search/filter; item detail.
- Ensure responsive states, empty/loading/error states, privacy-safe listing treatment, accessible controls, and functional navigation/search.

### Phase B — reporting, authentication, and customer workspace
- Lost/found multi-step reporting; validation, upload progress, review/confirmation, recovery/error states.
- Auth and activation flows; customer dashboard, claims, lost reports, matches, notifications, profile/security, payments and support surfaces.
- Preserve private lost-report semantics, claim ownership, server-authoritative status and payment truth.

### Phase C — agent workspace and custody operations
- Agent onboarding/profile/verification; assigned location; found-item intake and custody; verification evidence; claim checks; handover; earnings/commission/settlement visibility; payout settings/history; alerts and support.
- Agent UI must not grant money movement or bypass server authorization, required evidence, review windows, or handover safeguards.

### Phase D — administrator workspace, quality and completion
- Admin shell and all existing operational sections, including overview, claims, ledger, disputes/refunds, payout integrity, webhooks, agents, found items, stranded items, lost reports, manual review, notification outbox, categories/fees, strikes, security, and audit log.
- Preserve emergency pause controls, role/permission boundaries, re-authentication, audit/reason capture, reconciliation states, read-only diagnostics, human review and financial integrity.
- Complete cross-surface motion, accessibility, responsive, visual-regression and route acceptance checks; resolve missing mockup states and verify no existing feature was lost.

## Design/source privacy requirements

The exported README identifies Paper Punch and TV Remote as live examples; other displayed sample records are demo data. Never treat demo values as production records. Sensitive documents (National IDs, passports, logbooks, certificates) must never expose actual photos publicly: use safe document illustrations, lock indicators and masked details. Keep private document URLs and identity details out of public DTOs and unauthorized surfaces.

## Existing contracts that must remain intact

Before touching a feature, read its current focused roadmap and tests. Especially preserve:
- Claim status legal transitions, ownership checks, reservation/payment expiry semantics, and server-authoritative claim/payment state.
- M-Pesa/provider reconciliation truth; STK push alone is not payment confirmation; refunds and payout repair must fail safely on unknown provider outcomes.
- Agent location assignment, custody evidence, OTP and physical handover controls; agents do not independently move money.
- Sensitive identity/document privacy, private lost reports, account/session ownership and role authorization.
- Admin emergency pause controls, audit trails, approval/initiation separation, re-authentication and human review.
- Existing email-only notification delivery and retry/idempotency rules.

No role widening (including owner/Admin equivalence), financial policy change, payout-repair enablement, migration, or destructive simplification is implied by this redesign approval.

## Batch ledger

| Batch | Scope | Status |
|---|---|---|
| 1 | Mockup typography foundation: Bricolage Grotesque headings; Plus Jakarta Sans body/UI; JetBrains Mono technical values; design-system contract and regression test | Merged to `main` — PR #79; merge commit `c44f4d83e983b1ea9c77c3de5422ab5f45e56f19` |
| 2 | Public shell and discovery artboards | Homepage hero/search foundation merged — PR #81; merge commit `3c9a4d1428f49b01832c03b6a77f8f311753695a`; exact-head CI run #47504559877 passed all steps. User live-site review checkpoint pending |
| 3 | Reporting, auth and claimant/customer workspace | Not started |
| 4 | Agent workspace mockup fidelity | Merged to `main` — PR #83; exact-head workflow #47511850290 passed all steps; merge commit `22830f6151f8a5386c9056e8c8c7999134386bfa`; independent visual review pending |
| 5 | Admin workspace mockup fidelity + cross-surface quality/completeness acceptance | Merged — PR #84; merge commit `271d262ff68b1ab8f8d35694d4b23c4c394abbb2`; exact-head run #47513522311 passed all 12 steps |
| 6A | Home full-page PNG parity: section sequence, marketplace preview, privacy panel, promos and journey CTAs | Merged — PR #85; exact-head workflow #47517670295 passed all 12 steps; merge commit `e3fc650d147b00eeaf40610efc8f2fbeb38e125a`; screenshot-to-PNG visual review still pending |
| 6B | Browse + Item Detail + Lost/Found reporting artboards + Home hero correction | Merged — PR #86; exact-head workflow #47528155838 passed all 12 steps on `5fa3fd070e53b20e3052efb66ae3f4dfb655301d`; merge commit `48a1b51f489d041a4fd57bc8db2494c4ada22f62`; screenshot-to-PNG visual review remains separate |
| R0 | Exact-design foundation, shared primitives, public shell adapters and canonical handoff location | In progress on `feat/r0-exact-design-foundation`; handoff relocation commit `ad8144257413867160b4de79e9f031b810dfc289`; 25/25 committed files hash-match the attached ZIP |

Update this ledger after each reviewed batch with PR/commit, exact-head CI outcome, and user acceptance checkpoint.


### Batch 2 CI failure audit and corrections — 2026-12-05

**Initial exact-head run:** [Run #47503950514](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47503950514) failed after TypeScript lint passed. Vitest reported five homepage contract failures; production build, browser keyboard/focus, responsive/route acceptance and secret scan were skipped by the fail-fast workflow.

- [x] Removed `outline-none` from the new hero search input so the global keyboard focus indicator remains visible.
- [x] Restored the 8-point spacing rhythm in the hero's outer top margin.
- [x] Matched the CTA vertical spacing to the shared 24px rhythm.
- [x] Updated legacy homepage source-contract assertions to the mockup-aligned hero's display-copy token and 500/560/640px responsive minimum heights; the prior 350/380/410px assertions described the compact H-03 hero and no longer matched the user-approved Main artboard.
- [x] Kept the existing carousel, both journeys, responsive image sources, reduced-motion handling and marketplace-backed search behaviour.
- [x] Exact-head rerun: [Run #47504559877](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47504559877) passed typecheck, Vitest, frontend/server build, Chromium discovery, keyboard/focus browser acceptance, responsive/route acceptance, artifact upload, and committed-secret guard. PR #81 merged to `main` as `3c9a4d1428f49b01832c03b6a77f8f311753695a`.

The five failures were source-contract mismatches in `homepageClarityPerformanceBatch6.test.ts`, `homepageTypographyRegistrationRefresh.test.ts`, and `homepageUx03Hierarchy.test.ts`; the focus-outline and spacing failures exposed real accessibility/design-system issues and were corrected in `HomeView.tsx`. The next exact-head workflow is the acceptance evidence; no check is assumed to pass.


### Batch 2 homepage hero merge — 2026-12-05

- [x] PR #81 merged after the complete exact-head CI run passed all workflow steps.
- [x] Main merge commit: `3c9a4d1428f49b01832c03b6a77f8f311753695a`.
- [ ] User refreshes the live site and reviews the homepage hero/search before the next implementation batch. Pause further UI work until feedback is received.


### Batch 3 — Public discovery and customer entry mockup fidelity — 2026-12-05

- [x] Combined the public discovery and customer entry portions of Phases A and B into one cohesive presentation-only batch.
- [x] Applied the scoped artboard palette/typography layer to the shared public shell, navbar/footer, homepage, browse/item detail, lost/found entry shells, customer auth and claimant/customer workspace.
- [x] Preserved the existing marketplace filtering/search, claim/session hand-off, customer authentication, lost-report wizard, finder reporting, and privacy-safe public DTO contracts.
- [x] Exact-head CI [#47510794861](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47510794861), commit `a431de45fa5525fe5d664b9aa31dd501cd091c73`, passed every configured step after correcting the technical mono-font role and updating the navbar source contract to the new scoped class.
- [x] PR #82 squash-merged to `main` as `8ce5f7dba368899fdcfb523c06dc0362bc33d9ca`.
- [ ] User review of the merged public/customer pages remains a product-acceptance checkpoint; CI does not replace visual review.

### Batch 4 — Agent workspace mockup fidelity — 2026-12-05

- [x] Started from the merged PR #82 head and inspected the Agent Portal artboard (PDF page 13), Agent workspace components, focused Agent roadmap and shared design-system constraints.
- [x] Added scoped workspace styling hooks for the Agent heading, left navigation, operational summary, queue cards and business-profile surface. Existing operational data/actions remain unchanged.
- [x] Added source-contract coverage for the Agent workspace styling hooks and reduced-motion support.
- [ ] PR #83 exact-head CI and browser keyboard/focus + responsive/route acceptance must pass before merge.
- [ ] User visual acceptance remains pending; no production deployment, storage smoke test, or private-object credential check is implied by CI.


### Batch 4 — Agent workspace mockup fidelity — 2026-12-05

- [x] Added scoped Agent Portal styling hooks for the workspace heading, navigation rail, operational summary cards, queue cards and business-profile surface.
- [x] Preserved all existing queue data, actions, claims, handovers, payout settings and authorization behavior.
- [x] Added regression coverage for Agent workspace hooks, queue anchors and reduced-motion support.
- [x] Exact-head workflow [#47511850290](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47511850290), commit `712fbf81bb8b5136ecfd08de1d0ba8f4e752447c`, passed all 12 configured steps: typecheck, Vitest, frontend/server build, Chromium discovery, keyboard/focus acceptance, responsive/route acceptance, evidence upload and secret guard.
- [x] PR [#83](https://github.com/Kennedy-Onyango-coder/return4me/pull/83) squash-merged as `22830f6151f8a5386c9056e8c8c7999134386bfa`.
- [ ] User visual review of the Agent Portal remains a separate acceptance checkpoint.

### Batch 5 — Admin workspace mockup fidelity and cross-surface acceptance — starting 2026-12-05

- [ ] Audit the Admin artboard against the current Admin shell and all 16 operational sections before adding any styling hooks.
- [ ] Combine Admin shell/overview/navigation and consistent operational-section presentation with a cross-surface regression audit for public, customer, Agent and Admin routes.
- [ ] Preserve all existing role boundaries, section visibility, request ownership, API contracts, audit/re-authentication controls, truthful loading/error/empty states and all financial/provider safeguards.
- [ ] Keep webhook diagnostics read-only; do not introduce retry/replay, refund, payout repair, settlement, money movement, role elevation or production operations.
- [ ] Add focused tests for Admin mockup hooks, route/section coverage, responsive behavior, focus visibility and reduced motion.
- [ ] Run full exact-head CI and browser acceptance; merge only if every required check passes.
- [ ] User visual review remains mandatory after merge; CI does not substitute for artboard comparison.


### Batch 5 — Admin workspace and cross-surface acceptance — 2026-12-05

- [x] Added scoped Admin workspace styling hooks and artboard-aligned shell/overview presentation while preserving all operational sections and server-provided values.
- [x] Extended cross-surface regression coverage for public/customer, Agent and Admin workspaces, including Admin navigation registry, payout/webhook section presence and reduced-motion support.
- [x] Corrected two source-contract tests after the initial run: Admin root markup assertion and canonical payment/webhook navigation registry assertions.
- [x] Exact-head workflow #47513522311 passed all 12 steps on `a81e010c5a0f2b631924c6e72957214d668776f1`.
- [x] PR #84 merged to `main` as `271d262ff68b1ab8f8d35694d4b23c4c394abbb2`.
- [ ] User visual review remains distinct from CI acceptance.

### Batch 6 — Full-page PNG visual parity audit — 2026-12-05

- [x] Inspected the newly attached `Return4me Platform Redesign-png.zip`: ten full-page PNGs, each 2880px wide, covering Home, Browse, Item Detail, Report Lost, I Found Something, Become an Agent, Sign In/Register, Claimant Dashboard, Agent Portal and Admin Console.
- [ ] Establish per-artboard section-by-section visual inventory and compare actual route rendering at matching desktop and responsive widths. Full-page section order, heights, imagery, typography, card geometry, whitespace, footer and sticky/navigation behavior are acceptance criteria.
- [ ] Implement verified visual gaps without changing business rules, data access, privacy, auth, claims, custody, payments, payout, audit or provider contracts.
- [ ] Run exact-head CI and inspect browser evidence before merge.
- [ ] Do not claim zero visual difference without pixel/overlay comparison against the supplied PNGs at matched viewport and scroll positions.

### Batch 6A — Home full-page PNG composition — 2026-12-05

- [x] Rebuilt the homepage lower-page sequence to follow the Home artboard: category ticker, three-person handover explanation, Recently Found preview, privacy-by-design panel, agent/mobile promotions and paired Lost/Found journey CTAs.
- [x] Kept existing hero/search behavior, shared navigation/footer, marketplace-backed preview, item-detail links and existing journey handlers.
- [x] Preserved privacy-safe public item DTOs; sensitive document photos remain masked and are not exposed in the preview.
- [x] Exact-head workflow [#47517670295](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/47517670295) passed all 12 steps on PR #85 head `dea9c3384abc131f56c8e70383fcae0130432139`: typecheck, Vitest, production build, Chromium discovery, keyboard/focus acceptance, responsive/route acceptance, evidence upload and secret guard.
- [x] PR [#85](https://github.com/Kennedy-Onyango-coder/return4me/pull/85) squash-merged to `main` as `e3fc650d147b00eeaf40610efc8f2fbeb38e125a`.
- [ ] Compare the merged live Home route against the supplied Home PNG at matched viewport widths and scroll positions. CI passing is not proof of pixel parity.

### Batch 6B — Browse, Item Detail, Report Lost, I Found Something and Home hero correction — in progress

Combine these four related artboards into one presentation-focused batch, provided the initial audit confirms the current components and tests allow it safely:

1. **Browse found items / I Lost Something:** match the full-page Browse artboard, including header, search/filter controls, category and result layout, cards, empty/loading states, pagination or load-more behavior, and footer.
2. **Item Detail:** match the detail artboard's information hierarchy, image/privacy treatment, trust and handover details, claim CTA, related content and responsive layout.
3. **Report a lost item:** align the complete reporting wizard, progress/navigation, field groups, validation, upload and review/confirmation states to its artboard.
4. **I Found Something:** align the finder intake flow, item details, photos, handover/location choices, privacy notices, validation and confirmation states to its artboard.

Implementation guardrails:
- Audited the current `main` head and the source PDF artboards for Home hero, Browse (pages 4–5), Item Detail (page 6), Report Lost (page 7) and I Found Something (page 8); the 2880px PNG export remains the visual authority.
- Added the Home hero's mockup floating cards, recovery/privacy disclaimer, full-bleed photo treatment, target height and action styling to correct the known hero mismatch.
- Added scoped presentation hooks for Browse, Item Detail, the authenticated lost-report wizard and the five-step finder report. Added the lost-report matching guidance rail. Existing flows and server contracts remain in place.
- Added regression assertions for the new artboard hooks. Exact-head CI and screenshot evidence are still pending.
- Reuse existing flows and server contracts; do not replace functional forms with static mockup-only content.
- Keep identity documents and private lost-report data masked and access-controlled.
- Preserve authentication, claim ownership/status transitions, upload constraints, validation, custody and handover safeguards.
- Add screenshot evidence at matched desktop and mobile viewport sizes; compare section order and geometry to the PNGs before calling the batch visually complete.
- Run every exact-head CI/browser acceptance step; merge only after all pass.
- After merge, pause for the user's visual review before moving to the remaining Become an Agent, Auth, Claimant, Agent and Admin artboards.


### R0 — exact-design foundation — in progress

- [x] Fast-forwarded `feat/r0-exact-design-foundation` onto latest `main` (`48a1b51f489d041a4fd57bc8db2494c4ada22f62`, including handoff commit `69dc1b3eed0e56d905a1cdee9c39b7f5ce013b0a`).
- [x] Moved the complete handoff pack to `design/return4me-design-handoff/` in commit `ad8144257413867160b4de79e9f031b810dfc289`; all 25 files match the attached ZIP by Git blob SHA and byte size. The content-preserving path move was committed through GitHub's Git tree API because no local Git working tree is available to invoke shell `git mv`.
- [ ] Copy the base and ten page stylesheets unchanged into `src/styles/r4m-ui/`, import them after Tailwind, and preserve existing font links in `index.html`.
- [ ] Add shared `R4mPage`, `PublicNav`, `PublicFooter`, `Button`, `Pill`, `LiveDot`, `ItemCard` and `ItemMedia`; retain existing session-aware navigation, theme control, legal/support destinations and app actions.
- [ ] Add focused source-contract tests for stylesheet parity, page wrapper, sensitive media masking, keyboard focus and reduced motion. Do not weaken contrast/focus guards.
- [ ] Run exact-head lint, tests, build, browser/responsive audits and secret guard; compare changed public-shell screenshots at 1440px and 390px before merge. Stop for user review after R0.


## Current continuation ledger — 2026-12-05

### Batch 6B — merged
- [x] PR #86 merged to `main` as `48a1b51f489d041a4fd57bc8db2494c4ada22f62`; exact-head CI #1140 passed all configured jobs.
- [x] The Home hero, Browse discovery and Item Detail correction hooks are in `main`. The CI browser artifact is evidence of keyboard/focus and responsive/route acceptance, not a pixel-overlay comparison against the source artboards.

### R0 — exact-design foundation — merged
- [x] Handoff pack is at `design/return4me-design-handoff/`; relocation commit `ad8144257413867160b4de79e9f031b810dfc289`.
- [x] Shared R4M foundation, public shell adapters, exact copied base/page CSS, font loading preservation and source-contract tests merged in PR #87 as `d33c41aa442af6bb5fd9ed24682a170bf7d27f05`.
- [x] Exact-head workflow #47533596879 passed all 15 steps, including lint, tests, build, Chromium keyboard/focus, responsive/route checks, browser evidence upload and secret guard.
- [ ] User review of the merged R0 foundation remains separate from CI acceptance.

### R1 — Home, Browse and Item Detail — in progress
- [x] Branch `feat/r1-home-browse-item-artboards` created from merged R0 head `d33c41aa442af6bb5fd9ed24682a170bf7d27f05`.
- [x] Home hero and lower-page sections rebuilt from `Main.dc.html`; Home recently-found cards use the shared `ItemCard` and real public listing data.
- [x] Browse result cards now use the shared privacy-safe media treatment; item detail media fails closed for sensitive documents and follows the Item Detail artboard's masked-document presentation.
- [x] Home, Browse and Item Detail are scoped to their corresponding `.r4m-ui[data-r4m-page]` roots.
- [x] Added R1 source-contract coverage for page roots, shared cards, navigation and sensitive-media fail-closed behavior.
- [ ] Align the remaining Browse search/filter/results composition and Item Detail information/claim layout to their source artboards without changing existing journeys.
- [ ] Run exact-head lint, tests, build, Chromium keyboard/focus and responsive/route acceptance; inspect 1440px/390px screenshot evidence and compare it with the artboards before merge.
- [ ] Stop for user visual review after R1 is merged.
