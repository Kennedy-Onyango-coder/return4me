import type { FoundItem, ItemAgentAssignment } from '../db/database.ts';

export interface FinderTrackingClaimMilestone {
  status: string;
  created_at: string | null;
  agent_confirmed_at: string | null;
}

export interface FinderSafeTrackingView {
  item_reference: string;
  item_name: string;
  status_label: string;
  expires_at: string;
  milestones: Array<{
    key: 'report_received' | 'agent_assigned' | 'handover' | 'owner_claim' | 'resolution';
    label: string;
    completed: boolean;
    occurred_at: string | null;
  }>;
}

/**
 * Strict allow-list projection. Never add Finder/claimant contacts, location,
 * photos, OCR, security answers, internal notes, agent identities or raw status
 * values to this public bearer-link DTO.
 */
export function toFinderSafeTrackingView(
  item: FoundItem,
  assignments: ItemAgentAssignment[],
  claims: FinderTrackingClaimMilestone[],
): FinderSafeTrackingView {
  const firstAssignment = assignments.find((event) => event.new_agent_id !== null);
  const firstClaim = claims[0] ?? null;
  const releasedClaim = claims.find((claim) => claim.status === 'released') ?? null;
  const hasAgent = Boolean(item.assigned_agent_id) || Boolean(firstAssignment);
  const handedToAgent = item.status === 'at_agent' || item.status === 'claimed';
  const resolved = item.status === 'claimed' || Boolean(releasedClaim);

  let statusLabel = 'Under review';
  if (item.status === 'awaiting_dropoff') statusLabel = hasAgent ? 'Agent assigned — awaiting drop-off' : 'Finding an Agent';
  else if (item.status === 'at_agent') statusLabel = 'With an Agent';
  else if (item.status === 'claimed') statusLabel = 'Resolved';
  else if (item.status === 'expired' || item.status === 'rejected') statusLabel = 'Report closed';

  return {
    item_reference: item.id,
    item_name: item.item_name?.trim() || 'Found item',
    status_label: statusLabel,
    expires_at: item.finder_tracking_expires_at
      ? new Date(item.finder_tracking_expires_at).toISOString()
      : '',
    milestones: [
      {
        key: 'report_received',
        label: 'Report received',
        completed: true,
        occurred_at: item.created_at ? new Date(item.created_at).toISOString() : null,
      },
      {
        key: 'agent_assigned',
        label: 'Agent assigned',
        completed: hasAgent,
        occurred_at: firstAssignment?.created_at ? new Date(firstAssignment.created_at).toISOString() : null,
      },
      {
        key: 'handover',
        label: 'Item received by Agent',
        completed: handedToAgent,
        occurred_at: item.physically_verified_at ? new Date(item.physically_verified_at).toISOString() : null,
      },
      {
        key: 'owner_claim',
        label: 'Owner claim started',
        completed: Boolean(firstClaim),
        occurred_at: firstClaim?.created_at ? new Date(firstClaim.created_at).toISOString() : null,
      },
      {
        key: 'resolution',
        label: 'Item returned to owner',
        completed: resolved,
        occurred_at: releasedClaim?.agent_confirmed_at
          ? new Date(releasedClaim.agent_confirmed_at).toISOString()
          : null,
      },
    ],
  };
}
