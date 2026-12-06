import { describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { translations } from '../types';
import {
  APPEARANCE_STORAGE_KEY,
  nextAppearancePreference,
  persistAppearance,
  resolveAppearance,
  type AppearancePreference,
} from '../utils/appearancePreference';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.resolve(repoRoot, relative), 'utf8');
const app = read('src/App.tsx');
const navbar = read('src/components/Navbar.tsx');
const shell = read('src/components/dashboard/DashboardShell.tsx');
const control = read('src/components/AppearanceControl.tsx');
const css = read('src/index.css');

const semanticTokens = [
  'background', 'surface', 'surface-muted', 'text-primary', 'text-secondary',
  'text-muted', 'border', 'border-strong', 'accent', 'accent-foreground',
  'focus', 'danger', 'danger-foreground', 'success', 'success-foreground',
  'warning', 'warning-foreground',
];

function darkSystem() {
  return { matchMedia: vi.fn(() => ({ matches: true })) };
}

describe('premium appearance selector', () => {
  it('keeps the shared selector stateless and App-owned', () => {
    expect(control).toContain('value: AppearancePreference');
    expect(control).toContain('onChange: (value: AppearancePreference) => void');
    expect(control).not.toMatch(/useState|localStorage|sessionStorage|matchMedia|return4me\.appearance|prefers-color-scheme/);
    expect(app).toContain('const [appearancePreference, setAppearancePreference] = useState<AppearancePreference>');
  });

  it('renders one accessible icon-only toggle with the correct icon for the effective theme', () => {
    expect(control).toContain("import { Moon, Sun } from 'lucide-react'");
    expect(control).toContain('const Icon = isDark ? Sun : Moon');
    expect(control).toContain('aria-label={actionLabel}');
    expect(control).toContain('aria-pressed={isDark}');
    expect(control).toContain('data-appearance-toggle');
    expect(control).toContain('h-11 w-11');
    expect(control).toContain('animate={{ rotate: isDark ? 180 : 0 }}');
    expect(control).toContain('prefersReducedMotion ? 0 : 0.35');
    expect(control).not.toContain('Monitor');
    expect(control).not.toContain('data-appearance-option');
    expect(control).not.toContain('fullWidth');
    expect(control).not.toContain('minWidth');
    expect((control.match(/<button/g) || [])).toHaveLength(1);
  });

  it('toggles explicit and system preferences to the opposite effective theme', () => {
    expect(nextAppearancePreference('light')).toBe('dark');
    expect(nextAppearancePreference('dark')).toBe('light');
    expect(nextAppearancePreference('system', darkSystem())).toBe('light');
    expect(nextAppearancePreference('system', { matchMedia: vi.fn(() => ({ matches: false })) })).toBe('dark');
  });

  it('integrates one shared control in the artboard action tray and authenticated shell', () => {
    // GROUP A — this now asserts artboard markup: the artboard header has ONE
    // action tray (no desktop row + compact header + drawer trio), so the shared
    // control is mounted once there and once in the authenticated shell. The
    // property the original assertion protected — one shared component, not a
    // second appearance implementation — is asserted by the import and the props.
    expect(navbar).toContain("import AppearanceControl from './AppearanceControl'");
    expect((navbar.match(/<AppearanceControl /g) || [])).toHaveLength(1);
    expect(shell).toContain("import AppearanceControl from '../AppearanceControl'");
    expect((shell.match(/<AppearanceControl /g) || [])).toHaveLength(1);
    for (const source of [navbar, shell]) {
      expect(source).toContain('value={appearance}');
      expect(source).toContain('onChange={setAppearance}');
    }
  });

  it('gives Browse its own artboard destination and mounts no language control', () => {
    for (const destination of ["handleNavClick('home')", "label: 'Browse found items'", 't.finderBtn', 't.becomeAgentBtn', 't.signInBtn']) {
      expect(navbar).toContain(destination);
    }
    expect(read('src/components/HomeView.tsx')).toContain('scrollToFoundItems');
    expect(navbar).not.toMatch(/t\.agentBtn/);
    expect((navbar.match(/<LanguageControl /g) || [])).toHaveLength(0);
    expect(shell).not.toContain('<LanguageControl');
  });

  it('persists the preference, not the resolved system appearance', () => {
    for (const preference of ['light', 'dark', 'system'] as const) {
      const setItem = vi.fn();
      persistAppearance({ setItem }, preference);
      expect(setItem).toHaveBeenCalledWith(APPEARANCE_STORAGE_KEY, preference);
    }
    const setItem = vi.fn();
    const preference: AppearancePreference = 'system';
    persistAppearance({ setItem }, preference);
    expect(resolveAppearance(preference, darkSystem())).toBe('dark');
    expect(setItem).toHaveBeenCalledWith('return4me.appearance', 'system');
    expect(setItem).not.toHaveBeenCalledWith('return4me.appearance', 'dark');
  });

  it('keeps complete light and dark semantic token sets', () => {
    const light = css.slice(css.indexOf(':root {', css.indexOf('APPEARANCE SEMANTIC TOKENS')), css.indexOf("html[data-theme='dark']"));
    const dark = css.slice(css.indexOf("html[data-theme='dark']"));
    for (const token of semanticTokens) {
      expect(light).toContain(`--appearance-${token}:`);
      expect(dark).toContain(`--appearance-${token}:`);
    }
    expect(css).toContain('--appearance-primary: #003820');
    expect(css).toContain('--appearance-primary: #6FD79B');
  });
});
