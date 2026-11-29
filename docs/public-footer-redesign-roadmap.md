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
- [x] Use appearance tokens for light/dark theme compatibility, accessible 44px controls and text-only brand treatment (no emoji).
- [x] Keep public footer chrome out of authenticated dashboard shells.

### Verification
- [ ] TypeScript.
- [ ] Footer and appearance regression tests.
- [ ] Full Vitest suite.
- [ ] Production build.
- [ ] Browser and responsive audits where supported by repository scripts.
- [ ] GitHub Actions workflow on the pull request.

### Acceptance / release
- Implementation is not independent visual acceptance.
- Review the footer at mobile, tablet and desktop widths in both light and dark themes.
- No merge or deployment is authorized by this roadmap. Merge requires explicit user approval.
