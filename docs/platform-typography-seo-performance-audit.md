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
