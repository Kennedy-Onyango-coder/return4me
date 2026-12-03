import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import Banner from '../../ui/Banner';
import Button from '../../ui/Button';
import EmptyState from '../../ui/EmptyState';
import SectionHeading from '../../ui/SectionHeading';
import Skeleton from '../../ui/Skeleton';
import { ICON_SIZE } from '../../ui/iconSize';
import PayoutReconciliationTable from './PayoutReconciliationTable';
import {
  AdminPayoutReconciliationApiError,
  fetchUnresolvedPayouts,
  submitManualPayoutVerification,
  formatRecordedAt,
  type PayoutReconciliationRow,
} from '../../../services/adminPayoutReconciliationApi';

// =============================================================================
// BATCH 2 — UNRESOLVED PAYOUTS (ADMIN CONSOLE PANEL, READ-ONLY)
// =============================================================================
// The one place the console reads GET /api/admin/payout-reconciliation. It is
// deliberately a DISCLOSED panel rather than a tab: the overview already reports
// the unresolved-payout COUNT (Batch 1), and this is the rows behind it, read
// only when an operator asks for them — so the console's ordinary cost is
// unchanged.
//
// REQUEST DISCIPLINE (the same rules as LostReportsAdministration)
//   * one request per (mount, Refresh) — no polling, no per-row request;
//   * AbortController AND a sequence guard (`requestId`), so a slow response for
//     a superseded read can never overwrite a newer one, and leaving the tab
//     cancels a read that is no longer wanted;
//   * an aborted read is silent — it is not an error and must never be shown as
//     one (a cancelled refresh would otherwise look like a failure);
//   * nothing is logged.
//
// WHAT IT MAY NOT DO
//   There is no retry, no resubmit, no "mark as paid" and no refund control here,
//   and the client it uses cannot express one. The Refresh control re-READS the
//   list; it never re-sends a payout. That distinction is the whole point of the
//   surface: a payout whose provider outcome is unresolved may already have moved
//   money, so the only correct action is a manual check with the provider.
//
// MISSING NEVER MEANS ZERO
//   A read that failed leaves the last successfully-read rows in place and says
//   they may be out of date; a first read that failed shows the error and NO empty
//   state, because "No unresolved payouts" would be a false statement about money.
// =============================================================================

/** The panel's DOM id, so the console's disclosure button can point at it. */
export const PAYOUT_RECONCILIATION_PANEL_ID = 'payout-reconciliation-panel';

const HEADING_ID = 'payout-reconciliation-heading';

export default function PayoutReconciliationPanel({ token }: { token: string | null }) {
  const [rows, setRows] = useState<PayoutReconciliationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [lastReadAt, setLastReadAt] = useState('');
  const [manualRow, setManualRow] = useState<PayoutReconciliationRow | null>(null);
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualLoading, setManualLoading] = useState(false);
  const [manualConfirmed, setManualConfirmed] = useState(false);
  const [manualFields, setManualFields] = useState({ providerTransactionId: '', providerReference: '', account: '', amount: '', narrative: '', reason: '', password: '' });
  // Only the newest read may write state.
  const requestIdRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = ++requestIdRef.current;
    setLoading(true);

    fetchUnresolvedPayouts(token, { signal: controller.signal })
      .then((next) => {
        if (requestId !== requestIdRef.current) return;
        setRows(next);
        setError(null);
        setLastReadAt(formatRecordedAt(new Date().toISOString()));
      })
      .catch((err: unknown) => {
        if (requestId !== requestIdRef.current) return;
        // A deliberately-cancelled read is not a failure.
        if (err instanceof AdminPayoutReconciliationApiError && err.isAbort) return;
        setError(err instanceof AdminPayoutReconciliationApiError
          ? err.message
          : 'The unresolved-payout list could not be loaded.');
      })
      .finally(() => {
        if (requestId !== requestIdRef.current) return;
        setLoading(false);
      });

    return () => controller.abort();
  }, [token, reloadToken]);

  /** The ONE re-read control. It reads; it never re-sends a payout. */
  const refresh = useCallback(() => setReloadToken((n) => n + 1), []);
  const hasRows = rows.length > 0;

  const openManualVerification = useCallback((row: PayoutReconciliationRow) => {
    setManualRow(row);
    setManualError(null);
    setManualConfirmed(false);
    setManualFields({
      providerTransactionId: row.providerTransactionId ?? '',
      providerReference: '',
      account: '',
      amount: row.amountReported ? row.amountLabel.replace(/^KES\\s*/, '') : '',
      narrative: 'R4M-' + (row.payoutType === 'agent_payout' ? 'AGENT' : 'FINDER') + '-' + (row.claimId ?? ''),
      reason: '',
      password: '',
    });
  }, []);

  const updateManualField = (field: keyof typeof manualFields, value: string) => {
    setManualFields((current) => ({ ...current, [field]: value }));
  };

  const submitManualVerification = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!manualRow?.ledgerEntryId || (!manualRow.providerBatchId && !manualRow.providerFileId) || !manualConfirmed) return;
    setManualLoading(true);
    setManualError(null);
    try {
      await submitManualPayoutVerification(token, manualRow.ledgerEntryId, {
        providerBatchId: manualRow.providerBatchId ?? '',
        providerFileId: manualRow.providerFileId ?? '',
        providerTransactionId: manualFields.providerTransactionId.trim(),
        providerReference: manualFields.providerReference.trim(),
        account: manualFields.account.trim(),
        amount: manualFields.amount.trim(),
        currency: 'KES',
        narrative: manualFields.narrative.trim(),
        statusCode: 'TS100',
        reason: manualFields.reason.trim(),
        password: manualFields.password,
        confirmedInProviderDashboard: true,
      });
      setManualRow(null);
      setManualFields({ providerTransactionId: '', providerReference: '', account: '', amount: '', narrative: '', reason: '', password: '' });
      setManualConfirmed(false);
      setReloadToken((n) => n + 1);
    } catch (err) {
      setManualError(err instanceof AdminPayoutReconciliationApiError
        ? err.message
        : 'The payout verification could not be recorded.');
    } finally {
      setManualLoading(false);
    }
  };

  return (
    <section
      id={PAYOUT_RECONCILIATION_PANEL_ID}
      aria-labelledby={HEADING_ID}
      className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-panel shadow-raised p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeading
          titleId={HEADING_ID}
          eyebrow={'Operations'}
          title={'Unresolved payouts'}
          description={'Every finder and agent payout that is not confirmed paid. Provider checks run automatically; one authorized Admin may exceptionally record a verified result after checking IntaSend. Nothing here can resend, refund or initiate a payout.'}
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={refresh}
          loading={loading}
          loadingLabel={'Reading unresolved payouts'}
        >
          {!loading && <RefreshCw size={ICON_SIZE.metadata} aria-hidden="true" />}
          {'Refresh'}
        </Button>
      </div>

      <p className="text-caption text-[var(--appearance-text-muted)]">
        {loading
          ? 'Reading the unresolved-payout list…'
          : (lastReadAt ? `Last read ${lastReadAt}.` : 'This list has not been read yet.')}
      </p>

      {error && (
        <Banner kind={hasRows ? 'warning' : 'error'}>
          {hasRows
            ? `${error} The rows below are from the last successful read and may be out of date.`
            : error}
        </Banner>
      )}

      {loading && !hasRows ? (
        <div className="space-y-3" aria-busy="true">
          <span className="sr-only">{'Loading unresolved payouts…'}</span>
          <Skeleton shape="card" className="w-full" />
          <Skeleton shape="card" className="w-full" />
        </div>
      ) : hasRows ? (
        <PayoutReconciliationTable rows={rows} onManualVerify={openManualVerification} />
      ) : error ? null : (
        // Reached only after a SUCCESSFUL read that returned no rows: an empty
        // list is stated only when it was actually read.
        <EmptyState
          icon={ShieldCheck}
          title={'No unresolved payouts'}
          description={'Nothing is waiting on a provider check right now. Every finder and agent payout is either confirmed paid or still waiting for its first submission.'}
        />
      )}

      {manualRow && (
        <form onSubmit={submitManualVerification} className="rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[var(--appearance-text-primary)]">{'Exceptional payout verification'}</h3>
              <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">
                {'Ledger row ' + manualRow.ledgerEntryId + ' · ' + manualRow.payoutTypeLabel + ' · ' + manualRow.amountLabel}
              </p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => setManualRow(null)}>{'Close'}</Button>
          </div>

          <Banner kind="warning">
            {'Use this only after independently checking the IntaSend merchant dashboard. An Agent SMS or screenshot alone is not proof. This records an administrator attestation; it does not send or repeat a payment.'}
          </Banner>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-caption">
              <span className="block mb-1">{'Provider tracking ID (status lookup)'}</span>
              <input value={manualRow.providerBatchId ?? ''} readOnly className="w-full rounded border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" />
            </label>
            <label className="block text-caption">
              <span className="block mb-1">{'IntaSend file ID (dashboard batch)'}</span>
              <input value={manualRow.providerFileId ?? ''} readOnly className="w-full rounded border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" />
            </label>
            <label className="block text-caption">
              <span className="block mb-1">{'IntaSend transaction ID'}</span>
              <input required value={manualFields.providerTransactionId} onChange={(e) => updateManualField('providerTransactionId', e.target.value)} className="w-full rounded border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" />
            </label>
            <label className="block text-caption">
              <span className="block mb-1">{'M-Pesa receipt / TRANS ID'}</span>
              <input required value={manualFields.providerReference} onChange={(e) => updateManualField('providerReference', e.target.value)} className="w-full rounded border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" />
            </label>
            <label className="block text-caption">
              <span className="block mb-1">{'Recipient account shown by IntaSend'}</span>
              <input required inputMode="tel" value={manualFields.account} onChange={(e) => updateManualField('account', e.target.value)} className="w-full rounded border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" />
            </label>
            <label className="block text-caption">
              <span className="block mb-1">{'Amount (KES)'}</span>
              <input required type="number" min="0" step="0.01" value={manualFields.amount} onChange={(e) => updateManualField('amount', e.target.value)} className="w-full rounded border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" />
            </label>
            <label className="block text-caption">
              <span className="block mb-1">{'Provider narrative / REF'}</span>
              <input required value={manualFields.narrative} onChange={(e) => updateManualField('narrative', e.target.value)} className="w-full rounded border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" />
            </label>
          </div>

          <p className="text-caption text-[var(--appearance-text-muted)]">{'Provider status code required: TS100 (Successful). Currency required: KES.'}</p>
          <label className="block text-caption">
            <span className="block mb-1">{'Reason for exceptional manual verification'}</span>
            <textarea required maxLength={500} rows={3} value={manualFields.reason} onChange={(e) => updateManualField('reason', e.target.value)} className="w-full rounded border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" />
          </label>
          <label className="block text-caption">
            <span className="block mb-1">{'Confirm administrator password'}</span>
            <input required type="password" autoComplete="current-password" value={manualFields.password} onChange={(e) => updateManualField('password', e.target.value)} className="w-full rounded border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" />
          </label>
          <label className="flex items-start gap-2 text-caption">
            <input type="checkbox" checked={manualConfirmed} onChange={(e) => setManualConfirmed(e.target.checked)} className="mt-0.5" />
            <span>{'I personally checked the IntaSend merchant dashboard and confirmed this exact transaction is Successful (TS100), with the same recipient, amount, currency, transaction ID, M-Pesa receipt and claim reference.'}</span>
          </label>
          {manualError && <Banner kind="error">{manualError}</Banner>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={manualLoading} disabled={!manualConfirmed || manualLoading}>{'Record verified payout'}</Button>
            <Button type="button" variant="secondary" onClick={() => setManualRow(null)} disabled={manualLoading}>{'Cancel'}</Button>
          </div>
        </form>
      )}
    </section>
  );
}
