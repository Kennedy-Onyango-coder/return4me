# Motion audit

The pixel harness photographs the drawing and the page **at rest**. Every
entrance, hover, transition and countdown is therefore invisible to it: a page
that renders the drawn pixels and never moves is a PASS. This document is the
other half of parity â€” the trace from what each artboard declares to what the app
actually runs.

Method, per drawn token, three questions:

1. **Declared** â€” the `@keyframes` or `transition` in
   `design/return4me-design-handoff/mockup-source/<Board>.dc.html`.
2. **Ruled** â€” the implemented counterpart in `src/styles/r4m-ui/**` (page CSS
   loads after `base.css`, so its values win where the drawing's differ).
3. **Carried** â€” the element in `src/components/**` that actually has the class.

A token is **APPLIED** only when all three exist. A rule with no element is dead
CSS and is recorded as **NOT APPLIED**; a drawn token with no rule is a gap. Both
count as missing, which is what "zero missing" means below.

The drawn inventory is reproducible â€” it prints, per board, every declared
`@keyframes` and every motion class the markup carries:

```bash
node -e "const fs=require('fs'),p=require('path');const d='design/return4me-design-handoff/mockup-source';for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.html'))){const t=fs.readFileSync(p.join(d,f),'utf8');const kf=[...new Set((t.match(/@keyframes\s+([A-Za-z0-9_-]+)/g)||[]).map(s=>s.split(/\s+/)[1]))];const cl=new Set();for(const m of t.match(/class=\"([^\"]*)\"/g)||[])for(const c of m.slice(7,-1).split(/\s+/))if(/^(rv|kb|bob|d[1-4]|pulse|thumbk|bar|stp|mq|dashline|float|spin|dot|lift)$/.test(c))cl.add(c);console.log(f,'|',kf.join(',')||'-','|',[...cl].join(',')||'-');}"
```

All nineteen boards carry their own `@media (prefers-reduced-motion:reduce)`
block, which is the intent the implementation has to honour â€” see *One switch*
below.

## Batch 1 â€” Group D (`/sign-in`, `/become-an-agent`)

### Auth â€” 4 of 4 drawn tokens applied, plus the paths a still cannot show

| Drawn token | Drawing | Implemented rule | Carried by | Verdict |
|---|---|---|---|---|
| `rise` â€” 16px up, `.55s` `cubic-bezier(.2,.7,.2,1)` | `Auth.dc.html:31-32` | `pages/auth.css:8-9` (`r4m-auth-rise`) | `SignInView.tsx:314,410,472` â€” the form (sign-in and register share it), the code step, the pending panel | APPLIED |
| `kb` â€” `scale(1.1)` to `1` over 10s on the photo | `Auth.dc.html:33-34` | `pages/auth.css:10-11` (`r4m-auth-kb`) | `SignInView.tsx:236` on the Nairobi photograph | APPLIED |
| `.thumbk` â€” `transform .45s` slide | `Auth.dc.html:30` | `pages/auth.css:7` | `SignInView.tsx:281` (`transform: thumbShift`) | APPLIED |
| Reduced motion â€” everything off | `Auth.dc.html:35` | `base.css:64` | every `.r4m-ui` node | APPLIED |

Two motions are **LIVE-ONLY** and deliberate, because a drawing cannot show them:

- the active tab's `color .3s` change (`pages/auth.css:5-6`) â€” the drawing only
  paints the end state (`button.on`), the page eases into it;
- the keyboard path â€” roving `tabIndex`, `ArrowLeft`/`ArrowRight` and focus
  hand-off (`SignInView.tsx:93-100,280-310`), which is why the thumb's slide is
  state-driven rather than a class toggle.

Hover and focus inside the board are the shared vocabulary, not a per-page copy:
`.btn-p:hover` lift (`base.css:23`), `.in:focus` 4px ring (`base.css:44`), and the
Auth `.btn` / `.in` transitions (`pages/auth.css:2-3`). All of it is pinned by
`src/__tests__/groupDAuthMotion.test.ts`, so a restyle that drops a class fails a
test instead of quietly flattening the board.


### BecomeAgent — 5 of 5 drawn tokens applied

| Drawn token | Drawing | Implemented rule | Carried by | Verdict |
|---|---|---|---|---|
| `rise` on the hero, at `.9s` | `BecomeAgent.dc.html:38` | `pages/become-agent.css:5` (`r4m-rise`) | `BecomeAgentView.tsx:121-133` — `.rv` on eyebrow, `h1.d.rv.d1`, `p.ba-lead.rv.d2`, `div.ba-actions.rv.d3` | APPLIED |
| `d1`/`d2`/`d3` stagger (.1/.2/.3s) | `BecomeAgent.dc.html:39` | `pages/become-agent.css:6-8` | `BecomeAgentView.tsx:122,125,129` — `d1` on h1, `d2` on lead, `d3` on CTA row | APPLIED |
| `lift` on the three "Why join" cards | `BecomeAgent.dc.html:40` | `pages/become-agent.css:3-4` | `BecomeAgentView.tsx:160` — `ba-card lift` ×2, `ba-card ba-card-dark lift` ×1 (middle dark) | APPLIED |
| `slide` on an opened FAQ answer (`.4s ease`) | `BecomeAgent.dc.html:53-54` | `pages/become-agent.css:16-17` (`.faq p` → `r4m-become-agent-slide`) | `BecomeAgentView.tsx:234` — `.faq open` on first answer, answer `p` carries slide | APPLIED |
| `kb` on the handover photo | `BecomeAgent.dc.html:40-41` | `base.css:85` (`r4m-kb`, 8s, `scale(1.08)`→`1`) | `BecomeAgentView.tsx:137` — `className="kb"` on the hero photograph | APPLIED |

All five tokens are carried by classes the view already writes, so the CSS that was waiting for them is no longer dead. Reduced motion is covered by the drawing's `@media (prefers-reduced-motion:reduce)` (`BecomeAgent.dc.html:56`), `base.css:64` (everything off under `.r4m-ui`), and `r3-public-overrides.css:12` which names `become-agent` in its collapse block.

`src/__tests__/groupDBecomeAgentMotion.test.ts` pins every class against the drawing, so a restyle that drops one fails a test instead of quietly flattening the board.

## The rest of the boards â€” inventory extracted, trace outstanding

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
| DarkMode | rise, scan, pop, flip, fade, spin, pulse | â€” |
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

1. the drawing declares the intent â€” `@media (prefers-reduced-motion:reduce)` in
   each `mockup-source/*.dc.html`;
2. `base.css:64` neutralises everything under `.r4m-ui`
   (`animation:none!important;transition:none!important`);
3. `entry-overrides.css:709-716` collapses what the public entry boards add on top
   to `.01ms` for a single iteration.

Nothing in the Group D boards is driven by a JavaScript timer except the drawn
resend countdown (`SignInView.tsx:73-80`), which is a real clock rather than
decoration and stops at zero. `App.tsx:1211` reads the same media query before it
scrolls, so no motion escapes the preference.


