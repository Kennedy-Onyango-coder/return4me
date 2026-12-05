# Paste everything below this line into ChatGPT

You are working on the live production app in the GitHub repository `Kennedy-Onyango-coder/return4me` (served at https://www.return4me.co.ke). The stack is React 19 + Vite 6 + Tailwind CSS v4 + Express, with client routing in `src/App.tsx` and `src/utils/publicRoutes.ts`.

## The task

Replace the visual design of every page with the approved redesign so the live site looks and moves **exactly** like the mockup. Functionality must stay exactly as it is today.

The design source of truth is the folder `design/return4me-design-handoff/` in the repo (or the uploaded `return4me-design-handoff.zip`). Before doing anything, read these files in full:

1. `design/return4me-design-handoff/README.md`
2. `design/return4me-design-handoff/IMPLEMENTATION_SPEC.md`: the build spec. Follow it.
3. `design/return4me-design-handoff/DESIGN_TOKENS.md`
4. `design/return4me-design-handoff/mockup-source/*.dc.html`: the 10 artboards' real source (markup, CSS, copy, states, motion)
5. `design/return4me-design-handoff/styles/r4m-ui.base.css` and `styles/pages/*.css`: the mockup's CSS, already merged and scoped under `.r4m-ui`

Then also read `docs/redesign-implementation-roadmap.md` and the focused roadmap and tests for each feature you touch.

## Rules you must follow

1. **Copy, don't interpret.** Port each artboard's markup into the matching React component as faithfully as JSX allows: same element structure, same class names, same inline values, same copy, same SVGs. Use the provided CSS files unchanged. Never round values to Tailwind steps, never swap fonts, colours, radii, shadows, spacing or easing for "close enough" ones.
2. **The earlier redesign batches (2 to 6A) were approximations built from PNG screenshots.** Where a page doesn't match the source files, rebuild it from the source. Remove the old approximation CSS for a page once that page has moved to `.r4m-ui`.
3. **Reproduce every animation and hover effect** listed in section 6 of `IMPLEMENTATION_SPEC.md`, with the exact durations, delays and easing, and keep the `prefers-reduced-motion` behaviour.
4. **Keep all functionality.** Reuse existing state, hooks, API calls, validation, routing, auth, claims, payments, uploads, OTP, custody, handover, payout, admin pause/re-auth/audit controls. Restyle them; never replace a working flow with static mockup content. Sample values in the mockup (`renderVals()` data, names, codes, amounts) are placeholders: bind them to real data.
5. **Where the mockup and the real app disagree, follow section 7 of the spec**: the mockup decides the look, the app decides behaviour and data (for example: sign-in is phone + emailed one-time code, not password; alerts are email only; fees come from the server).
6. **Privacy is non-negotiable.** Sensitive documents never show a photo publicly: use the sensitive tile exactly as designed. Masked values come from the server's public DTOs.
7. **Accessibility:** keep visible keyboard focus, labels, 44px touch targets and contrast. If an old guard test conflicts with the approved design values, update the test deliberately with a comment instead of changing the design.
8. **Work in the batches from section 9 of the spec (R0 to R5), one pull request per batch.** For each batch: audit the current `main`, implement, run `npm run lint`, `npm test`, `npm run build`, `npm run audit:browser`, `npm run audit:responsive` and the secret guard, take Playwright screenshots of each changed route at 1440px and 390px and compare them against the mockup PNGs, then merge only when every check passes on the exact commit.
9. Don't run migrations, change production config, change payment/payout policy, widen roles or deploy manually.
10. After each batch, report: what changed, files, commit, CI run, screenshots compared, any differences you could not resolve and why, and the live URL to check. **Then stop and wait for my review before starting the next batch.**

## Start now

Begin with batch **R0 (foundation)**:
- add the fonts and the `src/styles/r4m-ui/` CSS from the handoff folder, imported after Tailwind in `src/index.css`;
- build the shared components in `src/components/r4m/` listed in section 5 of the spec, starting with `R4mPage`, `PublicNav`, `PublicFooter`, `Button`, `Pill`, `LiveDot`, `ItemCard` and `ItemMedia`;
- switch the site-wide public nav and footer to the new components;
- update `docs/redesign-implementation-roadmap.md` so the design source of truth is `design/return4me-design-handoff/`, and add the R0 to R5 batch ledger.

First, reply with a short plan for R0 listing the exact files you'll add or change and any existing tests you expect to update. Then implement it.
