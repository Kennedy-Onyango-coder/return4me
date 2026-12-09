// STEP 13 (GROUP H - item 12, Notification Outbox) - THE DRAWN RECORD PANEL.
//
// The drawing's `<aside>` (reference/jsx/AdminOps--outbox.tsx) carries the selected
// row: its id (`MSG-88101`), the recorded time as its title, a status pill, six
// field pairs (Recorded at / Event type / Recipient (masked) / Channel / Attempts /
// Status), the provider-error note in a red banner, a `HISTORY` block and the
// `Re-send` action. The live console had no panel at all: every row carried its own
// `Retry` button and its own error cell.
//
// WHAT IS THE DRAWING'S, AND WHAT THE LIVE CONSOLE ADDS
//   Drawn: the id, the recorded time as the title, the status pill, the six field
//   pairs, the provider-error note and the re-send action.
//   Live-only, kept because dropping it would hide a fact the old row showed:
//     * the status MEANING sentence. The old table printed it under every pill, and
//       a short label alone ("Unknown outcome") is not the whole story - the
//       meaning says whether a resend risks a duplicate;
//     * the refusal sentence. Where the server would NOT accept a re-send, this
//       panel prints why, in the same words it always did, instead of a
//       disabled-looking control that explains nothing.
//
// THE ACTION IS THE EXISTING CONFIRMED RETRY, NOT A NEW PATH
//   `onRequestRetry` hands the row to the panel's click planner, which opens the
//   SAME confirmation dialog the table's button used to open. Nothing is sent from
//   here: this component holds no state, issues no request and cannot reach the
//   retry endpoint - it can only ask the panel to start its own guarded workflow.
import React from 'react';
import { X } from 'lucide-react';
import Badge, { type BadgeVariant } from '../../ui/Badge';
import Button from '../../ui/Button';
import Banner from '../../ui/Banner';
import { ICON_SIZE } from '../../ui/iconSize';
import type { AdminNotificationRow } from '../../../services/adminNotificationsApi';
import {
  outboxAgeLabel,
  outboxAttempts,
  outboxCanResend,
  outboxChannel,
  outboxErrorNote,
  outboxEventType,
  outboxIdLabel,
  outboxRecordLines,
  outboxRecordedAt,
  outboxRecipient,
  outboxResendRefusal,
  outboxStatusLabel,
  outboxStatusMeaning,
  outboxStatusTone,
} from './notificationOutboxBoard';
import type { NotificationStatusTone } from './notificationOutboxPresentation';

/** Shared by the row button (`aria-controls`) and this panel's `id`. */
export const ADMIN_NOTIFICATION_OUTBOX_DETAIL_ID = 'admin-notification-outbox-detail';

const TONE_TO_VARIANT: Record<NotificationStatusTone, BadgeVariant> = {
  warning: 'warning',
  danger: 'danger',
  pending: 'pending',
  neutral: 'neutral',
};

export default function NotificationOutboxDetail({
  row,
  inFlightId = null,
  onClose,
  onRequestRetry,
}: {
  /** The selected row, or null when nothing is open (the drawn dashed panel). */
  row: AdminNotificationRow | null;
  /** The row currently being retried, or null when nothing is in flight. */
  inFlightId?: string | null;
  /** Dismisses the panel. A panel that cannot be shut is a trap. */
  onClose: () => void;
  /** Asks the panel to start its own confirmed retry workflow for this row. */
  onRequestRetry: (row: AdminNotificationRow) => void;
}) {
  if (row === null) {
    return (
      <section
        id={ADMIN_NOTIFICATION_OUTBOX_DETAIL_ID}
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Notification detail panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Select a notification to read its recorded error, its attempt history and whether the server can re-send it. Opening a row reads the record already on this page - it issues no request and changes nothing.'}
        </p>
      </section>
    );
  }

  const age = outboxAgeLabel(row);
  const canResend = outboxCanResend(row);
  const busy = inFlightId !== null;
  const titleId = 'r4m-admin-notification-outbox-title';

  return (
    <section
      id={ADMIN_NOTIFICATION_OUTBOX_DETAIL_ID}
      className="r4m-admin-case-aside"
      aria-labelledby={titleId}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {outboxIdLabel(row)}
          </p>
          <h3
            id={titleId}
            className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)] break-words tabular-nums"
          >
            {outboxRecordedAt(row)}
          </h3>
          {age !== null && (
            <p className="text-caption text-[var(--appearance-text-muted)]">{age}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Badge variant={TONE_TO_VARIANT[outboxStatusTone(row)]} style={{ whiteSpace: 'normal' }}>
            {outboxStatusLabel(row)}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label={'Close the notification detail panel'}
            className="px-2"
          >
            <X size={ICON_SIZE.ui} aria-hidden={true} />
          </Button>
        </div>
      </div>

      {/* The drawing's six field pairs, in its order. Missing values print the
          console's words, never a blank line. */}
      <dl className="r4m-admin-case-detail">
        <dt>{'Recorded at'}</dt>
        <dd className="tabular-nums">{outboxRecordedAt(row)}</dd>

        <dt>{'Event type'}</dt>
        <dd className="font-mono break-all">{outboxEventType(row)}</dd>

        <dt>{'Recipient (masked)'}</dt>
        <dd className="font-mono break-all">{outboxRecipient(row)}</dd>

        <dt>{'Channel'}</dt>
        <dd>{outboxChannel(row)}</dd>

        <dt>{'Attempts'}</dt>
        <dd>{outboxAttempts(row)}</dd>

        <dt>{'Status'}</dt>
        <dd>{outboxStatusLabel(row)}</dd>
      </dl>

      {/* The meaning sentence the old table printed under every pill. Text carries
          it; the pill's colour only reinforces it. */}
      <p className="text-caption text-[var(--appearance-text-muted)]">{outboxStatusMeaning(row)}</p>

      {/* The drawing's red note. The provider's recorded error IS that note; when no
          error text was stored the panel says so instead of showing an empty
          banner. */}
      {row.lastError && row.lastError.trim() ? (
        <Banner kind="error">{outboxErrorNote(row)}</Banner>
      ) : (
        <p className="text-caption text-[var(--appearance-text-muted)]">{outboxErrorNote(row)}</p>
      )}

      {/* The drawing's HISTORY has no endpoint; this is what the row carries. */}
      <div className="space-y-2 border-t border-[var(--appearance-border)] pt-3">
        <p className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
          {'Record'}
        </p>
        <dl className="r4m-admin-case-detail">
          {outboxRecordLines(row).map((line) => (
            <React.Fragment key={line.key}>
              <dt>{line.label}</dt>
              <dd className={line.key === 'business-reference' ? 'font-mono break-all' : undefined}>
                {line.value}
              </dd>
            </React.Fragment>
          ))}
        </dl>
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'No history timeline is shown because no endpoint returns one; these are the fields the row carries.'}
        </p>
      </div>

      {/* The drawn action. It is the console's existing confirmed retry: only a row
          the SERVER would accept gets the control, and every other row states why in
          its place. */}
      <div className="flex flex-wrap gap-2 border-t border-[var(--appearance-border)] pt-3">
        {canResend ? (
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={busy}
            loading={inFlightId === row.id}
            loadingLabel={'Re-sending this notification'}
            aria-label={`Retry ${outboxEventType(row)} notification`}
            onClick={() => onRequestRetry(row)}
          >
            {'Re-send'}
          </Button>
        ) : (
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {outboxResendRefusal(row)}
          </p>
        )}
      </div>
    </section>
  );
}
