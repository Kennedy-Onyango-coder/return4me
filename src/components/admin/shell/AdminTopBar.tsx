// BATCH B0 — admin shell top bar.
//
// A slim contextual bar rendered above the console title band. It states the
// current section (from the nav registry), surfaces the existing stale-data
// flag, and reuses the existing refresh handler. Presentation only: it holds
// no data, makes no requests, and never triggers a financial action.
//
// AD1 removed the `lang` prop: the console's only call site always passed the
// literal 'en', so every `lang === 'en' ? ... : ...` ternary here could only
// ever take its first branch. The prop decided nothing, and this bar's copy is
// fixed-English like the rest of the console's older strings (no NEW bilingual
// string is lost — 'Refresh overview', 'Stale data' and 'Return4me Admin' are English
// at every render). The bar's headings stay registry-driven.
import React from 'react';
import { RefreshCw } from 'lucide-react';
import Button from '../../ui/Button';
import Badge from '../../ui/Badge';
import { ICON_SIZE } from '../../ui';
import type { AdminSectionId } from './adminNavRegistry';
import { describeAdminSection } from './adminNavRegistry';

interface AdminTopBarProps {
  activeSection: AdminSectionId;
  dashboardStale: boolean;
  dashboardLoading: boolean;
  onRefresh: () => void;
}

/**
 * STEP 3 — the bar is now the DRAWN breadcrumb card from
 * design/return4me-design-handoff/reference/jsx/AdminOps--overview.tsx:
 *
 *   [ADMIN] / Finance & Payments / Overview              [stale] [Refresh]
 *
 * Same registry lookup, same stale flag, same refresh handler and the SAME
 * 44px-floor control the console already had. Only the container's geometry,
 * the breadcrumb order (group before section) and its type are the drawing's.
 * The breadcrumb is still a paragraph, not a heading, because the console keeps
 * exactly ONE page-level <h1> (the title band below — see
 * adminConsoleSectionChrome.test.ts), and the "signed in as" statement stays in
 * the console's own identity band in AdminView (adminConsoleUx15.test.ts).
 */
export default function AdminTopBar({
  activeSection,
  dashboardStale,
  dashboardLoading,
  onRefresh,
}: AdminTopBarProps) {
  const described = describeAdminSection(activeSection);
  const sectionLabel = described?.item.label ?? String(activeSection);
  const groupLabel = described?.groupLabel ?? '';
  // Colour is left to the existing `.r4m-admin-topbar` rule plus the appearance
  // tokens, so the drawn card stays legible in BOTH themes. The drawing's own
  // literals (#fff card, #0B3B26 ink, #56655C group, #EFE9DB chip) are light-theme
  // values and would have turned dark-on-dark the moment the console flipped; the
  // chip keeps the drawing's pill SHAPE (`.pill`) and takes its fill/ink from the
  // muted surface pair instead of a literal beige.
  return (
    <div
      className="r4m-admin-topbar flex flex-wrap items-center gap-3 border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-4 py-3 shadow-[var(--shadow-raised)]"
      style={{ borderRadius: '18px' }}
    >
      {/* PHASE 16 / adminConsoleUnifiedRedesign keeps the OFFICIAL wordmark in
          the console chrome — the same asset the public Navbar renders, behind a
          white plate so it holds contrast inside the drawn card. */}
      <span className="flex shrink-0 items-center rounded-lg bg-white px-2 py-1">
        <img
          src="/assets/logo_wordmark_transparent.png"
          alt="Return4me"
          className="h-6 w-auto object-contain"
          referrerPolicy="no-referrer"
        />
      </span>
      <span
        className="pill"
        style={{
          background: 'var(--appearance-surface-muted)',
          color: 'var(--appearance-text-muted)',
          letterSpacing: '.1em',
        }}
      >
        ADMIN
      </span>
      <span aria-hidden="true" style={{ color: 'var(--r4m-admin-muted)' }}>/</span>
      {groupLabel ? (
        <>
          <span style={{ color: 'var(--r4m-admin-muted)' }}>{groupLabel}</span>
          <span aria-hidden="true" style={{ color: 'var(--r4m-admin-muted)' }}>/</span>
        </>
      ) : null}
      {/* Deliberately a paragraph, not a heading: the console keeps its ONE h1
          in the title band below (adminConsoleSectionChrome.test.ts). */}
      <p className="text-body" style={{ margin: 0, fontWeight: 800, color: 'var(--r4m-admin-ink)' }}>
        {sectionLabel}
      </p>
      <span className="flex-1" aria-hidden="true" />
      {dashboardStale ? (
        <Badge variant="warning">{'Stale data'}</Badge>
      ) : null}
      <Button
        variant="secondary"
        size="sm"
        loading={dashboardLoading}
        loadingLabel="Refreshing overview data"
        onClick={onRefresh}
      >
        <RefreshCw size={ICON_SIZE.metadata} aria-hidden="true" />
        {'Refresh overview'}
      </Button>
    </div>
  );
}
