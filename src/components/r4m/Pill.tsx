import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
export type R4mPillVariant = 'neutral' | 'success' | 'warning' | 'info';
interface PillProps extends HTMLAttributes<HTMLSpanElement> { variant?: R4mPillVariant; children: ReactNode; }
const styles: Record<R4mPillVariant, CSSProperties> = {
  neutral: { background: '#F3EEE2', color: '#3D4D44' },
  success: { background: '#E3EFE6', color: '#145236' },
  warning: { background: '#FCE9D6', color: '#8A3E0B' },
  info: { background: '#E8F0F5', color: '#244D68' },
};
export default function Pill({ variant = 'neutral', className = '', style, children, ...props }: PillProps) {
  return <span className={['pill', className].filter(Boolean).join(' ')} style={{ ...styles[variant], ...style }} {...props}>{children}</span>;
}
