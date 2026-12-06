import React, { useCallback, useEffect, useRef, useState } from 'react';
import R4mPage from './r4m/R4mPage';
import { AlertCircle, Loader2, Lock, Package } from 'lucide-react';
// UX-06 — the shared foundation, imported through the design-system barrel the
// same way every other migrated surface imports it (never an individual ui
// file), with icons sized from the shared ICON_SIZE ladder.
import { Button, ICON_SIZE } from './ui';

// PUBLIC ITEM DETAIL (/item/:id)
// ==============================
// The public landing surface for a single found item. Everything it renders
// comes from GET /api/items/:id/public, which only ever returns the masked
// public representation (services/publicItemView.ts) and only for items that
// are currently publicly claimable. In particular this page never receives —
// and therefore can never leak — a document number, OCR-extracted name, finder
// contact, the item's GPS coordinates, or the photo/description of a sensitive
// document.
//
// SECURITY BOUNDARY: the page is PUBLIC; treat every visitor as unauthenticated.
// "It's Mine" deliberately does NOT enter the private claim flow directly. It
// first establishes whether the visitor is an authenticated Return4me customer:
//   authenticated   -> continue into the claim journey for this item
//   not authenticated -> hand off to the existing customer sign-in/registration
//                        surface, preserving /item/<id> as the return destination
// The item id is carried in the URL, so the journey survives that boundary.
// The ownership verification inside the claim flow (security answers + the
// phone/claim match + a one-time code emailed to the owner's verified address)
// is unchanged and remains the thing that actually proves ownership.
//
// UX-06 — PRESENTATION ONLY. This batch set the page's information hierarchy:
//   1. return to discovery   2. item image (or its deliberate absence)
//   3. item name + status    4. where it was found   5. when it was found
//   6. what helps an owner recognise it   7. one primary claim action
//   8. why some details stay private
// It moved the surface onto the UX-01 typography/radius/icon/appearance ladders
// and the shared primitives, and it made the ONE polite live region announce
// every state instead of only the first one. The data contract is untouched:
// the page still renders ONLY the fields services/publicItemView.ts publishes,
// and the "It's Mine" session gate, the request it makes and the claim hand-off
// it performs are the same code as before.
//
// GROUP B ARTBOARD PORT — the ready state is now the approved ItemDetail
// artboard (`design/return4me-design-handoff/reference/jsx/ItemDetail--*.tsx`,
// states "ordinary" and "sensitive"): the "Found items / category / code"
// breadcrumb, the 4/3 photo panel (or the sensitive-document panel), the
// photo strip, the four `.fact` tiles on the left and, on the right, the status
// pills, the item title, the masked clue line, the item-code chip, the
// "held by verified partner point" card, the three-step claim panel and the
// recovery disclaimer. NOTHING below reads new data: the same public DTO feeds
// the same derived values, `onBack` is still what the breadcrumb's "Found items"
// link calls, and the claim button is still the one session-gated handler.
// Two artboard affordances had to be answered honestly rather than faked:
//   · the photo strip renders one tile — the number of public photos this item
//     actually has — because the app publishes at most one public photo and
//     never a gallery it does not own;
//   · "Copy" writes the item code that is already printed on the page (the id
//     in /item/<id>), so it exposes nothing a visitor cannot see.

type LoadState = 'loading' | 'ready' | 'not_found' | 'error';

interface PublicItemViewProps {
  /** Item id taken from the /item/:id URL. */
  itemId: string;
  categories: any[];
  /** Return to found-item discovery (home). */
  onBack: () => void;
  /** Authenticated visitor: continue into the claim journey for this item. */
  onContinueClaim: (item: any) => void;
  /** Unauthenticated visitor: hand off to the account/auth surface. */
  onRequireAuth: () => void;
}

export default function PublicItemView({
  itemId,
  categories,
  onBack,
  onContinueClaim,
  onRequireAuth,
}: PublicItemViewProps) {
  // The active copy locale. The app renders English (the English-only decision,
  // commit e073c8e) and this page owns no language state: the document language
  // stays `en`. Naming the locale keeps the pair visible at each call site, so a
  // label added here is translated in the same place it is written.

  const [state, setState] = useState<LoadState>('loading');
  const [item, setItem] = useState<any | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);
  // GROUP B — the artboard's "Copy" affordance for the item code. It copies the
  // reference that is already printed on the page (the id in /item/<id>) and
  // nothing else; the label returns to "Copy" after a moment. Clipboard access
  // can be unavailable (insecure context, denied permission), in which case the
  // label simply never changes and no error is shown — the same code is still
  // selectable on screen.
  const [codeCopied, setCodeCopied] = useState(false);
  const copyResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const loadItem = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState('loading');
    setItem(null);
    try {
      const res = await fetch(`/api/items/${encodeURIComponent(itemId)}/public`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (res.status === 404) {
        setState('not_found');
        return;
      }
      if (!res.ok) {
        setState('error');
        return;
      }
      const data = await res.json();
      if (controller.signal.aborted) return;
      if (!data || !data.item || !data.item.id) {
        // Malformed response — treat as not available rather than rendering
        // "undefined" placeholders.
        setState('not_found');
        return;
      }
      setItem(data.item);
      setState('ready');
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setState('error');
    }
  }, [itemId]);

  // One request per item id, aborted on unmount / rapid navigation between
  // items so a slow response for a previous id can never overwrite a newer one.
  useEffect(() => {
    mountedRef.current = true;
    loadItem();
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, [loadItem]);

  // The live category list is the ONLY source of a human-readable item name
  // (P14A / P14-09): a category the list cannot resolve is honestly shown as
  // the id itself, never as a hard-coded brand label.
  const categoryName = (() => {
    const cat = categories.find((c: any) => c.id === item?.category_id);
    return cat ? (cat.name_en) : '';
  })();

  // The item's title. The discovery card the visitor arrived from titles the
  // item with the same live category name, so the detail page continues that
  // identity rather than inventing a second one.
  const itemTitle = item?.item_name || categoryName || item?.category_id || item?.document_name_fuzzy || '';
  const itemIsSensitive = item?.is_sensitive_document !== false;
  const safePhotoUrl = !itemIsSensitive && typeof item?.photo_url === 'string' ? item.photo_url : null;

  // Screen readers announce document.title as the primary "the page changed"
  // signal; App owns the base title, so restore it on the way out.
  useEffect(() => {
    const previous = document.title;
    const label = itemTitle ? ` — ${itemTitle}` : '';
    document.title = `Found item${label} | Return4me`;
    return () => {
      document.title = previous;
    };
  }, [itemTitle]);

  // ---------------------------------------------------------------------------
  // Derived display values. Every one of them reads a field the public DTO
  // (services/publicItemView.ts) already publishes — nothing here re-derives,
  // re-parses or re-classifies item data, and nothing reads a private field.
  // ---------------------------------------------------------------------------

  // WHERE it was found: the canonical county, the structured sub-county the
  // public DTO names, and the coarse public area. Parts the item does not have
  // are dropped rather than rendered as an empty separator, and an item with no
  // location at all simply has no location row.
  // WHERE it was found, in the artboard's order: the coarse public area, then
  // the structured sub-county the public DTO names, then the canonical county.
  // Parts the item does not have are dropped rather than rendered as an empty
  // separator, and an item with no location at all simply has no location fact.
  const locationLine = [item?.location_description, item?.administrative_unit_name, item?.found_county]
    .filter((part: any) => typeof part === 'string' && part.trim().length > 0)
    .join(' · ');

  // The Finder's declared found date is distinct from the report timestamp.
  const foundDate = item?.found_date
    ? new Date(item.found_date).toLocaleDateString('en-KE', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  // created_at records when Return4me received the report, not when the item
  // was found. Keep it as a separately labelled timestamp.
  const reportedAt = item?.created_at
    ? new Date(item.created_at).toLocaleString('en-KE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  // WHAT helps an owner recognise it. A sensitive document's description is
  // withheld by the server before this component ever sees it, so a missing
  // value renders nothing — never a placeholder standing in for data. The
  // masked clue the public DTO publishes for a document is rendered instead, in
  // the artboard's mono treatment.
  const identifyingDetails = typeof item?.description === 'string' ? item.description.trim() : '';
  // The artboard's clue line: the masked field the public DTO publishes for a
  // document, prefixed the same way the discovery card prefixes it ("Name …").
  // Free text is never shown for a sensitive document.
  const clueLine = itemIsSensitive
    ? (item?.document_name_fuzzy ? `Name ${item.document_name_fuzzy}` : '')
    : identifyingDetails;

  // WHERE it is being held: the hub's business name and the coarse area the
  // public DTO reduces the hub's address to. Its phone, exact address and
  // coordinates are not part of this shape and are never requested here.
  const agentBusinessName =
    typeof item?.agent?.business_name === 'string' ? item.agent.business_name.trim() : '';
  const agentRoughArea =
    typeof item?.agent?.rough_area === 'string' ? item.agent.rough_area.trim() : '';
  // The artboard's two-letter partner mark — the same initials the discovery
  // card shows. No published business name means no published identity, so the
  // mark falls back to the privacy-safe "AG".
  const agentMark = agentBusinessName
    ? agentBusinessName.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
    : 'AG';

  // The breadcrumb's middle crumb. The search DTO may carry the short category
  // label the discovery card prints; the live category name is the fallback, so
  // the two surfaces can never disagree about what the item is.
  const categoryShort = String(item?.category_label || categoryName || '').trim();

  // The item's own public reference. This is NOT an internal identifier: it is
  // the id in the /item/<id> URL the visitor is already on.
  // GROUP B — the detail artboard prints the COMPLETE reference in its
  // item-code chip and in its breadcrumb (the discovery card prints the
  // 8-character short form of the same value), so this page shows the whole id
  // it is already reading from the URL.
  const itemCode = String(item?.id || '').toUpperCase();

  // The established status vocabulary: the public read model only ever serves an
  // item that is claimable (status 'at_agent'), so anything else falls back to
  // the same word the discovery card uses for a found item. GROUP B — the pill
  // wording is the artboard's ("With approved agent", the same words the
  // discovery card prints) rather than the older "Held by an agent".
  const statusLabel =
    item?.status === 'at_agent' ? 'With approved agent' : 'Found';

  // The view's ONE polite live region (publicExperience pins exactly one
  // aria-live in this file). It announces the state the page is in, so a
  // loading -> result transition is not silent for a screen reader. The error
  // branch deliberately contributes nothing here: it announces itself through
  // role="alert" on its own panel.
  const stateAnnouncement =
    state === 'loading'
      ? 'Loading this found item…'
      : state === 'not_found'
        ? 'Item not found'
        : state === 'ready'
          ? 'Found item loaded'
          : '';

  // Copies the item code already printed on the page. Failure is silent by
  // design (see the state comment above): the label is the only feedback.
  const copyItemCode = async () => {
    if (!itemCode) return;
    try {
      await navigator.clipboard?.writeText(itemCode);
      if (!mountedRef.current) return;
      setCodeCopied(true);
      if (copyResetRef.current) clearTimeout(copyResetRef.current);
      copyResetRef.current = setTimeout(() => {
        if (mountedRef.current) setCodeCopied(false);
      }, 2000);
    } catch {
      /* clipboard unavailable — the code stays printed on screen */
    }
  };

  // "It's Mine" — the authentication boundary. The session check is a plain
  // authenticated GET; no hidden client flag decides it.
  const handleClaimClick = async () => {
    if (claimBusy || !item) return;
    setClaimBusy(true);
    try {
      const res = await fetch('/api/customer/me', { credentials: 'same-origin' });
      if (!mountedRef.current) return;
      if (res.ok) {
        onContinueClaim(item);
      } else {
        onRequireAuth();
      }
    } catch {
      // A failed session check must never be read as "authenticated": fail
      // closed into the sign-in boundary instead of the claim flow.
      if (mountedRef.current) onRequireAuth();
    } finally {
      if (mountedRef.current) setClaimBusy(false);
    }
  };

  // GROUP B — the artboard's breadcrumb replaces the old "Back to home" link:
  // "Found items / category / code". Its first crumb is a real anchor to the
  // found-item discovery surface, so open-in-new-tab and keyboard activation
  // behave the way a visitor expects, while the existing `onBack` callback
  // performs the same navigation inside the SPA. The other two crumbs are text:
  // they describe where the visitor already is.
  const breadcrumb = (
    <nav
      aria-label="Breadcrumb"
      style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: '13.5px', color: '#56655C', flexWrap: 'wrap' }}
    >
      <a
        href="/lost"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          onBack();
        }}
        style={{ fontWeight: 700, textDecoration: 'none' }}
      >
        {'Found items'}
      </a>
      <span aria-hidden="true">{'/'}</span>
      <span>{categoryShort}</span>
      <span aria-hidden="true">{'/'}</span>
      <span className="m" style={{ color: '#0F2419' }}>{itemCode}</span>
    </nav>
  );

  return (
    <R4mPage page="item" className="r4m-public-item-page w-full flex-grow">
      <div className="r4m-item-detail-inner" style={{ paddingBottom: 100 }}>

        {/* The view's single polite live region. It is mounted for the whole
            life of the page and its text follows the state, so "loading" and
            the result that replaces it are both announced; the region is
            visually hidden because the visible panels below already carry the
            same message for sighted visitors. */}
        <div className="sr-only" role="status" aria-live="polite">
          {stateAnnouncement}
        </div>

        {/* The non-ready states are not drawn by the artboard (it only draws a
            loaded item), so they keep their existing panels inside the same
            page gutter as the drawn layout. The wrapper exists only while one of
            those states is showing: the ready layout brings its own `.wrap`. */}
        {state !== 'ready' && (
          <div className="wrap" style={{ paddingTop: 28 }}>


        {state === 'loading' && (
          <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-6 py-16 text-center">
            <Loader2
              size={ICON_SIZE.feature}
              aria-hidden="true"
              className="animate-spin text-[var(--appearance-primary)]"
            />
            <p className="text-body text-[var(--appearance-text-muted)]">
              {'Loading this found item…'}
            </p>
          </div>
        )}

        {state === 'not_found' && (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-6 py-14 text-center">
            <Package size={ICON_SIZE.feature} aria-hidden="true" className="text-[var(--appearance-text-muted)]" />
            <h1 className="text-section font-extrabold tracking-tight text-[var(--appearance-text-primary)]">
              {'Item not found'}
            </h1>
            <p className="max-w-md text-body leading-relaxed text-[var(--appearance-text-muted)]">
              {'This item may no longer be publicly available. It may have been claimed, withdrawn, or the link may be incorrect.'}
            </p>
            <div className="mt-2">
              <Button variant="primary" size="md" onClick={onBack}>
                {'Browse found items'}
              </Button>
            </div>
          </div>
        )}

        {state === 'error' && (
          <div
            role="alert"
            className="mt-6 flex flex-col items-center gap-3 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-6 py-14 text-center"
          >
            <AlertCircle
              size={ICON_SIZE.feature}
              aria-hidden="true"
              className="text-[var(--appearance-danger)]"
            />
            <h1 className="text-section font-extrabold tracking-tight text-[var(--appearance-text-primary)]">
              {'We could not load this item'}
            </h1>
            <p className="max-w-md text-body leading-relaxed text-[var(--appearance-text-muted)]">
              {'Something went wrong on our side. Please try again.'}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <Button variant="primary" size="md" onClick={loadItem}>
                {'Try again'}
              </Button>
              <Button variant="outline" size="md" onClick={onBack}>
                {'Browse found items'}
              </Button>
            </div>
          </div>
        )}
        </div>
        )}

        {state === 'ready' && item && (
          <div className="wrap" style={{ paddingTop: 28 }}>
            {breadcrumb}
            <div style={{ marginTop: 22, display: 'flex', flexWrap: 'wrap', gap: 36, alignItems: 'flex-start' }}>
              {/* LEFT — the item's own evidence: its picture (or the deliberate
                  absence of one), the photo strip and the four facts that let an
                  owner recognise it. A sensitive document's photo is never sent
                  by the API, so that panel is a server-enforced fact, not a
                  client-side choice. */}
              <div className="rv" style={{ flex: '1 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  className={itemIsSensitive ? 'sens' : 'ph'}
                  style={{ position: 'relative', borderRadius: 28, aspectRatio: '4 / 3', overflow: 'hidden', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: itemIsSensitive ? 32 : 0, textAlign: 'center', color: itemIsSensitive ? '#fff' : undefined }}
                >
                  {itemIsSensitive ? (
                    <>
                      <svg viewBox="0 0 160 100" width="240" height="150" aria-hidden="true" style={{ flex: 'none' }}>
                        <rect x="4" y="4" width="152" height="92" rx="12" fill="none" stroke="#7FB394" strokeWidth="2" />
                        <rect x="16" y="22" width="36" height="46" rx="6" fill="#16503A" />
                        <circle cx="34" cy="38" r="8" fill="#2C6E50" />
                        <path d="M22 62c3-10 21-10 24 0" fill="#2C6E50" />
                        <rect x="62" y="24" width="72" height="6" rx="3" fill="#2C6E50" />
                        <rect x="62" y="38" width="56" height="6" rx="3" fill="#2C6E50" />
                        <rect x="62" y="52" width="64" height="6" rx="3" fill="#2C6E50" />
                        <rect x="16" y="78" width="118" height="6" rx="3" fill="#1E5E44" />
                      </svg>
                      <span className="pill" style={{ background: 'rgba(245,162,92,.16)', color: '#F5B37A', border: '1px solid rgba(245,162,92,.35)', fontSize: 13.5, padding: '8px 14px' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                          <rect x="4" y="11" width="16" height="10" rx="2" />
                          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                        </svg>
                        {'Photo hidden for privacy'}
                      </span>
                      <p style={{ margin: 0, maxWidth: 380, color: '#BFD6C7', fontSize: 14.5, lineHeight: 1.6 }}>
                        {'This is a sensitive document. Only the holding agent sees it, and they check your national ID against it at handover.'}
                      </p>
                    </>
                  ) : safePhotoUrl ? (
                    <>
                      <img
                        src={safePhotoUrl}
                        alt={`${itemTitle || 'Found item'} found and held by a Return4me agent`}
                        loading="lazy"
                        decoding="async"
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span className="pill" style={{ position: 'absolute', right: 18, top: 18, background: 'rgba(15,36,25,.78)', color: '#fff' }}>{'Finder photo'}</span>
                    </>
                  ) : (
                    <>
                      {/* The finder published no photograph. The app draws the
                          generic "object" placeholder the discovery cards use —
                          it never invents a picture of a real find. */}
                      <svg className="obj" viewBox="0 0 200 140" width="80%" height="80%" aria-hidden="true">
                        <ellipse cx="100" cy="118" rx="52" ry="8" fill="#000" opacity=".08" />
                        <path d="M60 56h80a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10H60a10 10 0 0 1-10-10V66a10 10 0 0 1 10-10z" fill="#C9BEA6" />
                        <path d="M50 66h100v-6a10 10 0 0 0-10-10h-80a10 10 0 0 0-10 10z" fill="#DCD3C0" />
                        <rect x="86" y="56" width="28" height="74" rx="4" fill="#B4A78C" opacity=".7" />
                      </svg>
                      <span className="pill" style={{ position: 'absolute', left: 18, top: 18, background: 'rgba(15,36,25,.78)', color: '#fff' }}>{'No finder photo'}</span>
                    </>
                  )}
                </div>

                {/* The photo strip. The app publishes at most ONE public photo
                    per found item (services/publicItemView.ts), so the strip
                    renders exactly the tiles this item has rather than the
                    artboard's three-sample gallery. A sensitive document has no
                    public photo at all, so it has no strip. */}
                {!itemIsSensitive && (
                  <div style={{ display: 'flex', gap: 10 }}>
                    <span
                      className="thumb ph on"
                      role="img"
                      aria-label={safePhotoUrl ? 'Photo 1' : 'No photo provided'}
                      style={safePhotoUrl ? { backgroundImage: `url(${safePhotoUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
                    />
                  </div>
                )}

                {/* The four facts that identify the item. Each tile is present
                    even when its value is missing, because the artboard's grid is
                    four tiles wide and an absent tile would silently change the
                    layout; a missing value says so in words instead. */}
                <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                  <div className="fact">
                    <div className="k">{'Where found'}</div>
                    <div className="v">{locationLine || 'Not provided'}</div>
                  </div>
                  <div className="fact">
                    <div className="k">{'Date found'}</div>
                    <div className="v">{foundDate || 'Date found not provided'}</div>
                  </div>
                  <div className="fact">
                    <div className="k">{'Reported'}</div>
                    <div className="v">{reportedAt || 'Not available'}</div>
                  </div>
                  <div className="fact">
                    <div className="k">{'Category'}</div>
                    <div className="v">{categoryName || categoryShort || 'Not available'}</div>
                  </div>
                </div>
              </div>

              {/* RIGHT — identity, the holding partner and the ONE claim action.
                  Nothing an owner would have to guess, and no second way in. */}
              <div className="r4m-item-detail-info rv d1" style={{ flex: '1 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 18 }}>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="pill" style={{ background: '#E3EFE6', color: '#0B3B26' }}>
                      <span className="dot" />
                      {statusLabel}
                    </span>
                    {itemIsSensitive && (
                      <span className="pill" style={{ background: '#FCE9D6', color: '#8A3E0B' }}>{'Sensitive document'}</span>
                    )}
                  </div>

                  <h1 className="d" style={{ margin: 0, fontSize: 54, lineHeight: 1, fontWeight: 800, color: '#0B3B26' }}>
                    {itemTitle}
                  </h1>

                  {/* WHAT helps an owner recognise it. A sensitive document's clue
                      is the masked field the public DTO publishes, in the
                      artboard's mono treatment; free text is never shown for one. */}
                  {clueLine ? (
                    <p className={itemIsSensitive ? 'm' : undefined} style={{ margin: 0, fontSize: 18, color: '#3D4D44', lineHeight: 1.5 }}>
                      {clueLine}
                    </p>
                  ) : null}

                  {itemCode ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13, color: '#56655C' }}>{'Item code'}</span>
                      <span className="m" style={{ padding: '6px 10px', borderRadius: 8, background: '#EFE9DB', fontWeight: 600, fontSize: 14 }}>
                        {itemCode}
                      </span>
                      <button
                        type="button"
                        onClick={copyItemCode}
                        aria-label={'Copy item code'}
                        style={{ minHeight: 44, border: 0, background: 'none', color: '#B65410', font: "700 13px 'Plus Jakarta Sans',sans-serif", cursor: 'pointer' }}
                      >
                        {codeCopied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  ) : null}

                  {/* The holding partner point. Only the two fields the public DTO
                      publishes are shown: the business name and the coarse area
                      its address was reduced to. */}
                  <div style={{ padding: 20, borderRadius: 22, background: '#fff', border: '1px solid #E4DDCC', display: 'flex', gap: 16, alignItems: 'center' }}>
                    <div style={{ width: 56, height: 56, borderRadius: 16, background: '#0B3B26', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18, flex: 'none' }}>
                      {agentMark}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#B65410', letterSpacing: '.1em' }}>{'HELD BY VERIFIED PARTNER POINT'}</div>
                      <div style={{ fontWeight: 800, fontSize: 17, marginTop: 2 }}>{agentBusinessName || 'Approved agent'}</div>
                      <div style={{ fontSize: '13.5px', color: '#56655C' }}>
                        {agentRoughArea ? `Agent area: ${agentRoughArea}` : 'Secure collection after ownership checks'}
                      </div>
                    </div>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#145236" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Verified" role="img">
                      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  </div>

                  {/* ONE primary action: the existing session-gated "It's Mine"
                      entry into the ownership claim, drawn the way the artboard
                      draws it. No second claim path is created here. */}
                  <div className="r4m-item-claim-panel" style={{ padding: 26, borderRadius: 24, background: '#0B3B26', color: '#fff', display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <h2 className="d r4m-item-claim-heading" style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>{'Is this yours?'}</h2>
                    <div className="r4m-item-claim-steps" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div className="tl">
                        <span className="b" style={{ background: '#EA7A1C', color: '#1F1003' }}>1</span>
                        <div>
                          <div style={{ fontWeight: 700 }}>{'Prove it’s yours'}</div>
                          <div style={{ fontSize: '13.5px', color: '#BFD6C7', lineHeight: 1.5 }}>{'Answer a few questions only the owner would know.'}</div>
                        </div>
                      </div>
                      <div className="tl">
                        <span className="b" style={{ background: 'rgba(255,255,255,.12)' }}>2</span>
                        <div>
                          <div style={{ fontWeight: 700 }}>{'Pay the recovery fee by M-Pesa'}</div>
                          <div style={{ fontSize: '13.5px', color: '#BFD6C7', lineHeight: 1.5 }}>{'The fee for this category is shown before you pay.'}</div>
                        </div>
                      </div>
                      <div className="tl">
                        <span className="b" style={{ background: 'rgba(255,255,255,.12)' }}>3</span>
                        <div>
                          <div style={{ fontWeight: 700 }}>{'Collect with your code and ID'}</div>
                          <div style={{ fontSize: '13.5px', color: '#BFD6C7', lineHeight: 1.5 }}>{'The agent matches your national ID before release.'}</div>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-o"
                      style={{ minHeight: 54, fontSize: 16, marginTop: 4 }}
                      onClick={handleClaimClick}
                      disabled={claimBusy}
                      aria-busy={claimBusy || undefined}
                    >
                      {claimBusy ? 'Checking your session…' : 'This is mine, start a claim'}
                      <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </button>
                    <p style={{ margin: 0, fontSize: '12.5px', color: '#A9C4B3' }}>
                      {"You'll need a Return4me account. False claims are logged and can be reported."}
                    </p>
                  </div>

                  {/* Why some details stay private, in customer language. The
                      artboard draws this as one small print band rather than a
                      titled section, and it says the same thing the page always
                      said: the handover is coordinated, never guaranteed. The
                      masking itself is shown, not described: the clue line above
                      carries only the masked field the server publishes and a
                      sensitive document's photo panel says why it is absent. */}
                  <div id="item-privacy-heading" style={{ padding: '16px 18px', borderRadius: 16, background: '#F1ECDF', fontSize: 13, lineHeight: 1.55, color: '#3D4D44' }}>
                    {"Recovery is not guaranteed. Return4me coordinates the handover through approved agents and doesn't hold items itself."}
                    {/* The full privacy statement stays in the page for assistive
                        technology without changing the band the artboard draws. */}
                    <span className="sr-only">{' Anyone can open this page, so it shows only what helps the rightful owner recognise the item. Full names, document numbers and a finder’s contact details are never published, and proof of ownership is collected only inside the private claim process.'}</span>
                  </div>
                </div>
              </div>
            </div>
        )}
      </div>
    </R4mPage>
  );
}
