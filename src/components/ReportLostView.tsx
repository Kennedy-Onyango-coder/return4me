import React, { useEffect, useState } from 'react';
import { Loader2, Search, LogIn, ShieldCheck, MapPin } from 'lucide-react';
import { Button } from './ui';
import LostReportsSection from './customer/LostReportsSection';

// =============================================================================
// PHASE 11A — "REPORT A LOST ITEM" (public entry point)
// =============================================================================
// WHY THIS EXISTS
// The Phase 11 forensic audit found that the public navbar's "I Lost
// Something" destination (/lost) renders the CLAIM/TRACK journey only, while
// the actual lost-item reporting experience lived exclusively inside
// /account -> CustomerDashboard -> LostReportsSection. A visitor who had lost
// something therefore had no discoverable way to report it.
//
// This page is that missing entry point. It is deliberately a THIN SHELL: it
// resolves whether a customer session exists and then either
//   (a) renders the EXISTING customer component (LostReportsSection, which owns
//       LostReportWizard) — there is exactly ONE reporting form in this product,
//       not a second divergent one; or
//   (b) states plainly that signing in is required and hands off to the
//       EXISTING authentication boundary (/account) with a validated return
//       path pointing back here.
//
// WHAT IT DELIBERATELY DOES NOT DO
//   - It introduces no authentication of its own. The session check is the same
//     GET /api/customer/me the account surface already performs, and the sign-in
//     hand-off is the same /account?next= mechanism /item/:id already uses.
//   - It posts nothing. Lost-report creation stays customer-authenticated
//     (POST /api/lost-reports behind requireCustomerAuth); this page cannot and
//     does not create a report.
//   - It makes lost reports public. Nothing here is a discovery surface:
//     unauthenticated visitors see no report data at all, and the server has no
//     public lost-report endpoint to call.
//   - It never renders a protected identifier. No document number, hash,
//     session token or OTP is displayed anywhere on this page.

interface Props {
  /** Hands off to the existing /account authentication boundary. */
  onSignIn: () => void;
  /** Opens the public /item/:id page for a possible match. */
  onOpenItem: (itemId: string) => void;
  /** The "something of mine may already have been found" journey (/lost). */
  onBrowseFound: () => void;
  /** Opens the customer's own account surface (/account). GROUP C. */
  onOpenAccount: () => void;
}

export default function ReportLostView({ onSignIn, onOpenItem, onBrowseFound, onOpenAccount }: Props) {



  // GROUP C v2 — THE DRAWING'S CARRY-OVER BANNER.
  // Every drawn ReportLost state opens with "Carried over from your search:
  // “…” · County" and a Clear action, so the page reads the two values the
  // Browse journey already promises to carry ("We'll carry over your search and
  // filters…"). They arrive as ordinary URL parameters on this page — nothing is
  // posted, nothing is stored, and the report itself is unchanged: the banner is
  // a reminder of what the visitor was looking at, not a prefill of their
  // private report fields.
  //
  // `readCarryOver` is deliberately tolerant: a missing/garbage value simply
  // means no banner, which is also the state a visitor who did not come from a
  // search sees.
  const [carry, setCarry] = useState<{ query: string; county: string } | null>(() => readCarryOver());

  const clearCarry = () => {
    setCarry(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('q');
      url.searchParams.delete('county');
      window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
    } catch {
      // A browser that refuses the URL update keeps the banner dismissed in
      // memory; nothing about the report depends on the address bar.
    }
  };

  // Same three-state model the account surface uses: we do not know yet, the
  // server says there is no session, or there is one. `hasSession` is null only
  // while the check is in flight.
  const [hasSession, setHasSession] = useState<boolean | null>(null);

  // GROUP C — the artboard's success state. It is set by the report section once
  // the server has answered with a reference, and until then this page renders
  // the wizard exactly as before. Nothing about the submission lives here.
  const [created, setCreated] = useState<{ reference: string; unclassified: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/customer/me');
        if (cancelled) return;
        setHasSession(res.ok);
      } catch {
        // The check could not complete. Fail to the SIGN-IN side: a visitor who
        // is actually authenticated can sign in again, whereas rendering the
        // reporting experience on an unverified assumption would be the wrong
        // direction to fail in.
        if (!cancelled) setHasSession(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ---------------- CHECKING ----------------
  if (hasSession === null) {
    return (
      <div className="flex-grow flex items-center justify-center w-full py-24">
        <Loader2 className="animate-spin text-primary-green" size={26} />
      </div>
    );
  }

  // ---------------- SIGNED IN: the existing reporting experience ----------------
  // The very same component the account dashboard mounts. `startInWizard` opens
  // the existing LostReportWizard immediately, so a visitor who clicked
  // "Report a Lost Item" lands on the form rather than on a list they would have
  // to search through.
  if (hasSession) {
    return (
      <section className="r4m-public-report-page r4m-lost-report-layout w-full" aria-labelledby="report-lost-heading">
        <div className="r4m-lost-report-main">
        <button type="button" className="r4m-lost-report-back" onClick={onBrowseFound}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          Back to found items
        </button>
        <div className="r4m-lost-report-heading">
          <h2 id="report-lost-heading">
            {'Report a lost item'}
          </h2>
          <p>
            {'Not in the found list yet? Tell us what you lost. Your report stays private, and we check every new found item against it.'}
          </p>
        </div>

        {carry && !created && (
          /* The drawing's carried-over reminder: the magnifier, the two carried
             values and the Clear action, on the 14px #FCE9D6 band. */
          <div className="r4m-lost-report-carry">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span>
              {/* The drawing closes the bold run at the colon and spaces after
                  it (`</b> “national id”`). Keeping the space inside `<b>` made
                  the bold 3px wider and pushed the carried-over text right. */}
              <b>Carried over from your search:</b>{' '}
              {[carry.query ? `“${carry.query}”` : '', carry.county].filter(Boolean).join(' · ')}
            </span>
            <button type="button" onClick={clearCarry}>{'Clear'}</button>
          </div>
        )}

        {created ? (
          /* GROUP C — the artboard's success state. The reference is the one the
             server returned; nothing here is invented, and the alert wording is
             the product's own email-only promise. */
          <div className="r4m-lost-report-success rv">
            <div className="pop" aria-hidden="true">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path className="draw" d="M20 6 9 17l-5-5" />
              </svg>
            </div>
            <h3 className="r4m-lost-report-success-title">{'Your lost report is live'}</h3>
            <p className="r4m-lost-report-success-copy">
              {"We're checking it against every new found item. You'll get an email as soon as something looks like a match."}
            </p>
            <div className="r4m-lost-report-success-reference">
              <span>{'REPORT REFERENCE'}</span>
              <div className="m">{created.reference}</div>
            </div>
            <div className="r4m-lost-report-success-acts">
              <button type="button" className="btn btn-p" onClick={onOpenAccount}>{'Go to My Account'}</button>
              <button type="button" className="btn btn-g" onClick={onBrowseFound}>{'Keep searching found items'}</button>
            </div>
            {created.unclassified && (
              <p className="r4m-lost-report-success-note">
                {'This report is unclassified. Possible matches can be checked once an administrator assigns a category.'}
              </p>
            )}
          </div>
        ) : (
          <div className="r4m-lost-report-card-shell">
            <LostReportsSection
              startInWizard
              onOpenItem={onOpenItem}
              onSessionExpired={onSignIn}
              onReportCreated={(reference, unclassified) => setCreated({ reference, unclassified })}
            />
          </div>
        )}
        </div>
        <aside className="r4m-lost-report-aside" aria-label="How matching works">
          <section>
            <p className="r4m-lost-report-aside-eyebrow">How matching works</p>
            <ol>
              <li><strong>01</strong><span>Finders hand items to approved agents, who list them.</span></li>
              <li><strong>02</strong><span>We compare each new item with your private report.</span></li>
              <li><strong>03</strong><span>You get an alert, review the masked listing and claim it.</span></li>
            </ol>
          </section>
          {/* GROUP C — the drawing bolds the first sentence in the darker ink
              (`<b style="color:#0F2419">`); the body sentence stays #3D4D44. */}
          <p className="r4m-lost-report-guarantee"><b>Recovery is not guaranteed.</b> Many items are never handed in. Reporting early gives you the best chance.</p>
        </aside>
      </section>
    );
  }

  return <SignedOutCard onSignIn={onSignIn} onBrowseFound={onBrowseFound} />;
}

/**
 * GROUP C v2 — the two values the drawing carries over, read from the URL.
 * `q` is what the visitor searched for and `county` the area filter they had
 * applied on Browse. Both are trimmed, stripped of control characters and
 * length-capped before they are rendered as text; a missing pair simply means
 * the visitor did not arrive from a search, and no banner is drawn.
 */
const CARRY_VALUE_MAX = 80;

function readCarryOver(): { query: string; county: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const clean = (value: string | null) =>
      (value || '')
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .trim()
        .slice(0, CARRY_VALUE_MAX);
    const query = clean(params.get('q'));
    const county = clean(params.get('county'));
    if (!query && !county) return null;
    return { query, county };
  } catch {
    return null;
  }
}

/**
 * The unauthenticated state. It shows WHY an account is needed and what happens
 * to the report, then hands off to the existing authentication surface. No
 * report field, no report list and no identifier is rendered here — this is a
 * prompt, not a form.
 */
function SignedOutCard({ onSignIn, onBrowseFound }: Pick<Props, 'onSignIn' | 'onBrowseFound'>) {



  return (
    <section className="r4m-lost-report-signed-out w-full" aria-labelledby="report-lost-heading">
      <button type="button" className="r4m-lost-report-back" onClick={onBrowseFound}><span aria-hidden="true">←</span> Back to found items</button>
      <h2 id="report-lost-heading" className="text-xl sm:text-2xl font-bold text-brand-dark-text">
        {'Report a lost item'}
      </h2>
      <p className="mt-1 text-sm text-brand-muted-text leading-relaxed max-w-2xl">
        {'A Return4me account is required to report something lost. That is what lets us contact you when a possible match appears, and it is why nobody else can file a report on your behalf.'}
      </p>

      <div className="mt-5 bg-white border border-brand-border rounded-2xl p-5 sm:p-6 max-w-xl space-y-4">
        <ul className="space-y-3">
          <li className="flex items-start gap-3">
            <ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-primary-green" />
            <span className="text-sm text-brand-dark-text leading-relaxed">
              {'Your report is private. Lost reports cannot be browsed — only you see yours.'}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Search size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-primary-green" />
            <span className="text-sm text-brand-dark-text leading-relaxed">
              {'Anything that looks similar to your report is shown as a possible match — never as a confirmation of ownership.'}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <LogIn size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-primary-green" />
            <span className="text-sm text-brand-dark-text leading-relaxed">
              {'Signing in takes a moment, and you are returned straight here to finish your report.'}
            </span>
          </li>
        </ul>

        <Button variant="primary" size="lg" className="w-full" onClick={onSignIn}>
          <LogIn size={16} aria-hidden="true" />
          {'Sign in to report a lost item'}
        </Button>

        <button
          type="button"
          onClick={onBrowseFound}
          className="w-full inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-bold text-primary-green hover:underline cursor-pointer"
        >
          <MapPin size={14} aria-hidden="true" />
          {'Instead, search items that have been found'}
        </button>
      </div>
    </section>
  );
}
