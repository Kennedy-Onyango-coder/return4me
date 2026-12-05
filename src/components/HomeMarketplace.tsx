import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  ChevronLeft,
  ChevronRight,
  Filter,
  Lock,
  MapPin,
  PackageSearch,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { KENYA_COUNTIES, resolveCountyName } from '../config/kenyaCounties';
import { administrativeUnitsForCounty } from '../config/kenyaAdministrativeUnits';
import Badge from './ui/Badge';
import Button from './ui/Button';
import EmptyState from './ui/EmptyState';
import Skeleton from './ui/Skeleton';
import { ICON_SIZE } from './ui/iconSize';
import ItemCard from './r4m/ItemCard';

type MarketplaceMode = 'found' | 'lost';

interface HomeMarketplaceProps {
  categories: any[];
  items: any[];
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
  onOpenItem: (itemId: string) => void;
  onReportLost: () => void;
  onReportFound: () => void;
  /** A search submitted from the homepage hero; applied to this existing public result set. */
  searchRequest?: string;
  /** Render the three-card Recently Found artboard on the homepage. */
  homepagePreview?: boolean;
  onBrowseAll?: () => void;
}

const PAGE_SIZE = 9;

function formatReportDate(value: unknown): string {
  if (typeof value !== 'string' && !(value instanceof Date)) return 'Date unavailable';
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatReportDateTime(value: unknown): string {
  if (typeof value !== 'string' && !(value instanceof Date)) return 'Time unavailable';
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Time unavailable';
  return date.toLocaleString('en-KE', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

function itemSortTimestamp(item: any): number {
  const value = item?.found_date || item?.created_at;
  const timestamp = value ? new Date(value).getTime() : 0;
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export default function HomeMarketplace({
  categories,
  items,
  loading,
  error,
  onRetry,
  onOpenItem,
  onReportLost,
  onReportFound,
  searchRequest,
  homepagePreview = false,
  onBrowseAll,
}: HomeMarketplaceProps) {
  const [mode, setMode] = useState<MarketplaceMode>('found');
  const [query, setQuery] = useState(searchRequest || '');
  const [categoryId, setCategoryId] = useState('');
  const [county, setCounty] = useState('');
  const [administrativeUnitId, setAdministrativeUnitId] = useState('');
  const [area, setArea] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((c: any) => c.id === categoryId);
    if (category) return category.name_en;
    return categoryId;
  };

  useEffect(() => {
    if (typeof searchRequest === 'string') setQuery(searchRequest);
  }, [searchRequest]);

  const administrativeUnits = useMemo(
    () => county ? administrativeUnitsForCounty(county) : [],
    [county],
  );

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('en');
    const normalizedArea = area.trim().toLocaleLowerCase('en');

    return [...items]
      .filter((item: any) => {
        if (categoryId && item.category_id !== categoryId) return false;
        if (county && resolveCountyName(item.found_county) !== county) return false;
        if (administrativeUnitId && item.administrative_unit_id !== administrativeUnitId) return false;

        const publicArea = [
          item.location_description,
          item.administrative_unit_name,
          resolveCountyName(item.found_county) || item.found_county,
        ].filter(Boolean).join(' ').toLocaleLowerCase('en');
        if (normalizedArea && !publicArea.includes(normalizedArea)) return false;

        if (normalizedQuery) {
          const publicText = [
            getCategoryName(item.category_id),
            item.item_name,
            item.description,
            item.location_description,
            item.administrative_unit_name,
            resolveCountyName(item.found_county) || item.found_county,
          ].filter(Boolean).join(' ').toLocaleLowerCase('en');
          if (!publicText.includes(normalizedQuery)) return false;
        }
        return true;
      })
      .sort((a: any, b: any) => itemSortTimestamp(b) - itemSortTimestamp(a));
  }, [items, query, categoryId, county, administrativeUnitId, area, categories]);

  useEffect(() => {
    setPage(1);
  }, [query, categoryId, county, administrativeUnitId, area, mode]);

  const pageCount = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const visibleItems = filteredItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeFilterCount = [categoryId, county, administrativeUnitId, area.trim()].filter(Boolean).length;

  const clearFilters = () => {
    setQuery('');
    setCategoryId('');
    setCounty('');
    setAdministrativeUnitId('');
    setArea('');
    setPage(1);
  };

  const renderFilters = () => (
    <div className="space-y-5">
      <div>
        <label htmlFor="home-marketplace-category" className="mb-2 block text-body font-semibold text-[var(--appearance-text-primary)]">Category</label>
        <select
          id="home-marketplace-category"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          className="min-h-11 w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body text-[var(--appearance-text-primary)]"
        >
          <option value="">All categories</option>
          {categories.map((category: any) => (
            <option key={category.id} value={category.id}>{category.name_en}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="home-marketplace-county" className="mb-2 block text-body font-semibold text-[var(--appearance-text-primary)]">County</label>
        <select
          id="home-marketplace-county"
          value={county}
          onChange={(event) => {
            setCounty(event.target.value);
            setAdministrativeUnitId('');
          }}
          className="min-h-11 w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body text-[var(--appearance-text-primary)]"
        >
          <option value="">All counties</option>
          {KENYA_COUNTIES.map((entry) => (
            <option key={entry.code} value={entry.name}>{entry.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="home-marketplace-subcounty" className="mb-2 block text-body font-semibold text-[var(--appearance-text-primary)]">Sub-county</label>
        <select
          id="home-marketplace-subcounty"
          value={administrativeUnitId}
          onChange={(event) => setAdministrativeUnitId(event.target.value)}
          disabled={!county}
          className="min-h-11 w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body text-[var(--appearance-text-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="">{county ? 'All sub-counties' : 'Select county first'}</option>
          {administrativeUnits.map((unit) => (
            <option key={unit.id} value={unit.id}>{unit.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="home-marketplace-area" className="mb-2 block text-body font-semibold text-[var(--appearance-text-primary)]">Area or neighbourhood</label>
        <input
          id="home-marketplace-area"
          type="search"
          value={area}
          onChange={(event) => setArea(event.target.value)}
          placeholder="e.g. Westlands"
          className="min-h-11 w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body text-[var(--appearance-text-primary)] placeholder:text-[var(--appearance-text-muted)]"
        />
      </div>

      <Button variant="outline" size="md" className="w-full" onClick={clearFilters}>
        Clear filters
      </Button>
    </div>
  );

  if (homepagePreview) {
    return (
      <section id="found-items" aria-labelledby="found-items-heading" className="wrap" style={{ paddingTop: 120 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="eyebrow">Recently found</div>
          <h2 id="found-items-heading" className="d" style={{ margin: 0, fontSize: 52, lineHeight: 1.02, fontWeight: 800 }}>Waiting for their owners</h2>
        </div>
        <button type="button" className="btn btn-g" onClick={onBrowseAll}>
          Browse all found items <ArrowRight className="arr" size={16} aria-hidden="true" />
        </button>
      </div>
      {loading ? (
        <div className="r4m-home-preview-grid" aria-label="Loading recently found items" aria-busy="true" style={{ marginTop: 40, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 24 }}>
          <Skeleton/><Skeleton/><Skeleton/>
        </div>
      ) : error ? (
        <div style={{ marginTop: 40 }}>
          <EmptyState icon={PackageSearch} title="Found items are temporarily unavailable" description="Please try again in a moment." action={onRetry ? <Button variant="outline" size="sm" onClick={onRetry}>Try Again</Button> : undefined}/>
        </div>
      ) : filteredItems.length === 0 ? (
        <div style={{ marginTop: 40 }}>
          <EmptyState icon={PackageSearch} title="No found items to show yet" description="New items appear here after an approved agent has received and verified them."/>
        </div>
      ) : (
        <div className="r4m-home-preview-grid" style={{ marginTop: 40, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 24 }}>
          {filteredItems.slice(0, 3).map((item: any, index: number) => {
            const sensitive = item.is_sensitive_document !== false;
            const photoUrl = !sensitive && item.photo_url ? item.photo_url : null;
            const categoryTitle = getCategoryName(item.category_id);
            const title = !sensitive && typeof item.item_name === 'string' && item.item_name.trim()
              ? item.item_name.trim()
              : categoryTitle;
            const agentName = item.agent?.business_name || 'Approved agent';
            const agentInitials = agentName.split(/\\s+/).filter(Boolean).slice(0, 2).map((part: string) => part[0]).join('').toUpperCase() || 'AG';
            const location = [item.location_description, item.administrative_unit_name, resolveCountyName(item.found_county) || item.found_county]
              .filter(Boolean).filter((value, position, values) => values.indexOf(value) === position).join(' · ');
            const statusLabel = item.status === 'claimed' ? 'Claimed' : 'With approved agent';
            return (
              <ItemCard
                key={item.id}
                className="r4m-home-preview-card"
                item={{
                  href: `/item/${encodeURIComponent(item.id)}`,
                  title,
                  tag: sensitive ? 'Sensitive document' : item.category_label || categoryTitle,
                  description: sensitive ? 'Details are kept private to protect document information.' : item.description || 'Found item held by an approved agent.',
                  location: location || undefined,
                  foundDate: item.found_date ? formatReportDate(item.found_date) : 'Date found not provided',
                  reportedDate: item.created_at ? formatReportDateTime(item.created_at) : undefined,
                  agentName,
                  agentArea: item.agent?.rough_area || undefined,
                  agentInitials,
                  shortCode: String(item.id || '').substring(0, 8).toUpperCase(),
                  photoUrl,
                  photoAlt: photoUrl ? `Public photo of ${title}` : undefined,
                  sensitive,
                  maskedDescription: sensitive,
                  statusLabel,
                  animationDelay: `${index * 0.06}s`,
                }}
                onNavigate={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                  event.preventDefault();
                  onOpenItem(String(item.id));
                }}
              />
            );
          })}
        </div>
      )}
    </section>
    );
  }

  return (
    <section
      id="found-items"
      aria-labelledby="found-items-heading"
      className="r4m-public-marketplace border-t border-[var(--appearance-border)] bg-[var(--appearance-surface)] py-12 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-12">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-caption font-bold uppercase tracking-widest text-[var(--appearance-text-muted)]">Return4me marketplace</p>
            <h2 id="found-items-heading" className="text-section font-bold tracking-tight text-[var(--appearance-text-primary)]">
              {mode === 'found' ? 'Found items across Kenya' : 'Lost something? Start here.'}
            </h2>
            <p className="mt-2 text-body sm:text-body-large leading-relaxed text-[var(--appearance-text-muted)]">
              {mode === 'found'
                ? 'Browse items held by approved agents. Search by item, category or location.'
                : 'Report what you lost and use your private account journey to follow updates and possible matches.'}
            </p>
          </div>

          <div className="inline-flex w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-1 sm:w-auto" aria-label="Choose an item journey">
            <button
              type="button"
              aria-pressed={mode === 'found'}
              onClick={() => setMode('found')}
              className={`min-h-11 flex-1 rounded-small px-4 text-body font-semibold transition-colors sm:flex-none ${mode === 'found' ? 'bg-[var(--appearance-surface)] text-[var(--appearance-primary)] shadow-raised' : 'text-[var(--appearance-text-muted)] hover:text-[var(--appearance-text-primary)]'}`}
            >
              Found items
            </button>
            <button
              type="button"
              aria-pressed={mode === 'lost'}
              onClick={() => setMode('lost')}
              className={`min-h-11 flex-1 rounded-small px-4 text-body font-semibold transition-colors sm:flex-none ${mode === 'lost' ? 'bg-[var(--appearance-surface)] text-[var(--appearance-primary)] shadow-raised' : 'text-[var(--appearance-text-muted)] hover:text-[var(--appearance-text-primary)]'}`}
            >
              Lost something
            </button>
          </div>
        </div>

        {mode === 'lost' ? (
          <div className="mt-8 grid gap-6 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)] p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="max-w-2xl">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-standard bg-[var(--appearance-primary)]/10 text-[var(--appearance-primary)]">
                <Lock size={ICON_SIZE.emphasis} aria-hidden="true" />
              </div>
              <h3 className="text-subsection font-bold text-[var(--appearance-text-primary)]">Your lost-item report stays private</h3>
              <p className="mt-2 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                Lost reports are not public listings. Your report details stay within the private lost-report process, where you can submit and follow your own report.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Button variant="primary" size="lg" onClick={onReportLost}>Report a lost item</Button>
              <Button variant="outline" size="lg" onClick={() => setMode('found')}>Browse found items</Button>
              <Button variant="ghost" size="md" onClick={onReportFound}>I found an item instead</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search size={ICON_SIZE.ui} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--appearance-text-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search found items"
                  placeholder="Search item descriptions or locations"
                  className="min-h-12 w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] py-3 pl-10 pr-4 text-body text-[var(--appearance-text-primary)] placeholder:text-[var(--appearance-text-muted)]"
                />
                {query && (
                  <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-small text-[var(--appearance-text-muted)] hover:bg-[var(--appearance-surface-muted)]">
                    <X size={ICON_SIZE.ui} aria-hidden="true" />
                  </button>
                )}
              </div>
              <Button variant="primary" size="lg" onClick={onReportFound}>Report a found item</Button>
            </div>

            <div className="mt-5 lg:hidden">
              <Button
                variant="outline"
                size="md"
                className="w-full justify-center"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-controls="home-marketplace-mobile-filters"
              >
                <Filter size={ICON_SIZE.ui} aria-hidden="true" />
                Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
              </Button>
              {filtersOpen && (
                <div id="home-marketplace-mobile-filters" className="mt-3 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)] p-4">
                  {renderFilters()}
                </div>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
              <aside aria-label="Filter found items" className="hidden h-fit rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)] p-5 lg:block">
                <div className="mb-5 flex items-center gap-2">
                  <Filter size={ICON_SIZE.ui} aria-hidden="true" className="text-[var(--appearance-primary)]" />
                  <h3 className="text-body-large font-bold text-[var(--appearance-text-primary)]">Filter items</h3>
                </div>
                {renderFilters()}
              </aside>

              <div className="min-w-0">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <p role="status" aria-live="polite" className="text-body text-[var(--appearance-text-muted)]">
                    {loading ? 'Loading found items…' : error ? 'Found items could not be loaded.' : `Showing ${filteredItems.length} found item${filteredItems.length === 1 ? '' : 's'}.`}
                  </p>
                  <span className="inline-flex items-center gap-2 text-caption font-semibold text-[var(--appearance-text-muted)]">
                    <ShieldCheck size={ICON_SIZE.metadata} aria-hidden="true" />
                    Approved-agent listings
                  </span>
                </div>

                {loading ? (
                  <div aria-busy="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((index) => (
                      <div key={index} className="overflow-hidden rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)]">
                        <Skeleton shape="rect" className="aspect-[4/3]" />
                        <div className="space-y-2 p-4">
                          <Skeleton shape="text" className="h-4 w-3/4" />
                          <Skeleton shape="text" className="h-3 w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : error ? (
                  <EmptyState
                    icon={PackageSearch}
                    title="Could not load found items"
                    description="We could not load public listings just now. Please try again."
                    action={onRetry ? <Button variant="primary" size="sm" onClick={onRetry}>Try Again</Button> : undefined}
                  />
                ) : filteredItems.length === 0 ? (
                  <EmptyState
                    icon={PackageSearch}
                    title="No matching found items"
                    description="Try a different search or clear one or more filters. New items appear after an approved agent has received and verified them."
                    action={<Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button>}
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {visibleItems.map((item: any) => {
                        const isSensitive = item.is_sensitive_document !== false;
                        const hasPhoto = Boolean(item.photo_url) && !isSensitive;
                        const categoryTitle = getCategoryName(item.category_id);
                        const title = !isSensitive && typeof item.item_name === 'string' && item.item_name.trim()
                          ? item.item_name.trim()
                          : categoryTitle;
                        const reference = String(item.id || '').substring(0, 8).toUpperCase();
                        const statusText = item.status === 'claimed' ? 'Claimed' : item.status === 'at_agent' ? 'With approved agent' : null;
                        const statusVariant = item.status === 'claimed' ? 'warning' : 'success';
                        const publicDescription = isSensitive
                          ? 'Details are kept private to protect document information.'
                          : (item.description || 'Open this listing to see more public details.');
                        const location = [
                          item.location_description,
                          item.administrative_unit_name,
                          resolveCountyName(item.found_county) || item.found_county,
                        ].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join(' · ');

                        return (
                          <motion.div key={item.id} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} className="relative h-full">
                          <article className="min-w-0">
                            <a
                              href={`/item/${encodeURIComponent(item.id)}`}
                              onClick={(event) => {
                                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                                event.preventDefault();
                                onOpenItem(item.id);
                              }}
                              className="group relative flex h-full flex-col overflow-hidden rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] transition-shadow hover:shadow-floating motion-reduce:transition-none"
                              aria-label={`Open found item details: ${title}`}
                            >
                              <div className="relative aspect-[4/3] overflow-hidden bg-[var(--appearance-surface-muted)]">
                                {hasPhoto ? (
                                  <>
                                    <img
                                      src={item.photo_url}
                                      alt={`Public photo of ${title}`}
                                      width="400"
                                      height="300"
                                      loading="lazy"
                                      decoding="async"
                                      onError={(event) => {
                                        event.currentTarget.hidden = true;
                                        const fallback = event.currentTarget.nextElementSibling as HTMLDivElement | null;
                                        if (fallback) fallback.hidden = false;
                                      }}
                                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                                    />
                                    <div hidden className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[var(--appearance-text-muted)]">
                                      <Lock size={ICON_SIZE.feature} aria-hidden="true" />
                                      <span className="text-caption font-semibold">Photo temporarily unavailable</span>
                                    </div>
                                  </>
                                ) : (
                                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[var(--appearance-text-muted)]">
                                    <Lock size={ICON_SIZE.feature} aria-hidden="true" />
                                    <span className="text-caption font-semibold">{isSensitive ? 'Photo hidden for privacy' : 'No photo available'}</span>
                                  </div>
                                )}
                                {statusText && (
                                  <div className="absolute left-3 top-3">
                                    <Badge variant={statusVariant} icon={item.status === 'claimed' ? Lock : ShieldCheck}>{statusText}</Badge>
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-1 flex-col p-4">
                                <h3 className="truncate text-body-large font-semibold text-[var(--appearance-text-primary)]">{title}</h3>
                                <p className="mt-1 line-clamp-2 text-small leading-relaxed text-[var(--appearance-text-muted)]">{publicDescription}</p>
                                {!isSensitive && location && (
                                  <p className="mt-3 flex items-start gap-2 text-caption text-[var(--appearance-text-muted)]">
                                    <MapPin size={ICON_SIZE.metadata} aria-hidden="true" className="mt-0.5 shrink-0" />
                                    <span className="line-clamp-2">{location}</span>
                                  </p>
                                )}
                                <div className="mt-3 space-y-1.5 text-caption text-[var(--appearance-text-muted)]">
                                  <p className="flex items-center gap-2">
                                    <CalendarDays size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0" />
                                    <span>{item.found_date ? `Found ${formatReportDate(item.found_date)}` : 'Date found not provided'}</span>
                                  </p>
                                  <p className="flex items-center gap-2">
                                    <Clock size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0" />
                                    <span>{item.created_at ? `Reported ${formatReportDateTime(item.created_at)}` : 'Report time unavailable'}</span>
                                  </p>
                                  {item.agent?.business_name && (
                                    <p className="flex items-center gap-2">
                                      <ShieldCheck size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0" />
                                      <span className="min-w-0 truncate">{`Held by ${item.agent.business_name}`}</span>
                                    </p>
                                  )}
                                  {item.agent?.rough_area && (
                                    <p className="flex items-center gap-2">
                                      <MapPin size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0" />
                                      <span className="min-w-0 truncate">{`Agent area: ${item.agent.rough_area}`}</span>
                                    </p>
                                  )}
                                </div>
                                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--appearance-border)] pt-3 mt-4">
                                  <span className="text-caption font-semibold text-[var(--appearance-primary)]">View item details</span>
                                  <span className="rounded-compact bg-[var(--appearance-surface-muted)] px-2 py-1 font-mono text-caption text-[var(--appearance-text-primary)]">{reference}</span>
                                </div>
                              </div>
                            </a>
                          </article>
                          </motion.div>
                        );
                      })}
                    </div>

                    {pageCount > 1 && (
                      <nav aria-label="Found item pages" className="mt-7 flex flex-wrap items-center justify-center gap-3">
                        <Button variant="outline" size="md" disabled={page <= 1} onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}>
                          <ChevronLeft size={ICON_SIZE.ui} aria-hidden="true" />
                          Previous
                        </Button>
                        <span className="text-body text-[var(--appearance-text-muted)]">Page {page} of {pageCount}</span>
                        <Button variant="outline" size="md" disabled={page >= pageCount} onClick={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))}>
                          Next
                          <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" />
                        </Button>
                      </nav>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

    );
  }

  return (
    <section
      id="found-items"
      aria-labelledby="found-items-heading"
      className="r4m-public-marketplace border-t border-[var(--appearance-border)] bg-[var(--appearance-surface)] py-12 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-12">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-caption font-bold uppercase tracking-widest text-[var(--appearance-text-muted)]">Return4me marketplace</p>
            <h2 id="found-items-heading" className="text-section font-bold tracking-tight text-[var(--appearance-text-primary)]">
              {mode === 'found' ? 'Found items across Kenya' : 'Lost something? Start here.'}
            </h2>
            <p className="mt-2 text-body sm:text-body-large leading-relaxed text-[var(--appearance-text-muted)]">
              {mode === 'found'
                ? 'Browse items held by approved agents. Search by item, category or location.'
                : 'Report what you lost and use your private account journey to follow updates and possible matches.'}
            </p>
          </div>

          <div className="inline-flex w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-1 sm:w-auto" aria-label="Choose an item journey">
            <button
              type="button"
              aria-pressed={mode === 'found'}
              onClick={() => setMode('found')}
              className={`min-h-11 flex-1 rounded-small px-4 text-body font-semibold transition-colors sm:flex-none ${mode === 'found' ? 'bg-[var(--appearance-surface)] text-[var(--appearance-primary)] shadow-raised' : 'text-[var(--appearance-text-muted)] hover:text-[var(--appearance-text-primary)]'}`}
            >
              Found items
            </button>
            <button
              type="button"
              aria-pressed={mode === 'lost'}
              onClick={() => setMode('lost')}
              className={`min-h-11 flex-1 rounded-small px-4 text-body font-semibold transition-colors sm:flex-none ${mode === 'lost' ? 'bg-[var(--appearance-surface)] text-[var(--appearance-primary)] shadow-raised' : 'text-[var(--appearance-text-muted)] hover:text-[var(--appearance-text-primary)]'}`}
            >
              Lost something
            </button>
          </div>
        </div>

        {mode === 'lost' ? (
          <div className="mt-8 grid gap-6 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)] p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="max-w-2xl">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-standard bg-[var(--appearance-primary)]/10 text-[var(--appearance-primary)]">
                <Lock size={ICON_SIZE.emphasis} aria-hidden="true" />
              </div>
              <h3 className="text-subsection font-bold text-[var(--appearance-text-primary)]">Your lost-item report stays private</h3>
              <p className="mt-2 text-body leading-relaxed text-[var(--appearance-text-muted)]">
                Lost reports are not public listings. Your report details stay within the private lost-report process, where you can submit and follow your own report.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Button variant="primary" size="lg" onClick={onReportLost}>Report a lost item</Button>
              <Button variant="outline" size="lg" onClick={() => setMode('found')}>Browse found items</Button>
              <Button variant="ghost" size="md" onClick={onReportFound}>I found an item instead</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search size={ICON_SIZE.ui} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--appearance-text-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search found items"
                  placeholder="Search item descriptions or locations"
                  className="min-h-12 w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] py-3 pl-10 pr-4 text-body text-[var(--appearance-text-primary)] placeholder:text-[var(--appearance-text-muted)]"
                />
                {query && (
                  <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-small text-[var(--appearance-text-muted)] hover:bg-[var(--appearance-surface-muted)]">
                    <X size={ICON_SIZE.ui} aria-hidden="true" />
                  </button>
                )}
              </div>
              <Button variant="primary" size="lg" onClick={onReportFound}>Report a found item</Button>
            </div>

            <div className="mt-5 lg:hidden">
              <Button
                variant="outline"
                size="md"
                className="w-full justify-center"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-controls="home-marketplace-mobile-filters"
              >
                <Filter size={ICON_SIZE.ui} aria-hidden="true" />
                Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
              </Button>
              {filtersOpen && (
                <div id="home-marketplace-mobile-filters" className="mt-3 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)] p-4">
                  {renderFilters()}
                </div>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
              <aside aria-label="Filter found items" className="hidden h-fit rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-background)] p-5 lg:block">
                <div className="mb-5 flex items-center gap-2">
                  <Filter size={ICON_SIZE.ui} aria-hidden="true" className="text-[var(--appearance-primary)]" />
                  <h3 className="text-body-large font-bold text-[var(--appearance-text-primary)]">Filter items</h3>
                </div>
                {renderFilters()}
              </aside>

              <div className="min-w-0">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <p role="status" aria-live="polite" className="text-body text-[var(--appearance-text-muted)]">
                    {loading ? 'Loading found items…' : error ? 'Found items could not be loaded.' : `Showing ${filteredItems.length} found item${filteredItems.length === 1 ? '' : 's'}.`}
                  </p>
                  <span className="inline-flex items-center gap-2 text-caption font-semibold text-[var(--appearance-text-muted)]">
                    <ShieldCheck size={ICON_SIZE.metadata} aria-hidden="true" />
                    Approved-agent listings
                  </span>
                </div>

                {loading ? (
                  <div aria-busy="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((index) => (
                      <div key={index} className="overflow-hidden rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)]">
                        <Skeleton shape="rect" className="aspect-[4/3]" />
                        <div className="space-y-2 p-4">
                          <Skeleton shape="text" className="h-4 w-3/4" />
                          <Skeleton shape="text" className="h-3 w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : error ? (
                  <EmptyState
                    icon={PackageSearch}
                    title="Could not load found items"
                    description="We could not load public listings just now. Please try again."
                    action={onRetry ? <Button variant="primary" size="sm" onClick={onRetry}>Try Again</Button> : undefined}
                  />
                ) : filteredItems.length === 0 ? (
                  <EmptyState
                    icon={PackageSearch}
                    title="No matching found items"
                    description="Try a different search or clear one or more filters. New items appear after an approved agent has received and verified them."
                    action={<Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button>}
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {visibleItems.map((item: any) => {
                        const isSensitive = item.is_sensitive_document !== false;
                        const hasPhoto = Boolean(item.photo_url) && !isSensitive;
                        const categoryTitle = getCategoryName(item.category_id);
                        const title = !isSensitive && typeof item.item_name === 'string' && item.item_name.trim()
                          ? item.item_name.trim()
                          : categoryTitle;
                        const reference = String(item.id || '').substring(0, 8).toUpperCase();
                        const statusText = item.status === 'claimed' ? 'Claimed' : item.status === 'at_agent' ? 'With approved agent' : null;
                        const statusVariant = item.status === 'claimed' ? 'warning' : 'success';
                        const publicDescription = isSensitive
                          ? 'Details are kept private to protect document information.'
                          : (item.description || 'Open this listing to see more public details.');
                        const location = [
                          item.location_description,
                          item.administrative_unit_name,
                          resolveCountyName(item.found_county) || item.found_county,
                        ].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join(' · ');

                        return (
                          <motion.div key={item.id} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} className="relative h-full">
                          <article className="min-w-0">
                            <a
                              href={`/item/${encodeURIComponent(item.id)}`}
                              onClick={(event) => {
                                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                                event.preventDefault();
                                onOpenItem(item.id);
                              }}
                              className="group relative flex h-full flex-col overflow-hidden rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] transition-shadow hover:shadow-floating motion-reduce:transition-none"
                              aria-label={`Open found item details: ${title}`}
                            >
                              <div className="relative aspect-[4/3] overflow-hidden bg-[var(--appearance-surface-muted)]">
                                {hasPhoto ? (
                                  <>
                                    <img
                                      src={item.photo_url}
                                      alt={`Public photo of ${title}`}
                                      width="400"
                                      height="300"
                                      loading="lazy"
                                      decoding="async"
                                      onError={(event) => {
                                        event.currentTarget.hidden = true;
                                        const fallback = event.currentTarget.nextElementSibling as HTMLDivElement | null;
                                        if (fallback) fallback.hidden = false;
                                      }}
                                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                                    />
                                    <div hidden className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[var(--appearance-text-muted)]">
                                      <Lock size={ICON_SIZE.feature} aria-hidden="true" />
                                      <span className="text-caption font-semibold">Photo temporarily unavailable</span>
                                    </div>
                                  </>
                                ) : (
                                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[var(--appearance-text-muted)]">
                                    <Lock size={ICON_SIZE.feature} aria-hidden="true" />
                                    <span className="text-caption font-semibold">{isSensitive ? 'Photo hidden for privacy' : 'No photo available'}</span>
                                  </div>
                                )}
                                {statusText && (
                                  <div className="absolute left-3 top-3">
                                    <Badge variant={statusVariant} icon={item.status === 'claimed' ? Lock : ShieldCheck}>{statusText}</Badge>
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-1 flex-col p-4">
                                <h3 className="truncate text-body-large font-semibold text-[var(--appearance-text-primary)]">{title}</h3>
                                <p className="mt-1 line-clamp-2 text-small leading-relaxed text-[var(--appearance-text-muted)]">{publicDescription}</p>
                                {!isSensitive && location && (
                                  <p className="mt-3 flex items-start gap-2 text-caption text-[var(--appearance-text-muted)]">
                                    <MapPin size={ICON_SIZE.metadata} aria-hidden="true" className="mt-0.5 shrink-0" />
                                    <span className="line-clamp-2">{location}</span>
                                  </p>
                                )}
                                <div className="mt-3 space-y-1.5 text-caption text-[var(--appearance-text-muted)]">
                                  <p className="flex items-center gap-2">
                                    <CalendarDays size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0" />
                                    <span>{item.found_date ? `Found ${formatReportDate(item.found_date)}` : 'Date found not provided'}</span>
                                  </p>
                                  <p className="flex items-center gap-2">
                                    <Clock size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0" />
                                    <span>{item.created_at ? `Reported ${formatReportDateTime(item.created_at)}` : 'Report time unavailable'}</span>
                                  </p>
                                  {item.agent?.business_name && (
                                    <p className="flex items-center gap-2">
                                      <ShieldCheck size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0" />
                                      <span className="min-w-0 truncate">{`Held by ${item.agent.business_name}`}</span>
                                    </p>
                                  )}
                                  {item.agent?.rough_area && (
                                    <p className="flex items-center gap-2">
                                      <MapPin size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0" />
                                      <span className="min-w-0 truncate">{`Agent area: ${item.agent.rough_area}`}</span>
                                    </p>
                                  )}
                                </div>
                                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--appearance-border)] pt-3 mt-4">
                                  <span className="text-caption font-semibold text-[var(--appearance-primary)]">View item details</span>
                                  <span className="rounded-compact bg-[var(--appearance-surface-muted)] px-2 py-1 font-mono text-caption text-[var(--appearance-text-primary)]">{reference}</span>
                                </div>
                              </div>
                            </a>
                          </article>
                          </motion.div>
                        );
                      })}
                    </div>

                    {pageCount > 1 && (
                      <nav aria-label="Found item pages" className="mt-7 flex flex-wrap items-center justify-center gap-3">
                        <Button variant="outline" size="md" disabled={page <= 1} onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}>
                          <ChevronLeft size={ICON_SIZE.ui} aria-hidden="true" />
                          Previous
                        </Button>
                        <span className="text-body text-[var(--appearance-text-muted)]">Page {page} of {pageCount}</span>
                        <Button variant="outline" size="md" disabled={page >= pageCount} onClick={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))}>
                          Next
                          <ChevronRight size={ICON_SIZE.ui} aria-hidden="true" />
                        </Button>
                      </nav>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
