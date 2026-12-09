// STEP 12 (GROUP H - item 11, Manual Review) - THE DRAWN QUEUE TABLE.
//
// The drawing (reference/jsx/AdminOps--manual-review.tsx) paints ONE card holding a
// six-column table - Reference / Item / Why flagged / Assignment / Distance /
// Reported - whose footer strip states the row window and carries Previous / Next,
// beside the panel for the selected row. The live console rendered a stack of
// full-detail cards instead: no table, no row selection, no pager.
//
// WHAT THIS FILE IS
//   Presentation only, and deliberately ANONYMOUS about behaviour: it holds no
//   state, no effects and no request, and the only control it can render is the
//   caller's row button (`onSelect`) plus the caller's footer strip. Both are
//   omitted by default, so `<ManualReviewTable rows />` renders a read-only table.
//
// THE SIX COLUMNS ARE THE DRAWING'S, AND EVERY CELL IS A DERIVED LABEL
//   Each cell prints a field the dashboard row already carries, through
//   `manualReviewBoard.ts` - which is where "missing is not empty", "a distance
//   that does not exist is not 0 km", "no hub is not a hub" and the DERIVED
//   Why-flagged sentence are decided, once, for the table AND the panel beside it.
//   The Why-flagged cell carries the derived note as its `title`, so the sentence
//   can never be read as a stored reason (rule 3 in that module's header).
//
// WHY `table-fixed` + `<colgroup>` + a floor
//   The drawn console's own sheet paints every admin cell `white-space:nowrap`
//   under a selector that out-specifies utility classes, so an auto-layout table
//   sizes each column by its longest unbreakable content and grows past the card
//   it sits in - the failure that cost the webhook board a clipped column. Fixed
//   layout with the drawn proportions keeps all six columns inside the card;
//   `min-w-[44rem]` keeps a phone scrolling (the tested `AdminTableFrame`
//   contract) instead of crushing a cell to one character.
import React from 'react';
import Badge from '../../ui/Badge';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import {
  MANUAL_REVIEW_REASON_DERIVED_NOTE,
  reviewAssignmentLabel,
  reviewAssignmentVariant,
  reviewDistanceLabel,
  reviewItemName,
  reviewOpenLabel,
  reviewReference,
  reviewReportedDate,
  reviewRowKey,
  reviewWhyFlaggedLabel,
} from './manualReviewBoard';
import { ADMIN_MANUAL_REVIEW_DETAIL_ID } from './AdminManualReviewDetail';

const TH_CLASS =
  'px-2.5 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]';
const TD_CLASS =
  'px-2.5 py-3 align-middle text-caption text-[var(--appearance-text-secondary)] break-words';
export default function ManualReviewTable({
  rows,
  regionLabel = 'Manual review queue',
  footer,
  selectedId = null,
  onSelect,
  emptyMessage = '',
}: {
  /** The rows to render, in the order the caller decided to show them. */
  rows: readonly unknown[];
  /** Accessible name for the keyboard-reachable scrolling region. */
  regionLabel?: string;
  /** The drawn footer strip (row window + pager). Omitted means no strip. */
  footer?: React.ReactNode;
  /** The row whose panel is open, compared by row key. */
  selectedId?: string | null;
  /** Opens the row's panel. Omitted means the reference is plain text, no button. */
  onSelect?: (row: unknown) => void;
  /** What to say when the caller has no rows to show. */
  emptyMessage?: string;
}) {
  return (
    <AdminDataTable footer={footer}>
      <AdminTableFrame label={regionLabel}>
        {/* `r4m-admin-manual-review` is the hook for the scoped wrap rules in
            admin-sections.css - see that file's STEP 12 block before changing it. */}
        <table className="r4m-admin-manual-review w-full min-w-[44rem] table-fixed text-left border-collapse">
          <caption className="sr-only">
            {'Every flagged item in this dashboard snapshot, with the reason it was flagged, the hub holding it, the recorded distance and the date it was reported'}
          </caption>
          {/* The drawn proportions: a narrow reference, the item itself, then the
              widest cell (the reason, a sentence), the assignment pill, and the two
              short cells. Percentages rather than pixels so the same proportions
              hold at 768 and - with the 44rem floor - on a phone. Distance is the
              narrowest: it is a number and a unit, not a sentence. */}
          <colgroup>
            <col style={{ width: '15%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '26%' }} />
            <col style={{ width: '21%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '8%' }} />
          </colgroup>
          <thead className="bg-[var(--appearance-surface-muted)]">
            <tr>
              <th scope="col" className={TH_CLASS}>{'Reference'}</th>
              <th scope="col" className={TH_CLASS}>{'Item'}</th>
              <th scope="col" className={TH_CLASS}>{'Why flagged'}</th>
              <th scope="col" className={TH_CLASS}>{'Assignment'}</th>
              <th scope="col" className={TH_CLASS}>{'Distance'}</th>
              <th scope="col" className={TH_CLASS}>{'Reported'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--appearance-border)]">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-2.5 py-6 text-center text-caption text-[var(--appearance-text-muted)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <QueueRow
                  key={reviewRowKey(row, index)}
                  row={row}
                  selected={selectedId !== null && selectedId === reviewRowKey(row, index)}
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
/** One row. The fields it renders are read per cell - never a spread of the DTO. */
function QueueRow({
  row,
  selected,
  onSelect,
}: {
  row: unknown;
  selected: boolean;
  onSelect?: (row: unknown) => void;
}) {
  const reference = reviewReference(row);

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
            aria-label={reviewOpenLabel(row)}
            aria-current={selected ? 'true' : undefined}
            aria-controls={ADMIN_MANUAL_REVIEW_DETAIL_ID}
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
      </th>

      <td className={`${TD_CLASS} font-semibold text-[var(--appearance-text-primary)]`}>
        {reviewItemName(row)}
      </td>

      {/* The DERIVED reason. Its `title` is the note saying so, because a sentence
          in a "Why flagged" column reads as a stored reason unless told otherwise. */}
      <td className={TD_CLASS} title={MANUAL_REVIEW_REASON_DERIVED_NOTE}>
        {reviewWhyFlaggedLabel(row)}
      </td>

      <td className={TD_CLASS}>
        {/* The drawn Assignment cell is one pill, and it may wrap: "Needs manual
            reassignment" is three words in a fifth of a 736px card. */}
        <Badge
          variant={reviewAssignmentVariant(row)}
          style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
        >
          {reviewAssignmentLabel(row)}
        </Badge>
      </td>

      <td className={`${TD_CLASS} tabular-nums`}>{reviewDistanceLabel(row)}</td>

      <td className={TD_CLASS}>
        <span className="tabular-nums">{reviewReportedDate(row)}</span>
      </td>
    </tr>
  );
}
