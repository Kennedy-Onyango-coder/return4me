# Return4me typography, SEO and performance audit

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main` after PR #48 merge (`97952e5462d3d160d801ff4b134a7b4365811eda`)  
**Feature branch:** `feat/platform-typography-seo-performance-audit`  
**Status:** Source implementation in progress; exact-head CI and independent rendered acceptance pending. No deployment or production configuration changes made.

## Completed source changes

- Retained Plus Jakarta Sans as the established Return4me UI typeface and JetBrains Mono for technical values; modernisation is delivered through hierarchy, spacing, line rhythm and responsive role classes.
- Removed the CSS-level Google Fonts `@import` and moved the font stylesheet into the HTML head with `display=swap`, retaining existing preconnects and removing the unused 300 weight.
- Established the locked 14px body baseline, responsive page/display roles, heading rhythm, readable line-height and named typography utility classes.
- Normalised explicit 9–11px Tailwind micro-label classes to a 12px minimum without changing brand colours or component geometry.
- Reclassified `/sign-in` as crawlable but noindex. It remains a working public navigation destination, but is no longer a search landing page.
- Removed `/sign-in` from the generated/check-in sitemap by deriving the sitemap from the revised route planner inventory.
- Extended the existing route and sitemap regression tests to assert the noindex policy and prevent authentication/tracking paths from re-entering the sitemap.
- Kept `robots.txt` public allow rules and its canonical sitemap declaration unchanged; there is no source evidence that changing the current allow rule would fix Google's historical crawl record.

## Current audit findings

### Typography
- Global font baseline is Plus Jakarta Sans already; the change is a controlled scale/hierarchy/readability refinement, not an unnecessary second font family.
- The prior responsive audit reported 543 undersized controls and 4 clipping observations. Typography acceptance must be checked alongside those layout findings.
- Remaining work: audit direct pixel/rem overrides and rendered hierarchy across Home, Finder/claimant, Agent, Admin and Owner views; validate light/dark contrast, keyboard focus, long labels, data tables and mobile wrapping.

### Sitemap and Google discovery
- Sitemap is generated from `INDEXABLE_PAGE_PATHS`; `buildSitemapXml()` and the checked-in `public/sitemap.xml` are already covered by existing Vitest tests.
- Authentication entry points and private/privileged/token-bearing routes must remain crawlable only where necessary to receive noindex, but must not be in the sitemap.
- Found-item details remain noindex pending safe database-backed claimability rules.
- Remaining work: verify deployed HTTPS and HTTP response status, redirect chain, content type, canonical host and Googlebot behaviour. Browser display and a fetched robots.txt report do not prove the homepage fetch succeeds.
- Check Search Console live inspection for both homepage and sitemap after deployment; indexed historical data may lag behind the current response.
- Audit title, description, canonical, Open Graph and robots metadata for each public route, and check public internal links for discoverability.

### Performance
- Remaining work: record production build chunk sizes; inspect heavy dependencies and route chunk boundaries; measure Core Web Vitals (LCP, INP, CLS) on representative low-cost Android/mobile conditions.
- Audit hero and marketplace images for responsive formats, intrinsic dimensions, lazy loading and layout reservation.
- Review cache headers, render-blocking resources, API polling/overlap, and font loading using measured evidence before changing runtime caching or data-fetch behaviour.

## Pending acceptance and release gates

- Exact-head TypeScript, full Vitest, production build, Chromium keyboard/focus, strict responsive/route audit and secret guard: pending GitHub Actions.
- Independent visual acceptance across all dashboards and representative mobile/tablet/desktop sizes: pending.
- Deployed HTTP/HTTPS and Googlebot response validation: pending live hosting/Search Console evidence.
- No live provider posts, database migrations, financial actions, deployment or production configuration changes.
- Source implementation is not equivalent to independent acceptance or production readiness.


## Batch UX-16A — cross-dashboard typography consistency

**Branch:** `feat/cross-dashboard-typography-consistency`  
**Baseline:** `main` at `57efe8c7c4b264a6886bc87f2aaeeb6e736da2bd` (PR #50 merge)  
**Status:** Source changes and regression guard added; exact-head CI and rendered acceptance pending.

### Source audit and change

- Audited the primary Home, Finder, Claimant, Agent, Agent workspace, Admin, Dashboard shell and public navigation source surfaces.
- Confirmed all eight surfaces already reference the shared semantic typography ladder; Finder and Claimant retain some legacy Tailwind `text-xs` / `text-sm` classes, which resolve to the same 12px / 14px scale.
- Found one remaining arbitrary `text-[10px]` class in the Claimant Agent-rating star numeral. Replaced it with the explicit `text-caption` token so the component no longer depends on the global legacy-size normalizer.
- Preserved the established 12px legacy compatibility floor for any remaining unaudited components; no font family, brand colour, control geometry, business logic or permission behaviour changed.
- Added `src/__tests__/platformTypographyConsistency.test.ts` to guard semantic-ladder usage, prohibit arbitrary 9px / 10px / 11px text utilities in the eight audited surfaces, and retain the 12px compatibility rule.

### Verification and acceptance

- [ ] Exact-head TypeScript/lint, full Vitest, build and secret guard: pending.
- [ ] Rendered Home/Finder/Claimant/Agent/Admin checks in light and dark themes: pending.
- [ ] Mobile/tablet/desktop wrapping, long-label and data-table review: pending.
- [ ] Independent manual visual acceptance and local Windows verification: pending.
- [ ] Production deployment or configuration changes: not performed or authorised.

### Next

Complete exact-head CI, then use the available browser audit to verify representative Home and dashboard screens at mobile, tablet and desktop sizes in both themes. Expand the source audit only where rendered evidence identifies a real defect; do not mechanically rewrite valid 12px / 14px legacy utilities.


### UX-16A CI failure repair — 2026-12-02

**Failed run:** [CI run #655](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46841804899)  
**Failure evidence:** TypeScript/lint passed; 3 legacy typography assertions failed in 3 test files; 6,965 tests passed and 10 were skipped (6,978 total).

**Root cause:** UX-16A correctly replaced the last arbitrary 10px Claimant Agent-rating numeral with the shared `text-caption` token. Three older tests still asserted that the former 10px exception must remain, contradicting the approved 12px minimum typography floor.

**Repairs committed on this branch:**
- `customerDashboardUx09.test.ts`: now asserts zero arbitrary `text-[…]` classes in OwnerView and verifies the rating numeral uses `text-caption`.
- `publicExperience.test.ts`: now requires no arbitrary pixel text utilities and pins the rating badge to `text-caption`.
- `responsiveUxBatchC.test.ts`: removed the obsolete one-badge exception; all shipped views must now contain zero 9px/10px/11px text utilities. The test still verifies the semantic rating-badge class.
- Corrected the responsive test's badge-selector regex after source inspection.

**Verification after repair:** exact-head CI rerun pending. No production code was reverted and no business logic, API, database, payment, authentication, permissions, or deployment configuration was changed.
