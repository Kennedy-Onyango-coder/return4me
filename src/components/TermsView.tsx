import React, { useEffect } from 'react';
import { applyPendingTermsAnchor } from '../utils/termsAnchor';

interface TermsViewProps {
  setView: (view: any) => void;
  /**
   * WP4 — id of a section to land on once this view has mounted (the public
   * footer's "Fee Schedule" button passes `fee-schedule`). Optional, and `null`
   * means "start at the top" — the previous behaviour.
   */
  anchor?: string | null;
  /**
   * WP4 follow-up — called after the pending `anchor` has been consumed, so the
   * owner can drop it. Without this the anchor stayed set for the rest of the
   * session, and because a pending anchor is applied on MOUNT, every later visit
   * to the Terms page jumped to section 4 again. Optional: a caller with no
   * pending-anchor state can ignore it.
   */
  onAnchorApplied?: () => void;
}

export default function TermsView({ setView, anchor, onAnchorApplied }: TermsViewProps) {
  // WP4 — App cannot scroll to this section itself: the view is lazy, so at the
  // moment the footer button is clicked the section does not exist in the DOM.
  // The scroll therefore happens here, after the sections are rendered. It is
  // deliberately a one-shot per `anchor` value: no listener, no polling, and no
  // scroll hijacking of the reader's own position afterwards.
  //
  // WP4 follow-up — "one-shot" is now enforced rather than merely intended: the
  // helper applies the anchor and reports back, and App clears the pending
  // value, so a LATER, ordinary mount (the "Terms of Service" link) starts at
  // the top. Both dependencies are stable — `anchor` changes only when a new
  // deep link is requested, and `onAnchorApplied` is a `useCallback` in App — so
  // this effect never re-scrolls on an unrelated re-render.
  useEffect(() => {
    applyPendingTermsAnchor({
      anchor,
      documentRef: typeof document === 'undefined' ? null : document,
      onApplied: onAnchorApplied,
    });
  }, [anchor, onAnchorApplied]);
  return (
    <div className="wrap rv r4m-public-legal-content r4m-legal-document">
      {/* Header */}
      <div className="border-b border-brand-border pb-8 text-center">
        <h1 className="d text-4xl font-extrabold text-primary-green tracking-tight">
          {'Terms of Service'}
        </h1>
        <p className="text-stone-500 text-sm mt-2 font-mono">
          {'Last Updated: December 3, 2026'} | Return4me (Elligrace Technologies Limited)
        </p>
      </div>

      <div className="r4m-legal-layout">
        <nav className="r4m-legal-toc card" aria-label="On this page">
          <p className="r4m-legal-toc-title">ON THIS PAGE</p>
          <a href="#terms-section-1" aria-current="location">Using Return4me</a>
          <a href="#terms-section-3">The platform</a>
          <a href="#terms-section-5">Payments</a>
          <a href="#terms-section-9">Agent commitments</a>
          <a href="#terms-section-10">Prohibited activities</a>
          <a href="#terms-section-13">Payment and settlement</a>
        </nav>
        <article className="r4m-legal-article card">
      {/* Core principles */}
      <div className="border-l-2 border-accent-orange pl-6 space-y-4 text-sm text-stone-600">
        <p className="flex">
          <span className="w-2 h-2 rounded-full bg-accent-orange mr-3 mt-1.5 flex-shrink-0"></span>
          <span>
            {'All retrieval fees are processed securely through our payment provider. We never hold user balances directly.'}
          </span>
        </p>
        <p className="flex">
          <span className="w-2 h-2 rounded-full bg-accent-orange mr-3 mt-1.5 flex-shrink-0"></span>
          <span>
            {'Do not submit false reports, impersonate an owner, misuse personal information or interfere with a lawful return. Suspected fraud may be investigated and reported to the appropriate authorities where required or appropriate.'}
          </span>
        </p>
        <p className="flex">
          <span className="w-2 h-2 rounded-full bg-accent-orange mr-3 mt-1.5 flex-shrink-0"></span>
          <span>
            {'The applicable retrieval fee and any available fee breakdown are shown before payment. The payment provider processes the M-Pesa collection.'}
          </span>
        </p>
        <p className="flex">
          <span className="w-2 h-2 rounded-full bg-accent-orange mr-3 mt-1.5 flex-shrink-0"></span>
          <span>
            {'If an item cannot be handed over or a payment needs to be reversed, contact support. Refund eligibility is reviewed against the claim and payment records; provider processing times may vary.'}
          </span>
        </p>
      </div>

      {/* Main text content */}
      <div className="space-y-8 text-stone-700 text-sm leading-relaxed">
        
        {/* Section 1 */}
        <section id="terms-section-1" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">1.</span> Contractual Acceptance
          </h2>
          <p>
            By accessing or using the Return4me application, website or services (collectively, the "Platform"), whether as a Finder reporting an item, an Owner seeking its return or an Agent operating a collection location, you agree to these Terms of Service. If you do not agree, do not use the Platform.
          </p>
        </section>

        {/* Section 2 */}
        <section id="terms-section-2" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">2.</span> User Eligibility
          </h2>
          <p>
            You must be at least 18 years of age and legally competent to enter into a binding contractual agreement under the laws of the Republic of Kenya. By using the Platform, you represent and warrant that you meet these eligibility criteria.
          </p>
        </section>

        {/* Section 3 */}
        <section id="terms-section-3" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">3.</span> Nature of the Platform
          </h2>
          <p>
            Return4me is a technology marketplace and coordination service operated by <strong>Elligrace Technologies Limited</strong> (trading as "Return4me"), a private limited company incorporated under the Companies Act, 2015, operating in Kenya. The Platform helps people report found items, search for possible matches, submit ownership claims and coordinate collection through approved physical Agents. Return4me does not guarantee that an item will be found, matched, retained or recovered.
          </p>
          <p>
            <strong>Agent relationship:</strong> Agents are approved collection partners who operate assigned collection locations. Their approval does not make them employees or legal representatives of Elligrace Technologies Limited. Agents must follow the Platform's verification, custody, privacy and handover requirements. Return4me provides the technology and coordination process; physical custody remains with the assigned Agent until handover.
          </p>
          <p>
            <strong>Finder and Owner responsibilities:</strong> A Finder may submit a found-item report without creating an account, but must provide accurate item, found-date and location details and a current email address and M-Pesa phone number for report updates and any eligible Finder payout. Reporting an item does not make the Finder its owner or guarantee a reward. An Owner must provide truthful ownership information, pay only the quoted amount through the Platform's M-Pesa flow after an Agent confirms the item is available, and use the pickup code at the assigned collection location. Users must not attempt to bypass the Platform by seeking another party's private contact details.
          </p>
          <p>
            <strong>Safe handover:</strong> Agents must verify the claimant using the Platform's claim and pickup-code process, inspect the item and record the required handover evidence. Agents must not knowingly release an item to a person they reasonably believe is not entitled to collect it. Users must report suspected fraud, loss, coercion or improper disclosure to support promptly. Return4me may restrict accounts, preserve relevant records and refer suspected unlawful conduct to competent authorities where appropriate. A Platform review does not replace the right to seek legal remedies.
          </p>
        </section>

        {/* Section 4 — WP4: real fragment id, so the public footer's
            "Fee Schedule" link can land on the schedule instead of the top of
            the document. `scroll-mt-24` keeps the heading clear of the sticky
            navbar when the jump lands. */}
        <section id="terms-section-4" id="fee-schedule" className="space-y-3 scroll-mt-24">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">4.</span> Fee Schedule and Settlement
          </h2>
          <p>
            The applicable fee is set for the item's verified category and shown in the claim payment step before the owner starts an M-Pesa payment. The Platform may update prices for future claims; a price already locked to an active claim is not changed retroactively.
          </p>
        </section>

        {/* Section 5 */}
        <section id="terms-section-5" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">5.</span> M-Pesa Payments and Payouts
          </h2>
          <p>
            The owner pays the quoted retrieval fee through the M-Pesa payment flow provided by IntaSend. Elligrace Technologies Limited does not provide a customer wallet or invite users to maintain a stored balance. Payment confirmation is based on provider evidence reconciled with the claim and payment records.
          </p>
          <p>
            <strong>Settlement review:</strong> After the Agent records a successful handover, the claim enters a 30-minute review period by default. The period can be changed by the Platform operator. When the period ends, the system records automatic approval and initiates the payout process if the claim and all required payout checks remain eligible.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-xs text-stone-600">
            <li>The handover has been recorded by the assigned Agent;</li>
            <li>The configured review period has elapsed;</li>
            <li>No unresolved dispute, fraud flag, legal/operational hold or payout pause blocks the claim; and</li>
            <li>The payout recipients, booked ledger rows, amounts, wallet routing and provider submission state pass the required checks.</li>
          </ul>
          <p>
            Automatic processing does not mean every claim is paid at the deadline. A blocked or uncertain claim remains under review or reconciliation. A provider request being accepted is not proof that a recipient has been paid; the Platform records completion only when the provider outcome is confirmed. An administrator may need to investigate an exception, but routine eligible claims do not depend on an administrator being online to approve them.
          </p>
        </section>

        {/* Section 6 */}
        <section id="terms-section-6" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">6.</span> Limitation of Liability
          </h2>
          <p>
            Return4me takes reasonable steps to support reporting, matching, verification and collection, but it cannot guarantee recovery or the condition, availability or continued custody of a reported item. Users should exercise care when sharing personal information and attend only the assigned collection location.
          </p>
          <p>
            Nothing in these Terms excludes or limits a right or liability that cannot lawfully be excluded or limited under applicable Kenyan law. To the extent permitted by law, Return4me is not responsible for events outside its reasonable control, including inaccurate information supplied by users, a third party's conduct, network or provider outages, or an item's loss before it enters an Agent's recorded custody. This paragraph does not excuse a party from its own obligations or misconduct.
          </p>
        </section>

        {/* Section 7 */}
        <section id="terms-section-7" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">7.</span> Refunds and Payment Reversals
          </h2>
          <p>
            If a paid claim cannot proceed, support will review the available claim, handover and payment evidence and explain the available resolution.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-xs text-stone-600">
            <li>
              <strong>Item unavailable or handover not completed:</strong> If the Agent cannot produce the item or the handover cannot be completed, the claimant should stop the collection process and contact support. Return4me will review the facts and, where a refund is approved, submit it through the payment provider. The amount and timing depend on the payment record, applicable policy and provider processing.
            </li>
            <li>
              <strong>Suspected fraud:</strong> A suspected fraudulent claim or handover is escalated for review. Payouts may be paused while the matter is investigated. Return4me does not guarantee recovery of money from a suspected perpetrator or promise a particular outcome of a law-enforcement process.
            </li>
          </ul>
        </section>

        {/* Section 8 */}
        <section id="terms-section-8" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">8.</span> Ownership Disputes
          </h2>
          <p>
            If ownership is contested or a user raises a credible dispute, the affected claim and any related payout are placed on hold while the Platform reviews the available information. We may request proportionate supporting information where necessary. An authorized administrator records the Platform's operational decision. That decision governs the Platform workflow only; it does not determine legal ownership for a court or remove any person's right to seek legal advice or legal remedies.
          </p>
        </section>

        {/* Section 9 */}
        <section id="terms-section-9" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">9.</span> Agent Commitments & Conduct
          </h2>
          <p>
            All registered Agents agree to:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-stone-600">
            <li>Store items securely in dry, access-restricted spaces and record custody accurately.</li>
            <li>Verify the claimant and item through the assigned claim, viewing and pickup-code process before handover.</li>
            <li>Protect identity documents, claim details and contact information; never publish or disclose sensitive details.</li>
            <li>Do not contact Finders or Owners privately to bypass the Platform or disclose their contact details.</li>
            <li>Do not collect unofficial fees or ask users to pay an Agent outside the displayed M-Pesa process.</li>
            <li>Keep the registered personal M-Pesa payout destination accurate and do not misrepresent payout status.</li>
            <li>Follow the Platform's written procedures for custody, verification, handover and incident reporting.</li>
          </ul>
          <p>
            A breach may lead to warnings, restricted access, suspension or termination after review, and may be referred to competent authorities where appropriate. Any payment or payout consequence is handled under the applicable payment, dispute and refund process.
          </p>
        </section>

        {/* Section 10 */}
        <section id="terms-section-10" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">10.</span> Prohibited Activities
          </h2>
          <p>
            Platform users are strictly prohibited from:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-stone-600">
            <li>Submitting false, duplicate, or counterfeit found-item reports.</li>
            <li>Submitting fraudulent ownership claims using stolen details.</li>
            <li>Using the Platform or payment flow for fraud, money laundering or any unlawful purpose.</li>
            <li>Attempting to bypass Platform commission by coordinating direct drop-offs.</li>
            <li>Attempting to gain unauthorized access to the Platform, other users' accounts, or our systems, including through hacking, credential stuffing, exploiting software vulnerabilities, or circumventing OTP or authentication controls.</li>
            <li>Scraping, reverse-engineering, or using automated tools to extract data from the Platform without our prior written consent.</li>
            <li>Interfering with or disrupting the Platform's operation, including through denial-of-service attacks, malware, or injecting malicious code.</li>
          </ul>
          <p className="text-xs text-stone-500">
            Violations involving unauthorized access or attempts to compromise Platform security will result in immediate account termination, and where applicable, will be reported to the Directorate of Criminal Investigations (DCI) under the Computer Misuse and Cybercrimes Act, 2018.
          </p>
        </section>

        {/* Section 11 */}
        <section id="terms-section-11" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">11.</span> Dispute Resolution and Governing Law
          </h2>
          <p>
            These Terms of Service are governed by and construed in accordance with the laws of the Republic of Kenya.
          </p>
          <p>
            In the event of any dispute arising between the parties, both agree to attempt resolution through good-faith mediation prior to initiating formal litigation. Subject to successful mediation attempts, the competent courts of Kenya shall have exclusive jurisdiction over any contractual disputes.
          </p>
        </section>

        {/* Section 12 */}
        <section id="terms-section-12" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">12.</span> Changes to these Terms
          </h2>
          <p>
            We reserve the right to update these Terms of Service at any time. We will provide registered users with at least 14 days’ notice via in-app banner notifications or email alerts prior to implementing material revisions.
          </p>
        </section>

        {/* Section 13 */}
        <section id="terms-section-13" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">13.</span> Physical Verification, Payment Window and Settlement Review
          </h2>
          <div className="space-y-2">
            <p>
              The assigned Agent first confirms that the item is physically present at the assigned collection location. This opens a 24-hour claim payment window. The owner pays using the M-Pesa prompt and payment is treated as confirmed only after provider verification. A pickup code is then issued by email. The owner visits the assigned Agent, views the item and provides the code; the Agent records the viewing and confirms the handover through the Platform.
            </p>
            <p>
              <strong>Payment and prompt expiry:</strong> The 24-hour claim payment window is separate from the shorter validity period of an individual M-Pesa prompt. If a prompt expires without a confirmed payment, the claimant may request another prompt while the claim payment window remains open. If the claim window expires without a confirmed payment, the claim attempt closes and the item may become available for another claim, subject to its current status.
            </p>
            <p>
              <strong>After handover:</strong> A 30-minute review period applies by default after the Agent records handover. The system then checks the claim, dispute and hold state, payout destinations, booked amounts and ledger rows, approval snapshot, payout pause and wallet routing. If all checks pass, the system records a durable automatic approval and initiates the payout process without requiring a routine administrator click. The period is configurable for future policy changes; changing the setting does not rewrite deadlines already stored on existing claims. A dispute, hold, paused payout service, invalid recipient, ledger mismatch or uncertain provider result prevents unsafe automatic payment. In those cases the claim remains visible for controlled review and reconciliation.
            </p>
          </div>
        </section>

      </div>

        </article>
      </div>

      {/* Navigation Footer button */}
      <div className="border-t border-brand-border pt-8 flex justify-center">
        <button
          onClick={() => setView('home')}
          className="bg-primary-green hover:bg-primary-hover text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition cursor-pointer"
        >
          {'Back to Home'}
        </button>
      </div>
    </div>
  );
}
