// STEP 9 (GROUP H - item 8, Found Items) - THE DRAWN ITEM TABLE.
//
// The drawing (reference/jsx/AdminOps--found-items.tsx) paints ONE card holding a
// six-column table - Reference / Item / Category / Agent station / Reported /
// Status - whose footer strip states the row window and carries Previous / Next,
// beside a 300px `<aside>` for the selected item. The live console rendered a
// stack of full-detail cards instead: no table, no row selection, no pager.
//
// WHAT THIS FILE IS
//   Presentation only, and deliberately ANONYMOUS about behaviour: it holds no
//   state, no effects and no request, and the only control it can render is the
//   caller's row button (`onSelect`) plus the caller's footer strip. Both are
//   omitted by default, so `<FoundItemsTable rows />` renders a read-only table.
//
// THE SIX COLUMNS ARE THE DRAWING'S, NOT A WISH LIST
//   Every cell prints a field the dashboard row already carries, through
//   `foundItemsBoard.ts` - which is where "missing is not empty", "a guess is not
//   the category" and "no reachable hub" are decided, once, for the table AND the
//   panel beside it.
//
// WHY `table-fixed` + `<colgroup>` + a floor
//   The drawn console's own sheet paints every admin cell `white-space:nowrap`
//   (src/styles/r4m-ui/pages/admin.css:34) under a selector that out-specifies
//   utility classes, so an auto-layout table sizes each column by its longest
//   unbreakable content and grows past the card it sits in - the failure that cost
//   the webhook board a clipped column and the payout board a desktop scrollbar.
//   Fixed layout with the drawn proportions keeps all six columns inside the 736px
//   card; `min-w-[44rem]` keeps a phone scrolling (the tested `AdminTableFrame`
//   contract) instead of crushing a cell to one character.
import React from 'react';
import Badge from '../../ui/Badge';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import {
  foundItemAgentStation,
  foundItemCategoryLabel,
  foundItemFlagged,
  foundItemName,
  foundItemOpenLabel,
  foundItemReference,
  foundItemReportedDate,
  foundItemRowKey,
  foundItemStatusLabel,
  foundItemStatusVariant,
} from './foundItemsBoard';
import { ADMIN_FOUND_ITEM_DETAIL_ID } from './AdminFoundItemsDetail';

const TH_CLASS =
  'px-2.5 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]';
const TD_CLASS =
  'px-2.5 py-3 align-middle text-caption text-[var(--appearance-text-secondary)] break-words';

export default function FoundItemsTable({
  rows,
  regionLabel = 'Found items',
  footer,
  selectedId = null,
  onSelect,
  emptyMessage = '',
  categoryNameById = {},
  agentNameById = {},
}: {
  /** The items to render, in the order the caller decided to show them. */
  rows: readonly unknown[];
  /** Accessible name for the keyboard-reachable scrolling region. */
  regionLabel?: string;
  /** The drawn footer strip (row window + pager). Omitted means no strip. */
  footer?: React.ReactNode;
  /** The item whose panel is open, compared by reference. */
  selectedId?: string | null;
  /** Opens the item panel. Omitted means the reference is plain text, no button. */
  onSelect?: (row: unknown) => void;
  /** What to say when the caller has no rows to show. */
  emptyMessage?: string;
  /** Loaded categories: id -> English name (the Category cell's source). */
  categoryNameById?: Record<string, string>;
  /** Loaded hubs: id -> business name (the Agent station cell's source). */
  agentNameById?: Record<string, string>;
}) {
  return (
    <AdminDataTable footer={footer}>
      <AdminTableFrame label={regionLabel}>
        {/* `r4m-admin-found-items` is the hook for the scoped rules in
            admin-sections.css that let THESE cells wrap - see that file's STEP 9
            block before changing it. */}
        <table className="r4m-admin-found-items w-full min-w-[44rem] table-fixed text-left border-collapse">
          <caption className="sr-only">
            {'Every found item in this dashboard snapshot, with the category, the hub holding it and the status recorded for it'}
          </caption>
          {/* The drawn proportions, measured off the artboard's 736px card: a wide
              Reference and item description, the category and the hub it sits at,
              then the two short cells. Percentages (not pixels) so the same
              proportions hold at 768 and - with the 44rem floor - on a phone.
              Status is the widest of the two short cells on purpose: the drawn pill
              carries an icon as well as its words (Badge never conveys meaning by
              colour alone), so a state like `Awaiting drop-off` needs the room to
              break into two lines rather than three. */}
          <colgroup>
            <col style={{ width: '14%' }} />
            <col style={{ width: '21%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '19%' }} />
          </colgroup>
          <thead className="bg-[var(--appearance-surface-muted)]">
            <tr>
              <th scope="col" className={TH_CLASS}>{'Reference'}</th>
              <th scope="col" className={TH_CLASS}>{'Item'}</th>
              <th scope="col" className={TH_CLASS}>{'Category'}</th>
              <th scope="col" className={TH_CLASS}>{'Agent station'}</th>
              <th scope="col" className={TH_CLASS}>{'Reported'}</th>
              <th scope="col" className={TH_CLASS}>{'Status'}</th>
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
                <ItemRow
                  key={foundItemRowKey(row, index)}
                  row={row}
                  selected={selectedId !== null && selectedId === foundItemRowKey(row, index)}
                  onSelect={onSelect}
                  categoryNameById={categoryNameById}
                  agentNameById={agentNameById}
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
function ItemRow({
  row,
  selected,
  onSelect,
  categoryNameById,
  agentNameById,
}: {
  row: unknown;
  selected: boolean;
  onSelect?: (row: unknown) => void;
  categoryNameById: Record<string, string>;
  agentNameById: Record<string, string>;
}) {
  const reference = foundItemReference(row);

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
            aria-label={foundItemOpenLabel(row)}
            aria-current={selected ? 'true' : undefined}
            aria-controls={ADMIN_FOUND_ITEM_DETAIL_ID}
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
        {foundItemName(row)}
      </td>

      <td className={TD_CLASS}>{foundItemCategoryLabel(row, categoryNameById)}</td>

      <td className={TD_CLASS}>{foundItemAgentStation(row, agentNameById)}</td>

      <td className={TD_CLASS}>
        <span className="tabular-nums">{foundItemReportedDate(row)}</span>
      </td>

      <td className={TD_CLASS}>
        {/* The drawn Status cell is one pill. A row flagged for review carries a
            second one, because the flag is a state an administrator has to see on
            the row it applies to - the drawing prints "Flagged" as a pill in this
            very column for exactly that reason. The pill's own side padding is
            tightened (inline, because `Badge`'s `px-2.5` is a utility class and the
            drawn cell is 10px a side): the icon plus a two-word state has to fit a
            column that is a sixth of a 736px card. */}
        <span className="flex flex-wrap items-center gap-1">
          <Badge
            variant={foundItemStatusVariant(row)}
            style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
          >
            {foundItemStatusLabel(row)}
          </Badge>
          {foundItemFlagged(row) && (
            <Badge
              variant="danger"
              style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
            >
              {'Flagged'}
            </Badge>
          )}
        </span>
      </td>
    </tr>
  );
}


