import { describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { translations } from '../types';
import {
  APPEARANCE_STORAGE_KEY,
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

const appearanceKeys = ['appearanceLabel', 'appearanceLight', 'appearanceDark', 'appearanceSystem'];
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

  it('offers exactly the three supported appearance preferences', () => {
    for (const value of ['light', 'dark', 'system']) {
      expect(control).toContain(`value: '${value}' as const`);
      expect(control).toContain(`data-appearance-option={option}`);
    }
    expect((control.match(/data-appearance-option=/g) || [])).toHaveLength(1);
    expect(control).toContain('aria-pressed={selected}');
    expect(control).toContain('role="group"');
    expect(control).toContain('aria-label={labels.appearance}');
    expect(control).toContain('onClick={() => onChange(option)}');
  });

  it('uses icon-led controls with readable drawer labels and 40px minimum controls', () => {
    expect(control).toContain("import { Monitor, Moon, Sun } from 'lucide-react'");
    expect(control).toContain('min-h-[44px]');
    expect(control).toContain('{fullWidth && <span>{label}</span>}');
    expect(control).toContain('title={label}');
    expect(control).toContain('aria-label={label}');
  });

  it('integrates one shared control in desktop, compact header, drawer and authenticated shell', () => {
    expect(navbar).toContain("import AppearanceControl from './AppearanceControl'");
    expect((navbar.match(/<AppearanceControl /g) || [])).toHaveLength(3);
    expect(navbar).toContain('fullWidth');
    expect(shell).toContain("import AppearanceControl from '../AppearanceControl'");
    expect((shell.match(/<AppearanceControl /g) || [])).toHaveLength(1);
    for (const source of [navbar, shell]) {
      expect(source).toContain('value={appearance}');
      expect(source).toContain('onChange={setAppearance}');
    }
  });

  it('preserves the five public destinations and mounts no language control', () => {
    for (const destination of ["handleNavClick('home')", 't.ownerBtn', 't.finderBtn', 't.becomeAgentBtn', 't.signInBtn']) {
      expect(navbar).toContain(destination);
    }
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
