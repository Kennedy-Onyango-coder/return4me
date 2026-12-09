// STEP 15 (GROUP H - item 14, Payment Strikes) - THE DRAWN RECORD PANEL.
//
// The drawing's `<aside>` (reference/jsx/AdminOps--payment-strikes.tsx) carries the
// selected person: a small id line (`USR-3311`), the masked phone as the title, a
// state pill, FIVE field pairs (User phone number / Active strikes / Status limit /
// Blocked from claims / Last strike), the risk note (`Cannot start new claims until
// strikes are cleared.`), a `HISTORY` block and ONE action (`Clear strikes`). The
// live console had no panel at all: every row printed the same four columns and the
// clear lived inside the row.
//
// WHAT IS THE DRAWING'S, AND WHAT THE LIVE CONSOLE ADDS
//   Drawn: the id line, the title, the state pill, the five field pairs, the note
//   and the clear action.
//   Live-only, kept because dropping it would hide a fact the old table showed:
//     * the WHOLE phone number. The drawn table and title are masked (`0733 ••• 551`)
//       and the old console printed the number in full. Clearing a strike is an
//       action against one customer, so the number the server keys on is printed
//       here and not only inside the confirmation dialog;
//     * the raw aggregate count, and the legacy count it was frozen from. The old
//       table showed the aggregate as if it were the shipped figure; the board now
//       decides the restriction from `active_strike_count` (what the claims gate
//       reads), so the aggregate would otherwise have vanished entirely.
//
// WHAT THIS COMPONENT CANNOT DO
//   It holds no state, issues no request and reaches no endpoint. Every action is a
//   callback the caller supplies; the panel only decides what to SAY about the row.
import React from 'react';
import { X } from 'lucide-react';
import Badge, { type BadgeVariant } from '../../ui/Badge';
import Button from '../../ui/Button';
import { ICON_SIZE } from '../../ui/iconSize';
import {
  STRIKE_ACTIVE_WINDOW_DAYS,
  STRIKE_EMPTY_VALUE,
  STRIKE_LIMIT,
  STRIKE_NO_HISTORY_NOTE,
  strikeActiveCount,
  strikeClearedLabel,
  strikeConsequenceNote,
  strikeFullPhone,
  strikeMaskedPhone,
  strikeRawCount,
  strikeState,
  strikeStateLabel,
  strikeTimestampText,
  type AdminPaymentStrikeRow,
  type StrikeState,
} from './strikesBoard';

/** Shared by the row button (`aria-controls`) and this panel's `id`. */
export const ADMIN_STRIKE_DETAIL_ID = 'admin-payment-strike-detail';

const TONE_TO_VARIANT: Record<StrikeState, BadgeVariant> = {
  blocked: 'danger',
  'near-limit': 'warning',
  clear: 'neutral',
  unknown: 'info',
};

export interface AdminPaymentStrikeDetailProps {
  /** The selected row, or null when nothing is open (the drawn dashed panel). */
  row: AdminPaymentStrikeRow | null;
  /** True while any console action is in flight. */
  saving?: boolean;
  /** Dismisses the panel. A panel that cannot be shut is a trap. */
  onClose: () => void;
  /** Asks the caller to open its guarded clear confirmation for this row. */
  onClear: (row: AdminPaymentStrikeRow) => void;
}

export default function AdminPaymentStrikeDetail({
  row,
  saving = false,
  onClose,
  onClear,
}: AdminPaymentStrikeDetailProps) {
  if (row === null) {
    return (
      <section
        id={ADMIN_STRIKE_DETAIL_ID}
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Payment strike detail panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Select a person to read their strike record. Opening a row reads the record already on this page - it issues no request and changes nothing.'}
        </p>
      </section>
    );
  }

  const titleId = 'r4m-admin-strike-title';
  const state = strikeState(row);
  const note = strikeConsequenceNote(row);
  const active = strikeActiveCount(row);
  const raw = strikeRawCount(row);
  const legacy = row.legacy_strike_count;
  const masked = strikeMaskedPhone(row);

  return (
    <section
      id={ADMIN_STRIKE_DETAIL_ID}
      className="r4m-admin-case-aside"
      aria-labelledby={titleId}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {/* The drawing prints a `USR-` id here. No admin endpoint returns a user id
              for a strike row - the record IS the phone key - so the line states the
              stored phone rather than inventing an identifier. */}
          <p className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {strikeFullPhone(row)}
          </p>
          <h3
            id={titleId}
            className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)] break-words tabular-nums"
          >
            {masked}
          </h3>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Badge variant={TONE_TO_VARIANT[state]} style={{ whiteSpace: 'normal' }}>
            {strikeStateLabel(row)}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label={'Close the payment strike detail panel'}
            className="px-2"
          >
            <X size={ICON_SIZE.ui} aria-hidden={true} />
          </Button>
        </div>
      </div>

      {/* The drawing's five field pairs, in its order. Missing values print the
          console's words, never a blank line. */}
      <dl className="r4m-admin-case-detail">
        <dt>{'User phone number'}</dt>
        <dd className="font-mono break-all">{strikeFullPhone(row)}</dd>

        <dt>{'Active strikes'}</dt>
        <dd className="tabular-nums">{active === null ? STRIKE_EMPTY_VALUE : String(active)}</dd>

        <dt>{'Status limit'}</dt>
        <dd className="tabular-nums">{String(STRIKE_LIMIT)}</dd>

        <dt>{'Blocked from claims'}</dt>
        <dd>{strikeStateLabel(row)}</dd>

        <dt>{'Last strike'}</dt>
        <dd className="tabular-nums">{strikeTimestampText(row)}</dd>
      </dl>

      {note ? (
        <p className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-3 py-2 text-caption text-[var(--appearance-text-secondary)]">
          {note}
        </p>
      ) : null}

      {/* The drawing's HISTORY block has no endpoint behind it, so this is what the
          row actually carries - and it is the only place the RAW aggregate count and
          the frozen legacy count stay visible. */}
      <div className="space-y-2 border-t border-[var(--appearance-border)] pt-3">
        <p className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
          {'Record'}
        </p>
        <dl className="r4m-admin-case-detail">
          <dt>{'Raw strike count'}</dt>
          <dd className="tabular-nums">{raw === null ? STRIKE_EMPTY_VALUE : String(raw)}</dd>

          <dt>{'Before the window'}</dt>
          <dd className="tabular-nums">
            {legacy === null || legacy === undefined ? STRIKE_EMPTY_VALUE : String(legacy)}
          </dd>

          <dt>{'Cleared by admin'}</dt>
          <dd>{strikeClearedLabel(row)}</dd>

          <dt>{'Active window'}</dt>
          <dd className="tabular-nums">{`${STRIKE_ACTIVE_WINDOW_DAYS} days`}</dd>
        </dl>
        <p className="text-caption text-[var(--appearance-text-muted)]">{STRIKE_NO_HISTORY_NOTE}</p>
      </div>

      {/* The drawn action. It runs the console's EXISTING guarded clear (confirmation
          modal, audited POST, list reload) - the panel only asks for it. */}
      <div className="flex flex-wrap gap-2 border-t border-[var(--appearance-border)] pt-3">
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={saving}
          aria-label={`Clear the strikes for ${masked}`}
          onClick={() => onClear(row)}
        >
          {'Clear strikes'}
        </Button>
      </div>
    </section>
  );
}
