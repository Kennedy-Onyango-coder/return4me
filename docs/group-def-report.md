# Groups D–F visual parity — interim report

Branch `group-def-visual-fix`, cut from `main` `8720ca7`. No PR merged, no force-push.

## 1. Branch integration

| branch | commits not in `main` | taken as |
|---|---|---|
| `origin/group-e-claimant-account` | 27 | merge `06c5dd2` (one doc conflict: kept this branch's registry, which already carried the group E text plus the later GROUP F section) |
| `origin/group-d-auth-agent-entry` | 65 | merge `9598ab1` (doc duplicate hunk + `index.css` import order; `entry-overrides.css` then `claimant-overrides.css`) |

The D branch was cut at `6f896c04`, before the reference alteration `3374db03`, and had
already restored the split `/sign-in` shell. Its audit conclusion — that the drawn phone
field, code step and register form are "DRAWN-NOT-LIVE" and must be removed — is
**reversed here**, per the rule that a drawn element which existing live code can back
must be built.

## 2. Reference drawings restored from `6f896c04`

| file | before | after |
|---|---|---|
| `reference/jsx/Auth--sign-in.tsx` | 41 | 66 |
| `reference/jsx/Auth--sign-in-code.tsx` | 41 | 82 |
| `reference/jsx/Auth--register.tsx` | 41 | 98 |
| `reference/html/Auth--sign-in{,-code}.html`, `Auth--register.html` | truncated | 59 / 60 / 61 |
| `mockup-source/Auth.dc.html` | truncated | 101 |

Restored: "Welcome back", the `tabs` / `thumbk` Sign in–Register switch, the phone field
with `07XX XXX XXX`, "Send sign-in code", the code step, the register form and the
"Tracking a claim needs a Return4me account…" note. `pages/*.css` was **not** edited —
design and `src` copies stay byte-identical (11 lines) and `r4mFoundation` is unchanged.

## 3. `/sign-in` rebuilt on the real customer flow

`SignInView.tsx` opened with "It never authenticates, stores credentials or requests a
code". It is now the drawn split page (`data-r4m-page="auth"` from `R4mPage`, `.kb` photo
half, `.tabs` + `.thumbk`, `.in` fields, `.btn btn-p`) whose controls call **the flow
`/account` already runs**:

| drawn control | live call | same rule as |
|---|---|---|
| Sign in → phone → "Send sign-in code" | `POST /api/customer/login` `{ phone }` | `CustomerAccountView.tsx:146-151` |
| code step → "Verify and sign in" | `POST /api/customer/login/verify` `{ phone, code }`, then hand off to `/account` (cookie session resolves there) | `:222-239` |
| "Resend code" | `POST /api/customer/login` `{ phone }` | `:191-202` |
| Register → full name / phone / email → "Create account" | `POST /api/customer/register` `{ fullName, phone, email }` → terminal "check your email" state (registration is not a session) | `:142-169` |

No new endpoint, no changed validation or rate limit, no storage, no bearer token. The
phone normaliser is the same `toE164Kenyan` mirror. "Agent sign in" / "Apply to become an
agent" hand off to `/agent_portal` unchanged; admin stays at `/console`. Every live-only
sentence (Owner/Claimant description + bullets, Agent description, vetting sentence,
"Not an agent yet?") was kept verbatim inside the drawn column.

Copy correction: the restored artboard's "Owners, finders, agents and administrators all
sign in here…" is not true (admins use `/console`, agents `/agent_portal`); it now reads
"Customers and claimants sign in with a phone number and a one-time code. Agents and
administrators have their own secure pages." Structure and type scale unchanged.

Motion now applied by the drawn root: `.rv` → `r4m-auth-rise` (.55s), `.kb` →
`r4m-auth-kb` (10s), `.tabs button` colour (.3s), `.thumbk` transform (.45s), `.in`
border/shadow (.2s), `.btn` transform/background/box-shadow.


## 4. Guards re-pinned (no behavioural assertion dropped)

| test | change |
|---|---|
| `publicNavigation.test.ts` | was pinned to `Continue as Owner / Claimant` / `Continue as Agent` and `not.toMatch(/fetch\(/)`; now asserts the drawn labels plus a **stronger** contract — the chooser's `/api/customer/*` sequence must equal the gate's (`register`, `login`, `login`, `login/verify`) and it may not use `localStorage`/`sessionStorage`/`document.cookie`/bearer/`*_token` |
| `customerAuthUx07.test.ts` | the colour-literal and type/radius/elevation rules moved to `TOKEN_SURFACES` (gate + activation) because the drawn page paints the artboard's own values; the chooser keeps every security rule and gains an artboard assertion (`data-r4m-page="auth"`, `#0B3B26`) |
| `r3PublicJourneyArtboard.test.ts` | `SignInView` keeps `fade-in rv` on the drawn root (also what runs the drawn rise) |

Verified: `npm run lint` 0 · `npm run build` 0 · 6 guard files / 88 tests, 0 failures
(`groupDPublicEntryArtboards`, `becomeAgentUx10`, `r3PublicJourneyArtboard`,
`accountGateAndWizard`, `customerAuthUx07`, `publicNavigation`).

## 5. Parity: not yet measured — no figure invented

The harness still holds the D branch's `skip:` reasons for the six boards it chose not to
build, and every `Agent--*` / `AgentStates--*` frame is still `SKIPPED`. A `skip:` line is
only removable once the board passes, so none were removed.

| state | 1440 | 390 | status |
|---|---|---|---|
| `Auth--sign-in`, `Auth--sign-in-code`, `Auth--register` | — | — | drawn structure live; measurement pending |
| `BecomeAgent--default` | — | — | D port merged; not re-measured against 2153 / 4077 px |
| `Claimant--*` (6) | — | — | E port merged; not re-measured |
| `Agent--*`, `AgentStates--*` | — | — | still SKIPPED (Group F) |

## 6. Remaining, in order

1. Measure the three Auth frames full-page at 1440/390 against the restored drawings; the
   live column adds two live-only account blocks the drawing lacks, so either compact them
   or record them as a drawing correction and re-measure.
2. `/account` signed-out gate: mount the same drawn panel (extract
   `requestCode`/`resendCode`/`verifyCode` into one shared module used by both surfaces).
3. `BecomeAgent--default` to the drawn frames (hero, framed photo + badge, three "Why
   join" cards, four-step rail + "What you'll need", drawn FAQ with slide).
4. Group E six states re-measure.
5. Group F sections 2–5, then `AgentStates--vetting` and `AgentStates--payout-pending`,
   then replace `skip:` with real per-section measurement.
6. `docs/motion-audit.md` + one motion test per board; `docs/audit/auth-flow.md` (§3 above
   is its draft).
