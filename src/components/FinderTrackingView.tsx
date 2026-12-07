import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Clock3,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

interface FinderTrackingMilestone {
  key: string;
  label: string;
  completed: boolean;
  occurred_at: string | null;
}

interface FinderTrackingData {
  item_reference: string;
  item_name: string;
  status_label: string;
  expires_at: string;
  milestones: FinderTrackingMilestone[];
}

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const INVALID_LINK_MESSAGE = 'This private tracking link is invalid, expired, or has been revoked.';

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Nairobi',
  }).format(date);
}

/**
 * The raw bearer token is read only from the URL fragment and kept in a ref.
 * It is never placed in React state, route state, storage, page copy or logs.
 * URL fragments are not sent to the web server or in Referer headers, and are
 * retained so the Finder can safely refresh this page while the link is valid.
 */
export default function FinderTrackingView() {
  const tokenRef = useRef<string | null>(null);
  const [tracking, setTracking] = useState<FinderTrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const [error, setError] = useState('');
  const [retryable, setRetryable] = useState(false);

  const loadTracking = async (token: string, signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    setRetryable(false);
    try {
      const response = await fetch('/api/finder/tracking', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal,
      });
      if (response.status === 429) {
        setRetryable(true);
        setError('Too many attempts. Please wait a little before trying this link again.');
        return;
      }
      const data = await response.json().catch(() => null);
      if (response.status >= 500) {
        setRetryable(true);
        setTracking(null);
        setError('We could not load progress. Check your connection and try again.');
        return;
      }
      if (!response.ok || !data?.tracking) {
        setRetryable(false);
        setTracking(null);
        setError(INVALID_LINK_MESSAGE);
        return;
      }
      setTracking(data.tracking as FinderTrackingData);
    } catch {
      if (!signal?.aborted) {
        setRetryable(true);
        setError('We could not load progress. Check your connection and try again.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const token = window.location.hash.slice(1);
    if (!TOKEN_PATTERN.test(token)) {
      setError(INVALID_LINK_MESSAGE);
      setLoading(false);
      return;
    }
    tokenRef.current = token;
    const controller = new AbortController();
    void loadTracking(token, controller.signal);
    return () => controller.abort();
    // The bearer token is intentionally read once from the fragment, not from
    // route props or state. The page has no route-driven refresh dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = () => {
    const token = tokenRef.current;
    if (token) void loadTracking(token);
  };

  const revoke = async () => {
    const token = tokenRef.current;
    if (!token || revoking) return;
    setRevoking(true);
    setError('');
    try {
      const response = await fetch('/api/finder/tracking/revoke', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (response.status === 429) {
        setError('Too many attempts. Please wait a little before trying again.');
        return;
      }
      if (!response.ok) {
        setError(INVALID_LINK_MESSAGE);
        return;
      }
      tokenRef.current = null;
      setTracking(null);
      setRevoked(true);
      setConfirmingRevoke(false);
    } catch {
      setError('We could not revoke this link. Check your connection and try again.');
    } finally {
      setRevoking(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-16 text-center" role="status" aria-live="polite">
        <LoaderCircle className="mx-auto mb-4 animate-spin text-primary-green" size={32} aria-hidden="true" />
        <p className="font-semibold text-ink-muted">Loading your private progress…</p>
      </div>
    );
  }

  if (revoked) {
    return (
      <section className="w-full max-w-2xl mx-auto px-4 py-12" aria-labelledby="finder-tracking-title">
        <div className="rounded-2xl border border-line-subtle bg-white p-6 sm:p-8 text-center space-y-4">
          <ShieldCheck className="mx-auto text-emerald-700" size={38} aria-hidden="true" />
          <h1 id="finder-tracking-title" className="text-2xl font-extrabold text-primary-green">Tracking link revoked</h1>
          <p className="text-ink-muted">This private link can no longer be used to view report progress.</p>
        </div>
      </section>
    );
  }

  if (!tracking) {
    return (
      <section className="w-full max-w-2xl mx-auto px-4 py-12" aria-labelledby="finder-tracking-title">
        <div className="rounded-2xl border border-line-subtle bg-white p-6 sm:p-8 text-center space-y-4">
          <XCircle className="mx-auto text-red-600" size={38} aria-hidden="true" />
          <h1 id="finder-tracking-title" className="text-2xl font-extrabold text-primary-green">Private tracking unavailable</h1>
          <p className="text-ink-muted" role="alert">{error || INVALID_LINK_MESSAGE}</p>
          <p className="text-sm text-ink-muted">If you still have the original email, open its private link. Never share that link with anyone.</p>
          {retryable && tokenRef.current && (
            <button type="button" onClick={refresh} className="min-h-11 rounded-xl border border-line-subtle px-5 py-2.5 text-sm font-semibold text-primary-green hover:bg-brand-beige focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
              Try again
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="w-full max-w-3xl mx-auto px-4 py-10 sm:py-14" aria-labelledby="finder-tracking-title">
      <div className="rounded-2xl border border-line-subtle bg-white p-5 sm:p-8 shadow-sm space-y-7">
        <header className="space-y-3">
          <div className="flex items-center gap-2 text-emerald-700">
            <ShieldCheck size={20} aria-hidden="true" />
            <span className="text-xs font-extrabold uppercase tracking-wider">Private report tracking</span>
          </div>
          <h1 id="finder-tracking-title" className="text-2xl sm:text-3xl font-extrabold text-primary-green">Your found-item progress</h1>
          <p className="text-ink-muted text-sm">This page shows limited progress for the report. It does not display claimant details, contact information or private evidence.</p>
        </header>

        <div className="rounded-xl bg-brand-beige border border-line-subtle p-4 sm:p-5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Item reported</p>
          <p className="text-lg font-bold text-primary-green">{tracking.item_name}</p>
          <p className="font-mono text-sm text-ink-muted">Reference: {tracking.item_reference}</p>
          <p className="text-sm font-semibold text-primary-green" role="status" aria-live="polite">{tracking.status_label}</p>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-extrabold text-primary-green">Progress milestones</h2>
          <ol className="space-y-4">
            {tracking.milestones.map((milestone) => {
              const occurredAt = formatDate(milestone.occurred_at);
              return (
                <li key={milestone.key} className="flex items-start gap-3">
                  <span className="mt-0.5 shrink-0" aria-hidden="true">
                    {milestone.completed
                      ? <CheckCircle2 className="text-emerald-700" size={21} />
                      : <Circle className="text-stone-300" size={21} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={milestone.completed ? 'font-semibold text-primary-green' : 'text-ink-muted'}>{milestone.label}</p>
                    {occurredAt && <p className="text-xs text-ink-muted mt-1">{occurredAt}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="border-t border-line-subtle pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-ink-muted flex items-center gap-1.5">
            <Clock3 size={15} aria-hidden="true" />
            Link expires {formatDate(tracking.expires_at) || 'after its validity period'}.
          </p>
          <button type="button" onClick={refresh} className="inline-flex items-center justify-center gap-2 rounded-xl border border-line-subtle px-4 py-2.5 text-sm font-semibold text-primary-green hover:bg-brand-beige focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
            <RefreshCw size={16} aria-hidden="true" /> Refresh progress
          </button>
        </div>

        {error && <p role="alert" className="text-sm text-red-700 flex items-center gap-2"><AlertCircle size={17} aria-hidden="true" />{error}</p>}

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
          <p className="text-sm text-amber-950">Anyone with this private link can view these limited milestones. If you no longer want it to work, revoke it now.</p>
          {!confirmingRevoke ? (
            <button type="button" onClick={() => setConfirmingRevoke(true)} className="min-h-11 rounded-xl border border-amber-700 px-4 py-2.5 text-sm font-bold text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
              Revoke this private link
            </button>
          ) : (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Confirm link revocation">
              <button type="button" onClick={() => void revoke()} disabled={revoking} className="min-h-11 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
                {revoking ? 'Revoking…' : 'Confirm revocation'}
              </button>
              <button type="button" onClick={() => setConfirmingRevoke(false)} disabled={revoking} className="min-h-11 rounded-xl border border-line-subtle px-4 py-2.5 text-sm font-semibold text-primary-green">
                Keep link active
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
