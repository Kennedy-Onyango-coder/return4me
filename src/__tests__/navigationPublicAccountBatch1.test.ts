import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsePublicRoute, pathForView } from '../utils/publicRoutes';

const read = (file: string) => readFileSync(join(process.cwd(), 'src', file), 'utf8');

describe('public and account navigation batch N-01/N-02', () => {
  it('gives Privacy and Terms their own refreshable public paths', () => {
    expect(pathForView('privacy')).toBe('/privacy');
    expect(pathForView('terms')).toBe('/terms');
    expect(parsePublicRoute('/privacy')).toEqual({ kind: 'view', view: 'privacy' });
    expect(parsePublicRoute('/terms')).toEqual({ kind: 'view', view: 'terms' });
  });

  it('exposes the public navigation strip as the navigation landmark', () => {
    // GROUP A — this now asserts artboard markup: the artboard has ONE
    // navigation landmark (no drawer, no bottom bar), and it keeps the same
    // main-content focus handoff after every destination click.
    const navbar = read('components/Navbar.tsx');
    expect(navbar).toContain('<nav className="links" aria-label="Main navigation">');
    expect(navbar).toContain('document.getElementById(\'main-content\')?.focus()');
    expect(navbar).not.toContain("aria-label={'Mobile navigation'}");
    expect(navbar).not.toContain("aria-label={'Site menu'}");
  });

  it('uses a closed account-section allowlist and reflects section state in the URL', () => {
    const dashboard = read('components/CustomerDashboard.tsx');
    expect(dashboard).toContain("const ACCOUNT_SECTION_KEYS = new Set<AccountSectionKey>([...ACCOUNT_SECTION_ORDER, 'notifications'])");
    expect(dashboard).toContain("new URLSearchParams(window.location.search).get('section')");
    expect(dashboard).toContain("window.history.pushState(window.history.state, '', target)");
    expect(dashboard).toContain("window.addEventListener('popstate', onPopState)");
    expect(dashboard).toContain("if (isSafeReturnPath(returnTo)) params.set('next', returnTo)");
    expect(dashboard).not.toMatch(/setTab\(\s*['"](?:[^'"]+)['"]\s*\)/);
  });

  it('does not put private account data or credentials in navigation URLs', () => {
    const dashboard = read('components/CustomerDashboard.tsx');
    expect(dashboard).toContain("params.set('section', next)");
    expect(dashboard).not.toMatch(/params\.set\(['"](?:phone|claimId|token|otp|secret)['"]/i);
  });
});
