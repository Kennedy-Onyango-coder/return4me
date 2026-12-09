// STEP 15 (GROUP H - item 14, Payment Strikes) - THE DRAWN BOARD TABLE.
//
// The drawing (reference/jsx/AdminOps--payment-strikes.tsx) paints ONE card holding
// a SIX-column table - User phone number / Active strikes / Status limit / Blocked
// from claims / Last strike / Action - with a footer strip that states the row
// window and carries Previous / Next. The live console rendered FOUR columns
// (`User Phone Number / Active Strikes Count / Status Limit / Action`), printed the
// count as a severity pill, and had no selection, no footer and no panel.
//
// THE DRAWN `Action` CELL IS EMPTY IN THE DRAWING - IT IS NOT LEFT EMPTY HERE
//   Both drawn rows paint an empty `<td>`, because the drawing puts the row's
//   control in the aside (`Clear strikes`). The console's old table had a per-row
//   clear and that capability is not dropped with the port: the drawn `Action`
//   column carries it, and the panel carries the same action in the position the
//   drawing puts it. Both call ONE callback the caller supplies, so there is still
//   exactly one code path to `POST /api/admin/payment-strikes/:phone/clear`.
//
// WHAT THIS TABLE GUARANTEES ON ITS OWN
//   * it holds no state and issues no request - the row button and the clear are
//     the caller's callbacks;
//   * a missing figure prints an em dash, never an empty cell and never a zero
//     (`Not counted` on the pill, because an uncounted row is not a cleared one);
//   * the restriction is carried in WORDS by the pill; colour only reinforces it;
//   * `table-fixed` + `<colgroup>` keep all six columns inside the card, and the
//     44rem floor keeps a phone scrolling inside `AdminTableFrame` (the tested
//     contract) instead of crushing a cell to one character.
import React from 'react';
import Badge, { type BadgeVariant } from '../../ui/Badge';
import Button from '../../ui/Button';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import {
  STRIKE_EMPTY_VALUE,
  STRIKE_LIMIT,
  strikeActiveCount,
  strikeDayText,
  strikeMaskedPhone,
  strikeRowKey,
  strikeState,
  strikeStateLabel,
  type AdminPaymentStrikeRow,
  type StrikeState,
} from './strikesBoard';
import { ADMIN_STRIKE_DETAIL_ID } from './AdminPaymentStrikeDetail';

const TH_CLASS =
  'px-2.5 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]';
const TD_CLASS =
  'px-2.5 py-3 align-middle text-caption text-[var(--appearance-text-secondary)] break-words';

const TONE_TO_VARIANT: Record<StrikeState, BadgeVariant> = {
  blocked: 'danger',
  'near-limit': 'warning',
  clear: 'neutral',
  unknown: 'info',
};

export interface AdminPaymentStrikeTableProps {
  /** The rows to render, in the order the caller decided to show them. */
  rows: readonly AdminPaymentStrikeRow[];
  /** Accessible name for the keyboard-reachable scrolling region. */
  regionLabel?: string;
  /** The drawn footer strip (row window + pager). Omitted means no strip. */
  footer?: React.ReactNode;
  /** The row whose panel is open, compared by row key. */
  selectedId?: string | null;
  /** Opens the row's panel. Omitted means the phone is plain text. */
  onSelect?: (row: AdminPaymentStrikeRow) => void;
  /** Asks the caller to run its guarded clear for this row. */
  onClear?: (row: AdminPaymentStrikeRow) => void;
  /** True while ANY console action is in flight (a clear is money-adjacent). */
  clearing?: boolean;
  /** What to say when the caller has no rows to show. */
  emptyMessage?: string;
}

export default function AdminPaymentStrikeTable({
  rows,
  regionLabel = 'Payment strikes table',
  footer,
  selectedId = null,
  onSelect,
  onClear,
  clearing = false,
  emptyMessage = '',
}: AdminPaymentStrikeTableProps) {
  return (
    <AdminDataTable footer={footer}>
      <AdminTableFrame label={regionLabel}>
        {/* `r4m-admin-strikes` is the hook for the scoped wrap rules in
            admin-sections.css - see that file's STEP 15 block before changing it. */}
        <table className="r4m-admin-strikes w-full min-w-[44rem] table-fixed text-left border-collapse">
          <caption className="sr-only">
            {'Payment strikes. Each row shows a masked phone number, the active strike count the server enforces, the strike limit, whether the person is blocked from starting new claims, the day of the last strike and the control that clears the strikes. Selecting a row opens the whole record and the same clear action.'}
          </caption>
          {/* The drawn proportions: the phone carries the mask, the two counts are
              short figures, the state is one pill, the date is `4 Dec` and the
              action is one button. Percentages rather than pixels so the same
              proportions hold at 768 and - with the 44rem floor - on a phone. */}
          <colgroup>
            <col style={{ width: '20%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '22%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '20%' }} />
          </colgroup>
          <thead className="bg-[var(--appearance-surface-muted)]">
            <tr>
              <th scope="col" className={TH_CLASS}>{'User phone number'}</th>
              <th scope="col" className={TH_CLASS}>{'Active strikes'}</th>
              <th scope="col" className={TH_CLASS}>{'Status limit'}</th>
              <th scope="col" className={TH_CLASS}>{'Blocked from claims'}</th>
              <th scope="col" className={TH_CLASS}>{'Last strike'}</th>
              <th scope="col" className={TH_CLASS}>{'Action'}</th>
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
                <StrikeRow
                  key={strikeRowKey(row)}
                  row={row}
                  selected={selectedId !== null && selectedId === strikeRowKey(row)}
                  onSelect={onSelect}
                  onClear={onClear}
                  clearing={clearing}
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
function StrikeRow({
  row,
  selected,
  onSelect,
  onClear,
  clearing,
}: {
  row: AdminPaymentStrikeRow;
  selected: boolean;
  onSelect?: (row: AdminPaymentStrikeRow) => void;
  onClear?: (row: AdminPaymentStrikeRow) => void;
  clearing: boolean;
}) {
  const masked = strikeMaskedPhone(row);
  const active = strikeActiveCount(row);
  const state = strikeState(row);

  return (
    <tr
      className={`transition-colors ${
        selected
          ? 'bg-[var(--appearance-surface-muted)]'
          : 'hover:bg-[var(--appearance-surface-muted)]/50'
      }`}
    >
      {/* The drawn row is selected by clicking it; a real <button> in the row header
          is what a keyboard can actually reach and announce. */}
      <th scope="row" className="px-2.5 py-3 text-left align-middle font-normal">
        {onSelect ? (
          <button
            type="button"
            onClick={() => onSelect(row)}
            aria-label={`Open the strike record for ${masked}`}
            aria-current={selected ? 'true' : undefined}
            aria-controls={ADMIN_STRIKE_DETAIL_ID}
            aria-expanded={selected}
            className="text-left text-caption font-bold tabular-nums text-[var(--appearance-text-primary)] break-words rounded-md"
          >
            {masked}
          </button>
        ) : (
          <span className="text-caption font-bold tabular-nums text-[var(--appearance-text-primary)] break-words">
            {masked}
          </span>
        )}
      </th>

      <td className={`${TD_CLASS} tabular-nums font-bold text-[var(--appearance-text-primary)]`}>
        {active === null ? STRIKE_EMPTY_VALUE : String(active)}
      </td>

      <td className={`${TD_CLASS} tabular-nums`}>{String(STRIKE_LIMIT)}</td>

      <td className={TD_CLASS}>
        {/* The drawn state cell is one pill, and it may wrap: `Blocked from claims`
            is three words in a fifth of a 736px card. */}
        <Badge
          variant={TONE_TO_VARIANT[state]}
          style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
        >
          {strikeStateLabel(row)}
        </Badge>
      </td>

      <td className={`${TD_CLASS} tabular-nums`}>{strikeDayText(row)}</td>

      <td className={TD_CLASS}>
        {onClear ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={clearing}
            aria-label={`Clear the strikes for ${masked}`}
            onClick={() => onClear(row)}
          >
            {'Clear strikes'}
          </Button>
        ) : (
          <span>{STRIKE_EMPTY_VALUE}</span>
        )}
      </td>
    </tr>
  );
}

