import { describe, expect, it } from 'vitest';
import { isAgentActionable, isAdminSessionCurrent } from '../auth';

describe('authentication and live-session security predicates', () => {
  it('allows only active agents whose email activation requirements are satisfied', () => {
    expect(isAgentActionable({ status: 'active', contact_email: 'agent@example.test', email_verified_at: new Date() })).toBe(true);
    expect(isAgentActionable({ status: 'active', contact_email: null, email_verified_at: null })).toBe(true);
    expect(isAgentActionable({ status: 'active', contact_email: 'agent@example.test', email_verified_at: null })).toBe(false);
    expect(isAgentActionable({ status: 'suspended', contact_email: null })).toBe(false);
    expect(isAgentActionable(null)).toBe(false);
  });

  it('rejects inactive admins, missing token versions and revoked sessions', () => {
    expect(isAdminSessionCurrent({ is_active: true, token_version: 4 }, 4)).toBe(true);
    expect(isAdminSessionCurrent({ is_active: true, token_version: 4 }, 3)).toBe(false);
    expect(isAdminSessionCurrent({ is_active: true, token_version: 4 }, undefined)).toBe(false);
    expect(isAdminSessionCurrent({ is_active: false, token_version: 4 }, 4)).toBe(false);
    expect(isAdminSessionCurrent(null, 4)).toBe(false);
  });
});
