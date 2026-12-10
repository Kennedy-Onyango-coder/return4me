# Group G motion audit — StaffAuth and Support

Source of truth: `design/return4me-design-handoff/styles/pages/staff-auth.css` and
`styles/pages/support.css`. Both source sheets were inspected; they contain the same
motion declarations and keyframes. The mirrored `src/styles/r4m-ui/pages/*.css`
copies are not edited.

This is an implementation audit, not a parity claim. The CSS sheets define the values
below; the live computed values are **NOT YET MEASURED** because the relevant artboard
classes have not all been wired to live markup and this session has no Chromium
computed-style runner. A value in the source column must not be mistaken for a live
computed value.

## Animation declarations

| Mockup selector family | CSS animation value | Live computed value | Status |
|---|---|---|---|
| `.rv` | `r4m-rise .6s cubic-bezier(.2,.7,.2,1) both` | Not measured | Missing live class mapping |
| `.scan` | `r4m-scan 2.4s ease-in-out infinite` | Not measured | Missing live class mapping |
| `.pop` | `r4m-pop .7s cubic-bezier(.2,.7,.2,1) both` | Not measured | Missing live class mapping |
| `.code span` | `r4m-flip .5s cubic-bezier(.2,.7,.2,1) both` | Not measured | Missing live class mapping |
| staged entry selector | `r4m-rise .55s cubic-bezier(.2,.7,.2,1) both` | Not measured | Missing live class mapping |
| spinner selector | `r4m-spin 1s linear infinite` | Not measured | Existing spinner must be measured in route context |
| pulse selector | `r4m-pulse 2s ease-out infinite` | Not measured | Missing live class mapping |
| fade selector | `r4m-fade .25s both` | Not measured | Missing live class mapping |
| compact pop selector | `r4m-pop .4s cubic-bezier(.2,.7,.2,1) both` | Not measured | Missing live class mapping |
| reduced-motion rules | `none!important` | Not measured | Must verify at emulated reduced motion |

## Transition declarations

| Mockup property/value | Live computed value | Status |
|---|---|---|
| `color .2s,background .2s` | Not measured | Missing element mapping |
| `transform .2s,background .2s,box-shadow .25s,border-color .2s` | Not measured | Missing element mapping |
| `transform .25s` | Not measured | Missing element mapping |
| `border-color .2s,box-shadow .2s` | Not measured | Missing element mapping |
| `all .4s` | Not measured | Missing element mapping |
| `width .6s cubic-bezier(.2,.7,.2,1)` | Not measured | Missing element mapping |
| `border-color .3s,background .3s` | Not measured | Missing element mapping |
| `all .25s` | Not measured | Missing element mapping |
| `background .2s,color .2s` | Not measured | Missing element mapping |
| reduced-motion override | `none!important` | Not measured | Must verify at emulated reduced motion |

Keyframes present in each source sheet: `r4m-scan`, `r4m-pop`, `r4m-flip`,
`r4m-fade`, and `r4m-spin` (the stylesheet contains repeated declarations
for some keyframe names in separate component states).

## Required remaining work

1. Wire each state to the drawn element classes without editing reference markup or
   source page CSS.
2. Add a browser test that navigates to key StaffAuth and Support states and asserts
   computed `animationName` and `transitionProperty`, including
   `prefers-reduced-motion: reduce`.
3. Populate this table with actual computed values and mark every row PASS only after
   Chromium has measured it. Zero missing mappings is a hard gate.

## Implementation update

The live AdminView authentication card now carries `.rv`, and the existing AgentView
is wrapped in an App-owned `.rv` container without editing AgentView. The Group G
override maps those live elements to the `r4m-rise .6s cubic-bezier(.2,.7,.2,1) both`
animation. The same override maps live text inputs and buttons to drawn transitions
and supplies a scoped reduced-motion override. Support legal content has a width
bridge only; its state-specific entrance/transition classes still need mapping.

The new `groupGMotionContract.test.ts` asserts source declarations, live class
wiring and reduced-motion rules. This is a source-contract test, **not** a browser
computed-style test. The computed values remain NOT MEASURED; the full motion gate
is not passed. The remaining scan/pop/flip/spin/pulse/fade/dialog/toast effects must
be connected to the actual states that contain those elements, then verified in
Chromium.

## Complete selector inventory and live mapping status

The source selectors below are present in BOTH StaffAuth and Support page CSS. The
computed values are checked by the Chromium audit script added at
`scripts/audit-browser.mjs` for the live entry/Help elements. Any selector not listed
as measured remains a missing motion mapping; the source-contract Vitest test does
not mark it as a computed-style pass.

| Mockup selector | Source value | Live element / current status |
|---|---|---|
| `.rv` | `animation: r4m-rise .6s cubic-bezier(.2,.7,.2,1) both` | Admin auth card, agent entry wrapper, Help/Privacy/Terms roots; computed-style assertion added |
| `.rv` (staged) | `animation: r4m-rise .55s cubic-bezier(.2,.7,.2,1) both` | Not separately represented in live markup; missing |
| `.scan` | `animation: r4m-scan 2.4s ease-in-out infinite` | No live scan element in the audited states; missing |
| `.pop` | `animation: r4m-pop .7s cubic-bezier(.2,.7,.2,1) both` | No mapped live pop element yet; missing |
| `.code span` | `animation: r4m-flip .5s cubic-bezier(.2,.7,.2,1) both` | Agent code is an input, not the drawn digit-span element; missing |
| `.spin` | `animation: r4m-spin 1s linear infinite` | Existing Spinner uses its own class; not yet mapped to `.spin` |
| `.pulse` | `animation: r4m-pulse 2s ease-out infinite` | Existing loading pulse not yet mapped |
| `.scrim` | `animation: r4m-fade .25s both` | Dialog scrim mapping not yet confirmed |
| `.dlg` | `animation: r4m-pop .4s cubic-bezier(.2,.7,.2,1) both` | Dialog mapping not yet confirmed |
| `.toast` | `animation: r4m-pop .4s both` | Toast mapping not yet confirmed |

| Mockup selector | Source transition | Live element / current status |
|---|---|---|
| `.links a` | `color .2s,background .2s` | PublicNav is outside Support root; no computed mapping yet |
| `.btn` | `transform .2s,background .2s,box-shadow .25s,border-color .2s` | StaffAuth buttons use shared Button; Support CTA buttons mapped by scoped override |
| `.btn .arr` | `transform .25s` | No live `.arr` arrow class; missing |
| `.in` | `border-color .2s,box-shadow .2s` | StaffAuth inputs mapped by scoped input selector; computed assertion added |
| `.stp .c` | `all .4s` | No live `.stp .c` stepper class; missing |
| `.bar i` | `width .6s cubic-bezier(.2,.7,.2,1)` | No live `.bar i` progress bar; missing |
| `.drop` | `border-color .3s,background .3s` | No live drop-zone in StaffAuth/Support states; missing |
| `.agentopt` | `all .25s` | Agent entry mode selector mapping not yet confirmed |
| `.tab` | `background .2s,color .2s` | Artboard-only screen selectors are DRAWN-NOT-LIVE; no live selector |
| `.in` (second declaration) | `border-color .2s,box-shadow .2s` | Same input selector; cascade duplicate retained |
| reduced motion | `animation:none!important; transition:none!important` | Scoped override exists for StaffAuth; Support page CSS retains its reduced-motion rule |

### Computed-style test

The existing Chromium browser acceptance script now navigates to the signed-out admin
gate, signed-out agent entry and Support Help page, asserts `getComputedStyle(...).animationName`
and `transitionProperty` on the live `.rv`/input/button elements, then emulates
`prefers-reduced-motion: reduce` and asserts animation `none` and zero transition
durations. This is a real browser computed-style test, not the source-contract test.
It has not yet been confirmed green in a completed CI run.

**Motion gate remains open:** scan, pop, flip, spinner, pulse, scrim, dialog, toast,
stepper, progress-bar, drop-zone and artboard-tab effects are not yet all represented
on their live counterparts. No zero-missing motion claim is made.
