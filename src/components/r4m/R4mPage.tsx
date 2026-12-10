import type { PropsWithChildren } from 'react';
export type R4mPageName = 'shell' | 'home' | 'browse' | 'item' | 'report-lost' | 'report-found' | 'become-agent' | 'auth' | 'account' | 'agent' | 'admin' | 'staff-auth' | 'support';
interface R4mPageProps extends PropsWithChildren { page: R4mPageName; className?: string; pageKey?: string; }
/** Scoped root for pages migrated from the approved Return4me artboards. */
export default function R4mPage({ page, className = '', pageKey, children }: R4mPageProps) {
  return (
    <div className={['r4m-ui', className].filter(Boolean).join(' ')} data-r4m-page={page} style={{ minHeight: '100vh', overflowX: 'hidden' }}>
      {pageKey ? <div key={pageKey} className="r4m-page-content">{children}</div> : children}
    </div>
  );
}
