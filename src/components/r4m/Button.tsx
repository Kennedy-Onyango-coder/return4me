import type { ButtonHTMLAttributes, ReactNode } from 'react';
export type R4mButtonVariant = 'primary' | 'orange' | 'ghost' | 'light';
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: R4mButtonVariant; arrow?: boolean; children: ReactNode; }
const variants: Record<R4mButtonVariant, string> = { primary: 'btn-p', orange: 'btn-o', ghost: 'btn-g', light: 'btn-l' };
export default function Button({ variant = 'primary', arrow = false, className = '', children, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={['btn', variants[variant], className].filter(Boolean).join(' ')} {...props}>{children}{arrow && <span className="arr" aria-hidden="true">→</span>}</button>;
}
