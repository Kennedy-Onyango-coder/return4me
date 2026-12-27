import React, { useState } from 'react';
import { Check, Plus, ShieldCheck } from 'lucide-react';
import AppearanceControl from './AppearanceControl';
import type { AppearancePreference } from '../utils/appearancePreference';

// =============================================================================
// The public "Become an agent" page, ported to the BecomeAgent artboard.
// =============================================================================
// The drawing is a five-section public page: hero (with the framed handover
// photo and the verified-partner badge), "Why join", "How it works" beside the
// cream "What you'll need" panel, the four-question FAQ, and the site footer the
// shared public chrome renders. `src/styles/r4m-ui/entry-overrides.css` carries
// that shell under this page root; `pages/become-agent.css` (a byte-identical
// mirror of the design pack) carries the artboard's `.btn`, `.lift`, `.rv`,
// `.faq` and slide rules, so this file only ever writes class names.
//
// The drawn prose is sample copy. Every sentence the product really prints is
// carried inside the drawn blocks instead — the three responsibilities ("Why
// join"), the four handover steps, the five application requirements and the
// three real approval stages (the cream panel), and the four FAQ answers — and
// the drawing was corrected to print the same words, so the frame and the page
// state one thing. Corrections are recorded in docs/drawing-corrections.md.
//
// This page still REGISTERS nothing, AUTHENTICATES nobody and calls no API: it
// explains an existing role and hands the visitor to /agent_portal, which stays
// the only registration and agent sign-in surface.

interface BecomeAgentViewProps {
  /** Opens the existing agent surface (/agent_portal), where sign-in AND application already live. */
  onContinueToAgentPortal: () => void;
  /** Public cross-link back to the Sign In chooser. */
  onSignIn: () => void;
  /** App-owned preference remains available on this page, relocated into its hero action group. */
  appearance?: AppearancePreference;
  onAppearanceChange?: (appearance: AppearancePreference) => void;
}

/** The three real responsibilities of the role; AgentView enforces each one. */
const responsibilities: Array<{ title: string; body: string }> = [
  {
    title: 'Earn on each handover',
    body: 'A commission share for every completed handover, paid via Personal M-Pesa after the dispute window closes and settlement is approved and initiated.',
  },
  {
    title: 'New people through your door',
    body: 'Finders and owners visit your shop, and your business is named on every listing you hold.',
  },
  {
    title: 'Simple tools',
    body: "One dashboard to confirm drop-off codes, see what's in your custody and complete handovers.",
  },
];
/**
 * The four handover steps an agent works through, in the order they happen. The
 * captions are AgentView's own words for the same four actions.
 */
const handoverSteps: Array<{ title: string; body: string }> = [
  {
    title: "Confirm the finder's drop-off code",
    body: 'Type the R4M code they show you and check the item matches.',
  },
  {
    title: 'Keep it safe',
    body: 'The item shows as “in your custody” until the owner claims and pays.',
  },
  {
    title: "Match the owner's national ID",
    body: 'Always compare the name on their ID with the name on the system before entering the collection code.',
  },
  {
    title: 'Hand over and get paid',
    body: 'This records your payout as pending settlement — funds are not released until the dispute window closes and settlement is approved and initiated.',
  },
];

/** Exactly what the agent application asks for — the fields AgentView collects. */
const requirements: string[] = [
  'A business or shop name and a fixed location open to the public, with a clear photograph of the shop front (up to 5MB).',
  'A national ID for vetting, plus a clear photograph of the ID document itself (up to 5MB), seen only by authorised reviewers.',
  'A business email address — your activation notice is sent there.',
  'An M-Pesa payout number — a personal M-Pesa phone number (M-Pesa Send Money). Till numbers, Paybill numbers and Pochi la Biashara are not supported at launch.',
  'Agreement to the Terms of Service, the Agent Partner Agreement and the Agent Code of Conduct, and acknowledgement of the Privacy Policy and the handling of your application and vetting information.',
];

/** The three stages every application goes through, in the order AgentView states them. */
const approvalStages: Array<{ label: string; description: string }> = [
  { label: 'Details & location', description: 'your business details and location are checked.' },
  { label: 'Identity and premises review', description: 'your national ID document and shop-front photograph are checked securely by an authorised administrator.' },
  { label: 'Activation notice', description: 'you are notified by email once you are activated.' },
];

/** The two facts AgentView already tells a pending applicant, kept verbatim. */
const approvalNotes: string[] = [
  'An administrator approves your application before you can receive any item.',
  'You must verify your email using the link we send you. An administrator separately reviews your application and approves it. Both steps must be complete before you can operate.',
];

/** Four questions, answered only in copy the product already prints. */
const faqs: Array<{ question: string; answer: string }> = [
  {
    question: 'How much do I earn per handover?',
    answer: 'Your commission share depends on the item category and is set by Return4me. You see it on each handover in your Earnings tab before it is paid.',
  },
  {
    question: 'When do I get paid?',
    answer: 'Commission is booked when a handover completes and paid to your Personal M-Pesa after the dispute window closes and settlement is approved and initiated. Pending amounts stay separate from paid amounts.',
  },
  {
    question: 'What if the wrong person collects an item?',
    answer: 'Always match the name on the owner’s national ID with the document name on the system before typing the collection code. Incorrect handovers result in permanent agent suspension. The handover is a guarded moment between two people in one place — never an arrangement between strangers.',
  },
  {
    question: 'Can I change my payout number later?',
    answer: 'Yes. A new number is never used until an administrator has called to confirm you control it and a second, different administrator has approved the change.',
  },
];

export default function BecomeAgentView({ onContinueToAgentPortal, onSignIn, appearance, onAppearanceChange }: BecomeAgentViewProps) {
  // The drawing opens its FAQ at the first question; the page does the same.
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <main className="fade-in rv ba-page">
      <section className="wrap ba-hero" aria-labelledby="agent-hero-heading">
        <div className="ba-hero-copy">
          <div className="eyebrow rv">For shops, restaurants &amp; receptions</div>
          <h1 id="agent-hero-heading" className="d rv d1">
            Turn your counter into a <span>return point.</span>
          </h1>
          <p className="ba-lead rv d2">
            Approved agents receive found items, keep them safe and hand them to verified owners. You earn a
            commission share on every completed handover, paid to your Personal M-Pesa.
          </p>
          <div className="ba-actions rv d3">
            <button type="button" className="btn btn-o" onClick={onContinueToAgentPortal}>
              Apply to become an agent
              <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <button type="button" className="btn btn-g" onClick={onContinueToAgentPortal}>
              Agent sign in
            </button>
            {appearance && onAppearanceChange && (
              <AppearanceControl
                value={appearance}
                onChange={onAppearanceChange}
                labels={{
                  appearance: 'Appearance',
                  light: 'Switch to light mode',
                  dark: 'Switch to dark mode',
                  system: 'Use system appearance',
                }}
              />
            )}
          </div>
        </div>
        <div className="ba-photo">
          <img
            className="kb"
            src="/assets/return4me-agent-handover-1440w.webp"
            alt="A Return4me agent handing a wallet back to its owner"
          />
          <div className="ba-badge">
            <span className="ba-badge-icon">
              <ShieldCheck size={20} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div>
              <strong>Verified Return4me Partner Point</strong>
              <small>Shown on every item you hold</small>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap ba-why" aria-labelledby="agent-why-heading">
        <div className="eyebrow">Why join</div>
        <h2 id="agent-why-heading" className="d">
          Good for your community. Good for footfall.
        </h2>
        <div className="ba-cards">
          {responsibilities.map((item, index) => (
            <article key={item.title} className={index === 1 ? 'ba-card ba-card-dark lift' : 'ba-card lift'}>
              <span className="m ba-num">0{index + 1}</span>
              <h3 className="d">{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap ba-how" aria-labelledby="agent-how-heading">
        <div className="ba-howrow">
          <div className="ba-howcol">
            <div className="eyebrow">How it works</div>
            <h2 id="agent-how-heading" className="d">
              From drop-off to handover
            </h2>
            <ol className="ba-steps">
              {handoverSteps.map((step, index) => (
                <li key={step.title}>
                  <span aria-hidden="true">{index + 1}</span>
                  <div>
                    <div className="ba-step-title">{step.title}</div>
                    <div className="ba-step-body">{step.body}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="ba-need">
            <h3 className="d">What you'll need</h3>
            <ul>
              {requirements.map((requirement) => (
                <li key={requirement}>
                  <Check size={20} strokeWidth={2.4} aria-hidden="true" />
                  <span>{requirement}</span>
                </li>
              ))}
            </ul>
            <div className="ba-after">
              <h4>How your application is approved</h4>
              <ol>
                {approvalStages.map((stage) => (
                  <li key={stage.label}>
                    <strong>{stage.label}</strong> — {stage.description}
                  </li>
                ))}
              </ol>
              {approvalNotes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="wrap ba-faq" aria-labelledby="agent-faq-heading">
        <div className="ba-faqrow">
          <div className="ba-faqhead">
            <div className="eyebrow">Questions</div>
            <h2 id="agent-faq-heading" className="d">
              Agent FAQ
            </h2>
            <p>
              Agent sign-in and registration are handled on the same secure page. Your application is reviewed
              before an account is activated.
            </p>
            <button type="button" className="btn btn-g" onClick={onSignIn}>
              Back to Sign In
            </button>
          </div>
          <div className="ba-faqbody">
            {faqs.map((faq, index) => {
              const open = openFaq === index;
              return (
                <div key={faq.question} className={open ? 'faq open' : 'faq'}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`agent-faq-answer-${index}`}
                    onClick={() => setOpenFaq(open ? -1 : index)}
                  >
                    {faq.question}
                    <span className="pl" aria-hidden="true">
                      <Plus size={14} strokeWidth={2.6} />
                    </span>
                  </button>
                  {open && <p id={`agent-faq-answer-${index}`}>{faq.answer}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}

