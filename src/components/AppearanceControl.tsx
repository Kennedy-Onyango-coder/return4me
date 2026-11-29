import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { AppearancePreference } from '../utils/appearancePreference';

interface AppearanceControlProps {
  value: AppearancePreference;
  onChange: (value: AppearancePreference) => void;
  labels: {
    appearance: string;
    light: string;
    dark: string;
    system: string;
  };
  /** Drawer uses the full width; header trays remain compact. */
  minWidth?: string;
  fullWidth?: boolean;
}

/**
 * A compact, accessible three-way appearance switch.
 * The parent remains the sole owner of preference state and persistence.
 */
export default function AppearanceControl({
  value,
  onChange,
  labels,
  fullWidth = false,
  minWidth = 'min-w-[9.5rem]',
}: AppearanceControlProps) {
  const options = [
    { value: 'light' as const, label: labels.light, Icon: Sun },
    { value: 'dark' as const, label: labels.dark, Icon: Moon },
    { value: 'system' as const, label: labels.system, Icon: Monitor },
  ];

  return (
    <div
      className={`flex items-center rounded-full border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-1 ${fullWidth ? 'w-full' : `w-auto ${minWidth}`}`}
      data-appearance-control
      role="group"
      aria-label={labels.appearance}
    >
      {options.map(({ value: option, label, Icon }) => {
        const selected = value === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-label={label}
            aria-pressed={selected}
            title={label}
            data-appearance-option={option}
            className={`inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-2 text-body font-semibold transition-colors focus-visible:z-10 ${selected
              ? 'bg-[var(--appearance-primary)] text-[var(--appearance-primary-foreground)] shadow-raised'
              : 'text-[var(--appearance-text-muted)] hover:bg-[var(--appearance-surface-muted)] hover:text-[var(--appearance-text-primary)]'}`}
          >
            <Icon size={16} aria-hidden="true" />
            {fullWidth && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
