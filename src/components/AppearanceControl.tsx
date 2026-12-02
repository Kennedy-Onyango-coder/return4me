import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  nextAppearancePreference,
  resolveAppearance,
  type AppearancePreference,
} from '../utils/appearancePreference';

interface AppearanceControlProps {
  value: AppearancePreference;
  onChange: (value: AppearancePreference) => void;
  labels: {
    appearance: string;
    light: string;
    dark: string;
    system: string;
  };
}

/**
 * One compact theme action. The parent remains the sole owner of preference
 * state and persistence; system mode is resolved before choosing the next mode.
 */
export default function AppearanceControl({ value, onChange, labels }: AppearanceControlProps) {
  const effectiveAppearance = resolveAppearance(value);
  const isDark = effectiveAppearance === 'dark';
  const prefersReducedMotion = useReducedMotion();
  const Icon = isDark ? Sun : Moon;
  const actionLabel = isDark ? labels.light : labels.dark;

  return (
    <button
      type="button"
      onClick={() => onChange(nextAppearancePreference(value))}
      aria-label={actionLabel}
      aria-pressed={isDark}
      title={actionLabel}
      data-appearance-toggle
      data-effective-appearance={effectiveAppearance}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--appearance-border)] bg-[var(--appearance-surface)] text-[var(--appearance-text-primary)] shadow-sm transition-colors hover:bg-[var(--appearance-surface-muted)] focus-visible:z-10"
    >
      <motion.span
        className="inline-flex items-center justify-center"
        animate={{ rotate: isDark ? 180 : 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
      </motion.span>
      <span className="sr-only">{labels.appearance}</span>
    </button>
  );
}
