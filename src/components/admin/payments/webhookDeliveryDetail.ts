// STEP 7 (GROUP H - item 6, Payment Webhooks) - the row this panel reads and the
// words it prints for a value the row may not carry.
//
// The drawn board (design/return4me-design-handoff/reference/jsx/
// AdminOps--webhooks.tsx) prints a delivery as `WH-7710 · payment.complete`, an
// authentication verdict, a single references line and `No diagnostic recorded`.
// The live payload says the same things, but some of them can be ABSENT
// (`eventTopic`, `claimId`, `diagnostic`, `authenticated`, `retryable`), and an
// absent value must be stated in words rather than rendered as an empty cell that
// reads like "fine". These helpers are the one place that decides those words, so
// the table and the detail panel cannot describe the same row differently.
//
// Presentation only: no request, no figure, no verdict of its own. `authenticated`
// in particular is NOT an opinion - null means no challenge was configured, which
// is "Not checked", never "Rejected".

/** One `AdminWebhookDeliveryView` row, as `src/routes/adminWebhookDeliveries.ts` returns it. */
export interface WebhookDeliveryRow {
  id: string;
  provider: string;
  eventTopic: string | null;
  eventCategory: string;
  authenticated: boolean | null;
  status: string;
  outcomeCode: string | null;
  retryable: boolean | null;
  httpStatus: number | null;
  claimId: string | null;
  paymentSessionId: string | null;
  providerInvoiceId: string | null;
  providerReference: string | null;
  diagnostic: string | null;
  receivedAt: string;
  processedAt: string | null;
  incomplete: boolean;
  sessionResolution: string;
}

export const NOT_CHECKED_TEXT = 'Not checked';
export const NO_TOPIC_TEXT = 'No topic';
export const NO_DIAGNOSTIC_TEXT = 'No diagnostic recorded';
export const NO_VALUE_TEXT = '—';

/** `Authenticated` / `Rejected` / `Not checked` - never infer from the HTTP code. */
export function webhookAuthenticationLabel(authenticated: boolean | null): string {
  if (authenticated === null) return NOT_CHECKED_TEXT;
  return authenticated ? 'Authenticated' : 'Rejected';
}

/** Whether the provider may still deliver this callback: `Yes` / `No` / `Unknown`. */
export function webhookRetryableLabel(retryable: boolean | null): string {
  if (retryable === null) return 'Unknown';
  return retryable ? 'Yes' : 'No';
}

/** The provider's own diagnostic, or the statement that none was recorded. */
export function webhookDiagnosticLabel(diagnostic: string | null): string {
  return diagnostic && diagnostic.trim() ? diagnostic : NO_DIAGNOSTIC_TEXT;
}

/** `WH-1 · payment.complete`, or `WH-1 · No topic` when the callback carried none. */
export function webhookDeliveryLabel(row: Pick<WebhookDeliveryRow, 'id' | 'eventTopic'>): string {
  return `${row.id} · ${row.eventTopic || NO_TOPIC_TEXT}`;
}

/** The three references the delivery may or may not carry, marked when absent. */
export function webhookReferencesLabel(
  row: Pick<WebhookDeliveryRow, 'claimId' | 'paymentSessionId' | 'providerInvoiceId'>,
): string {
  return [
    `Claim ${row.claimId || NO_VALUE_TEXT}`,
    `Session ${row.paymentSessionId || NO_VALUE_TEXT}`,
    `Invoice ${row.providerInvoiceId || NO_VALUE_TEXT}`,
  ].join(' · ');
}

/** A timestamp the row carries, or `—` when it carries none it can read. */
export function webhookDateTimeLabel(value: string | null | undefined): string {
  if (!value) return NO_VALUE_TEXT;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? NO_VALUE_TEXT : date.toLocaleString();
}

/**
 * What happened to the delivery AFTER it arrived, stated from `processedAt` and the
 * server's own `sessionResolution`. A delivery that was never processed is not a
 * success, so it says so.
 */
export function webhookProcessedNote(
  row: Pick<WebhookDeliveryRow, 'processedAt' | 'sessionResolution'>,
): string {
  const resolution = row.sessionResolution.replaceAll('_', ' ');
  if (!row.processedAt) return `Not processed yet · ${resolution}`;
  const at = new Date(row.processedAt);
  const when = Number.isNaN(at.getTime()) ? row.processedAt : at.toLocaleString();
  return `Processed ${when} · ${resolution}`;
}
