import React, { useState, useEffect, useCallback, useRef } from 'react';
import R4mPage from './r4m/R4mPage';
import { translations } from '../types';
import {
  Search, ChevronLeft, ChevronRight, ArrowRight, Pause, Play
} from 'lucide-react';
import Button from './ui/Button';
import SectionHeading from './ui/SectionHeading';
import { ICON_SIZE } from './ui/iconSize';
import { motion, AnimatePresence } from 'motion/react';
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

export default function HomeView(props: HomeViewProps) {
  const {
    setView, categories,
    recentItems, recentItemsLoading, recentItemsError,
    onRetryRecentItems, onOpenItem,
  } = props;
  const t = translations.en;

  // ── ACTIVE COPY LOCALE ───────────────────────────────────────────────────
  // The app ships English copy (the English-only decision, commit e073c8e) and
  // this page adds no language state, storage, control or context: the document
  // language stays `en`. `lang` merely names the locale the strings below
  // resolve for, so every English/Swahili pair lives at its own call site and is
  // resolved in ONE place instead of being scattered as prose.

  type SlideAction = { label: string; view: ViewName };
  interface HeroSlide {
    img: string;
    alt: string;
    eyebrow: string;
    h1: React.ReactNode;
    copy: string;
    primary: SlideAction;
    secondary: SlideAction;
  }

  // ── HERO SLIDESHOW STATE ────────────────────────────────────────────────
  const [current, setCurrent] = useState(0);
  const [heroSearchQuery, setHeroSearchQuery] = useState('');
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  // Keep the motion preference live: operating-system accessibility changes
  // made while this page is open must stop or restore automatic transitions.
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setReducedMotion(preference.matches);
    syncPreference();
    preference.addEventListener('change', syncPreference);
    return () => preference.removeEventListener('change', syncPreference);
  }, []);
  /* WCAG 2.2.2 (Pause, Stop, Hide) — the hero rotates on its own every 6.5s
     and never stopped before, so a visitor reading a slide could be moved off
     it with no way to hold it. Two flags now cover the two honest reasons to
     stop, and neither removes the ability to change slides:
       rotationPaused  — the visitor is reading it (pointer over the region, or
                         keyboard focus inside it); released when they leave.
       rotationStopped — the visitor took control (a dot, an arrow, a swipe or
                         an arrow key): rotation does not resume behind them.
     `prefers-reduced-motion` keeps its existing full pause, unchanged. */
  const [rotationPaused, setRotationPaused] = useState(false);
  // Keep the hero still by default. Visitors can move between slides manually
  // or opt into rotation; reading the opening message never depends on timing.
  const [rotationStopped, setRotationStopped] = useState(true);
  const goToSlide = useCallback((i: number) => {
    setRotationStopped(true);
    setCurrent(((i % 4) + 4) % 4);
  }, []);
  const nextSlide = useCallback(() => goToSlide(current + 1), [goToSlide, current]);
  const prevSlide = useCallback(() => goToSlide(current - 1), [goToSlide, current]);

  // Pause auto-advance for users who prefer reduced motion, while the visitor
  // is reading the hero, and once they have taken control of it.
  useEffect(() => {
    if (reducedMotion || rotationPaused || rotationStopped) return;
    const id = window.setInterval(() => {
      setCurrent((c) => (c + 1) % 4);
    }, 6500);
    return () => window.clearInterval(id);
  }, [reducedMotion, rotationPaused, rotationStopped]);

  const scrollToHowItWorks = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const handleSlideAction = (action: SlideAction) => setView(action.view);

  const handleCarouselKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); nextSlide(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prevSlide(); }
  };

  // Basic mobile swipe (touch) support for the hero slideshow.
  const touchX = React.useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { touchX.current = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 40) {
      if (dx < 0) nextSlide(); else prevSlide();
    }
  };

  // ── HERO STORYLINE ───────────────────────────────────────────────────────
  // Four real Return4me photos tell one story in order:
  //   FIND → REPORT / CONNECT → TRUSTED HANDOVER → SUCCESSFUL RETURN
  const slides: HeroSlide[] = [
    {
      img: 'return4me-hero-found-id-nairobi',
      alt: 'Person finding a lost identification card on a Nairobi street',
      eyebrow: "Kenya's lost & found coordination platform",
      h1: (
        <>
          {'Lost something?'}
          <span className="block mt-2 text-[var(--appearance-accent)]">
            {'Find your way back.'}
          </span>
        </>
      ),
      copy: 'Report lost items, browse found items and collect yours from an approved agent near you. Document photos stay hidden and personal details stay masked.',
      primary: { label: t.ownerBtn, view: 'owner' },
      secondary: { label: t.finderBtn, view: 'finder' },
    },
    {
      img: 'return4me-agent-handover',
      alt: 'Person handing a found item to a Return4me agent',
      eyebrow: 'Trusted handover',
      h1: (
        <>
          {'Safe hands. Real people.'}
          <span className="block text-accent-orange mt-2">
            {'Work with approved Return4me agents who help coordinate item handovers.'}
          </span>
        </>
      ),
      copy: 'Approved agents receive found items and support ownership checks and in-person handovers. A successful return cannot be guaranteed.',
      primary: { label: t.ownerBtn, view: 'owner' },
      secondary: { label: t.finderBtn, view: 'finder' },
    },
    {
      img: 'return4me-app-user-nairobi',
      alt: 'Kenyan user using the Return4me platform on a smartphone',
      eyebrow: 'Digital platform',
      h1: (
        <>
          {'Lost-and-found, made simpler.'}
          <span className="block text-accent-orange mt-2">
            {'Report, verify and follow your journey through Return4me.'}
          </span>
        </>
      ),
      copy: 'Use your phone to report a lost or found item, review updates and follow the coordination process. Recovery is not guaranteed.',
      primary: { label: t.ownerBtn, view: 'owner' },
      secondary: { label: t.finderBtn, view: 'finder' },
    },
    {
      img: 'return4me-successful-return',
      alt: 'Lost item being returned to its owner through Return4me',
      eyebrow: 'Successful returns',
      h1: (
        <>
          {'A path back to what matters.'}
          <span className="block text-accent-orange mt-2">
            {'Report, verify and coordinate a handover through Return4me.'}
          </span>
        </>
      ),
      copy: 'We help people coordinate the steps involved in returning lost property. Return4me cannot guarantee that an item will be recovered.',
      primary: { label: t.ownerBtn, view: 'owner' },
      secondary: { label: t.finderBtn, view: 'finder' },
    },
  ];

  return (
    <R4mPage page="home" className="r4m-home-page w-full">
      {/* ───────── HERO STORY SLIDESHOW ───────── */}
      <section
        role="region"
        aria-roledescription="carousel"
        aria-label={'How Return4me works'}
        onKeyDown={handleCarouselKeyDown}
        tabIndex={-1}
        className="r4m-public-hero r4m-home-hero relative isolate mx-auto mt-8 max-w-7xl overflow-hidden rounded-hero bg-[var(--appearance-background)]"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        /* WCAG 2.2.2 — reading the hero holds it still; leaving it resumes. No
           local focus or outline treatment is added: the region is not a
           control, and focus inside it keeps the single global indicator. */
        onMouseEnter={() => setRotationPaused(true)}
        onMouseLeave={() => setRotationPaused(false)}
        onFocus={() => setRotationPaused(true)}
        onBlur={() => setRotationPaused(false)}
      >
        {/* Crossfading photo layers: FIND, CONNECT, HANDOVER, RETURN */}
        {slides.map((s, i) => {
          const active = i === current;
          return (
            <div
              key={s.img}
              aria-hidden={active ? undefined : true}
              className={`absolute inset-y-0 right-0 w-full md:w-[58%] transition-opacity duration-700 motion-reduce:transition-none ${active ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            >
              <picture className="absolute inset-0">
                <source
                  type="image/webp"
                  srcSet={active ? `/assets/${s.img}-430w.webp 430w, /assets/${s.img}-768w.webp 768w, /assets/${s.img}-1024w.webp 1024w, /assets/${s.img}-1440w.webp 1440w` : undefined}
                  sizes="100vw"
                />
                <img
                  src={active ? `/assets/${s.img}-430w.webp` : undefined}
                  alt={active ? s.alt : ''}
                  width="1672"
                  height="941"
                  loading={active ? 'eager' : 'lazy'}
                  fetchPriority={active ? 'high' : 'low'}
                  decoding="async"
                  className="h-full w-full object-cover object-[58%_center] md:object-center"
                />
              </picture>
              {/* REQUEST 01 — directional scrim (see .r4m-hero-scrim in index.css).
                  Strongest exactly where the headline/copy column sits and fading
                  to nothing across the rest of the frame, so the real Nairobi
                  photograph stays visible while the text keeps a reliable
                  contrast ratio. Deliberately NOT an opaque black rectangle. */}
              <div className="r4m-hero-scrim absolute inset-0" aria-hidden="true" />
              {/* The previous second gradient ("subtle top gradient") was removed:
                  it darkened the TOP of every frame, which is where these
                  photographs are brightest and where no text sits. The vertical
                  stop inside .r4m-hero-scrim now handles the copy/controls
                  contrast deliberately instead. */}
            </div>
          );
        })}

        {/* Mockup overlay cards: public, privacy-safe sample information only. */}
        <div className="r4m-hero-floating r4m-hero-new-item" aria-label="New found item: Paper Punch, with approved agent in Westlands">
          <span className="r4m-hero-floating-icon" aria-hidden="true">↗</span>
          <span><small>New found item</small><strong>Paper Punch</strong><em>With approved agent · Westlands</em></span>
        </div>
        <div className="r4m-hero-floating r4m-hero-private-item" aria-label="National ID Card, personal details masked and photo hidden for privacy">
          <span className="r4m-hero-floating-icon" aria-hidden="true">⌑</span>
          <span><small>National ID Card</small><strong>J•••• W•••• · ••17</strong><em>Photo hidden for privacy</em></span>
        </div>

        {/* Foreground content */}
        <div className="r4m-public-hero-copy relative z-10 mx-auto flex min-h-[500px] w-full max-w-7xl items-center px-5 py-8 sm:min-h-[560px] sm:px-12 sm:py-12 lg:min-h-[640px] lg:py-16">
          <div className="w-full max-w-xl">
            {slides.map((s, i) => {
              const active = i === current;
              return (
                <motion.div
                  key={s.img}
                  initial={{ opacity: 0, y: 12 }}
                  animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                  transition={{ duration: reducedMotion ? 0 : 0.4, ease: 'easeOut' }}
                  className={active ? '' : 'hidden'}
                  /* BATCH 6B — this wrapper is the slide's PANEL: it holds the
                     eyebrow, the <h1>, the copy and both CTAs, which is exactly
                     the content the tablist selects. The background photo layer
                     above is deliberately NOT the panel; it carries no text and
                     no controls.
                     The id is derived ONLY from the slide index — never from
                     `lang`, `s.img` or any translated string — so it is stable
                     across language switches, image changes and re-renders.
                     `aria-labelledby` points back at the owning tab, completing
                     the tab -> panel -> tab relationship the tablist declares
                     with `aria-controls`.
                     `tabIndex={0}` makes the panel reachable by keyboard so a
                     keyboard user can actually read the slide they selected; it
                     receives the global `:focus-visible` ring from index.css, so
                     no bespoke focus styling is introduced here.
                     Hiding is UNCHANGED: inactive panels keep `display:none`
                     via the class above, which already removes them from the
                     accessibility tree. */ 
                  id={`r4m-hero-panel-${i}`}
                  role="tabpanel"
                  aria-labelledby={`r4m-hero-tab-${i}`}
                  tabIndex={0}
                >
                  <div className="r4m-hero-eyebrow mb-4 flex items-center gap-2">
                    <span className="inline-block h-0.5 w-8 bg-accent-orange rounded-full" />
                    <span className="text-caption font-bold uppercase tracking-widest text-[var(--appearance-text-muted)]">{s.eyebrow}</span>
                  </div>
                  {/* UX-01 ladder: page (32/40) → display (40/48) → hero (48/56).
                      The old 3xl/4xl/5xl steps were the same sizes under Tailwind
                      names, with an extra arbitrary leading-[1.1]; the ladder
                      steps carry their own line heights. */}
                  <h1 className="text-hero-display font-extrabold tracking-tight text-[var(--appearance-text-primary)]">
                    {s.h1}
                  </h1>
                  <p className="mt-5 max-w-lg text-hero-copy text-[var(--appearance-text-secondary)]">
                    {s.copy}
                  </p>
                  <form
                    role="search"
                    aria-label="Search found items"
                    onSubmit={(event) => {
                      event.preventDefault();
                      setHeroSearchQuery(heroSearchQuery.trim());
                      document.getElementById('found-items')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
                    }}
                    className="mt-6 flex min-h-[58px] w-full max-w-2xl items-center gap-3 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-2 shadow-floating"
                  >
                    <Search size={ICON_SIZE.emphasis} className="ml-2 shrink-0 text-[var(--appearance-text-muted)]" aria-hidden="true" />
                    <label htmlFor="home-hero-search" className="sr-only">Search found items by item name, reference or public details</label>
                    <input
                      id="home-hero-search"
                      type="search"
                      value={heroSearchQuery}
                      onChange={(event) => setHeroSearchQuery(event.target.value)}
                      placeholder="Name, ID number, plate number or item details"
                      className="min-w-0 flex-1 bg-transparent px-1 py-3 text-body-large text-[var(--appearance-text-primary)] placeholder:text-[var(--appearance-text-muted)]"
                    />
                    <button type="submit" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-standard bg-[var(--appearance-primary)] px-5 text-body font-bold text-[var(--appearance-primary-foreground)] transition-colors hover:bg-[var(--appearance-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2">
                      Search <ArrowRight size={ICON_SIZE.ui} aria-hidden="true" />
                    </button>
                  </form>
                  <a
                    href="#found-items"
                    onClick={(event) => {
                      event.preventDefault();
                      document.getElementById('found-items')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
                    }}
                    className="r4m-home-browse-link mt-3 inline-flex min-h-11 w-fit items-center gap-2 text-body font-bold text-[var(--appearance-primary-foreground)] underline underline-offset-4 transition-colors hover:text-[var(--appearance-accent)] focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    Browse found items <ArrowRight size={ICON_SIZE.ui} aria-hidden="true" />
                  </a>
                  {/* One obvious primary action per slide; the secondary is the
                      subordinate variant on the same rung. Both are the shared
                      Button at `lg` (52px), so the 44px floor is the primitive's
                      and no local min-height/px override restates it. */}
                  <div className="r4m-home-hero-ctas mt-6 flex flex-col gap-3 sm:flex-row">
                    <Button variant="primary" size="lg" onClick={() => handleSlideAction(s.primary)}>
                      {s.primary.label}
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => handleSlideAction(s.secondary)}
                    >
                      {s.secondary.label}
                    </Button>
                  </div>
                  <p className="r4m-hero-disclaimer">Recovery is not guaranteed. Results are masked to protect privacy.</p>
                  <a
                    href="#how-it-works"
                    onClick={(event) => {
                      event.preventDefault();
                      scrollToHowItWorks();
                    }}
                    className="r4m-hero-note mt-2 inline-flex min-h-11 items-center text-body font-semibold text-[var(--appearance-primary)] underline underline-offset-4 decoration-[var(--appearance-primary)]/50 hover:decoration-[var(--appearance-primary)]"
                  >
                    {'How It Works'}
                  </a>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Previous / next controls — 44px targets (UX-03 §11). The colours are
            fixed imagery overlays over the photographs, not theme surfaces. */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label={'Previous slide'}
          className="r4m-hero-arrow absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors motion-reduce:transition-none"
        >
          <ChevronLeft size={ICON_SIZE.feature} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label={'Next slide'}
          className="r4m-hero-arrow absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors motion-reduce:transition-none"
        >
          <ChevronRight size={ICON_SIZE.feature} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setRotationStopped((stopped) => !stopped)}
          aria-label={reducedMotion
            ? 'Automatic slide rotation disabled by reduced motion preference'
            : rotationStopped ? 'Resume slide rotation' : 'Pause slide rotation'}
          aria-pressed={rotationStopped}
          disabled={reducedMotion}
          className="r4m-hero-rotation absolute bottom-2 right-3 z-10 h-11 min-w-11 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors disabled:opacity-60 motion-reduce:transition-none"
        >
          {rotationStopped
            ? <Play size={ICON_SIZE.ui} aria-hidden="true" />
            : <Pause size={ICON_SIZE.ui} aria-hidden="true" />}
        </button>

        {/* BATCH 6A — this `role="tablist"` was the ONLY user-facing or
            accessibility string on the homepage still hard-coded in English.
            Every neighbouring carousel label already localizes off the same
            `lang` prop with this exact ternary (see the carousel region label
            at 256, the previous/next controls at 350/358, and the per-tab
            "Go to slide" labels at 373), so this one was an isolated omission
            rather than a missing capability: a Kiswahili screen-reader user
            heard English for the tab group while every control inside it was
            already Kiswahili.
            No new translation key, architecture, helper, state or prop is
            introduced — this reuses the pattern the file already uses. */}
        <div className="r4m-hero-tabs absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1" role="tablist" aria-label={'Slide indicator'}>
          {slides.map((s, i) => (
            <button
              key={s.img}
              type="button"
              /* BATCH 6B — the tab now carries a stable, index-derived DOM id
                 and names the panel it controls. `key` is a React reconciliation
                 hint and is NOT a DOM id, so it cannot satisfy this. Both ids
                 use the same `i`, giving a deterministic 1:1 pairing.
                 Everything else about the tab is unchanged: its role,
                 `aria-selected`, its bilingual label, its styling and its
                 click behaviour. */ 
              id={`r4m-hero-tab-${i}`}
              onClick={() => goToSlide(i)}
              role="tab"
              aria-selected={i === current}
              aria-controls={`r4m-hero-panel-${i}`}
              aria-label={`Go to slide ${i + 1} of ${slides.length}`}
              aria-current={i === current ? 'true' : undefined}
              /* UX-03 — the tab is a 44px target and the DOT is its child. The
                 dot keeps the size-and-colour difference (never colour alone),
                 which is what the contrast suite pins; the target around it now
                 meets the touch floor instead of being an 8px dot. */
              className="group flex h-11 min-w-11 items-center justify-center rounded-full transition-colors motion-reduce:transition-none hover:bg-white/10"
            >
              <span
                aria-hidden="true"
                className={`rounded-full transition-all duration-300 motion-reduce:transition-none ${i === current ? 'w-8 h-2 bg-accent-orange' : 'w-2 h-2 bg-white/40 hover:bg-white/70'}`}
              />
            </button>
          ))}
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

