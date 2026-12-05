# Return4me Design System

**Status:** authoritative as of **UX-01**. One visual language for the whole
platform: public pages, the authenticated workspace (account / agent / admin),
and every shared control.

This document is the reference for how Return4me looks on purpose. It describes
what exists in code today, where the single source of truth lives, and which
screens are still legacy (with the batch that will migrate them).

- Token source of truth: **`src/index.css`** (`@theme` + `:root` +
  `html[data-theme='dark']`).
- Shared primitives: **`src/components/ui/*`**, imported from
  `@/components/ui` (never reach into the individual files from a view).
- Guard tests: `src/utils/__tests__/designSystemTokens.test.ts`,
  `src/components/ui/__tests__/designSystemPrimitives.test.ts`,
  `src/utils/__tests__/contrastTokens.test.ts`,
  `src/__tests__/focusContract.test.ts`.

Nothing in this document is a new dependency or a new visual direction. It is
the consolidation of the brand the product already had: deep green, restrained
orange accent, warm cream/beige canvas, white/light surfaces, dark-mode
equivalents, real Return4me photography, Lucide iconography, and
**Bricolage Grotesque** (`--font-heading`) for display and heading roles, **Plus Jakarta Sans** (`--font-sans`) for body and interface text, and **JetBrains Mono** (`--font-mono`) for machine identifiers. This heading/body pairing follows the approved Return4me redesign artboards.

---

## 1. Typography

Ten named steps. **12px is the floor** — no normal visible Return4me UI uses
9px, 10px or 11px.

| Utility | Size / line-height | Role |
| --- | --- | --- |
| `text-caption` | 12 / 16 | labels, eyebrows, metadata, badges |
| `text-small` | 13 / 18 | dense secondary text, helper copy |
| `text-body` | 14 / 20 | default UI text (identical to `text-sm`) |
| `text-body-large` | 16 / 24 | long-form body copy |
| `text-heading` | 18 / 26 | card / dialog / section heading (`h2`) |
| `text-subsection` | 20 / 28 | subsection |
| `text-section` | 24 / 32 | section (identical to `text-2xl`) |
| `text-page` | 32 / 40 | page |
| `text-display` | 40 / 48 | display |
| `text-hero` | 48 / 56 | exceptional hero display only |

Weights: `400` body · `500` supporting/UI · `600` card headings · `700`
buttons and important labels · `800` major headings.

Rules:
- Foundation code uses the **named** steps, so there is one place to change
  type. A raw `text-[Npx]` in new code is a defect.
- The retired 28px `display` step had zero consumers and was moved onto the
  real 40/48 display step; it was never on the ladder.
- `text-lg` (18/28) and `text-heading` (18/26) are the same size with different
  leading — prefer `text-heading` for headings so the leading stays locked.

## 2. Spacing

The rhythm is Tailwind's 4px base — there is deliberately **no parallel
`--spacing-*` namespace**, because a token declared but never consumed lies
about being used. The convention is the numeric utility:

```
1 = 4    2 = 8    3 = 12   4 = 16   5 = 20   6 = 24
8 = 32   10 = 40  12 = 48  16 = 64  20 = 80
```

Favour the 8-point rhythm (`2/4/6/8/10/12/16/20`). Never invent a value
(`p-[13px]`, `gap-[7px]`) — pick the nearest step. Viewport-relative limits
(`max-h-[90vh]`) and deliberate control sizes (`min-h-[88px]` textarea) are not
spacing and are allowed.

## 3. Radius

| Utility | Value | Use |
| --- | --- | --- |
| `rounded-compact` | 6px | compact controls |
| `rounded-small` | 8px | small controls / compact surfaces |
| `rounded-standard` | 12px | **standard controls and cards (the default)** |
| `rounded-panel` | 16px | larger cards / workspaces |
| `rounded-hero` | 24px | major visual surfaces / hero containers |

Each value is byte-identical to the Tailwind default it replaces
(`md` 6 / `lg` 8 / `xl` 12 / `2xl` 16 / `3xl` 24), so adopting a token is a
rename, never a repaint. `rounded-full` is reserved for genuinely round
things: status pills (Badge), step dots and progress rails (Stepper), avatars,
icon buttons. Anything else is a defect.

## 4. Colour semantics

Semantic roles, defined in **both** `:root` and `html[data-theme='dark']`.
Screens consume roles, never screen-specific literals.

| Role | Purpose |
| --- | --- |
| `--appearance-background` | page canvas |
| `--appearance-surface` | card / control surface |
| `--appearance-surface-muted` | quiet surface (badge fill, empty state) |
| `--appearance-surface-elevated` | floating layer above the canvas |
| `--appearance-text-primary` / `-secondary` / `-muted` | text hierarchy |
| `--appearance-border` / `--appearance-border-strong` | structural separation |
| `--appearance-primary` / `-hover` / `-foreground` | primary action |
| `--appearance-accent` / `-hover` / `-foreground` | rare emphasis |
| `--appearance-success` / `-warning` / `-danger` / `-info` | status (+`-foreground`) |
| `--appearance-focus` | focus indicator |
| `--appearance-scrim` | dialog/modal backdrop |

Balance the screen as roughly **90% neutral surfaces and content, 8% green
hierarchy, 2% orange emphasis**. Orange is a meaningful accent, not decoration:
it is not used for every button, icon, badge, border and heading, and it is
never a text background — the text-safe orange steps are `--color-accent-strong`
(`#B35A00`) and `--color-accent-strong-hover` (`#8F4800`), enforced by
`contrastTokens.test.ts`.

Status meaning is **never carried by colour alone**: every status surface pairs
its colour with an icon and a readable label.

## 5. Surfaces, borders, shadows

Hierarchy, in order of preference: **flat surface → subtle border → subtle
shadow → floating shadow.**

- Borders do the structural separation.
- There are exactly two elevation steps: `shadow-raised` (cards, tiles) and
  `shadow-floating` (overlays/dialogs). Their values live in `--elevation-*` so
  the same utility resolves differently in dark mode, where a light shadow
  reads as a halo.
- Out of brand: heavy drop shadows, glassmorphism, decorative gradients,
  excessive card elevation, random coloured borders.

## 6. Focus

One coherent keyboard language: the single global rule in `src/index.css`

```css
:focus-visible { outline: 2px solid var(--appearance-focus); outline-offset: 2px; }
```

with a white outline on dark-green surfaces. Shared controls keep only a
`focus:border-*` mouse affordance; they must not carry their own
`focus:outline-none` or `focus:ring-*`, which is what produced the old
double-border look (guarded by `focusContract.test.ts` and the primitives
suite). The rule deliberately sets **no** `border-radius`, so the outline
follows each control's own radius instead of overriding it.

The ring colour is the **theme** token, never a raw brand colour:

| appearance | `--appearance-focus` | why |
| --- | --- | --- |
| light (cream `#FDF8EE`) | `#003820` | brand orange measured ~2.8:1 here, under the 3:1 a non-text indicator needs (WCAG 1.4.11) |
| dark (near-black `#0B1511`) | `#7DD3A8` | the dark green above would be invisible on this surface |

So one declaration resolves correctly in both appearances and agrees with the
`focus:border-[var(--appearance-focus)]` affordance the inputs already carry —
a control never shows two different focus colours. Under
`forced-colors: active` the ring is re-stated with the system `Highlight`
colour, because that mode discards author colours and both the token and the
white override can vanish.

Two documented residuals, both asserted rather than tolerated silently
(`responsiveUxBatchC.test.ts`):

1. `src/components/agent/AgentHub.tsx` — the drop-off-code input keeps its own
   `focus:outline-none` + `focus-visible:ring-2`; the ring is drawn in the SAME
   `--appearance-focus` token, and two UX suites pin that exact treatment.
2. `src/App.tsx` — the `<main id="main-content" tabIndex={-1}>` skip-link
   target keeps `focus:outline-none`: a ring there would be drawn around the
   whole page body, and `<main>` is a landmark (not a user-interface component),
   so WCAG 2.4.7 does not apply to it.


## 7. Buttons

`src/components/ui/Button.tsx` is the only button foundation.

Variants: `primary` (one primary action per view) · `secondary` (supporting
confirmations) · `accent` (reserved for the important financial / recovery
CTA — M-Pesa escrow actions) · `outline` · `inverse` (dark/photographic
surfaces) · `ghost` (low priority) · `danger` (destructive only).

Sizes: `sm` 36px (`text-caption`) · `md` 44px default (`text-body`) · `lg` 52px
(`text-body-large`) — `md` already meets the 44px touch-target floor.
Never uppercase; labels are used verbatim. Loading, disabled and focus states
are built in; the spinner replaces the leading icon slot without shifting
layout, and the label stays rendered.

**The 44px floor is not Button-only.** A standalone control made of text — the
public footer's Help & FAQ / Privacy Policy / Terms of Service / Fee Schedule
actions — carries `inline-flex min-h-11 items-center`, so its hit area is the
44px floor instead of the ~16px text box it used to be (WCAG 2.5.8 alone would
accept 24px; the product floor stays 44px, matching `Button` `md`, the navbar,
the hero tabs and the bottom tab bar). Links set **inline inside a sentence** —
the footer's two mailbox addresses — are exempt under WCAG 2.5.8 and
deliberately keep their inline flow, colour and underline: growing them would
reflow the paragraph. `appearanceSurfaceBatchF.test.ts` pins both halves of that
rule.

**Footer ink follows the surface, not the brand.** The footer's links and actions
sit on `--appearance-surface-muted`, which is a warm off-white in the light theme
and a dark green in the dark theme. They therefore use
`text-[var(--appearance-primary)]` rather than the fixed `text-primary-green`
utility: the brand green is a light-theme value and turned into
near-invisible dark-on-dark text once the surface flipped. `--appearance-primary`
is re-declared as `#6FD79B` under `html[data-theme='dark']`, so both themes clear
AA for normal text (11.56:1 light, 8.43:1 dark on the muted surface). The muted
body copy keeps `--appearance-text-muted` (5.90:1 / 6.40:1). Both pairs are pinned
in `designSystemTokens.test.ts`, and `appearanceSurfaceBatchF.test.ts` asserts the
footer carries no `text-primary-green`.

## 8. Form controls

`Input` · `Select` · `Textarea` · `OTPInput` share one anatomy: 1px
`--appearance-border`, `rounded-standard`, 44px height (`h-11`) for
input/select, `text-body` text, `--appearance-surface` fill, muted placeholder,
`focus:border-[var(--appearance-focus)]`, `disabled:opacity-50`, required
marker, `<label htmlFor>` wiring, helper text, and an error state that sets
`aria-invalid` + `aria-describedby` and announces through `role="alert"`.
`OTPInput` additionally keeps the numeric keyboard, paste-to-fill, and
arrow/backspace navigation the security flow depends on.

One exception is recorded here rather than left implicit. The customer sign-in
code field (UX-07) is a labelled single `Input` with
`autoComplete="one-time-code"`, **not** `OTPInput`, because `OTPInput` names
each box in hardcoded English (`Digit n of m`), sets `autoComplete="off"` for
every multi-box group — which is precisely what the platform SMS autofill the
journey relies on needs — and has no helper-text slot. Adopting it as it stands
would cost the customer journey its bilingual labelling and its hint. A later
batch closes the gap by giving `OTPInput` a bilingual label and hint contract;
until then the single labelled field is the deliberate choice, not an oversight.
The agent sign-in code field (UX-11) is the same labelled single `Input`, for the
same three reasons and with the same `autoComplete="one-time-code"`.

## 9. Badges and status

`src/components/ui/Badge.tsx`: `success` · `warning` · `pending` · `danger` ·
`info` · `neutral` · `code`. `pending` is the waiting state and resolves to the
same token pair as `warning`, so the two can never drift apart; it gets a clock
rather than a warning triangle. `code` renders mono for claim IDs, collection
codes and till numbers. Every status variant ships its semantic icon.
`Banner.tsx` carries the same vocabulary for inline messages (`success`,
`error`, `warning`, `info`) with `role="alert"` for the interruptive kinds and
`role="status"` otherwise.

Screens must not invent `bg-red-*` / `bg-green-*` / `bg-amber-*` / `bg-blue-*`
for status. Business-state terminology is unchanged and owned elsewhere.

## 10. Icons

Lucide only. Five sizes, exported as `ICON_SIZE` / `ICON_LADDER` from
`@/components/ui`:

| Step | px | Use |
| --- | --- | --- |
| `metadata` | 14 | dense metadata |
| `ui` | 16 | standard UI |
| `emphasis` | 18 | important UI |
| `heading` | 20 | buttons / headers |
| `feature` | 24 | prominent feature or action |

Decorative icons pass `aria-hidden="true"`. No decorative icon overload.

## 11. Motion

```
--motion-quick       150ms   ordinary interaction
--motion-standard    200ms   ordinary interaction (upper bound)
--motion-deliberate  300ms   deliberate transition
--motion-slow        400ms   deliberate transition (upper bound)
--ease-standard      cubic-bezier(0.2, 0, 0, 1)
```

`prefers-reduced-motion: reduce` is honoured globally in `src/index.css`
(animations and transitions are neutralised). No bounce, excessive scale,
repeated pulsing, gratuitous parallax, or animation that delays a task.

**JS scrolls resolve the preference themselves.** The global rule sets
`scroll-behavior: auto`, but an explicit `scrollIntoView({ behavior: 'smooth' })`
option wins over the CSS property, so a scroll written that way ignores the
setting. Every JS scroll in a shipped view therefore reads
`matchMedia('(prefers-reduced-motion: reduce)')` and picks `'auto'` instead of
`'smooth'` when it matches (`HomeView`'s "How it works" jump, `FinderView`'s
error banner); the destination is unchanged, only the travel is.
`responsiveUxBatchC.test.ts` forbids a hard-coded `'smooth'` anywhere in
`src/components`.

## 12. Modals and dialogs

`src/components/ui/Modal.tsx` is the only dialog foundation: `role="dialog"`,
`aria-modal="true"`, `aria-labelledby` with a visible (or `hideTitle`
screen-reader-only) heading, focus moved into the dialog on open, focus
restored on close, Tab trapped through the existing `utils/modalFocus.ts`,
Escape to close, backdrop click only on the backdrop itself, body scroll lock
with scrollbar compensation, a solid scrim (no backdrop blur), `rounded-panel`,
`shadow-floating`, and a footer action row. Its close button uses the single
global focus language; the container is a programmatic focus target and is
deliberately `outline-none`.

`window.prompt()` / `window.confirm()` are **not** part of the design system
(and no longer appear anywhere in AdminView: the refund path, the item-review
reason step, the agent-warning reason step (UX-15F) and — since UX-15G — the
shared confirmation dialog all use the shared
`Modal`).

One overlay deliberately stays outside that foundation, and the reason is
recorded here so the omission reads as a decision rather than an oversight. The
AdminView **image lightbox / image-zoom viewer** (audited in UX-15H) is not a
dialog: it exists so an administrator can inspect a document or item photograph
larger than any card, so the image is contained to `max-w-4xl` / `max-h-[80vh]`
and laid directly on a near-opaque black veil — no card surface, no header, no
footer, and no mobile bottom-sheet behaviour. The primitive is a card (a
bordered `sm:max-w-lg` panel with a header bar, a padded scrollable body and an
optional footer), so representing the viewer through it would mean `hideTitle`
plus an empty header bar and a class-order-dependent `sm:max-w-*` override —
shrinking the photograph in order to fit the foundation. It therefore keeps its
specialized presentation, and adopts the foundation's MECHANISM wherever that
costs nothing: it portals to `document.body` like the primitive (which is also
what makes its `fixed` geometry viewport-anchored, since the console root
carries `.fade-in`, whose retained `transform` is the containing block for
`fixed` descendants), traps Tab through the same `utils/modalFocus.ts`, restores
focus to the opener, locks body scroll with scrollbar compensation, and carries
a labelled 44px close control beside its "click anywhere / Escape" dismissals.
Its `bg-black/90` veil and `z-[120]` stacking are fixed photographic
presentation rather than theme surfaces: `--appearance-scrim` is 0.6 opaque in
the light theme, which would let the console show through behind the photograph
being investigated.

Every one of the viewer's openers now offers both a pointer and a keyboard route:
the two item thumbnails, the agent shop-photo and ID-document disclosures and the
dispute claimant card's evidence photograph. The first three always had both; the
claimant card's image was the last pointer-only trigger, and the UX-15 closure
audit gave it the same `role="button"` / `tabIndex={0}` / Enter-and-Space contract
in the console's existing idiom, leaving the image, its URL and its sizing
untouched. The viewer itself was not changed by that audit. The viewer's alt text
and its "click anywhere / press Escape" sentence are still English-only: UX-15's
scope is presentation and accessibility rather than language coverage, every
pre-existing English string in the console was left verbatim by UX-15C/D/E/H, and
only new chrome follows the bilingual convention — so the remaining English-only
copy (the viewer's copy, the three openers' own `aria-label`s and panel labels
such as "Agent Verification Photographs") belongs to a console-wide i18n pass
rather than to a spot-translation of one overlay.

## 13. Dashboards

`src/components/dashboard/DashboardShell.tsx` owns the authenticated workspace
foundation: workspace background, header/navigation surface, identity area,
content surface and heading hierarchy, with the public navigation deliberately
**absent** (not hidden). The public chrome and the authenticated chrome are two
different shells and this split must be preserved.

## 14. Legacy inventory (migration queue)

These pockets are known, classified, and deliberately **not** touched by UX-01.

| Area | Finding | Classification | Future queue |
| --- | --- | --- | --- |
| AdminView | 63 × 9/10/11px text, 61 × `stone-*`, 60 hand-built `<button>`, 30 `<input>`, one `window.prompt()` at the reject-reason step (as measured before UX-14, whose signed-out **authentication gate** has since moved onto the primitives and the appearance tokens, and before UX-15A/B, which moved the authenticated **loading / error / empty states** and the console **chrome** — the identity band, its sign-out, the section navigation and the section heading band — onto the shared primitives (`Banner`, `EmptyState`, `Spinner`, `Button`), the appearance tokens and the UX-01 type/icon ladders; the section panels beyond that chrome are the remaining UX-15 continuation), and **UX-15C/D/E**, which moved the nine authenticated **section panels** onto that same vocabulary: every `stone-*` / `red-*` literal and every literal `bg-white` surface now reads an `--appearance-*` role, the `brand-*` / `canvas-*` surfaces and the light-only brand green (which never flipped in the dark theme) are gone, every off-ladder 9/10/11px caption and every `text-xs` / `text-sm` / `text-base` / `text-2xl` step was replaced by a SIZE-PRESERVING UX-01 ladder step (`text-caption` / `text-body` / `text-body-large` / `text-section`, with card headings on `text-heading`), every direct icon size reads `ICON_SIZE`, the hand-built location-editor buttons became the shared `Button` (navigation tabs, disclosure controls and filter chips stay native) and the item-review reason step moved from `window.prompt()` to the shared `Modal` with the same required/optional rule per action, the same `A reason is required.` message, the same `.trim()` and the same `{ reason }` mutation contract; and **UX-15F**, which moved the **agent-warning reason step** (the `handleWarnAgent` "Issue Warning" action) off its pre-existing bare `prompt()` onto that same shared `Modal` — same blank-reason guard, same untrimmed `{ reason }`, same endpoint, same authorization and same refresh — so **no browser-native dialog remains in AdminView at all**; and **UX-15G**, which moved the shared **confirmation dialog** (the `confirmModal` overlay all six confirmation flows render through — delete category, clear payment strikes, approve agent, suspend agent, resolve dispute and clear reputation flag) off its hand-built markup onto that same `Modal`: same titles, same messages, same callbacks, same endpoints, same payloads, same authorization, same success/error handling, same refreshes, same processing flags and a dismissal path that still only clears the pending request, so the file now also reads zero `stone-*` / `bg-white` literals, zero off-ladder type steps, zero magic icon sizes and zero `z-[100]` overlays. Also **UX-15H**, which audited the last bespoke overlay this row was waiting on — the **lightbox / image-zoom viewer** — and deliberately KEPT it off the shared `Modal`: the primitive is a card (a bordered `sm:max-w-lg` panel with a header bar, a padded body and a footer action row), while the viewer exists to show a photograph LARGER than any card, so hosting it there would shrink the image and wrap it in chrome it does not want. It was still brought into line wherever that cost nothing — portalled to `document.body` (which is what makes its `fixed` geometry viewport-anchored), trapped through the same `utils/modalFocus.ts`, focus restored to the opener, body scroll lock with scrollbar compensation and a labelled 44px close control — with its black veil, `z-[120]` stacking, copy and image sizing unchanged, so the viewer is a specialized overlay by decision rather than an unfinished migration (see §12). This row's Classification and queue cells are left exactly as they were, because five earlier UX-15 records pin them and because they classify the AdminView area as a whole | MIGRATE LATER | UX-15 / UX-16 |
| AgentView + agent/* | 51 × `stone-*`, 19 hand-built buttons, hand-rolled panels; the signed-out **sign-in card** moved onto the primitives and the appearance tokens in UX-11, and its **registration fields** followed as a guided five-step application in UX-12 — the authenticated **Agent dashboard / Hub** moved onto the shared primitives and the appearance tokens in UX-13, leaving only the Batch-B verification/rejection panels | MIGRATE LATER | UX-16 |
| Agent registration (`/agent_portal`, signed-out card) | the registration fields became a five-step guided application — Account, Location, Verification, Payout, Review — on the shared `Stepper` rail, with one dominant action per step (the ONE existing submit), a per-step explanation of what is needed and why, a review that groups the same values and returns to any group, and bilingual copy throughout; the fields, their `required` rules, the N4 email guard, the 5MB photograph limits, the two endpoints, the 17-field verify-otp payload, the county/sub-county dependence, the document handling and the M-Pesa payout option values are all unchanged | MIGRATED in UX-12 (agent registration) | — |
| FinderView | UX-05 put the five-stage journey on the shared foundation (`Stepper` + `Input`/`Select`/`Button`) with the reviewed chrome on the appearance tokens. Still legacy: the category `<select>`, the photograph controls, the two GPS boxes and the legacy submit button | MIGRATE LATER | UX-16 |
| OwnerView | the customer claim / recovery journey (search → confidence gate → OTP → payment → handover) now sits on the shared primitives, the `Stepper` rail and the appearance tokens, with one dominant action per stage; residual: the Track-claim modal's hand-built button and the two `stone-*` shades on the dark thumbnail chip | MIGRATED in UX-09 (customer claim / recovery journey) | UX-16 |
| HomeView | hand-built buttons where the shared Button applies | MIGRATE LATER | UX-02 / UX-03 |
| PublicItemView | `bg-white` / `brand-*` / `status-*` literals, `rounded-2xl`, sub-ladder icon sizes (13/28/32), a local `focus-visible:ring-2`, and 14px metadata | MIGRATED in UX-06 (public item detail) | — |
| Public "Become an agent" page (`/becomeAgent`) | the public agent journey now explains the role in six ordered sections — the hero, why the role exists, the three responsibilities, the requirements, the three REAL approval stages on the shared `Stepper` rail, and one closing action — with one dominant apply action per screen and the fee share as the only economic claim; the only literals are the fixed brand pairing on the closing CTA band (`bg-primary-green` + `bg-white` / `brand-light-gray` / `primary-green`) | MIGRATED in UX-10 (public agent journey) | — |
| PrivacyView / TermsView | 88 / 11 × `stone-*`, ad-hoc headings | MIGRATE LATER | UX-17 |
| Navbar | 24 hand-built buttons, 2 × `shadow-[…]` literals | MIGRATE LATER | UX-02 |
| Authentication screens | customer registration / sign-in / activation, the **agent sign-in surface** and the **admin authentication gate** now all sit on the shared primitives and the appearance tokens; beyond that gate the Admin Console itself is still legacy (UX-15) | MIGRATED in UX-07 (customer authentication) · MIGRATED in UX-11 (agent sign-in) · MIGRATED in UX-14 (admin authentication) | — |
| Agent dashboard / Agent Hub (`/agent_portal`, signed-in workspace) | the authenticated operational workspace now opens with a calm workspace header and a three-tile operational summary derived ONLY from the two existing queues (drop-offs to receive, items in custody, claims waiting on the owner's payment), then the action queue in its established Receive—Release order with one real next-step control per item, deliberate empty states on the shared `EmptyState`, a reserved-layout `Skeleton` loading state, actionable error/retry channels and the appearance tokens throughout; no API contract, payload, DTO, state transition, custody rule, OTP/verification behaviour, payout value, county/sub-county behaviour or permission changed | MIGRATED in UX-13 (agent dashboard) | — |
| Agent sign in (`/agent_portal`, signed-out card) | one focused single-column authentication surface on the shared `Button` / `Input` / `Banner` primitives and the appearance tokens: a 44px pressed-state mode switch, a labelled credential field with `autoComplete`, the existing one-time-code step, ONE dominant action with a loading state, ONE error live region, and the restrained secondary route to the existing public agent journey; the endpoints, payloads, token, validation and error semantics are unchanged | MIGRATED in UX-11 (agent sign-in) | — |
| Admin authentication (`/console`, signed-out gate) | the public admin authentication gate is now one focused, single-column security-oriented surface on the shared `Button` / `Input` / `Banner` primitives and the appearance tokens: the official Return4me wordmark, a bilingual administrative-access heading and context line, the two credential fields with real label->control association and autofill semantics at a 44px control height, the existing 6-digit 2FA step, ONE dominant action whose loading state cannot double-submit, ONE accessible error live region that stays form-level (it still never says which credential was wrong), and a restrained ghost escape back to the password step; the endpoints, payloads, token/session handling, required/maxLength/autoFocus semantics, 2FA branch, rate limiting, error semantics and server-side authorization are unchanged | MIGRATED in UX-14 (admin authentication) | — |
| CustomerDashboard | `bg-white` / `brand-*` / `line-subtle` / `status-*` literals, `rounded-2xl` + `rounded-xl`, off-ladder `text-xs`/`text-sm`/`text-base`, sub-ladder icon sizes (13/14/16/17), two local `focus-visible:ring-2` rings, and an Overview whose section cards duplicated the navigation beside them | MIGRATED in UX-08 (customer dashboard) | — |
| `Modal` scroll lock + focus trap | already correct | FOUNDATION | — |
| `text-[11px]` in SectionHeading / StatCard | fixed in UX-01 (now `text-caption`) | FOUNDATION | — |
| Agent verification/rejection panels | legacy inline error boxes, raw `red-600` text | MIGRATE LATER | UX-16 |

## 15. Adding something new

1. Use an existing primitive and variant before creating anything.
2. If a new primitive is genuinely needed, build it from the tokens in
   `src/index.css` and export it from `src/components/ui/index.ts`.
3. Never introduce an off-ladder type size, radius, spacing value, colour,
   icon size or duration.
4. If a legacy screen needs redesign, record it in the queue table above —
   do not redesign the screen inside an unrelated batch.

## 16. Responsive data regions (Batch C)

A wide operational table is the one place horizontal scrolling is the RIGHT
answer — shrinking a nine-column ledger until it fits would make it unreadable,
and hiding columns would hide information. Scrolling is only acceptable when the
user can tell there is more to the right **and** a keyboard user can reach it,
so there is exactly one shared answer:

```html
<div class="r4m-scroll-x" role="region" aria-label="…" tabindex="0">
  <table>…</table>
</div>
```

- `.r4m-scroll-x` (`src/index.css`) applies `overflow-x: auto` plus the four-layer
  "scrolling shadow": two `local` veils that travel with the content and two
  `scroll` shadows pinned to the box, so the shadow is visible **only while the
  box can actually scroll in that direction** — no JavaScript, no extra element,
  no resize observer, no layout change.
- The veil is painted in the `--appearance-scroll-veil` role, which defaults to
  `--appearance-surface`. A legacy light-only card (white in both themes) adds
  `.r4m-scroll-x-on-white` to override **just that role**, rather than forking
  the affordance.
- `role` + `aria-label` + `tabindex="0"` is the markup contract: it makes the
  region keyboard-scrollable and announced. `.r4m-scroll-x:focus-visible` uses
  the same single focus language as every other control (§6).

Two class strings are the **only** permitted bare `overflow-x-auto` left in the
app, and both are a horizontal strip of *buttons* rather than a data table
(a browser scrolls a focused button into view on its own, so neither needs a tab
stop): `.r4m-admin-nav` (admin console sections) and the customer dashboard's
section strip. `src/__tests__/responsiveUxBatchC.test.ts` pins the exception to
exactly those two so a third silent scroller cannot appear unnoticed.

### Type floor: current residuals

The 12px floor (§1) now holds across every shipped view **except** one recorded
exception: `OwnerView`'s star-rating micro-badge. It is pinned by
`customerDashboardUx09.test.ts` (the documented residual count) and
`publicExperience.test.ts`, and the Batch C guard asserts it is still exactly one
occurrence in exactly one file, so it can neither spread nor disappear silently.




### Combined dashboard reliability Batch 2B + 3B (2026-12-01)

- Claimant claims reads and authenticated claim-link/unlink actions now route session-expired (401) responses through the existing account boundary.
- Agent queue reads are isolated by both request sequence and current token; changing/clearing an Agent token invalidates pending reads and clears the prior Agent's queue, profile and earnings projection.
- Existing APIs, claim/custody/payment/payout rules, role boundaries, brand tokens and email-only notification policy are unchanged.
