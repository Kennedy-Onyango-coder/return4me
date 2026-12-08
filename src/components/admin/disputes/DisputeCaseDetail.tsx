// STEP 6 (GROUP H - item 4, Disputes & Refunds) - the drawn right-hand panel for
// ONE dispute case.
//
// GEOMETRY + THE CASE'S OWN FACTS ONLY. The decision block (the two claimant
// panels, the on-demand evidence loader and the two Award buttons) is passed in as
// `children` by the section that owns those handlers, so this file renders no
// control of its own beyond the close button and issues no request.
//
// WHY AN INLINE PANEL AND NOT THE SHARED DRAWER (this differs from the Claims and
// Ledger slices, deliberately). AdminDetailDrawer is a `role="dialog"
// aria-modal="true"` focus trap. The dispute decision is a financial one: Award
// Claimant B locks the losing claimant into a real M-Pesa refund, and the console
// guards it with a second, portalled confirmation dialog. Putting the Award
// buttons inside a modal drawer would stack one aria-modal dialog on top of
// another and leave two surfaces claiming to own the screen. The drawing itself
// draws the aside INLINE beside the table (`<aside className="slide">`), so the
// drawn layout is also the safe one: the decision stays on the page, in the tab
// order, with its confirmation dialog above it.
import React from 'react';
import { X } from 'lucide-react';
import Badge from '../../ui/Badge';
import { ICON_SIZE } from '../../ui';
import {
  disputeRaisedAtLabel,
  disputeStateLabel,
  disputeStateVariant,
  disputeWinnerLabel,
  type DisputeCase,
} from './disputeCases';

export default function DisputeCaseDetail({
  entry,
  onClose,
  children,
}: {
  /** The selected case, or null when nothing is open. */
  entry: DisputeCase | null;
  onClose: () => void;
  /** The decision block, owned by the section that holds the resolve handler. */
  children?: React.ReactNode;
}) {
  if (!entry) {
    return (
      <section
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Dispute case panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Open a case from the table to see its claimants, its evidence and the two decision controls. Nothing is loaded for a case until you open it.'}
        </p>
      </section>
    );
  }

  const titleId = 'r4m-admin-dispute-case-title';
  const winner = disputeWinnerLabel(entry);

  return (
    <section className="r4m-admin-case-aside" aria-labelledby={titleId}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
            {'Ownership dispute'}
          </span>
          <h3
            id={titleId}
            className="font-mono text-heading font-extrabold text-[var(--appearance-text-primary)] break-all"
          >
            {entry.id !== '' ? entry.id : 'Unknown case'}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant={disputeStateVariant(entry)}>{disputeStateLabel(entry)}</Badge>
          <button
            type="button"
            onClick={onClose}
            aria-label={'Close dispute case'}
            className="p-1.5 -m-1.5 cursor-pointer rounded-small text-[var(--appearance-text-muted)] transition-colors hover:text-[var(--appearance-text-primary)]"
          >
            <X size={ICON_SIZE.emphasis} aria-hidden={true} />
          </button>
        </div>
      </div>

      <dl className="r4m-admin-case-detail">
        <dt>{'Item'}</dt>
        <dd>{entry.itemId !== '' ? entry.itemId : '—'}</dd>
        <dt>{'Raised on'}</dt>
        <dd>{disputeRaisedAtLabel(entry)}</dd>
        <dt>{'Claimants'}</dt>
        <dd>
          {entry.hasClaimants
            ? `${entry.claimants.length} returned`
            : 'Claimant details were not returned'}
        </dd>
        <dt>{'Decision'}</dt>
        <dd>{winner !== '' ? `${winner} — claim ${entry.resolvedClaimId}` : 'Not decided'}</dd>
        {entry.resolvedBy !== '' && (
          <>
            <dt>{'Decided by'}</dt>
            <dd>{entry.resolvedBy}</dd>
          </>
        )}
      </dl>

      {children}
    </section>
  );
}
