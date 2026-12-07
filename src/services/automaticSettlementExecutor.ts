import { evaluateSettlementReadiness } from '../config/settlementReadiness';
import {
  SETTLEMENT_DISPUTE_WINDOW_LABEL,
  isAutomaticSettlementCandidate,
} from '../config/settlementPolicy';

type DueClaim = {
  id: string;
  item_id: string;
  status?: string | null;
  settle_at?: Date | string | null;
  settlement_approved_at?: Date | string | null;
  [key: string]: unknown;
};

type WalletRouting = { ok: boolean; code: string | null };

export interface AutomaticSettlementSweepPorts {
  getDueClaims(): Promise<DueClaim[]>;
  getItem(itemId: string): Promise<any | null>;
  getAgent(agentId: string): Promise<any | null>;
  getCategory(categoryId: string): Promise<any | null>;
  getLedgerEntriesForClaim(claimId: string): Promise<any[]>;
  getClaim(claimId: string): Promise<DueClaim | null>;
  getPayoutsPaused(): Promise<boolean>;
  getWalletRouting(): WalletRouting;
  isPayoutSimulationRequired(): boolean;
  isPayoutSimulationPermitted(): boolean;
  isDisbursementWalletConfigured(): boolean;
  approveSettlement(
    claimId: string,
    actor: string,
    reason: string,
  ): Promise<{ ok: boolean; alreadyApproved: boolean; code?: string; claim: DueClaim | null }>;
  attemptSettlementRelease(claimId: string): Promise<boolean>;
  logAudit(actor: string, action: string, details: string): Promise<void>;
  executeClaimSettlement(
    claimId: string,
    initiatedBy: string,
  ): Promise<{ success: boolean; reason_code?: string; message: string }>;
  getReleasingClaims(): Promise<Array<{ id: string }>>;
  logInfo(message: string): void;
  logWarn(message: string): void;
  logError(message: string, error: unknown): void;
}

/**
 * Execute one bounded settlement sweep. All side effects are explicit ports so
 * the real worker and its tests exercise the same orchestration. Provider calls
 * remain behind executeClaimSettlement, whose own final preflight is mandatory.
 */
export async function runAutomaticSettlementSweep(
  ports: AutomaticSettlementSweepPorts,
): Promise<void> {
  try {
    const due = await ports.getDueClaims();
    const approved: DueClaim[] = [];
    let autoApproved = 0;
    let approvalBlocked = 0;

    for (const claim of due) {
      let eligibleClaim: DueClaim | null = claim;
      if (eligibleClaim.settlement_approved_at == null) {
        // Automatic approval is not a shortcut around the payout preflight.
        // Run the same read-only checks used by the Admin readiness screen,
        // excluding only the approval that this transaction is about to create.
        const item = await ports.getItem(claim.item_id);
        const agent = item?.assigned_agent_id ? await ports.getAgent(item.assigned_agent_id) : null;
        const category = item?.category_id ? await ports.getCategory(item.category_id) : null;
        const ledgerRows = await ports.getLedgerEntriesForClaim(claim.id);
        const approvalPayoutRows = ledgerRows.filter(
          (row) => row.type === 'finder_payout' || row.type === 'agent_payout',
        );
        if (
          approvalPayoutRows.length !== 2 ||
          approvalPayoutRows.some(
            (row) => row.status !== 'pending' || row.payout_outcome !== 'not_submitted',
          )
        ) {
          approvalBlocked++;
          ports.logWarn(
            `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic approval requires exactly two untouched payout legs; provider or ledger reconciliation is required first.`,
          );
          continue;
        }

        const payoutsPaused = await ports.getPayoutsPaused();
        const routing = ports.getWalletRouting();
        const preApprovalReadiness = evaluateSettlementReadiness({
          claim,
          item: item ?? null,
          agent: agent ?? null,
          category: category ?? null,
          ledgerRows,
          payoutsPaused,
          simulation: {
            required: ports.isPayoutSimulationRequired(),
            permitted: ports.isPayoutSimulationPermitted(),
          },
          wallet: {
            disbursementConfigured: ports.isDisbursementWalletConfigured(),
            routingOk: routing.ok,
            routingCode: routing.code,
          },
          automaticApprovalPending: true,
          now: new Date(),
        });
        if (!preApprovalReadiness.ready) {
          approvalBlocked++;
          ports.logWarn(
            `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic approval held by preflight condition(s) [${preApprovalReadiness.blockers.join(', ')}]; no payout was initiated.`,
          );
          continue;
        }

        const approval = await ports.approveSettlement(
          claim.id,
          'SYSTEM_AUTO_REVIEW_WINDOW',
          `Automatic approval after the configured ${SETTLEMENT_DISPUTE_WINDOW_LABEL} handover review period elapsed and all local payout preflight checks passed.`,
        );
        if (!approval.ok && !approval.alreadyApproved) {
          approvalBlocked++;
          ports.logWarn(
            `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic approval was not recorded (${approval.code ?? 'unknown'}); no payout was initiated.`,
          );
          continue;
        }
        eligibleClaim = approval.claim ?? await ports.getClaim(claim.id);
        if (approval.ok) {
          autoApproved++;
          ports.logInfo(
            `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic approval recorded after the ${SETTLEMENT_DISPUTE_WINDOW_LABEL} review period.`,
          );
        }
      }

      if (eligibleClaim && isAutomaticSettlementCandidate(eligibleClaim, Date.now())) {
        approved.push(eligibleClaim);
      }
    }

    if (due.length > 0) {
      ports.logInfo(
        `[SETTLEMENT SWEEP] ${due.length} due claim(s): ${autoApproved} automatically approved, ${approved.length} eligible for payout initiation, ${approvalBlocked} approval(s) blocked.`,
      );
    }

    for (const claim of approved) {
      // A pause is an operational stop, not a reason to create more release
      // locks. Keep the durable approval and let the next unpaused sweep resume.
      if (await ports.getPayoutsPaused()) {
        ports.logWarn(`[SETTLEMENT SWEEP] Payouts are paused; claim ${claim.id} remains approved and queued.`);
        continue;
      }

      const payoutRows = (await ports.getLedgerEntriesForClaim(claim.id)).filter(
        (row) => row.type === 'finder_payout' || row.type === 'agent_payout',
      );
      if (
        payoutRows.length !== 2 ||
        payoutRows.some((row) => row.status !== 'pending' || row.payout_outcome !== 'not_submitted')
      ) {
        ports.logWarn(
          `[SETTLEMENT SWEEP] Claim ${claim.id} requires payout reconciliation; no automatic resubmission was attempted.`,
        );
        continue;
      }

      // Atomic status + durable approval + elapsed-deadline CAS. Only one server
      // instance can win, and a dispute/hold/status change makes the update miss.
      const won = await ports.attemptSettlementRelease(claim.id);
      if (!won) continue;
      await ports.logAudit(
        'SYSTEM',
        'CLAIM_SETTLEMENT_AUTO_INITIATION_STARTED',
        `Claim ${claim.id}: the configured ${SETTLEMENT_DISPUTE_WINDOW_LABEL} review window elapsed and automatic approval was present. The automatic payout executor acquired the release lock; provider submission and outcome are recorded separately.`,
      );
      const result = await ports.executeClaimSettlement(claim.id, 'SYSTEM');
      if (result.success) {
        ports.logInfo(
          `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic payout submission completed; ledger confirmation remains authoritative.`,
        );
      } else {
        ports.logWarn(
          `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic payout was not confirmed (${result.reason_code || 'internal_error'}). ${result.message}`,
        );
      }
    }

    const stranded = await ports.getReleasingClaims();
    if (stranded.length > 0) {
      ports.logWarn(
        `[SETTLEMENT SWEEP] ${stranded.length} claim(s) remain in 'releasing' and need reconciliation: ${stranded.map((claim) => claim.id).join(', ')}`,
      );
    }
  } catch (error) {
    ports.logError('Error in automatic settlement sweep:', error);
  }
}
