import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(process.cwd(), 'design/return4me-design-handoff');
const response = 'If this account has a verified email address, a sign-in code has been sent to it. Otherwise, verify your email address first.';
const references = [
  readFileSync(join(root, 'mockup-source/Auth.dc.html'), 'utf8'),
  readFileSync(join(root, 'reference/html/Auth--sign-in-code.html'), 'utf8'),
  readFileSync(join(root, 'reference/jsx/Auth--sign-in-code.tsx'), 'utf8'),
];

describe('Auth sign-in-code drawing correction', () => {
  it('uses the exact privacy-preserving response returned by the existing login endpoint', () => {
    for (const source of references) {
      expect(source).toContain(response);
      expect(source).not.toContain('j••••@gmail.com');
      expect(source).not.toContain('expires in 10 minutes');
    }
  });

  it('keeps the live page server-authoritative and the real five-minute OTP lifetime', () => {
    const live = readFileSync(join(process.cwd(), 'src/components/SignInView.tsx'), 'utf8');
    const server = readFileSync(join(process.cwd(), 'src/server.ts'), 'utf8');
    const auth = readFileSync(join(process.cwd(), 'src/services/customerAuth.ts'), 'utf8');
    expect(live).toContain('{notice ||');
    expect(server).toContain(response);
    expect(auth).toContain('CUSTOMER_OTP_TTL_MS = 5 * 60 * 1000');
  });
});
