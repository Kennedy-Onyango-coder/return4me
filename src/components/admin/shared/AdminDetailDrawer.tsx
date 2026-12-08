// STEP 4 (GROUP H - item 2, Claims) - the drawn right-hand detail panel.
//
// Every AdminOps board that opens a record draws the same right-hand panel: an
// identity block (id, display title, one status pill), a close control, and a
// scrolling body of sections. See
// design/return4me-design-handoff/reference/jsx/AdminOps--claims.tsx.
//
// GEOMETRY, NOT BEHAVIOUR. This is the same modal drawer the console already
// rendered - `role="dialog"`, `aria-modal`, a labelled heading, a scrim that
// closes on click - moved into one place so the drawer chrome cannot drift
// between sections. It holds no action of its own: whatever the caller puts in
// the body is the whole surface. Money-moving stays outside every drawer.
//
// The status pill takes the caller's semantic tone (the shared Badge variants),
// never a raw palette class, so meaning is carried by the label and colour stays
// reinforcement.
import React from 'react';
import Badge from '../../ui/Badge';
import Button from '../../ui/Button';
import { ExternalLink } from 'lucide-react';

export interface AdminDetailDrawerProps {
  /** Id of the heading element inside the drawer (aria-labelledby target). */
  labelledBy: string;
  /** Small uppercase kicker above the title, e.g. "Claim details". */
  eyebrow?: string;
  /** The record's identity, e.g. the claim id. */
  title: string;
  /** Current state of the record, when the caller has read one. */
  status?: { label: string; tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' } | null;
  onClose: () => void;
  /** Accessible name for the close control. */
  closeLabel?: string;
  children: React.ReactNode;
}

export default function AdminDetailDrawer({
  labelledBy,
  eyebrow,
  title,
  status,
  onClose,
  closeLabel = 'Close details',
  children,
}: AdminDetailDrawerProps) {
  return (
    <div className="r4m-admin-drawer" role="presentation">
      <div
        className="r4m-admin-drawer-scrim bg-stone-950/50"
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="r4m-admin-drawer-panel"
      >
        <header className="r4m-admin-drawer-head">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
                {eyebrow}
              </p>
            ) : null}
            <h2
              id={labelledBy}
              className="font-mono text-sm font-extrabold text-[var(--appearance-text-primary)] break-all"
            >
              {title}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {status ? <Badge variant={status.tone}>{status.label}</Badge> : null}
            <Button variant="ghost" size="sm" onClick={onClose} aria-label={closeLabel}>
              <ExternalLink size={14} aria-hidden="true" />
              {'Close'}
            </Button>
          </div>
        </header>
        <div className="r4m-admin-drawer-body">{children}</div>
      </aside>
    </div>
  );
}
