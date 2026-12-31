import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// ---------------------------------------------------------------------------
// Phase 8.1 — public navigation + design-foundation regression tripwires.
//
// WHY SOURCE-LEVEL: this repository has no DOM test harness, and its views are
// plain TSX files, so the public information architecture is asserted against
// the real source the same way claimStatusPrivacy / ownerPickupDetailsState do.
// These are deliberately tripwires: each fails if a later change reintroduces
// the exact defect the Phase 8 audit found.
// ---------------------------------------------------------------------------

const repoRoot = path.resolve(__dirname, '../..');
// GROUP A — line endings are normalised so a `\n`-shaped assertion is about the
// markup, not about this checkout's CRLF. Nothing else about the reads changed.
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8').replace(/\r\n/g, '\n');

// The "new code must not introduce X" tripwires below must judge the CODE, not
// the prose: these files document the very defects they fix (they name stone-*,
// localStorage, tokens and the internal portal in comments), so comments are
// stripped before those assertions rather than weakening the documentation.
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const navbarTsx = read('src/components/Navbar.tsx');
const appTsx = read('src/App.tsx');
const typesTs = read('src/types.ts');
const publicRoutesTs = read('src/utils/publicRoutes.ts');
const signInTsx = read('src/components/SignInView.tsx');
const becomeAgentTsx = read('src/components/BecomeAgentView.tsx');
const ownerViewTsx = read('src/components/OwnerView.tsx');
const homeViewTsx = read('src/components/HomeView.tsx');
const indexCss = read('src/index.css');
// Code-only views of the two new screens (see stripComments).
const signInCode = stripComments(signInTsx);
const becomeAgentCode = stripComments(becomeAgentTsx);

describe('public navigation IA (Phase 8.1)', () => {
  it('keeps the primary public destinations and Sign In action, in the artboard\'s five-link order', () => {
    // GROUP A — this now asserts artboard markup: the approved Main artboard's
    // header carries FIVE destinations (Home · Browse found items · I Lost
    // Something · I Found Something · Become an Agent) plus the session-aware
    // account control. The earlier expectation that Browse stayed out of the
    // navigation is superseded by the drawing, and the rest of the contract —
    // every destination routes through the app's one navigation handler, and
    // the account control keeps its own label — is asserted exactly as before.
    expect(navbarTsx).toContain("handleNavClick('home')");
    expect(navbarTsx).toContain("label: 'Browse found items'");
    expect(navbarTsx).toContain('onBrowseFound');
    // GROUP A — the hero keeps its own search entry point (the artboard's
    // `.search` bar) even though Browse now also sits in the header.
    expect(homeViewTsx).toContain('role="search"');
    expect(homeViewTsx).toContain('scrollToFoundItems');
    expect(navbarTsx).toContain("{ id: 'report-lost', label: 'I Lost Something'");
    expect(navbarTsx).toContain('handleReportLostClick');
    expect(navbarTsx).toContain('t.finderBtn');
    expect(navbarTsx).toContain('t.becomeAgentBtn');
    expect(navbarTsx).toContain('t.signInBtn');
    // The five destinations are declared in exactly one list, in the
    // artboard's order, so the header cannot drift into two rows of different
    // meaning.
    const destinations = navbarTsx.slice(navbarTsx.indexOf('const destinations'), navbarTsx.indexOf('return ('));
    const order = ["label: 'Home'", "label: 'Browse found items'", "label: 'I Lost Something'", 'label: t.finderBtn', 'label: t.becomeAgentBtn'];
    for (const label of order) expect(destinations).toContain(label);
  });

  it('no longer exposes the Agent Portal as a public navigation destination', () => {
    // The label is rendered from t.agentBtn, so removing that binding makes the
    // string unreachable in every public surface (desktop, drawer, tab bar).
    expect(navbarTsx).not.toMatch(/t\.agentBtn/);
    expect(navbarTsx).not.toMatch(/>\s*Agent Portal\s*</);
    // ...and the internal label is intentionally still available for
    // non-navigation use, which is what the brief allows.
    expect(typesTs).toContain("agentBtn: 'Agent Portal'");
    // The homepage hero must not deep-link the portal either: every public
    // agent entry point now flows through the 'becomeAgent' journey.
    expect(homeViewTsx).not.toMatch(/view: 'agent'/);
  });

  it('the one navigation strip carries the whole public IA, with no divergent second surface', () => {
    // GROUP A — this now asserts artboard markup: the artboard has ONE
    // `<nav class="links">` strip (no drawer, no bottom tab bar), so the
    // danger the original assertion guarded against — two navigation surfaces
    // drifting apart — is structurally gone. What is asserted is stronger: all
    // five destinations render from the single `destinations` array, and no
    // second navigation surface exists to diverge.
    expect(navbarTsx).not.toMatch(/handleNavClick\('agent'\)/);
    expect(navbarTsx).toContain('<nav className="links" aria-label="Main navigation">');
    expect(navbarTsx).toContain('{destinations.map((destination) => (');
    expect(navbarTsx).not.toContain('Mobile Bottom Tab Bar');
    // The word "drawer" only survives in the comment that records WHY it is
    // gone, so the code-only view is what must be free of it.
    expect(stripComments(navbarTsx)).not.toContain('drawer');
    // Sign In still routes through the one chooser view, and the public agent
    // journey still routes through 'becomeAgent'.
    expect(navbarTsx).toMatch(/handleNavClick\('signin'\)/);
    expect(navbarTsx).toMatch(/handleNavClick\('becomeAgent'\)/);
  });

  it('the unauthenticated drawer no longer offers "Account"/"My Account" as a destination', () => {
    // The drawer entry adapts: Sign In in public mode, My Account only inside
    // the account surface.
    expect(navbarTsx).toMatch(/isAccountView \? \(lang === 'en' \? 'My Account'/);
    // The contradictory "Guest Account" placeholder is gone.
    expect(navbarTsx).not.toContain('Guest Account');
    expect(navbarTsx).not.toContain('Akaunti ya Mgeni');
  });

  it('the public navigation labels exist in the single English dictionary', () => {
    for (const key of ['becomeAgentBtn', 'signInBtn']) {
      expect(typesTs.match(new RegExp(`${key}:`, 'g'))?.length ?? 0).toBe(1);
    }
    expect(typesTs).toContain("becomeAgentBtn: 'Become an Agent'");
    // Restored to the drawing's sentence case. The drawn public nav writes
    // "Sign in" (`reference/jsx/BecomeAgent--default.tsx:33-35`); the live
    // dictionary carried "Sign In", which also changed the outline button's
    // advance width enough to shift the whole drawn link row 1px at 1440.
    // See docs/drawing-corrections.md (Step 2b, nav label).
    expect(typesTs).toContain("signInBtn: 'Sign in'");
    expect(typesTs).not.toMatch(/\\bsw\\s*:/);
  });
});

describe('agent access is preserved, not removed (Phase 8.1)', () => {
  it('/agent_portal is still the agent destination used by the public journey', () => {
    expect(appTsx).toContain("navigate('/agent_portal', 'agent')");
    expect(publicRoutesTs).toContain("const AGENT_PATH = '/agent_portal';");
  });

  it('the Sign In chooser presents both paths and delegates to existing auth surfaces', () => {
    // GROUP D: the chooser is the drawn "Welcome back" artboard, so it now runs
    // the customer sign-in flow in place instead of only handing off. What must
    // stay true is that it uses the SAME endpoints, in the SAME order, with the
    // same bodies as the /account gate — and that it invents no mechanism of its
    // own (no bearer token, no storage, no third auth service).
    expect(signInCode).toContain('Send sign-in code');
    expect(signInCode).toContain('Agent sign in');
    expect(signInCode).toContain('Apply to become an agent');
    const endpoints = (signInCode.match(/'\/api\/customer\/[a-z/]+'/g) || []).map((s) => s.slice(1, -1));
    expect(endpoints).toEqual([
      '/api/customer/register',
      '/api/customer/login',
      '/api/customer/login',
      '/api/customer/login/verify',
    ]);
    expect(signInCode).not.toMatch(/localStorage|sessionStorage|document\.cookie/);
    expect(signInCode).not.toMatch(/bearer/i);
    expect(signInCode).not.toMatch(/customer_token|admin_token|agent_token/);
  });

  it('the public agent journey does not invent a second registration flow or numbers', () => {
    expect(becomeAgentCode).toContain('Agent sign in');
    // GROUP D restored the drawing, so the port's own sentence ("Agent sign-in
    // and registration are handled on the same secure page.") is gone. What it
    // protected is unchanged and is now stated where the drawn page states it:
    // registration is not a second flow on this page, it is the portal's.
    // See docs/drawing-corrections.md GROUP D.
    expect(becomeAgentCode).toContain('Applications are completed inside the agent portal');
    expect(becomeAgentCode).not.toMatch(/fetch\(/);
    expect(becomeAgentCode).not.toMatch(/api\//);
    // No invented economics: the only economic claim made is "a share of the
    // recovery fee" (which the fee engine implements) — never an amount. The
    // currency patterns are word-bounded because the journey now explains
    // itself in prose, and a bare /KES/i also matches the English word "makes".
    expect(becomeAgentCode).not.toMatch(/\bKES\b|\bKsh\b|\/=|shillings|%|per item/i);
  });

  it('AgentView itself was not modified by this phase (its auth flow is untouched)', () => {
    const agentViewTsx = read('src/components/AgentView.tsx');
    expect(agentViewTsx).toContain('Agent Login');
    expect(agentViewTsx).toContain('Apply to be Agent');
  });
});

describe('design foundation (Phase 8.1)', () => {
  it('defines the five-step typography scale with a 12px floor', () => {
    for (const step of ['caption', 'small', 'body', 'heading', 'display']) {
      expect(indexCss).toContain(`--text-${step}:`);
    }
    // 0.75rem === 12px: nothing smaller is approved for UI text.
    expect(indexCss).toMatch(/--text-caption:\s*0\.75rem;/);
  });

  it('adds semantic surface/text aliases that reuse the existing brand values', () => {
    for (const token of ['--color-ink:', '--color-ink-muted:', '--color-canvas-muted:', '--color-canvas-sunken:', '--color-line-subtle:']) {
      expect(indexCss).toContain(token);
    }
    // The aliases must reuse existing brand colours, not introduce new ones.
    for (const value of ['#003820', '#605B50', '#F4EFE6', '#FDF8EE', '#E8E1D3']) {
      expect(indexCss).toContain(value);
    }
  });

  it('newly written UI introduces NO arbitrary text sizes and NO stone-* palette', () => {
    for (const [name, code] of [['SignInView', signInCode], ['BecomeAgentView', becomeAgentCode]] as const) {
      expect(code, `${name} must not use text-[Npx]`).not.toMatch(/text-\[\d+px\]/);
      expect(code, `${name} must not use the stone-* palette`).not.toMatch(/stone-/);
      // Raw status palettes are banned; the semantic tokens exist for this.
      expect(code, `${name} must not use raw status palettes`).not.toMatch(/\b(bg|text|border)-(emerald|amber|sky|red|green)-\d/);
    }
  });

  it('the corrected claim microcopy stays corrected', () => {
    // P0-A: the Swahili copy that leaked the internal component name into
    // customer-facing text. (The component itself is untouched and still
    // imported — only the leaked sentence had to go.)
    expect(ownerViewTsx).not.toContain('katika VerificationForm');
    expect(ownerViewTsx).not.toMatch(/Hatua ya mwacha/);
    expect(ownerViewTsx).toContain("from './VerificationForm'");
    // P0-B: the claim-id placeholder matches the real CLM-###### format.
    expect(ownerViewTsx).toContain('CLM-482913');
    expect(ownerViewTsx).not.toContain('R4M-CLM-A1B2C3');
    // P0-C: no hardcoded bilingual heading (Swahili forced into English mode).
    expect(ownerViewTsx).not.toContain('Thibitisha Umiliki (Confirm Confidence)');
    // The sub-12px label in the same step is gone.
    expect(ownerViewTsx).not.toContain('text-[7px]');
  });

  it('no emoji anywhere in UI source', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(tsx|ts)$/.test(entry.name)) files.push(full);
      }
    };
    walk(path.resolve(repoRoot, 'src'));
    const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
    const offenders = files.filter((f) => emoji.test(fs.readFileSync(f, 'utf8')));
    expect(offenders, `emoji found in: ${offenders.join(', ')}`).toEqual([]);
  });
});

describe('accessibility + addressability of the new public screens (Phase 8.1)', () => {
  it('keeps desktop navigation text-led and keeps utility controls reachable at every width', () => {
    // GROUP A — this now asserts artboard markup. The artboard's header is a
    // single text-led `.links` strip inside `.wrap .navin`, with the utility
    // controls in `.acts`; there is no breakpoint-gated desktop row and no
    // compact fallback that could black out a width range, because the strip
    // never disappears — below 760px it becomes a horizontally scrolling strip
    // (the artboard's own responsive rule). The components below are asserted in
    // the app-owned layer where the artboard's `<a>` rules are restated for the
    // app's buttons.
    const components = read('src/styles/r4m-ui/components.css');
    expect(navbarTsx).toContain('<div className="wrap navin">');
    expect(navbarTsx).toContain('<div className="acts">');
    expect(navbarTsx).not.toContain('hidden xl:flex');
    expect(navbarTsx).not.toContain('hidden 2xl:flex');
    // ...and the strip really is the artboard's: base.css carries the
    // 760px scrolling rule, and the buttons keep the artboard's text-led look.
    const base = read('src/styles/r4m-ui/base.css');
    expect(base).toContain('.r4m-ui .links{display:flex;gap:2px;flex-wrap:wrap;flex:1;justify-content:center}');
    expect(base).toContain('@media (max-width:760px){.r4m-ui .wrap{padding:0 16px}.r4m-ui .links{order:3;flex-basis:100%;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto}}');
    // The label sits at the padding edge, like the drawing's `.links a` — a
    // centred <button> label fell 18px below the drawn row at 390px.
    expect(components).toContain('.r4m-ui .links button{position:relative;display:inline-flex;align-items:flex-start;padding:10px 14px');
    expect(components).toContain('white-space:nowrap');
  });

  it('gives every public destination a 44px keyboard/touch target on the mobile strip', () => {
    // GROUP A — this now asserts artboard markup: the bottom tab bar the
    // original assertion walked is gone, and every destination now lives in the
    // one `.links` strip. The 44px floor it protected is asserted where it is
    // now declared — the sub-760px rule that turns the strip into the app's
    // mobile navigation — so no destination can be smaller than a thumb target
    // at the width where the strip IS the navigation.
    const components = read('src/styles/r4m-ui/components.css');
    const mobileRule = components.slice(components.indexOf('@media (max-width:760px){\n  .r4m-ui .links button'));
    expect(mobileRule).toContain('min-height:44px');
    // Every destination is a real button with native activation and focus.
    expect(navbarTsx).toContain('type="button"');
    expect(navbarTsx).not.toContain('outline-none');
    expect(navbarTsx).not.toContain('focus-visible:ring');
    // ...and the focus indicator itself is the shared one, never suppressed.
    const componentsLayer = read('src/styles/r4m-ui/components.css');
    expect(componentsLayer).toContain('.r4m-ui :is(a,button,[role="button"]):focus-visible{outline:2px solid #145236;outline-offset:2px}');
  });

  it('primary CTAs meet the 44px touch-target floor (Button size="lg" is 52px)', () => {
    expect(signInCode).toContain("from './ui/Button'");
    const signInLargeButtons = signInCode.match(/size="lg"/g) || [];
    expect(signInLargeButtons.length).toBeGreaterThanOrEqual(2);
    // BecomeAgent follows its approved standalone artboard: native .btn
    // controls have a 48px floor and FAQ buttons retain a 44px minimum.
    const becomeAgentCss = read('src/styles/r4m-ui/pages/become-agent.css');
    expect(becomeAgentCss).toMatch(/\.btn\{[^}]*min-height:48px/);
    expect(becomeAgentCss).toMatch(/\.faq button\{[^}]*min-height:44px/);
    // GROUP A — the header's controls now take their height from the artboard's
    // `.btn` (min-height:46px) and `.ib` (44px) instead of a Tailwind class, so
    // the floor is asserted on the artboard rules that own it.
    const base = read('src/styles/r4m-ui/base.css');
    expect(base).toContain('min-height:46px');
    expect(base).toContain('.r4m-ui .ib{width:44px;height:44px');
  });

  it('the new screens are restorable public views (Back/refresh do not dead-end)', () => {
    expect(publicRoutesTs).toMatch(/RESTORABLE_VIEWS[^=]*=\s*\[[^\]]*'signin'/);
    expect(publicRoutesTs).toMatch(/RESTORABLE_VIEWS[^=]*=\s*\[[^\]]*'becomeAgent'/);
    // ...while the authentication-gated surfaces stay excluded, exactly as before.
    expect(publicRoutesTs).not.toMatch(/RESTORABLE_VIEWS[^=]*=\s*\[[^\]]*'admin'/);
    expect(publicRoutesTs).not.toMatch(/RESTORABLE_VIEWS[^=]*=\s*\[[^\]]*'agent'/);
  });

  it('the new screens use semantic headings and real buttons (no div-onClick navigation)', () => {
    for (const [name, code] of [['SignInView', signInCode], ['BecomeAgentView', becomeAgentCode]] as const) {
      expect(code, `${name} must use a section element`).toContain('<section');
      expect(code, `${name} must use a heading element`).toContain('<h2');
      expect(code, `${name} must not use div-onClick`).not.toMatch(/<div[^>]*onClick=/);
      expect(code, `${name} must not fake a button`).not.toMatch(/role="button"/);
    }
  });

  it('each new screen has an English per-view document title (screen-reader route announcement)', () => {
    expect(appTsx).toContain("signin: 'Sign In | Return4me'");
    expect(appTsx).toContain("becomeAgent: 'Become an Agent | Return4me'");
    expect(appTsx).not.toMatch(/signin:\s*\{\s*en:/);
    expect(appTsx).not.toMatch(/becomeAgent:\s*\{\s*en:/);
  });
});


describe('R0/R1 design handoff parity — Home navigation and motion', () => {
  it('gives Browse its own destination in the artboard header, and keeps the hero search', () => {
    // GROUP A — this now asserts artboard markup: the drawing puts "Browse found
    // items" in the header between Home and I Lost Something, so the earlier
    // "keep Browse out of the global navigation" rule is superseded. The rest of
    // the contract is unchanged: the destination is real, and the hero still
    // lands the visitor on the found-items section.
    expect(navbarTsx).toContain("label: 'Browse found items'");
    expect(navbarTsx).toContain("onClick: () => {\n        if (onBrowseFound) onBrowseFound();");
    expect(appTsx).toContain("onBrowseFound={() => navigate('/lost', 'owner')}");
    expect(homeViewTsx).toContain('scrollToFoundItems');
    expect(homeViewTsx).toContain("document.getElementById('found-items')");
  });

  it('wires the Home artboard motion to the live React markup', () => {
    // GROUP A — this now asserts artboard markup: the motion is the artboard's
    // own CSS (`.rv`/`.bob`/`.mq`/`.dashline` in styles/r4m-ui), not the retired
    // mockup-fidelity.css Home blocks, so the assertions point at the layer that
    // actually animates the page — including its reduced-motion escape.
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    const baseCss = read('src/styles/r4m-ui/base.css');
    const sections = read('src/components/HomeMockupSections.tsx');
    expect(homeCss).toContain("@keyframes mq{from{transform:translateX(0)}to{transform:translateX(-50%)}}");
    expect(homeCss).toContain('animation:mq 40s linear infinite');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .bob{animation:r4m-home-bob 5s ease-in-out infinite}');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .dashline{stroke-dasharray:6 8;animation:dash 2.4s linear infinite}');
    expect(baseCss).toContain('@keyframes r4m-rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}');
    expect(baseCss).toContain('@media (prefers-reduced-motion:reduce){.r4m-ui, .r4m-ui *, .r4m-ui *::before, .r4m-ui *::after{animation:none!important;transition:none!important}}');
    expect(sections).toContain('className="mq"');
    expect(sections).toContain('className="mqi" aria-hidden="true"');
  });
});
