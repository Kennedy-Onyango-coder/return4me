// STEP 14 (GROUP H - item 13, Categories & Fees) - THE DRAWN BOARD TABLE.
//
// The drawing (reference/jsx/AdminOps--categories-fees.tsx) paints ONE card holding
// a six-column table - Name / ID / Sensitive / Customer fee (KES) / Items / Active -
// whose fourth row is a pending proposal, with a footer strip that states the row
// window and carries Previous / Next. The live console rendered NINE columns
// (ID / Name / New Item Fee / Finder share / Agent share / Platform share /
// Sensitive / Items Count / Actions) and put Edit, Deactivate and Delete INSIDE
// every row.
//
// WHERE THE MOVED CONTENT WENT
//   The three per-row actions are not dropped: they are the panel's actions
//   (`AdminCategoryDetail.tsx`), which is where the drawing puts them - "Edit
//   pricing / Deactivate / Delete". The two payout-share columns are not dropped
//   either: the panel prints the split the fee engine derives, where there is room
//   for the sentence that says who sets it.
//
// WHAT THIS TABLE GUARANTEES ON ITS OWN
//   * it holds no state and issues no request - the row button is the caller's;
//   * a missing value prints an em dash, never an empty cell and never a zero;
//   * the Active cell's Badge carries the state in WORDS; colour only reinforces it;
//   * `table-fixed` + `<colgroup>` keep all six columns inside the card, and the
//     44rem floor keeps a phone scrolling inside `AdminTableFrame` (the tested
//     contract) instead of crushing a cell to one character.
import React from 'react';
import Badge, { type BadgeVariant } from '../../ui/Badge';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import {
  categoryRowFeeText,
  categoryRowIdText,
  categoryRowItemsText,
  categoryRowKey,
  categoryRowName,
  categoryRowSensitiveLabel,
  categoryRowStateLabel,
  categoryRowStateTone,
  type CategoryBoardRow,
  type CategoryStateTone,
} from './categoriesBoard';
import { ADMIN_CATEGORY_DETAIL_ID } from './AdminCategoryDetail';

const TH_CLASS =
  'px-2.5 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]';
const TD_CLASS =
  'px-2.5 py-3 align-middle text-caption text-[var(--appearance-text-secondary)] break-words';

const TONE_TO_VARIANT: Record<CategoryStateTone, BadgeVariant> = {
  active: 'success',
  inactive: 'neutral',
  proposal: 'pending',
};

export interface AdminCategoryTableProps {
  /** The rows to render, in the order the caller decided to show them. */
  rows: readonly CategoryBoardRow[];
  /** Accessible name for the keyboard-reachable scrolling region. */
  regionLabel?: string;
  /** The drawn footer strip (row window + pager). Omitted means no strip. */
  footer?: React.ReactNode;
  /** The row whose panel is open, compared by row key. */
  selectedId?: string | null;
  /** Opens the row's panel. Omitted means the name is plain text. */
  onSelect?: (row: CategoryBoardRow) => void;
  /** What to say when the caller has no rows to show. */
  emptyMessage?: string;
}

export default function AdminCategoryTable({
  rows,
  regionLabel = 'Category pricing table',
  footer,
  selectedId = null,
  onSelect,
  emptyMessage = '',
}: AdminCategoryTableProps) {
  return (
    <AdminDataTable footer={footer}>
      <AdminTableFrame label={regionLabel}>
        {/* `r4m-admin-categories` is the hook for the scoped wrap rules in
            admin-sections.css - see that file's STEP 14 block before changing it. */}
        <table className="r4m-admin-categories w-full min-w-[44rem] table-fixed text-left border-collapse">
          <caption className="sr-only">
            {'Categories and pending proposals. Each row shows the name, the id, whether it is a sensitive-document category, the customer recovery fee a new item would lock, how many items it holds and whether it is active. Selecting a row opens its full pricing record and the actions the server will accept for it.'}
          </caption>
          {/* The drawn proportions: the name and the id carry words, the fee and the
              item count carry short figures, the state is one pill. Percentages
              rather than pixels so the same proportions hold at 768 and - with the
              44rem floor - on a phone. */}
          <colgroup>
            <col style={{ width: '25%' }} />
            <col style={{ width: '25%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '15%' }} />
          </colgroup>
          <thead className="bg-[var(--appearance-surface-muted)]">
            <tr>
              <th scope="col" className={TH_CLASS}>{'Name'}</th>
              <th scope="col" className={TH_CLASS}>{'ID'}</th>
              <th scope="col" className={TH_CLASS}>{'Sensitive'}</th>
              <th scope="col" className={TH_CLASS}>{'Customer fee'}</th>
              <th scope="col" className={TH_CLASS}>{'Items'}</th>
              <th scope="col" className={TH_CLASS}>{'Active'}</th>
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
              rows.map((row) => (
                <CategoryRow
                  key={categoryRowKey(row)}
                  row={row}
                  selected={selectedId !== null && selectedId === categoryRowKey(row)}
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
function CategoryRow({
  row,
  selected,
  onSelect,
}: {
  row: CategoryBoardRow;
  selected: boolean;
  onSelect?: (row: CategoryBoardRow) => void;
}) {
  const name = categoryRowName(row);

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
            aria-label={`Open ${name}`}
            aria-current={selected ? 'true' : undefined}
            aria-controls={ADMIN_CATEGORY_DETAIL_ID}
            aria-expanded={selected}
            className="text-left text-caption font-bold text-[var(--appearance-text-primary)] break-words rounded-md"
          >
            {name}
          </button>
        ) : (
          <span className="text-caption font-bold text-[var(--appearance-text-primary)] break-words">
            {name}
          </span>
        )}
      </th>

      <td className={`${TD_CLASS} font-mono break-all`}>{categoryRowIdText(row)}</td>

      <td className={TD_CLASS}>{categoryRowSensitiveLabel(row)}</td>

      <td className={`${TD_CLASS} font-bold tabular-nums text-[var(--appearance-text-primary)]`}>
        {categoryRowFeeText(row)}
      </td>

      <td className={`${TD_CLASS} tabular-nums`}>{categoryRowItemsText(row)}</td>

      <td className={TD_CLASS}>
        {/* The drawn state cell is one pill, and it may wrap: "Pending proposal" is
            two words in an eighth of a 736px card. */}
        <Badge
          variant={TONE_TO_VARIANT[categoryRowStateTone(row)]}
          style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
        >
          {categoryRowStateLabel(row)}
        </Badge>
      </td>
    </tr>
  );
}


