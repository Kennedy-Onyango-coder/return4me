// STEP 7 (GROUP H - item 6, Payment Webhooks) - the drawn delivery panel.
//
// The drawing (reference/jsx/AdminOps--webhooks.tsx, the `<aside className="slide">`
// carrying `WH-7710`) is a READ-ONLY panel: a delivery id, the time it arrived, its
// authentication verdict, then six field pairs. It has no control of any kind.
//
// This is the one part of that board the live console did not have, and it is
// buildable without touching the server: every field below is already on the row
// the page holds, so opening a delivery issues NO request, reads nothing new and
// writes nothing. It is a different view of the same evidence, which is exactly
// what the drawing asks for.
//
// Two drawn elements are deliberately absent, because the payload cannot supply
// them (recorded in docs/drawing-corrections.md):
//   * the `Processed and matched.` note - the panel prints what the row actually
//     says instead (`Processed <time> · <resolution>`, or `Not processed yet`);
//   * the `HISTORY` block - a delivery carries `receivedAt`/`processedAt`, not an
//     event log, and no endpoint returns one. A history synthesised from two
//     timestamps would be an invented audit trail.
import React from 'react';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import {
  webhookAuthenticationLabel,
  webhookDateTimeLabel,
  webhookDeliveryLabel,
  webhookDiagnosticLabel,
  webhookProcessedNote,
  webhookReferencesLabel,
  webhookRetryableLabel,
  type WebhookDeliveryRow,
} from './webhookDeliveryDetail';

/** Shared by the row button (`aria-controls`) and this panel's `id`. */
export const WEBHOOK_DELIVERY_DETAIL_ID = 'admin-webhook-delivery-detail';

export default function AdminWebhookDeliveryDetail({
  row,
  onClose,
}: {
  /** The row opened from the table, or null for the drawn empty panel. */
  row: WebhookDeliveryRow | null;
  /** Dismisses the panel. The drawn panel has none; a panel that cannot be shut is a trap. */
  onClose: () => void;
}) {
  if (!row) {
    return (
      <aside
        id={WEBHOOK_DELIVERY_DETAIL_ID}
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label="Delivery details"
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Select a delivery to read the fields it arrived with. Opening one reads the row already on this page — it issues no request, changes nothing and offers no control.'}
        </p>
      </aside>
    );
  }

  const variant = row.authenticated === null ? 'neutral' : row.authenticated ? 'success' : 'danger';

  return (
    <aside id={WEBHOOK_DELIVERY_DETAIL_ID} className="r4m-admin-case-aside" aria-label="Delivery details">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-caption text-[var(--appearance-text-muted)]">{row.id}</p>
          <h3 className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)]">
            {webhookDateTimeLabel(row.receivedAt)}
          </h3>
        </div>
        <Badge variant={variant}>{webhookAuthenticationLabel(row.authenticated)}</Badge>
      </div>

      <dl className="r4m-admin-case-detail">
        <dt>{'Received'}</dt>
        <dd>{webhookDateTimeLabel(row.receivedAt)}</dd>

        <dt>{'Delivery'}</dt>
        <dd>{webhookDeliveryLabel(row)}</dd>

        <dt>{'Authentication'}</dt>
        <dd>
          {webhookAuthenticationLabel(row.authenticated)}
          {` · Retryable: ${webhookRetryableLabel(row.retryable)}`}
        </dd>

        <dt>{'References'}</dt>
        <dd>{webhookReferencesLabel(row)}</dd>

        <dt>{'Session resolution'}</dt>
        <dd>{row.sessionResolution.replaceAll('_', ' ')}</dd>

        <dt>{'Diagnostic'}</dt>
        <dd>{webhookDiagnosticLabel(row.diagnostic)}</dd>
      </dl>

      <p className="text-caption text-[var(--appearance-text-muted)]">{webhookProcessedNote(row)}</p>

      <div>
        <Button type="button" variant="outline" size="sm" onClick={onClose} aria-label={'Close the delivery details'}>
          {'Close'}
        </Button>
      </div>
    </aside>
  );
}
