import React from 'react';
import { Package, ShieldCheck, Wallet, Store, Smartphone, IdCard, Mail, ArrowRight, Check, type LucideIcon } from 'lucide-react';
import Button from './ui/Button';
import SectionHeading from './ui/SectionHeading';
import Stepper from './ui/Stepper';
import { ICON_SIZE } from './ui';

// Public explanation of the existing agent role. This page does not register,
// authenticate, make requests or grant access. The only registration and
// sign-in surface remains /agent_portal.

interface BecomeAgentViewProps {
  /** Opens the existing agent surface (/agent_portal), where sign-in AND application already live. */
  onContinueToAgentPortal: () => void;
  /** Public cross-link back to the Sign In chooser. */
  onSignIn: () => void;
}

export default function BecomeAgentView({ onContinueToAgentPortal, onSignIn }: BecomeAgentViewProps) {
  const applyLabel = 'Continue to agent registration';

  const whyPoints: Array<{ title: string; body: string }> = [
    {
      title: 'You are the trusted third party',
      body: 'Neither side has to trust a stranger: the finder leaves the item with you and the owner collects it from you. One vetted person in the middle is what makes the exchange safe.',
    },
    {
      title: 'Nothing moves on an unconfirmed identity',
      body: 'Before an item leaves your premises you confirm the owner’s identity and their collection code. The handover is a guarded moment between two people in one place — never an arrangement between strangers.',
    },
    {
      title: 'Your premises become a recovery point',
      body: 'Offices, shops, campuses, matatu SACCOs and places of worship are where lost property actually accumulates. Registering one address gives those items a real place to be held — and a person answerable for them.',
    },
  ];

  const responsibilities: Array<{ icon: LucideIcon; title: string; body: string }> = [
    {
      icon: Package,
      title: 'Receive and store items',
      body: 'Finders drop items off at your premises using a drop-off code. You check the item in and hold it securely until its owner collects it.',
    },
    {
      icon: ShieldCheck,
      title: 'Verify owners in person',
      body: 'Before releasing anything you confirm the owner’s identity and their collection code. Every handover happens face to face, at your premises.',
    },
    {
      icon: Wallet,
      title: 'Earn on completed handovers',
      body: 'When an item is collected, the agent receives a share of the recovery fee for that handover.',
    },
  ];

  const handoverSteps = [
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

  const requirements: Array<{ icon: LucideIcon; text: string }> = [
    {
      icon: Store,
      text: 'A business or shop name, a fixed location open to the public, and a clear photograph of the shop front. Required: upload a clear, readable photo, up to 5MB.',
    },
    {
      icon: Smartphone,
      text: 'An M-Pesa payout number — a personal M-Pesa phone number (Send Money). Buy Goods till numbers, paybill numbers and Pochi la Biashara are not supported at launch',
    },
    {
      icon: IdCard,
      text: 'A national ID for vetting, plus a photo of the ID document itself. Required: upload a clear, readable photo, up to 5MB. The ID photo is kept private and visible only to authorised reviewers.',
    },
    {
      icon: Mail,
      text: 'A business email address — your activation notice is sent there',
    },
    {
      icon: Check,
      text: 'I have read and agree to the Terms of Service and Agent Partner Agreement and Agent Code of Conduct. I acknowledge the Privacy Policy and the handling of my application and vetting information.',
    },
  ];

  const approvalSteps = [
    { label: 'Details & location', description: 'Your business details and location are checked.' },
    { label: 'Identity and premises review', description: 'Your national ID document and shop-front photograph are checked securely by an authorised administrator.' },
    { label: 'Activation notice', description: 'You are notified by email once you are activated.' },
  ];

  const approvalNotes: string[] = [
    'An administrator approves your application before you can receive any item.',
    'You must verify your email using the link we send you. An administrator separately reviews your application and approves it. Both steps must be complete before you can operate.',
  ];

  const faqs = [
    {
      question: 'How much do I earn per handover?',
      answer: 'Your share of the service fee is paid to a personal M-Pesa phone number, using M-Pesa Send Money. Enter the number exactly as it appears in M-Pesa so the payment reaches you.',
    },
    {
      question: 'When do I get paid?',
      answer: 'This records your payout as pending settlement — funds are not released until the dispute window closes and settlement is approved and initiated.',
    },
    {
      question: 'What if the wrong person collects an item?',
      answer: 'Before an item leaves your premises you confirm the owner’s identity and their collection code. The handover is a guarded moment between two people in one place — never an arrangement between strangers.',
    },
    {
      question: 'Can I change my payout number later?',
      answer: 'Your payout destination is where Return4me sends your commission. Changing it is a reviewed process: a new number is never used until an administrator has called it and confirmed you control it, and a second, different administrator has approved the change. No verification code is sent in this deployment.',
    },
  ];

  return (
    <main className="r4m-agent-marketing fade-in rv text-body text-[var(--appearance-text-primary)]" aria-label="Become a Return4me agent">
      <section className="r4m-agent-hero" aria-labelledby="agent-hero-heading">
        <div className="r4m-agent-hero-copy">
          <p className="r4m-agent-eyebrow text-caption">For shops, restaurants &amp; receptions</p>
          <h1 id="agent-hero-heading" className="text-page text-display">Become a Return4me agent</h1>
          <p className="r4m-agent-lead text-body-large text-[var(--appearance-text-muted)]">
            Agents are the physical half of Return4me. You receive the items finders bring in, keep them safe, and hand them back to owners whose identity you have confirmed in person.
          </p>
          <div className="r4m-agent-hero-actions">
            <Button variant="accent" size="lg" onClick={onContinueToAgentPortal}>
              <ArrowRight size={ICON_SIZE.heading} aria-hidden="true" />
              {applyLabel}
            </Button>
            <p>Registration and agent sign-in happen on the same secure page.</p>
          </div>
        </div>
        <div className="r4m-agent-photo-panel rounded-panel shadow-raised">
          <img
            src="/assets/return4me-agent-handover-1440w.webp"
            alt="A Return4me agent handing a wallet back to its owner"
          />
          <div className="r4m-agent-partner-label">
            <span className="r4m-agent-partner-icon rounded-small bg-[var(--appearance-surface)] border-[var(--appearance-border)]"><ShieldCheck size={ICON_SIZE.heading} aria-hidden="true" /></span>
            <span>
              <strong>Verified Return4me Partner Point</strong>
              <small>Shown on every item you hold</small>
            </span>
          </div>
        </div>
      </section>

      <section className="r4m-agent-section" aria-labelledby="agent-why-heading">
        <SectionHeading
          titleId="agent-why-heading"
          titleClassName="text-section"
          eyebrow={'Why join'}
          title={'Good for your community. Good for footfall.'}
          description={'A found item has nowhere to go without someone holding it. A finder will not hand a phone to a stranger, and an owner cannot collect what nobody is keeping. An agent is what turns the record back into a return.'}
        />
        <div className="r4m-agent-why-grid">
          {whyPoints.map((point, index) => (
            <article key={point.title} className={index === 1 ? 'r4m-agent-why-card r4m-agent-why-card-featured rounded-panel bg-[var(--appearance-surface)] border-[var(--appearance-border)] text-[var(--appearance-text-primary)]' : 'r4m-agent-why-card rounded-panel bg-[var(--appearance-surface)] border-[var(--appearance-border)] text-[var(--appearance-text-primary)]'}>
              <span className="r4m-agent-card-number">0{index + 1}</span>
              <h3 className="text-body-large font-bold">{point.title}</h3>
              <p className="text-body text-[var(--appearance-text-muted)]">{point.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="r4m-agent-section" aria-labelledby="agent-responsibilities-heading">
        <div className="r4m-agent-process-grid">
          <div>
            <p className="r4m-agent-eyebrow">How it works</p>
            <SectionHeading titleId="agent-responsibilities-heading" titleClassName="text-section" eyebrow={"How it works"} title={"From drop-off to handover"} description={"Receive an item, keep it safe, verify the owner in person and complete the handover."} />
            <ol className="r4m-agent-steps">
              {handoverSteps.map((step, index) => (
                <li key={step.title}>
                  <span className="r4m-agent-step-number">{index + 1}</span>
                  <div><strong>{step.title}</strong><p>{step.body}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <aside className="r4m-agent-responsibilities rounded-panel bg-[var(--appearance-surface)] border-[var(--appearance-border)] text-[var(--appearance-text-primary)]" aria-label="Three responsibilities">
            <p className="r4m-agent-eyebrow">The role</p>
            <p className="r4m-agent-responsibility-title">Three responsibilities</p>
            <div className="r4m-agent-responsibility-grid grid-cols-1 gap-5 md:grid-cols-3">
              {responsibilities.map((item) => {
                const Icon = item.icon;
                return (
                  <section key={item.title} className="r4m-agent-responsibility-card">
                    <span><Icon size={ICON_SIZE.heading} aria-hidden="true" /></span>
                    <div>
                      <h3 className="text-body-large font-bold">{item.title}</h3>
                      <p className="text-body text-[var(--appearance-text-muted)]">{item.body}</p>
                    </div>
                  </section>
                );
              })}
            </div>
          </aside>
        </div>
      </section>

      <section className="r4m-agent-section" aria-labelledby="agent-requirements-heading">
        <div className="r4m-agent-requirements-layout">
          <div>
            <SectionHeading
              titleId="agent-requirements-heading"
              titleClassName="text-section"
              eyebrow={'Before you apply'}
              title={'What you will need'}
              description={'These are exactly the details the agent application asks for — nothing more is required.'}
            />
            <p className="r4m-agent-requirements-note">Applications are reviewed by our team before an agent account is activated. Vetting protects both owners and agents.</p>
          </div>
          <div className="r4m-agent-checklist bg-[var(--appearance-surface-muted)] sm:grid-cols-2 rounded-panel border-[var(--appearance-border)]">
            <ul>
              {requirements.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.text}>
                    <Icon size={ICON_SIZE.emphasis} aria-hidden="true" />
                    <span className="text-body text-[var(--appearance-text-primary)]">{item.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      <section className="r4m-agent-section" aria-labelledby="agent-approval-heading">
        <SectionHeading
          titleId="agent-approval-heading"
          titleClassName="text-section"
          eyebrow={'Approval'}
          title={'How your application is approved'}
          description={'Every application follows the same three stages, in this order. Each stage is carried out by Return4me — there is nothing for you to do between them.'}
        />
        <div className="r4m-agent-approval rounded-panel bg-[var(--appearance-surface)] border-[var(--appearance-border)]">
          <Stepper steps={approvalSteps} currentStep={0} label={'Agent application approval stages'} />
          <ul className="r4m-agent-approval-notes">
            {approvalNotes.map((note) => (
              <li key={note}><Check size={ICON_SIZE.ui} aria-hidden="true" /><span>{note}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="r4m-agent-cta bg-primary-green text-white" aria-labelledby="agent-cta-heading">
        <h2 id="agent-cta-heading" className="text-section text-white">Ready to apply?</h2>
        <p className="text-body text-white">Registration and agent sign-in are handled on the same secure page. Your application is reviewed before an account is activated.</p>
        <div className="r4m-agent-cta-actions">
          <Button
            variant="secondary"
            size="lg"
            onClick={onContinueToAgentPortal}
            className="bg-white hover:bg-brand-light-gray text-primary-green border-white"
          >
            <ArrowRight size={ICON_SIZE.emphasis} aria-hidden="true" />
            {applyLabel}
          </Button>
          <Button variant="inverse" size="lg" onClick={onSignIn}>Back to Sign In</Button>
        </div>
        <div className="r4m-agent-faq">
          <div className="r4m-agent-faq-heading" role="heading" aria-level={2}>Agent FAQ</div>
          {faqs.map((faq) => (
            <details key={faq.question}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
