// STEP 7 (GROUP H - item 5, Payout Integrity) - the drawn filter card for the
// hub board.
//
// It is the same shared card the Claims, Ledger and Disputes slices introduced
// (`shared/AdminFilterBar.tsx`): search field, a row of quick-filter chips and the
// "here is what matched" line. Nothing here issues a request.
//
// WHAT IS DIFFERENT FROM CLAIMS, AND WHY. The claims filters are server parameters
// on a paged list endpoint. Payout integrity has no list endpoint at all: the hub
// rows and their launch-policy verdicts arrive inside the bulk dashboard snapshot,
// and the two other queues on this board (payout reconciliation, destination
// changes) are separate guarded reads behind their own panels. The card therefore
// narrows the hubs ALREADY LOADED and says so, in the copy under the search box,
// instead of pretending to query a payout-integrity table.
//
// Two drawn controls are deliberately absent:
//   - "Period": a hub row carries no timestamp of its own, so a date range here
//     could only filter something this table does not show;
//   - "Export CSV": there is no export endpoint, so it could not do what it says.
import React from 'react';
import { X } from 'lucide-react';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import AdminFilterBar, { type AdminFilterChip } from '../shared/AdminFilterBar';
import {
  PAYOUT_INTEGRITY_QUICK_FILTERS,
  hasActivePayoutIntegrityFilters,
  payoutIntegrityMatchText,
  type PayoutIntegrityFilterState,
} from './payoutIntegrityBoard';
import type { PayoutIntegritySourceState } from './payoutIntegrityPresentation';

export default function PayoutIntegrityFilters({
  value,
  onChange,
  onReset,
  shown,
  loaded,
  source,
}: {
  value: PayoutIntegrityFilterState;
  onChange: (next: PayoutIntegrityFilterState) => void;
  onReset: () => void;
  /** Hubs that survive the current filters. */
  shown: number;
  /** Hubs the dashboard read returned. */
  loaded: number;
  /** Whether that read carried a readable hub list. */
  source: PayoutIntegritySourceState;
}) {
  const set = (patch: Partial<PayoutIntegrityFilterState>) => onChange({ ...value, ...patch });
  const active = hasActivePayoutIntegrityFilters(value);
  const chips: AdminFilterChip[] = PAYOUT_INTEGRITY_QUICK_FILTERS.map((quick) => ({
    key: quick.key,
    label: quick.label,
    active: value.verdict === quick.verdict,
    onSelect: () => set({ verdict: quick.verdict }),
  }));

  return (
    <AdminFilterBar
      chips={chips}
      chipsLabel={'Quick payout-integrity filters'}
      search={
        <>
          <Input
            type="search"
            label={'Search hubs'}
            placeholder={'Hub name, hub reference or masked destination'}
            value={value.search}
            autoComplete="off"
            onChange={(e) => set({ search: e.target.value })}
          />
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {'Filtering runs over the hubs this dashboard read already loaded — it issues no request, and it does not change which hubs exist.'}
          </p>
        </>
      }
      note={
        <p className="text-caption text-brand-muted-text" aria-live="polite">
          {payoutIntegrityMatchText(shown, loaded, source)}
        </p>
      }
    >
      <div className="flex items-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          disabled={!active}
          aria-label={'Clear all payout-integrity filters'}
        >
          <X size={14} aria-hidden="true" />
          {'Clear filters'}
        </Button>
      </div>
    </AdminFilterBar>
  );
}
