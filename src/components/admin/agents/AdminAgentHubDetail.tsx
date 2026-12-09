// STEP 8 (GROUP H - item 7, Agent Hub) - THE DRAWN HUB PANEL.
//
// The drawing's `<aside className="slide">` (reference/jsx/AdminOps--agent-hub.tsx)
// carries the selected hub: its reference and status, the business name, six
// field pairs (Business / Phone / Rating / Total earned / Flags / Status), a
// decision note, a `View full details and photos` button, a HISTORY block and
// the two decision controls (`Approve agent`, `Issue warning`). The live console
// had no panel at all - the row expanded in place.
//
// WHAT IS THE DRAWING'S, AND WHAT THE LIVE CONSOLE ADDS
//   Drawn: the reference, the status chip, the six field pairs, the decision
//   note, the details button and the decision controls.
//   Live-only, kept because dropping them would hide a money fact or a guard:
//     * the launch-policy payout verdict (`Verdict not readable by this console -
//       treat as not payable` / `Payable` / the refusal sentence) and what the
//       platform still owes the hub. This panel reads the SAME
//       `readPayoutIntegrityHubRow` mapper the Payout Integrity board uses, so
//       the console cannot hold two opinions about whether a hub can be paid;
//     * the payout target (the till / paybill on file), because a hub's money
//       facts belong together;
//     * `Suspend agent` / `Re-Activate agent`, which the drawing's pending-row
//       example does not need but an active or suspended hub does.
//
// THE `HISTORY` BLOCK IS NOT REPRODUCIBLE
//   The drawing prints one timeline entry ("Status: Pending approval - Today").
//   No endpoint returns an agent status history: the dashboard row carries
//   `created_at`, `last_warning_at` and `last_warning_reason`, and nothing else.
//   A timeline synthesised from those would be an invented audit trail, so the
//   panel prints the facts it actually holds under `RECORD` instead. Recorded in
//   docs/drawing-corrections.md.
//
// NO SECOND DECISION PATH
//   Every control here calls the handler the console already owns
//   (`handleApproveAgent`, `handleSuspendAgent`, `openAgentWarnDialog`), which
//   keeps the confirmation dialog, the permission gate, the re-authentication
//   where it applies, and the audit entry on the path they already use. This
//   file adds no request and no state: opening a hub issues nothing.
import React from 'react';
import { X } from 'lucide-react';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import { ICON_SIZE } from '../../ui/iconSize';
import { readPayoutIntegrityHubRow } from '../payouts/payoutIntegrityPresentation';
import {
  AGENT_HUB_NOT_RECORDED_TEXT,
  agentHubBusinessName,
  agentHubDecisionNote,
  agentHubFlagsText,
  agentHubPhone,
  agentHubRatingOf,
  agentHubReference,
  agentHubStatusLabel,
  agentHubStatusVariant,
  agentHubTotalEarned,
} from './agentHubBoard';

/** Shared by the row button (`aria-controls`) and this panel's `id`. */
export const ADMIN_AGENT_HUB_DETAIL_ID = 'admin-agent-hub-detail';

/** A stored timestamp as a short local date, or null when it is not one. */
function recordedDate(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString();
}

export default function AdminAgentHubDetail({
  agent,
  busy = false,
  onClose,
  onOpenDetails,
  onApprove,
  onSuspend,
  onWarn,
}: {
  /** The selected hub, or null when nothing is open (the drawn dashed panel). */
  agent: unknown | null;
  /** True while an administrator action is in flight - every control waits. */
  busy?: boolean;
  /** Dismisses the panel. A panel that cannot be shut is a trap. */
  onClose: () => void;
  /** Opens the hub's full details and verification photographs. */
  onOpenDetails: () => void;
  onApprove: (agentId: string) => void;
  onSuspend: (agentId: string) => void;
  onWarn: (agentId: string) => void;
}) {
  if (agent === null) {
    return (
      <section
        id={ADMIN_AGENT_HUB_DETAIL_ID}
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Agent hub panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Select a hub to read its status, rating, earnings and flags, and to act on it. Opening a hub reads the row already on this page — it issues no request and changes nothing.'}
        </p>
      </section>
    );
  }

  const record = (agent && typeof agent === 'object' ? agent : {}) as Record<string, unknown>;
  const agentId = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : null;
  const status = record.status;
  const rating = agentHubRatingOf(agent);
  const earned = agentHubTotalEarned(agent);
  const payoutVerdict = readPayoutIntegrityHubRow(agent);
  const registered = recordedDate(record.created_at);
  const lastWarning = recordedDate(record.last_warning_at);
  const lastWarningReason =
    typeof record.last_warning_reason === 'string' && record.last_warning_reason.trim()
      ? record.last_warning_reason.trim()
      : null;

  const titleId = 'r4m-admin-agent-hub-title';
  const canAct = agentId !== null && !busy;

  return (
    <section id={ADMIN_AGENT_HUB_DETAIL_ID} className="r4m-admin-case-aside" aria-labelledby={titleId}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {agentHubReference(agent)}
          </p>
          <h3
            id={titleId}
            className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)] break-words"
          >
            {agentHubBusinessName(agent)}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={'Close the agent hub panel'}
          className="p-1.5 -m-1.5 shrink-0 cursor-pointer rounded-small text-[var(--appearance-text-muted)] transition-colors hover:text-[var(--appearance-text-primary)]"
        >
          <X size={ICON_SIZE.emphasis} aria-hidden={true} />
        </button>
      </div>

      {/* The status pill wraps: "Pending approval" is two words in a 300px panel. */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={agentHubStatusVariant(status)} style={{ whiteSpace: 'normal' }}>
          {agentHubStatusLabel(status)}
        </Badge>
      </div>

      <dl className="r4m-admin-case-detail">
        <dt>{'Business'}</dt>
        <dd>{agentHubBusinessName(agent)}</dd>
        <dt>{'Phone'}</dt>
        <dd className="font-mono break-all">{agentHubPhone(agent)}</dd>
        <dt>{'Rating'}</dt>
        <dd>{rating.text}</dd>
        <dt>{'Total earned'}</dt>
        <dd>{earned.text}</dd>
        <dt>{'Flags'}</dt>
        <dd>{agentHubFlagsText(agent)}</dd>
        <dt>{'Status'}</dt>
        <dd>{agentHubStatusLabel(status)}</dd>
      </dl>

      {/* LIVE-ONLY (bucket b) - can this hub be paid as it stands, and what is
          still owed to it. Same mapper as the Payout Integrity board, so the two
          surfaces cannot disagree. The verdict label is a sentence, so the pill
          wraps (an inline style, because the shared Badge always carries
          `whitespace-nowrap` and no utility class outranks it). */}
      {payoutVerdict && (
        <div className="space-y-1.5">
          <Badge
            variant={
              payoutVerdict.eligible ? 'success' : payoutVerdict.verdictUnreadable ? 'neutral' : 'danger'
            }
            style={{ whiteSpace: 'normal' }}
          >
            {payoutVerdict.riskLabel}
          </Badge>
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {payoutVerdict.pendingEarningsReported
              ? `${payoutVerdict.pendingEarningsLabel} owed, not yet paid`
              : 'Owed total not recorded'}
          </p>
          <p className="text-caption font-mono text-[var(--appearance-text-muted)] break-all">
            {`Payout target: ${typeof record.mpesa_till_or_paybill === 'string' && record.mpesa_till_or_paybill.trim() ? record.mpesa_till_or_paybill.trim() : AGENT_HUB_NOT_RECORDED_TEXT}`}
          </p>
        </div>
      )}

      <p className="rounded-xl border border-[var(--appearance-warning)] bg-[var(--appearance-surface-muted)] px-3 py-2 text-caption font-bold text-[var(--appearance-text-primary)]">
        {agentHubDecisionNote(status)}
      </p>

      <Button type="button" variant="primary" size="sm" onClick={onOpenDetails}>
        {'View full details and photos'}
      </Button>

      {/* The drawing's HISTORY block cannot be reproduced (see the header note):
          these are the two timestamps the dashboard row actually carries. */}
      <div className="border-t border-[var(--appearance-border)] pt-2 space-y-1">
        <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
          {'Record'}
        </span>
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {registered ? `Registered ${registered}` : 'Registration date not recorded'}
        </p>
        {lastWarning && (
          <p className="text-caption text-[var(--appearance-danger)]">
            {`Last warning ${lastWarning}`}
            {lastWarningReason ? ` — ${lastWarningReason}` : ''}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-[var(--appearance-border)] pt-3">
        {status === 'pending' && (
          <Button
            variant="primary"
            size="sm"
            disabled={!canAct}
            onClick={() => agentId && onApprove(agentId)}
          >
            {'Approve agent'}
          </Button>
        )}
        {status === 'active' && (
          <Button
            variant="danger"
            size="sm"
            disabled={!canAct}
            onClick={() => agentId && onSuspend(agentId)}
          >
            {'Suspend agent'}
          </Button>
        )}
        {status === 'suspended' && (
          <Button
            variant="secondary"
            size="sm"
            disabled={!canAct}
            onClick={() => agentId && onApprove(agentId)}
          >
            {'Re-Activate agent'}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          disabled={!canAct}
          onClick={() => agentId && onWarn(agentId)}
        >
          {'Issue warning'}
        </Button>
      </div>
    </section>
  );
}


