import type { ReactNode } from 'react';
import type { PublicViewName } from '../../utils/publicRoutes';

export interface PublicFooterProps {
  onNavigate: (view: PublicViewName) => void;
  onPrivacy: () => void;
  onTerms: () => void;
  onFeeSchedule: () => void;
  onReportLost: () => void;
  onOpenAccount: () => void;
}

interface FooterActionProps { children: ReactNode; onClick: () => void; }
function FooterAction({ children, onClick }: FooterActionProps) {
  return <button type="button" onClick={onClick} className="r4m-footer-link">{children}</button>;
}

interface FooterAnchorProps { href: string; children: ReactNode; }
function FooterAnchor({ href, children }: FooterAnchorProps) {
  return <a href={href} className="r4m-footer-link">{children}</a>;
}

/** Public footer using the approved four-column artboard structure and real app destinations. */
export default function PublicFooter({ onNavigate, onFeeSchedule, onReportLost, onOpenAccount }: PublicFooterProps) {
  return (
    <footer className="r4m-public-footer foot relative isolate overflow-hidden">
      <div className="wrap r4m-footer-wrap relative mx-auto">
        <div className="r4m-footer-grid">
          <section className="r4m-footer-brand" aria-label="About Return4me">
            <a href="/" onClick={(event) => { event.preventDefault(); onNavigate('home'); }} className="r4m-footer-logo" aria-label="Return4me home">
              <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" width={320} height={72} loading="lazy" decoding="async" />
            </a>
            <p>Return4me helps people in Kenya report lost items, browse found items and coordinate verified handovers through approved agents. Recovery is not guaranteed.</p>
          </section>

          <nav className="r4m-footer-column" aria-label="Platform">
            <h2>Platform</h2>
            <FooterAction onClick={() => onNavigate('owner')}>Browse found items</FooterAction>
            <FooterAction onClick={onReportLost}>I Lost Something</FooterAction>
            <FooterAction onClick={() => onNavigate('finder')}>I Found Something</FooterAction>
            <FooterAction onClick={() => onNavigate('becomeAgent')}>Become an Agent</FooterAction>
            <FooterAction onClick={() => onNavigate('help')}>Help &amp; FAQ</FooterAction>
          </nav>

          <nav className="r4m-footer-column" aria-label="Policies">
            <h2>Policies</h2>
            <FooterAnchor href="/legal/index.html#terms">Terms of Use</FooterAnchor>
            <FooterAnchor href="/legal/index.html#privacy">Privacy Policy</FooterAnchor>
            <FooterAnchor href="/legal/index.html#claims">Claims and Handover</FooterAnchor>
            <FooterAnchor href="/legal/index.html#fees">Fees and Payouts</FooterAnchor>
            <FooterAnchor href="/legal/index.html#complaints">Complaints</FooterAnchor>
            <details className="r4m-footer-more">
              <summary className="r4m-footer-link">More policies and privacy notices</summary>
              <div className="r4m-footer-more-links">
                <FooterAnchor href="/legal/index.html#finder">Finder Privacy Notice</FooterAnchor>
                <FooterAnchor href="/legal/index.html#agent-agreement">Agent Partner Agreement</FooterAnchor>
                <FooterAnchor href="/legal/index.html#agent-code">Agent Code of Conduct</FooterAnchor>
                <FooterAnchor href="/legal/index.html#listings">Public Listings and Images</FooterAnchor>
                <FooterAnchor href="/legal/index.html#cookies">Cookies and Browser Storage</FooterAnchor>
              </div>
            </details>
            <FooterAction onClick={onFeeSchedule}>Fee schedule</FooterAction>
            <FooterAnchor href="/privacy">Data access and erasure</FooterAnchor>
          </nav>

          <nav className="r4m-footer-column" aria-label="Account and support">
            <h2>Account</h2>
            <FooterAction onClick={() => onNavigate('signin')}>Sign in</FooterAction>
            <FooterAction onClick={onOpenAccount}>My Account</FooterAction>
            <FooterAction onClick={() => onNavigate('agent')}>Agent Portal</FooterAction>
            <FooterAnchor href="mailto:support@return4me.co.ke">Contact Support</FooterAnchor>
            <FooterAnchor href="mailto:privacy@return4me.co.ke">Privacy requests</FooterAnchor>
          </nav>
        </div>

        <div className="r4m-footer-bottom">
          <p>© {new Date().getFullYear()} Return4me · return4me.co.ke</p>
          <p>Payments and rewards via M-Pesa · Operated by Elligrace Technologies Limited</p>
        </div>
      </div>
    </footer>
  );
}
