import React, { useCallback, useEffect, useState } from 'react';
import { Button, Input } from '../ui';
import AppearanceControl from '../AppearanceControl';
import type { AppearancePreference } from '../../utils/appearancePreference';

interface CustomerProfile {
  id: string;
  full_name: string;
  phone: string;
  email?: string | null;
  emailVerified?: boolean;
  status: string;
}

interface CustomerSession {
  id: string;
  device: string;
  platform: string;
  current: boolean;
  createdAt: string | null;
  lastSeenAt: string | null;
  expiresAt: string | null;
  revoked: boolean;
}

interface Props {
  customer: CustomerProfile;
  onCustomerUpdated: (customer: CustomerProfile) => void;
  onSessionExpired: () => void;
  appearance?: AppearancePreference;
  onAppearanceChange?: (appearance: AppearancePreference) => void;
}

function formatDate(value: string | null): string {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function CustomerAccountSecurity({
  customer, onCustomerUpdated, onSessionExpired, appearance, onAppearanceChange,
}: Props) {
  const [sessions, setSessions] = useState<CustomerSession[] | null>(null);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [revokeBusy, setRevokeBusy] = useState(false);
  const [fullName, setFullName] = useState(customer.full_name);
  const [profileBusy, setProfileBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [identityKind, setIdentityKind] = useState<'email' | 'phone'>('email');
  const [identityValue, setIdentityValue] = useState('');
  const [identityCode, setIdentityCode] = useState('');
  const [changeId, setChangeId] = useState<string | null>(null);
  const [identityBusy, setIdentityBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const authenticatedFetch = useCallback(async (url: string, init?: RequestInit) => {
    const response = await fetch(url, {
      ...init,
      credentials: 'same-origin',
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
    if (response.status === 401) {
      onSessionExpired();
      throw new Error('Your session has ended. Please sign in again.');
    }
    return response;
  }, [onSessionExpired]);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const response = await authenticatedFetch('/api/customer/sessions');
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'Could not load your signed-in devices.');
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
    } catch (err) {
      if (err instanceof Error) setSessionsError(err.message);
      else setSessionsError('Could not load your signed-in devices. Please try again.');
    } finally {
      setSessionsLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => { void loadSessions(); }, [loadSessions]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const value = fullName.trim();
    if (value.length < 2 || value.length > 120) {
      setError('Enter your full name using 2 to 120 characters.');
      return;
    }
    setProfileBusy(true);
    try {
      const response = await authenticatedFetch('/api/customer/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: value }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.customer) throw new Error(data?.error || 'Your profile could not be updated.');
      onCustomerUpdated(data.customer);
      setFullName(data.customer.full_name);
      setNotice('Your name has been updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your profile could not be updated.');
    } finally {
      setProfileBusy(false);
    }
  };

  const exportData = async () => {
    setError(null);
    setNotice(null);
    setExportBusy(true);
    try {
      const response = await authenticatedFetch('/api/customer/data-export');
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.error || 'Your data export is not available right now.');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `return4me-account-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Your account data export has been prepared.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your data export could not be prepared.');
    } finally {
      setExportBusy(false);
    }
  };

  const requestIdentityChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setIdentityCode('');
    setChangeId(null);
    if (!identityValue.trim()) {
      setError(identityKind === 'email' ? 'Enter the new email address.' : 'Enter the new Kenyan phone number.');
      return;
    }
    setIdentityBusy(true);
    try {
      const response = await authenticatedFetch('/api/customer/profile/identity', {
        method: 'POST',
        body: JSON.stringify({ kind: identityKind, value: identityValue.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'We could not start this change.');
      if (data.success !== true || !data.changeId) {
        throw new Error('We could not confirm delivery of the verification code. Please try again.');
      }
      setChangeId(data.changeId);
      setNotice(identityKind === 'email'
        ? 'A verification code was sent to the new email address. Your current email remains active until you verify it.'
        : 'A verification code was sent to your current verified email address. Your phone number will not change until you verify it.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not start this change.');
    } finally {
      setIdentityBusy(false);
    }
  };

  const verifyIdentityChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!changeId || !/^\d{6}$/.test(identityCode.trim())) {
      setError('Enter the six-digit code from your email.');
      return;
    }
    setIdentityBusy(true);
    try {
      const response = await authenticatedFetch('/api/customer/profile/identity/verify', {
        method: 'POST',
        body: JSON.stringify({ changeId, code: identityCode.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.customer) throw new Error(data?.error || 'The verification code could not be accepted.');
      onCustomerUpdated(data.customer);
      setIdentityValue('');
      setIdentityCode('');
      setChangeId(null);
      setNotice(identityKind === 'email' ? 'Your email address has been verified and updated.' : 'Your phone number has been verified and updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The verification code could not be accepted.');
    } finally {
      setIdentityBusy(false);
    }
  };

  const revokeOtherSessions = async () => {
    setError(null);
    setNotice(null);
    setRevokeBusy(true);
    try {
      const response = await authenticatedFetch('/api/customer/sessions/revoke-others', { method: 'POST' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'Other devices could not be signed out.');
      setConfirmRevoke(false);
      setNotice(data.message || 'Other signed-in devices have been signed out.');
      await loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Other devices could not be signed out.');
    } finally {
      setRevokeBusy(false);
    }
  };

  return (
    <section className="space-y-5" aria-label="Account and security settings">
      {error && <p role="alert" className="rounded-standard border border-[var(--appearance-danger)] bg-[var(--appearance-surface-muted)] px-4 py-3 text-small text-[var(--appearance-danger)]">{error}</p>}
      {notice && <p role="status" className="rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-4 py-3 text-small text-[var(--appearance-text-primary)]">{notice}</p>}

      {/* PROFILE — the drawn card (reference/html/Claimant--profile.html:83-88):
          `section.card` padding 28, a `minmax(240px,1fr)` auto-fit grid, the h2
          at 26px/700 across the whole row, the Full name field, then the phone and
          email lines. The drawn Phone input, the two email toggle checkboxes and
          the drawn `Save changes` label are recorded DRAWN-NOT-LIVE in
          docs/drawing-corrections.md (no endpoint behind any of them), so the two
          read-only lines print the live values in the drawn boxes and the live
          `Save name` action keeps the drawn button position. The grid is exactly
          the drawing's, so the card keeps the drawn height at both widths. */}
      <section className="r4m-account-profile-card" aria-labelledby="account-profile-heading">
        <h2 id="account-profile-heading" className="d r4m-account-profile-title">Profile &amp; alerts</h2>
        <p className="sr-only">Update your display name. Your email address and phone number require verification before they can change.</p>
        <form onSubmit={saveProfile} className="r4m-account-profile-form">
          <Input label="Full name" value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={120} disabled={profileBusy} autoComplete="name" />
          <div className="r4m-account-profile-field">
            <span className="r4m-account-profile-label">{'Phone'}</span>
            <p className="r4m-account-profile-readonly">{customer.phone.replace(/^\+254(\d{3})\d{3}(\d{3})$/, '0$1 *** $2')}</p>
          </div>
          <div className="r4m-account-profile-note">
            <span className="r4m-account-profile-note-label">{'Email'}</span>
            <span className="r4m-account-profile-note-value">
              {customer.email || 'Not provided'}{customer.emailVerified ? ' (verified)' : ' (not verified)'}
            </span>
          </div>
          {/* The drawn second toggle row (Email updates) is DRAWN-NOT-LIVE; this
              cell holds its drawn 48px row so the card keeps the artboard height. */}
          <div className="r4m-account-profile-slot" aria-hidden="true" />
          <div className="r4m-account-profile-actions">
            <Button type="submit" variant="primary" size="md" loading={profileBusy} disabled={fullName.trim() === customer.full_name}>Save name</Button>
          </div>
        </form>
      </section>

      <details className="r4m-account-security-more">
        <summary>{'Security, devices, data and appearance'}</summary>
        <div className="mt-4 space-y-5">
          {appearance && onAppearanceChange && (
            <div className="r4m-account-appearance-control">
              <AppearanceControl
                value={appearance}
                onChange={onAppearanceChange}
                labels={{ appearance: 'Appearance', light: 'Light', dark: 'Dark', system: 'System' }}
              />
            </div>
          )}
      <section className="space-y-3" aria-labelledby="account-identity-heading">
        <div>
          <h2 id="account-identity-heading" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">Change email or phone</h2>
          <p className="mt-1 text-small text-[var(--appearance-text-muted)]">A verification code is sent by email. Your existing sign-in details remain active until verification succeeds.</p>
        </div>
        {!changeId ? (
          <form onSubmit={requestIdentityChange} className="max-w-2xl space-y-3 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4 sm:p-5">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Identifier to change">
              <Button type="button" size="md" variant={identityKind === 'email' ? 'primary' : 'outline'} onClick={() => { setIdentityKind('email'); setIdentityValue(''); }}>Email address</Button>
              <Button type="button" size="md" variant={identityKind === 'phone' ? 'primary' : 'outline'} onClick={() => { setIdentityKind('phone'); setIdentityValue(''); }}>Phone number</Button>
            </div>
            <Input
              label={identityKind === 'email' ? 'New email address' : 'New Kenyan phone number'}
              value={identityValue}
              onChange={(event) => setIdentityValue(event.target.value)}
              type={identityKind === 'email' ? 'email' : 'tel'}
              autoComplete={identityKind === 'email' ? 'email' : 'tel'}
              maxLength={identityKind === 'email' ? 254 : 20}
              disabled={identityBusy}
            />
            <Button type="submit" variant="primary" size="md" loading={identityBusy}>Send verification code</Button>
          </form>
        ) : (
          <form onSubmit={verifyIdentityChange} className="max-w-2xl space-y-3 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4 sm:p-5">
            <Input label="Six-digit email verification code" value={identityCode} onChange={(event) => setIdentityCode(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" maxLength={6} autoComplete="one-time-code" disabled={identityBusy} />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" size="md" loading={identityBusy}>Verify change</Button>
              <Button type="button" variant="ghost" size="md" disabled={identityBusy} onClick={() => { setChangeId(null); setIdentityCode(''); setNotice(null); }}>Cancel</Button>
            </div>
          </form>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="account-sessions-heading">
        <div>
          <h2 id="account-sessions-heading" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">Signed-in devices</h2>
          <p className="mt-1 text-small text-[var(--appearance-text-muted)]">Review devices signed in to your account. You can sign out all other devices while keeping this one active.</p>
        </div>
        {sessionsLoading ? (
          <p className="text-small text-[var(--appearance-text-muted)]" aria-live="polite">Loading your signed-in devices…</p>
        ) : sessionsError ? (
          <div className="space-y-2">
            <p role="alert" className="text-small text-[var(--appearance-danger)]">{sessionsError}</p>
            <Button type="button" variant="outline" size="md" onClick={() => void loadSessions()}>Try again</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <ul className="space-y-2">
              {(sessions || []).map((session) => (
                <li key={session.id} className="rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-[var(--appearance-text-primary)]">{session.device} · {session.platform}</p>
                    <span className="text-caption font-bold text-[var(--appearance-text-muted)]">{session.current ? 'This device' : session.revoked ? 'Signed out' : 'Other device'}</span>
                  </div>
                  <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">Last seen: {formatDate(session.lastSeenAt)}</p>
                </li>
              ))}
            </ul>
            {sessions && sessions.some((session) => !session.current && !session.revoked) && (
              confirmRevoke ? (
                <div className="rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-4 space-y-3">
                  <p className="text-small text-[var(--appearance-text-primary)]">This will sign out every other device. This device will stay signed in. Continue?</p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="danger" size="md" loading={revokeBusy} onClick={() => void revokeOtherSessions()}>Sign out other devices</Button>
                    <Button type="button" variant="ghost" size="md" disabled={revokeBusy} onClick={() => setConfirmRevoke(false)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <Button type="button" variant="outline" size="md" onClick={() => setConfirmRevoke(true)}>Sign out other devices</Button>
              )
            )}
            {sessions?.length === 0 && <p className="text-small text-[var(--appearance-text-muted)]">No device sessions were returned.</p>}
            <Button type="button" variant="ghost" size="md" onClick={() => void loadSessions()}>Refresh devices</Button>
          </div>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="account-export-heading">
        <div>
          <h2 id="account-export-heading" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">Your data</h2>
          <p className="mt-1 text-small text-[var(--appearance-text-muted)]">Download a copy of the personal account data Return4me makes available to you.</p>
        </div>
        <Button type="button" variant="outline" size="md" loading={exportBusy} onClick={() => void exportData()}>Download my account data</Button>
      </section>
        </div>
      </details>
    </section>
  );
}
