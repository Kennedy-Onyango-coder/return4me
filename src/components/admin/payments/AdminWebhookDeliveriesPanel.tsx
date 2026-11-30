import { useEffect, useRef, useState } from 'react';
import AdminTableFrame from '../shared/AdminTableFrame';
import { Activity, RefreshCw } from 'lucide-react';
import { WEBHOOK_DELIVERY_EVENT_CATEGORIES, WEBHOOK_DELIVERY_STATUSES } from '../../../config/webhookDeliveries';
import Banner from '../../ui/Banner';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import EmptyState from '../../ui/EmptyState';

interface WebhookDeliveryRow {
  id: string;
  provider: string;
  eventTopic: string | null;
  eventCategory: string;
  authenticated: boolean | null;
  status: string;
  outcomeCode: string | null;
  retryable: boolean | null;
  httpStatus: number | null;
  claimId: string | null;
  paymentSessionId: string | null;
  providerInvoiceId: string | null;
  providerReference: string | null;
  diagnostic: string | null;
  receivedAt: string;
  processedAt: string | null;
  incomplete: boolean;
  sessionResolution: string;
}

interface WebhookDeliveryPage {
  limit: number;
  offset: number;
  hasMore: boolean;
}

const PAGE_SIZE = 25;

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'reconciled') return 'success';
  if (status === 'already_reconciled' || status === 'payout_verification_routed' || status === 'ignored') return 'neutral';
  if (status === 'collection_failure_recorded' || status === 'refused_retryable' || status === 'received' || status === 'processing') return 'warning';
  if (status === 'authentication_rejected' || status === 'validation_rejected' || status === 'refused_permanent' || status === 'internal_error') return 'danger';
  return 'neutral';
}

function displayDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

/**
 * Read-only inspection of payment-provider callbacks. This panel deliberately
 * has no replay, retry, mark-resolved or money-movement action: webhook records
 * are evidence, and the payment recovery paths remain the only authorities.
 */
export default function AdminWebhookDeliveriesPanel({ token }: { token: string | null }) {
  const [rows, setRows] = useState<WebhookDeliveryRow[] | null>(null);
  const [pagination, setPagination] = useState<WebhookDeliveryPage | null>(null);
  const [status, setStatus] = useState('');
  const [eventCategory, setEventCategory] = useState('');
  const [claimId, setClaimId] = useState('');
  const [appliedClaimId, setAppliedClaimId] = useState('');
  const [offset, setOffset] = useState(0);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!token) {
      setRows(null);
      setPagination(null);
      setLoading(false);
      setError('Your administrator session is unavailable. Sign in again to read webhook deliveries.');
      return;
    }

    const controller = new AbortController();
    const currentRequest = ++requestId.current;
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
    if (status) params.set('status', status);
    if (eventCategory) params.set('eventCategory', eventCategory);
    if (appliedClaimId) params.set('claimId', appliedClaimId);

    setLoading(true);
    setError(null);
    fetch(`/api/admin/webhook-deliveries?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error || 'Webhook deliveries could not be read.');
        if (!Array.isArray(payload?.data) || !payload?.pagination) {
          throw new Error('The server returned an invalid webhook-delivery response.');
        }
        if (currentRequest !== requestId.current) return;
        setRows(payload.data);
        setPagination(payload.pagination);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted || currentRequest !== requestId.current) return;
        setError(cause instanceof Error ? cause.message : 'Webhook deliveries could not be read.');
      })
      .finally(() => {
        if (currentRequest === requestId.current) setLoading(false);
      });

    return () => controller.abort();
  }, [token, status, eventCategory, appliedClaimId, offset, reload]);

  const applyClaimFilter = () => {
    setOffset(0);
    setAppliedClaimId(claimId.trim());
  };

  const clearFilters = () => {
    setStatus('');
    setEventCategory('');
    setClaimId('');
    setAppliedClaimId('');
    setOffset(0);
    setReload((value) => value + 1);
  };

  return (
    <section className="space-y-4" aria-labelledby="admin-webhook-deliveries-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="admin-webhook-deliveries-heading" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
            Payment webhook deliveries
          </h2>
          <p className="mt-1 max-w-3xl text-body text-[var(--appearance-text-muted)]">
            Inspect inbound IntaSend callback attempts, authentication results and later payment-session resolution. This is an evidence-only view; it cannot replay callbacks or move money.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" loading={loading} onClick={() => setReload((value) => value + 1)}>
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-1 text-caption font-bold text-[var(--appearance-text-secondary)]">
          Delivery status
          <select value={status} onChange={(event) => { setStatus(event.target.value); setOffset(0); }} className="h-10 w-full rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body">
            <option value="">All statuses</option>
            {WEBHOOK_DELIVERY_STATUSES.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-caption font-bold text-[var(--appearance-text-secondary)]">
          Event category
          <select value={eventCategory} onChange={(event) => { setEventCategory(event.target.value); setOffset(0); }} className="h-10 w-full rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body">
            <option value="">All categories</option>
            {WEBHOOK_DELIVERY_EVENT_CATEGORIES.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-caption font-bold text-[var(--appearance-text-secondary)]">
          Claim reference
          <input value={claimId} onChange={(event) => setClaimId(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') applyClaimFilter(); }} placeholder="Enter claim ID" className="h-10 w-full rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body" />
        </label>
        <div className="flex items-end gap-2">
          <Button type="button" size="sm" variant="primary" onClick={applyClaimFilter}>Apply filter</Button>
          <Button type="button" size="sm" variant="ghost" onClick={clearFilters}>Clear</Button>
        </div>
      </div>

      {error && <Banner kind="error">{error}{rows ? ' Previously loaded records remain visible; refresh to try again.' : ''}</Banner>}
      {loading && !rows && <p className="py-6 text-body text-[var(--appearance-text-muted)]" role="status">Loading webhook deliveries…</p>}

      {rows && rows.length > 0 && (
        <>
          <AdminTableFrame label="Payment webhook deliveries">
            <table className="w-full min-w-[980px] text-left text-caption">
              <thead className="bg-[var(--appearance-surface-muted)] text-[var(--appearance-text-secondary)]">
                <tr>
                  <th scope="col" className="px-3 py-3 font-bold">Received</th>
                  <th scope="col" className="px-3 py-3 font-bold">Delivery</th>
                  <th scope="col" className="px-3 py-3 font-bold">Authentication</th>
                  <th scope="col" className="px-3 py-3 font-bold">References</th>
                  <th scope="col" className="px-3 py-3 font-bold">Session resolution</th>
                  <th scope="col" className="px-3 py-3 font-bold">Diagnostic</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--appearance-border)]">
                {rows.map((row) => (
                  <tr key={row.id} className="align-top">
                    <td className="whitespace-nowrap px-3 py-3 text-[var(--appearance-text-secondary)]">{displayDate(row.receivedAt)}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={statusVariant(row.status)}>{row.status.replaceAll('_', ' ')}</Badge>
                        {row.incomplete && <Badge variant="warning">Incomplete</Badge>}
                      </div>
                      <p className="mt-1 font-semibold">{row.provider} · {row.eventCategory.replaceAll('_', ' ')}</p>
                      <p className="mt-1 text-[var(--appearance-text-muted)]">{row.eventTopic || 'No topic'}{row.httpStatus ? ` · HTTP ${row.httpStatus}` : ''}</p>
                      {row.outcomeCode && <p className="mt-1 font-mono text-[var(--appearance-text-muted)]">{row.outcomeCode}</p>}
                    </td>
                    <td className="px-3 py-3">
                      {row.authenticated === null ? 'Not checked' : row.authenticated ? 'Authenticated' : 'Rejected'}
                      <p className="mt-1 text-[var(--appearance-text-muted)]">Retryable: {row.retryable === null ? 'Unknown' : row.retryable ? 'Yes' : 'No'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p>Claim: <span className="font-mono">{row.claimId || '—'}</span></p>
                      <p className="mt-1 text-[var(--appearance-text-muted)]">Session: <span className="font-mono">{row.paymentSessionId || '—'}</span></p>
                      <p className="mt-1 text-[var(--appearance-text-muted)]">Invoice: <span className="font-mono">{row.providerInvoiceId || '—'}</span></p>
                    </td>
                    <td className="px-3 py-3 text-[var(--appearance-text-secondary)]">{row.sessionResolution.replaceAll('_', ' ')}</td>
                    <td className="max-w-sm whitespace-normal break-words px-3 py-3 text-[var(--appearance-text-muted)]">{row.diagnostic || 'No diagnostic recorded'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableFrame>
          <div className="flex flex-wrap items-center justify-between gap-3 text-caption text-[var(--appearance-text-muted)]">
            <span>Showing {offset + 1}–{offset + rows.length} records · page size {PAGE_SIZE}</span>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="secondary" disabled={offset === 0 || loading} onClick={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))}>Previous</Button>
              <Button type="button" size="sm" variant="secondary" disabled={!pagination?.hasMore || loading} onClick={() => setOffset((value) => value + PAGE_SIZE)}>Next</Button>
            </div>
          </div>
        </>
      )}

      {rows && rows.length === 0 && !error && (
        <EmptyState icon={Activity} title="No webhook deliveries found" description="No callback attempts match the selected filters in this page." />
      )}
      {!rows && error && !loading && (
        <EmptyState icon={Activity} title="Webhook history is unavailable" description="The delivery history could not be read. Check the session and connection, then refresh." />
      )}
    </section>
  );
}
