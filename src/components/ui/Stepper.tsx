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
 * Shared multi-step progress indicator for every long flow (found-item report,
 * lost-item report, owner claim, agent registration, agent approval).
 *
 * MARKUP IS THE ARTBOARD'S (IMPLEMENTATION_SPEC.md §5): four `.stp` columns
 * (done / current / todo) over one `.bar` whose `i` width animates. The values
 * live in `src/styles/r4m-ui/base.css` (`.stp`, `.stp .c`, `.stp.done`,
 * `.stp.cur`, `.bar`, `.bar i`) and are not restyled here.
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
          return (
            <div
              key={step.label}
              className={isCompleted ? 'stp done' : isCurrent ? 'stp cur' : 'stp'}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span className="c" aria-hidden="true">
                {isCompleted ? '✓' : i + 1}
              </span>
              {isCompleted && <span className="sr-only">Completed</span>}
              <span className="t">{step.label}</span>
              {step.description && <span className="help">{step.description}</span>}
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

