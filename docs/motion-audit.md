# Motion audit

The pixel harness photographs the drawing and the page **at rest**. Every
entrance, hover, transition and countdown is therefore invisible to it: a page
that renders the drawn pixels and never moves is a PASS. This document is the
other half of parity — the trace from what each artboard declares to what the app
actually runs.

Method, per drawn token, three questions:

1. **Declared** — the `@keyframes` or `transition` in
   `design/return4me-design-handoff/mockup-source/<Board>.dc.html`.
2. **Ruled** — the implemented counterpart in `src/styles/r4m-ui/**` (page CSS
   loads after `base.css`, so its values win where the drawing's differ).
3. **Carried** — the element in `src/components/**` that actually has the class.

A token is **APPLIED** only when all three exist. A rule with no element is dead
CSS and is recorded as **NOT APPLIED**; a drawn token with no rule is a gap. Both
count as missing, which is what "zero missing" means below.

The drawn inventory is reproducible — it prints, per board, every declared
`@keyframes` and every motion class the markup carries:

```bash
node -e "const fs=require('fs'),p=require('path');const d='design/return4me-design-handoff/mockup-source';for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.html'))){const t=fs.readFileSync(p.join(d,f),'utf8');const kf=[...new Set((t.match(/@keyframes\s+([A-Za-z0-9_-]+)/g)||[]).map(s=>s.split(/\s+/)[1]))];const cl=new Set();for(const m of t.match(/class=\"([^\"]*)\"/g)||[])for(const c of m.slice(7,-1).split(/\s+/))if(/^(rv|kb|bob|d[1-4]|pulse|thumbk|bar|stp|mq|dashline|float|spin|dot|lift)$/.test(c))cl.add(c);console.log(f,'|',kf.join(',')||'-','|',[...cl].join(',')||'-');}"
```

All nineteen boards carry their own `@media (prefers-reduced-motion:reduce)`
block, which is the intent the implementation has to honour — see *One switch*
below.

## Batch 1 — Group D (`/sign-in`, `/become-an-agent`)

### Auth — 4 of 4 drawn tokens applied, plus the paths a still cannot show

| Drawn token | Drawing | Implemented rule | Carried by | Verdict |
|---|---|---|---|---|
| `rise` — 16px up, `.55s` `cubic-bezier(.2,.7,.2,1)` | `Auth.dc.html:31-32` | `pages/auth.css:8-9` (`r4m-auth-rise`) | `SignInView.tsx:314,410,472` — the form (sign-in and register share it), the code step, the pending panel | APPLIED |
| `kb` — `scale(1.1)` to `1` over 10s on the photo | `Auth.dc.html:33-34` | `pages/auth.css:10-11` (`r4m-auth-kb`) | `SignInView.tsx:236` on the Nairobi photograph | APPLIED |
| `.thumbk` — `transform .45s` slide | `Auth.dc.html:30` | `pages/auth.css:7` | `SignInView.tsx:281` (`transform: thumbShift`) | APPLIED |
| Reduced motion — everything off | `Auth.dc.html:35` | `base.css:64` | every `.r4m-ui` node | APPLIED |

Two motions are **LIVE-ONLY** and deliberate, because a drawing cannot show them:

- the active tab's `color .3s` change (`pages/auth.css:5-6`) — the drawing only
  paints the end state (`button.on`), the page eases into it;
- the keyboard path — roving `tabIndex`, `ArrowLeft`/`ArrowRight` and focus
  hand-off (`SignInView.tsx:93-100,280-310`), which is why the thumb's slide is
  state-driven rather than a class toggle.

Hover and focus inside the board are the shared vocabulary, not a per-page copy:
`.btn-p:hover` lift (`base.css:23`), `.in:focus` 4px ring (`base.css:44`), and the
Auth `.btn` / `.in` transitions (`pages/auth.css:2-3`). All of it is pinned by
`src/__tests__/groupDAuthMotion.test.ts`, so a restyle that drops a class fails a
test instead of quietly flattening the board.


### BecomeAgent — 0 of 5 drawn tokens applied

| Drawn token | Implemented rule | Carried by | Verdict |
|---|---|---|---|
| `rise` on the hero, at `.9s` | `pages/become-agent.css:5` | — nothing in `BecomeAgentView.tsx` has `rv` | NOT APPLIED (rule is dead) |
| `d1`/`d2`/`d3` stagger (.1/.2/.3s) | `pages/become-agent.css:6-8` | — | NOT APPLIED |
| `lift` on the three "Why join" cards | `pages/become-agent.css:3-4` | — the cards carry `r4m-agent-why-card` only | NOT APPLIED |
| `slide` on an opened FAQ answer (`.4s ease`) | `pages/become-agent.css:16-17` (selector `.faq p`) | — the view renders `r4m-agent-faq details/summary` | NOT APPLIED (selector mismatch) |
| `kb` on the handover photo | — no rule exists | — no class | NOT APPLIED (missing rule) |

Four of the five are one class away: the CSS is written and the markup never
adopted it. The fifth has no rule at all. This is the same board the BecomeAgent
restyle is still to do (drawn heights 2153px at 1440 and 4077px at 390), so the
motion goes in with that pass, in the drawn order — hero rise with the 1/2/3
stagger on the lead and the CTA row, `lift` on the three cards, `slide` on an
opened answer, and the photograph's slow push-in. Until then
`/become-an-agent` passes parity at rest and moves less than it is drawn to.


## The rest of the boards — inventory extracted, trace outstanding

Recorded as drawn tokens so the next batch starts from data. None of these has
been traced element by element yet, so this table makes **no** claim about them.

| Board | Drawn tokens (`@keyframes`) | Motion classes in the markup |
|---|---|---|
| Admin | rise, ring | `rv`x10, `d1`x2, `d2`x2, `d3`, `d4` |
| AdminOps | rise, ring, sl, fade0, fade, pop, spin, pulse | `rv`x6, `d1`, `d2`, `d3` |
| Agent | rise, shake | `rv`x14, `d1`x3, `d2`x3, `d3` |
| AgentStates | rise, scan, pop, flip, fade, spin, pulse | `pulse`x2 |
| Browse | rise, pulse | `rv`x5, `d1`, `d2`, `d3`, `dot`x3, `lift` |
| Claimant | rise, pulse, flip | `rv`x7, `d1`, `d2`, `d3` |
| ClaimantMore | rise, scan, pop, flip, fade, spin, pulse | `spin` |
| DarkMode | rise, scan, pop, flip, fade, spin, pulse | — |
| Emails | rise, scan, pop, flip, fade, spin, pulse | `rv` |
| FinderExtra | rise, scan, pop, flip, fade, spin, pulse | `pulse`x2, `spin` |
| ItemDetail | rise, pulse, slide | `rv`x2, `d1`, `dot` |
| Main | rise, pulse, kb, bob, mq, dash | `rv`x6, `dot`x4, `d1`-`d4`, `bob`, `mq`, `dashline`, `lift`x8 |
| ReportFound | rise, scan, pop, flip | `rv`x7, `bar` |
| ReportLost | rise, pop, draw | `rv`x5, `bar` |
| SocialPosts | rise, pulse, pop | `rv`x3, `d1`, `d2` |
| StaffAuth | rise, scan, pop, flip, fade, spin, pulse | `rv`x8 |
| Support | rise, scan, pop, flip, fade, spin, pulse | `spin` |

`Main` and `ItemDetail` carry the `.bob`, `.mq`, `.dashline` and `.bar` motions
the public pages already run through `base.css`; the dashboards' `rv`/`d` ladders
are the per-page rules in `src/styles/r4m-ui/pages/**`. Those are the traces the
next batch has to write down.

## One switch

Reduced motion is three layers and all three are needed:

1. the drawing declares the intent — `@media (prefers-reduced-motion:reduce)` in
   each `mockup-source/*.dc.html`;
2. `base.css:64` neutralises everything under `.r4m-ui`
   (`animation:none!important;transition:none!important`);
3. `entry-overrides.css:709-716` collapses what the public entry boards add on top
   to `.01ms` for a single iteration.

Nothing in the Group D boards is driven by a JavaScript timer except the drawn
resend countdown (`SignInView.tsx:73-80`), which is a real clock rather than
decoration and stops at zero. `App.tsx:1211` reads the same media query before it
scrolls, so no motion escapes the preference.

