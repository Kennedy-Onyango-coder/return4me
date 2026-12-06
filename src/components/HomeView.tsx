import React, { useState, useEffect } from 'react';
import R4mPage from './r4m/R4mPage';
import HomeMockupSections from './HomeMockupSections';

type ViewName = 'home' | 'finder' | 'owner' | 'agent' | 'admin' | 'terms' | 'privacy' | 'signin' | 'becomeAgent';

interface HomeViewProps {
  setView: (view: ViewName) => void;
  categories: any[];
  activeAgentsCount: number | null;
  /** Complete privacy-masked public found-item result set; the marketplace paginates locally. */
  recentItems: any[];
  recentItemsLoading: boolean;
  recentItemsError: boolean;
  /** Batch 4 — the discovery error state's "Try Again" control re-invokes the
   *  SAME existing App-level fetchRecentItems() that populates the list on
   *  mount, on return-to-home and on the 45s poll. No second fetch
   *  implementation and no page reload: App owns the request, the abort
   *  controller, the overlap guard and the loading/error state model, and this
   *  only re-invokes it. Optional so the surface still renders without it. */
  onRetryRecentItems?: () => void;
  /** Phase 7B: opens the public item-detail route (/item/:id) for a found
   *  item. Cards are real links, so middle-click / open-in-new-tab / keyboard
   *  activation keep working. */
  onOpenItem: (itemId: string) => void;
}

/**
 * Public Home page.
 *
 * GROUP A ARTBOARD PORT — the markup below is the approved Main artboard
 * (`design/return4me-design-handoff/reference/jsx/Main--default.tsx`, state
 * "default"): brand `.wrap` grid, the 32px dark hero panel with the cinematic
 * `.heroimg`/`.scrim` pair, the two floating `.bob` notification cards, the
 * `.search` bar and the two journey CTAs. Everything the page DOES is
 * unchanged: App still owns the session, the item feed, the retry handler and
 * every route, and this component still only forwards `setView`, the search
 * query and `onOpenItem`.
 *
 * The artboard's entrance motion (`.rv`/`.d1`/`.bob`, plus its
 * `prefers-reduced-motion` block in `styles/r4m-ui.base.css`) replaces the
 * previous `motion/react` wrappers, so the animation is now declared once in
 * CSS and the component ships no animation code at all.
 */
export default function HomeView(props: HomeViewProps) {
  const {
    setView, categories,
    recentItems, recentItemsLoading, recentItemsError,
    onRetryRecentItems, onOpenItem,
  } = props;

  const [heroSearchQuery, setHeroSearchQuery] = useState('');
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  // Keep the motion preference live: an operating-system accessibility change
  // made while this page is open must change how the page scrolls.
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setReducedMotion(preference.matches);
    syncPreference();
    preference.addEventListener('change', syncPreference);
    return () => preference.removeEventListener('change', syncPreference);
  }, []);

  const scrollToFoundItems = () => {
    document.getElementById('found-items')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <R4mPage page="home" className="r4m-home-page w-full">
      <section className="wrap" style={{ paddingTop: '28px' }}>
        <div style={{ position: 'relative', borderRadius: '32px', overflow: 'hidden', minHeight: '640px', display: 'flex', alignItems: 'center', background: '#0B3B26' }}>
          <img
            className="heroimg"
            src="/assets/return4me-hero-found-id-nairobi-1440w.webp"
            srcSet="/assets/return4me-hero-found-id-nairobi-430w.webp 430w, /assets/return4me-hero-found-id-nairobi-768w.webp 768w, /assets/return4me-hero-found-id-nairobi-1024w.webp 1024w, /assets/return4me-hero-found-id-nairobi-1440w.webp 1440w"
            sizes="(max-width: 760px) 100vw, 1216px"
            alt="A passer-by picking up a Kenyan national ID card from a Nairobi pavement"
            width="1672"
            height="941"
            fetchPriority="high"
            decoding="async"
            style={{ position: 'absolute', inset: '0' }}
          />
          <div className="scrim" aria-hidden="true" />
          <div style={{ position: 'relative', padding: '64px', maxWidth: '700px', display: 'flex', flexDirection: 'column', gap: '24px', color: '#fff' }}>
            <div className="rv" style={{ display: 'inline-flex', alignSelf: 'flex-start', alignItems: 'center', gap: '10px', padding: '8px 14px', borderRadius: '999px', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)', fontSize: '13px', fontWeight: '700' }}>
              <span className="dot" />
              {"Kenya's lost & found coordination platform"}
            </div>
            <h1 className="d rv d1" style={{ margin: '0', fontSize: '72px', lineHeight: '.98', fontWeight: '800' }}>
              Lost something?
              <br />
              <span style={{ color: '#F5A25C' }}>Find your way back.</span>
            </h1>
            <p className="rv d2" style={{ margin: '0', fontSize: '19px', lineHeight: '1.6', color: '#DCEBE1', maxWidth: '560px' }}>
              Report lost items, browse found items and collect yours from an approved agent near you. Document photos stay hidden and personal details stay masked.
            </p>
            <form
              className="search rv d3"
              role="search"
              aria-label="Search found items"
              onSubmit={(event) => {
                event.preventDefault();
                scrollToFoundItems();
              }}
            >
              {/* Visually hidden with the standard clip pattern rather than a
                  -9999px offset, so no box extends past the viewport edge while
                  the label stays fully available to assistive technology. */}
              <label htmlFor="home-hero-search" className="sr-only">Search found items</label>
              <div style={{ display: 'flex', alignItems: 'center', paddingLeft: '12px', color: '#6B786F' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </div>
              <input
                id="home-hero-search"
                className="in"
                type="search"
                value={heroSearchQuery}
                onChange={(event) => setHeroSearchQuery(event.target.value)}
                placeholder="Name, ID number, plate number or item details"
              />
              {/* The artboard draws this control as its Browse link; here it is
                  the form's submit button, because the field above is a live
                  search input and a button is what actually submits it. */}
              <button type="submit" className="btn btn-p" style={{ minHeight: '50px' }}>
                Search
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </form>
            <div className="rv d4" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-o" onClick={() => setView('owner')}>I lost something</button>
              <button type="button" className="btn btn-l" onClick={() => setView('finder')}>I found something</button>
            </div>
            <p className="rv d5" style={{ margin: '0', fontSize: '13px', color: '#A9C4B3' }}>
              Recovery is not guaranteed. Results are masked to protect privacy.
            </p>
          </div>
          {/* The artboard's two sample notifications: public, privacy-safe copy
              only, no record data, so they stay static marketing content. */}
          <div className="bob" style={{ position: 'absolute', right: '48px', top: '64px', width: '290px', padding: '16px', borderRadius: '18px', background: 'rgba(255,255,255,.96)', boxShadow: '0 24px 50px -20px rgba(0,0,0,.5)', display: 'flex', gap: '12px', alignItems: 'center' }} aria-label="Example notification: new found item, Paper Punch, with an approved agent in Westlands">
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#E3EFE6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0B3B26', flex: 'none' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <path d="m3 9 2.5-5h13L21 9" />
                <path d="M12 13v4" />
              </svg>
            </div>
            <div style={{ minWidth: '0' }}>
              <div style={{ fontSize: '12px', fontWeight: '700', color: '#B65410' }}>New found item</div>
              <div style={{ fontWeight: '800', fontSize: '15px' }}>Paper Punch</div>
              <div style={{ fontSize: '12.5px', color: '#56655C' }}>With approved agent &middot; Westlands</div>
            </div>
          </div>
          <div className="bob2" style={{ position: 'absolute', right: '120px', bottom: '56px', width: '270px', padding: '16px', borderRadius: '18px', background: '#0B3B26', color: '#fff', border: '1px solid rgba(255,255,255,.18)', boxShadow: '0 24px 50px -20px rgba(0,0,0,.6)', display: 'flex', gap: '12px', alignItems: 'center' }} aria-label="Example masked record: National ID Card, name and number masked, photo hidden for privacy">
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: 'rgba(245,162,92,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F5A25C', flex: 'none' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: '800', fontSize: '15px' }}>National ID Card</div>
              <div className="m" style={{ fontSize: '12.5px', color: '#A9C4B3' }}>J&bull;&bull;&bull;&bull; W&bull;&bull;&bull;&bull; &middot; &bull;&bull;17</div>
              <div style={{ fontSize: '12px', color: '#A9C4B3' }}>Photo hidden for privacy</div>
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
