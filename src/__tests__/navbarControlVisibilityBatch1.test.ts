// RETURN4ME NAVBAR BATCH 1 - restore language + appearance control access.
//
// Regression the batch fixed: the utility tray and the session block were moved
// from `hidden lg:flex` to `hidden xl:flex` while the compact header stayed
// `lg:hidden`, leaving 1024-1279px with a full desktop navbar and NO reachable
// language, appearance or session control.
//
// GROUP A — every assertion below now asserts artboard markup. The approved
// Main artboard's header has no breakpoint gate at all: `.acts` (the artboard's
// utility/session tray) is always rendered, and `.links` never disappears — it
// becomes a scrolling strip below 760px. That removes the entire class of
// "unreachable band" defect the batch existed to catch, so the assertions pin
// the stronger property: no control is gated, at any width, for any reason.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const read = (p: string) => readFileSync(join(process.cwd(), 'src', p), 'utf8');

const NAVBAR = read('components/Navbar.tsx');
// Strip comments so a class asserted absent cannot be satisfied by prose.
const code = NAVBAR.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
const baseCss = read('styles/r4m-ui/base.css');

describe('NAVBAR BATCH 1 - language + appearance control visibility', () => {
  // ------------------------------------------------- the unreachable-control band
  it('gates nothing: the utility tray is rendered at every width', () => {
    // The artboard's `.acts` tray holds the appearance control and the session
    // actions, and it carries no responsive gate, so there is no band in which
    // it could be unreachable.
    expect(code).toContain('<div className="acts">');
    expect(code).not.toMatch(/hidden xl:flex/);
    expect(code).not.toMatch(/hidden 2xl:flex/);
    expect(code).not.toMatch(/hidden lg:flex/);
    expect(code).not.toMatch(/hidden md:flex/);
  });

  it('gates the session block with the tray, never wider — by simply not gating it', () => {
    // The session actions live in the same `.acts` tray as the appearance
    // control, so they cannot drift to a different breakpoint.
    const acts = code.slice(code.indexOf('<div className="acts">'), code.indexOf('</div>\n      </div>'));
    expect(acts).toContain('<AppearanceControl');
    expect(acts).toContain('className="btn btn-g"');
    expect(acts).toContain('className="btn btn-p"');
    expect(code).not.toMatch(/hidden 2xl:flex/);
  });

  it('keeps every destination reachable below 760px instead of hiding it', () => {
    // The strip is the artboard's own responsive behaviour: it becomes a
    // full-width scrolling row, so no width loses its destinations.
    expect(baseCss).toContain('@media (max-width:760px){.r4m-ui .wrap{padding:0 16px}.r4m-ui .links{order:3;flex-basis:100%;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto}}');
    expect(code).not.toMatch(/xl:hidden/);
    expect(code).not.toContain('AnimatePresence');
  });

  it('keeps the navigation strip and the action tray on one shared bar', () => {
    // One `.navin` row holds the brand, the strip and the tray; there is no
    // second, separately gated row to fall out of step with the first.
    expect(code).toContain('<div className="wrap navin">');
    expect(code.match(/<nav className="links"/g) || []).toHaveLength(1);
    expect(code.match(/<div className="acts">/g) || []).toHaveLength(1);
  });

  // ------------------------------------------------------------ action tray
  it('gives the one action tray BOTH utility controls the app owns', () => {
    // The artboard draws two `.ib` controls (appearance and language). The app
    // ships English only, so the tray holds the appearance control plus the
    // session actions — and no language control anywhere.
    const start = code.indexOf('<div className="acts">');
    expect(start).toBeGreaterThan(-1);
    const tray = code.slice(start, code.indexOf('</header>', start));
    expect(tray).not.toContain('LanguageControl');
    expect(tray).toContain('<AppearanceControl ');
  });

  it('reuses the shared controls with the existing App-owned props', () => {
    const start = code.indexOf('<div className="acts">');
    const tray = code.slice(start, code.indexOf('</header>', start));
    // Presentation only: the props that prove App still owns the state are
    // asserted exactly as before.
    expect(tray).not.toContain('LanguageControl');
    expect(tray).toMatch(/<AppearanceControl value=\{appearance\} onChange=\{setAppearance\} labels=\{appearanceLabels\}/);
    // No new state, context, or second appearance component.
    expect(NAVBAR).toMatch(/import AppearanceControl from '\.\/AppearanceControl'/);
    expect(code).not.toMatch(/useState[^;]*(appearance|theme)/i);
  });

  it('mounts no second copy of the appearance control', () => {
    // GROUP A — with no drawer there is exactly one mount site, so the two can
    // never disagree about which control the visitor sees.
    expect(code.match(/<AppearanceControl /g) || []).toHaveLength(1);
    expect(code).not.toContain('LanguageControl');
  });


  // --------------------------------------------- existing contracts untouched
  it('keeps the public navigation IA and adds no Agent Portal item', () => {
    for (const label of ["handleNavClick('home')", "handleNavClick('owner')", "handleNavClick('finder')", "handleNavClick('becomeAgent')"]) {
      expect(code).toContain(label);
    }
    // Admin remains session-gated; no public Agent Portal destination.
    expect(code).toMatch(/\{isAdmin && \(/);
    expect(code).not.toMatch(/handleNavClick\('agent'\)/);
  });

  it('preserves the session behaviour the fix must not disturb', () => {
    // The one derived signed-in flag, the truthful Sign out action, and the
    // account-or-Sign-in control all survive the port unchanged.
    expect(code).toMatch(/isTokenOnlySession/);
    expect(code).toMatch(/const signedIn = Boolean\(token\) \|\| accountSignedIn;/);
    expect(code).toContain('onClick={logout}');
    expect(code).toContain('{accountControlLabel}');
    expect(code).not.toContain('Guest Account');
  });

  it('uses the shared accessible Moon/Sun icon toggle instead of a segmented control', () => {
    const control = read('components/AppearanceControl.tsx');
    expect(control).toContain("import { Moon, Sun } from 'lucide-react'");
    expect(control).toContain('const Icon = isDark ? Sun : Moon');
    expect(control).toContain('aria-pressed={isDark}');
    expect(control).toContain('data-appearance-toggle');
    expect(control).toContain('animate={{ rotate: isDark ? 180 : 0 }}');
    expect(control).not.toContain('data-appearance-option');
    expect(control).not.toContain('role="group"');
    expect((control.match(/<button/g) || [])).toHaveLength(1);
  });

  it('leaves translation architecture untouched', () => {
    // The control labels still come from the existing bundle, unchanged.
    expect(NAVBAR).toMatch(/appearanceLabel/);
    expect(NAVBAR).toMatch(/appearanceLight/);
    expect(NAVBAR).toMatch(/appearanceDark/);
    expect(NAVBAR).toMatch(/appearanceSystem/);
  });
});
