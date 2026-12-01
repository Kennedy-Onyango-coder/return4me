import React from 'react';
import { RefreshCw } from 'lucide-react';

interface AdminSnapshotFreshnessProps {
  section: string;
  loadedAt: string;
  loading: boolean;
  stale: boolean;
}

/**
 * Shared, truthful freshness context for Admin sections backed by the
 * existing /api/admin/dashboard snapshot. It never claims to refresh
 * independently loaded section panels.
 */
export default function AdminSnapshotFreshness({
  section, loadedAt, loading, stale,
}: AdminSnapshotFreshnessProps) {
  const parsed = loadedAt ? new Date(loadedAt) : null;
  const timestamp = parsed && Number.isFinite(parsed.getTime())
    ? parsed.toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
    : null;

  return (
    <div
      className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-3 py-2 text-caption text-[var(--appearance-text-muted)]"
      role="status"
      aria-live="polite"
    >
      <span className="font-bold text-[var(--appearance-text-secondary)]">{section} dashboard data</span>
      {timestamp ? <span>{'Last successful read: '}{timestamp}.</span> : <span>{'No successful dashboard read is available yet.'}</span>}
      {loading ? (
        <span className="inline-flex items-center gap-1.5">
          <RefreshCw size={13} aria-hidden="true" className="animate-spin" />
          {'Refreshing dashboard data…'}
        </span>
      ) : null}
      {stale ? (
        <span className="font-bold text-[var(--appearance-warning)]">
          {'The latest refresh failed. The values shown are from an older successful read and may be out of date.'}
        </span>
      ) : null}
    </div>
  );
}
