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
    expect(app).toContain('{!staffAuthEntry && (<PublicNav');
    expect(app).toContain('{!staffAuthEntry');
    // The existing authentication component remains the sole owner of its
    // phone/code handlers, endpoints, resend and registration behaviour.
    const agent = read('src/components/AgentView.tsx');
    expect(agent).toContain("fetch('/api/auth/request-otp'");
    expect(agent).toContain("fetch('/api/auth/verify-otp'");
    expect(agent).toContain('handleResendOtp');
  });

  it('maps the live Help, Privacy and Terms roots onto the Support wrap and entrance motion', () => {
    expect(read('src/components/HelpView.tsx')).toContain('className="wrap rv mx-auto w-full max-w-4xl');
    expect(read('src/components/PrivacyView.tsx')).toContain('className="wrap rv r4m-public-legal-content');
    expect(read('src/components/TermsView.tsx')).toContain('className="wrap rv max-w-4xl');
    const overrides = read('src/styles/r4m-ui/group-g-overrides.css');
    expect(overrides).toContain('.r4m-ui[data-r4m-page="support"] .rv');
    expect(overrides).toContain('animation: r4m-rise .6s');
  });

  it('keeps copied StaffAuth and Support CSS out of the implementation diff', () => {
    const index = read('src/index.css');
    expect(index).toContain('@import "./styles/r4m-ui/pages/staff-auth.css";');
    expect(index).toContain('@import "./styles/r4m-ui/pages/support.css";');
  });
});
