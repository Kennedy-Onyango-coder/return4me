// STEP 5 (GROUP H - item 3, Ledger) - the drawn filter card for the transactions
// table.
//
// It is the SAME shared card the Claims slice introduced
// (`shared/AdminFilterBar.tsx`): search field, a row of quick-filter chips, the
// discrete selects and the "filters stay applied" line. Nothing new is added to
// the card and nothing here issues a request.
//
// WHAT IS DIFFERENT FROM CLAIMS, AND WHY. The claims filters are server
// parameters on a paged list endpoint. The ledger has no list endpoint at all:
// these rows arrive inside the bulk dashboard snapshot, so there is no parameter
// to send. The card therefore narrows the rows ALREADY LOADED and says so, in the
// copy under the search box, instead of pretending to filter the ledger.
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
  LEDGER_PERIOD_OPTIONS,
  LEDGER_QUICK_FILTERS,
  hasActiveLedgerFilters,
  ledgerMatchText,
  type LedgerFilterState,
} from './ledgerTransactionFilters';

export default function LedgerFilters({
  value,
  onChange,
  onReset,
  shown,
  loaded,
}: {
  value: LedgerFilterState;
  onChange: (next: LedgerFilterState) => void;
  onReset: () => void;
  /** Rows that survive the current filters. */
  shown: number;
  /** Rows the dashboard read returned. */
  loaded: number;
}) {
  const set = (patch: Partial<LedgerFilterState>) => onChange({ ...value, ...patch });
  const active = hasActiveLedgerFilters(value);
  const chips: AdminFilterChip[] = LEDGER_QUICK_FILTERS.map((quick) => ({
    key: quick.key,
    label: quick.label,
    active: value.direction === quick.direction,
    onSelect: () => set({ direction: quick.direction }),
  }));

  return (
    <AdminFilterBar
      chips={chips}
      chipsLabel={'Quick ledger filters'}
      search={
        <>
          <Input
            type="search"
            label={'Search ledger transactions'}
            placeholder={'Reference or claim id'}
            value={value.search}
            autoComplete="off"
            onChange={(e) => set({ search: e.target.value })}
          />
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {'Filtering runs over the transactions this dashboard read already loaded â€” it issues no request.'}
          </p>
        </>
      }
      note={
        <p className="text-caption text-brand-muted-text" aria-live="polite">
          {ledgerMatchText(shown, loaded)}
        </p>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label={'Period'}
          value={value.period}
          onChange={(e) => set({ period: e.target.value })}
        >
          {LEDGER_PERIOD_OPTIONS.map((option) => (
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
            aria-label={'Clear all ledger filters'}
          >
            <X size={14} aria-hidden="true" />
            {'Clear filters'}
          </Button>
        </div>
      </div>
    </AdminFilterBar>
  );
}
