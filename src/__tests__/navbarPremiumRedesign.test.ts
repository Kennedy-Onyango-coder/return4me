import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (path: string) => readFileSync(join(process.cwd(), 'src', path), 'utf8');
const navbar = read('components/Navbar.tsx');
const appearance = read('components/AppearanceControl.tsx');
const browserAudit = readFileSync(join(process.cwd(), 'scripts/audit-browser.mjs'), 'utf8');

describe('premium global navigation redesign', () => {
  it('retains the existing official wordmark asset and home action', () => {
    expect(navbar).toContain('/assets/logo_wordmark_transparent.png');
    expect(navbar).toContain("handleNavClick('home')");
    expect(navbar).not.toContain('return4me-logo-new');
  });

  it('uses the artboard bar and needs no compact disclosure', () => {
    // GROUP A — this now asserts artboard markup: the drawing has one `.wrap
    // navin` bar whose destination strip never disappears, so there is no
    // breakpoint gate and no disclosure to keep in step with it.
    expect(navbar).toContain('<div className="wrap navin">');
    expect(navbar).toContain('<nav className="links" aria-label="Main navigation">');
    expect(navbar).toContain('<div className="acts">');
    expect(navbar).not.toContain("aria-label={'Open menu'}");
    expect(navbar).not.toContain('public-nav-menu');
    expect(navbar).not.toContain('lastMenuTriggerRef');
  });

  it('keeps destinations text-led inside the artboard strip and active state wired', () => {
    expect(navbar).toContain('<nav className="links" aria-label="Main navigation">');
    expect(navbar).toContain("aria-current={destination.active ? 'page' : undefined}");
    expect(navbar).toContain("active: currentView === 'becomeAgent'");
    // The strip's own look is the artboard's, declared once in the app layer.
    const components = read('styles/r4m-ui/components.css');
    expect(components).toContain(".r4m-ui .links button{position:relative;display:inline-flex;align-items:flex-start;padding:10px 14px");
  });

  it('exercises the artboard header in the browser audit without a disclosure control', () => {
    // GROUP A — the audit no longer has an Escape/menu control to test, so it
    // asserts the artboard strip instead: five destinations, one row, one
    // active marker, and no drawer trigger anywhere.
    expect(browserAudit).toContain('nav[aria-label="Main navigation"]');
    expect(browserAudit).toContain('Browse found items');
    expect(browserAudit).toContain('drawerTrigger');
    expect(browserAudit).not.toContain('lastMenuTriggerRef');
  });

  it('keeps the icon appearance switch stateless, keyboard-operable and reduced-motion aware', () => {
    expect(appearance).toContain('onChange: (value: AppearancePreference) => void');
    expect(appearance).toContain("import { Moon, Sun } from 'lucide-react'");
    expect(appearance).toContain('aria-pressed={isDark}');
    expect(appearance).toContain('aria-label={actionLabel}');
    expect(appearance).toContain('h-11 w-11');
    expect(appearance).toContain('animate={{ rotate: isDark ? 180 : 0 }}');
    expect(appearance).toContain('prefersReducedMotion ? 0 : 0.35');
    expect(appearance).not.toMatch(/localStorage|sessionStorage|matchMedia|useState/);
    expect(appearance).not.toContain('role="group"');
  });

  it('preserves separate customer and operator session presentation', () => {
    expect(navbar).toContain('const signedIn = Boolean(token) || accountSignedIn;');
    expect(navbar).toContain('const isTokenOnlySession = Boolean(token) && !accountSignedIn && !isAccountView;');
    expect(navbar).toContain('{isAdmin && (');
    expect(navbar).not.toContain("handleNavClick('agent')");
  });
});
