import React, { forwardRef, useId } from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';
import { ICON_SIZE } from './iconSize';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Shared Return4me select. Same visual language as <Input> (brand border,
 * rounded-xl, 44px height, orange focus) with a custom chevron. Purely
 * presentational — options are the caller's responsibility, either as
 * <option> children or via the standard props.
 */
const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      hint,
      error,
      hideLabel = false,
      required,
      disabled,
      className = '',
      id,
      children,
      ...rest
    },
    ref
  ) => {
    const autoId = useId();
    const selectId = id ?? autoId;
    const describedBy = error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined;

    return (
      <div className={`w-full space-y-1 ${className}`}>
        {label && (
          <label
            htmlFor={selectId}
            className={`block text-small font-semibold tracking-[0.01em] text-[var(--appearance-text-primary)] ${hideLabel ? 'sr-only' : ''}`}
          >
            {label}
            {required && <span className="text-status-danger" aria-hidden="true"> *</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            required={required}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`w-full h-12 border rounded-standard pl-4 pr-10 text-body text-[var(--appearance-text-primary)] shadow-sm transition-colors hover:border-[var(--appearance-border-strong)] focus:border-[var(--appearance-focus)] disabled:opacity-50 disabled:cursor-not-allowed appearance-none bg-[var(--appearance-surface)] ${
              error ? 'border-[var(--appearance-danger)]' : 'border-[var(--appearance-border)]'
            }`}
            {...rest}
          >
            {children}
          </select>
          <ChevronDown
            size={ICON_SIZE.ui}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--appearance-text-muted)]"
          />
        </div>
        {error ? (
          <p
            id={`${selectId}-error`}
            role="alert"
            className="flex items-center gap-1.5 text-caption font-bold text-status-danger"
          >
            <AlertCircle size={ICON_SIZE.metadata} aria-hidden="true" />
            {error}
          </p>
        ) : hint ? (
          <p id={`${selectId}-hint`} className="text-caption text-[var(--appearance-text-muted)]">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';

export default Select;
