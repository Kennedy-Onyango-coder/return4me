import React from 'react';

// LOCATION-FIRST FIELD (Phase 2 — location-first ordering on every applicable
// form). The shared shell that guarantees the required interaction order on
// any form that asks for a location:
//
//   1. "Use my location" / "Turn location on" action (browser permission is
//      requested ONLY when the user deliberately presses it — the button's
//      onClick is the caller's detect handler, never an effect).
//   2. A clear explanation of WHY permission is requested.
//   3. A concise success / loading / unavailable / permission-denied state
//      (the caller passes the live status text and loading flag).
//   4. An "OR ENTER MANUALLY" divider.
//   5. The County selector and 6. the Sub-county selector — supplied as
//      `children`, so each form keeps its own state, handlers and validation.
//
// This component owns NO geography state and calls NO service. It only orders
// and presents what the caller already owns, so the shared GPS contract in
// services/browserLocation.ts and each form's county/sub-county logic are
// untouched. It is fully localisable: every string is a bilingual pair.
//
// GROUP C v2 — THE DRAWN CARD. Both report artboards paint this block the same
// way (reference/jsx/ReportLost--step-3.tsx and ReportFound--step-3.tsx): a
// 44px icon tile, a bold title, one 13.5px explanation, a `.btn.btn-g` action
// and the "OR ENTER MANUALLY" rule. The block used to be a generic Tailwind
// stack (12px bold title, a full-width accent button repeating the title), so
// the lost report's step 3 was 166px taller than its artboard on content the
// drawing DID paint. The values below are copied from the drawing, one for
// one; the `.btn` classes are the reporting pages' own button system, which is
// what FinderView's identical card already ships. Nothing about the ordering,
// the permission-on-press rule or the county/sub-county ownership changes.

/** The drawn card frame. */
const CARD: React.CSSProperties = {
  padding: '18px',
  borderRadius: '18px',
  border: '1px solid #E4DDCC',
  display: 'flex',
  gap: '14px',
  alignItems: 'center',
  flexWrap: 'wrap',
};
/** The drawn icon tile (44px, the recording green). */
const ICON_TILE: React.CSSProperties = {
  width: '44px',
  height: '44px',
  borderRadius: '12px',
  background: '#E3EFE6',
  color: '#0B3B26',
  display: 'grid',
  placeItems: 'center',
  flex: 'none',
};
/**
 * The drawn column. Both report artboards place the card, the divider and the
 * manual selectors 20px apart — the stage is a `flexDirection: column` with
 * `gap: "20px"` (reference/jsx/ReportLost--step-3.tsx and
 * ReportFound--step-3.tsx). The 12px Tailwind stack this replaces left the lost
 * report's step 3 exactly 16px shorter than its artboard at BOTH widths: two
 * gaps, 8px each. The spacing is the drawing's, not a preference.
 */
const STACK: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
};
/** The drawn "OR ENTER MANUALLY" rule. */
const OR_DIVIDER: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  color: '#6B786F',
  fontSize: '12px',
  fontWeight: 800,
  letterSpacing: '.14em',
};

export interface LocationFirstFieldProps {
  /** English label for the location action — the card's TITLE. */
  actionLabel: string;
  /**
   * Optional short label for the action BUTTON. The drawings title the card
   * "Use my current location" and label the button "Use my location", so the
   * two are separate strings; omitted, the button repeats `actionLabel`
   * (which is what every non-report form did before this prop existed).
   */
  buttonLabel?: string;
  /** Why permission is requested, shown as the explanation above the action. */
  explanation: string;
  /** Live status line (loading text, success, denial, unavailable…). Optional. */
  statusMessage?: string;
  /** True while coordinates are being obtained — drives the button spinner. */
  loading?: boolean;
  /** True once a location has been captured, to switch the success copy on. */
  detected?: boolean;
  /** Invoked ONLY when the user presses the action. Never called on mount. */
  onDetect: () => void;
  /** The County and Sub-county selectors, rendered after the divider. */
  children: React.ReactNode;
  /** Optional id for the wrapping region, so tests can assert DOM order. */
  id?: string;
}

export default function LocationFirstField({
  actionLabel,
  buttonLabel,
  explanation,
  statusMessage,
  loading = false,
  detected = false,
  onDetect,
  children,
  id,
}: LocationFirstFieldProps) {
  return (
    <div id={id} style={STACK} data-testid="location-first-field">
      {/* 1–2. The location action and its explanation, in the drawn card, BEFORE
          the manual selectors both visually and in the DOM. */}
      <div style={CARD}>
        <span style={ICON_TILE} aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
        </span>
        <div style={{ flex: 1, minWidth: 220 }}>
          {/* The drawing sets the weight and lets the line inherit the page's
              16px; the product's 14px base made this line 3px short, so the size
              is spelled out. */}
          <div style={{ fontWeight: 800, fontSize: '16px' }}>{actionLabel}</div>
          <div className="help" style={{ fontSize: '13.5px' }}>{explanation}</div>
        </div>
        {/* The action is the ONLY thing that requests permission: onDetect is
            bound to this click and nowhere else. `aria-busy` carries the loading
            state without unmounting the label; the word is the one FinderView's
            identical card already ships. */}
        <button
          type="button"
          className="btn btn-g"
          style={{ minHeight: '44px' }}
          onClick={onDetect}
          disabled={loading}
          aria-busy={loading || undefined}
          data-testid="location-action"
        >
          {loading ? 'Locating…' : (buttonLabel ?? actionLabel)}
        </button>
      </div>

      {/* 3. Concise, honest status. `detected` flips the tone to success. */}
      {statusMessage ? (
        <p
          role="status"
          aria-live="polite"
          data-testid="location-status"
          className={`help ${detected ? 'text-[var(--appearance-text-primary)]' : 'text-[var(--appearance-text-muted)]'}`}
        >
          {statusMessage}
        </p>
      ) : null}

      {/* 4. The manual-entry divider, exactly as drawn. */}
      <div style={OR_DIVIDER} aria-hidden="true">
        <span style={{ flex: 1, height: '1px', background: '#E4DDCC' }} />
        {'OR ENTER MANUALLY'}
        <span style={{ flex: 1, height: '1px', background: '#E4DDCC' }} />
      </div>

      {/* 5–6. County and Sub-county, supplied by the caller. */}
      <div className="space-y-3" data-testid="manual-location-fields">
        {children}
      </div>
    </div>
  );
}
