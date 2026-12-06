# Paste everything below into ChatGPT (replaces CHATGPT_MASTER_PROMPT.md for all remaining work)

The R0–R3 pages are not matching the approved design. The cause: the earlier batches kept the old page structure and added CSS written by eye. This time you will **paste the mockup's exact markup into each component and wire data into it**. You are not allowed to redesign, re-layout or "approximate".

## Where the exact design lives (all in `design/return4me-design-handoff/`)

- `reference/jsx/<Board>--<state>.tsx`: the **exact rendered markup** of every screen and state as a React component: same elements, same class names, same inline `style` objects, same copy and SVGs. 43 states. `{/* bind: ... */}` comments mark sample text that must become real data. `/* onClick -> name */` comments mark where the mockup had a handler.
- `reference/html/<Board>--<state>.html`: the same screen as a standalone page. Open it in a browser to see the target.
- `reference/states.json`: state → live route list.
- `styles/`: the mockup CSS. Keep unchanged. Do not add "override" CSS to fix a mismatch: fix the markup instead.
- `mockup-source/*.dc.html`: the original source (for motion and logic).
- `tools/design-parity.mjs` + `tools/parity.config.mjs`: pixel comparison of every state against the live page.
- `SocialPosts.dc.html` (in `mockup-source/`) + `GAP_AUDIT.md`: the social post templates and the list of areas with no design yet.

## The method, for every page (do this exactly)

1. Open `reference/jsx/<Board>--<state>.tsx` for each state of the page.
2. **Replace the page's JSX markup with that markup**, keeping the existing component's hooks, state, API calls and validation. Where the existing component renders different things per state (steps, tabs, empty/loading/error), merge the reference states into one component with conditionals; the markup of each branch must stay identical to its reference file.
3. Replace each `{/* bind */}` sample value with the real value. Repeat repeated blocks (cards, rows) with `.map()` using the first instance's markup unchanged.
4. Attach handlers (`onClick`, `onChange`, form submit) to the elements the reference marks. Do not change element types or classes to do it. Wrap inputs only if needed, never restyle.
5. Delete the old markup and any CSS only it used. Do **not** keep old Tailwind classes on mockup elements.
6. Run `node design/return4me-design-handoff/tools/design-parity.mjs --only <Board>`. Fix the markup until every state passes at 1440px and 390px. A fail means your markup differs from the reference; look at `artifacts/design-parity/<state>.diff.png` (red = different).

## Rules

- No new CSS files, no `*-overrides.css`, no Tailwind utilities on mockup elements. If something looks wrong, the markup differs from the reference.
- Don't rename classes, reorder elements, change inline style values, round numbers, or swap fonts.
- Keep motion: the keyframes and `animation`/`transition` values are already in the styles and inline styles. Don't remove them. Keep `prefers-reduced-motion`.
- **The app wins on behaviour and data, in these cases only:** sign-in is phone → emailed one-time code (the reference already shows this); alerts are email only; fees, names, codes and amounts come from the server; sensitive items never show a photo and show only server-masked values; keep admin pause/re-auth/audit and agent OTP/custody checks.
- Where the live app has a state the mockup doesn't (see `GAP_AUDIT.md`), build it from the same components, tokens and class patterns. Don't invent a new look. List each one in your report.
- `parity.config.mjs`: for each state, fill in `route`, `setup` (mock API with `page.route`, set the auth cookie) and `after` (click to the tab or step) so the live page shows the mockup's sample data. Masks only for QR codes and timestamps; never mask a whole section.
- Work in the order: R0–R3 pages again from the references (Home, Browse, Item, Report lost, Report found, Become agent, Sign in, Account), then Agent, Admin, then Social. One PR per page group. **Stop after each PR and wait for my review.**
- CI: `npm run lint`, `npm test`, `npm run build`, `npm run audit:browser`, `npm run audit:responsive`, the secret guard, and `design-parity.mjs` (add it as a CI job on the merge commit; the report folder is uploaded as an artifact). Don't merge with a parity FAIL.

## Social post templates (after the pages)

Implement templates 1 (found item), 2 (found document), 4 (reunited) from `mockup-source/SocialPosts.dc.html`, following section 6 of `GAP_AUDIT.md`:

1. First, in its own small PR: fix the `\\n` bug in `src/services/social.ts` (reunited posts print a literal `\n\n`), with a test that no caption contains a backslash.
2. Render the post image by drawing the template's HTML (the `.post` markup in the file) with fonts loaded first. Keep the Admin preview and the published image identical. Feed 1080×1350, square 1200×1200, story 1080×1920.
3. Documents never carry any photo, not even blurred. Use the lock tile. Clues only from the public recognition service.
4. Captions follow the per-platform structure in the file's `cap()` function. Add alt text and the short `/item/<ref>?utm_source=<platform>` link with QR code.
5. Keep per-platform Admin approval, image hashing and take-down on handover unchanged.
6. Do not build templates 3 (lost) or 5 (weekly roundup) until I approve the new publishing features.

## Start now

Do not touch anything else. Start with **Home**: reply with the list of files you'll change, then rebuild `HomeView`/`HomeMockupSections`/`HomeMarketplace`/nav/footer from `reference/jsx/Main--default.tsx`, run the parity check, and report the parity table and the diff images for any state that isn't at 0–2%.
