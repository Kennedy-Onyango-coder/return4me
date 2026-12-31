import React, { useState } from 'react';
import { Check, Plus, ShieldCheck } from 'lucide-react';

// =============================================================================
// The public "Become an agent" page, ported to the BecomeAgent artboard.
// =============================================================================
// The drawing is a five-section public page: hero (with the framed handover
// photo and the verified-partner badge), "Why join", "How it works" beside the
// cream "What you'll need" panel, the drawn "#apply" card, the four-question FAQ,
// and the site footer the shared public chrome renders.
// `src/styles/r4m-ui/entry-overrides.css` carries that shell under this page
// root; `pages/become-agent.css` (a byte-identical mirror of the design pack)
// carries the artboard's `.btn`, `.lift`, `.rv`, `.faq` and slide rules, so this
// file only ever writes class names.
//
// EVERY drawn sentence is the specification and is printed verbatim: the three
// "Why join" cards, the four handover steps, the five requirements, the FAQ and
// the "#apply" card's frame, eyebrow, heading and paragraph.
//
// THE DRAWN APPLICATION FORM IS NOT BUILT. Its fields (business name, contact
// person, county, area, M-Pesa number, opening hours), its two uploads (national
// ID and shop-front photographs) and its consent checkbox are recorded as
// DRAWN-NOT-LIVE in docs/drawing-corrections.md with their line numbers in all
// three reference copies. A form that collects an ID photograph and throws it
// away would be worse than no form: the registration contract, the consent and
// the secured upload flow all live at /agent_portal, and this page hands the
// visitor there instead. So the card keeps the drawing's frame, heading and
// spacing and prints only what is true: how registration actually works, and one
// primary action that goes to it.
//
// This page still REGISTERS nothing, AUTHENTICATES nobody, holds no session and
// calls no API of its own. Its links are real links to /agent_portal, which the
// app already serves as an addressable route.

interface BecomeAgentViewProps {
  /** Opens the existing agent surface (/agent_portal), where sign-in AND application already live. */
  onContinueToAgentPortal: () => void;
}

/** The three responsibilities the drawing prints; AgentView enforces each one. */
const responsibilities: Array<{ title: string; body: string }> = [
  {
    title: 'Earn on each handover',
    body: 'A commission share for every completed handover, paid via Personal M-Pesa once the dispute window closes.',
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
    body: 'The item shows as \u201Cin your custody\u201D until the owner claims and pays.',
  },
  {
    title: "Match the owner's national ID",
    body: 'Always compare the name on their ID with the name on the system before entering the collection code.',
  },
  {
    title: 'Hand over and get paid',
    body: 'Your commission is booked, then paid once the dispute window closes.',
  },
];

/** The five things the drawn "What you'll need" panel asks for. */
const requirements: string[] = [
  'A physical business location with a counter or reception',
  'A clear photo of your national ID (seen only by reviewers)',
  'A photo of the outside of your shop',
  "A Personal M-Pesa number (Till, Paybill and Pochi la Biashara aren't supported)",
  'Agreement to the Agent Partner Agreement and Code of Conduct',
];

/**
 * The three things registration at /agent_portal actually does, in order. Every
 * clause is AgentView's own behaviour: the account is opened in the business name
 * and confirmed by the emailed verification link (no code is sent by text
 * message), the collection point is a service county and sub-county, the payout
 * destination is a personal M-Pesa number, and vetting needs the national ID and
 * the shop-front photograph.
 */
const registrationSteps: string[] = [
  'Open your agent portal and confirm your email address with the link it emails you.',
  'Enter your business name, your service county and sub-county, and the personal M-Pesa number your share is sent to.',
  'Upload your national ID and a shop-front photograph, then submit for an administrator to review.',
];

/** Four questions; the first answer is the drawn sentence. */
const faqs: Array<{ question: string; answer: string }> = [
  {
    question: 'How much do I earn per handover?',
    answer:
      'Your commission share depends on the item category and is set by Return4me. You see it on each handover in your Earnings tab before it is paid.',
  },
  {
    question: 'When do I get paid?',
    answer:
      'Commission is booked when a handover completes and paid to your Personal M-Pesa once the dispute window closes. Pending amounts stay separate from paid amounts.',
  },
  {
    question: 'What if the wrong person collects an item?',
    answer:
      'Before an item leaves your premises you confirm the owner\u2019s identity and their collection code. The handover is a guarded moment between two people in one place \u2014 never an arrangement between strangers.',
  },
  {
    question: 'Can I change my payout number later?',
    answer:
      'Your payout destination is where Return4me sends your commission. Changing it is a reviewed process: a new number is never used until an administrator has called it and confirmed you control it, and a second, different administrator has approved the change. No verification code is sent in this deployment.',
  },
];

export default function BecomeAgentView({ onContinueToAgentPortal }: BecomeAgentViewProps) {
  // The drawing opens its FAQ at the first question; the page does the same.
  const [openFaq, setOpenFaq] = useState(0);

  // The drawn actions are real links to /agent_portal. A plain click stays inside
  // the single-page app, through the same navigation App.tsx already uses for this
  // surface; a modified click (new tab, middle button) is left to the browser,
  // because the link is a real one.
  const openPortal = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onContinueToAgentPortal();
  };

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
            <a href="/agent_portal" className="btn btn-o" onClick={openPortal}>
              Apply to become an agent
              <svg
                className="arr"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
            <a href="/agent_portal" className="btn btn-g" onClick={openPortal}>
              Agent sign in
            </a>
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
          </div>
        </div>
      </section>

      <section id="apply" className="wrap ba-apply" aria-labelledby="agent-apply-heading">
        <div className="ba-applycard">
          <div className="ba-applycopy">
            <div className="eyebrow">Apply</div>
            <h2 id="agent-apply-heading" className="d">
              Agent application
            </h2>
            <p>
              An administrator reviews every application and confirms your payout number by phone before you go live.
            </p>
          </div>
          {/* The drawn right-hand column is the application form. It is NOT built:
              see docs/drawing-corrections.md (DRAWN-NOT-LIVE) and the note at the
              top of this file. This column prints what registration actually is,
              and one primary action that goes to it. */}
          <div className="ba-applysteps">
            <p>
              Applications are completed inside the agent portal, where your consent is recorded and your documents
              are uploaded securely. It takes three steps:
            </p>
            <ol>
              {registrationSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <a href="/agent_portal" className="btn btn-p" onClick={openPortal}>
              Start your application
            </a>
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
