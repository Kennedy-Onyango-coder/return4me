// STEP 5 (GROUP H - item 3, Ledger) - the drawn table card for the transactions.
//
// The columns, the cells and the row classification are the console's existing
// ones, moved here unchanged: Transaction Reference, Type (with the direction
// icon), Amount, Claim, Status and Date. Nothing was dropped to make the drawing
// fit, and no value is recalculated - `ledgerTypeLabel`, `ledgerStatusLabel`,
// `ledgerStatusVariant` and `ledgerEntryIconKind` are the same tested helpers the
// console already used, still the single source of that vocabulary.
//
// The card geometry is the shared `AdminDataTable`, whose footer strip carries
// the drawn row window and pager; the scroll region is the shared
// `AdminTableFrame`, which is where the tested accessibility contract lives
// (role="region", aria-label, tabIndex, r4m-scroll-x). The region keeps the name
// the section gives it, so this table keeps a real, keyboard-reachable scroll box
// rather than clipping columns on a phone.
//
// A row's reference is a BUTTON that opens the read-only detail drawer - the
// drawing's clickable `<tr aria-selected>`. The console keeps the real control
// inside the row header instead of a click handler on a `<tr>`, because only a
// real button is reachable and announced by a keyboard.
import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Coins, Landmark } from 'lucide-react';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import { ICON_SIZE } from '../../ui';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import {
  ledgerEntryIconKind,
  ledgerStatusLabel,
  ledgerStatusVariant,
  ledgerTypeLabel,
} from '../settlement/ledgerPresentation';
import {
  ledgerEntryOpenLabel,
  ledgerRowWindowText,
  type LedgerPage,
  type LedgerRow,
} from './ledgerTransactionFilters';

const HEAD =
  'px-4 py-2.5 text-caption font-extrabold uppercase tracking-wider text-brand-muted-text';

export default function LedgerTable({
  shown,
  regionLabel,
  selectedReference,
  onSelect,
  onPrevious,
  onNext,
  emptyMessage,
  disabled = false,
}: {
  /** The page of loaded rows to render, plus its window and page count. */
  shown: LedgerPage;
  /** Accessible name for the scrolling region, supplied by the section. */
  regionLabel: string;
  selectedReference: string | null;
  onSelect: (reference: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  /** What to say when no loaded row survives the filters. */
  emptyMessage: string;
  disabled?: boolean;
}) {
  return (
    <AdminDataTable
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span>{ledgerRowWindowText(shown)}</span>
          <span className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onPrevious}
              disabled={disabled || shown.page <= 1}
              aria-label={'Show the previous page of ledger transactions'}
            >
              {'Previous'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onNext}
              disabled={disabled || shown.page >= shown.pageCount}
              aria-label={'Show the next page of ledger transactions'}
            >
              {'Next'}
            </Button>
          </span>
        </div>
      }
    >
      <AdminTableFrame label={regionLabel}>
        {/* Six columns cannot fit a phone. The table keeps every column and
            scrolls inside the labelled region above, so no value is hidden. */}
        <table className="w-full text-left border-collapse min-w-[48rem]">
          <caption className="sr-only">
            {'Recent ledger transactions from the dashboard snapshot'}
          </caption>
          <thead>
            <tr className="bg-[var(--appearance-surface-muted)] border-b border-[var(--appearance-border)]">
              <th scope="col" className={HEAD}>{'Transaction Reference'}</th>
              <th scope="col" className={HEAD}>{'Type'}</th>
              <th scope="col" className={HEAD}>{'Amount'}</th>
              <th scope="col" className={HEAD}>{'Claim'}</th>
              <th scope="col" className={HEAD}>{'Status'}</th>
              <th scope="col" className={HEAD}>{'Date'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--appearance-border)]">
            {shown.rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-6 text-center text-caption text-[var(--appearance-text-muted)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              shown.rows.map((entry, index) => (
                <LedgerRowCells
                  key={typeof entry.id === 'string' && entry.id !== '' ? entry.id : `row-${index}`}
                  entry={entry}
                  selected={selectedReference !== null && String(entry.id) === selectedReference}
                  onSelect={onSelect}
                  disabled={disabled}
                />
              ))
            )}
          </tbody>
        </table>
      </AdminTableFrame>
    </AdminDataTable>
  );
}

/** One row. Props are the fields it renders - never a spread of the whole DTO. */
function LedgerRowCells({
  entry,
  selected,
  onSelect,
  disabled,
}: {
  entry: LedgerRow;
  selected: boolean;
  onSelect: (reference: string) => void;
  disabled: boolean;
}) {
  const kind = ledgerEntryIconKind(entry);
  return (
    <tr
      className={`transition-colors ${
        selected
          ? 'bg-[var(--appearance-surface-muted)]'
          : 'hover:bg-[var(--appearance-surface-muted)]/50'
      }`}
    >
      <th scope="row" className="px-4 py-3.5 text-left align-top font-normal">
        <button
          type="button"
          onClick={() => onSelect(String(entry.id ?? ''))}
          disabled={disabled}
          aria-label={ledgerEntryOpenLabel(entry)}
          className="font-mono text-caption font-bold text-[var(--appearance-text-primary)] break-all rounded-md text-left disabled:opacity-60"
        >
          {typeof entry.id === 'string' && entry.id !== '' ? entry.id : 'â€”'}
        </button>
      </th>
      <td className="px-4 py-3.5 align-top text-caption text-[var(--appearance-text-muted)]">
        {/* The TYPE is a classification, not a lifecycle status, so it keeps its
            own direction icon and its own label - neither is a status word. */}
        <span className="inline-flex items-center gap-1.5">
          {kind === 'inbound' ? (
            <ArrowDownLeft size={ICON_SIZE.metadata} aria-hidden={true} className="shrink-0" />
          ) : kind === 'outbound' ? (
            <ArrowUpRight size={ICON_SIZE.metadata} aria-hidden={true} className="shrink-0" />
          ) : kind === 'fee' ? (
            <Landmark size={ICON_SIZE.metadata} aria-hidden={true} className="shrink-0" />
          ) : (
            <Coins size={ICON_SIZE.metadata} aria-hidden={true} className="shrink-0" />
          )}
          <span>{ledgerTypeLabel(entry.type)}</span>
        </span>
      </td>
      <td className="px-4 py-3.5 align-top font-mono font-bold text-[var(--appearance-text-primary)]">
        {`KES ${entry.amount ?? 'â€”'}`}
      </td>
      <td className="px-4 py-3.5 align-top font-mono text-caption text-[var(--appearance-text-muted)]">
        {entry.claim_id ? String(entry.claim_id) : 'â€”'}
      </td>
      <td className="px-4 py-3.5 align-top">
        {/* A payment-received row awaiting provider confirmation and an internal
            platform share are NOT payouts and must never read "PENDING". */}
        <Badge variant={ledgerStatusVariant(entry)}>{ledgerStatusLabel(entry)}</Badge>
      </td>
      <td className="px-4 py-3.5 align-top text-caption text-[var(--appearance-text-muted)] whitespace-nowrap">
        {entry.created_at ? new Date(entry.created_at as string).toLocaleString() : 'â€”'}
      </td>
    </tr>
  );
}
