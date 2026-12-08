// STEP 6 (GROUP H - item 4, Disputes & Refunds) - the drawn six-column case
// table.
//
// The columns and their order are the drawing's: Case / Kind / Item or claim /
// Claimants / Raised on / Status. Every cell prints a field the server published
// (`toAdminSafeDisputeView`) or one of the tested helpers in ./disputeCases.ts -
// no cell is calculated here, and the claimant phone is the admin's own unmasked
// value exactly as the safe view ships it for this operator surface.
//
// The card geometry is the shared `AdminDataTable` (footer strip carries the row
// window and pager) and the scroll region is the shared `AdminTableFrame`, which
// is where the tested accessibility contract lives (role="region", aria-label,
// tabIndex, r4m-scroll-x). Six columns cannot fit a phone, so the table keeps
// every column and scrolls inside that labelled region rather than hiding a
// value.
//
// A row's case reference is a BUTTON that opens the case beside/below the table -
// the drawing's clickable `<tr aria-selected>`. The console keeps the real control
// inside the row header instead of a click handler on a `<tr>`, because only a
// real button is reachable and announced by a keyboard.
import React from 'react';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import {
  disputeCaseOpenLabel,
  disputeClaimantRoleShort,
  disputeRaisedAtLabel,
  disputeRowWindowText,
  disputeStateLabel,
  disputeStateVariant,
  disputeWinnerLabel,
  type DisputeCase,
  type DisputePage,
} from './disputeCases';

const HEAD =
  'px-4 py-2.5 text-caption font-extrabold uppercase tracking-wider text-brand-muted-text';

export default function DisputesTable({
  shown,
  regionLabel,
  selectedId,
  onSelect,
  onPrevious,
  onNext,
  emptyMessage,
}: {
  /** The page of loaded cases to render, plus its window and page count. */
  shown: DisputePage;
  /** Accessible name for the scrolling region, supplied by the section. */
  regionLabel: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  /** What to say when no loaded case survives the filters. */
  emptyMessage: string;
}) {
  return (
    <AdminDataTable
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span>{disputeRowWindowText(shown)}</span>
          <span className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onPrevious}
              disabled={shown.page <= 1}
              aria-label={'Show the previous page of disputes'}
            >
              {'Previous'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onNext}
              disabled={shown.page >= shown.pageCount}
              aria-label={'Show the next page of disputes'}
            >
              {'Next'}
            </Button>
          </span>
        </div>
      }
    >
      <AdminTableFrame label={regionLabel}>
        <table className="w-full text-left border-collapse min-w-[52rem]">
          <caption className="sr-only">
            {'Ownership disputes from the dashboard snapshot'}
          </caption>
          <thead>
            <tr className="bg-[var(--appearance-surface-muted)] border-b border-[var(--appearance-border)]">
              <th scope="col" className={HEAD}>{'Case'}</th>
              <th scope="col" className={HEAD}>{'Kind'}</th>
              <th scope="col" className={HEAD}>{'Item or claim'}</th>
              <th scope="col" className={HEAD}>{'Claimants'}</th>
              <th scope="col" className={HEAD}>{'Raised on'}</th>
              <th scope="col" className={HEAD}>{'Status'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--appearance-border)]">
            {shown.cases.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-6 text-center text-caption text-[var(--appearance-text-muted)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              shown.cases.map((entry, index) => (
                <DisputeRowCells
                  key={entry.id !== '' ? entry.id : `case-${index}`}
                  entry={entry}
                  selected={selectedId !== null && entry.id === selectedId}
                  onSelect={onSelect}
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
function DisputeRowCells({
  entry,
  selected,
  onSelect,
}: {
  entry: DisputeCase;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const winner = disputeWinnerLabel(entry);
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
          onClick={() => onSelect(entry.id)}
          aria-label={disputeCaseOpenLabel(entry)}
          aria-current={selected ? 'true' : undefined}
          className="font-mono text-caption font-bold text-[var(--appearance-text-primary)] break-all rounded-md text-left"
        >
          {entry.id !== '' ? entry.id : '—'}
        </button>
      </th>
      <td className="px-4 py-3.5 align-top text-caption text-[var(--appearance-text-muted)]">
        {'Ownership dispute'}
      </td>
      <td className="px-4 py-3.5 align-top text-caption">
        <span className="block font-mono text-[var(--appearance-text-primary)] break-all">
          {entry.itemId !== '' ? entry.itemId : '—'}
        </span>
        {entry.resolvedClaimId !== '' && (
          <span className="block text-[var(--appearance-text-muted)] break-all">
            {'Awarded claim: '}
            <span className="font-mono">{entry.resolvedClaimId}</span>
          </span>
        )}
      </td>
      <td className="px-4 py-3.5 align-top text-caption text-[var(--appearance-text-muted)]">
        {entry.hasClaimants ? (
          <span className="space-y-0.5">
            {entry.claimants.map((claimant, index) => (
              <span key={`${claimant.role}-${index}`} className="block">
                <span className="font-bold text-[var(--appearance-text-primary)]">
                  {disputeClaimantRoleShort(claimant.role)}
                </span>
                {' · '}
                {claimant.owner_phone ? claimant.owner_phone : 'phone not recorded'}
              </span>
            ))}
          </span>
        ) : (
          <span className="text-status-danger">{'Claimant details not returned'}</span>
        )}
      </td>
      <td className="px-4 py-3.5 align-top text-caption text-[var(--appearance-text-muted)] whitespace-nowrap">
        {disputeRaisedAtLabel(entry)}
      </td>
      <td className="px-4 py-3.5 align-top">
        <Badge variant={disputeStateVariant(entry)}>{disputeStateLabel(entry)}</Badge>
        {winner !== '' && (
          <span className="mt-1 block text-caption text-[var(--appearance-text-muted)]">
            {winner}
          </span>
        )}
      </td>
    </tr>
  );
}
