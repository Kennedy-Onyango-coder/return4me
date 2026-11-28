import React, { forwardRef, useId, useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { ICON_SIZE } from './iconSize';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Visible label; rendered with a proper <label htmlFor> link. */
  label?: string;
  /** Persistent helper text below the field. */
  hint?: string;
  /** Validation / submission error. Overrides hint when present and
   *  wires aria-describedby + aria-invalid automatically. */
  error?: string;
  /** Visually hide the label while keeping it for screen readers. */
  hideLabel?: boolean;
  /** Wrapper div classes (layout), not the control itself. */
  className?: string;
  /** Adds an accessible show/hide control when this is a password field. */
  showPasswordToggle?: boolean;
}

/**
 * Shared Return4me text input. One visual language for every form in the
 * app: 1px brand border, rounded-xl, 44px default height, orange focus
 * treatment (border-color plus the global :focus-visible ring), white
 * surface. Purely presentational — it never touches values, validation
 * or the network; callers keep full control via the standard input props
 * (value/onChange/inputMode/type etc. passthrough, ref forwarded).
 */
const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      hint,
      error,
      hideLabel = false,
      required,
      disabled,
      className = '',
      showPasswordToggle = false,
      id,
      ...rest
    },
    ref
  ) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const [passwordVisible, setPasswordVisible] = useState(false);
    const canRevealPassword = showPasswordToggle && rest.type === 'password';
    const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

    return (
      <div className={`w-full space-y-1 ${className}`}>
        {label && (
          <label
            htmlFor={inputId}
            className={`block text-caption font-bold text-[var(--appearance-text-primary)] ${hideLabel ? 'sr-only' : ''}`}
          >
            {label}
            {required && <span className="text-status-danger" aria-hidden="true"> *</span>}
          </label>
        )}
        <div className={canRevealPassword ? 'relative' : undefined}>
          <input
            ref={ref}
            id={inputId}
            {...rest}
            required={required}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            type={canRevealPassword && passwordVisible ? 'text' : rest.type}
            className={`w-full h-11 border rounded-standard px-3 ${canRevealPassword ? 'pr-12' : ''} text-body text-[var(--appearance-text-primary)] transition-colors focus:border-[var(--appearance-focus)] disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-[var(--appearance-text-muted)] ${
              error
                ? 'border-[var(--appearance-danger)] bg-[var(--appearance-surface)]'
                : 'border-[var(--appearance-border)] bg-[var(--appearance-surface)]'
            }`}
          />
          {canRevealPassword && (
            <button
              type="button"
              className="absolute inset-y-0 right-0 inline-flex min-h-11 min-w-11 items-center justify-center rounded-r-standard text-[var(--appearance-text-muted)] hover:text-[var(--appearance-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--appearance-focus)] disabled:cursor-not-allowed"
              onClick={() => setPasswordVisible((visible) => !visible)}
              aria-label={passwordVisible ? 'Hide password' : 'Show password'}
              aria-pressed={passwordVisible}
              disabled={disabled}
            >
              {passwordVisible
                ? <EyeOff size={ICON_SIZE.ui} aria-hidden="true" />
                : <Eye size={ICON_SIZE.ui} aria-hidden="true" />}
            </button>
          )}
        </div>
        {error ? (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="flex items-center gap-1.5 text-caption font-bold text-status-danger"
          >
            <AlertCircle size={ICON_SIZE.metadata} aria-hidden="true" />
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="text-caption text-[var(--appearance-text-muted)]">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
