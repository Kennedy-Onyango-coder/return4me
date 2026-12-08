// STEP 6 (GROUP H - item 4, Disputes & Refunds) - the drawn KPI strip above the
// case board.
//
// The figures come from `disputeQueueTiles` (./disputeCases.ts), which counts the
// cases this dashboard read already returned and, for the refund tile, only
// prints a figure once the refund-reconciliation read has actually succeeded.
// Nothing here computes, sums or infers a number, and no tile is pressable: a
// tile that looked like a control but did nothing would be a control the console
// does not have.
import React from 'react';
import AdminKpiStrip from '../shared/AdminKpiStrip';
import { disputeQueueTiles, type DisputeCase } from './disputeCases';

export default function DisputesSummary({
  cases,
  refundsToReconcile,
}: {
  /** `dashboardData.disputes`, already normalised by `toDisputeCases`. */
  cases: readonly DisputeCase[];
  /** Loaded refund-reconciliation rows, or null when that read has not succeeded. */
  refundsToReconcile: number | null;
}) {
  return (
    <AdminKpiStrip
      label={'Dispute queue summary'}
      items={disputeQueueTiles(cases, refundsToReconcile)}
    />
  );
}
