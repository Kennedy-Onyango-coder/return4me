# Design tokens (copied from the mockup source)

Use these exact values. Don't round them to the nearest Tailwind step. Where a value is used once, it lives in the page markup in `mockup-source/`; the values below are the ones used across pages.

## Fonts

Load from Google Fonts with `display=swap`:

```
https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap
```

| Role | Family | Class in mockup | Notes |
|---|---|---|---|
| Display and headings | Bricolage Grotesque | `.d` | `letter-spacing: -0.025em`, weights 700 and 800 |
| Body and UI | Plus Jakarta Sans | default | weights 400 to 800, `-webkit-font-smoothing: antialiased` |
| Codes, IDs, masked values, money codes | JetBrains Mono | `.m` | item codes, drop-off codes, phone masks |
| Eyebrow labels | Plus Jakarta Sans | `.eyebrow` | 12px, 800, `letter-spacing: .14em`, uppercase, `#B65410` |

### Type sizes in use

Display: 72 (home hero), 68 (become agent hero), 64 (browse), 56 (found), 54 (item title), 52 (section and report titles), 48, 46, 44 (dashboard titles and KPIs), 40, 38, 36.
Headings: 30, 28, 26, 24, 23, 22, 20.
Body and UI: 19, 18, 17, 16.5, 16, 15.5, 15, 14.5, 14, 13.5, 13, 12.5, 12.
Small labels: 11.5 and 11 (admin sidebar group labels and a few uppercase micro-labels).

The repo's design system sets a 12px floor. The 11px and 11.5px labels are bold uppercase micro-labels in the mockup; keep them exact inside `.r4m-ui` and record it as a documented exception, or bump them to 12px only if the owner says so.

Line heights used: hero `.98` to `1.05`, headings `1` to `1.08`, body `1.5` to `1.65`.

## Colour

| Token name (suggested) | Hex | Used for |
|---|---|---|
| `forest` | `#0B3B26` | primary buttons, dark panels, workspace top bars, active tabs |
| `forest-2` | `#145236` | primary hover, links, focus border |
| `ink` | `#0F2419` | main text |
| `text-2` | `#3D4D44` | secondary text |
| `muted` | `#56655C` | captions, metadata |
| `placeholder` | `#6B786F` | placeholders, fact icons |
| `orange` | `#EA7A1C` | accent buttons, active nav underline, current step |
| `orange-hover` | `#F28B2E` | accent hover |
| `on-orange` | `#1F1003` | text on orange |
| `orange-text` | `#B65410` | eyebrows and orange text on light |
| `orange-dark` | `#8A3E0B` | text on orange tints |
| `orange-deep` | `#5C2A06` | text on `#FCE9D6` banners |
| `peach` | `#F5A25C` | accent text on forest |
| `peach-2` | `#F5B37A` | lock badge text on sensitive tiles |
| `cream` | `#F7F4EC` | page background |
| `cream-2` | `#F1ECDF` | note boxes, marquee band |
| `sand` | `#F3EEE2` | agent strip on cards, chips |
| `sand-2` | `#EFE9DB` | tab track, code chip, dividers |
| `sand-hover` | `#EEE8DA` | nav link hover |
| `line` | `#E4DDCC` | card borders |
| `line-2` | `#D9D1BE` | input and ghost-button borders |
| `line-dashed` | `#D9CBAE` | dashed upload and empty-state borders |
| `mint` | `#E3EFE6` | success tints, selected tiles |
| `peach-tint` | `#FCE9D6` | warning or next-step banners |
| `on-forest` | `#CFE3D6`, `#BFD6C7`, `#A9C4B3`, `#DCEBE1` | text on forest, light to dim |
| `live-green` | `#22A05A` | pulsing "with approved agent" dot |
| `switch-on` | `#16834A` | admin toggles on |
| `danger` | `#B42318` | admin pause buttons and toggles off |
| `danger-tint` | `#FDF1EF` / border `#F1C4BE` | paused switch cards |
| `white` | `#FFFFFF` | cards and inputs |

Photo placeholder background (for non-sensitive items with no photo yet): `radial-gradient(120% 90% at 50% 30%, #F4EFE3 0%, #E2DACA 100%)`.

Sensitive item tile: `background-color: #0B3B26; background-image: repeating-linear-gradient(135deg, rgba(255,255,255,.035) 0 2px, transparent 2px 14px)`.

Home hero scrim: `linear-gradient(90deg, rgba(7,33,21,.92) 0%, rgba(7,33,21,.72) 42%, rgba(7,33,21,.08) 75%)`; on screens up to 760px it becomes a flat `rgba(7,33,21,.78)`.

## Radius

12px controls and buttons · 14px small boxes · 16px fact tiles and banners · 18px small cards · 20 to 24px cards and panels · 26 to 28px large panels and item media · 32px hero and big feature panels · 999px pills.

## Shadows

| Use | Value |
|---|---|
| Focus ring on inputs | `0 0 0 4px rgba(20,82,54,.15)` |
| Primary button hover | `0 12px 24px -12px rgba(11,59,38,.7)` |
| Orange button hover | `0 12px 24px -12px rgba(234,122,28,.8)` |
| Card hover (`.lift`) | `0 28px 50px -26px rgba(11,59,38,.45)` |
| KPI hover | `0 22px 40px -26px rgba(11,59,38,.45)` |
| Current stepper step | `0 0 0 5px rgba(234,122,28,.18)` |
| Selected tile | `0 0 0 3px rgba(11,59,38,.12)` |
| Floating hero cards | `0 24px 50px -20px rgba(0,0,0,.5)` |
| Admin active nav item | `inset 3px 0 0 #EA7A1C` |

## Layout

- Page container `.wrap`: `max-width: 1280px` (Claimant 1320px, Agent 1360px, Admin 1400px), side padding 32px (28px Admin), 16px at 760px and below.
- Sticky public nav: 76px min height, `rgba(247,244,236,.88)` with `backdrop-filter: saturate(1.4) blur(14px)`.
- One breakpoint at 760px; everything else wraps with flex-basis values written in the markup.
- Touch targets are at least 44px everywhere.

## Motion

Main easing: `cubic-bezier(.2,.7,.2,1)`. Full list with durations is in `IMPLEMENTATION_SPEC.md`, section 6. All motion turns off under `prefers-reduced-motion: reduce`.

## Dark mode

The mockup is drawn in light mode only. The repo already has a theme toggle and dark tokens; keep the toggle and map these tokens onto the existing dark palette without changing layout, sizes or motion.
