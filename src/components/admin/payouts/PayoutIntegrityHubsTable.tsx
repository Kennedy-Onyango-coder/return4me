import React from 'react';
import Badge from '../../ui/Badge';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import { NOT_RECORDED_TEXT } from './PayoutReconciliationTable';
import {
  payoutIntegrityHubOpenLabel,
  payoutIntegrityRowKey,
} from './payoutIntegrityBoard';
import type { PayoutIntegrityHubRow } from './payoutIntegrityPresentation';

// =============================================================================
// PROGRAMME 1 / WS1 + WS2 + WS5 - THE PER-HUB PAYOUT VERDICT, AS A TABLE.
// =============================================================================
// STEP 7 (GROUP H - item 5, Payout Integrity) rebuilt this table on the drawn
// artboard: the shared `AdminDataTable` card with its footer strip (row window +
// pager), the shared `AdminTableFrame` scrolling region, and the drawing's
// REFERENCE first column, whose value is a real `<button>` that opens the hub
// beside/below the table - the drawing's clickable `<tr aria-selected>`. A button
// in the row header is used instead of a click handler on a `<tr>` because only a
// real button is reachable and announced by a keyboard.
//
// WHAT DID NOT CHANGE, AND MUST NOT: the facts the table states (masked
// destination, verdict, class, money owed), the read-only copy, the missing
// markers, and the rule that every cell prints a field the row already carries.
//
// WHY THIS IS ITS OWN MODULE
//   "Which hubs can never be paid?" is the question an administrator has to act
//   on, so what the console renders for it has to be assertable. This table holds
//   no state, no effects and no request of its own, so it can be rendered with
//   `react-dom/server` in this repository's node-only vitest environment and
//   pinned cell by cell, exactly like PayoutReconciliationTable beside it.
//
// READ-ONLY BY CONSTRUCTION
//   The only control this file can render is the caller's row-reference button,
//   whose handler belongs to the caller (`onSelect`), plus the caller's footer
//   strip - and both are omitted by default, so `<PayoutIntegrityHubsTable rows />`
//   still renders no control at all. There is no <input>, <select> or <form> here,
//   and nothing in this file can change a hub's destination, method or payout
//   state: this build offers NO control that corrects a stored destination or
//   method, and retrying a refused payout does not correct it either - the same
//   stored value is refused again. This table only states what the settlement
//   executor will do with the hub as it stands.
//
// TRUTHFULNESS
//   * a cell the row does not carry renders the visible missing marker - never
//     blank (which reads as "nothing here") and never 0 (which reads as a real
//     figure);
//   * the destination column shows ONLY the masked value; this file has no way
//     to express an unmasked number;
//   * a verdict this console could not read is shown as its own badge with no
//     invented reason - not as payable and not as a guessed refusal;
//   * "Earned, not yet paid" states the missing case in words, so an unstatable
//     total is never read as "nothing owed".
// =============================================================================

// THE COLUMNS SHARE THE CARD'S WIDTH; THE CELLS WRAP; THE FLOOR IS A PHONE.
// The drawn board is a five-column table inside a 738px card, and every drawn
// column is visible at once. An auto-layout table cannot promise that: its columns
// are sized by their LONGEST unbreakable content, and this table's cells carry
// sentences ("Masked. The full number is never sent to this screen.", the
// read-only verdict statement) plus a mono risk-class token such as
// `refused_destination_not_a_personal_mpesa_phone`. Auto layout therefore sized the
// table wider than the card and the LAST drawn column - "Earned, not yet paid" -
// was reachable only by scrolling sideways on a desktop screen that had room for
// it. `table-fixed` + an explicit `colgroup` gives the five columns the card's
// width instead, and `[overflow-wrap:anywhere]` lets the long token wrap inside its
// column rather than set the column's width.
//
// The `min-w-[40rem]` floor stays for one reason: a phone cannot show five honest
// columns, so the frame scrolls there (the tested `AdminTableFrame` contract)
// instead of crushing each cell to one character.
const TH_CLASS =
  'px-3 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]';
const TD_CLASS =
  'px-3 py-3.5 align-top text-caption text-[var(--appearance-text-secondary)] [overflow-wrap:anywhere]';
const MUTED_CLASS = 'text-[var(--appearance-text-muted)]';
const MONO_CLASS =
  'font-mono text-caption text-[var(--appearance-text-primary)] [overflow-wrap:anywhere]';

/** The visible statement for a total the server could not state. */
export const PENDING_EARNINGS_UNSTATABLE_TEXT =
  'No total could be stated for this hub: at least one payout row carries an amount this build cannot read. Check the ledger before paying this hub.';

/**
 * The read-only statement for a hub the server REFUSED - a verdict this console
 * actually read, and whose class it can name.
 */
export const PAYOUT_REFUSED_READ_ONLY_TEXT =
  'Settlement refuses this hub as it stands. This build provides no control that corrects a stored destination or method, so the value cannot be fixed here; retrying a refused payout does not correct it. This screen only reports the verdict.';

/**
 * The read-only statement for a hub whose verdict this console could NOT read.
 *
 * It must not borrow the refusal sentence above: that sentence states what
 * settlement does with the hub, and an unread verdict is precisely the case where
 * nothing on this screen knows that. The safe instruction is "treat it as not
 * payable until a human checks it" - a caution about what the operator may assume,
 * not a claim about the executor.
 */
export const PAYOUT_UNREADABLE_READ_ONLY_TEXT =
  'This console could not read a launch-policy verdict for this hub, so nothing here knows whether settlement would pay it; treat it as not payable until a human checks it. This build provides no control that corrects a stored destination or method, so the value cannot be fixed here either.';

/** The badge tone for a verdict. Unreadable is neutral-and-explicit, never green. */
function verdictVariant(row: PayoutIntegrityHubRow): 'success' | 'danger' | 'neutral' {
  if (row.eligible) return 'success';
  return row.verdictUnreadable ? 'neutral' : 'danger';
}

/**
 * The hub rows, exactly as given: the console does not re-sort or filter here, so
 * what an operator sees is what the caller decided to show.
 */
export default function PayoutIntegrityHubsTable({
  rows,
  regionLabel = 'Payout eligibility by hub',
  footer,
  selected = null,
  onSelect,
  emptyMessage = '',
}: {
  rows: readonly PayoutIntegrityHubRow[];
  /** Accessible name for the scrolling region, supplied by the section. */
  regionLabel?: string;
  /** The drawn footer strip (row window + pager). Omitted means no strip. */
  footer?: React.ReactNode;
  /** The hub whose panel is open, or null. Compared by reference within `rows`. */
  selected?: PayoutIntegrityHubRow | null;
  /** Opens the hub panel. Omitted means the reference is plain text, no button. */
  onSelect?: (row: PayoutIntegrityHubRow) => void;
  /** What to say when the caller has no rows to show. */
  emptyMessage?: string;
}) {
  return (
    <AdminDataTable footer={footer}>
      <AdminTableFrame label={regionLabel}>
        {/* `r4m-admin-hub-verdicts` is not a utility: it is the hook for the one
            rule in admin-sections.css that lets THESE cells wrap (the drawn console's
            own sheet paints every admin cell `white-space:nowrap`, and a rule that
            specific cannot be beaten from a class attribute). See that file's STEP 7
            block before changing it. */}
        <table className="r4m-admin-hub-verdicts w-full min-w-[40rem] table-fixed text-left border-collapse">
          <caption className="sr-only">
            {'Launch-policy payout verdicts for the hubs in the dashboard snapshot'}
          </caption>
          {/* The drawn proportion, not an equal fifth each: the reference and the
              masked destination are short identifiers, the hub name and the verdict
              are prose. Percentages (not pixels) so the same proportions hold in the
              drawn card, at 768 and - with the 40rem floor - on the phone. */}
          <colgroup>
            <col style={{ width: '16%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: '25%' }} />
            <col style={{ width: '21%' }} />
          </colgroup>
          <thead className="bg-[var(--appearance-surface-muted)]">
            <tr>
              <th scope="col" className={TH_CLASS}>{'Reference'}</th>
              <th scope="col" className={TH_CLASS}>{'Hub'}</th>
              <th scope="col" className={TH_CLASS}>{'Payout destination (masked)'}</th>
              <th scope="col" className={TH_CLASS}>{'Launch-policy verdict'}</th>
              <th scope="col" className={TH_CLASS}>{'Earned, not yet paid'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--appearance-border)]">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-6 text-center text-caption text-[var(--appearance-text-muted)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <HubRowCells
                  key={payoutIntegrityRowKey(row, index)}
                  row={row}
                  selected={selected !== null && selected === row}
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
function HubRowCells({
  row,
  selected,
  onSelect,
}: {
  row: PayoutIntegrityHubRow;
  selected: boolean;
  onSelect?: (row: PayoutIntegrityHubRow) => void;
}) {
  const reference = row.agentId ?? NOT_RECORDED_TEXT;

  return (
    <tr
      className={`transition-colors ${
        selected
          ? 'bg-[var(--appearance-surface-muted)]'
          : 'hover:bg-[var(--appearance-surface-muted)]/50'
      }`}
    >
      <th scope="row" className="px-3 py-3.5 text-left align-top font-normal">
        {onSelect ? (
          <button
            type="button"
            onClick={() => onSelect(row)}
            aria-label={payoutIntegrityHubOpenLabel(row)}
            aria-current={selected ? 'true' : undefined}
            className="font-mono text-caption font-bold text-[var(--appearance-text-primary)] break-all rounded-md text-left"
          >
            {reference}
          </button>
        ) : (
          <span className={MONO_CLASS}>{reference}</span>
        )}
      </th>

      <td className={TD_CLASS}>
        <span className="block font-bold text-[var(--appearance-text-primary)]">
          {row.businessName}
        </span>
      </td>

      <td className={TD_CLASS}>
        <span className={MONO_CLASS}>{row.destinationMasked}</span>
        <span className={`block mt-1 ${MUTED_CLASS}`}>
          {row.destinationMasked === '(none)'
            ? 'No destination is recorded for this hub.'
            : 'Masked. The full number is never sent to this screen.'}
        </span>
      </td>

      <td className={TD_CLASS}>
        {/* A verdict label is a sentence, so the pill has to be allowed to wrap.
            The shared Badge always carries `whitespace-nowrap`, and Tailwind emits
            `.whitespace-nowrap` AFTER `.whitespace-normal`, so a class cannot
            override it here — only the inline style can. Without this the single
            longest label set the column's min-content width, which is what pushed
            the table past the drawn card. */}
        <Badge variant={verdictVariant(row)} style={{ whiteSpace: 'normal' }}>
          {row.riskLabel}
        </Badge>
        <span className="block mt-1">
          <span className={MUTED_CLASS}>{'Class: '}</span>
          <span className={MONO_CLASS}>{row.riskClass ?? NOT_RECORDED_TEXT}</span>
        </span>
        {row.summary && <span className="block mt-1">{row.summary}</span>}
        {!row.eligible && (
          <span className={`block mt-1 ${MUTED_CLASS}`}>
            {row.verdictUnreadable
              ? PAYOUT_UNREADABLE_READ_ONLY_TEXT
              : PAYOUT_REFUSED_READ_ONLY_TEXT}
          </span>
        )}
      </td>

      <td className={TD_CLASS}>
        <span className="block font-bold text-[var(--appearance-text-primary)] tabular-nums">
          {row.pendingEarningsLabel}
        </span>
        {row.pendingEarningsReported ? (
          <span className={`block mt-1 ${MUTED_CLASS}`}>
            {row.pendingPayoutCount === null
              ? 'The number of payout rows behind this total could not be read. The figure above is still the money recorded as owed.'
              : `${row.pendingPayoutCount} payout row(s) recorded as owed and not yet paid out.`}
          </span>
        ) : (
          <span className={`block mt-1 ${MUTED_CLASS}`}>
            {PENDING_EARNINGS_UNSTATABLE_TEXT}
          </span>
        )}
      </td>
    </tr>
  );
}
