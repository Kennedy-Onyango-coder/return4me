import type { MouseEventHandler } from 'react';
import { ArrowRight, CalendarDays, Clock3, MapPin } from 'lucide-react';
import ItemMedia from './ItemMedia';
export interface ItemCardData {
  href: string; title: string; tag: string; description: string; location?: string; foundDate?: string; reportedDate?: string;
  agentName: string; agentArea?: string; agentInitials: string; agentColor?: string; shortCode?: string; photoUrl?: string | null;
  photoAlt?: string; sensitive?: boolean; maskedDescription?: boolean; statusLabel?: string; animationDelay?: string;
}
interface ItemCardProps { item: ItemCardData; className?: string; onNavigate?: MouseEventHandler<HTMLAnchorElement>; }
/** Artboard-shaped public item card; all listing values come from real item data. */
export default function ItemCard({ item, className = '', onNavigate }: ItemCardProps) {
  return (
    <a href={item.href} className={['icard', 'lift', 'rv', className].filter(Boolean).join(' ')} style={item.animationDelay ? { animationDelay: item.animationDelay } : undefined} onClick={onNavigate} aria-label={'View details for ' + item.title}>
      <ItemMedia sensitive={item.sensitive} photoUrl={item.photoUrl} photoAlt={item.photoAlt} statusLabel={item.statusLabel} />
      <div className="ibody">
        <div style={{ fontSize: 11.5, fontWeight: 800, color: '#B65410', textTransform: 'uppercase', letterSpacing: '.08em' }}>{item.tag}</div>
        <h3 className="d" style={{ margin: 0, fontSize: 23, fontWeight: 700 }}>{item.title}</h3>
        <p className={item.maskedDescription ? 'm' : undefined} style={{ margin: 0, fontSize: 14, color: '#56655C' }}>{item.description}</p>
        <ul className="facts">
          {item.location ? <li><MapPin size={16} aria-hidden="true" />{item.location}</li> : null}
          {item.foundDate ? <li><CalendarDays size={16} aria-hidden="true" />{item.foundDate}</li> : null}
          {item.reportedDate ? <li><Clock3 size={16} aria-hidden="true" />{item.reportedDate}</li> : null}
        </ul>
        <div className="agent"><div className="av" style={{ background: item.agentColor || '#0B3B26' }}>{item.agentInitials}</div><div style={{ minWidth: 0 }}><div style={{ fontSize: 13.5, fontWeight: 700 }}>Held by {item.agentName}</div>{item.agentArea ? <div style={{ fontSize: 12.5, color: '#56655C' }}>Agent area: {item.agentArea}</div> : null}</div></div>
      </div>
      <div className="ifoot"><span>View item details</span><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{item.shortCode ? <span className="m" style={{ fontSize: 12.5, color: '#56655C' }}>{item.shortCode}</span> : null}<ArrowRight className="arr" size={16} strokeWidth={2.4} aria-hidden="true" /></span></div>
    </a>
  );
}
