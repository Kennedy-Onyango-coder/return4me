import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('Group G page-scope wiring', () => {
  it('registers dedicated StaffAuth and Support page roots', () => {
    const page = read('src/components/r4m/R4mPage.tsx');
    expect(page).toContain("'staff-auth'");
    expect(page).toContain("'support'");
  });

  it('scopes both activation routes to Support without moving token values into React state', () => {
    const app = read('src/App.tsx');
    expect(app).toContain('<R4mPage page="support" className="r4m-customer-activation-page r4m-support-page">');
    expect(app).toContain('<R4mPage page="support" className="r4m-agent-activation-page r4m-support-page">');
    expect(app).toContain('hasToken={route.hasToken}');
    expect(app).not.toContain('token={route.token}');
  });

  it('scopes Help, Privacy and Terms to the Support artboard', () => {
    const app = read('src/App.tsx');
    expect(app).toContain('<R4mPage page="support" className="r4m-public-legal-page r4m-support-page w-full">');
    expect(app).toContain('<HelpView setView={goToView} />');
    expect(app).toContain('<PrivacyView setView={setView} />');
    expect(app).toContain('<TermsView setView={setView} anchor={termsAnchor} onAnchorApplied={clearTermsAnchor} />');
  });

  it('scopes the existing admin gate and agent sign-in without changing AgentView', () => {
    const admin = read('src/components/AdminView.tsx');
    const app = read('src/App.tsx');
    expect(admin).toContain('data-r4m-page={!token ? "staff-auth" : undefined}');
    expect(app).toContain('<R4mPage page={agentToken ? "agent" : "staff-auth"}');
    expect(app).toContain('const staffAuthEntry = !customerMode');
    expect(app).toContain('{(!staffAuthEntry || isOffline) && (<PublicNav');
    expect(app).toContain('&& !staffAuthEntry');
    expect(app).toContain('const supportPageActive = !customerMode');
    expect(app).toContain('{!supportPageActive');
    expect(app).toContain('className="r4m-agent-staff-auth-shell"');
    expect(app).toContain('className="r4m-agent-staff-auth-left"');
    expect(app).toContain('className="r4m-agent-staff-auth-right"');
    expect(read('src/styles/r4m-ui/group-g-overrides.css')).toContain('.r4m-agent-staff-auth-shell');
    // The existing authentication component remains the sole owner of its
    // phone/code handlers, endpoints, resend and registration behaviour.
    const agent = read('src/components/AgentView.tsx');
    expect(agent).toContain("fetch('/api/auth/request-otp'");
    expect(agent).toContain("fetch('/api/auth/verify-otp'");
    expect(agent).toContain('handleResendOtp');
  });

  it('maps Help and legal document roots to Support without inventing an entrance animation', () => {
    expect(read('src/components/HelpView.tsx')).toContain('className="wrap mx-auto w-full max-w-4xl');
    expect(read('src/components/PrivacyView.tsx')).toContain('className="wrap r4m-public-legal-content r4m-legal-document"');
    expect(read('src/components/TermsView.tsx')).toContain('className="wrap r4m-public-legal-content r4m-legal-document"');
    const overrides = read('src/styles/r4m-ui/group-g-overrides.css');
    expect(overrides).not.toContain('.r4m-ui[data-r4m-page="support"] .rv');
    expect(overrides).toContain('animation: r4m-spin 1s linear infinite');
  });


  it('ports the real ErrorBoundary fallback into the crash artboard without exposing traces by default', () => {
    const boundary = read('src/components/ErrorBoundary.tsx');
    expect(boundary).toContain('className="r4m-support-crash"');
    expect(boundary).toContain('role="alert"');
    expect(boundary).toContain('Something went wrong');
    expect(boundary).toContain('The application encountered a runtime exception.');
    expect(boundary).toContain('<details className="r4m-support-crash-details">');
    expect(boundary).toContain('aria-label="Reload Application"');
    expect(boundary).not.toContain('max-h-60 space-y-2');
  });

  it('adds a working searchable Support topic field while retaining all existing help facts', () => {
    const help = read('src/components/HelpView.tsx');
    expect(help).toContain('id="help-search"');
    expect(help).toContain('value={searchQuery}');
    expect(help).toContain('onChange={(event) => setSearchQuery(event.target.value)}');
    expect(help).toContain('matchesHelpQuery');
    expect(read('src/App.tsx')).not.toContain('r4m-activation-motion');
    expect(help).toContain('No help topics match that search.');
    expect(help).toContain('support@return4me.co.ke');
    expect(help).toContain('privacy@return4me.co.ke');
    expect(help).toContain('security@return4me.co.ke');
  });

  it('ports Privacy and Terms into the drawn sticky contents rail without changing legal copy or privacy handlers', () => {
    const privacy = read('src/components/PrivacyView.tsx');
    const terms = read('src/components/TermsView.tsx');
    expect(privacy).toContain('aria-label="On this page"');
    expect(terms).toContain('aria-label="On this page"');
    for (let section = 1; section <= 10; section += 1) {
      expect(privacy).toContain(`id="privacy-section-${section}"`);
    }
    for (let section = 1; section <= 13; section += 1) {
      expect(terms).toContain(`id="terms-section-${section}"`);
    }
    expect(privacy).toContain("purpose: 'data_deletion'");
    expect(privacy).toContain("fetch('/api/auth/request-data-deletion'");
    expect(terms).toContain('id="fee-schedule"');
    const overrides = read('src/styles/r4m-ui/group-g-overrides.css');
    expect(overrides).toContain('.r4m-legal-layout');
    expect(overrides).toContain('.r4m-legal-toc');
    expect(overrides).toContain('@media (max-width: 760px)');
  });

  it('keeps copied StaffAuth and Support CSS out of the implementation diff', () => {
    const index = read('src/index.css');
    expect(index).toContain('@import "./styles/r4m-ui/pages/staff-auth.css";');
    expect(index).toContain('@import "./styles/r4m-ui/pages/support.css";');
  });
});
