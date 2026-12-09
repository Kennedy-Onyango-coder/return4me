// STEP 13 (GROUP H - item 12, Notification Outbox) - THE DRAWN BOARD TABLE.
//
// The drawing (reference/jsx/AdminOps--outbox.tsx) paints ONE card holding a
// six-column table - Recorded at / Event type / Recipient (masked) / Channel /
// Attempts / Status - whose footer strip states the row window and carries
// Previous / Next, beside the panel for the selected row. The live console rendered
// SEVEN columns (an error cell and an `Action` cell per row) with the `Retry`
// button inside every eligible row and the pager below the card.
//
// WHAT THIS FILE IS
//   Presentation only, and deliberately ANONYMOUS about behaviour: it holds no
//   state, no effects and no request, and the only control it can render is the
//   caller's row button (`onSelect`) plus the caller's footer strip. Both are
//   omitted by default, so `<NotificationOutboxTable rows={rows} />` renders a
//   read-only table.
//
// WHERE THE MOVED CONTENT WENT
//   The provider error and the re-send control are NOT dropped: the error is the
//   panel's note (the drawing's own red banner) and the re-send is the panel's
//   action, both in `NotificationOutboxDetail.tsx`. The status MEANING sentence that
//   used to sit under every pill is printed in that panel too, so a row's full
//   story is one selection away and the table stays the drawing's six columns.
//
// WHAT THIS TABLE STILL GUARANTEES ON ITS OWN
//   * `recipientReference` is the server's MASKED reference, printed verbatim. The
//     row type has no field for a phone number, an email address, an OTP, a pickup
//     code or a message body, so this component cannot leak one.
//   * a missing value prints "Not recorded", never an empty cell and never a zero;
//   * an age is printed only when the payload carried a readable timestamp (the old
//     table printed "unknown ago" - see rule 3 in notificationOutboxBoard.ts);
//   * status is a Badge whose TEXT carries the meaning; colour only reinforces it.
//
// WHY `table-fixed` + `<colgroup>` + a floor
//   The drawn console's own sheet paints every admin cell `white-space:nowrap`
//   under a selector that out-specifies utility classes, so an auto-layout table
//   sizes each column by its longest unbreakable content and grows past the card it
//   sits in - the failure that cost the webhook board a clipped column. Fixed
//   layout with the drawn proportions keeps all six columns inside the card;
//   `min-w-[44rem]` keeps a phone scrolling (the tested `AdminTableFrame` contract)
//   instead of crushing a cell to one character.
import React from 'react';
import Badge, { type BadgeVariant } from '../../ui/Badge';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import type { AdminNotificationRow } from '../../../services/adminNotificationsApi';
import {
  outboxAgeLabel,
  outboxAttempts,
  outboxChannel,
  outboxEventType,
  outboxOpenLabel,
  outboxRecipient,
  outboxRecordedAt,
  outboxRowKey,
  outboxStatusLabel,
  outboxStatusTone,
} from './notificationOutboxBoard';
import type { NotificationStatusTone } from './notificationOutboxPresentation';
import { ADMIN_NOTIFICATION_OUTBOX_DETAIL_ID } from './NotificationOutboxDetail';

const TH_CLASS =
  'px-2.5 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]';
const TD_CLASS =
  'px-2.5 py-3 align-middle text-caption text-[var(--appearance-text-secondary)] break-words';

const TONE_TO_VARIANT: Record<NotificationStatusTone, BadgeVariant> = {
  warning: 'warning',
  danger: 'danger',
  pending: 'pending',
  neutral: 'neutral',
};

export interface NotificationOutboxTableProps {
  /** The rows to render, in the order the caller decided to show them. */
  rows: readonly AdminNotificationRow[];
  /** Accessible name for the keyboard-reachable scrolling region. */
  regionLabel?: string;
  /** The drawn footer strip (row window + pager). Omitted means no strip. */
  footer?: React.ReactNode;
  /** The row whose panel is open, compared by row id. */
  selectedId?: string | null;
  /** Opens the row's panel. Omitted means the recorded time is plain text. */
  onSelect?: (row: AdminNotificationRow) => void;
  /** What to say when the caller has no rows to show. */
  emptyMessage?: string;
}

export default function NotificationOutboxTable({
  rows,
  regionLabel = 'Notification delivery failures',
  footer,
  selectedId = null,
  onSelect,
  emptyMessage = '',
}: NotificationOutboxTableProps) {
  return (
    <AdminDataTable footer={footer}>
      <AdminTableFrame label={regionLabel}>
        {/* `r4m-admin-notification-outbox` is the hook for the scoped wrap rules in
            admin-sections.css - see that file's STEP 13 block before changing it. */}
        <table className="r4m-admin-notification-outbox w-full min-w-[44rem] table-fixed text-left border-collapse">
          <caption className="sr-only">
            {'Notification delivery failures. Each row shows when it was recorded, the event type, the masked recipient reference, the channel, the recorded attempt history and the stored delivery status. Selecting a row opens its recorded error and its re-send control.'}
          </caption>
          {/* The drawn proportions: the recorded time, then the event type (the
              longest token, a raw code), the masked reference, and three short
              cells. Percentages rather than pixels so the same proportions hold at
              768 and - with the 44rem floor - on a phone. */}
          <colgroup>
            <col style={{ width: '19%' }} />
            <col style={{ width: '25%' }} />
            <col style={{ width: '21%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '12%' }} />
          </colgroup>
          <thead className="bg-[var(--appearance-surface-muted)]">
            <tr>
              <th scope="col" className={TH_CLASS}>{'Recorded at'}</th>
              <th scope="col" className={TH_CLASS}>{'Event type'}</th>
              <th scope="col" className={TH_CLASS}>{'Recipient (masked)'}</th>
              <th scope="col" className={TH_CLASS}>{'Channel'}</th>
              <th scope="col" className={TH_CLASS}>{'Attempts'}</th>
              <th scope="col" className={TH_CLASS}>{'Status'}</th>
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
                <NotificationRow
                  key={outboxRowKey(row, index)}
                  row={row}
                  selected={selectedId !== null && selectedId === outboxRowKey(row, index)}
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
function NotificationRow({
  row,
  selected,
  onSelect,
}: {
  row: AdminNotificationRow;
  selected: boolean;
  onSelect?: (row: AdminNotificationRow) => void;
}) {
  const age = outboxAgeLabel(row);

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
            aria-label={outboxOpenLabel(row)}
            aria-current={selected ? 'true' : undefined}
            aria-controls={ADMIN_NOTIFICATION_OUTBOX_DETAIL_ID}
            aria-expanded={selected}
            className="text-left text-caption font-bold text-[var(--appearance-text-primary)] break-words tabular-nums rounded-md"
          >
            <span className="block font-bold">{outboxRecordedAt(row)}</span>
            {age !== null && (
              <span className="block font-normal text-[var(--appearance-text-muted)]">{age}</span>
            )}
          </button>
        ) : (
          <span className="text-caption font-bold text-[var(--appearance-text-primary)] break-words tabular-nums">
            <span className="block font-bold">{outboxRecordedAt(row)}</span>
            {age !== null && (
              <span className="block font-normal text-[var(--appearance-text-muted)]">{age}</span>
            )}
          </span>
        )}
      </th>

      <td className={TD_CLASS}>
        <span className="block font-mono font-bold break-all text-[var(--appearance-text-primary)]">
          {outboxEventType(row)}
        </span>
      </td>

      <td className={`${TD_CLASS} font-mono break-all`}>{outboxRecipient(row)}</td>

      <td className={TD_CLASS}>{outboxChannel(row)}</td>

      <td className={`${TD_CLASS} tabular-nums`}>{outboxAttempts(row)}</td>

      <td className={TD_CLASS}>
        {/* The drawn Status cell is one pill, and it may wrap: "Failed (recorded
            before retry support)" is five words in an eighth of a 736px card. */}
        <Badge
          variant={TONE_TO_VARIANT[outboxStatusTone(row)]}
          style={{ whiteSpace: 'normal', paddingLeft: 6, paddingRight: 6, gap: 4 }}
        >
          {outboxStatusLabel(row)}
        </Badge>
      </td>
    </tr>
  );
}
