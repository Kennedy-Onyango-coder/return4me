// STEP 10 (GROUP H - item 9, Stranded Items) - THE DRAWN STRANDED TABLE.
//
// The drawing (reference/jsx/AdminOps--stranded.tsx) paints ONE card holding a
// six-column table - Reference / Item / Hub holding it / Administrative unit /
// Assigned / Custody, whose last cell is the verdict pill - with a footer strip
// stating the row window and carrying Previous / Next, beside a 300px `<aside>`
// for the selected item. The live console rendered a different six columns
// (Item / Hub / Assigned / Custody / Review / Action) in a bare scrolling frame,
// with the release control in the last cell of every row and no selection.
//
// WHAT THIS FILE IS
//   Presentation only, and deliberately anonymous about behaviour: no state, no
//   effects, no request. The only control it can print is the caller's row button
//   (`onSelect`) plus the caller's footer strip, so `<StrandedTable rows />`
//   renders a read-only table. The ONE action lives in the panel, as drawn.
//
// THE SIX COLUMNS, AND THE ONE THE DRAWING CANNOT HAVE
//   The drawn `Item` column prints a name for the thing ("Umbrella"); the queue DTO
//   carries no such field, so the drawn pair `Reference / Item` is ONE column here
//   and its cell carries the row's own STATUS beneath the reference. Every other
//   drawn column prints a field the row carries, through `strandedBoard.ts` - which
//   is where "missing is not empty" and the three-state verdict are decided, once,
//   for the table AND the panel beside it.
//
// WHY `table-fixed` + `<colgroup>` + a floor
//   The drawn console's own sheet paints every admin cell `white-space:nowrap`
//   (src/styles/r4m-ui/pages/admin.css:34) under a selector that out-specifies
//   utility classes, so an auto-layout table sizes each column by its longest
//   unbreakable run and grows past the card it sits in - the failure that cost the
//   webhook board a clipped column. Fixed layout with the drawn proportions keeps
//   all six columns inside the 736px card; `min-w-[44rem]` keeps a phone scrolling
//   (the tested `AdminTableFrame` contract) instead of crushing a cell.
import React from 'react';
import Badge, { type BadgeVariant } from '../../ui/Badge';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import type { StrandedQueueViewRow } from '../../../services/adminStrandedItemsApi';
import {
  strandedAdministrativeUnit,
  strandedAgeText,
  strandedAssignedText,
  strandedCounty,
  strandedCustodyLabel,
  strandedCustodyNote,
  strandedHubId,
  strandedHubName,
  strandedHubStanding,
  strandedOpenLabel,
  strandedReference,
  strandedRowKey,
  strandedStatusLabel,
  strandedVerdict,
  strandedVerdictText,
  strandedVerdictVariant,
} from './strandedBoard';
import { ADMIN_STRANDED_DETAIL_ID } from './AdminStrandedDetail';

const TH_CLASS =
  'px-2.5 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]';
const TD_CLASS =
  'px-2.5 py-3 align-middle text-caption text-[var(--appearance-text-secondary)] break-words';
const MUTED = 'mt-1 block text-[var(--appearance-text-muted)]';

/** The badge tones the server's own presentation carries. */
const TONE_VARIANT: Record<string, BadgeVariant> = {
  success: 'success',
  warning: 'warning',
  pending: 'pending',
  danger: 'danger',
  info: 'info',
  neutral: 'neutral',
};

export default function StrandedTable({
  rows,
  regionLabel = 'Stranded items',
  footer,
  selectedId = null,
  onSelect,
  emptyMessage = '',
}: {
  /** The rows to render, in the server's order (most dangerous first). */
  rows: readonly StrandedQueueViewRow[];
  /** Accessible name for the keyboard-reachable scrolling region. */
  regionLabel?: string;
  /** The drawn footer strip (row window + pager). Omitted means no strip. */
  footer?: React.ReactNode;
  /** The item whose panel is open, compared by reference. */
  selectedId?: string | null;
  /** Opens the item panel. Omitted means the reference is plain text, no button. */
  onSelect?: (row: StrandedQueueViewRow) => void;
  /** What to say when the caller has no rows to show. */
  emptyMessage?: string;
}) {
  return (
    <AdminDataTable footer={footer}>
      <AdminTableFrame label={regionLabel}>
        {/* `r4m-admin-stranded` is the hook for the scoped rules in
            admin-sections.css that let THESE cells wrap - see that file's STEP 10
            block before changing it. */}
        <table className="r4m-admin-stranded r4m-admin-stranded-table w-full min-w-[44rem] table-fixed text-left border-collapse">
          <caption className="sr-only">
            {'Items still assigned to a hub the platform will not hand work to, with the hub holding each one, when it was assigned, what the platform can say about its physical custody and whether it can be returned to the assignment queue now'}
          </caption>
          {/* The drawn proportions: a narrow reference, the hub that holds the item,
              the unit it files under, the two short fact cells, then the verdict -
              the widest, because "Needs a human custody decision" is two lines of
              pill in a sixth of the card. Percentages (not pixels) so the same
              proportions hold at 768 and - with the 44rem floor - on a phone. */}
          <colgroup>
            <col style={{ width: '15%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '15%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '17%' }} />
            <col style={{ width: '20%' }} />
          </colgroup>
          <thead className="bg-[var(--appearance-surface-muted)]">
            <tr>
              <th scope="col" className={TH_CLASS}>{'Reference'}</th>
              <th scope="col" className={TH_CLASS}>{'Hub holding it'}</th>
              <th scope="col" className={TH_CLASS}>{'Administrative unit'}</th>
              <th scope="col" className={TH_CLASS}>{'Assigned'}</th>
              <th scope="col" className={TH_CLASS}>{'Custody'}</th>
              <th scope="col" className={TH_CLASS}>{'Review'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--appearance-border)]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-2.5 py-6 text-center text-caption text-[var(--appearance-text-muted)]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <StrandedRow
                  key={strandedRowKey(row, index)}
                  row={row}
                  selected={selectedId !== null && selectedId === strandedRowKey(row, index)}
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

/** One row. Every cell is read field by field - never a spread of the DTO. */
function StrandedRow({
  row,
  selected,
  onSelect,
}: {
  row: StrandedQueueViewRow;
  selected: boolean;
  onSelect?: (row: StrandedQueueViewRow) => void;
}) {
  const reference = strandedReference(row);
  // The drawn table has one pill. A row the server did NOT classify as releasable
  // and did NOT send for a custody decision is stated as such rather than printed
  // as "safe to return" - see strandedBoard.ts rule 2.
  const verdict = strandedVerdict(row);
  const custodyNote = strandedCustodyNote(row);
  const hubId = strandedHubId(row);

  return (
    <tr
      className={`transition-colors ${
        selected
          ? 'bg-[var(--appearance-surface-muted)]'
          : 'hover:bg-[var(--appearance-surface-muted)]/50'
      }`}
    >
      {/* The drawn row is selected by clicking it; a real <button> in the row
          header is what a keyboard can actually reach and announce. */}
      <th scope="row" className="px-2.5 py-3 text-left align-middle font-normal">
        {onSelect ? (
          <button
            type="button"
            onClick={() => onSelect(row)}
            aria-label={strandedOpenLabel(row)}
            aria-current={selected ? 'true' : undefined}
            aria-controls={ADMIN_STRANDED_DETAIL_ID}
            aria-expanded={selected}
            className="text-left font-mono text-caption font-bold text-[var(--appearance-text-primary)] break-all rounded-md"
          >
            {reference}
          </button>
        ) : (
          <span className="font-mono text-caption font-bold text-[var(--appearance-text-primary)] break-all">
            {reference}
          </span>
        )}
        <span className={MUTED}>{strandedStatusLabel(row)}</span>
      </th>

      <td className={TD_CLASS}>
        <span className="block font-semibold text-[var(--appearance-text-primary)]">
          {strandedHubName(row)}
        </span>
        <span className="mt-1 block">
          <Badge
            variant={TONE_VARIANT[row.agentStanding?.tone] ?? 'neutral'}
            style={{ whiteSpace: 'normal' }}
          >
            {strandedHubStanding(row)}
          </Badge>
        </span>
        {hubId && <span className={`${MUTED} font-mono break-all`}>{hubId}</span>}
      </td>

      <td className={TD_CLASS}>
        <span className="block">{strandedAdministrativeUnit(row)}</span>
        <span className={MUTED}>{`County: ${strandedCounty(row)}`}</span>
      </td>

      <td className={TD_CLASS}>
        <span className="block tabular-nums">{strandedAssignedText(row)}</span>
        <span className={MUTED}>{strandedAgeText(row)}</span>
      </td>

      <td className={TD_CLASS}>
        <Badge
          variant={TONE_VARIANT[row.custody?.tone] ?? 'warning'}
          style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
        >
          {strandedCustodyLabel(row)}
        </Badge>
        {custodyNote && <span className={`${MUTED} leading-relaxed`}>{custodyNote}</span>}
      </td>

      <td className={TD_CLASS}>
        <Badge
          variant={strandedVerdictVariant(row)}
          style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
        >
          {strandedVerdictText(row)}
        </Badge>
        {verdict === 'blocked' && (
          <span className={`${MUTED} leading-relaxed`}>
            {'No release is offered for this item here.'}
          </span>
        )}
      </td>
    </tr>
  );
}


