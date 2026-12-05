# Return4me redesign: implementation spec

Audience: the AI or developer implementing the redesign in `Kennedy-Onyango-coder/return4me`.
Goal: every page looks and moves exactly like the mockup artboards in `mockup-source/`, while every existing function, API call, permission and safeguard keeps working as it does today.

Repo facts (audited at `main` commit `5f4ca60`, 5 Dec 2026): React 19 + Vite 6 + Tailwind CSS v4, `lucide-react` icons, `motion` installed, Express server in `src/server.ts`, client routing in `src/App.tsx` + `src/utils/publicRoutes.ts`, design tokens in `src/index.css`, shared UI in `src/components/ui/*`. CI runs `npm run lint`, `npm test`, `npm run build`, `npm run audit:browser`, `npm run audit:responsive` and a secret guard.

---

## 1. Source of truth

1. `mockup-source/*.dc.html` is the source of truth for markup, CSS values, copy, layout and motion.
2. `styles/r4m-ui.base.css` and `styles/pages/*.css` are the same CSS, merged and scoped. Use them as-is.
3. The PNG export (`Return4me Platform Redesign-png.zip`, 2880px = 1440px at 2x) is for visual comparison only. If a PNG and the source disagree, the source wins.
4. Update `docs/redesign-implementation-roadmap.md` so its "Design source of truth" line points at this folder instead of the PNG zip.

## 2. How to read a `.dc.html` file

Each artboard is one page written in a small template format. It maps to React like this:

| Mockup syntax | Meaning | React equivalent |
|---|---|---|
| `<x-dc>…</x-dc>` | the page body | the page component's returned JSX |
| `<helmet><style>…</style></helmet>` | page CSS | already extracted into `styles/` |
| `{{ name }}` | value from `renderVals()` | `{name}` |
| `<sc-if value="{{ cond }}">` | conditional block | `{cond && (…)}` |
| `<sc-for list="{{ items }}" as="it">` | loop | `{items.map((it, i) => …)}` (`$index` = `i`) |
| `onClick="{{ fn }}"`, `onChange="{{ fn }}"` | event handler | same prop names in JSX |
| `class Component extends DCLogic` with `this.state` / `setState` | page state and handlers | your existing hooks/state; the mockup state shows which UI states exist |
| `data-props` tweak (e.g. `sensitive` on ItemDetail) | a design switch | drive it from real data (`item.isSensitive`) |
| `href="Browse.dc.html"` etc. | link to another artboard | the real route (see section 3) |
| `style="…"` inline | exact values | keep exact values; move repeated ones into `.r4m-ui` CSS classes (see section 4) |
| `hint-placeholder-*` attributes | editor-only hints | ignore |
| `<script src="./support.js">` | editor runtime | ignore |

Hard-coded sample values inside `renderVals()` (items, names, codes, amounts) show the shape of the data only. Bind every one of them to the real API data.

## 3. Page → route → component map

| Artboard | Route(s) | Existing components to restyle (keep their logic) |
|---|---|---|
| `Main.dc.html` Home | `/` | `HomeView.tsx`, `HomeMockupSections.tsx`, `HomeMarketplace.tsx`, `Navbar.tsx`, `PublicFooter.tsx` |
| `Browse.dc.html` Browse found items / I Lost Something | `/lost` | `OwnerView.tsx` (search, filters, results, claim entry), `HomeMarketplace.tsx` card rendering |
| `ItemDetail.dc.html` | `/item/:id` | `PublicItemView.tsx`, claim start in `OwnerView.tsx`, `ClaimVerificationEvidence.tsx`, `VerificationForm.tsx` |
| `ReportLost.dc.html` | `/report-lost` | `ReportLostView.tsx`, `customer/LostReportWizard.tsx` |
| `ReportFound.dc.html` I Found Something | `/found`, `/found/track` | `FinderView.tsx`, `customer/FoundItemCamera.tsx`, `FinderTrackingView.tsx` |
| `BecomeAgent.dc.html` | `/become-an-agent`, `/activate-agent-email` | `BecomeAgentView.tsx`, `AgentActivationView.tsx` |
| `Auth.dc.html` Sign in / Register | `/sign-in`, `/activate-email` | `SignInView.tsx`, `CustomerActivationView.tsx` |
| `Claimant.dc.html` My Account | `/account` | `CustomerAccountView.tsx`, `CustomerDashboard.tsx`, `customer/ClaimPaymentAction.tsx`, `customer/LostReportsSection.tsx`, `customer/PossibleMatches.tsx`, `customer/NotificationCentre.tsx`, `customer/CustomerAccountSecurity.tsx` |
| `Agent.dc.html` Agent Portal | `/agent_portal` | `AgentView.tsx`, `agent/*` (`AgentHub`, `PayoutSettingsCard`, `AgentVerificationPanel`, `AgentRejectionPanel`), `hooks/useAgentOperations.ts` |
| `Admin.dc.html` Admin Console | `/console` | `AdminView.tsx`, `admin/shell/*` (`AdminTopBar`, `AdminSidebar`, `Breadcrumb`, `PageHeader`, `MobileDrawer`, `adminNavRegistry.ts`), `admin/dashboard/*` and every other `admin/*` section |
| (no artboard) Help, Privacy, Terms, 404 | `/help`, `/privacy`, `/terms` | `HelpView.tsx`, `PrivacyView.tsx`, `TermsView.tsx`: use the new public nav, footer, `.wrap`, type scale and card styles so they match |

Nav links in the mockup map to: Home → `/`, Browse found items → `/lost`, I Lost Something → `/report-lost`, I Found Something → `/found`, Become an Agent → `/become-an-agent`, Sign in / Register → `/sign-in`, My Account → `/account`. When an admin is signed in, keep the existing Admin Console link.

## 4. Styling architecture

1. Copy `styles/r4m-ui.base.css` to `src/styles/r4m-ui/base.css` and `styles/pages/*.css` to `src/styles/r4m-ui/pages/`. Import them from `src/index.css` after the Tailwind import. Do not edit values.
2. Every migrated page renders inside one root: `<div className="r4m-ui" data-r4m-page="home">…</div>`. Page slugs: `home`, `browse`, `item`, `report-lost`, `report-found`, `become-agent`, `auth`, `account`, `agent`, `admin`. Unmigrated pages are untouched because all rules are scoped.
3. Keyframes are renamed with an `r4m-` prefix (and `r4m-<page>-` where a page uses a different version). Use the class names from the mockup (`rv`, `d1`…`d5`, `lift`, `dot`, `bob`, `kb`, `mq`, …); the CSS already wires them up.
4. Inline styles in the mockup: one-off values may stay inline as React `style` objects with the exact numbers. Repeated groups should become small classes in a new `src/styles/r4m-ui/components.css`, still with the exact values. Don't translate them into the nearest Tailwind utility; that's what made earlier batches drift.
5. Existing guard tests (`designSystemTokens.test.ts`, `contrastTokens.test.ts`, `focusContract.test.ts` and source-contract tests) may object to raw values. Update those tests on purpose, with a comment that the `.r4m-ui` layer is the approved redesign extension. Don't change the design to satisfy an old test. Keep the focus-visibility and contrast intent: add a visible `:focus-visible` outline (2px `#145236`, 2px offset) to `.r4m-ui` buttons and links, since the mockup's inputs already have a focus ring.
6. Remove the previous approximation layers (`r4m-home-*`, `r4m-admin-*`, `r4m-agent-*` scoped rules in `src/index.css` added by batches 2 to 6A) once their page has been migrated to `.r4m-ui`, so there's one styling system per page.

## 5. Shared React components to build first

Create them in `src/components/r4m/`, each matching the mockup markup exactly:

| Component | Mockup reference |
|---|---|
| `R4mPage` | root wrapper (`.r4m-ui`, `data-r4m-page`, `min-height:100vh; overflow-x:hidden`); remount on route change (`key={pathname}`) so entrance animations replay |
| `PublicNav` | `<header class="nav">` in any public artboard: logo 42px, centred links with orange underline on the active one, theme button (`.ib`, rotates −14° on hover), ghost + primary buttons; links scroll horizontally on phones |
| `PublicFooter` | full footer in `Main.dc.html`; short footer in `Browse.dc.html` and `BecomeAgent.dc.html` |
| `Button` | `.btn` + `.btn-p` / `.btn-o` / `.btn-g` / `.btn-l` / `.btn-r`, optional trailing arrow (`.arr` slides 4px on hover) |
| `Pill`, `LiveDot` | `.pill`, `.dot` (pulsing green) |
| `ItemCard` | `.icard` in `Browse.dc.html`: media (photo or sensitive tile), status pill, photo pill, tag, title, description (mono when masked), 3 facts with icons, agent strip with initials avatar, footer with code and arrow |
| `ItemMedia` | photo variant: real finder photo, `object-fit: cover`, scales 1.07 and rotates −2° on card hover; sensitive variant: forest striped tile + ID-card illustration SVG (copy exactly) + "Photo hidden for privacy" lock pill |
| `Field`, `Input`, `Select`, `Textarea` | `.fld`, `.lbl`, `.in`, `.help` |
| `Stepper` | `.stp` circles (done/current/todo) + `.bar` progress whose width animates |
| `ChoiceTile` | `.tile` (category tiles), `.agentopt` (agent radio cards), `.chk` (checkbox rows) |
| `Kpi` | `.kpi` cards (Agent, Claimant) and `.att` cards (Admin) |
| `WorkspaceTopBar` | forest header in `Agent.dc.html` / `Admin.dc.html` |
| `SideNav` | `.tab` list (Agent), `.side` button list (Claimant), `.side` forest sidebar with group labels and count badges (Admin) |
| `Toggle` | `.tg` switch + `.sw` card (Admin pause controls) |
| `Timeline` | `.tlr` rows (Claimant claim tracker) |
| `CodeDisplay` | `.code` flip-in digits (drop-off code, collection code) |
| `Marquee` | `.mq` category ticker (content duplicated once for a seamless loop, second copy `aria-hidden`) |
| `Faq` | `.faq` accordion (BecomeAgent) |
| `EmptyState` | dashed boxes in Browse and Agent |

Icons: the mockup draws Lucide-style outline icons inline. Use `lucide-react` equivalents at the same pixel size and stroke width shown in the SVG (`width`, `stroke-width`), e.g. Search, ArrowRight, MapPin, Calendar, Clock, Lock, Camera, ShieldCheck, Moon, Check, Bell, Upload, RefreshCw, TriangleAlert, Package, Store, LogOut, Users. Copy the custom illustrations (sensitive ID-card tile, privacy ID card on Home) verbatim as SVG.

## 6. Motion inventory (all must be reproduced)

Easing everywhere unless noted: `cubic-bezier(.2,.7,.2,1)`.

| Effect | Where | Spec |
|---|---|---|
| Entrance rise | all pages (`.rv` + `.d1`…`.d5`) | fade + translateY 24px → 0; .9s (Home), .8s (Browse/Item), .6s (reports, Claimant, Admin), .55s (Auth/Agent, 16px); delays .06–.5s |
| Ken Burns | Home hero, Become Agent hero, Auth photo | scale 1.08→1 over 9s / 8s; Auth 1.1→1 over 10s |
| Floating cards | Home hero notification cards | translateY 0→−10px→0, 5s and 6s (1.2s delay), ease-in-out, infinite |
| Category marquee | Home | translateX 0→−50%, 40s linear infinite |
| Dashed connector | Home "How it works" | stroke-dashoffset 0→−40, 2.4s linear infinite |
| Live dot pulse | status pills | green ring 0→8px, 2s infinite |
| Card lift | item cards, steps, journeys | translateY −6px + shadow, .45s |
| Media zoom | item card photo | scale 1.07 + rotate −2°, .6s; promo images scale 1.04 over .9s |
| Arrow nudge | buttons and card footers | translateX 4–5px, .25–.3s |
| Theme button | nav | rotate −14°, .3s |
| Chip/filter state | Browse chips | colour/background .2s |
| Card re-entry on filter | Browse results | rise with 60ms stagger per card |
| Stepper | report flows | circle state .4s; progress bar width .6s |
| Photo scan | Report Found after photo | orange scan line top↔bottom 2.4s ease-in-out while classifying |
| Success pop + check draw | report success | scale .6→1.08→1 .7s; check stroke-dashoffset 40→0 .6s after .35s |
| Code flip | drop-off and collection codes | each character rotateX 90°→0, .5s, 50–80ms stagger |
| Slide-in form | Item detail claim form | translateY −8px→0 .45s |
| Tab thumb | Auth tabs | white thumb slides translateX 0↔100%, .45s |
| FAQ | Become Agent | plus icon rotates 45° and turns orange .35s; answer slides in .4s |
| Shake | Agent drop-off code invalid | translateX ±6px, .35s × 2 |
| Refresh spin | Agent and Admin refresh buttons | icon rotates +360°, .8s |
| Toggle knob | Admin switches | translateX 22px .35s; track colour .3s |
| Pulsing current step | Claimant timeline | orange ring 0→10px 2s infinite |
| Radar rings | Admin hero | scale .9→1.25, fade out, 3.2s, two rings 1.6s apart |
| Reduced motion | everywhere | `@media (prefers-reduced-motion: reduce)` turns all animation and transition off (already in the CSS) |

The `motion` package is available but plain CSS reproduces all of these exactly; prefer CSS.

## 7. Real behaviour wins over mockup content

Keep the mockup's look; take behaviour and data from the app.

| Mockup shows | Do this instead |
|---|---|
| Sample items (National ID, Logbook, Tecno phone, Wallet), "Jane W.", claim C-20931, codes R4M-342KID / R4M-9K2PQ / R4M-L-4821, collection code 482917, 5 in custody, KES 170, 12 unresolved / KES 660.00 | Real API values. Only Paper Punch (R4M-717HER) and TV Remote (R4M-801YAI) were real listings. |
| Grey SVG object drawings for punch, remote, phone | The finder's real photo (`object-fit: cover`) for non-sensitive items. Keep the sensitive tile illustration exactly for sensitive categories. |
| Sign in with password; Register with password | The real flow: phone number + one-time code sent to the verified email (customers), and the existing agent/admin flows including admin 2FA. Use the mockup's layout, tabs, field and button styles. |
| "Demo: Owner · Agent · Admin" links on Auth | Remove. |
| "SMS alerts", "SMS match alerts", "Weekly summary" checkboxes | Production sends email only. Show only alert options that exist. |
| "KES [FEE]" | The server-provided recovery fee for the claim. |
| Inline "Prove ownership" form on Item detail | The existing claim start, verification questions and evidence flow, restyled to this card. |
| Photo "suggested item type" card | The existing classification result (if any) and the existing category select. |
| Drop-off agent radio cards | The existing agent assignment/selection logic and data. |
| Admin sidebar shows 13 sections | Keep every existing section in `adminNavRegistry.ts` (including categories/fees, strikes, security, audit log), styled the same way, with real counts. |
| Agent tabs: Work queue, Handovers, Earnings, Payout settings | Keep every existing Agent section and action, mapped into these tabs or added as extra tabs in the same style. |
| Admin pause toggles flip instantly | Keep existing confirmation, re-authentication, reason capture and audit logging around pause/resume. |
| Agent "Complete handover" | Keep existing OTP/collection-code checks and custody evidence; the two ID checkboxes are UI on top, never a replacement. |
| Masked text like `J•••• W•••• K••••` | Use the server's masked public DTO fields; never mask in the client from full data. |

Never expose a sensitive document photo or unmasked identity data on public pages, even if it's needed to "match the picture".

## 8. Responsive rules

- Breakpoint 760px: `.wrap` padding becomes 16px, the nav links drop to their own row and scroll sideways, the home hero scrim goes flat, stepper labels hide.
- Everything else reflows through the `flex: <grow> <shrink> <basis>` and `grid-template-columns: repeat(auto-fit|auto-fill, minmax(…))` values written in the markup. Copy those exactly; they are the responsive design.
- Side menus (Claimant, Agent, Admin) stack above content on narrow screens (flex-wrap). The Admin mobile drawer in the repo may stay, styled like the `.side` sidebar.
- Wide tables sit in an `overflow-x: auto` box.
- Check 1440, 1280, 1024, 768, 390 and 360px widths.

## 9. Batch plan

The earlier redesign batches (2 to 6A) are approximations. Re-do each page with this spec. Suggested order, one PR per batch, user review on the live site between batches:

| Batch | Scope |
|---|---|
| R0 | Foundation: add `src/styles/r4m-ui/*`, fonts, `src/components/r4m/*` shared components, `PublicNav`, `PublicFooter`; update guard tests and `docs/redesign-implementation-roadmap.md`. No page switched yet except nav/footer. |
| R1 | Home, Browse found items, Item detail |
| R2 | Report lost item, I Found Something (+ finder tracking) |
| R3 | Become an Agent, Sign in / Register / activation, My Account (claimant dashboard), Help/Privacy/Terms shells |
| R4 | Agent Portal (all tabs and existing sections) |
| R5 | Admin Console (shell, overview, every section), remove old approximation CSS, cross-surface QA |

## 10. Acceptance checks for every batch

1. `npm run lint`, `npm test`, `npm run build`, `npm run audit:browser`, `npm run audit:responsive` and the secret guard pass on the exact commit being merged.
2. Screenshot each changed route at 1440px wide (device scale 2) with Playwright and compare against the matching PNG artboard: section order, sizes, spacing, colours, type, radii and shadows must match. Use sample data close to the mockup's for this comparison (a seeded test listing), then real data in production.
3. Screenshot at 390px and check nothing overflows sideways and touch targets are at least 44px.
4. Check every animation in section 6 for that page, including hover states, and that reduced motion turns them off.
5. Keyboard: every control reachable, visible focus, Esc closes overlays.
6. Every existing feature on the page still works: list them in the PR description and test each one (search/filter, claim, payment, uploads, OTP, handovers, payouts, pause controls, etc.).
7. No sensitive photo or unmasked identifier appears on any public route.
8. Report changed files, commit, CI run and the live URL, then stop and wait for the owner's review.
