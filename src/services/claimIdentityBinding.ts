import { toE164Kenyan } from './auth.ts';

export type ClaimIdentityResolution =
  | { ok: true; ownerPhone: string; ownerEmail: string }
  | { ok: false; reason: 'phone_mismatch' | 'email_unverified'; message: string };

/**
 * Resolve claimant contact identity from the authenticated account.
 *
 * Request-body phone/email values are untrusted. A claim is only created when
 * the submitted phone matches the signed-in account's canonical Kenyan phone
 * and that same account has a verified, syntactically valid email address.
 * The returned email is the sole permitted destination for claim OTP and
 * pickup communications.
 */
export function resolveAuthenticatedClaimIdentity(
  customer: any,
  submittedPhone: unknown,
): ClaimIdentityResolution {
  let accountPhone = '';
  let claimPhone = '';
  try {
    accountPhone = toE164Kenyan(String(customer?.phone || '').replace(/\s+/g, ''));
    claimPhone = toE164Kenyan(String(submittedPhone || '').replace(/\s+/g, ''));
  } catch {
    return {
      ok: false,
      reason: 'phone_mismatch',
      message: 'The phone number must match the phone number on your signed-in account.',
    };
  }

  if (!customer || !/^\+254\d{9}$/.test(accountPhone) || accountPhone !== claimPhone) {
    return {
      ok: false,
      reason: 'phone_mismatch',
      message: 'The phone number must match the phone number on your signed-in account.',
    };
  }

  const email = typeof customer.email === 'string' ? customer.email.trim().toLowerCase() : '';
  const emailIsValid = email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!customer.email_verified_at || !emailIsValid) {
    return {
      ok: false,
      reason: 'email_unverified',
      message: 'Verify the email address on your account before submitting a claim.',
    };
  }

  return { ok: true, ownerPhone: accountPhone, ownerEmail: email };
}
