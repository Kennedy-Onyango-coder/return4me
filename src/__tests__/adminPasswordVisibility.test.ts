import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const srcDir = path.resolve(import.meta.dirname, '..');
const adminView = fs.readFileSync(path.join(srcDir, 'components', 'AdminView.tsx'), 'utf8');

describe('administrator password visibility wiring', () => {
  it('enables reveal controls for administrator sign-in and 2FA password re-entry', () => {
    expect(adminView).toContain("id=\"admin-passcode\"");
    expect(adminView).toContain("id=\"twofa-start-password\"");
    expect(adminView).toContain("id=\"twofa-disable-password\"");
    expect((adminView.match(/showPasswordToggle/g) || []).length).toBe(3);
  });

  it('keeps the existing administrator sign-in endpoint and credential payload', () => {
    expect(adminView).toContain("fetch('/api/auth/admin-login'");
    expect(adminView).toContain('body: JSON.stringify({ username, passcode })');
    expect(adminView).toContain('autoComplete="current-password"');
  });
});
