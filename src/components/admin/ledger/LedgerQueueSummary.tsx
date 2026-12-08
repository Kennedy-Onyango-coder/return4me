// STEP 5 (GROUP H - item 3, Ledger) - the drawn KPI strip above the ledger board.
//
// The drawing's four tiles are PENDING SETTLEMENTS, AUTO-PAYOUT DUE, NEEDS MANUAL
// RECOVERY and PLATFORM SHARE HELD. Three of those are counts the console can
// state truthfully right now, because `settlementQueueStates.ts` already
// classifies every settlement row from the published facts. The fourth is a MONEY
// total, and nothing in the payload states one: adding up `platformFee` in the
// browser to print "held" would manufacture a financial figure, which this slice
// may not do. It is replaced by the fourth count that classifier does publish
// ("payout activity recorded") and reported as not built.
//
// The wording of every hint is the classifier's own operator-facing label, so the
// strip can never drift into a second vocabulary for the same buckets.
import React from 'react';
import AdminKpiStrip, { type AdminKpiItem } from '../shared/AdminKpiStrip';
import {
  SETTLEMENT_QUEUE_STATE_LABELS,
  classifySettlementQueue,
} from '../dashboard/settlementQueueStates';

export default function LedgerQueueSummary({
  rows,
}: {
  /** `dashboardData.pendingSettlements`, exactly as the dashboard published it. */
  rows: unknown;
}) {
  const queue = classifySettlementQueue(rows);
  const hint = (label: string) => (queue.reported ? label : 'not reported by this server build');
  const figure = (count: number) => (queue.reported ? String(count) : '—');

  const items: AdminKpiItem[] = [
    {
      key: 'pending',
      label: 'Pending settlements',
      value: figure(queue.total),
      hint: hint('Rows in the settlement review or payout queue'),
      tone: 'attention',
    },
    {
      key: 'due',
      label: 'Automatic approval pending',
      value: figure(queue.counts.ready_now),
      hint: hint(SETTLEMENT_QUEUE_STATE_LABELS.ready_now),
    },
    {
      key: 'advancing',
      label: 'Payout activity recorded',
      value: figure(queue.counts.advancing),
      hint: hint(SETTLEMENT_QUEUE_STATE_LABELS.advancing),
    },
    {
      key: 'review',
      label: 'Need review',
      value: figure(queue.counts.undetermined),
      hint: hint(SETTLEMENT_QUEUE_STATE_LABELS.undetermined),
      tone: 'risk',
    },
  ];

  return <AdminKpiStrip label={'Settlement queue summary'} items={items} />;
}
