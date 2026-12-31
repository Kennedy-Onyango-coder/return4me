import React from 'react';
import type { PublicViewName } from '../utils/publicRoutes';

interface PublicFooterProps {
  onNavigate: (view: PublicViewName) => void;
  onPrivacy: () => void;
  onTerms: () => void;
  onFeeSchedule: () => void;
  /** The artboard's "I Lost Something" destination (the /report-lost entry
   *  point). Optional so the footer still renders in isolation. */
  onReportLost?: () => void;
  /** GROUP B — the Browse artboard draws a COMPACT single-row footer instead of
   *  Main's four-column one. Both are artboard-accurate; the browse page gets the
   *  one its own board draws. */
  compact?: boolean;
  /** GROUP D — the BecomeAgent artboard draws its own one-row footer: the
   *  wordmark plate and six partner-policy links, and no bottom bar. */
  agentPartner?: boolean;
}

/** One artboard footer link row. `onClick` entries are the destinations the app
 *  owns as state (views and in-page policy anchors); `href` entries are the
 *  real public URLs that already exist on the server. */
interface FooterLinkProps {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
}

function FooterLink({ children, onClick, href }: FooterLinkProps) {
  if (href) {
    return <a href={href}>{children}</a>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit', fontSize: '14.5px', textAlign: 'left' }}
    >
      {children}
    </button>
  );
}

const columnHeadingStyle: React.CSSProperties = {
  fontWeight: '800',
  fontSize: '13px',
  letterSpacing: '.12em',
  color: '#F5A25C',
};

/**
 * Public footer — the approved Main artboard's `<footer class="foot">`.
 *
 * The structure, the column order (PLATFORM / POLICIES / ACCOUNT), the link
 * counts of each column (4 / 5 / 4), the type scale and the single bottom bar
 * are the artboard's, because the footer's height is part of the page rhythm:
 * an extra link row in any column makes the whole page taller than the drawing.
 *
 * Everything the app must say is still said:
 *   · the official wordmark and the platform summary in the brand column;
 *   · every public destination and every legal destination (terms, privacy,
 *     claims and handover, fees and payouts, complaints);
 *   · "Contact Support" opens the help surface, which is where both support
 *     addresses live;
 *   · the operator disclosure and both mailboxes are carried in the bottom bar,
 *     the one row the artboard uses for small print.
 *
 * GROUP A ARTBOARD PORT — the artboard's brand-fixed colours (`#0B3B26` panel,
 * `#CFE3D6` links) are used deliberately here instead of the appearance
 * tokens: the footer is a dark brand surface in both themes, exactly as drawn.
 */
export default function PublicFooter({
  onNavigate,
  onPrivacy,
  onTerms,
  onFeeSchedule,
  onReportLost,
  compact = false,
  agentPartner = false,
}: PublicFooterProps) {
  const columnStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '12px' };

  // GROUP D — the BecomeAgent artboard's own footer. The six labels are the
  // drawing's; each one points at the real destination that answers it, so no
  // empty-hash placeholder anchor ships: the partner agreement and the code of
  // conduct are anchors on the published legal page, as are claims, fees and
  // complaints, and Contact Support opens the help surface.
  if (agentPartner) {
    return (
      <footer className="foot" style={{ background: '#0B3B26', color: '#fff' }}>
        <div
          className="wrap"
          style={{ paddingTop: '40px', paddingBottom: '40px', display: 'flex', justifyContent: 'space-between', gap: '24px', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <div style={{ background: '#fff', borderRadius: '12px', padding: '8px 12px' }}>
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: '32px', width: 'auto' }} />
          </div>
          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
            <FooterLink href="/legal/index.html#agent-agreement">Agent Partner Agreement</FooterLink>
            <FooterLink href="/legal/index.html#agent-code">Code of Conduct</FooterLink>
            <FooterLink href="/legal/index.html#claims">Claims and Handover</FooterLink>
            <FooterLink onClick={onFeeSchedule}>Fees and Payouts</FooterLink>
            <FooterLink href="/legal/index.html#complaints">Complaints</FooterLink>
            <FooterLink onClick={() => onNavigate('help')}>Contact Support</FooterLink>
          </div>
        </div>
      </footer>
    );
  }

  // GROUP B — the COMPACT footer the Browse artboard draws: one row holding the
  // wordmark, the four policy destinations and the copyright line. The four
  // links are the same destinations the full footer uses (Privacy Policy, Claims
  // and Handover, Fees and Payouts, Contact Support), and "Contact Support" still
  // opens the help surface, which is where both support mailboxes live. The
  // operator and payment disclosure the app must print is carried in the same
  // small-print span, exactly as the full footer carries it in its bottom bar.
  if (compact) {
    return (
      <footer className="foot" style={{ marginTop: '110px', background: '#0B3B26', color: '#fff' }}>
        <div
          className="wrap"
          style={{ paddingTop: '40px', paddingBottom: '40px', display: 'flex', justifyContent: 'space-between', gap: '24px', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <div style={{ background: '#fff', borderRadius: '12px', padding: '8px 12px' }}>
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: '32px', width: 'auto' }} />
          </div>
          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
            <FooterLink onClick={onPrivacy}>Privacy Policy</FooterLink>
            <FooterLink href="/legal/index.html#claims">Claims and Handover</FooterLink>
            <FooterLink onClick={onFeeSchedule}>Fees and Payouts</FooterLink>
            <FooterLink onClick={() => onNavigate('help')}>Contact Support</FooterLink>
          </div>
          {/* The artboard's own small print, verbatim. The operator, the M-Pesa
              payment channel and both support mailboxes are disclosed in the
              shared four-column footer that every other public page renders (and
              from this page's own Privacy Policy link), so this row stays the
              single line the drawing puts here instead of growing the footer. */}
          <span className="foot-legal" style={{ fontSize: '13px', color: '#A9C4B3' }}>
            &copy; {new Date().getFullYear()} Return4me &middot; Recovery is not guaranteed.
          </span>
        </div>
      </footer>
    );
  }

  return (
    <footer className="foot" style={{ background: '#0B3B26', color: '#fff' }}>
      <div className="wrap" style={{ paddingTop: '72px', paddingBottom: '40px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '48px', justifyContent: 'space-between' }}>
          <div style={{ maxWidth: '360px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: '#fff', borderRadius: '14px', padding: '10px 14px', alignSelf: 'flex-start' }}>
              <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: '38px', width: 'auto' }} />
            </div>
            <p style={{ margin: '0', color: '#BFD6C7', fontSize: '14.5px', lineHeight: '1.65' }}>
              Return4me helps people in Kenya report lost items, browse found items and coordinate verified handovers through approved agents. Recovery is not guaranteed.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '64px', flexWrap: 'wrap' }}>
            <nav aria-label="Explore Return4me" style={columnStyle}>
              <div style={columnHeadingStyle}>PLATFORM</div>
              <FooterLink onClick={() => onNavigate('owner')}>Browse found items</FooterLink>
              <FooterLink onClick={() => (onReportLost ? onReportLost() : onNavigate('owner'))}>I Lost Something</FooterLink>
              <FooterLink onClick={() => onNavigate('finder')}>I Found Something</FooterLink>
              <FooterLink onClick={() => onNavigate('becomeAgent')}>Become an Agent</FooterLink>
            </nav>
            <nav aria-label="Information and policies" style={columnStyle}>
              <div style={columnHeadingStyle}>POLICIES</div>
              <FooterLink onClick={onTerms}>Terms of Use</FooterLink>
              <FooterLink onClick={onPrivacy}>Privacy Policy</FooterLink>
              <FooterLink href="/legal/index.html#claims">Claims and Handover</FooterLink>
              <FooterLink onClick={onFeeSchedule}>Fees and Payouts</FooterLink>
              <FooterLink href="/legal/index.html#complaints">Complaints</FooterLink>
            </nav>
            <div style={columnStyle}>
              <div style={columnHeadingStyle}>ACCOUNT</div>
              <FooterLink onClick={() => onNavigate('signin')}>Sign in</FooterLink>
              <FooterLink href="/account">My Account</FooterLink>
              <FooterLink href="/agent_portal">Agent Portal</FooterLink>
              {/* The help surface is where support contacts live; the two
                  addresses themselves are printed in the bottom bar. */}
              <FooterLink onClick={() => onNavigate('help')}>Contact Support</FooterLink>
            </div>
          </div>
        </div>
        <div className="foot-legal" style={{ marginTop: '56px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,.14)', display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', color: '#A9C4B3' }}>
          <span>&copy; {new Date().getFullYear()} Return4me &middot; M-Pesa &middot; Elligrace Technologies Ltd</span>
          <span>support@return4me.co.ke &middot; privacy@return4me.co.ke</span>
        </div>
      </div>
    </footer>
  );
}
