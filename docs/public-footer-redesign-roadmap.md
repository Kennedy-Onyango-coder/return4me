# Return4me public footer redesign roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main` at `a7c06568a856a89f7de39b707cda87c12bfd3247`  
**Working branch:** `feat/premium-public-footer`  
**Scope:** Public footer presentation, navigation hierarchy, contact affordances and regression coverage only.

## Batch FTR-01 — premium public footer

### Implementation
- [x] Extract the footer from `App.tsx` into a dedicated `PublicFooter` component.
- [x] Replace the generic single-row layout with a brand-led editorial layout and responsive navigation/contact columns.
- [x] Keep the customer lost/found journeys, agent recruitment, Help, Privacy, Terms and Fee Schedule destinations.
- [x] Keep the two approved contact mailboxes; do not reintroduce the retired DPO mailbox.
- [x] Preserve the fee-schedule deep-link behavior and reduced-motion preference.
- [x] Use the exact existing `public/assets/logo_wordmark_transparent.png` Return4me wordmark in the footer, with descriptive alt text and responsive sizing.
- [x] Use appearance tokens for light/dark theme compatibility, accessible 44px controls and no emoji decoration.
- [x] Keep public footer chrome out of authenticated dashboard shells.

### Verification
- [x] TypeScript (`npm run lint`) — passed on commit `8e763e16e0508b8304a3cc18a835c7b32d18070b`.
- [x] Footer and appearance regression tests — passed in the full Vitest suite.
- [x] Full Vitest suite — 365 test files passed; 6,848 tests passed; 10 skipped (6,858 total).
- [x] Production build (`npm run build`) — passed.
- [x] Browser and responsive audits — Chromium keyboard/focus audit completed with `errors: []`; responsive audit completed and uploaded as workflow artifact. The repository-wide responsive report still records 479 under-44px tap targets, 20 beyond-viewport elements and 4 clipped-content findings across existing dashboard/admin views (not attributed to this footer change); these remain separate UI follow-up work.
- [x] GitHub Actions workflow — run [#46233974130](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46233974130) passed on the implementation commit.

### Acceptance / release
- Implementation and automated verification are complete; independent human visual acceptance is still outstanding.
- Browser audit exercised public and authenticated views at desktop and phone viewport sizes, but did not provide an explicit light/dark footer visual sign-off. Review the footer at mobile, tablet and desktop widths in both light and dark themes during local QA.
- No deployment or production action is authorized by this roadmap. Merge to `main` was separately approved by the user in this conversation.


## Batch FTR-02 — exact official footer logo

### Implementation
- [x] Replace the approximate map-pin plus styled text brand lockup with the repository's exact transparent Return4me wordmark asset.
- [x] Preserve the service descriptor below the wordmark and constrain the image responsively without cropping.
- [x] Add a regression test asserting the exact asset path, accessible alt text and removal of the text approximation.
- [ ] GitHub Actions verification and merge — pending.
