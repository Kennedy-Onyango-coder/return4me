import React, { useState } from 'react';
import { LockKeyhole, Package, Search } from 'lucide-react';
import HomeMockupSections from './HomeMockupSections';
import Button from './r4m/Button';
import LiveDot from './r4m/LiveDot';
import R4mPage from './r4m/R4mPage';

type ViewName = 'home' | 'finder' | 'owner' | 'agent' | 'admin' | 'terms' | 'privacy' | 'signin' | 'becomeAgent';

interface HomeViewProps {
  setView: (view: ViewName) => void;
  categories: any[];
  activeAgentsCount: number | null;
  recentItems: any[];
  recentItemsLoading: boolean;
  recentItemsError: boolean;
  onRetryRecentItems?: () => void;
  onOpenItem: (itemId: string) => void;
}

/** Main artboard Home surface. Live data and all navigation remain App-owned. */
export default function HomeView({
  setView,
  categories,
  recentItems,
  recentItemsLoading,
  recentItemsError,
  onRetryRecentItems,
  onOpenItem,
}: HomeViewProps) {
  const [heroSearchQuery, setHeroSearchQuery] = useState('');
  const latestItem = recentItems[0];
  const latestSensitive = latestItem ? latestItem.is_sensitive_document !== false : true;
  const latestCategory = latestItem
    ? categories.find((category: any) => category.id === latestItem.category_id)?.name_en || 'Found item'
    : 'Found item';
  const latestTitle = latestItem && !latestSensitive && typeof latestItem.item_name === 'string' && latestItem.item_name.trim()
    ? latestItem.item_name.trim()
    : latestCategory;
  const latestLocation = latestItem
    ? [latestItem.agent?.rough_area, latestItem.administrative_unit_name, latestItem.found_county].filter(Boolean).slice(0, 2).join(' · ')
    : '';

  return (
    <R4mPage page="home" className="r4m-home-page w-full">
      <section className="wrap" style={{ paddingTop: 28 }}>
        <div style={{ position: 'relative', borderRadius: 32, overflow: 'hidden', minHeight: 640, display: 'flex', alignItems: 'center', background: '#0B3B26' }}>
          <img
            className="heroimg"
            src="/assets/return4me-hero-found-id-nairobi-1440w.webp"
            alt="A passer-by picking up a Kenyan national ID card from a Nairobi pavement"
            width="1440"
            height="810"
            fetchPriority="high"
            decoding="async"
            style={{ position: 'absolute', inset: 0 }}
          />
          <div className="scrim" aria-hidden="true" />
          <div style={{ position: 'relative', padding: 64, maxWidth: 700, display: 'flex', flexDirection: 'column', gap: 24, color: '#fff' }}>
            <div className="rv" style={{ display: 'inline-flex', alignSelf: 'flex-start', alignItems: 'center', gap: 10, padding: '8px 14px', borderRadius: 999, background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)', fontSize: 13, fontWeight: 700 }}>
              <LiveDot />
              Kenya's lost &amp; found coordination platform
            </div>
            <h1 className="d rv d1" style={{ margin: 0, fontSize: 72, lineHeight: .98, fontWeight: 800 }}>
              Lost something?<br /><span style={{ color: '#F5A25C' }}>Find your way back.</span>
            </h1>
            <p className="rv d2" style={{ margin: 0, fontSize: 19, lineHeight: 1.6, color: '#DCEBE1', maxWidth: 560 }}>
              Report lost items, browse found items and collect yours from an approved agent near you. Document photos stay hidden and personal details stay masked.
            </p>
            <form
              className="search rv d3"
              role="search"
              aria-label="Search found items"
              onSubmit={(event) => {
                event.preventDefault();
                setHeroSearchQuery(heroSearchQuery.trim());
                document.getElementById('found-items')?.scrollIntoView({
                  behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                });
              }}
            >
              <label htmlFor="home-hero-search" className="sr-only">Search found items</label>
              <div style={{ display: 'flex', alignItems: 'center', paddingLeft: 12, color: '#6B786F' }}>
                <Search size={20} aria-hidden="true" />
              </div>
              <input
                id="home-hero-search"
                className="in"
                value={heroSearchQuery}
                onChange={(event) => setHeroSearchQuery(event.target.value)}
                placeholder="Name, ID number, plate number or item details"
              />
              <Button type="submit" variant="primary" arrow style={{ minHeight: 50 }}>Search</Button>
            </form>
            <div className="rv d4" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Button variant="orange" onClick={() => setView('owner')}>I lost something</Button>
              <Button variant="light" onClick={() => setView('finder')}>I found something</Button>
            </div>
            <p className="rv d5" style={{ margin: 0, fontSize: 13, color: '#A9C4B3' }}>
              Recovery is not guaranteed. Results are masked to protect privacy.
            </p>
          </div>
          {!recentItemsLoading && latestItem && (
            <div className="bob" style={{ position: 'absolute', right: 48, top: 64, width: 290, padding: 16, borderRadius: 18, background: 'rgba(255,255,255,.96)', boxShadow: '0 24px 50px -20px rgba(0,0,0,.5)', display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ width: 46, height: 46, borderRadius: 12, background: '#E3EFE6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0B3B26', flex: 'none' }}>
                <Package size={22} aria-hidden="true" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#B65410' }}>New found item</div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>{latestTitle}</div>
                <div style={{ fontSize: 12.5, color: '#56655C' }}>With approved agent{latestLocation ? ` · ${latestLocation}` : ''}</div>
              </div>
            </div>
          )}
          <div className="bob2" style={{ position: 'absolute', right: 120, bottom: 56, width: 270, padding: 16, borderRadius: 18, background: '#0B3B26', color: '#fff', border: '1px solid rgba(255,255,255,.18)', boxShadow: '0 24px 50px -20px rgba(0,0,0,.6)', display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: 'rgba(245,162,92,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F5A25C', flex: 'none' }}>
              <LockKeyhole size={22} aria-hidden="true" />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>Sensitive documents</div>
              <div className="m" style={{ fontSize: 12.5, color: '#A9C4B3' }}>Personal details masked</div>
              <div style={{ fontSize: 12, color: '#A9C4B3' }}>Photo hidden for privacy</div>
            </div>
          </div>
        </div>
      </section>

      <HomeMockupSections
        setView={setView}
        categories={categories}
        recentItems={recentItems}
        recentItemsLoading={recentItemsLoading}
        recentItemsError={recentItemsError}
        onRetryRecentItems={onRetryRecentItems}
        onOpenItem={onOpenItem}
        searchRequest={heroSearchQuery}
      />
    </R4mPage>
  );
}
