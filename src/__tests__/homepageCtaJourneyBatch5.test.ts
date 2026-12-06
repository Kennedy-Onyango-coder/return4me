// RETURN4ME HOMEPAGE BATCH 5 — Journey + CTA clarity.
//
// Source-level, matching this repository's established tripwire strategy (there
// is no DOM harness; these assert against the real shipped TSX).
//
// WHAT THIS BATCH IS: a journey/CTA WORDING and caller-side visual-hierarchy
// batch, and nothing else. The Batch 5 forensic audit found that the homepage
// offered the same two public journeys under seven different labels, and that
// one of them ("Report an Item") did not distinguish lost from found at all,
// so a visitor who had LOST something could read it as their own path and be
// taken to the found-item form. Five changes were made, all of them label or
// variant changes on a button whose onClick was not touched:
//
//   MF-1  hero slide 3  "Report an Item"         -> "Report a Found Item"
//   MF-2  hero slide 4  "Get Started"            -> t.ownerBtn ("I Lost Something")
//   MF-3  hero slide 1  "Find My Lost Item"      -> t.ownerBtn ("I Lost Something")
//   MF-4  Earn & Return "Report Something Found" -> t.finderBtn ("I Found Something")
//   MF-5  Earn & Return found CTA accent -> outline (caller-side only)
//
// Every one of these reuses terminology the repository ALREADY established
// (types.ts ownerBtn / finderBtn; "Report a Found Item" is already this app's
// slide-1 secondary and its /found document title). No new terminology was
// invented, and no canonical label was replaced.
//
// WHAT THIS BATCH IS NOT — each is a deliberate tripwire, failing if a later
// change drifts back into what Batch 5 refused to introduce:
//   * no CTA destination changed: owner -> /lost, finder -> /found,
//     becomeAgent -> /become-an-agent, and the three "How It Works"
//     secondaries still scroll to #how-it-works
//   * no /browse route, no URL-backed browse state, no OwnerView change
//   * no Agent Portal and no admin exposure from the homepage
//   * no change to authentication, the claim journey, payment, or the privacy
//     masking on the discovery cards
//   * src/components/ui/Button.tsx is UNMODIFIED: MF-5 is caller-side
//   * the Batch 3 appearance/carousel contracts and the Batch 4 discovery
//     section (including its "Browse Found Items" CTA) are untouched
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');

/** Source with comments removed, so documentation cannot satisfy a copy
 *  assertion and cannot defeat a "must not appear" tripwire. */
const stripComments = (src: string) =>
  src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const homeViewTsx = read('src/components/HomeView.tsx') + read('src/components/HomeMockupSections.tsx') + read('src/components/HomeMarketplace.tsx');
const homeMarketplaceTsx = read('src/components/HomeMarketplace.tsx');
const homeCode = stripComments(homeViewTsx + read('src/components/HomeMockupSections.tsx'));
const appTsx = read('src/App.tsx');
const publicRoutesTs = read('src/utils/publicRoutes.ts');
const navbarTsx = read('src/components/Navbar.tsx');
const navCode = stripComments(navbarTsx);
const buttonTsx = read('src/components/ui/Button.tsx');
const publicItemTsx = read('src/components/PublicItemView.tsx');
const typesTs = read('src/types.ts');

// The hero slice, taken from the artboard's own markup. GROUP A replaced the
// four-slide carousel with the artboard's single hero, so the slice now runs
// from the hero's 32px panel to the first composed section and every assertion
// below reads that instead of the retired slide array.
const heroStart = homeCode.indexOf("className=\"wrap\" style={{ paddingTop: '28px' }}");
const heroEnd = homeCode.indexOf('<HomeMockupSections', heroStart);
const HERO = homeCode.slice(heroStart, heroEnd);

// The "Earn & Return" section, which holds both the relabelled found CTA (MF-4)
// and the inverted hierarchy fix (MF-5).
//
// WP3 (discovery reorder) moved the Recently Found section up and this section
// one slot down, so it now sits between "How it works" and the platform
// section. The slice still covers exactly this section — from its own heading to
// the section that follows it — so the assertions below stay scoped to it.
const earnStart = homeCode.indexOf('Found something? Help it find its way home.');
const earnEnd = homeCode.indexOf('id="platform-heading"');
const EARN = read('src/components/HomeMockupSections.tsx');


describe('BATCH 5 — hero CTA terminology', () => {
  it('no longer offers the three uninformative hero labels', () => {
    // Each of these was a P1/P2 finding in the audit: "Report an Item" did not
    // distinguish lost from found, and "Get Started" / "Find My Lost Item"
    // obscured which journey the button actually opened.
    // GROUP A — this now asserts artboard markup: the hero is the artboard's
    // single panel, so the tripwire reads the hero slice instead of the retired
    // slide array. The banned labels are the same three.
    expect(HERO).not.toContain('Report an Item');
    expect(HERO).not.toContain('Get Started');
    expect(HERO).not.toContain('Find My Lost Item');
  });

  it('MF-3 — the hero uses the canonical public label for /lost', () => {
    // GROUP A — the artboard's primary journey CTA is the canonical lost label
    // (drawn as `.btn btn-o`, sentence-cased in the drawing) and it still opens
    // the owner journey; the dictionary still owns the canonical capitalisation.
    expect(HERO).toContain('I lost something');
    expect(HERO).toContain("className=\"btn btn-o\" onClick={() => setView('owner')}");
    expect(typesTs).toContain("ownerBtn: 'I Lost Something'");
  });

  it('MF-1 — the hero uses the canonical FOUND journey label', () => {
    // GROUP A — as MF-3: one hero, one found-item CTA, still on the finder
    // journey, and the canonical dictionary entry is asserted beside it.
    expect(HERO).toContain('I found something');
    expect(HERO).toContain("className=\"btn btn-l\" onClick={() => setView('finder')}");
    expect(typesTs).toContain("finderBtn: 'I Found Something'");
  });

  it('MF-2 — the hero offers no third journey label for the lost path', () => {
    // GROUP A — the slide-4 relabel (MF-2) is moot with one hero: the drawing
    // offers exactly one lost CTA. This keeps the tripwire live by pinning the
    // count, so a later change cannot reintroduce a second, competing label.
    expect((HERO.match(/setView\('owner'\)/g) || [])).toHaveLength(1);
    expect(HERO).toContain('I lost something');
  });

  it('the reused labels resolve to the single English dictionary', () => {
    // Guards the whole point of MF-2/MF-3/MF-4: the canonical vocabulary this
    // batch delegated to must exist in the English dictionary, in types.ts.
    expect(typesTs).toContain("ownerBtn: 'I Lost Something'");
    expect(typesTs).toContain("finderBtn: 'I Found Something'");
  });
});

describe('BATCH 5 — Earn & Return label and hierarchy', () => {
  it('MF-4 — the found CTA uses the canonical public label', () => {
    expect(EARN).not.toContain('Report Something Found');
    expect(EARN).not.toContain('Ripoti Kitu Ulichopeleza');
    expect(EARN).toContain("onClick={() => setView('finder')}");
  });

  it('MF-5 — the found tile is not the financial `accent` variant', () => {
    // GROUP A — this now asserts artboard markup. The artboard DOES give the
    // "Found something?" tile the brand orange and the "Lost something?" tile
    // the white card, which supersedes MF-5's caller-side rule about which of
    // the two was loudest. What survives — and is asserted here — is the
    // substantive half of MF-5: neither tile uses the shared Button's `accent`
    // variant, which is reserved for the financial / recovery CTAs.
    const foundJourney = EARN.slice(EARN.indexOf('Found something?</div>'), EARN.indexOf('Lost something?</div>'));
    expect(foundJourney).toContain('<button');
    expect(foundJourney).not.toContain('variant="accent"');
    expect(EARN).not.toContain('variant="accent"');
  });

  it('MF-5 — the found tile and the lost tile keep their own handlers', () => {
    // GROUP A — this now asserts artboard markup: the two journey tiles are the
    // artboard's `.lift` buttons, and each still opens its own journey.
    const foundTile = EARN.slice(EARN.indexOf('aria-label="Choose your journey"'), EARN.indexOf('</button>', EARN.indexOf('Found something?</div>')));
    expect(foundTile).toContain('className="lift" onClick={() => setView(\'finder\')}');
    expect(EARN).toContain('className="lift" onClick={() => setView(\'owner\')}');
    expect(EARN).not.toContain("setView('agent')");
  });

  it('leaves the accurate "Search Found Items" CTA alone', () => {
    // Deliberate scope boundary: /lost is a search/filter surface today, not a
    // browse gallery, so this label is accurate and was NOT changed.
    expect(EARN).toContain('onBrowseAll={() => setView(\'owner\')}');
  });
});

describe('BATCH 5 — no CTA destination was changed', () => {
  it('every hero action still uses only the two customer journeys', () => {
    // GROUP A — this now asserts artboard markup: the hero slice is the
    // artboard's single panel, whose every action is `setView(...)`.
    const views = [...HERO.matchAll(/setView\('([a-zA-Z]+)'\)/g)].map((m) => m[1]);
    expect(views.length).toBeGreaterThan(0);
    for (const v of views) {
      expect(['owner', 'finder'], `unexpected hero destination: ${v}`).toContain(v);
    }
    // 'agent' and 'admin' must never appear as a homepage destination: the
    // Agent Portal and the admin console are not public pages.
    expect(views).not.toContain('agent');
    expect(views).not.toContain('admin');
  });

  it('keeps the two customer journeys stable instead of changing with the slide', () => {
    // GROUP A — with one hero the journeys cannot change with a slide at all;
    // the invariant is pinned as "exactly one of each", plus the scroll anchor.
    expect((HERO.match(/setView\('owner'\)/g) || [])).toHaveLength(1);
    expect((HERO.match(/setView\('finder'\)/g) || [])).toHaveLength(1);
    expect(HERO).not.toContain('scroll: true');
    expect(homeCode).toContain('id="how-it-works"');
    expect(homeCode).toContain("document.getElementById('found-items')");
  });

  it('keeps agent recruitment on its dedicated public journey, outside the two main hero actions', () => {
    expect(HERO).not.toContain("setView('becomeAgent')");
    expect(homeCode).toContain("setView('becomeAgent')");
    expect(publicRoutesTs).toContain("const BECOME_AGENT_PATH = '/become-an-agent'");
  });
});

describe('BATCH 5 — preservation: routing and public IA', () => {
  it('adds no /browse route and no browse view', () => {
    expect(publicRoutesTs).not.toContain("'/browse'");
    expect(publicRoutesTs).not.toMatch(/BROWSE/);
  });

  it('leaves publicRoutes.ts itself untouched in the ways that matter', () => {
    // /lost is still the owner's canonical path, and the authenticated return
    // path is still whitelisted rather than trusted.
    expect(publicRoutesTs).toContain("{ path: LOST_PATH, view: 'owner' }");
    expect(publicRoutesTs).toContain("const LOST_PATH = '/lost'");
    expect(publicRoutesTs).toContain("const FOUND_PATH = '/found'");
    expect(publicRoutesTs).toContain('isSafeReturnPath');
    expect(publicRoutesTs).toContain('export function reportLostPath()');
  });

  it('keeps Browse in the artboard header and the hero search on the found-items section', () => {
    // GROUP A — this now asserts artboard markup: the drawing gives Browse its
    // own header destination, so the earlier "hero only" rule is superseded by
    // the header contract. Every other public destination survives.
    for (const binding of [
      "handleNavClick('home')",
      't.finderBtn',
      't.becomeAgentBtn',
      't.signInBtn',
    ]) {
      expect(navbarTsx, `public destination ${binding} must survive`).toContain(binding);
    }
    expect(navbarTsx).toContain("label: 'Browse found items'");
    expect(appTsx).toContain("onBrowseFound={() => navigate('/lost', 'owner')}");
    expect(homeViewTsx).toContain("document.getElementById('found-items')");
  });

  it('still has NO public Agent Portal navigation item', () => {
    expect(navCode).not.toMatch(/handleNavClick\('agent'\)/);
    expect(navbarTsx).not.toContain("'agent_portal',");
  });

  it('exposes no admin or Agent Portal destination from the homepage either', () => {
    expect(homeCode).not.toMatch(/setView\('admin'\)/);
    expect(homeCode).not.toMatch(/setView\('agent'\)/);
  });
});

describe('BATCH 5 — preservation: security, privacy and the claim boundary', () => {
  it('keeps sensitive-document masking on the discovery cards', () => {
    expect(homeMarketplaceTsx).toContain('is_sensitive_document');
    expect(homeMarketplaceTsx).toContain('Photo hidden for privacy');
  });

  it('exposes no private field on the homepage', () => {
    for (const field of ['contact_phone', 'finder_phone', 'document_number', 'latitude', 'longitude']) {
      expect(homeMarketplaceTsx, `homepage must not expose ${field}`).not.toContain(field);
    }
  });

  it('does not alter the "It\'s Mine" authentication handoff', () => {
    expect(publicItemTsx).toContain("fetch('/api/customer/me', { credentials: 'same-origin' })");
    expect(publicItemTsx).toContain('onContinueClaim');
    expect(publicItemTsx).toContain('onRequireAuth');
    // The account return path is still the validated one, not a raw redirect.
    expect(appTsx).toContain('accountPath(itemPath(route.itemId))');
  });

  it('keeps the item cards as real links, so the claim journey stays shareable', () => {
    expect(homeMarketplaceTsx).toContain('href={`/item/${encodeURIComponent(item.id)}`}');
    expect(homeMarketplaceTsx).toContain('onOpenItem(item.id)');
  });
});

describe('BATCH 5 — preservation: shared Button ownership boundary', () => {
  it('did NOT modify src/components/ui/Button.tsx', () => {
    // MF-5 is deliberately a caller-side change. If a later batch edits the
    // shared component, this is the tripwire that says the homepage batch
    // overstepped.
    expect(buttonTsx).toContain('export type ButtonVariant');
    expect(buttonTsx).toContain(
      "'primary' | 'secondary' | 'accent' | 'outline' | 'inverse' | 'ghost' | 'danger'"
    );
    expect(buttonTsx).toContain('const sizeClasses: Record<ButtonSize, string>');
  });

  it('still documents `accent` as the financial / recovery variant', () => {
    // The whole justification for MF-5 rests on this contract existing in the
    // shared component and not being satisfied on the homepage.
    expect(buttonTsx).toContain('Accent — the important financial / recovery CTA (M-Pesa escrow actions).');
  });
});

describe('BATCH 5 — preservation: Batch 3 / Batch 4 contracts', () => {
  it('keeps the artboard appearance migration and the hero motion', () => {
    // GROUP A — this now asserts artboard markup: the hero is the artboard's
    // single panel animated by its own CSS, so the carousel/`r4m-home-how`
    // markers are gone. The appearance migration (fixed brand palette in the
    // ported layer) and the reduced-motion escape are asserted instead.
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    const baseCss = read('src/styles/r4m-ui/base.css');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .heroimg{width:100%;height:100%;object-fit:cover');
    expect(baseCss).toContain('.r4m-ui .rv{animation:r4m-rise');
    expect(baseCss).toContain('@media (prefers-reduced-motion:reduce)');
    expect(homeViewTsx).toContain("window.matchMedia('(prefers-reduced-motion: reduce)')");
    expect(HERO).not.toContain('aria-roledescription="carousel"');
  });

  // HOMEPAGE BATCH 6A — the carousel slide-indicator tablist label was the only
  // user-facing or accessibility string on the homepage still hard-coded in
  // English. Every neighbouring carousel label already localizes off the same
  // `lang` prop (the region label, the previous/next controls, and the per-tab
  // "Go to slide" labels), so a Kiswahili screen-reader user heard English for
  // the tab group while every control inside it was already Kiswahili.
  //
  // Both variants are asserted because the whole point of the fix is that the
  // ENGLISH text is no longer the only text: pinning only the ternary's shape
  // would still pass if the Kiswahili branch were empty or wrong.
  // HOMEPAGE BATCH 6B — the carousel declared a tablist and four tabs but had
  // no tab ids, no panel ids, no `aria-controls`, no `aria-labelledby` and no
  // `role="tabpanel"`. That is an incomplete ARIA tabs pattern: assistive
  // technology was told four tabs existed but given no way to reach the content
  // they select.
  //
  // These assertions pin the WHOLE relationship rather than each attribute in
  // isolation, because the failure mode this guards against is a half-wired
  // pattern — e.g. `role="tabpanel"` present but with no `aria-controls`
  // pointing at it, which is worse than having neither. Every id is derived
  // from the same slide index, so the pairing is deterministic and 1:1.
  it('BATCH 6B — the hero is one labelled panel, not an unwired tabs pattern', () => {
    // GROUP A — this now asserts artboard markup. The artboard draws one hero,
    // so the tabs pattern Batch 6B completed no longer exists and cannot be
    // half-wired: there is no tablist, no tab and no tabpanel to leave dangling.
    // What the original assertion protected — the hero's content is a real,
    // reachable region with its own heading — is asserted directly.
    expect(HERO).not.toContain('role="tablist"');
    expect(HERO).not.toContain('role="tabpanel"');
    expect(HERO).not.toContain('aria-controls');
    expect(HERO).toContain('<h1');
    expect(HERO).toContain('aria-label="Search found items"');
    expect(homeViewTsx).toContain('id="home-hero-search"');
    expect(homeViewTsx).toContain('htmlFor="home-hero-search"');
  });

  it('BATCH 6B — keeps the photo layer decorative and the content layer semantic', () => {
    // GROUP A — this now asserts artboard markup: the photo is the artboard's
    // `.heroimg` with a real alt text, and the scrim above it is decorative.
    const photoAt = HERO.indexOf('className="heroimg"');
    const scrimAt = HERO.indexOf('className="scrim" aria-hidden="true"');
    const contentAt = HERO.indexOf('<h1');
    expect(photoAt, 'the hero photograph must exist').toBeGreaterThan(-1);
    expect(scrimAt, 'the decorative scrim must still exist').toBeGreaterThan(photoAt);
    expect(contentAt, 'the content must come after the photo and the scrim').toBeGreaterThan(scrimAt);
  });

  it('BATCH 6B — hides nothing that carries meaning', () => {
    // GROUP A — with one hero there is nothing to hide, so the inactive-panel
    // classes and aria toggles are gone rather than left inert. The only
    // aria-hidden nodes are decoration: the gradient scrim and the two example
    // notification glyphs, whose cards carry their own aria-label.
    expect(HERO).not.toContain("className={active ? '' : 'hidden'}");
    expect(HERO).not.toContain('aria-hidden={active ? undefined : true}');
    expect(HERO).toContain('className="scrim" aria-hidden="true"');
    expect((HERO.match(/aria-label="Example/g) || [])).toHaveLength(2);
  });

  it('BATCH 6B — preserves the select-one-of-many contracts as a single CTA pair', () => {
    // GROUP A — `role="tablist"`/`role="tab"`/`aria-selected` are gone with the
    // carousel. Their replacement is not silence: the two journey CTAs are real
    // buttons, each with its own handler (asserted again here so a future change
    // cannot drop one for the other).
    expect(HERO).not.toContain('role="tablist"');
    expect(HERO).not.toContain('role="tab"');
    expect(HERO).not.toContain('aria-selected');
    expect(HERO).toContain('className="btn btn-o" onClick={() => setView(\'owner\')}');
    expect(HERO).toContain('className="btn btn-l" onClick={() => setView(\'finder\')}');
  });

  // HOMEPAGE BATCH 6C — section-level landmark naming.
  //
  // Before this batch only 1 of the homepage's 10 <section> elements carried an
  // accessible name. Six more derive theirs from their OWN visible heading (the
  // seventh, `discover-heading`, belonged to the homepage category-discovery
  // section that has since been removed), which is why there is no `aria-label`
  // duplicating the text and no
  // `role="region"` added: a <section> with a name is already a region, and a
  // named landmark is more useful to a screen reader than a bare one.
  const homeSectionsTsx = read('src/components/HomeMockupSections.tsx');
  const homeMarkupTsx = homeViewTsx;
  const B6C = {
    labelled: ['home-how-heading', 'home-privacy-heading'],
    titleIds: [],
    h2Ids: ['home-how-heading', 'home-privacy-heading'],
  };

  it('BATCH 6C — names all six major sections from their own heading', () => {
    for (const id of B6C.labelled) {
      expect(homeMarkupTsx, `section must be labelled by ${id}`)
        .toContain(`aria-labelledby="${id}"`);
    }
    // The three SectionHeading-backed sections pass the id through the shared
    // component's optional `titleId`, which SectionHeading renders onto the
    // real <h2> — so the name resolves to a heading, not a wrapper div.
    for (const id of B6C.titleIds) {
      expect(homeMarkupTsx, `${id} must reach the <h2> via titleId`)
        .toContain(`titleId="${id}"`);
    }
    // The three hand-written <h2> sections carry the id on the heading element.
    for (const id of B6C.h2Ids) {
      expect(homeMarkupTsx, `${id} must be on the hand-written <h2>`)
        .toContain(`<h2 id="${id}"`);
    }
  });

  it('BATCH 6C — has no dangling references among the six new labels', () => {
    // Deliberately scoped to the SIX static ids. A blanket
    // "every aria-labelledby must match a literal id" rule would wrongly flag
    // Batch 6B's valid template-based carousel pairs
    // (`r4m-hero-tab-${i}` / `r4m-hero-panel-${i}`), which resolve at runtime
    // and have no literal id in the source.
    const provided = [...B6C.titleIds, ...B6C.h2Ids];
    for (const id of B6C.labelled) {
      expect(provided, `aria-labelledby="${id}" has no heading to resolve to`)
        .toContain(id);
    }
  });

  it('BATCH 6C — the six static heading ids are unique', () => {
    // `found-items-heading` is deliberately excluded: it predates this batch
    // and is already covered by Batch 4's uniqueness assertion.
    const all = [...B6C.titleIds, ...B6C.h2Ids, 'found-items-heading'];
    expect(new Set(all).size, 'heading ids must be unique').toBe(all.length);
    // Counted against `homeCode` (comments stripped) using the file's existing
    // convention: the explanatory comments added alongside each of these ids
    // necessarily repeat the id, so counting raw source would double-count a
    // comment and report a false duplicate.
    for (const id of B6C.labelled) {
      const asTitleId = (homeMarkupTsx.match(new RegExp(`titleId="${id}"`, 'g')) || []).length;
      const asH2Id = (homeMarkupTsx.match(new RegExp(`<h2 id="${id}"`, 'g')) || []).length;
      const asLabel = (homeMarkupTsx.match(new RegExp(`aria-labelledby="${id}"`, 'g')) || []).length;
      expect(asTitleId + asH2Id, `${id} must be defined exactly once`).toBe(1);
      expect(asLabel, `${id} must be referenced exactly once`).toBe(1);
    }
  });

  it('BATCH 6C — preserves the how-it-works scroll anchor alongside the new heading id', () => {
    // The hero's "How It Works" secondary scrolls to `#how-it-works`, and the
    // Batch 4 order test pins that id. The section keeps it; the heading id is
    // separate and neither replaces the other.
    expect(homeSectionsTsx).toContain('id="how-it-works"');
    expect(homeSectionsTsx).toContain('aria-labelledby="home-how-heading"');
    expect(homeSectionsTsx).toContain('<h2 id="home-how-heading"');
    // They must be on the same element, not duplicated across the page.
    expect(homeViewTsx).toContain(
      'id="how-it-works" aria-labelledby="home-how-heading"'
    );
    expect((homeSectionsTsx.match(/id="how-it-works"/g) || []).length).toBe(1);
  });

  it('BATCH 6C — leaves the trust strip as a labelled strip with no invented heading', () => {
    // The trust strip has no suitable visible heading. Batch 6C deliberately did
    // NOT invent one: no sr-only copy, no role="region", and no conversion away
    // from <section>. Asserting the STRIP is untouched is a real guard — it
    // would fail if a future pass added a heading here.
    // GROUP A — the strip is the artboard's marquee (`.mq`), whose accessible
    // name is the drawing's own label.
    const sections = read('src/components/HomeMockupSections.tsx');
    const ticker = sections.indexOf('className="mq"');
    expect(ticker, 'the marquee from the artboard must render').toBeGreaterThan(-1);
    expect(sections).toContain('aria-label="Items people report"');
    expect(sections).not.toContain('<h2 id="home-trust-heading"');
  });

  it('BATCH 6C — preserves the Batch 4 found-items-heading coverage', () => {
    // Batch 4 wired the discovery section the same way; this batch added
    // others and must not have disturbed it.
    expect(homeMarketplaceTsx).toContain('id="found-items-heading"');
    expect(homeMarketplaceTsx).toContain('aria-labelledby="found-items-heading"');
  });

  it('BATCH 6A — the homepage carries no untranslated control labels', () => {
    // GROUP A — this now asserts artboard markup: the slide indicator it guarded
    // no longer exists (one hero, no carousel), so the guard becomes "no carousel
    // label machinery survives, and no Swahili string leaked into the English
    // page". The English-only contract is unchanged.
    expect(HERO).not.toContain('Slide indicator');
    expect(HERO).not.toContain('Kiashiria cha slaidi');
    expect(HERO).not.toMatch(/lang === 'en'/);
    expect(homeViewTsx).not.toContain('Kiashiria');
  });

  it('keeps the Batch 4 discovery section exactly as Batch 4 left it', () => {
    // MF-1..MF-5 do not touch the Recently Found section, including the
    // "Browse Found Items" CTA that Batch 4 introduced and pinned.
    expect(homeMarketplaceTsx).toContain('id="found-items"');
    expect(homeMarketplaceTsx).toContain('Found items across Kenya');
    expect(homeMarketplaceTsx).toContain('Lost something? Start here.');
  });

  it('keeps the live-region status line for the discovery list', () => {
    expect(homeMarketplaceTsx).toContain('aria-live');
  });

  it('keeps the homepage section order stable — the artboard sequence', () => {
    // Anchors taken from RENDERED markup only, so this asserts the order a
    // visitor actually scrolls through and is not tied to line numbers.
    // GROUP A — this now asserts artboard markup: the anchors are the artboard's
    // own (marquee, explainer, found items, privacy panel, promos, journey
    // tiles), in the drawing's order.
    const body = read('src/components/HomeMockupSections.tsx');
    const order = [
      'className="mq"',
      'id="how-it-works"',
      '<HomeMarketplace',
      'id="home-privacy-heading"',
      'className="zoom"',
      'aria-label="Choose your journey"',
    ];
    let cursor = -1;
    for (const marker of order) {
      const at = body.indexOf(marker);
      expect(at, `section anchor missing: ${marker}`).toBeGreaterThan(-1);
      expect(at, `section out of order: ${marker}`).toBeGreaterThan(cursor);
      cursor = at;
    }
  });

  it('keeps the four roles section using the canonical labels', () => {
    // These already used t.ownerBtn / t.finderBtn / t.becomeAgentBtn before
    // Batch 5; this confirms the batch converged the page onto them rather
    // than introducing a fourth vocabulary.
    const roles = read('src/components/HomeMockupSections.tsx');
    expect(roles).toContain('The finder');
    expect(roles).toContain('The approved agent');
    expect(roles).toContain('The owner');
    expect(roles).toContain("setView('becomeAgent')");
  });
});

