import React from 'react';
import { User, Package, ShieldCheck, ArrowRight } from 'lucide-react';
import Button from './ui/Button';
import { ICON_SIZE } from './ui';

// PUBLIC SIGN-IN ENTRY (Phase 8.1)
// This page is a chooser only. It never authenticates, stores credentials or
// requests a code. Each account type hands off to its existing auth surface:
// Owner / Claimant -> /account (cookie session + emailed one-time code).
// Agent -> /agent_portal (token + emailed one-time code).

interface SignInViewProps {
  /** Opens the existing customer account surface (/account). */
  onOwnerSignIn: () => void;
  /** Opens the existing agent surface (/agent_portal). */
  onAgentSignIn: () => void;
  /** Opens the public agent journey (Become an Agent). */
  onBecomeAgent: () => void;
}

export default function SignInView({ onOwnerSignIn, onAgentSignIn, onBecomeAgent }: SignInViewProps) {
  return (
    <main className="r4m-entry-split fade-in rv text-body text-[var(--appearance-text-primary)]" aria-label="Sign in to Return4me">
      <section className="r4m-entry-visual" aria-label="Return4me in the community">
        <img
          className="r4m-entry-photo"
          src="/assets/return4me-app-user-nairobi-1440w.webp"
          alt="A woman in a Nairobi café using Return4me on her phone"
        />
        <a className="r4m-entry-logo" href="/" aria-label="Return4me home">
          <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" />
        </a>
        <div className="r4m-entry-message">
          <p className="r4m-entry-kicker">Return4me</p>
          <p className="r4m-entry-statement">One account to report, claim and track.</p>
        </div>
      </section>

      <section className="r4m-entry-form" aria-labelledby="signin-heading">
        <div className="r4m-entry-form-inner">
          <p className="r4m-entry-eyebrow">Sign in</p>
          <h1 id="signin-heading" className="text-display">Sign in to Return4me</h1>
          <p className="r4m-entry-intro text-body">Return4me has two kinds of account. Choose the one that matches you.</p>

          <div className="r4m-entry-choices">
            <section className="r4m-entry-choice rounded-panel shadow-raised" aria-labelledby="signin-owner-title" aria-describedby="signin-tracking-note">
              <div className="r4m-entry-choice-icon">
                <User size={ICON_SIZE.heading} aria-hidden="true" />
              </div>
              <div className="r4m-entry-choice-copy">
                <h2 id="signin-owner-title" className="text-body-large">Owner / Claimant</h2>
                <p>For people who lost something, want to claim a found item, or are tracking a claim they already started.</p>
                <ul>
                  <li>Search for a lost item</li>
                  <li>Claim a found item you own</li>
                  <li>Track or continue a claim</li>
                </ul>
              </div>
              <div className="r4m-entry-choice-action">
                <Button variant="primary" size="lg" className="w-full" onClick={onOwnerSignIn}>
                  Continue as Owner / Claimant
                  <ArrowRight size={ICON_SIZE.ui} aria-hidden="true" />
                </Button>
                <p>You sign in with your phone number and a one-time code sent to your verified email address.</p>
              </div>
            </section>

            <section className="r4m-entry-choice" aria-labelledby="signin-agent-title">
              <div className="r4m-entry-choice-icon">
                <Package size={ICON_SIZE.heading} aria-hidden="true" />
              </div>
              <div className="r4m-entry-choice-copy">
                <h2 id="signin-agent-title" className="text-body-large">Agent</h2>
                <p>For registered Return4me agents, or anyone applying to become one. Agents receive drop-offs, store items safely and hand them back to verified owners.</p>
                <p className="r4m-entry-vetting">
                  <ShieldCheck size={ICON_SIZE.emphasis} aria-hidden="true" />
                  <span>Agent applications are reviewed and vetted before an account is activated.</span>
                </p>
              </div>
              <div className="r4m-entry-choice-action">
                <Button variant="accent" size="lg" className="w-full" onClick={onAgentSignIn}>
                  Continue as Agent
                  <ArrowRight size={ICON_SIZE.ui} aria-hidden="true" />
                </Button>
                <p>Sign-in and new applications for agents are handled on the same secure page.</p>
              </div>
            </section>
          </div>

          <p id="signin-tracking-note" className="r4m-entry-tracking-note text-caption">Tracking a claim needs a Return4me account.</p>

          <div className="r4m-entry-agent-link">
            <div>
              <h2>Not an agent yet?</h2>
              <p>See what the work involves and what is required before you apply.</p>
            </div>
            <Button variant="outline" size="md" onClick={onBecomeAgent}>Become an Agent</Button>
          </div>
        </div>
      </section>
    </main>
  );
}
