# Group G motion audit — StaffAuth and Support

Sources of truth: `design/return4me-design-handoff/styles/pages/staff-auth.css`,
`styles/pages/support.css`, and all 18 unchanged generated reference JSX files.
The two page CSS sheets carry the same animation/transition declarations and
keyframes; their page-root selector differs. The copied sheets remain byte-identical.

## Reference state inventory

The generated JSX class inventory was checked for all 18 states:

- StaffAuth (8): `admin-password`, `admin-2fa`, `admin-error`,
  `admin-locked`, `admin-expired`, `agent-phone`, `agent-code`,
  `agent-error`.
- Support (10): `help`, `privacy`, `terms`, `activate-loading`,
  `activate-success`, `activate-expired`, `agent-activated`,
  `not-found`, `crash`, `offline`.

Reference motion-bearing class presence:
- `.rv` appears in all eight StaffAuth states. It does not appear in the
  generated JSX for any Support state; Support's unused `.rv` CSS declaration
  is therefore not a live Support animation requirement.
- `.spin` appears in `activate-loading` only.
- `.btn` appears in all StaffAuth and Support references.
- `.in` appears in StaffAuth and the Help search control.
- `.links a` appears in Support references. The live app uses button-backed
  navigation in the same `.links` strip; the base stylesheet supplies the
  equivalent color/background transition.
- `.tab` appears only in the repeated `SCREEN` state-picker strips. These are
  artboard navigation controls with no production route/state-forcing behaviour.
  They are classified DRAWN-NOT-LIVE and intentionally not rendered in the app.

## Animation inventory

| Mockup selector | Source declaration / keyframe | Reference states | Live mapping / status |
|---|---|---|---|
| `.rv` | `r4m-rise .6s cubic-bezier(.2,.7,.2,1) both`; later cascade declaration `r4m-rise .55s cubic-bezier(.2,.7,.2,1) both` | All 8 StaffAuth states | Admin auth card and App-owned signed-out AgentView wrapper. Group G override uses the final 550ms cascade value. Chromium checks animation name and duration on /console and /agent_portal. |
| `.spin` | `r4m-spin 1s linear infinite` | Support `activate-loading` | Shared Loader2 status icon on both activation components is mapped to 1s spin. Browser audit holds the activation request pending with a test-only fetch stub and checks computed animation plus reduced motion. |
| `.scan` | `r4m-scan 2.4s ease-in-out infinite` | None of the 18 generated JSX states | Not applicable to Group G references; no scan element is drawn in these states. |
| `.pop` | `r4m-pop .7s cubic-bezier(.2,.7,.2,1) both` | None | Not applicable; no `.pop` element in the 18 states. |
| `.code span` | `r4m-flip .5s cubic-bezier(.2,.7,.2,1) both` | None | Not applicable; staff code entry is a single input, not digit spans. |
| `.pulse` | `r4m-pulse 2s ease-out infinite` | None | Not applicable; no pulse element in these states. |
| `.scrim` | `r4m-fade .25s both` | None | Not applicable; no scrim in the 18 states. |
| `.dlg` | `r4m-pop .4s cubic-bezier(.2,.7,.2,1) both` | None | Not applicable; no dialog in the 18 states. |
| `.toast` | `r4m-pop .4s both` | None | Not applicable; no toast in the 18 states. |

Keyframes retained from the source CSS: `r4m-rise`, `r4m-scan`,
`r4m-pop`, `r4m-flip`, `r4m-fade`, and `r4m-spin`. The `r4m-pulse`
animation name is retained where defined by the foundation stylesheet; no
Group G reference state invokes it.

## Transition inventory

| Mockup selector | Source transition | Reference states | Live mapping / status |
|---|---|---|---|
| `.links a` | `color .2s,background .2s` | All 10 Support states | Live `.links button` navigation uses the matching base.css transition. Chromium audit checks a real public-nav control on /help. |
| `.btn` | `transform .2s,background .2s,box-shadow .25s,border-color .2s` | All 18 states | StaffAuth controls and Support buttons/links receive equivalent transition properties in Group G overrides. Chromium checks input/button/anchor controls on representative live routes. |
| `.btn .arr` | `transform .25s` | None | Not applicable; no arrow child class in any Group G reference. |
| `.in` | `border-color .2s,box-shadow .2s` | StaffAuth and Help | StaffAuth inputs and live Help search input are mapped. Privacy's live-only erasure form retains its own accessible controls and receives the same input transition without removing its handlers. |
| `.stp .c` | `all .4s` | None | Not applicable; no stepper in Group G references. |
| `.bar i` | `width .6s cubic-bezier(.2,.7,.2,1)` | None | Not applicable; no progress bar in Group G references. |
| `.drop` | `border-color .3s,background .3s` | None | Not applicable; no drop target in Group G references. |
| `.agentopt` | `all .25s` | None | Not applicable; no agent option card in Group G references. |
| `.tab` | `background .2s,color .2s` | Repeated artboard-only SCREEN selectors | DRAWN-NOT-LIVE. No production screen-switcher is added. |

## Reduced motion and browser assertions

Both source page stylesheets disable animations and transitions under
`prefers-reduced-motion: reduce`. The Group G override retains the same
reduced-motion behaviour for StaffAuth and Support page scopes.

`scripts/audit-browser.mjs` performs real Chromium computed-style assertions:
- StaffAuth: admin and agent entry roots, 550ms rise, input transition.
- Support: Help button transition, live Navbar link transition, Privacy/Terms
  contents-rail link transition.
- Activation: test-only pending fetch fixtures hold the customer and agent
  activation pages in their loading state; the Loader2 spinner must compute to
  `r4m-spin`.
- Each tested element is checked again with reduced motion emulated; entrance
  animation/spinner must be `none`, and transition durations must be disabled.

These checks are automated acceptance coverage for representative rendered
routes, not a claim that every state has been reached in the browser. The
state-specific Admin 2-step/error/locked/expired and Agent code/error views
still require explicit browser fixtures before Group G's DONE GATE can pass.
The exact 1440px/390px design-parity harness results are also still required.
