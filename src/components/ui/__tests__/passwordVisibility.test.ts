import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const uiDir = path.resolve(import.meta.dirname, '..');
const read = (name: string) => fs.readFileSync(path.join(uiDir, name), 'utf8');

describe('shared password visibility control', () => {
  const input = read('Input.tsx');

  it('only renders the reveal control when explicitly enabled for a password field', () => {
    expect(input).toContain('showPasswordToggle = false');
    expect(input).toContain("rest.type === 'password'");
    expect(input).toContain('canRevealPassword && (');
  });

  it('uses a non-submitting accessible button with a stateful label', () => {
    expect(input).toContain('type="button"');
    expect(input).toContain("passwordVisible ? 'Hide password' : 'Show password'");
    expect(input).toContain('aria-pressed={passwordVisible}');
    expect(input).toContain('setPasswordVisible((visible) => !visible)');
  });

  it('keeps the actual input type in sync with visibility state', () => {
    expect(input).toContain("type={canRevealPassword && passwordVisible ? 'text' : rest.type}");
    expect(input).toContain("canRevealPassword ? 'pr-12' : ''");
  });

  it('keeps the reveal control disabled with its parent field', () => {
    expect(input).toContain('disabled={disabled}');
  });
});
