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
// string is lost — 'Refresh overview', 'Stale data' and 'Return4me Admin' are English at every render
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

export default function AdminTopBar({
  activeSection,
  dashboardStale,
  dashboardLoading,
  onRefresh,
}: AdminTopBarProps) {
  const described = describeAdminSection(activeSection);
  const sectionLabel = described?.item.label ?? String(activeSection);
  const groupLabel = described?.groupLabel ?? '';
  return (
    <div className="r4m-admin-topbar flex flex-wrap items-center gap-3 rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-4 py-3 shadow-[var(--shadow-raised)]">
      <span className="inline-flex min-w-0 items-center gap-3 text-body font-extrabold text-[var(--appearance-text-primary)]">
        <img
          src="/assets/logo_wordmark_transparent.png"
          alt="Return4me"
          className="h-7 w-auto max-w-[9rem] object-contain"
        />
        <span className="rounded-md bg-[var(--appearance-surface-muted)] px-2 py-1 text-caption font-extrabold tracking-[0.12em] text-[var(--appearance-text-muted)]">
          ADMIN
        </span>
      </span>
      <span aria-hidden="true" className="text-[var(--appearance-text-muted)]">/</span>
      {/* Deliberately a paragraph, not a heading: the console keeps its ONE h1
          in the title band below (adminConsoleSectionChrome.test.ts). */}
      <p className="text-body text-[var(--appearance-text-secondary)]">
        <span className="font-bold text-[var(--appearance-text-primary)]">{sectionLabel}</span>
        {groupLabel ? <span> · {groupLabel}</span> : null}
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
