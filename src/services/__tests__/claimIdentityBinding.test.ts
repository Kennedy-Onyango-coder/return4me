import { describe, expect, it } from 'vitest';
import { resolveAuthenticatedClaimIdentity } from '../claimIdentityBinding.ts';

describe('resolveAuthenticatedClaimIdentity', () => {
  const verifiedCustomer = {
    phone: '+254712345678',
    email: 'owner@example.com',
    email_verified_at: new Date('2026-01-01T00:00:00.000Z'),
  };

  it('accepts the authenticated account phone and returns its verified email', () => {
    expect(resolveAuthenticatedClaimIdentity(verifiedCustomer, '0712345678')).toEqual({
      ok: true,
      ownerPhone: '+254712345678',
      ownerEmail: 'owner@example.com',
    });
  });

  it('rejects a phone number that does not belong to the signed-in customer', () => {
    const result = resolveAuthenticatedClaimIdentity(verifiedCustomer, '+254700000000');
    expect(result.ok).toBe(false);
    if (result.ok === false) expect(result.reason).toBe('phone_mismatch');
  });

  it('rejects an unverified email address', () => {
    const result = resolveAuthenticatedClaimIdentity(
      { ...verifiedCustomer, email_verified_at: null },
      '+254712345678',
    );
    expect(result.ok).toBe(false);
    if (result.ok === false) expect(result.reason).toBe('email_unverified');
  });

  it('rejects a missing customer identity', () => {
    expect(resolveAuthenticatedClaimIdentity(null, '+254712345678').ok).toBe(false);
  });
});
