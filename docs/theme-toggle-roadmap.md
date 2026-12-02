# Return4me icon-only theme toggle roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main` at `57efe8c7c4b264a6886bc87f2aaeeb6e736da2bd`  
**Feature branch:** `feat/icon-only-theme-toggle`

## UI-01 — Replace the three-way theme pill

### Source implementation
- [x] Replace the three-option Light / Dark / System pill with one 44px circular icon button.
- [x] Show a Moon icon in effective light mode and a Sun icon in effective dark mode.
- [x] Animate the icon rotation on theme change using the existing Motion dependency.
- [x] Respect the operating-system reduced-motion preference by disabling the rotation when requested.
- [x] Keep the control stateless: App continues to own the preference, persistence and root theme marker.
- [x] Preserve system preference semantics. A click while in System mode resolves the current effective appearance and opts into the opposite explicit mode.
- [x] Keep the control accessible with an action-oriented accessible name, title, pressed state, and a 44px touch target.
- [x] Reuse the shared component in the desktop navbar, compact header, mobile drawer and authenticated dashboard shell.
- [x] Add regression coverage for icon selection, single-button structure, rotation/reduced-motion behavior and explicit/system preference transitions.

### Acceptance and verification
- [x] Initial CI run #46845531236 analysed: TypeScript passed; Vitest reported 5 stale source-contract assertions (6,960 passed, 10 skipped). No application/runtime test failure was reported.
- [x] Repaired the stale assertions in `navbarControlVisibilityBatch1.test.ts`, `navbarPremiumRedesign.test.ts`, and `publicChromeUx02.test.ts`; they now assert one accessible Moon/Sun control, the 44px target, the animated rotation and absence of the obsolete segmented-control props/options.
- [x] Latest run #46847500877 isolated one remaining stale assertion in `publicChromeUx02.test.ts`: the drawer test still required the removed `fullWidth` prop (6,964 passed, 1 failed, 10 skipped; TypeScript passed; build/browser stages correctly skipped after test failure).
- [x] Replaced that assertion with a positive check for the shared icon-only `AppearanceControl` in the drawer and an explicit check that the obsolete `fullWidth` prop is absent.
- [ ] Exact-head GitHub Actions rerun after this final stale-contract repair: pending.
- [ ] TypeScript, full Vitest suite and frontend/server production build: pending CI.
- [ ] Browser keyboard/focus and responsive/route audits: pending CI.
- [ ] Manual visual review of light/dark transitions on mobile, tablet and desktop: pending.
- [ ] Local Windows verification: pending user pull.
- [ ] Merge: not authorised by this implementation request.
- [ ] Production deployment: not performed or authorised.

### Scope boundary
This is a presentation and preference-interaction change only. It does not alter authentication, roles, routes, APIs, database state, payments, or the canonical `return4me.appearance` storage key.
