// STEP 6 (GROUP H - item 4, Disputes & Refunds) - the drawn filter card for the
// case board.
//
// It is the same shared card the Claims and Ledger slices introduced
// (`shared/AdminFilterBar.tsx`): search field, a row of quick-filter chips, the
// discrete select and the "here is what matched" line. Nothing new is added to
// the card and nothing here issues a request.
//
// WHAT IS DIFFERENT FROM CLAIMS, AND WHY. The claims filters are server
// parameters on a paged list endpoint. Disputes have no list endpoint at all:
// `dashboardData.disputes` arrives inside the bulk dashboard snapshot, and
// POST /api/admin/disputes/resolve is the only dispute endpoint there is. The
// card therefore narrows the cases ALREADY LOADED and says so, in the copy under
// the search box, instead of pretending to query the dispute table.
//
// The drawn "Export CSV" action is deliberately absent: there is no export
// endpoint, so it would be a control that could not do what it says.
import React from 'react';
import { X } from 'lucide-react';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import Select from '../../ui/Select';
import AdminFilterBar, { type AdminFilterChip } from '../shared/AdminFilterBar';
import {
  DISPUTE_PERIOD_OPTIONS,
  DISPUTE_QUICK_FILTERS,
  disputeMatchText,
  hasActiveDisputeFilters,
  type DisputeFilterState,
} from './disputeCases';

export default function DisputesFilters({
  value,
  onChange,
  onReset,
  shown,
  loaded,
}: {
  value: DisputeFilterState;
  onChange: (next: DisputeFilterState) => void;
  onReset: () => void;
  /** Cases that survive the current filters. */
  shown: number;
  /** Cases the dashboard read returned. */
  loaded: number;
}) {
  const set = (patch: Partial<DisputeFilterState>) => onChange({ ...value, ...patch });
  const active = hasActiveDisputeFilters(value);
  const chips: AdminFilterChip[] = DISPUTE_QUICK_FILTERS.map((quick) => ({
    key: quick.key,
    label: quick.label,
    active: value.state === quick.state,
    onSelect: () => set({ state: quick.state }),
  }));

  return (
    <AdminFilterBar
      chips={chips}
      chipsLabel={'Quick dispute filters'}
      search={
        <>
          <Input
            type="search"
            label={'Search disputes'}
            placeholder={'Dispute ID, item, claim ID or phone'}
            value={value.search}
            autoComplete="off"
            onChange={(e) => set({ search: e.target.value })}
          />
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {'Filtering runs over the disputes this dashboard read already loaded — it issues no request.'}
          </p>
        </>
      }
      note={
        <p className="text-caption text-brand-muted-text" aria-live="polite">
          {disputeMatchText(shown, loaded)}
        </p>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label={'Raised'}
          value={value.period}
          onChange={(e) => set({ period: e.target.value })}
        >
          {DISPUTE_PERIOD_OPTIONS.map((option) => (
            <option key={option.value || 'any'} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>

        <div className="flex items-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={!active}
            aria-label={'Clear all dispute filters'}
          >
            <X size={14} aria-hidden="true" />
            {'Clear filters'}
          </Button>
        </div>
      </div>
    </AdminFilterBar>
  );
}
