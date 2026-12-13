import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('R3 public onboarding, authentication and account artboard roots', () => {
  const app = read('src/App.tsx');
  const css = read('src/styles/r4m-ui/r3-public-overrides.css');

  it('scopes public agent, sign-in, activation and account routes to their artboard roots', () => {
    expect(app).toContain('<R4mPage page="become-agent"');
    expect(app).toContain('<R4mPage page="auth" className="r4m-public-signin-page');
    expect(app).toContain('<R4mPage page="support" className="r4m-customer-activation-page r4m-support-page">');
    expect(app).toContain('<R4mPage page="support" className="r4m-agent-activation-page r4m-support-page">');
    expect(app).toContain('<R4mPage page="account" className="r4m-customer-account-page r4m-claimant-account-page">');
    expect(app).toContain('r4m-public-legal-page');
  });

  it('keeps Help, Privacy and Terms inside the public shell without replacing their existing content', () => {
    expect(app).toContain('<HelpView setView={goToView} />');
    expect(app).toContain('<PrivacyView setView={setView} />');
    expect(app).toContain('<TermsView setView={setView} anchor={termsAnchor} onAnchorApplied={clearTermsAnchor} />');
  });

  it('preserves customer and agent activation boundaries and the existing account auth flow', () => {
    const customerActivation = read('src/components/CustomerActivationView.tsx');
    const agentActivation = read('src/components/AgentActivationView.tsx');
    const account = read('src/components/CustomerAccountView.tsx');
    expect(customerActivation).toContain('/api/customer/activate');
    expect(agentActivation).toContain('/api/agents/activate');
    expect(agentActivation).toContain('verifiedPending');
    expect(account).toContain('/api/customer/login');
    expect(account).toContain('/api/customer/register');
    expect(account).toContain('one-time verification code');
  });

  it('applies the handoff motion treatment and respects reduced-motion preferences', () => {
    const customerActivation = read('src/components/CustomerActivationView.tsx');
    const agentActivation = read('src/components/AgentActivationView.tsx');
    expect(read('src/components/BecomeAgentView.tsx')).toContain('fade-in rv');
    expect(read('src/components/SignInView.tsx')).toContain('fade-in rv');
    expect(customerActivation).toContain('py-8 sm:py-12 rv');
    expect(agentActivation).toContain('py-8 sm:py-12 rv');
    expect(css).toContain('.r4m-ui[data-r4m-page="auth"].r4m-public-signin-page');
    expect(css).toContain('.r4m-ui[data-r4m-page="auth"].r4m-customer-activation-page');
    expect(css).toContain('@media(prefers-reduced-motion:reduce)');
    expect(css).toContain('r4m-public-legal-content');
  });
});
