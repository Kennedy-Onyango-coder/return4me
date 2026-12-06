import React from 'react';
import type { PublicViewName } from '../utils/publicRoutes';

interface PublicFooterProps {
  onNavigate: (view: PublicViewName) => void;
  onPrivacy: () => void;
  onTerms: () => void;
  onFeeSchedule: () => void;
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
      style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit', textAlign: 'left' }}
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
 * Everything the previous footer carried is still here: the official wordmark,
 * the public destinations, every legal destination (terms, privacy, claims,
 * complaints, the fee schedule anchor) and both support mailboxes. The
 * structure is now the artboard's: one brand column plus three link columns
 * (PLATFORM / POLICIES / ACCOUNT) over a bottom bar.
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
}: PublicFooterProps) {
  const columnStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '12px' };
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
            <p style={{ margin: '0', color: '#A9C4B3', fontSize: '13.5px', lineHeight: '1.65' }}>
              Return4me is operated by Elligrace Technologies Limited. Alerts are sent by email only.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '64px', flexWrap: 'wrap' }}>
            <nav aria-label="Explore Return4me" style={columnStyle}>
              <div style={columnHeadingStyle}>PLATFORM</div>
              <FooterLink onClick={() => onNavigate('owner')}>Browse found items</FooterLink>
              <FooterLink onClick={() => onNavigate('finder')}>I Found Something</FooterLink>
              <FooterLink onClick={() => onNavigate('becomeAgent')}>Become an Agent</FooterLink>
              <FooterLink onClick={() => onNavigate('help')}>Help &amp; FAQ</FooterLink>
            </nav>
            <nav aria-label="Information and policies" style={columnStyle}>
              <div style={columnHeadingStyle}>POLICIES</div>
              <FooterLink onClick={onTerms}>Terms of Use</FooterLink>
              <FooterLink onClick={onPrivacy}>Privacy Policy</FooterLink>
              <FooterLink href="/legal/index.html#claims">Claims and Handover</FooterLink>
              <FooterLink onClick={onFeeSchedule}>Fees and Payouts</FooterLink>
              <FooterLink href="/legal/index.html#complaints">Complaints</FooterLink>
              <FooterLink href="/privacy">Data access and erasure request</FooterLink>
            </nav>
            <div style={columnStyle}>
              <div style={columnHeadingStyle}>ACCOUNT</div>
              <FooterLink onClick={() => onNavigate('signin')}>Sign in</FooterLink>
              <FooterLink href="/account">My Account</FooterLink>
              <FooterLink href="mailto:support@return4me.co.ke">Contact Support</FooterLink>
              <FooterLink href="mailto:privacy@return4me.co.ke">Privacy requests</FooterLink>
            </div>
          </div>
        </div>
        <div style={{ marginTop: '56px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,.14)', display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', fontSize: '13.5px', color: '#A9C4B3' }}>
          <span>&copy; {new Date().getFullYear()} Return4me &middot; return4me.co.ke</span>
          <span>Payments and rewards via M-Pesa</span>
        </div>
      </div>
    </footer>
  );
}
