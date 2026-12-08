import React from 'react';
import { X } from 'lucide-react';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import Select from '../../ui/Select';
import AdminFilterBar, { type AdminFilterChip } from '../shared/AdminFilterBar';
import { CLAIM_STATUS_VALUES } from '../../../config/claimStatuses';
import { presentClaimStatus } from './claimsPresentation';
import type { AdminClaimsListFilters } from '../../../services/adminClaimsApiTypes';

/** Which identifier the free-text search box applies to. Maps 1:1 onto the
 *  three identifier filters the 6E endpoint accepts — the UI never invents a
 *  generic "search everything" parameter the server does not support. */
export type ClaimSearchField = 'claimId' | 'itemId' | 'claimantPhone';

export interface ClaimFilterState {
  searchField: ClaimSearchField;
  search: string;
  status: string;
  hasPaid: string;
  disputeState: string;
  createdFrom: string;
  createdTo: string;
}

export const EMPTY_CLAIM_FILTERS: ClaimFilterState = {
  searchField: 'claimId',
  search: '',
  status: '',
  hasPaid: '',
  disputeState: '',
  createdFrom: '',
  createdTo: '',
};

/** True when any filter would change the request. Drives the "filters applied"
 *  hint, the Reset control's disabled state, and which empty state is shown. */
export function hasActiveClaimFilters(f: ClaimFilterState): boolean {
  return Boolean(f.search.trim() || f.status || f.hasPaid || f.disputeState || f.createdFrom || f.createdTo);
}

/**
 * Translates UI filter state into the API's own parameter names and value
 * vocabulary. Every enum value here is one the endpoint validates; nothing is
 * invented, and the free-text value is placed under the parameter matching the
 * selected search field.
 */
export function toApiFilters(f: ClaimFilterState): AdminClaimsListFilters {
  const filters: AdminClaimsListFilters = {};
  const search = f.search.trim();
  if (search) {
    if (f.searchField === 'itemId') filters.itemId = search;
    else if (f.searchField === 'claimantPhone') filters.claimantPhone = search;
    else filters.claimId = search;
  }
  if (f.status) filters.status = f.status;
  if (f.hasPaid === 'true') filters.hasPaid = true;
  if (f.hasPaid === 'false') filters.hasPaid = false;
  if (f.disputeState === 'none' || f.disputeState === 'open' || f.disputeState === 'resolved') {
    filters.disputeState = f.disputeState;
  }
  if (f.createdFrom) filters.createdFrom = f.createdFrom;
  if (f.createdTo) filters.createdTo = f.createdTo;
  return filters;
}

/**
 * STEP 4 - the drawing's quick-filter chips.
 *
 * Every chip is a press of parameters the 6E list endpoint ALREADY validates
 * (`hasPaid`, `disputeState`, `status`). No chip adds a parameter, changes the
 * endpoint, or widens what may be requested: the request the container makes is
 * identical to the one its own selects would make.
 *
 * "All" clears the three discrete STATE filters only. It deliberately leaves the
 * free text and the date window alone: it widens the state being looked at, it
 * does not silently throw away the operator's search.
 */
const CLAIM_QUICK_FILTERS: readonly {
  key: string;
  label: string;
  isActive: (f: ClaimFilterState) => boolean;
  patch: (f: ClaimFilterState) => ClaimFilterState;
}[] = [
  {
    key: 'all',
    label: 'All',
    isActive: (f) => !f.status && !f.hasPaid && !f.disputeState,
    patch: (f) => ({ ...f, status: '', hasPaid: '', disputeState: '' }),
  },
  {
    key: 'paid',
    label: 'Paid',
    isActive: (f) => f.hasPaid === 'true',
    patch: (f) => ({ ...f, hasPaid: 'true', disputeState: '' }),
  },
  {
    key: 'not-paid',
    label: 'Not paid',
    isActive: (f) => f.hasPaid === 'false',
    patch: (f) => ({ ...f, hasPaid: 'false', disputeState: '' }),
  },
  {
    key: 'open-dispute',
    label: 'Open dispute',
    isActive: (f) => f.disputeState === 'open',
    patch: (f) => ({ ...f, hasPaid: '', disputeState: 'open' }),
  },
  {
    key: 'resolved',
    label: 'Resolved',
    isActive: (f) => f.disputeState === 'resolved',
    patch: (f) => ({ ...f, hasPaid: '', disputeState: 'resolved' }),
  },
];

/** Local calendar day as the date inputs and the 6E contract expect it. */
function dayString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * The drawing's PERIOD select, expressed in the two date parameters the endpoint
 * already accepts (`createdFrom` / `createdTo`). It invents no window of its own:
 * each preset is a closed interval ending today, and the empty preset clears both
 * — the console never silently narrows a list the operator has not narrowed.
 */
export function claimPeriodRange(
  preset: string,
  now: Date = new Date(),
): { createdFrom: string; createdTo: string } {
  switch (preset) {
    case 'today':
      return { createdFrom: dayString(now), createdTo: dayString(now) };
    case 'last7': {
      const from = new Date(now);
      from.setDate(from.getDate() - 6);
      return { createdFrom: dayString(from), createdTo: dayString(now) };
    }
    case 'last30': {
      const from = new Date(now);
      from.setDate(from.getDate() - 29);
      return { createdFrom: dayString(from), createdTo: dayString(now) };
    }
    case 'thisYear':
      return { createdFrom: `${now.getFullYear()}-01-01`, createdTo: dayString(now) };
    default:
      return { createdFrom: '', createdTo: '' };
  }
}

/** Which preset (if any) the current date filters describe. */
export function claimPeriodPreset(f: ClaimFilterState, now: Date = new Date()): string {
  for (const preset of ['today', 'last7', 'last30', 'thisYear']) {
    const range = claimPeriodRange(preset, now);
    if (f.createdFrom === range.createdFrom && f.createdTo === range.createdTo) return preset;
  }
  return '';
}

/**
 * Claims filter bar. Selects apply immediately (they are discrete choices, so
 * debouncing them would only add latency); the free-text search is debounced by
 * the container, which owns the request lifecycle.
 */
export default function ClaimsFilters({
  value,
  onChange,
  onReset,
  disabled,
}: {
  value: ClaimFilterState;
  onChange: (next: ClaimFilterState) => void;
  onReset: () => void;
  disabled: boolean;
}) {
  const set = (patch: Partial<ClaimFilterState>) => onChange({ ...value, ...patch });
  const active = hasActiveClaimFilters(value);
  const chips: AdminFilterChip[] = CLAIM_QUICK_FILTERS.map((quick) => ({
    key: quick.key,
    label: quick.label,
    active: quick.isActive(value),
    onSelect: () => set(quick.patch(value)),
  }));

  return (
    <AdminFilterBar
      chips={chips}
      chipsLabel={'Quick claim filters'}
      disabled={disabled}
      search={
        <>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select
              id="r4m-claims-search-field"
              label={'Search by'}
              value={value.searchField}
              disabled={disabled}
              onChange={(e) => set({ searchField: e.target.value as ClaimSearchField })}
              className="w-full sm:w-44 sm:shrink-0"
            >
              <option value="claimId">{'Claim ID'}</option>
              <option value="itemId">{'Item ID'}</option>
              <option value="claimantPhone">{'Claimant phone'}</option>
            </Select>
            <Input
              type="search"
              label={'Search claims'}
              placeholder={
                value.searchField === 'claimantPhone'
                  ? '0712 345 678'
                  : value.searchField === 'itemId'
                    ? 'ITEM-…'
                    : 'CLM-…'
              }
              value={value.search}
              disabled={disabled}
              autoComplete="off"
              onChange={(e) => set({ search: e.target.value })}
            />
          </div>
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {'Search runs on the server, not in the browser.'}
          </p>
        </>
      }
      note={
        <p className="text-caption text-brand-muted-text" aria-live="polite">
          {active ? 'Filters stay applied across pages.' : 'No filters applied.'}
        </p>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label={'Claim status'}
          value={value.status}
          disabled={disabled}
          onChange={(e) => set({ status: e.target.value })}
        >
          <option value="">{'All statuses'}</option>
          {CLAIM_STATUS_VALUES.map((s: string) => (
            <option key={s} value={s}>
              {presentClaimStatus(s).label}
            </option>
          ))}
        </Select>

        <Select
          label={'Payment'}
          value={value.hasPaid}
          disabled={disabled}
          onChange={(e) => set({ hasPaid: e.target.value })}
        >
          <option value="">{'Paid or not paid'}</option>
          <option value="true">{'Paid'}</option>
          <option value="false">{'Not paid'}</option>
        </Select>

        <Select
          label={'Dispute'}
          value={value.disputeState}
          disabled={disabled}
          onChange={(e) => set({ disputeState: e.target.value })}
        >
          <option value="">{'Any dispute state'}</option>
          <option value="none">{'No dispute'}</option>
          <option value="open">{'Open'}</option>
          <option value="resolved">{'Resolved'}</option>
        </Select>

        <Select
          label={'Period'}
          value={claimPeriodPreset(value)}
          disabled={disabled}
          onChange={(e) => set(claimPeriodRange(e.target.value))}
        >
          <option value="">{'Any time'}</option>
          <option value="today">{'Today'}</option>
          <option value="last7">{'Last 7 days'}</option>
          <option value="last30">{'Last 30 days'}</option>
          <option value="thisYear">{'This year'}</option>
        </Select>

        <Input
          type="date"
          label={'Created from'}
          value={value.createdFrom}
          disabled={disabled}
          onChange={(e) => set({ createdFrom: e.target.value })}
        />
        <Input
          type="date"
          label={'Created to'}
          value={value.createdTo}
          disabled={disabled}
          onChange={(e) => set({ createdTo: e.target.value })}
        />

        <div className="flex items-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={disabled || !active}
            aria-label={'Clear all filters'}
          >
            <X size={14} aria-hidden="true" />
            {'Clear filters'}
          </Button>
        </div>
      </div>
    </AdminFilterBar>
  );
}
