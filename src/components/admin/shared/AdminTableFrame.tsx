import React from 'react';

export interface AdminTableFrameProps {
  /** Accessible name for the keyboard-reachable horizontal scrolling region. */
  label: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Shared frame for dense Admin Console tables.
 *
 * Keeps tabular information intact on narrow screens: the table scrolls inside
 * a named, keyboard-focusable region rather than clipping columns or hiding
 * values. The frame owns presentation only and never changes table semantics,
 * data, sorting, filtering, pagination or actions.
 */
export default function AdminTableFrame({
  label,
  children,
  className = '',
}: AdminTableFrameProps) {
  return (
    <div
      className={`r4m-scroll-x min-w-0 rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--appearance-primary)] ${className}`.trim()}
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      {children}
    </div>
  );
}
