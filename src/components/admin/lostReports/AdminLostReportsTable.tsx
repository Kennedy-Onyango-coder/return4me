// STEP 11 (GROUP H - item 10, Lost Reports) - THE DRAWN LOST-REPORT TABLE.
//
// The drawing (reference/jsx/AdminOps--lost-reports.tsx) paints ONE card holding
// a six-column table - Lost report / Item name / Category / County / Sub-county /
// Lost date/time / Possible matches, whose last cell is the verdict pill - with a
// footer strip stating the row window and carrying Previous / Next, beside a
// 300px `<aside>` for the selected report. The live console rendered ELEVEN
// columns in a bare scrolling frame (Lost Report / Item name / Category / County /
// Sub-county / Exact place / Lost Date/Time / Created / Status / Possible Matches /
// Actions): a different board, with the classification control and up to three
// action buttons inside every row and no selection at all.
//
// WHAT THIS FILE IS
//   Presentation only, and deliberately anonymous about behaviour: no state, no
//   effects, no request. The only control it can print is the caller's row button
//   (`onSelect`) plus the caller's footer strip, so `<LostReportsTable rows />`
//   renders a read-only table. Every action - classification, edit, withdraw,
//   archive, restore - lives in the panel, as drawn.
//
// WHAT MOVED OUT OF THE ROW CELLS, AND WHY NOTHING WAS LOST
//   `Exact place` and `Created` are still on the board: the drawing prints them in
//   the panel beside the table. `Status` is the sub-line under the reference (the
//   drawn `Lost report` cell carries the reference alone). `Actions` is the panel.
//   `Category`'s inline classify control is the panel's classification block.
//   Nothing was deleted; it was moved to where the drawing puts it.
//
// WHY `table-fixed` + `<colgroup>` + a floor
//   The drawn console's own sheet paints every admin cell `white-space:nowrap`
//   (src/styles/r4m-ui/pages/admin.css:34) under a selector that out-specifies
//   utility classes, so an auto-layout table sizes each column by its longest
//   unbreakable run and grows past the card it sits in - the failure that cost
//   the webhook board a clipped column. Fixed layout with the drawn proportions
//   keeps all six columns inside the card; `min-w-[44rem]` keeps a phone
//   scrolling (the tested `AdminTableFrame` contract) instead of crushing a cell.
import React from 'react';
import Badge from '../../ui/Badge';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import type { AdminLostReportListView } from '../../../services/adminLostReportsApi';
import {
  lostReportCategory,
  lostReportCountyLine,
  lostReportExactPlace,
  lostReportIdentifierText,
  lostReportItemName,
  lostReportLostAtText,
  lostReportMatchText,
  lostReportMatchVariant,
  lostReportOpenLabel,
  lostReportReference,
  lostReportRowKey,
  lostReportStatus,
} from './lostReportsBoard';
import { ADMIN_LOST_REPORT_DETAIL_ID } from './AdminLostReportsDetail';

export default function LostReportsTable({
  rows,
  categoryName,
  regionLabel = 'Lost reports table',
  footer,
  selectedId = null,
  onSelect,
  emptyMessage = '',
}: {
  /** The rows to render, in the server's order (newest first). */
  rows: readonly AdminLostReportListView[];
  /** Resolves a category id to its live name; the panel uses the same one. */
  categoryName: (categoryId: string) => string;
  /** Accessible name for the keyboard-reachable scrolling region. */
  regionLabel?: string;
  /** The drawn footer strip (row window + pager). Omitted means no strip. */
  footer?: React.ReactNode;
  /** The report whose panel is open, compared by reference. */
  selectedId?: string | null;
  /** Opens the report panel. Omitted means the reference is plain text, no button. */
  onSelect?: (row: AdminLostReportListView) => void;
  /** What to say when the caller has no rows to show. */
  emptyMessage?: string;
}) {
  return (
    <AdminDataTable footer={footer}>
      <AdminTableFrame label={regionLabel}>
        {/* `r4m-admin-lost-reports` is the hook for the scoped rules in
            admin-sections.css that let THESE cells wrap - see that file's STEP 11
            block before changing it. */}
        <table className="r4m-admin-lost-reports r4m-admin-lost-report-table w-full min-w-[44rem] table-fixed text-left border-collapse">
          <caption className="sr-only">
            {'Customer lost reports, newest first, with the reporter\u2019s name for the item, its category, the county and sub-county it names, when it was lost and what the platform recorded about possible matches'}
          </caption>
          {/* The drawn proportions: a narrow reference, the item name, the
              category, the widest column for the place, then the two short fact
              cells. Percentages (not pixels) so the same proportions hold at 768
              and - with the 44rem floor - on a phone. */}
          <colgroup>
            <col style={{ width: '14%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '16%' }} />
          </colgroup>
          <thead className="bg-[var(--appearance-surface-muted)]">
            <tr>
              <th scope="col" className={thClass}>{'Lost Report'}</th>
              <th scope="col" className={thClass}>{'Item name'}</th>
              <th scope="col" className={thClass}>{'Category'}</th>
              <th scope="col" className={thClass}>{'County / Sub-county'}</th>
              <th scope="col" className={thClass}>{'Lost date/time'}</th>
              <th scope="col" className={thClass}>{'Possible matches'}</th>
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
              rows.map((report, index) => (
                <LostReportRow
                  key={lostReportRowKey(report, index)}
                  row={report}
                  categoryName={categoryName}
                  selected={selectedId !== null && selectedId === report.id}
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


const thClass =
  'px-2.5 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]';
const tdClass =
  'px-2.5 py-3 align-middle text-caption text-[var(--appearance-text-secondary)] break-words';
const MUTED = 'mt-1 block text-[var(--appearance-text-muted)]';

/** One row. Every cell is read field by field - never a spread of the DTO. */
function LostReportRow({
  row,
  categoryName,
  selected,
  onSelect,
}: {
  row: AdminLostReportListView;
  categoryName: (categoryId: string) => string;
  selected: boolean;
  onSelect?: (row: AdminLostReportListView) => void;
}) {
  const reference = lostReportReference(row);
  const status = lostReportStatus(row);
  const itemName = lostReportItemName(row);
  const category = lostReportCategory(row, categoryName);
  const place = lostReportExactPlace(row);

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
            aria-label={lostReportOpenLabel(row)}
            aria-current={selected ? 'true' : undefined}
            aria-controls={ADMIN_LOST_REPORT_DETAIL_ID}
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
        <span className={MUTED}>
          <Badge variant={status.variant} style={{ whiteSpace: 'normal' }}>
            {status.label}
          </Badge>
        </span>
      </th>

      <td className={tdClass}>
        {itemName.provided ? (
          <span className="block font-semibold text-[var(--appearance-text-primary)]" title={itemName.text}>
            {itemName.text}
          </span>
        ) : (
          <span className="text-[var(--appearance-text-muted)]">{itemName.text}</span>
        )}
      </td>

      <td className={tdClass}>
        {category.classified ? (
          <span className="block font-semibold text-[var(--appearance-text-primary)]">{category.text}</span>
        ) : (
          <Badge
            variant="warning"
            style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
          >
            {'Unclassified'}
          </Badge>
        )}
      </td>

      <td className={tdClass}>
        <span className="block">{lostReportCountyLine(row)}</span>
        <span className={MUTED}>{place}</span>
      </td>

      <td className={tdClass}>
        <span className="block tabular-nums">{lostReportLostAtText(row)}</span>
      </td>

      <td className={tdClass}>
        <Badge
          variant={lostReportMatchVariant(row)}
          style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
        >
          {lostReportMatchText(row)}
        </Badge>
      </td>
    </tr>
  );
}

