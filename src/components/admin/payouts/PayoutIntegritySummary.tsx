// STEP 7 (GROUP H - item 5, Payout Integrity) - the drawn KPI strip above the
// hub board.
//
// The figures come from `payoutIntegrityQueueTiles` (./payoutIntegrityBoard.ts),
// which counts the hub rows this dashboard read already returned and prints the
// server's own unresolved-payout count through the shared read-out module. Nothing
// here computes, sums or infers a number, and no tile is pressable: a tile that
// looked like a control but did nothing would be a control the console does not
// have.
import React from 'react';
import AdminKpiStrip from '../shared/AdminKpiStrip';
import { payoutIntegrityQueueTiles } from './payoutIntegrityBoard';
import type {
  PayoutIntegritySourceState,
  PayoutIntegritySummary,
} from './payoutIntegrityPresentation';

export default function PayoutIntegritySummary({
  summary,
  source,
  unresolvedPayoutsCount,
}: {
  /** `summarizePayoutIntegrity(rows)` - counted from the table's own rows. */
  summary: PayoutIntegritySummary;
  /** Whether the dashboard payload carried a readable hub list at all. */
  source: PayoutIntegritySourceState;
  /** `dashboardData.stats.unresolvedPayoutsCount` - the server's own figure. */
  unresolvedPayoutsCount: unknown;
}) {
  return (
    <AdminKpiStrip
      label={'Payout integrity summary'}
      items={payoutIntegrityQueueTiles(summary, source, unresolvedPayoutsCount)}
    />
  );
}
