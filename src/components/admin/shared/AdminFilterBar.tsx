// STEP 4 (GROUP H - item 2, Claims) - the drawn filter card.
//
// The drawing's filter row is a single white card holding, in order: the search
// field, a row of quick-filter CHIPS, the discrete selects and (on the boards
// that have one) an export action. See
// design/return4me-design-handoff/reference/jsx/AdminOps--claims.tsx.
//
// The chips are NOT a new control surface with new behaviour: each one presses
// parameters the console already sends (`hasPaid`, `disputeState`, `status`), so
// the request shape, the endpoint and the audit story are unchanged. The bar owns
// only geometry and the chip presentation - the caller supplies its own, already
// labelled, primitives as children so every control keeps its visible label and
// its existing focus treatment.
//
// The drawing has no export action in the live console's vocabulary (there is no
// export endpoint), so no action slot is invented here.
import React from 'react';

export interface AdminFilterChip {
  /** Stable key - the parameter combination this chip selects. */
  key: string;
  /** Visible chip label. */
  label: string;
  /** True when the current filter state IS this combination. */
  active: boolean;
  onSelect: () => void;
}

export interface AdminFilterBarProps {
  /** Quick filters, in drawing order. Omitted/empty means no chip row. */
  chips?: readonly AdminFilterChip[];
  /** Accessible name for the chip group (it is a real group, not decoration). */
  chipsLabel?: string;
  /** The free-text row, in the drawing's position (above the chips). */
  search?: React.ReactNode;
  /** The discrete selects. */
  children?: React.ReactNode;
  /** The "filters stay applied across pages" style statement. */
  note?: React.ReactNode;
  /** Disables every chip while a page is in flight. */
  disabled?: boolean;
}

export default function AdminFilterBar({
  chips,
  chipsLabel = 'Quick filters',
  search,
  children,
  note,
  disabled = false,
}: AdminFilterBarProps) {
  return (
    <div className="r4m-admin-filter-bar">
      {search}
      {chips && chips.length > 0 ? (
        <div className="r4m-admin-chip-row" role="group" aria-label={chipsLabel}>
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className="r4m-admin-chip"
              aria-pressed={chip.active}
              disabled={disabled}
              onClick={chip.onSelect}
            >
              {chip.label}
            </button>
          ))}
        </div>
      ) : null}
      {children}
      {note}
    </div>
  );
}
