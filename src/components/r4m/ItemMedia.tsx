import { Camera, LockKeyhole } from 'lucide-react';
import Pill from './Pill';
import LiveDot from './LiveDot';
interface ItemMediaProps { sensitive?: boolean; photoUrl?: string | null; photoAlt?: string; statusLabel?: string; showPhotoBadge?: boolean; className?: string; }
/** Public media surface. Sensitive categories never render the supplied photo URL. */
export default function ItemMedia({ sensitive = false, photoUrl, photoAlt = 'Found item photo', statusLabel = 'With approved agent', showPhotoBadge = true, className = '' }: ItemMediaProps) {
  if (sensitive) {
    return (
      <div className={['media', 'sens', className].filter(Boolean).join(' ')} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <svg className="doc" viewBox="0 0 160 100" width="140" height="88" aria-hidden="true">
          <rect x="4" y="4" width="152" height="92" rx="12" fill="none" stroke="#7FB394" strokeWidth="2.5" />
          <rect x="16" y="22" width="36" height="46" rx="6" fill="#16503A" /><circle cx="34" cy="38" r="8" fill="#2C6E50" /><path d="M22 62c3-10 21-10 24 0" fill="#2C6E50" />
          <rect x="62" y="24" width="72" height="6" rx="3" fill="#2C6E50" /><rect x="62" y="38" width="56" height="6" rx="3" fill="#2C6E50" /><rect x="62" y="52" width="64" height="6" rx="3" fill="#2C6E50" /><rect x="16" y="78" width="118" height="6" rx="3" fill="#1E5E44" />
        </svg>
        <Pill variant="warning" className="sensitive-photo-pill" style={{ background: 'rgba(245,162,92,.16)', color: '#F5B37A', border: '1px solid rgba(245,162,92,.35)' }}><LockKeyhole size={13} strokeWidth={2.4} aria-hidden="true" />Photo hidden for privacy</Pill>
        <span className="pill" style={{ position: 'absolute', left: 14, top: 14, background: '#fff', color: '#0B3B26' }}><LiveDot />{statusLabel}</span>
      </div>
    );
  }
  return (
    <div className={['media', 'ph', className].filter(Boolean).join(' ')}>
      {photoUrl ? <img className="obj" src={photoUrl} alt={photoAlt} loading="lazy" /> : null}
      <span className="pill" style={{ position: 'absolute', left: 14, top: 14, background: '#fff', color: '#0B3B26' }}><LiveDot />{statusLabel}</span>
      {showPhotoBadge && photoUrl ? <span className="pill" style={{ position: 'absolute', right: 14, top: 14, background: 'rgba(15,36,25,.75)', color: '#fff' }}><Camera size={13} strokeWidth={2.2} aria-hidden="true" />Finder photo</span> : null}
    </div>
  );
}
