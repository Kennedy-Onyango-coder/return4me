// STEP 7 (GROUP H - item 5, Payout Integrity) - the drawn right-hand panel for
// ONE hub.
//
// GEOMETRY + THE HUB'S OWN FACTS ONLY. There is no decision block to pass in
// (unlike the Disputes aside): this build offers NO control that corrects a stored
// destination or payout method, so the panel states the verdict, the masked
// destination and the money already owed, and says out loud that the value cannot
// be fixed here. The only control in the file is the close button, which clears
// the local selection - it issues no request.
//
// It is an inline `<aside>` beside the table rather than the shared modal drawer,
// for the same reason the dispute aside is: the drawing draws the panel inline
// (`<aside className="slide">`), and a `role="dialog" aria-modal` drawer holding
// read-only text would claim the whole screen for a paragraph.
import React from 'react';
import { X } from 'lucide-react';
import Badge from '../../ui/Badge';
import { ICON_SIZE } from '../../ui';
import { NOT_RECORDED_TEXT } from './PayoutReconciliationTable';
import {
  PAYOUT_REFUSED_READ_ONLY_TEXT,
  PAYOUT_UNREADABLE_READ_ONLY_TEXT,
  PENDING_EARNINGS_UNSTATABLE_TEXT,
} from './PayoutIntegrityHubsTable';
import type { PayoutIntegrityHubRow } from './payoutIntegrityPresentation';

/** The badge tone for a verdict. Unreadable is neutral-and-explicit, never green. */
function verdictVariant(row: PayoutIntegrityHubRow): 'success' | 'danger' | 'neutral' {
  if (row.eligible) return 'success';
  return row.verdictUnreadable ? 'neutral' : 'danger';
}

export default function PayoutIntegrityHubDetail({
  row,
  onClose,
}: {
  /** The selected hub, or null when nothing is open. */
  row: PayoutIntegrityHubRow | null;
  onClose: () => void;
}) {
  if (!row) {
    return (
      <section
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Hub payout panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Open a hub from the table to read its launch-policy verdict, its masked destination and the money already owed to it. Opening a hub issues no request.'}
        </p>
      </section>
    );
  }

  const titleId = 'r4m-admin-payout-hub-title';

  return (
    <section className="r4m-admin-case-aside" aria-labelledby={titleId}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
            {'Hub eligibility'}
          </span>
          <h3
            id={titleId}
            className="text-heading font-extrabold text-[var(--appearance-text-primary)] break-words"
          >
            {row.businessName}
          </h3>
          <span className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {row.agentId ?? NOT_RECORDED_TEXT}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={'Close hub payout panel'}
          className="p-1.5 -m-1.5 shrink-0 cursor-pointer rounded-small text-[var(--appearance-text-muted)] transition-colors hover:text-[var(--appearance-text-primary)]"
        >
          <X size={ICON_SIZE.emphasis} aria-hidden={true} />
        </button>
      </div>

      {/* THE VERDICT PILL GETS ITS OWN LINE, AND IT WRAPS.
          The drawn panel is 300px wide (`.r4m-admin-case-board`'s aside track), and
          a verdict label is a sentence, not a status word: "Verdict not readable by
          this console - treat as not payable" is wider than the whole panel. Sitting
          it beside the title in a `shrink-0` box gave it the width it cannot use and
          left the title about one character wide, which is what turned the heading
          into a vertical stack of letters. Under the title it wraps instead, and the
          heading keeps the panel. The shared `Badge` always carries
          `whitespace-nowrap`, which no utility class can override (Tailwind emits
          `.whitespace-nowrap` after `.whitespace-normal`), so the wrap is stated
          inline - the same fix the table's verdict column uses. */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={verdictVariant(row)} style={{ whiteSpace: 'normal' }}>
          {row.riskLabel}
        </Badge>
      </div>

      <dl className="r4m-admin-case-detail">
        <dt>{'Launch-policy class'}</dt>
        <dd>{row.riskClass ?? NOT_RECORDED_TEXT}</dd>
        <dt>{'Payout destination (masked)'}</dt>
        <dd>{row.destinationMasked}</dd>
        <dt>{'Destination source'}</dt>
        <dd>
          {row.destinationMasked === '(none)'
            ? 'No destination is recorded for this hub.'
            : 'Masked. The full number is never sent to this screen.'}
        </dd>
        <dt>{'Earned, not yet paid'}</dt>
        <dd>
          {row.pendingEarningsReported
            ? row.pendingPayoutCount === null
              ? `${row.pendingEarningsLabel} — the number of payout rows behind this total could not be read.`
              : `${row.pendingEarningsLabel} across ${row.pendingPayoutCount} payout row(s).`
            : row.pendingEarningsLabel}
        </dd>
      </dl>

      {row.summary !== '' && (
        <p className="text-caption text-[var(--appearance-text-secondary)]">{row.summary}</p>
      )}

      {!row.pendingEarningsReported && (
        <p className="text-caption text-[var(--appearance-text-secondary)]">
          {PENDING_EARNINGS_UNSTATABLE_TEXT}
        </p>
      )}

      {row.eligible ? (
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'This build provides no control that corrects a stored destination or method, so this screen cannot change where this hub is paid. This panel only reports the verdict the settlement executor applies.'}
        </p>
      ) : row.verdictUnreadable ? (
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {PAYOUT_UNREADABLE_READ_ONLY_TEXT}
        </p>
      ) : (
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {PAYOUT_REFUSED_READ_ONLY_TEXT}
        </p>
      )}
    </section>
  );
}
