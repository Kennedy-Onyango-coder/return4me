import React, { useState } from 'react';
import { ShieldCheck, Lock, Eye, Mail, Award, Globe, HelpCircle, FileText, HelpCircle as InfoIcon, Trash2, ShieldAlert } from 'lucide-react';

interface PrivacyViewProps {
  setView: (view: any) => void;
}

export default function PrivacyView({ setView }: PrivacyViewProps) {
  const [showErasureForm, setShowErasureForm] = useState(false);
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // E1 — THE ERASURE JOURNEY IS EMAIL-AUTHORIZED, AND THIS REQUEST MUST SAY SO.
  //
  // `purpose: 'data_deletion'` is not decoration. It is the ONLY thing that tells
  // the server which journey this is, and therefore WHERE the code may go:
  //
  //   with it    -> the code is sent to the VERIFIED EMAIL ADDRESS of the account
  //                 that holds this phone number (customer first, then agent);
  //   without it -> the request is read as an agent sign-in, so a customer's
  //                 phone number resolves to NO destination and nothing is sent.
  //
  // It changes ONLY the destination and the recorded event type. The phone number
  // still identifies the account, and authorization is still "redeem the code at
  // /api/auth/request-data-deletion with explicit consent" — unchanged.
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone) {
      setError('Please enter your phone number');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phone, purpose: 'data_deletion' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || ('Failed to send OTP code'));
      }
      setOtpSent(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode) {
      setError('Please enter the OTP verification code');
      return;
    }
    if (!consentChecked) {
      setError('You must check the consent box to proceed');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/request-data-deletion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone,
          code: otpCode,
          confirmConsent: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || ('Verification or deletion failed'));
      }
      setSuccessMessage(data.message || ('Your request has been processed for eligible personal data. Some records may be retained where required by law or for security, payment, dispute or audit purposes.'));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setPhone('');
    setOtpSent(false);
    setOtpCode('');
    setConsentChecked(false);
    setError('');
    setSuccessMessage('');
    setShowErasureForm(false);
  };

  return (
    <div className="wrap rv r4m-public-legal-content r4m-legal-document">
      {/* Header */}
      <div className="border-b border-brand-border pb-8 text-center">
        <span className="inline-flex items-center space-x-1 bg-emerald-50 text-primary-green border border-emerald-100 font-extrabold px-3 py-1 rounded-full text-xs uppercase mb-4">
          <ShieldCheck size={12} />
          <span>{'Kenya Data Protection Act, 2019'}</span>
        </span>
        <h1 className="d text-4xl font-extrabold text-primary-green tracking-tight">
          {'Privacy Policy'}
        </h1>
        <p className="text-stone-500 text-sm mt-2 font-mono">
          {'Last Updated: December 3, 2026'} | Elligrace Technologies Limited
        </p>
      </div>

      <div className="r4m-legal-layout">
        <nav className="r4m-legal-toc card" aria-label="On this page">
          <p className="r4m-legal-toc-title">ON THIS PAGE</p>
          <a href="#privacy-section-1" aria-current="location">Who we are</a>
          <a href="#privacy-section-2">What we collect</a>
          <a href="#privacy-section-3">How we use it</a>
          <a href="#privacy-section-4">Automated decisions</a>
          <a href="#privacy-section-5">Identity documents</a>
          <a href="#privacy-section-6">Sharing</a>
          <a href="#privacy-section-7">Retention</a>
          <a href="#privacy-section-8">Your rights</a>
          <a href="#privacy-section-9">Security</a>
          <a href="#privacy-section-10">Contact</a>
        </nav>
        <article className="r4m-legal-article card">
      {/* Grid of core principles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200/60 space-y-3">
          <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-primary-green">
            <Lock size={20} />
          </div>
          <h3 className="font-extrabold text-brand-dark-text text-sm">
            {'Cryptographic Protection'}
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            {'Sensitive IDs are stored as a one-way keyed hash (HMAC-SHA256) so the original value cannot be read back from the database.'}
          </p>
        </div>

        <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200/60 space-y-3">
          <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-primary-green">
            <Eye size={20} />
          </div>
          <h3 className="font-extrabold text-brand-dark-text text-sm">
            {'Explicit Consent'}
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            {'We never process physical ID cards for dispute verification without your explicit, opt-in consent.'}
          </p>
        </div>

        <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200/60 space-y-3">
          <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-primary-green">
            <Award size={20} />
          </div>
          <h3 className="font-extrabold text-brand-dark-text text-sm">
            {'Payment Handling'}
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            {'Payments run through our payment provider, which processes the M-Pesa transaction for us.'}
          </p>
        </div>
      </div>

      {/* Main text content */}
      <div className="space-y-8 text-stone-700 text-sm leading-relaxed">
        
        {/* Section 1 */}
        <section id="privacy-section-1" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">1.</span> Who We Are
          </h2>
          <p>
            Return4me is operated by <strong>Elligrace Technologies Limited</strong> (trading as "Return4me"), a private limited company incorporated under the Companies Act, 2015, operating in Kenya. Elligrace Technologies Limited is the data controller responsible for the personal data described in this policy; "Return4me" is the brand name under which this specific service operates.
          </p>
          <p>
            For any data protection queries, requests to exercise your rights, or compliance feedback, please contact our privacy team: <a href="mailto:privacy@return4me.co.ke" className="text-primary-green font-bold hover:underline">privacy@return4me.co.ke</a>.
          </p>
        </section>

        {/* Section 2 */}
        <section id="privacy-section-2" className="space-y-4">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">2.</span> What Personal Data We Collect
          </h2>
          <p>
            We collect the minimum amount of personal data necessary to provide a secure and reliable document recovery service.
          </p>
          <div className="r4m-scroll-x r4m-scroll-x-on-white border border-stone-200 rounded-xl" role="region" aria-label={'Personal data collected'} tabIndex={0}>
            <table className="min-w-full divide-y divide-stone-200 text-xs">
              <thead className="bg-stone-50">
                <tr>
                  <th className="px-4 py-3 text-left font-bold text-stone-600 uppercase">Category</th>
                  <th className="px-4 py-3 text-left font-bold text-stone-600 uppercase">Specific Data Collected</th>
                  <th className="px-4 py-3 text-left font-bold text-stone-600 uppercase">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 bg-white">
                <tr>
                  <td className="px-4 py-3 font-bold text-stone-900">Identity</td>
                  <td className="px-4 py-3 text-stone-600">Phone number, business name, agent physical address, contact representative name.</td>
                  <td className="px-4 py-3 text-stone-500">Finders, Owners, Agents</td>
                </tr>
                <tr className="bg-stone-50/40">
                  <td className="px-4 py-3 font-bold text-stone-900">High-sensitivity identity data</td>
                  <td className="px-4 py-3 text-stone-600">National ID number, passport number, other physical document identifiers, photographic copies of government ID.</td>
                  <td className="px-4 py-3 text-stone-500">Owners (disputes/Tier 3), Agents (KYC)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-stone-900">Financial</td>
                  <td className="px-4 py-3 text-stone-600">M-Pesa payment references, amounts, payer phone number and personal M-Pesa payout phone numbers where required for a Finder or Agent payment.</td>
                  <td className="px-4 py-3 text-stone-500">Owners, Finders, Agents</td>
                </tr>
                <tr className="bg-stone-50/40">
                  <td className="px-4 py-3 font-bold text-stone-900">Content</td>
                  <td className="px-4 py-3 text-stone-600">Photographs of found documents or items (which may incidentally contain third-party personal data).</td>
                  <td className="px-4 py-3 text-stone-500">Finders</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-stone-900">Location</td>
                  <td className="px-4 py-3 text-stone-600">Approximate or GPS location of found items and Agent physical premises.</td>
                  <td className="px-4 py-3 text-stone-500">Finders, Agents</td>
                </tr>
                <tr className="bg-stone-50/40">
                  <td className="px-4 py-3 font-bold text-stone-900">Technical</td>
                  <td className="px-4 py-3 text-stone-600">Device identifiers, IP address, web browser type, date/time logs, interface usage analytics.</td>
                  <td className="px-4 py-3 text-stone-500">Automatically collected</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-stone-500 font-mono italic">
            * Document numbers and National ID numbers are treated as sensitive personal data under Section 2 of the Data Protection Act, 2019, and are handled with the elevated security controls detailed in Section 5.
          </p>
          <div className="border-t border-stone-100 pt-4 mt-2 space-y-2">
            <h3 className="font-extrabold text-stone-800 text-xs uppercase tracking-wider">
              Session, Cookies and Browser Storage
            </h3>
            <p>
              To keep you signed in and to authenticate your requests, Return4me stores the following on your device or in your browser session. These are the only such mechanisms the Platform uses; it does not use advertising or cross-site tracking cookies.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs text-stone-600">
              <li>
                <strong>Session cookie (r4m_customer_session):</strong> Used to keep a customer signed in. It is marked HTTP-only (so website scripts cannot read it), marked Secure in production, and set with SameSite=Lax. It normally lasts up to 7 days. The session token inside it is hashed before it is looked up in our database, so the stored copy cannot be used directly to sign in.
              </li>
              <li>
                <strong>Browser local storage — agent_token and admin_token:</strong> Used by the Agent and Administrator application flows. These are session tokens stored in your browser rather than in a cookie, and they are cleared when you sign out.
              </li>
              <li>
                <strong>Browser local storage — appearance and language preferences:</strong> Used to remember display settings such as light or dark appearance and your language choice. These contain no account information.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 3 */}
        <section id="privacy-section-3" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">3.</span> Lawful Basis for Processing (Section 30, DPA 2019)
          </h2>
          <p>
            We process your personal data under the following legitimate lawful bases:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-xs text-stone-600">
            <li>
              <strong>Performance of a Contract:</strong> Necessary to match found documents with their owners, facilitate physical drop-off and pickup, and coordinate the processing of M-Pesa payments and related payouts.
            </li>
            <li>
              <strong>Legitimate Interest:</strong> Facilitating platform security, monitoring for fraudulent claims or duplicate drop-offs, and resolving disputes. This basis is carefully balanced against your privacy expectations.
            </li>
            <li>
              <strong>Legal Obligation:</strong> Maintaining financial transaction records in compliance with standard commercial practice and Kenyan statutory requirements.
            </li>
            <li>
              <strong>Consent:</strong> Where consent is the appropriate legal basis for an optional use of personal data, we ask for it before that use and explain how it may be withdrawn. Consent does not replace other lawful bases where they apply.
            </li>
          </ul>
        </section>

        {/* Section 4 */}
        <section id="privacy-section-4" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">4.</span> Automated Decision-Making & OCR
          </h2>
          <p>
            When a finder uploads a photo of a found document, our platform runs automated text extraction (optical character recognition, or OCR) over that image and suggests document details (such as a name and a document type).
          </p>
          <p>
            OCR and image analysis produce suggestions that can be incomplete or wrong. They do not establish legal ownership, decide a dispute or authorize physical release of an item. Claimants provide ownership information, Agents perform the physical checks and handover, and administrators review disputes and exceptions. The Platform also applies configured settlement rules after a recorded handover; a claim is not automatically paid if a dispute, hold or other eligibility check blocks it.
          </p>
        </section>

        {/* Section 5 */}
        <section id="privacy-section-5" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">5.</span> Special Protections for Government IDs & Document Numbers
          </h2>
          <p>
            We implement stringent technological guardrails to prevent the exposure of sensitive identification records:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-xs text-stone-600">
            <li>
              <strong>One-Way Hashing:</strong> Document numbers and National ID numbers are never stored in raw plaintext. They are converted into a keyed one-way cryptographic hash (HMAC-SHA256), meaning the original number cannot be recovered from what is stored — there is no operation that reverses it. This allows the system to match claims without storing readable ID numbers. This is hashing, not encryption: the stored value is not readable by anyone, including us.
            </li>
            <li>
              <strong>Masked Search:</strong> Public search queries never reveal full document numbers, names, or finder details. We display masked placeholders (e.g., "ID card ending in **456") to protect the owner's privacy.
            </li>
            <li>
              <strong>Restricted proof access:</strong> Government ID images and other ownership evidence are stored in access-controlled storage and made available only to authorized personnel for the relevant verification or dispute purpose. Retention depends on the purpose, any active dispute or legal hold, and applicable legal requirements; do not assume an uploaded proof image is deleted immediately after a claim closes.
            </li>
          </ul>
        </section>

        {/* Section 6 */}
        <section id="privacy-section-6" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">6.</span> Third-Party Sharing and Cross-Border Transfers
          </h2>
          <p>
            We do not sell personal information. We share data only where it is needed to operate the Platform, process payments, provide support, protect users or meet legal requirements. Some service providers may store or process information in countries outside Kenya. Where a cross-border transfer occurs, we assess the applicable legal requirements and safeguards. Contact privacy@return4me.co.ke for questions about a particular provider or transfer:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-xs text-stone-600">
            <li>
              <strong>Public found-item listings:</strong> Approved found-item listings and their public item pages can be viewed by anyone. They show limited recognition details such as the public item label, found date, generalized location and approved Agent business name. Private contact details and full sensitive-document identifiers are not published.
            </li>
            <li>
              <strong>Return4me Agents:</strong> Vetted physical agents receive only the minimum data required to facilitate a physical pickup (such as the claimant's name and verification code). They never receive the owner's phone number or raw document photos.
            </li>
            <li>
              <strong>Payment Provider:</strong> The payer phone number, amount and transaction references are shared with IntaSend to initiate and reconcile M-Pesa collections and, where applicable, recipient payout instructions. Return4me records claim and ledger information; it does not provide a customer wallet or represent provider acceptance as proof that a payout completed.
            </li>
            <li>
              <strong>Document Image Processing (OCR)</strong> When a document photograph is uploaded, the image itself is sent to an external Google Gemini / Google AI service, which performs the text extraction used to suggest details such as names and document numbers. Return4me does not run its own offline OCR scanner on these images.
            </li>
            <li>
              <strong>Public social notices:</strong> The currently supported public publishing flow uses Facebook. When an eligible found-item notice is approved for publication, limited public item details (such as category, found date, generalized location, approved Agent business name, masked recognition clues and a public item link) and an approved image may be sent to Meta. Sensitive-document notices use only masked clues and a blurred preview or neutral placeholder; the original document image and private Finder or claimant contact details are not included in the post.
            </li>
          </ul>
          <p className="text-xs text-stone-500 mt-3">
            The table below lists external services used for core platform functions and the categories of information involved. Return4me currently sends account, verification and operational notifications by email only; it does not send SMS messages.
          </p>
          <div className="r4m-scroll-x r4m-scroll-x-on-white border border-stone-200 rounded-xl mt-2" role="region" aria-label={'External services that process information'} tabIndex={0}>
            <table className="min-w-full divide-y divide-stone-200 text-xs">
              <thead className="bg-stone-50">
                <tr>
                  <th className="px-4 py-3 text-left font-bold text-stone-600 uppercase">Service</th>
                  <th className="px-4 py-3 text-left font-bold text-stone-600 uppercase">Purpose</th>
                  <th className="px-4 py-3 text-left font-bold text-stone-600 uppercase">Information involved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 bg-white">
                <tr>
                  <td className="px-4 py-3 font-bold text-stone-900">Resend</td>
                  <td className="px-4 py-3 text-stone-600">Email delivery</td>
                  <td className="px-4 py-3 text-stone-600">Recipient email address and the content of the message being sent</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-stone-900">IntaSend</td>
                  <td className="px-4 py-3 text-stone-600">Mobile money payments</td>
                  <td className="px-4 py-3 text-stone-600">Payment phone number, amount, and transaction or invoice reference</td>
                </tr>
                <tr className="bg-stone-50/40">
                  <td className="px-4 py-3 font-bold text-stone-900">Google Gemini / Google AI</td>
                  <td className="px-4 py-3 text-stone-600">Document image analysis (OCR)</td>
                  <td className="px-4 py-3 text-stone-600">The uploaded document image itself</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-stone-900">Nominatim / OpenStreetMap</td>
                  <td className="px-4 py-3 text-stone-600">Location resolution</td>
                  <td className="px-4 py-3 text-stone-600">Location text or coordinates submitted for geocoding</td>
                </tr>
                <tr className="bg-stone-50/40">
                  <td className="px-4 py-3 font-bold text-stone-900">S3-compatible object storage</td>
                  <td className="px-4 py-3 text-stone-600">File storage</td>
                  <td className="px-4 py-3 text-stone-600">Uploaded images and documents</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-stone-900">Meta / Facebook</td>
                  <td className="px-4 py-3 text-stone-600">Admin-approved public found-item notices</td>
                  <td className="px-4 py-3 text-stone-600">Approved public item details, generalized location, masked clues, public item link and approved image or blurred preview</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-stone-500 mt-3">
            Return4me does not use advertising networks, data brokers, or third-party advertising trackers.
          </p>
        </section>

        {/* Section 7 */}
        <section id="privacy-section-7" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">7.</span> Data Retention Schedule
          </h2>
          <p>
            We retain personal data only for as long as it is reasonably necessary for the purposes described in this Policy, to administer claims and payments, resolve disputes, protect the Platform and meet applicable legal obligations. Retention varies by data category. Where applicable law or an active legal preservation requirement requires a record to be kept longer, we assess and apply that requirement. Contact us promptly if you need a record preserved for a dispute or legal matter.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-xs text-stone-600">
            <li><strong>Account and contact information:</strong> Kept while needed to operate the account and handle reports or claims. After a verified self-service erasure request, the account is suspended and its name is redacted, but the registered phone number remains on the suspended account record.</li>
            <li><strong>Found-item reports and images:</strong> Kept while the report is active and for a proportionate period afterwards for traceability, disputes, fraud prevention and legal obligations.</li>
            <li><strong>Claim, payment and payout records:</strong> Claim history, transaction references, amounts, ledger entries, status changes and related accounting records may be retained for security, dispute, audit and applicable financial or legal requirements, even after direct contact fields have been redacted.</li>
            <li><strong>Identity and dispute evidence:</strong> Access is restricted. Evidence is retained only for the verification, dispute, safety or legal purpose for which it was collected, subject to any legal hold.</li>
            <li><strong>Handover evidence:</strong> Handover photos are subject to an automated retention process for completed claims. If a dispute or legal matter requires preservation, contact us promptly so the request can be reviewed; do not assume a photo remains available indefinitely.</li>
            <li><strong>Security and audit records:</strong> Some records may be retained to investigate incidents, demonstrate actions taken and protect the rights of users and the Platform.</li>
          </ul>
          <p>
            The self-service erasure process redacts the account name and eligible contact and evidence fields, removes account-to-claim links and clears certain reputation and payment-strike records. It does not delete the suspended account's registered phone number, claim/payment/ledger history or the audit record of the request. New erasure audit events use a masked phone reference; historical audit records may contain identifiers recorded before that change. We do not promise that every category is automatically erased on a single fixed timetable. The detailed engineering retention schedule is maintained separately and is subject to legal and compliance review. To ask about a particular record or retention period, contact privacy@return4me.co.ke.
          </p>
        </section>

        {/* Section 8 */}
        <section id="privacy-section-8" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">8.</span> Your Rights (Sections 26 & 40, DPA 2019)
          </h2>
          <p>
            As a data subject in Kenya, you possess robust statutory rights. You have the right to:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-stone-600">
            <li>Confirm if we hold your personal data and request access to it.</li>
            <li>Request the correction of inaccurate or false data.</li>
            <li>Request the deletion or destruction of unnecessary data.</li>
            <li>Object to or restrict the processing of your data.</li>
            <li>Withdraw consent for any voluntary processing at any time.</li>
            <li>Lodge a formal complaint directly with the Office of the Data Protection Commissioner (odpc.go.ke).</li>
          </ul>
          <p>
            To exercise these rights, please contact our privacy team at <a href="mailto:privacy@return4me.co.ke" className="text-primary-green font-bold hover:underline">privacy@return4me.co.ke</a>. We will verify the request where reasonably necessary and respond within the time required by applicable data-protection law.
          </p>

          {/* Interactive DPA Section 40 Self-Service Portal */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-5 mt-4 space-y-4">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-red-50 text-red-600 rounded-xl shrink-0">
                <Trash2 size={18} />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-stone-900 text-xs uppercase tracking-wider">
                  {'Section 40 Data Erasure Portal (Self-Service)'}
                </h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  {'Submit a request to delete or anonymize personal data that is eligible for erasure. We use your registered phone number to locate the account and send the verification code to the verified email address on that account. The request suspends the account and redacts eligible fields, but the registered phone number remains on the suspended account record and claim, payment, ledger and audit records may be retained.'}
                </p>
              </div>
            </div>

            {successMessage ? (
              <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl space-y-3">
                <p className="text-emerald-800 text-xs font-semibold leading-relaxed">
                  {successMessage}
                </p>
                <button
                  onClick={handleReset}
                  className="bg-primary-green hover:bg-primary-hover text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  {'Done'}
                </button>
              </div>
            ) : showErasureForm ? (
              <div className="border-t border-stone-100 pt-4">
                {!otpSent ? (
                  <form onSubmit={handleRequestOtp} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-stone-700 block">
                        {'Registered Phone Number'}
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={'e.g. 0712345678'}
                        className="w-full max-w-sm bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs focus:border-[var(--appearance-focus)]"
                      />
                      <p className="text-xs text-stone-500 leading-relaxed max-w-xl">
                        {'We use this number only to find your account. The code is emailed to the verified email address on that account — it is never sent to this number, and getting it is not a check that the number is yours.'}
                      </p>
                    </div>

                    {error && <p className="text-red-600 text-xs font-bold">{error}</p>}

                    <div className="flex space-x-2 pt-1">
                      <button
                        type="submit"
                        disabled={loading}
                        className="bg-primary-green hover:bg-primary-hover disabled:bg-stone-300 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                      >
                        {loading ? ('Sending...') : ('Email Me the Code')}
                      </button>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                      >
                        {'Cancel'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyAndDelete} className="space-y-4">
                    <div className="p-3 bg-stone-100 rounded-xl flex items-center justify-between">
                      <span className="text-xs text-stone-600 font-medium">
                        {`Code emailed to the verified address on the account for ${phone}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => { setOtpSent(false); setError(''); }}
                        className="text-primary-green hover:underline text-xs font-bold cursor-pointer"
                      >
                        {'Change Phone'}
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-stone-700 block">
                        {'Enter the Verification Code We Emailed'}
                      </label>
                      <input
                        type="text"
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="e.g. 1234"
                        maxLength={6}
                        className="w-full max-w-sm bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs font-mono focus:border-[var(--appearance-focus)]"
                      />
                      <p className="text-xs text-stone-500 leading-relaxed max-w-xl">
                        {'The code confirms that this deletion request is really from you. It does not prove ownership of the phone number.'}
                      </p>
                    </div>

                    <div className="flex items-start space-x-2 bg-red-50/50 border border-red-100 p-3 rounded-xl max-w-xl">
                      <input
                        type="checkbox"
                        id="consentCheck"
                        checked={consentChecked}
                        onChange={(e) => setConsentChecked(e.target.checked)}
                        className="mt-0.5 border-stone-300 rounded text-red-600 cursor-pointer"
                      />
                      <label htmlFor="consentCheck" className="text-xs text-stone-700 font-semibold leading-relaxed cursor-pointer select-none">
                        {'I am requesting deletion or anonymization of personal data that is eligible for erasure. I understand that my registered phone number remains on the suspended account record and claim, payment, ledger and audit records may be retained for security, accounting, dispute and legal purposes.'}
                      </label>
                    </div>

                    {error && <p className="text-red-600 text-xs font-bold">{error}</p>}

                    <div className="flex space-x-2 pt-1">
                      <button
                        type="submit"
                        disabled={loading}
                        className="bg-red-600 hover:bg-red-700 disabled:bg-stone-300 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                      >
                        {loading ? ('Processing...') : ('Permanently Erase My Data')}
                      </button>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                      >
                        {'Cancel'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div className="border-t border-stone-100 pt-3">
                <button
                  onClick={() => setShowErasureForm(true)}
                  className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 text-xs font-extrabold px-4 py-2.5 rounded-xl transition flex items-center space-x-2 cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>{'Start Data Erasure Request'}</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Section 9 */}
        <section id="privacy-section-9" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">9.</span> Security Safeguards & Breach Management
          </h2>
          <p>
            We protect your data using industry-standard security measures, including HTTPS/TLS encryption in transit, access controls for application and stored files, rate-limiting on sensitive endpoints (including login, OTP and payment), and one-way keyed hashing of national ID and document numbers so raw identifiers are not stored in readable form.
          </p>
          <p>
            <strong>How we handle attempted or successful hacking incidents:</strong> If we detect unauthorized access, an attempted intrusion, or suspicious activity targeting the Platform, our incident response process includes: (1) immediately containing the affected system or account (including temporary suspension of affected agent or admin accounts where necessary), (2) investigating the scope and cause of the incident, (3) patching the vulnerability that enabled it, and (4) determining whether any personal data was actually accessed or exfiltrated, as opposed to merely being at risk.
          </p>
          <p>
            In compliance with Section 43 of the DPA, 2019, in the event of a data breach presenting a real risk of harm to your rights and freedoms, we will notify the ODPC within 72 hours of becoming aware of it, and will inform affected users without undue delay, describing: what happened, what categories of data were involved, what we have done in response, and what steps you can take to protect yourself (for example, requesting a new OTP-based login, or monitoring for suspicious M-Pesa activity).
          </p>
          <p>
            <strong>Responsible disclosure:</strong> If you are a security researcher or member of the public and believe you have found a vulnerability in the Platform (including but not limited to authentication bypass, data exposure, or payment manipulation), please report it privately to <a href="mailto:security@return4me.co.ke" className="text-primary-green font-bold hover:underline">security@return4me.co.ke</a> before disclosing it publicly. We review good-faith reports and may contact the reporter for clarification. Do not access another person's data, test against accounts you do not own, disrupt the Platform, or disclose a vulnerability publicly before giving us a reasonable opportunity to investigate. This reporting channel does not authorize testing that would otherwise be unlawful.
          </p>
          <p>
            <strong>Your role in keeping your account secure:</strong> OTP codes are single-use and time-limited. Claim pickup codes are single-use and are checked by the assigned Agent at the collection location; they are not login or email-verification OTPs. Return4me staff, Agents or administrators will never ask you to send an OTP or pickup code over the phone, WhatsApp, email or SMS. Requests of that kind, even if the caller claims to be from Return4me, are a sign of an attempted scam — do not share the code, and report the incident to us immediately.
          </p>
        </section>

        {/* Section 10 */}
        <section id="privacy-section-10" className="space-y-3">
          <h2 className="text-lg font-extrabold text-primary-green flex items-center gap-2">
            <span className="text-accent-orange">10.</span> Contact & Complaints
          </h2>
          <p>
            For general privacy questions, contact our privacy team at <a href="mailto:privacy@return4me.co.ke" className="text-primary-green font-bold hover:underline">privacy@return4me.co.ke</a>. For suspected security vulnerabilities, use <a href="mailto:security@return4me.co.ke" className="text-primary-green font-bold hover:underline">security@return4me.co.ke</a>. If you are unsatisfied with our response to a data protection concern, you may lodge a complaint directly with the Office of the Data Protection Commissioner of Kenya at <a href="https://www.odpc.go.ke" target="_blank" rel="noopener noreferrer" className="text-primary-green font-bold hover:underline">www.odpc.go.ke</a>.
          </p>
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
