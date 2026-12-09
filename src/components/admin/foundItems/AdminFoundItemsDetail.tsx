// STEP 9 (GROUP H - item 8, Found Items) - THE DRAWN ITEM PANEL.
//
// The drawing's `<aside className="slide">` (reference/jsx/AdminOps--found-items.tsx)
// carries the selected item: its reference and item name, a status pill, six field
// pairs (Reference / Item / Category / Agent station / Reported / Status), a note
// about who may see the photograph, a `View full details and photos` button, a
// HISTORY block and the five row controls (`Edit details`, `Flag suspected stolen`,
// `Place legal hold`, `Remove listing`, `Archive`). The live console had no panel
// at all: every card carried all of that inline.
//
// WHAT IS THE DRAWING'S, AND WHAT THE LIVE CONSOLE ADDS
//   Drawn: the reference, the item name, the status chip, the six field pairs, the
//   note, the details button and the row controls.
//   Live-only, kept because dropping it would hide a fact or a guard:
//     * the `Flagged` pill - a row under review is the state the drawing itself
//       prints in this column, and its Status token is not where this console
//       stores it;
//     * `Restore` for an archived row and `Clear hold` for a held one: the drawing's
//       five examples never show those two states, but a row can be in them.
//
// THE `HISTORY` BLOCK IS NOT REPRODUCIBLE
//   The drawing prints one timeline entry ("Status: At agent station - Today"). No
//   endpoint returns a found-item status history: the dashboard row carries
//   `created_at`, `archived_at` and `withdrawn_at`, and nothing else. A timeline
//   synthesised from those would be an invented audit trail, so the panel prints
//   the timestamps it actually holds under `RECORD` instead. Recorded in
//   docs/drawing-corrections.md.
//
// NO SECOND DECISION PATH
//   Every control here calls the handler the console already owns, which keeps the
//   confirmation dialog, the mandatory reason, the permission gate, the
//   re-authentication where it applies and the audit entry on the path they already
//   use. This file adds no request and no state: opening an item issues nothing.
//
// THE CONTROLS ARE THE FULL RECORD'S, NOT A WIDER SET
//   `foundItemActionGuards` restates the enablement rules the full record below the
//   board already applies, so the panel cannot offer a transition the record (or
//   the server) would refuse. `busy` is the caller's "an action on this item is in
//   flight" - while it is true every control waits, exactly as the record's own
//   controls do.
import React from 'react';
import { X } from 'lucide-react';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import { ICON_SIZE } from '../../ui/iconSize';
import {
  foundItemActionGuards,
  foundItemAgentStation,
  foundItemCategoryLabel,
  foundItemFlagged,
  foundItemName,
  foundItemNote,
  foundItemReference,
  foundItemReportedDate,
  foundItemStatusLabel,
  foundItemStatusVariant,
} from './foundItemsBoard';

/** Shared by the row button (`aria-controls`) and this panel's `id`. */
export const ADMIN_FOUND_ITEM_DETAIL_ID = 'admin-found-item-detail';

export default function AdminFoundItemsDetail({
  item,
  busy = false,
  categoryNameById = {},
  agentNameById = {},
  onClose,
  onOpenDetails,
  onEdit,
  onFlagStolen,
  onLegalHold,
  onClearHold,
  onWithdraw,
  onArchive,
  onRestore,
}: {
  /** The selected item, or null when nothing is open (the drawn dashed panel). */
  item: unknown | null;
  /** True while an administrator action on this item is in flight. */
  busy?: boolean;
  /** Loaded categories: id -> English name. */
  categoryNameById?: Record<string, string>;
  /** Loaded hubs: id -> business name. */
  agentNameById?: Record<string, string>;
  /** Dismisses the panel. A panel that cannot be shut is a trap. */
  onClose: () => void;
  /** Opens the item's full record and photographs below the board. */
  onOpenDetails: () => void;
  /** Opens the editable review flow (the console's own `startReview` path). */
  onEdit: (itemId: string) => void;
  onFlagStolen: (itemId: string) => void;
  onLegalHold: (itemId: string) => void;
  onClearHold: (itemId: string) => void;
  onWithdraw: (itemId: string) => void;
  onArchive: (itemId: string) => void;
  onRestore: (itemId: string) => void;
}) {
  if (item === null) {
    return (
      <section
        id={ADMIN_FOUND_ITEM_DETAIL_ID}
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Found item panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Select an item to read its category, the hub holding it and its status, and to act on it. Opening an item reads the row already on this page — it issues no request and changes nothing.'}
        </p>
      </section>
    );
  }

  const record = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const itemId = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : null;
  const guards = foundItemActionGuards(item);
  const canAct = itemId !== null && !busy;
  const archivedOn = recordedDate(record.archived_at);
  const withdrawnOn = recordedDate(record.withdrawn_at);
  const titleId = 'r4m-admin-found-item-title';

  return (
    <section id={ADMIN_FOUND_ITEM_DETAIL_ID} className="r4m-admin-case-aside" aria-labelledby={titleId}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {foundItemReference(item)}
          </p>
          <h3
            id={titleId}
            className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)] break-words"
          >
            {foundItemName(item)}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={'Close the found item panel'}
          className="p-1.5 -m-1.5 shrink-0 cursor-pointer rounded-small text-[var(--appearance-text-muted)] transition-colors hover:text-[var(--appearance-text-primary)]"
        >
          <X size={ICON_SIZE.emphasis} aria-hidden={true} />
        </button>
      </div>

      {/* The status pill wraps: "Awaiting drop-off" is two words in a 300px panel. */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={foundItemStatusVariant(item)} style={{ whiteSpace: 'normal' }}>
          {foundItemStatusLabel(item)}
        </Badge>
        {foundItemFlagged(item) && (
          <Badge variant="danger" style={{ whiteSpace: 'normal' }}>
            {'Flagged for review'}
          </Badge>
        )}
      </div>

      <dl className="r4m-admin-case-detail">
        <dt>{'Reference'}</dt>
        <dd className="font-mono break-all">{foundItemReference(item)}</dd>
        <dt>{'Item'}</dt>
        <dd>{foundItemName(item)}</dd>
        <dt>{'Category'}</dt>
        <dd>{foundItemCategoryLabel(item, categoryNameById)}</dd>
        <dt>{'Agent station'}</dt>
        <dd>{foundItemAgentStation(item, agentNameById)}</dd>
        <dt>{'Reported'}</dt>
        <dd>{foundItemReportedDate(item)}</dd>
        <dt>{'Status'}</dt>
        <dd>{foundItemStatusLabel(item)}</dd>
      </dl>

      <p className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-3 py-2 text-caption font-bold text-[var(--appearance-text-primary)]">
        {foundItemNote(item)}
      </p>

      <Button type="button" variant="primary" size="sm" onClick={onOpenDetails}>
        {'View full details and photos'}
      </Button>

      {/* The drawing's HISTORY block cannot be reproduced (see the header note):
          these are the lifecycle timestamps the dashboard row actually carries. */}
      <div className="border-t border-[var(--appearance-border)] pt-2 space-y-1">
        <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
          {'Record'}
        </span>
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {foundItemFlagged(item) ? 'Flagged for review' : 'No review flag recorded'}
        </p>
        {archivedOn && (
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {`Archived ${archivedOn}`}
          </p>
        )}
        {withdrawnOn && (
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {`Public listing withdrawn ${withdrawnOn}`}
          </p>
        )}
      </div>

      {/* The drawn row controls, in the drawing's order. Each one is the
          console's existing handler and the console's existing guard. */}
      <div className="flex flex-wrap gap-2 border-t border-[var(--appearance-border)] pt-3">
        <Button
          variant="primary"
          size="sm"
          disabled={!canAct || !guards.canEdit}
          onClick={() => itemId && onEdit(itemId)}
        >
          {'Edit details'}
        </Button>

        {guards.canClearHold ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={!canAct}
            onClick={() => itemId && onClearHold(itemId)}
          >
            {'Clear hold'}
          </Button>
        ) : (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={!canAct || !guards.canFlagStolen}
              onClick={() => itemId && onFlagStolen(itemId)}
            >
              {'Flag suspected stolen'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!canAct || !guards.canPlaceLegalHold}
              onClick={() => itemId && onLegalHold(itemId)}
            >
              {'Place legal hold'}
            </Button>
          </>
        )}

        <Button
          variant="danger"
          size="sm"
          disabled={!canAct || !guards.canWithdraw}
          onClick={() => itemId && onWithdraw(itemId)}
        >
          {'Remove listing'}
        </Button>

        {guards.canRestore ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={!canAct}
            onClick={() => itemId && onRestore(itemId)}
          >
            {'Restore'}
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            disabled={!canAct || !guards.canArchive}
            onClick={() => itemId && onArchive(itemId)}
          >
            {'Archive'}
          </Button>
        )}
      </div>
    </section>
  );
}

/** A stored timestamp as a short local date, or null when it is not one. */
function recordedDate(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString();
}

