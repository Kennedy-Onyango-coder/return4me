// STEP 10 (GROUP H - item 9, Stranded Items) - THE DRAWN STRANDED PANEL.
//
// The drawing's `<aside className="slide">` (reference/jsx/AdminOps--stranded.tsx)
// carries the selected item: its reference and item name, a verdict pill, six field
// pairs (Reference / Item / Hub holding it / Administrative unit / Assigned /
// Custody), one sentence under them, a `HISTORY` block and ONE action -
// `Return to queue`. The live console had no panel: every row carried its own
// `Release` button, and the custody sentence was mixed into the same cell.
//
// WHAT IS THE DRAWING'S, AND WHAT IT CANNOT HAVE
//   Drawn: the reference line, the headline, the verdict chip, six field pairs, the
//   sentence, the block at the bottom and the single action.
//   Not reproducible: the item NAME (the DTO has no such field - the drawn
//   `Reference / Item` pair is one pair here and the row's STATUS takes the headline
//   slot) and the `HISTORY` timeline (no endpoint returns a stranded-item history,
//   so the block prints the facts the row DOES carry under `RECORD`).
//
// NO SECOND DECISION PATH
//   `Return to queue` calls the section's own `handleRequestRelease`, which keeps
//   the reason-required confirmation, the audited POST /api/admin/items/:id/unassign,
//   the permission gate and the re-read after any attempt on the path they already
//   use. This file adds no request and no state: opening an item issues nothing.
//
// THE ACTION IS THE SERVER'S TO ENABLE
//   `canRelease` is the server's own `releasable` flag. When it is false the button
//   is DISABLED and points at the note that says why (`aria-describedby`) - the
//   drawn panel's single action never becomes a request the server refuses.
import React from 'react';
import { X } from 'lucide-react';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import { ICON_SIZE } from '../../ui/iconSize';
import type { StrandedQueueViewRow } from '../../../services/adminStrandedItemsApi';
import {
  strandedAdministrativeUnit,
  strandedAgeText,
  strandedAssignedText,
  strandedCounty,
  strandedCustodyLabel,
  strandedCustodyNote,
  strandedHubName,
  strandedHubRecordText,
  strandedHubStanding,
  strandedPanelNote,
  strandedReference,
  strandedReleaseVerdictText,
  strandedStatusLabel,
  strandedVerdictText,
  strandedVerdictVariant,
} from './strandedBoard';

/** Shared by every row button (`aria-controls`) and this panel's `id`. */
export const ADMIN_STRANDED_DETAIL_ID = 'admin-stranded-item-detail';

/** The note's id, so a disabled action can point at the reason it is disabled. */
const NOTE_ID = 'admin-stranded-item-note';

export default function AdminStrandedDetail({
  row,
  busy = false,
  classifiedAtLabel = '',
  onClose,
  onRelease,
}: {
  /** The selected row, or null when nothing is open (the drawn dashed panel). */
  row: StrandedQueueViewRow | null;
  /** True while the release request for this item is in flight. */
  busy?: boolean;
  /** When the server classified this queue, in the server's own formatted words. */
  classifiedAtLabel?: string;
  /** Dismisses the panel. A panel that cannot be shut is a trap. */
  onClose: () => void;
  /** Asks the section to confirm and perform the ONE release. */
  onRelease: (row: StrandedQueueViewRow) => void;
}) {
  if (row === null) {
    return (
      <section
        id={ADMIN_STRANDED_DETAIL_ID}
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Stranded item panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Select an item to read the hub holding it, its custody and whether it can be returned to the queue, and to act on it. Opening an item reads the row already on this page \u2014 it issues no request and changes nothing.'}
        </p>
      </section>
    );
  }

  const canAct = row.canRelease && !busy;
  const titleId = 'r4m-admin-stranded-title';
  const custodyNote = strandedCustodyNote(row);

  return (
    <section
      id={ADMIN_STRANDED_DETAIL_ID}
      className="r4m-admin-case-aside"
      aria-labelledby={titleId}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {strandedReference(row)}
          </p>
          <h3
            id={titleId}
            className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)] break-words"
          >
            {strandedStatusLabel(row)}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={'Close the stranded item panel'}
          className="p-1.5 -m-1.5 shrink-0 cursor-pointer rounded-small text-[var(--appearance-text-muted)] transition-colors hover:text-[var(--appearance-text-primary)]"
        >
          <X size={ICON_SIZE.emphasis} aria-hidden={true} />
        </button>
      </div>

      {/* The drawn verdict pill. It wraps: "Needs a human custody decision" is two
          lines in a 300px panel. */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={strandedVerdictVariant(row)} style={{ whiteSpace: 'normal' }}>
          {strandedVerdictText(row)}
        </Badge>
      </div>

      <dl className="r4m-admin-case-detail">
        <dt>{'Reference'}</dt>
        <dd className="font-mono break-all">{strandedReference(row)}</dd>
        <dt>{'Hub holding it'}</dt>
        <dd>{`${strandedHubName(row)} (${strandedHubStanding(row)})`}</dd>
        <dt>{'Administrative unit'}</dt>
        <dd>{`${strandedAdministrativeUnit(row)} \u00b7 County ${strandedCounty(row)}`}</dd>
        <dt>{'Assigned'}</dt>
        <dd>{`${strandedAssignedText(row)} \u00b7 ${strandedAgeText(row)}`}</dd>
        <dt>{'Custody'}</dt>
        <dd>
          {strandedCustodyLabel(row)}
          {custodyNote && (
            <span className="mt-1 block text-caption font-normal text-[var(--appearance-text-muted)]">
              {custodyNote}
            </span>
          )}
        </dd>
        <dt>{'Review'}</dt>
        <dd>{strandedVerdictText(row)}</dd>
      </dl>

      {/* The drawn `div.bn` sentence, in the only words true of this row. */}
      <p
        id={NOTE_ID}
        className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-3 py-2 text-caption font-bold text-[var(--appearance-text-primary)]"
      >
        {strandedPanelNote(row)}
      </p>

      {/* The drawing's HISTORY block cannot be reproduced (see the header note):
          these are the facts the row the server returned actually carries. */}
      <div className="border-t border-[var(--appearance-border)] pt-2 space-y-1">
        <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
          {'Record'}
        </span>
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {strandedHubRecordText(row)}
        </p>
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {strandedReleaseVerdictText(row)}
        </p>
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {classifiedAtLabel
            ? `Queue classified ${classifiedAtLabel}.`
            : 'Queue classification time not recorded.'}
        </p>
      </div>

      {/* The drawn single action. It is the console's existing handler, and the
          server's own verdict decides whether it can be pressed. */}
      <div className="flex flex-wrap gap-2 border-t border-[var(--appearance-border)] pt-3">
        <Button
          variant="primary"
          size="sm"
          disabled={!canAct}
          aria-describedby={NOTE_ID}
          onClick={() => onRelease(row)}
        >
          {busy ? 'Returning to the queue\u2026' : 'Return to queue'}
        </Button>
      </div>
    </section>
  );
}

