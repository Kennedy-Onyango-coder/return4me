import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

const SECRET = 'auth-regression-test-secret-with-more-than-32-characters';
let verifyToken: (token: string) => any;

beforeAll(async () => {
  vi.stubEnv('JWT_SECRET', SECRET);
  vi.stubEnv('NODE_ENV', 'test');
  vi.resetModules();
  const auth = await import('../auth');
  verifyToken = auth.verifyToken;
});

afterAll(() => vi.unstubAllEnvs());

describe('JWT verification security contract', () => {
  const payload = {
    userId: 'synthetic-user',
    phone: '+254700000000',
    role: 'admin',
    username: 'synthetic-admin',
    tokenVersion: 7,
  };

  it('accepts the explicitly supported HS256 algorithm and preserves token version', () => {
    const token = jwt.sign(payload, SECRET, { algorithm: 'HS256', expiresIn: '5m' });
    expect(verifyToken(token)).toMatchObject({ userId: 'synthetic-user', role: 'admin', tokenVersion: 7 });
  });

  it('rejects a validly signed token using a different HMAC algorithm', () => {
    const token = jwt.sign(payload, SECRET, { algorithm: 'HS512', expiresIn: '5m' });
    expect(verifyToken(token)).toBeNull();
  });

  it('rejects expired tokens', () => {
    const token = jwt.sign(payload, SECRET, { algorithm: 'HS256', expiresIn: -1 });
    expect(verifyToken(token)).toBeNull();
  });
});
