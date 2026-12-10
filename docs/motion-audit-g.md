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
