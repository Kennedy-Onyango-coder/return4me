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

  it('uses the measured xl desktop row and one compact disclosure below xl', () => {
    expect(navbar).toContain('hidden xl:flex min-w-0 flex-1 items-center justify-center gap-1 rounded-full');
    expect(navbar).toContain('flex xl:hidden items-center gap-1 md:gap-2');
    expect(navbar).toContain("aria-label={'Open menu'}");
    expect(navbar).toContain("aria-label={'More navigation options'}");
    expect(navbar).toContain('aria-controls="public-nav-menu"');
    expect(navbar).toContain('lastMenuTriggerRef.current = event.currentTarget');
    expect(navbar).toContain('lastMenuTriggerRef.current?.focus()');
    expect(navbar).toContain("aria-label={'Site menu'}");
  });

  it('keeps desktop destinations text-led and gives the navigation group a premium container', () => {
    expect(navbar).toContain('hidden xl:flex min-w-0 flex-1 items-center justify-center gap-1 rounded-full');
    expect(navbar).toContain('rounded-full px-3 text-body');
    expect(navbar).toContain("aria-current={currentView === 'becomeAgent' ? 'page' : undefined}");
  });

  it('tests Escape focus restoration through the compact header menu control', () => {
    expect(browserAudit).toContain('button[aria-label="Open menu"]');
    expect(browserAudit).not.toContain('button[aria-label="More navigation options"]');
    expect(browserAudit).toContain('focusRestored:document.activeElement===b');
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
    expect(navbar).not.toMatch(/handleNavClick\\('agent'\\)/);
  });
});
