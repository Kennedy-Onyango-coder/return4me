// Shared claim-status vocabulary.
//
// Single source of truth for how a claim status is presented to a HUMAN in the
// Return4me UI. Previously this map lived privately inside OwnerView.tsx, which
// meant any second surface showing claim status (now: the customer dashboard)
// would either duplicate it or drift from it — and it was missing two real,
// owner-reachable statuses entirely (`pending_settlement`, `releasing`), so
// those fell through to a raw snake_case token shown to the customer.
//
// Every value in the database's claims_status_check constraint
// (sql/schema.sql, src/db/schema.ts, and the runtime DDL in src/db/index.ts)
// must have an entry here. `CLAIM_STATUS_VALUES` below is that list, so a test
// can assert coverage mechanically rather than by eyeballing.

export type ClaimStatusBadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'code';

export interface ClaimStatusDisplay {
  label: string;
  /** Tailwind classes for the pre-existing badge rendering in OwnerView. */
  className: string;
  /** Semantic variant for the shared <Badge> primitive (ui/Badge.tsx). */
  variant: ClaimStatusBadgeVariant;
  /** Customer-safe explanation of the current lifecycle stage. */
  description: string;
}

// The canonical status list lives in src/config/claimStatuses.ts so the
// backend can import the same vocabulary without pulling in a component-layer
// module. Re-exported here so UI code has one import site.
export { CLAIM_STATUS_VALUES } from '../config/claimStatuses';

type StatusEntry = { en: string; className: string; variant: ClaimStatusBadgeVariant; description: string };

const CLAIM_STATUS_MAP: Record<string, StatusEntry> = {
  pending_verification: { en: 'Pending Verification', className: 'bg-amber-100 text-amber-800', variant: 'warning', description: 'Your claim is being checked before it can move to the next stage.' },
  awaiting_agent_confirmation: { en: 'Awaiting Agent Confirmation', className: 'bg-amber-100 text-amber-800', variant: 'warning', description: 'Visit the assigned agent station so the agent can verify the item with you.' },
  pending_payment: { en: 'Payment Pending', className: 'bg-amber-100 text-amber-800', variant: 'warning', description: 'Complete the payment within the displayed payment window to continue.' },
  payment_window_expired: { en: 'Claim Window Expired', className: 'bg-red-100 text-red-800', variant: 'danger', description: 'The reservation or payment window expired. This claim is closed and no longer reserves the item.' },
  escrow_held: { en: 'Payment Confirmed', className: 'bg-emerald-100 text-emerald-800', variant: 'success', description: 'Your payment is confirmed. Arrange the in-person handover with the assigned agent.' },
  // Handover is complete and payout rows are booked. The server records
  // automatic approval after the configured review deadline, then starts payout
  // only if the dispute, hold, ledger, recipient and wallet checks all pass.
  pending_settlement: { en: 'Awaiting Automatic Payout', className: 'bg-emerald-100 text-emerald-800', variant: 'success', description: 'Your handover is recorded. Return4me automatically approves and starts eligible payouts after the configured review period, provided no dispute or hold is active. The provider must confirm each transfer before the claim is marked complete.' },
  // The automatic executor has acquired the claim lock and is checking/submitting
  // the approved payout. Provider confirmation remains a separate fact.
  releasing: { en: 'Payout Processing', className: 'bg-emerald-100 text-emerald-800', variant: 'success', description: 'The payout is being processed. The provider must confirm each transfer before the claim is marked complete.' },
  released: { en: 'Item Collected', className: 'bg-emerald-100 text-emerald-800', variant: 'success', description: 'The item has been collected and this claim is complete.' },
  disputed: { en: 'Under Dispute Review', className: 'bg-orange-100 text-orange-800', variant: 'warning', description: 'This claim is under dispute review. Return4me will provide updates when available.' },
  rejected: { en: 'Claim Rejected', className: 'bg-red-100 text-red-800', variant: 'danger', description: 'This claim was rejected and will not proceed to handover.' },
  refunding: { en: 'Refund In Progress', className: 'bg-amber-100 text-amber-800', variant: 'warning', description: 'A refund is being processed. Allow time for the payment provider to complete it.' },
  refunded: { en: 'Refunded to M-Pesa', className: 'bg-sky-100 text-sky-800', variant: 'info', description: 'The refund has been recorded as returned to M-Pesa.' },
};

/**
 * Maps a claim status to a human-readable English label plus styling.
 *
 * The fallback is deliberately last-resort only: every value the database can
 * actually store is mapped above, so a customer should never see a raw token.
 * The raw value is retained in the fallback purely so an unexpected/legacy
 * status stays diagnosable rather than silently rendering as blank.
 */
export function getClaimStatusDisplay(status: string): ClaimStatusDisplay {
  const entry = CLAIM_STATUS_MAP[status];
  if (!entry) {
    return { label: status, className: 'bg-stone-100 text-stone-800', variant: 'neutral', description: 'The current claim status is not recognised. Refresh your claims to check again.' };
  }
  return {
    label: entry.en,
    className: entry.className,
    variant: entry.variant,
    description: entry.description,
  };
}

/**
 * PHASE 16.1 BATCH 4 — AGENT-SIDE CLAIM BADGE (neutral home).
 *
 * Moved here from components/AgentView.tsx so both AgentView and the
 * extracted components/agent/AgentHub.tsx can consume it WITHOUT a
 * reverse dependency (AgentHub -> AgentView). Batch 3 (F-4) semantics
 * preserved verbatim: two agent-actionable statuses keep agent-specific
 * wording; everything else delegates to the shared map above.
 */
export function agentClaimBadge(
  status: string | null | undefined
): { label: string; className: string } {
  if (status === 'awaiting_agent_confirmation') {
    return {
      label: 'Awaiting Verification',
      className: 'bg-amber-100 text-amber-800 animate-pulse',
    };
  }
  if (status === 'escrow_held') {
    return {
      label: 'Escrow Held (Ready)',
      className: 'bg-emerald-100 text-emerald-800',
    };
  }
  // PHASE 16.1 BATCH 4B-1 (B2) — HONEST "NO CLAIM DATA" FALLBACK.
  //
  // This branch is reached whenever an item arrives with no `associatedClaim`
  // at all. "No Claim Yet" ASSERTED an absence the client cannot establish:
  // GET /api/agents/queue attaches `associatedClaim` only for five statuses
  // (escrow_held, released, disputed, awaiting_agent_confirmation,
  // pending_payment), so an absent claim means EITHER that no claim exists OR
  // that one exists in a status the agent queue deliberately withholds
  // (e.g. pending_verification, payment_window_expired, rejected, refunded).
  // The wording below is true in both cases: it reports what the agent's own
  // queue sent, and asserts nothing about a claim it cannot see. It also stays
  // inside the `neutral` family, so it never reads as a payment claim.
  if (!status) {
    return {
      label: 'No Claim Information',
      className: 'bg-stone-100 text-stone-800',
    };
  }
  const shared = getClaimStatusDisplay(status);
  return { label: shared.label, className: shared.className };
}
