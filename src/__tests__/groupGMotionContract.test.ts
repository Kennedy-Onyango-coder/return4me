import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('Group G motion source contract', () => {
  it('keeps every motion keyframe and declaration in the copied artboard sheets', () => {
    for (const page of ['staff-auth', 'support']) {
      const css = read(`design/return4me-design-handoff/styles/pages/${page}.css`);
      const base = read('design/return4me-design-handoff/styles/r4m-ui.base.css');
      const keyframes = base + css;
      for (const name of ['r4m-rise', 'r4m-scan', 'r4m-pop', 'r4m-flip', 'r4m-spin', 'r4m-fade']) {
        expect(keyframes, `${page} motion layers must define ${name}`).toContain(`@keyframes ${name}`);
      }
      for (const value of [
        'r4m-rise .6s',
        'r4m-scan 2.4s',
        'r4m-pop .7s',
        'r4m-flip .5s',
        'r4m-spin 1s',
        'r4m-fade .25s',
      ]) expect(css, `${page} must retain ${value}`).toContain(value);
      expect(css).toContain('prefers-reduced-motion');
    }
  });

  it('maps the active StaffAuth entry animation and transitions onto live elements', () => {
    const overrides = read('src/styles/r4m-ui/group-g-overrides.css');
    const admin = read('src/components/AdminView.tsx');
    const app = read('src/App.tsx');
    expect(admin).toContain('className="rv r4m-staff-auth-card-shell"');
    expect(admin).toContain('className="r4m-staff-auth-card"');
    expect(admin).toContain('Administrators only. Every sign-in is recorded.');
    expect(admin).toContain("pendingTwoFactorToken ? 'Two-step check' : 'Sign in'");
    expect(overrides).toContain('.r4m-staff-auth-card-shell');
    expect(overrides).toContain('background-image: repeating-linear-gradient(135deg');
    expect(overrides).toContain('.r4m-staff-auth-audit-note');
    expect(admin).toContain('response.status === 429');
    expect(admin).toContain('readAuthRetrySeconds(response)');
    expect(admin).toContain('Sign-in temporarily limited');
    expect(admin).toContain('authLockSeconds !== null');
    expect(admin).toContain('TRY AGAIN IN');
    expect(admin).toContain('setAuthExpired(true)');
    expect(admin).toContain('Your session ended');
    expect(admin).toContain('Money actions ask for your password again, even when you are signed in.');
    expect(admin).toContain('onSessionExpired?.()');
    expect(read('src/App.tsx')).toContain('sessionExpired={adminSessionExpired}');
    expect(read('src/App.tsx')).toContain('onDismissSessionExpired={() => setAdminSessionExpired(false)}');
    expect(app).toContain('<div className="rv w-full">');
    expect(overrides).toContain('.r4m-ui[data-r4m-page="staff-auth"] .rv');
    expect(overrides).toContain('animation: r4m-rise .55s');
    expect(overrides).toContain('transition: border-color .2s,box-shadow .2s');
    expect(overrides).toContain('prefers-reduced-motion: reduce');
    expect(overrides).toContain('animation: none !important');
    expect(overrides).toContain('transition: none !important');
  });

  it('keeps copied page CSS untouched and loads only the Group G override after it', () => {
    const index = read('src/index.css');
    expect(index).toContain('@import "./styles/r4m-ui/pages/staff-auth.css";');
    expect(index).toContain('@import "./styles/r4m-ui/pages/support.css";');
    expect(index).toContain('@import "./styles/r4m-ui/group-g-overrides.css";');
  });
});
