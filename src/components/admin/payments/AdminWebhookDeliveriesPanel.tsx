import { useEffect, useRef, useState } from 'react';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import { Activity, RefreshCw } from 'lucide-react';
import { WEBHOOK_DELIVERY_EVENT_CATEGORIES, WEBHOOK_DELIVERY_STATUSES } from '../../../config/webhookDeliveries';
import Banner from '../../ui/Banner';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import EmptyState from '../../ui/EmptyState';
import AdminWebhookDeliveryDetail, { WEBHOOK_DELIVERY_DETAIL_ID } from './AdminWebhookDeliveryDetail';
import {
  NO_TOPIC_TEXT,
  webhookAuthenticationLabel,
  webhookDateTimeLabel,
  webhookDiagnosticLabel,
  webhookRetryableLabel,
  type WebhookDeliveryRow,
} from './webhookDeliveryDetail';

interface WebhookDeliveryPage {
  limit: number;
  offset: number;
  hasMore: boolean;
}

const PAGE_SIZE = 25;

/**
 * The chip the drawn board paints in the Authentication column, chosen from the
 * server's `authenticated` boolean and never inferred from the HTTP code. `null`
 * means no challenge was configured for the callback at all, which is information
 * rather than a fault, so it takes the quiet variant instead of danger.
 *
 * This function replaced a `statusVariant(status)` that coloured a status pill in
 * the Delivery column: the pill carried the raw enum (`authentication rejected`)
 * and its two-word label set that column's width floor. The status is still
 * printed - as words under these chips - and its severity is readable from the
 * authentication verdict beside it.
 */
function authenticationVariant(authenticated: boolean | null): 'success' | 'danger' | 'info' {
  if (authenticated === null) return 'info';
  return authenticated ? 'success' : 'danger';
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
  // STEP 7 (GROUP H - item 6): which delivery's own fields are open in the drawn
  // panel. Selection is a view state of a row already on this page - it issues no
  // request, and a row that leaves the page simply closes the panel.
  const [selectedId, setSelectedId] = useState<string | null>(null);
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

  const selectedRow = rows?.find((row) => row.id === selectedId) ?? null;

  return (
    <section className="space-y-4" aria-labelledby="admin-webhook-deliveries-heading">
      {/* The drawn sheet prints ONE lede between the page title and the filter row.
          The live console already prints it above this section, so the old visible
          h2 + second paragraph stacked two near-identical descriptions between the
          title and the board - content the drawing does not have. The heading stays
          for the section's accessible name (and for the guard that names this
          panel); it is simply not painted. The one control that row carried, the
          re-read, moves into the filter row where the drawing puts the section's
          single action. */}
      <h2 id="admin-webhook-deliveries-heading" className="sr-only">
        Payment webhook deliveries
      </h2>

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
          <Button type="button" size="sm" variant="secondary" loading={loading} onClick={() => setReload((value) => value + 1)}>
            <RefreshCw size={16} aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      {error && <Banner kind="error">{error}{rows ? ' Previously loaded records remain visible; refresh to try again.' : ''}</Banner>}
      {loading && !rows && <p className="py-6 text-body text-[var(--appearance-text-muted)]" role="status">Loading webhook deliveries…</p>}

      {rows && rows.length > 0 && (
        <div className="r4m-admin-case-board">
          <AdminDataTable
            footer={
              <div className="flex w-full flex-wrap items-center justify-between gap-3 text-caption text-[var(--appearance-text-muted)]">
                <span>Showing {offset + 1}–{offset + rows.length} records · page size {PAGE_SIZE}</span>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="secondary" disabled={offset === 0 || loading} onClick={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))}>Previous</Button>
                  <Button type="button" size="sm" variant="secondary" disabled={!pagination?.hasMore || loading} onClick={() => setOffset((value) => value + PAGE_SIZE)}>Next</Button>
                </div>
              </div>
            }
          >
            <AdminTableFrame label="Payment webhook deliveries">
              {/* `r4m-admin-webhook-deliveries` is the hook for the scoped rules in
                  pages/admin-sections.css that let THESE cells wrap: the drawn
                  console's own sheet paints every admin cell `white-space:nowrap`,
                  and a cell carrying a provider diagnostic is a sentence, not an
                  identifier. See that file's STEP 7 block before changing it. */}
              {/* A FIXED layout with the six drawn columns spelled out in
                  percentages, because auto layout sizes a column to its widest
                  unbreakable word: `signature_mismatch` (151px) and a nowrap
                  `Authenticated` pill (126px) between them pushed the table to
                  801px inside a 734px card, and the sixth drawn column - the
                  Diagnostic, the reason this board exists - fell off the right
                  edge. The shares below are the measured needs of the widest
                  unbreakable thing in each column at the 45rem phone floor (see
                  artifacts/probe-webhooks-widths.mjs): 15 + 24 + 20 + 14 + 13 + 14.
                  `min-w-[45rem]` is a FLOOR for the phone, not a desktop width -
                  720px is narrower than the 734px card, so the desktop card never
                  scrolls, and below it the frame scrolls sideways as it always has. */}
              <table className="r4m-admin-webhook-deliveries w-full min-w-[45rem] table-fixed text-left text-caption">
                <colgroup>
                  <col className="w-[15%]" />
                  <col className="w-[24%]" />
                  <col className="w-[20%]" />
                  <col className="w-[14%]" />
                  <col className="w-[13%]" />
                  <col className="w-[14%]" />
                </colgroup>
                <thead className="bg-[var(--appearance-surface-muted)] text-[var(--appearance-text-secondary)]">
                  <tr>
                    <th scope="col" className="px-2 py-3 font-bold">Received</th>
                    <th scope="col" className="px-2 py-3 font-bold">Delivery</th>
                    <th scope="col" className="px-2 py-3 font-bold">Authentication</th>
                    <th scope="col" className="px-2 py-3 font-bold">References</th>
                    <th scope="col" className="px-2 py-3 font-bold">Session resolution</th>
                    <th scope="col" className="px-2 py-3 font-bold">Diagnostic</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--appearance-border)]">
                  {rows.map((row) => (
                    <tr key={row.id} className="align-top">
                      <td className="px-2 py-3 text-[var(--appearance-text-secondary)]">
                        {/* The drawn cell prints the day on one line and the time
                            under it. Split at the label's own comma so neither
                            half can be broken mid-token ("2/11/202" / "6,") by a
                            column that is only 87px wide before its padding. */}
                        {webhookDateTimeLabel(row.receivedAt).split(', ').map((part) => (
                          <span key={part} className="block whitespace-nowrap">{part}</span>
                        ))}
                      </td>
                      <td className="px-2 py-3">
                        {/* The drawn cell leads with the delivery reference
                            (`WH-7710 · payment.complete`); the live cell did not
                            print the id at all. It is a real button because it
                            opens the panel beside the table. */}
                        <button
                          type="button"
                          onClick={() => setSelectedId((current) => (current === row.id ? null : row.id))}
                          aria-controls={WEBHOOK_DELIVERY_DETAIL_ID}
                          aria-expanded={selectedId === row.id}
                          aria-label={`Open delivery ${row.id}`}
                          className="text-left font-mono font-bold text-[var(--appearance-primary)] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--appearance-primary)]"
                        >
                          {row.id}
                        </button>
                        <p className="mt-1 text-[var(--appearance-text-muted)]">{row.eventTopic || NO_TOPIC_TEXT}{row.httpStatus ? ` · HTTP ${row.httpStatus}` : ''}</p>
                        {row.outcomeCode && <p className="mt-1 font-mono text-[var(--appearance-text-muted)]">{row.outcomeCode}</p>}
                      </td>
                      <td className="px-2 py-3">
                        {/* The drawn board puts its chips HERE, beside the field
                            they describe: `Authenticated`, and `Incomplete` beside
                            it on the delivery that is not fully reconciled. The
                            live board printed the same words as a badge in the
                            DELIVERY cell, where the long status (`authentication
                            rejected`) set the column's floor: two words in one
                            pill, 188px of a 734px card, and the sixth drawn column
                            fell off the right edge. The status itself is still
                            printed - in words, under the chips it belongs to. */}
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={authenticationVariant(row.authenticated)}>{webhookAuthenticationLabel(row.authenticated)}</Badge>
                          {row.incomplete && <Badge variant="warning">Incomplete</Badge>}
                        </div>
                        <p className="mt-1 text-[var(--appearance-text-muted)]">Status: {row.status.replaceAll('_', ' ')}</p>
                        <p className="mt-1 text-[var(--appearance-text-muted)]">Retryable: {webhookRetryableLabel(row.retryable)}</p>
                      </td>
                      <td className="px-2 py-3">
                        <p>Claim: <span className="font-mono">{row.claimId || '—'}</span></p>
                        <p className="mt-1 text-[var(--appearance-text-muted)]">Session: <span className="font-mono">{row.paymentSessionId || '—'}</span></p>
                        <p className="mt-1 text-[var(--appearance-text-muted)]">Invoice: <span className="font-mono">{row.providerInvoiceId || '—'}</span></p>
                      </td>
                      <td className="px-2 py-3 text-[var(--appearance-text-secondary)]">{row.sessionResolution.replaceAll('_', ' ')}</td>
                      <td className="px-2 py-3 text-[var(--appearance-text-muted)]">
                        {/* The provider's sentence is the only free text in the
                            drawn board; capping its preferred width keeps it from
                            bidding the column's width up and squeezing the five
                            columns around it. */}
                        <p className="max-w-[15rem]">{webhookDiagnosticLabel(row.diagnostic)}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </AdminTableFrame>
          </AdminDataTable>

          <AdminWebhookDeliveryDetail row={selectedRow} onClose={() => setSelectedId(null)} />
        </div>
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
