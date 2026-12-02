import React from 'react';
import { ArrowRight, ClipboardList, Users, Wallet } from 'lucide-react';
import Button from '../../ui/Button';
import { ICON_SIZE } from '../../ui';

export type OverviewQuickSection = 'agents' | 'claims' | 'ledger';

interface OverviewDashboardHeaderProps {
  onOpenSection: (section: OverviewQuickSection) => void;
}

/**
 * The Overview's command header. It gives the operational dashboard a clear
 * hierarchy and direct routes to real workspaces; it contains no metrics,
 * makes no requests and never invents platform status.
 */
export default function OverviewDashboardHeader({ onOpenSection }: OverviewDashboardHeaderProps) {
  return (
    <section
      aria-labelledby="admin-overview-command-title"
      className="r4m-admin-overview-command relative overflow-hidden rounded-2xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-5 shadow-raised sm:p-7"
    >
      <div className="absolute inset-y-0 left-0 w-1 bg-[var(--appearance-primary)]" aria-hidden="true" />
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0 space-y-2">
          <p className="text-caption font-extrabold uppercase tracking-[0.16em] text-[var(--appearance-primary)]">
            Return4me operations
          </p>
          <h2
            id="admin-overview-command-title"
            className="text-xl font-extrabold tracking-tight text-[var(--appearance-text-primary)] sm:text-2xl"
          >
            Your operational overview
          </h2>
          <p className="max-w-2xl text-body leading-relaxed text-[var(--appearance-text-secondary)]">
            Prioritise recovery work, monitor financial exposure and review the latest platform activity from one place.
          </p>
        </div>

        <nav aria-label="Overview shortcuts" className="flex flex-wrap gap-2">
          <Button variant="secondary" size="md" onClick={() => onOpenSection('agents')}>
            <Users size={ICON_SIZE.metadata} aria-hidden="true" />
            {'Review agents'}
            <ArrowRight size={ICON_SIZE.metadata} aria-hidden="true" />
          </Button>
          <Button variant="secondary" size="md" onClick={() => onOpenSection('claims')}>
            <ClipboardList size={ICON_SIZE.metadata} aria-hidden="true" />
            {'Open claims'}
            <ArrowRight size={ICON_SIZE.metadata} aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="md" onClick={() => onOpenSection('ledger')}>
            <Wallet size={ICON_SIZE.metadata} aria-hidden="true" />
            {'View ledger'}
          </Button>
        </nav>
      </div>
    </section>
  );
}
