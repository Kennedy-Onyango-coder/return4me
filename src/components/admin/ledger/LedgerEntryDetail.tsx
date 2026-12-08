// STEP 5 (GROUP H - item 3, Ledger) - the drawn right-hand panel for ONE
// transaction row.
//
// The drawing's Ledger board opens an aside on row click
// (design/return4me-design-handoff/reference/jsx/AdminOps--ledger.tsx). The live
// console had no detail surface for a transaction at all, so this is the shared
// drawn drawer (`shared/AdminDetailDrawer.tsx`) holding the six fields the
// dashboard actually publishes for a ledger row - and nothing else:
//
//   toAdminSafeLedgerEntry (src/services/adminSafeViews.ts) ships id, claim_id,
//   type, amount, status, created_at. The recipient destination, the provider
//   ids and the internal failure reason are HIDDEN from the bulk payload by
//   design, so no panel may print them.
//
// READ-ONLY BY CONSTRUCTION. A ledger row is an immutable record of a booked
// transaction; the console has no endpoint that edits, reverses or deletes one.
// There is therefore no action in this drawer - the settlement board's money
// controls stay on the settlement rows, where their guards live.
import React from 'react';
import AdminDetailDrawer from '../shared/AdminDetailDrawer';
import {
  ledgerAmountDirectionLabel,
  ledgerStatusLabel,
  ledgerStatusVariant,
  ledgerTypeLabel,
} from '../settlement/ledgerPresentation';
import type { LedgerRow } from './ledgerTransactionFilters';

/** The badge variant the shared drawer understands, from the ledger's own. */
function drawerTone(
  entry: LedgerRow,
): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variant = ledgerStatusVariant(entry);
  if (variant === 'success') return 'success';
  if (variant === 'danger') return 'danger';
  if (variant === 'info') return 'info';
  return 'warning';
}

export default function LedgerEntryDetail({
  entry,
  onClose,
}: {
  /** The selected row, or null when nothing is open. */
  entry: LedgerRow | null;
  onClose: () => void;
}) {
  if (!entry) return null;
  const reference = typeof entry.id === 'string' && entry.id !== '' ? entry.id : 'Unknown reference';

  return (
    <AdminDetailDrawer
      labelledBy={'r4m-ledger-detail-title'}
      eyebrow={'Ledger entry'}
      title={reference}
      status={{ label: ledgerStatusLabel(entry), tone: drawerTone(entry) }}
      onClose={onClose}
      closeLabel={'Close ledger entry'}
    >
      <dl className="r4m-admin-ledger-detail">
        <dt>{'Reference'}</dt>
        <dd>{reference}</dd>
        <dt>{'Kind'}</dt>
        <dd>{ledgerTypeLabel(entry.type)}</dd>
        <dt>{'Direction'}</dt>
        <dd>{ledgerAmountDirectionLabel(entry)}</dd>
        <dt>{'Claim'}</dt>
        <dd>{entry.claim_id ? String(entry.claim_id) : 'Not linked to a claim'}</dd>
        <dt>{'Amount'}</dt>
        <dd>{`KES ${entry.amount ?? 'â€”'}`}</dd>
        <dt>{'Recorded'}</dt>
        <dd>{entry.created_at ? new Date(entry.created_at as string).toLocaleString() : 'â€”'}</dd>
      </dl>
      <p className="text-caption text-[var(--appearance-text-muted)]">
        {'A ledger entry is an immutable record of a booked transaction. Nothing here can be edited, reversed or deleted; a correction appears as its own new entry.'}
      </p>
    </AdminDetailDrawer>
  );
}
