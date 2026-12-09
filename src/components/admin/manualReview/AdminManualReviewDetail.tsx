// STEP 12 (GROUP H - item 11, Manual Review) - THE DRAWN QUEUE PANEL.
//
// The drawing's `<aside>` (reference/jsx/AdminOps--manual-review.tsx) carries the
// selected row: its reference and item name, an assignment pill, six field pairs
// (Reference / Item / Why flagged / Assignment / Distance / Reported), a note, a
// `View full details and photos` button, and the three row controls (`Reassign
// agent`, `Remove assigned agent`, `Reject as spam`). The live console had no panel
// at all: the queue was a stack of full-detail cards, and every card printed its
// own hand-rolled copy of the same fields.
//
// WHAT IS THE DRAWING'S, AND WHAT THE LIVE CONSOLE ADDS
//   Drawn: the reference, the item name, the assignment pill, the six field pairs,
//   the note, the details button and the three controls.
//   Live-only, kept because dropping it would hide a fact or a guard:
//     * the `Flagged for review` pill - the row is on this board BECAUSE of that
//       flag, and it is the one state the drawing does not paint as a pill;
//     * the RECORD block's `Clear reputation` control - the drawing's
//       "poorly rated hub" is this console's finder reputation block, and the
//       console can lift it. Without this the panel would show a blocked finder
//       with no way to act on it, which is what the old card exposed.
//
// THE PANEL DOES NOT DECIDE THE ASSIGNMENT ITSELF
//   `Reassign agent` and `Remove assigned agent` OPEN THE RECORD PAGE rather than
//   calling an endpoint from here. Both need the assignment REASON the server
//   requires and validates, and the record page is where that field, the inline
//   refusal and the eligibility projection already live - so a panel button can
//   never become a second, reason-less path to the same write. Only `Reject as
//   spam` and `Clear reputation` act directly, because both already route through
//   this console's own confirmation dialog.
//
// THE REASON LINE IS NOT OPTIONAL
//   No field stores why a row was flagged, so the Why-flagged value is derived
//   (`reviewWhyFlaggedLabel`) and the panel says so in words, right under the field
//   list. Presenting a derived sentence as a stored reason would be an invented
//   audit trail; see rule 3 in manualReviewBoard.ts.
import React from 'react';
import { X } from 'lucide-react';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import { ICON_SIZE } from '../../ui/iconSize';
import {
  MANUAL_REVIEW_REASON_DERIVED_NOTE,
  reviewAssignedHub,
  reviewAssignmentLabel,
  reviewAssignmentMethod,
  reviewAssignmentVariant,
  reviewDistanceLabel,
  reviewEvidenceConfidence,
  reviewFinderPhone,
  reviewFinderReputationText,
  reviewFlagged,
  reviewHasReputationBlock,
  reviewItemName,
  reviewNote,
  reviewReference,
  reviewReportedDate,
  reviewWhyFlaggedLabel,
} from './manualReviewBoard';

/** Shared by the row button (`aria-controls`) and this panel's `id`. */
export const ADMIN_MANUAL_REVIEW_DETAIL_ID = 'admin-manual-review-detail';
export default function AdminManualReviewDetail({
  item,
  busy = false,
  agentNameById = {},
  onClose,
  onOpenRecord,
  onRejectSpam,
  onClearReputation,
}: {
  /** The selected row, or null when nothing is open (the drawn dashed panel). */
  item: unknown | null;
  /** True while an administrator action on/for this row is in flight. */
  busy?: boolean;
  /** Loaded hubs: id -> business name (the Assignment pair's source). */
  agentNameById?: Record<string, string>;
  /** Dismisses the panel. A panel that cannot be shut is a trap. */
  onClose: () => void;
  /** Opens the row's record page - corrections and assignment decisions. */
  onOpenRecord: () => void;
  /** Rejects the item as spam through this console's own handler. */
  onRejectSpam: (itemId: string) => void;
  /** Clears the finder's reputation block through this console's own handler. */
  onClearReputation: (phone: string) => void;
}) {
  if (item === null) {
    return (
      <section
        id={ADMIN_MANUAL_REVIEW_DETAIL_ID}
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Manual review panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Select a flagged item to read why it is here, which hub holds it and how far away that hub is, and to correct it. Opening a row reads the item already on this page - it issues no request and changes nothing.'}
        </p>
      </section>
    );
  }

  const record = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const itemId = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : null;
  const canAct = itemId !== null && !busy;
  const finderPhone = reviewFinderPhone(item);
  const titleId = 'r4m-admin-manual-review-title';
  const hubId = typeof record.assigned_agent_id === 'string' && record.assigned_agent_id.trim()
    ? record.assigned_agent_id.trim()
    : null;

  return (
    <section
      id={ADMIN_MANUAL_REVIEW_DETAIL_ID}
      className="r4m-admin-case-aside"
      aria-labelledby={titleId}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {reviewReference(item)}
          </p>
          <h3
            id={titleId}
            className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)] break-words"
          >
            {reviewItemName(item)}
          </h3>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClose}
          aria-label={'Close the manual review panel'}
          className="shrink-0 px-2"
        >
          <X size={ICON_SIZE.ui} aria-hidden={true} />
        </Button>
      </div>

      {/* Both pills wrap: "Needs manual reassignment" is three words in a 300px
          panel, and the flag pill sits beside it because a row is here BECAUSE of
          that flag. */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={reviewAssignmentVariant(item)} style={{ whiteSpace: 'normal' }}>
          {reviewAssignmentLabel(item)}
        </Badge>
        {reviewFlagged(item) && (
          <Badge variant="danger" style={{ whiteSpace: 'normal' }}>
            {'Flagged for review'}
          </Badge>
        )}
      </div>
      {/* The drawing's six field pairs, in its order. Missing values print the
          console's words, never a blank line. */}
      <dl className="r4m-admin-case-detail">
        <dt>{'Reference'}</dt>
        <dd className="font-mono break-all">{reviewReference(item)}</dd>

        <dt>{'Item'}</dt>
        <dd>{reviewItemName(item)}</dd>

        <dt>{'Why flagged'}</dt>
        <dd>{reviewWhyFlaggedLabel(item)}</dd>

        <dt>{'Assignment'}</dt>
        <dd>{reviewAssignedHub(item, agentNameById)}</dd>

        <dt>{'Distance'}</dt>
        <dd className="tabular-nums">{reviewDistanceLabel(item)}</dd>

        <dt>{'Reported'}</dt>
        <dd className="tabular-nums">{reviewReportedDate(item)}</dd>
      </dl>

      {/* The reason is DERIVED - say so where the operator reads it. */}
      <p className="text-caption text-[var(--appearance-text-muted)]">
        {MANUAL_REVIEW_REASON_DERIVED_NOTE}
      </p>

      <p className="text-caption text-[var(--appearance-text-muted)]">{reviewNote(item)}</p>

      <Button type="button" variant="primary" size="sm" onClick={onOpenRecord}>
        <span>{'View full details and photos'}</span>
      </Button>

      {/* The RECORD: how the row was routed and whose report it is. Every line is a
          field the dashboard read carried, including the two the old card printed
          only inside an expandable box. */}
      <div className="space-y-2 border-t border-[var(--appearance-border)] pt-3">
        <p className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
          {'Record'}
        </p>
        <dl className="r4m-admin-case-detail">
          <dt>{'Hub'}</dt>
          <dd>{reviewAssignedHub(item, agentNameById)}</dd>

          <dt>{'Method'}</dt>
          <dd>{reviewAssignmentMethod(item)}</dd>

          {/* GEO-E1 - the routing-evidence tier the server derives. It never implies
              verified geography, so it prints as the raw tier. */}
          <dt>{'Evidence'}</dt>
          <dd>{reviewEvidenceConfidence(item)}</dd>

          <dt>{'Finder'}</dt>
          <dd className="font-mono break-all">{finderPhone ?? 'Finder not recorded'}</dd>

          <dt>{'Reputation'}</dt>
          <dd>{reviewFinderReputationText(item)}</dd>
        </dl>

        {/* The drawing's "poorly rated HUB" is this console's finder reputation
            block: the row is here because the finder's reports keep being rejected.
            The control is drawn only where there is a block AND a number to clear,
            because the endpoint is keyed by the finder's phone number. */}
        {reviewHasReputationBlock(item) && finderPhone !== null && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canAct}
            onClick={() => onClearReputation(finderPhone)}
          >
            <span>{'Clear reputation block'}</span>
          </Button>
        )}
      </div>

      {/* The drawing's three row controls. The first two open the record page: the
          assignment reason, its inline refusal and the eligibility projection live
          there, and neither may be bypassed from a panel. */}
      <div className="flex flex-wrap gap-2 border-t border-[var(--appearance-border)] pt-3">
        <Button type="button" variant="primary" size="sm" onClick={onOpenRecord}>
          <span>{'Reassign agent'}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canAct || hubId === null}
          onClick={onOpenRecord}
        >
          <span>{'Remove assigned agent'}</span>
        </Button>
        <Button
          type="button"
          variant="danger"
          size="sm"
          disabled={!canAct}
          onClick={() => {
            if (itemId !== null) onRejectSpam(itemId);
          }}
        >
          <span>{'Reject as spam'}</span>
        </Button>
      </div>
    </section>
  );
}
