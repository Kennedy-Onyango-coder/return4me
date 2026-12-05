import React, { useState, useEffect, useCallback, useRef } from 'react';
import { translations } from '../types';
import {
  Search, MapPin, ShieldCheck, Lock,
  Users, ChevronLeft, ChevronRight,
  ScanLine, Smartphone, CheckCircle, ArrowRight, Clock, Monitor, Store,
  Pause, Play
} from 'lucide-react';
import Button from './ui/Button';
import SectionHeading from './ui/SectionHeading';
import { ICON_SIZE } from './ui/iconSize';
import { motion, AnimatePresence } from 'motion/react';
import { formatActiveAgentCount } from '../utils/agentCountLabel';
import HomeMarketplace from './HomeMarketplace';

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
    activeAgentsCount, recentItems, recentItemsLoading, recentItemsError,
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
      eyebrow: 'Return4me',
      h1: (
        <>
          {'Lost or found something?'}
          <span className="block mt-2 text-[var(--appearance-accent)]">
            {'Start with the next step.'}
          </span>
        </>
      ),
      copy: 'Browse found items held by approved agents or report something you have found. Ownership checks and in-person handovers are coordinated through Return4me. Recovery is not guaranteed.',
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

  // ── HOW IT WORKS STEPS ──────────────────────────────────────────────────
  const steps = [
    {
      title: 'Search or report',
      desc: 'Browse found items held by approved agents, or submit a report for something you have found.',
    },
    {
      title: 'Verify ownership',
      desc: 'If you recognise an item, follow the private claim process and provide the information needed to verify that it belongs to you.',
    },
    {
      title: 'Review the fee',
      desc: 'M-Pesa supports applicable fees. Any applicable claim fee is shown before payment.',
    },
    {
      title: 'Collect in person',
      desc: 'Complete the handover with the assigned approved agent after the ownership checks are complete.',
    },
  ];

  return (
    <div className="w-full">
      {/* ───────── HERO STORY SLIDESHOW ───────── */}
      <section
        role="region"
        aria-roledescription="carousel"
        aria-label={'How Return4me works'}
        onKeyDown={handleCarouselKeyDown}
        tabIndex={-1}
        className="relative isolate mx-auto mt-7 max-w-7xl overflow-hidden rounded-hero bg-[var(--appearance-background)]"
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

        {/* Foreground content */}
        <div className="relative z-10 mx-auto flex min-h-[500px] w-full max-w-7xl items-center px-5 py-9 sm:min-h-[560px] sm:px-12 sm:py-12 lg:min-h-[640px] lg:py-16">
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
                  <div className="mb-4 flex items-center gap-2">
                    <span className="inline-block h-0.5 w-8 bg-accent-orange rounded-full" />
                    <span className="text-caption font-bold uppercase tracking-widest text-[var(--appearance-text-muted)]">{s.eyebrow}</span>
                  </div>
                  {/* UX-01 ladder: page (32/40) → display (40/48) → hero (48/56).
                      The old 3xl/4xl/5xl steps were the same sizes under Tailwind
                      names, with an extra arbitrary leading-[1.1]; the ladder
                      steps carry their own line heights. */}
                  <h1 className="text-[clamp(2.75rem,5vw,4.5rem)] font-extrabold leading-[0.98] tracking-tight text-[var(--appearance-text-primary)]">
                    {s.h1}
                  </h1>
                  <p className="mt-5 max-w-lg text-[17px] leading-[1.6] text-[var(--appearance-text-secondary)] sm:text-[19px]">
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
                      placeholder="Item name, reference or public identifying details"
                      className="min-w-0 flex-1 bg-transparent px-1 py-3 text-body-large text-[var(--appearance-text-primary)] outline-none placeholder:text-[var(--appearance-text-muted)]"
                    />
                    <button type="submit" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-standard bg-[var(--appearance-primary)] px-5 text-body font-bold text-[var(--appearance-primary-foreground)] transition-colors hover:bg-[var(--appearance-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2">
                      Search <ArrowRight size={ICON_SIZE.ui} aria-hidden="true" />
                    </button>
                  </form>
                  {/* One obvious primary action per slide; the secondary is the
                      subordinate variant on the same rung. Both are the shared
                      Button at `lg` (52px), so the 44px floor is the primitive's
                      and no local min-height/px override restates it. */}
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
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
                  <a
                    href="#how-it-works"
                    onClick={(event) => {
                      event.preventDefault();
                      scrollToHowItWorks();
                    }}
                    className="mt-2 inline-flex min-h-11 items-center text-body font-semibold text-[var(--appearance-primary)] underline underline-offset-4 decoration-[var(--appearance-primary)]/50 hover:decoration-[var(--appearance-primary)]"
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
          className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors motion-reduce:transition-none"
        >
          <ChevronLeft size={ICON_SIZE.feature} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label={'Next slide'}
          className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors motion-reduce:transition-none"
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
          className="absolute bottom-2 right-3 z-10 h-11 min-w-11 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors disabled:opacity-60 motion-reduce:transition-none"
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
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1" role="tablist" aria-label={'Slide indicator'}>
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

      {/* ───────── TRUST STRIP ───────── */}
      <section className="bg-[var(--appearance-surface)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-12 py-5">
          {/* A real list, because the strip is a set of parallel guarantees and a
              screen reader should hear "list, 4 items" rather than four
              undifferentiated phrases. `role="list"` restores the semantics that
              Tailwind Preflight's `list-style: none` removes in Safari/VoiceOver.
              The flex classes are unchanged, so the visual layout is identical. */}
          <ul role="list" className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-caption sm:text-body font-semibold text-[var(--appearance-text-muted)]">
            <li className="flex items-center gap-2">
              <ShieldCheck size={ICON_SIZE.ui} className="text-status-success" aria-hidden="true" />
              {'Vetted Agents Only'}
            </li>
            <li className="flex items-center gap-2">
              <Users size={ICON_SIZE.ui} className="text-status-success" aria-hidden="true" />
              {/* TRUTHFUL COUNT — a real number when App has one, and a claim
                  that is only ever a location when it does not. The previous
                  fallback ("Growing Agent Network") asserted growth the homepage
                  cannot observe: there is no historical series behind it, so it
                  was a marketing claim dressed as data. "Agent network in Kenya"
                  says where the network operates — the one thing this page can
                  state without a number.

                  The guard lives in `formatActiveAgentCount` and accepts
                  `unknown`, because the value is unvalidated JSON from
                  `/api/stats`: the old inline `!== null` check let `undefined`
                  through and printed "undefined Active Agents". Only a finite,
                  non-negative number is ever rendered as a count; nothing is
                  defaulted, rounded or invented to fill the strip. */}
              {formatActiveAgentCount(activeAgentsCount)}
            </li>
            <li className="flex items-center gap-2">
              <Lock size={ICON_SIZE.ui} className="text-status-success" aria-hidden="true" />
              {'In-person handovers'}
            </li>
          </ul>
        </div>
      </section>

      <HomeMarketplace
        categories={categories}
        items={recentItems}
        loading={recentItemsLoading}
        error={recentItemsError}
        onRetry={onRetryRecentItems}
        onOpenItem={onOpenItem}
        onReportLost={() => setView('owner')}
        onReportFound={() => setView('finder')}
        searchRequest={heroSearchQuery}
      />

      {/* ───────── HOW IT WORKS ───────── */}
      {/* BATCH 6C — this section keeps its existing scroll anchor, which the
          hero's "How It Works" secondary scrolls to and a Batch 4 test pins.
          The new heading id serves a DIFFERENT purpose — it names the section
          for assistive tech — so the two coexist deliberately and neither
          replaces the other. (The comment deliberately avoids quoting the
          anchor's literal attribute: Batch 4 asserts every `id=` and `titleId=`
          on this page is unique, and a comment repeating it would read as a
          duplicate.) */}
      <section id="how-it-works" aria-labelledby="how-heading" className="bg-[var(--appearance-background)] py-14 sm:py-20 border-t border-[var(--appearance-border)] scroll-mt-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            {/* Image left — the physical handover */}
            <div className="relative order-1 overflow-hidden rounded-hero shadow-floating">
              <img
                src="/assets/return4me-agent-handover-1024w.webp"
                srcSet="/assets/return4me-agent-handover-430w.webp 430w, /assets/return4me-agent-handover-768w.webp 768w, /assets/return4me-agent-handover-1024w.webp 1024w, /assets/return4me-agent-handover-1440w.webp 1440w"
                sizes="(min-width:1024px) 45vw, 100vw"
                alt={'Person handing a found item to a Return4me agent'}
                width="1672"
                height="941"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover aspect-[4/3]"
              />
            </div>
            {/* Steps right */}
            <div className="order-2">
              <SectionHeading
                titleId="how-heading"
                titleClassName="text-section"
                eyebrow={'How it works'}
                title={'Four simple steps'}
                description={'From reporting to a verified in-person handover, here is what to expect.'}
              />
              <ol className="mt-6 space-y-5">
                {steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-4">
                    {/* UX-03 — the step number was white on the brand ORANGE,
                        which measures 2.78:1 (below AA for any text size) and
                        was the only place on the page where orange carried a
                        label. It is now the semantic primary pair: the deep
                        brand green with its own foreground in the light theme,
                        and the light green with dark ink in the dark theme. */}
                    <span className="w-8 h-8 rounded-full bg-[var(--appearance-primary)] text-[var(--appearance-primary-foreground)] text-caption font-extrabold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-body font-semibold text-[var(--appearance-text-primary)]">{step.title}</p>
                      <p className="mt-1 text-small text-[var(--appearance-text-muted)] leading-relaxed">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── EARN & RETURN MARKETING ───────── */}
      {/* BATCH 6C — hand-written <h2>, so the id goes on the heading element
          itself and the section is named from it. */}
      <section aria-labelledby="earn-heading" className="bg-[var(--appearance-surface)] py-14 sm:py-20 border-t border-[var(--appearance-border)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Image area */}
            <div className="order-2 lg:order-1">
              <div className="aspect-[4/3] bg-[var(--appearance-surface-muted)] rounded-xl overflow-hidden flex items-center justify-center">
                <img
                  src="/assets/return4me-earn-and-return.webp"
                  alt={'A Return4me agent safely returning a found item to its owner'}
                  width="1672"
                  height="941"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>

            {/* Content area */}
            <div className="order-1 lg:order-2">
              <h2 id="earn-heading" className="text-section font-bold tracking-tight text-[var(--appearance-text-primary)]">
                {'Found something? Help it find its way home.'}
              </h2>
              <p className="mt-4 text-body sm:text-body-large text-[var(--appearance-text-muted)] leading-relaxed">
                {"Every lost item has a story. Every person who finds something has an opportunity to make a difference — and be rewarded for doing the right thing."}
              </p>

              <div className="mt-8 space-y-6">
                {/* If you find something */}
                <div>
                  {/* UX-03 — the two core intents are SUB-HEADINGS now (16px bold,
                      sentence case) instead of 14px upper-case labels, so a
                      visitor can tell "I found something" from "I lost
                      something" at a glance. Text unchanged. */}
                  <h3 className="text-body-large font-bold text-[var(--appearance-text-primary)]">
                    {"If you find something"}
                  </h3>
                  <p className="mt-2 text-body text-[var(--appearance-text-muted)] leading-relaxed">
                    {"Found someone's ID, phone, bag, certificate or other belonging? Don't leave it behind. Report it on Return4me and give its owner a chance to get it back."}
                  </p>
                  <p className="mt-2 text-body text-[var(--appearance-text-muted)]">
                    {"Successful finders can earn when a reported item is safely returned."}
                  </p>
                  <div className="mt-4">
                    {/* BATCH 5 (MF-5) — the visual hierarchy was inverted: this
                        found-item REPORT was the loudest button on the page
                        (accent) while the lost-item SEARCH beside it was quiet
                        (primary). `accent` is documented in ui/Button.tsx as
                        reserved for the financial / recovery CTAs (claim & pay,
                        submit report) — reporting a found item is neither, and
                        the lost journey is the one this page is built around.
                        CALLER-SIDE ONLY: the shared Button is unmodified, and
                        `Search Found Items` below remains `primary` at /lost. */}
                    <Button variant="outline" size="lg" onClick={() => setView('finder')}>
                      <MapPin size={ICON_SIZE.emphasis} aria-hidden="true" />
                      {/* BATCH 5 (MF-4) — "Report Something Found" was a private
                          synonym for the destination the Navbar, the four-roles
                          card and the Final CTA all label `t.finderBtn`.
                          LABEL ONLY: destination still `finder` -> /found. */}
                      {t.finderBtn}
                    </Button>
                  </div>
                </div>

                {/* If you lose something */}
                <div>
                  <h3 className="text-body-large font-bold text-[var(--appearance-text-primary)]">
                    {"If you lose something"}
                  </h3>
                  <p className="mt-2 text-body text-[var(--appearance-text-muted)] leading-relaxed">
                    {"Lost something important? Search the items our agents are holding. If yours has been found, you can claim it and collect it in person."}
                  </p>
                  <div className="mt-4">
                    <Button variant="primary" size="lg" onClick={() => setView('owner')}>
                      <Search size={ICON_SIZE.emphasis} aria-hidden="true" />
                      {'Search Found Items'}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Closing brand message */}
              <div className="mt-10 pt-6 border-t border-[var(--appearance-border)]">
                <p className="text-body text-[var(--appearance-text-primary)] leading-relaxed">
                  {'Lost something? Search for it.'}
                  <br />
                  {'Found something? Give it a chance to get home.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── DIGITAL PLATFORM ───────── */}
      {/* BATCH 6C — the section is named from its own visible <h2> rather than
          an `aria-label`, so assistive tech reads the same words a sighted user
          does, in whichever language is active. */}
      <section aria-labelledby="platform-heading" className="bg-[var(--appearance-surface)] py-14 sm:py-20 border-t border-[var(--appearance-border)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            {/* Text left */}
            <div>
              <SectionHeading
                titleId="platform-heading"
                titleClassName="text-section"
                eyebrow={'Privacy and safety'}
                title={'Your details are not a public listing.'}
                description={'Return4me shares only the information needed to help someone recognise an item, while keeping personal details and sensitive documents protected.'}
              />
              <ul className="mt-6 space-y-3 text-body font-semibold text-[var(--appearance-text-primary)]">
          {[
            'Public listings show only limited item details',
            'Sensitive document names and original photos stay private',
            'Finder and claimant contact details are not published',
            'Ownership checks take place through the private claim process',
            'In-person handovers are completed through approved agents',
          ].map((ft) => (
            <li key={ft} className="flex items-center gap-3">
              <span className="inline-block h-2 w-2 rounded-full bg-accent-orange shrink-0" aria-hidden="true" />
              {ft}
            </li>
          ))}
        </ul>
      </div>
      {/* Image right — the app/platform experience */}
      <div className="relative">
        <div className="overflow-hidden rounded-hero shadow-floating">
          <img
            src="/assets/return4me-app-user-nairobi-1024w.webp"
            srcSet="/assets/return4me-app-user-nairobi-430w.webp 430w, /assets/return4me-app-user-nairobi-768w.webp 768w, /assets/return4me-app-user-nairobi-1024w.webp 1024w, /assets/return4me-app-user-nairobi-1440w.webp 1440w"
            sizes="(min-width:1024px) 45vw, 100vw"
            alt={'Kenyan user using the Return4me platform on a smartphone'}
            width="1672"
            height="941"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover aspect-[4/3]"
          />
        </div>
      </div>
    </div>
  </div>
</section>

      {/* ───────── REQUEST 03 — WHAT RETURN4ME IS FOR ─────────
          Marketing for the four audiences that make the ecosystem work: people
          who lost something, people who found something, Agents, and the
          venues/businesses that can host a handover. Every sentence describes a
          capability the backend actually has, and NO figure is claimed that the
          product does not define — there are no earnings averages, no agent
          counts, no recovery totals and no guarantees. Agent economics are
          described exactly as BecomeAgentView describes them ("a share of the
          recovery fee"), never as an amount. */}
      <section aria-labelledby="roles-heading" className="bg-[var(--appearance-background)] py-14 sm:py-20 border-t border-[var(--appearance-border)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-12">
          <SectionHeading
            titleId="roles-heading"
            eyebrow={'How it fits together'}
            title={'One network, four roles'}
            description={'Return4me connects the person who lost something, the person who found it and the approved agent through one verified process — without publishing private contact details.'}
          />

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="border border-[var(--appearance-border)] rounded-panel bg-[var(--appearance-surface)] p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-small bg-primary-green/10">
                <Search size={ICON_SIZE.heading} className="text-[var(--appearance-text-primary)]" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-body-large font-bold text-[var(--appearance-text-primary)]">
                {'Lost something?'}
              </h3>
              <p className="mt-2 text-body text-[var(--appearance-text-muted)] leading-relaxed">
                {'Describe what you lost, where you last had it and the details that make it identifiable. Found items reported to Return4me are searchable, so your description can help you recognise your own property.'}
              </p>
              <Button variant="outline" size="md" className="mt-5" onClick={() => setView('owner')}>
                {t.ownerBtn}
              </Button>
            </div>

            <div className="border border-[var(--appearance-border)] rounded-panel bg-[var(--appearance-surface)] p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-small bg-primary-green/10">
                <MapPin size={ICON_SIZE.heading} className="text-[var(--appearance-text-primary)]" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-body-large font-bold text-[var(--appearance-text-primary)]">
                {'Found something?'}
              </h3>
              <p className="mt-2 text-body text-[var(--appearance-text-muted)] leading-relaxed">
                {'Report what you found and where. The item is held with a vetted agent and the owner is verified before any handover. Where the platform rules provide for it, the finder receives a recovery appreciation share for a verified return.'}
              </p>
              <p className="mt-2 text-caption text-[var(--appearance-text-muted)] leading-relaxed">
                {'Payments and appreciation are handled through Return4me — never demanded privately from an owner.'}
              </p>
              <Button variant="outline" size="md" className="mt-5" onClick={() => setView('finder')}>
                {t.finderBtn}
              </Button>
            </div>

            <div className="border border-[var(--appearance-border)] rounded-panel bg-[var(--appearance-surface)] p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-small bg-primary-green/10">
                <Users size={ICON_SIZE.heading} className="text-[var(--appearance-text-primary)]" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-body-large font-bold text-[var(--appearance-text-primary)]">
                {'Become an Agent'}
              </h3>
              <p className="mt-2 text-body text-[var(--appearance-text-muted)] leading-relaxed">
                {'Agents receive found items, confirm them, and complete verified physical handovers in their own area. Agents earn a share of the recovery fee on the recoveries they actually complete, under the platform rules.'}
              </p>
              <p className="mt-2 text-caption text-[var(--appearance-text-muted)] leading-relaxed">
                {'Every agent is vetted and approved before taking custody of an item. No earnings figures are promised — what an agent receives depends on the recoveries they complete.'}
              </p>
              <Button variant="outline" size="md" className="mt-5" onClick={() => setView('becomeAgent')}>
                {t.becomeAgentBtn}
              </Button>
            </div>

            <div className="border border-[var(--appearance-border)] rounded-panel bg-[var(--appearance-surface)] p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-small bg-primary-green/10">
                <Store size={ICON_SIZE.heading} className="text-[var(--appearance-text-primary)]" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-body-large font-bold text-[var(--appearance-text-primary)]">
                {'Businesses, venues & communities'}
              </h3>
              <p className="mt-2 text-body text-[var(--appearance-text-muted)] leading-relaxed">
                {'Offices, malls, campuses, matatu SACCOs and places of worship are where lost property actually accumulates. Registering the venue as an Agent lets items be handed over through the same verified process instead of being held indefinitely.'}
              </p>
              <Button variant="outline" size="md" className="mt-5" onClick={() => setView('becomeAgent')}>
                {'See the Agent process'}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── HOMEPAGE FAQ ───────── */}
      <section aria-labelledby="faq-heading" className="bg-[var(--appearance-surface)] py-14 sm:py-20 border-t border-[var(--appearance-border)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-12">
          <SectionHeading
            titleId="faq-heading"
            titleClassName="text-section"
            eyebrow={'Help and answers'}
            title={'Questions people often ask'}
            description={'A few useful details about searching, reporting, verification and collection.'}
          />
          <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
            <details className="group rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-5 text-body-large font-semibold text-[var(--appearance-text-primary)]">
                <span>What should I do if I have lost an item?</span>
                <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <div className="px-5 pb-5 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                Browse the found items and look for details that match your property. If you find a possible match, start a claim and follow the private ownership-verification steps.
              </div>
            </details>
            <details className="group rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-5 text-body-large font-semibold text-[var(--appearance-text-primary)]">
                <span>How do I report something I have found?</span>
                <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <div className="px-5 pb-5 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                Choose “I Found Something” and provide accurate details, the date and place it was found, and a clear photo where appropriate. Follow the instructions for handing the item to an approved agent.
              </div>
            </details>
            <details className="group rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-5 text-body-large font-semibold text-[var(--appearance-text-primary)]">
                <span>Are identification documents shown publicly?</span>
                <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <div className="px-5 pb-5 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                No. Sensitive document listings use limited recognition details. Names and document numbers are not published, and the original document photo is not available on the public listing.
              </div>
            </details>
            <details className="group rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-5 text-body-large font-semibold text-[var(--appearance-text-primary)]">
                <span>Can I contact the Finder or Agent directly?</span>
                <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <div className="px-5 pb-5 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                Private contact details are not displayed on public listings. Relevant collection and agent details are shared through the claim process when the required checks have been completed.
              </div>
            </details>
            <details className="group rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-5 text-body-large font-semibold text-[var(--appearance-text-primary)]">
                <span>How much does it cost?</span>
                <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <div className="px-5 pb-5 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                Any applicable claim fee is shown in the payment step before you pay. The amount depends on the item category. M-Pesa is the supported payment method.
              </div>
            </details>
            <details className="group rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-5 text-body-large font-semibold text-[var(--appearance-text-primary)]">
                <span>Does Return4me guarantee that an item will be recovered?</span>
                <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <div className="px-5 pb-5 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                No. Return4me helps people report, verify and coordinate lost-and-found handovers, but an item may not be found or returned.
              </div>
            </details>
            <details className="group rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-5 text-body-large font-semibold text-[var(--appearance-text-primary)]">
                <span>When are Finder and Agent payouts initiated?</span>
                <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <div className="px-5 pb-5 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                After a verified handover, eligible payouts are automatically approved and initiated when the configured review period ends. Disputes, holds, incomplete payout details or provider issues can delay a transfer. A payout is confirmed only when the payment provider confirms it.
              </div>
            </details>
            <details className="group rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-5 text-body-large font-semibold text-[var(--appearance-text-primary)]">
                <span>Who operates Return4me?</span>
                <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <div className="px-5 pb-5 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                Return4me is operated by Elligrace Technologies Limited in Kenya.
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* ───────── FINAL CTA ───────── */}
      <section aria-labelledby="final-cta-heading" className="bg-primary-green py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-12 text-center">
          <h2 id="final-cta-heading" className="text-section font-bold tracking-tight text-white">
            {'Ready to get started?'}
          </h2>
          <p className="mt-3 text-body sm:text-body-large text-white/80 max-w-xl mx-auto">
            {'Whether you lost something or found something, we\'re here to help.'}
          </p>
          {/* The band and this white-filled inverse button are the documented
              FIXED brand-green pairing (Batch 3): they are the brand in both
              themes and must not follow data-theme. */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="secondary" size="lg" onClick={() => setView('owner')} className="bg-white hover:bg-brand-light-gray text-primary-green border-white">
              <Search size={ICON_SIZE.emphasis} aria-hidden="true" />
              {t.ownerBtn}
            </Button>
            <Button variant="inverse" size="lg" onClick={() => setView('finder')}>
              <MapPin size={ICON_SIZE.emphasis} aria-hidden="true" />
              {t.finderBtn}
            </Button>
          </div>
        </div>
      </section>

    </div>
  );
}

