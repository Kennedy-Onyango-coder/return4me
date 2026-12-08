// STEP 4 (GROUP H - item 2, Claims) - the drawn data-table CARD.
//
// The handoff's AdminOps boards put every dense table inside ONE card: a
// 22px-radius surface with a 1px line, the table scrolling inside it, and a
// footer strip that states the row window and carries the pager. See
// design/return4me-design-handoff/reference/jsx/AdminOps--claims.tsx.
//
// This component owns the card geometry and the footer strip ONLY. The scroll
// region stays `AdminTableFrame`, because that is where the tested contract
// lives: a named, keyboard-reachable `role="region"` carrying `r4m-scroll-x`
// (adminWorkspaceTableFoundation.test.ts, responsiveUxBatchC.test.ts). The card
// therefore wraps the caller's frame instead of replacing it, so no table loses
// its accessibility contract and no column is hidden.
//
// Presentation only: it renders no control, issues no request and states no
// figure of its own. Whatever the footer says is what the caller already
// computed from the server's pagination (limit / offset / hasMore - the claims
// contract exposes no total, so none may be implied here).
//
// The drawing's `#fff` card and `#E4DDCC` line are light-theme literals; the
// rules in pages/admin-sections.css resolve them from `--appearance-surface` and
// `--r4m-admin-line`, which index.css declares for BOTH appearances.
import React from 'react';

export interface AdminDataTableProps {
  /** The drawn footer strip: row window plus pager. Omitted means no strip. */
  footer?: React.ReactNode;
  /** Extra classes for the card itself - never for the table inside it. */
  className?: string;
  /** The caller's `<AdminTableFrame>…<table/></AdminTableFrame>`. */
  children: React.ReactNode;
}

export default function AdminDataTable({
  footer,
  className = '',
  children,
}: AdminDataTableProps) {
  return (
    <div className={`r4m-admin-data-table ${className}`.trim()}>
      {children}
      {footer ? <div className="r4m-admin-data-table-footer">{footer}</div> : null}
    </div>
  );
}
