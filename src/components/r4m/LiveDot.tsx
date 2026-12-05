interface LiveDotProps { label?: string; className?: string; }
export default function LiveDot({ label, className = '' }: LiveDotProps) {
  return <span className={['dot', className].filter(Boolean).join(' ')} aria-hidden="true" title={label} />;
}
