import React from 'react';

export interface Step {
  /** Short label, e.g. "Photo". */
  label: string;
  /**
   * Longer description. The drawing's rail has no slot for it, so it is printed
   * under the label only when a caller supplies one (the agent approval stages
   * do); no report-flow caller passes one, so the drawn states are unaffected.
   */
  description?: string;
}

interface StepperProps {
  steps: Step[];
  /** Zero-based index of the current step. Steps before it render as
   *  completed, steps after as upcoming. */
  currentStep: number;
  /** Accessible context for the whole control, e.g. "Report a found item progress". */
  label?: string;
  className?: string;
}

/**
 * The rail's COLOURS are the appearance tokens, declared here, because a shared
 * primitive that paints itself with light-theme literals is unreadable once the
 * appearance preference is dark: the caption's `#56655C` sits at 2.2:1 on the
 * dark canvas, the todo circle's `#fff` glows, and the completed circle's
 * `#0B3B26` disappears into it. Geometry, type and the state classes stay in
 * `src/styles/r4m-ui/base.css` (`.stp`, `.stp .c`, `.stp.done`, `.stp.cur`,
 * `.bar`, `.bar i`) — only the colours are named here.
 */
const RAIL_LABEL: Record<'todo' | 'current' | 'done', string> = {
  todo: 'var(--appearance-text-muted)',
  current: 'var(--appearance-text-primary)',
  done: 'var(--appearance-text-primary)',
};
const RAIL_CIRCLE: Record<'todo' | 'current' | 'done', React.CSSProperties> = {
  todo: {
    background: 'var(--appearance-surface)',
    borderColor: 'var(--appearance-border)',
  },
  current: {
    background: 'var(--appearance-surface)',
    borderColor: 'var(--appearance-accent)',
    color: 'var(--appearance-accent)',
  },
  done: {
    background: 'var(--appearance-primary)',
    borderColor: 'var(--appearance-primary)',
    color: 'var(--appearance-primary-foreground)',
  },
};
/** The description line is the only other text the rail draws. The `.bar` and its
 *  fill keep the artboard's own accent from base.css, which reads on both
 *  canvases. */
const RAIL_DESCRIPTION = 'var(--appearance-text-muted)';

/**
 * The completed step's mark. It used to be the drawing's checkmark glyph, which
 * is a character in the emoji blocks (U+2713) and so may not appear in UI source
 * at all. This draws the same tick inline: the same 14px box the glyph occupied
 * in the 38px circle, the same weight, and `currentColor` so it takes the colour
 * the circle is painted with rather than a second hard-coded one.
 */
function CompletedMark() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/**
 * Shared multi-step progress indicator for every long flow (found-item report,
 * lost-item report, owner claim, agent registration, agent approval).
 *
 * MARKUP IS THE ARTBOARD'S (IMPLEMENTATION_SPEC.md §5): four `.stp` columns
 * (done / current / todo) over one `.bar` whose `i` width animates. The values
 * live in `src/styles/r4m-ui/base.css` and are not restyled here; only the
 * colours come from this component, through the appearance tokens above.
 *
 * WHY THE PREVIOUS VERSION WAS REPLACED
 *   It rendered a `<ol>` of Tailwind-shaped rails plus a phone-only bar, and two
 *   page stylesheets then tried to turn that back into the drawing with
 *   `>ol>li>div:first-child` overrides. The result matched neither at any width.
 *   The drawing's own structure is what the spec names for this component, so
 *   the override layer is gone and the rail is drawn once, here.
 *
 * ACCESSIBILITY (unchanged in substance)
 *   - the rail is a labelled `nav`;
 *   - the current step carries `aria-current="step"`;
 *   - a completed step announces "Completed" through visually hidden text;
 *   - the number inside each circle is decorative, because every caller already
 *     announces "Step n of N: label" in a polite live region.
 */
export default function Stepper({ steps, currentStep, label = 'Progress', className = '' }: StepperProps) {
  const safeIndex = Math.max(0, Math.min(currentStep, steps.length - 1));
  // The drawing's own fractions: 0%, 33.33333333333333%, 66.66666666666666%,
  // 100% for a four-step rail. Rounding moved the bar by up to 3px on a wide
  // card, so the exact division is kept.
  const progress = steps.length > 1 ? `${(safeIndex / (steps.length - 1)) * 100}%` : '100%';

  return (
    <nav aria-label={label} className={className}>
      <div style={{ display: 'flex', gap: '8px' }}>
        {steps.map((step, i) => {
          const isCompleted = i < safeIndex;
          const isCurrent = i === safeIndex;
          const state = isCompleted ? 'done' : isCurrent ? 'current' : 'todo';
          return (
            <div
              key={step.label}
              className={isCompleted ? 'stp done' : isCurrent ? 'stp cur' : 'stp'}
              aria-current={isCurrent ? 'step' : undefined}
              style={{ color: RAIL_LABEL[state] }}
            >
              <span className="c" aria-hidden="true" style={RAIL_CIRCLE[state]}>
                {isCompleted ? <CompletedMark /> : i + 1}
              </span>
              {isCompleted && <span className="sr-only">Completed</span>}
              <span className="t">{step.label}</span>
              {step.description && <span className="help" style={{ color: RAIL_DESCRIPTION }}>{step.description}</span>}
            </div>
          );
        })}
      </div>
      <div className="bar" style={{ marginTop: '20px' }}>
        <i style={{ width: progress }} />
      </div>
    </nav>
  );
}

