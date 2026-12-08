// STEP 5 (GROUP H - item 3, Ledger) - the drawn KPI strip.
//
// Every AdminOps board opens with the same four-up metric strip above its filter
// card: a row of small tiles, each one uppercase label plus one figure. See
// design/return4me-design-handoff/reference/jsx/AdminOps--ledger.tsx (`div.kp`).
//
// Like the rest of the shared trio, this component owns GEOMETRY ONLY. It holds
// no figure of its own: the caller passes the label and the value, and both must
// already come from a server payload or from a module that classifies one
// (e.g. `settlementQueueStates.ts`). Nothing here computes, sums or infers a
// number, and nothing here is a link or a button - a tile that looked pressable
// but did nothing would be a control the console does not have.
//
// The tone is a semantic role, not a raw palette class, so a tile can never
// hard-code a colour that the dark appearance would not resolve.
import React from 'react';

export interface AdminKpiItem {
  /** Stable key - the metric this tile states. */
  key: string;
  /** Small uppercase caption, e.g. "Pending settlements". */
  label: string;
  /** The figure, already formatted by the caller (a count, an em dash, a money string). */
  value: string;
  /** Optional line under the value saying what the figure counts. */
  hint?: string;
  /** Semantic emphasis only: `attention` draws the eye, `risk` marks a problem. */
  tone?: 'neutral' | 'attention' | 'risk';
}

export interface AdminKpiStripProps {
  /** Accessible name for the strip as a group. */
  label: string;
  items: readonly AdminKpiItem[];
}

export default function AdminKpiStrip({ label, items }: AdminKpiStripProps) {
  return (
    <div className="r4m-admin-kpi-strip" role="group" aria-label={label}>
      {items.map((item) => (
        <div
          key={item.key}
          className={`r4m-admin-kpi r4m-admin-kpi--${item.tone ?? 'neutral'}`}
        >
          <span className="r4m-admin-kpi__label">{item.label}</span>
          <strong className="r4m-admin-kpi__value">{item.value}</strong>
          {item.hint ? <span className="r4m-admin-kpi__hint">{item.hint}</span> : null}
        </div>
      ))}
    </div>
  );
}
