import React, { useRef, useState } from 'react';
import { User, Package, ShieldCheck, ArrowRight } from 'lucide-react';
import Button from './ui/Button';
import { ICON_SIZE } from './ui';

// PUBLIC SIGN-IN ENTRY (Phase 8.1, Group D visual port)
// This page is the drawn split "Welcome back" artboard: full-bleed photo half on
// the left, the Sign in / Register tab with its sliding thumb, the phone field,
// the emailed one-time code step and the register form on the right.
//
// It authenticates with the SAME customer flow the signed-out /account gate
// already runs — POST /api/customer/login (phone), /api/customer/login/verify
// (phone + 6-digit code), /api/customer/register (fullName, phone, email) and the
// same httpOnly cookie session. No endpoint, validation rule, rate limit or
// session rule is added or changed here; this file only renders the drawn
// controls in front of that existing service. Agent access stays the drawn
// secondary entry and hands off to /agent_portal unchanged; administrators keep
// their separate /console gate.

type Mode = 'signin' | 'register';
type Step = 'form' | 'code' | 'pending';

interface SignInViewProps {
  /** Opens the existing customer account surface (/account). */
  onOwnerSignIn: () => void;
  /** Opens the existing agent surface (/agent_portal). */
  onAgentSignIn: () => void;
  /** Opens the public agent journey (Become an Agent). */
  onBecomeAgent: () => void;
}

// Mirrors the server's own normalization (services/auth.ts toE164Kenyan) and the
// /account gate: 0XXXXXXXXX or 254XXXXXXXXX / +254XXXXXXXXX becomes +254XXXXXXXXX.
// The server stays the source of truth; this is immediate feedback only.
function normalizeKenyanPhone(input: string): string | null {
  const clean = input.replace(/[\s-]/g, '');
  if (/^0\d{9}$/.test(clean)) return '+254' + clean.slice(1);
  if (/^254\d{9}$/.test(clean)) return '+' + clean;
  if (/^\+254\d{9}$/.test(clean)) return clean;
  return null;
}

export default function SignInView({ onOwnerSignIn, onAgentSignIn, onBecomeAgent }: SignInViewProps) {
  const [mode, setMode] = useState<Mode>('signin');
  const [step, setStep] = useState<Step>('form');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const MODES: Mode[] = ['signin', 'register'];

  const resetMessages = () => { setError(null); setNotice(null); };

  // Switching tabs resets the drawn thumb position, the step and the code, so
  // the keyboard path and the click path are the same code path.
  const switchMode = (next: Mode) => {
    setMode(next);
    setStep('form');
    setCode('');
    resetMessages();
  };

  const onTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const offset = e.key === 'ArrowRight' ? 1 : MODES.length - 1;
    const next = (index + offset) % MODES.length;
    switchMode(MODES[next]);
    tabRefs.current[next]?.focus();
  };

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    const registering = mode === 'register';
    if (registering && fullName.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (registering && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    const normalized = normalizeKenyanPhone(phone);
    if (!normalized) {
      setError('Enter a valid Kenyan M-Pesa phone number.');
      return;
    }
    setBusy(true);
    try {
      const endpoint = registering ? '/api/customer/register' : '/api/customer/login';
      const body = registering
        ? { fullName: fullName.trim(), phone: normalized, email: email.trim() }
        : { phone: normalized };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Something went wrong. Please try again.');
        return;
      }
      setPhone(normalized);
      if (registering) {
        // Registration is not a session: the server creates an INACTIVE account
        // and emails a single-use activation link. Nobody is signed in yet.
        setStep('pending');
        setNotice(data?.message || 'Account created. Check your email for a link to activate it.');
        return;
      }
      setStep('code');
      setNotice(
        data?.message ||
        'A verification code has been sent to the verified email address on your account.'
      );
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const resendCode = async () => {
    resetMessages();
    setCode('');
    setBusy(true);
    try {
      const res = await fetch('/api/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not send another code. Please try again.');
        return;
      }
      setNotice(data?.message || 'A new verification code has been sent to your verified email address.');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from the email.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/customer/login/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ phone, code: code.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Verification failed. Please try again.');
        return;
      }
      // The cookie session now exists. Hand off exactly as the /account gate
      // does: the destination surface resolves the session and shows the
      // dashboard, so a signed-in visitor never sees a second form.
      setCode('');
      onOwnerSignIn();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const heading = mode === 'register' ? 'Create your account' : 'Welcome back';
  const sub = mode === 'register'
    ? 'Your name, phone number and email address. We email a link to activate the account.'
    : 'Enter your phone number and we’ll email you a one-time code.';
  const thumbShift = mode === 'register' ? 'translateX(100%)' : 'translateX(0)';

  return (
    <main
      className="r4m-ui fade-in rv text-body text-[var(--appearance-text-primary)]"
      data-r4m-page="auth"
      style={{ minHeight: '100vh', display: 'flex', flexWrap: 'wrap' }}
      aria-labelledby="signin-heading"
    >
      <section
        aria-label="Return4me in the community"
        style={{ flex: '1 1 520px', position: 'relative', minHeight: '420px', overflow: 'hidden', background: '#0B3B26' }}
      >
        <img
          className="kb"
          src="/assets/return4me-app-user-nairobi-1440w.webp"
          alt="A woman in a Nairobi café using Return4me on her phone"
          style={{ position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '45% 50%' }}
        />
        <div style={{ position: 'absolute', inset: '0', background: 'linear-gradient(0deg, rgba(7,33,21,.9) 0%, rgba(7,33,21,.1) 55%)' }} />
        <a
          href="/"
          aria-label="Return4me home"
          style={{ position: 'absolute', left: '32px', top: '32px', background: '#fff', borderRadius: '14px', padding: '10px 14px' }}
        >
          <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: '36px', width: 'auto' }} />
        </a>
        <div style={{ position: 'absolute', left: '40px', right: '40px', bottom: '44px', color: '#fff' }}>
          <p className="d" style={{ margin: '0', fontSize: '40px', lineHeight: '1.05', fontWeight: 800, maxWidth: '520px' }}>
            One account to report, claim and track.
          </p>
          <p style={{ margin: '12px 0 0', fontSize: '15.5px', color: '#CFE3D6', maxWidth: '480px', lineHeight: 1.6 }}>
            Customers and claimants sign in with a phone number and a one-time code. Agents and administrators have their own secure pages.
          </p>
        </div>
      </section>

      <section
        aria-label="Sign in or register"
        style={{ flex: '1 1 480px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '56px 24px' }}
      >
        <div style={{ width: '100%', maxWidth: '440px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <h1 id="signin-heading" className="d" style={{ margin: '0', fontSize: '40px', fontWeight: 800, color: '#0B3B26' }}>
              {heading}
            </h1>
            <p style={{ margin: '8px 0 0', color: '#3D4D44', lineHeight: 1.6 }}>{sub}</p>
          </div>

          <div className="tabs" role="tablist" aria-label="Account access">
            <span className="thumbk" style={{ transform: thumbShift }} aria-hidden="true" />
            <button
              type="button"
              role="tab"
              id="auth-tab-signin"
              ref={(el) => { tabRefs.current[0] = el; }}
              aria-selected={mode === 'signin'}
              aria-controls="auth-panel"
              tabIndex={mode === 'signin' ? 0 : -1}
              className={mode === 'signin' ? 'on' : undefined}
              onKeyDown={(e) => onTabKeyDown(e, 0)}
              onClick={() => switchMode('signin')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              id="auth-tab-register"
              ref={(el) => { tabRefs.current[1] = el; }}
              aria-selected={mode === 'register'}
              aria-controls="auth-panel"
              tabIndex={mode === 'register' ? 0 : -1}
              className={mode === 'register' ? 'on' : undefined}
              onKeyDown={(e) => onTabKeyDown(e, 1)}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
          </div>

          <div id="auth-panel" role="tabpanel" aria-labelledby={mode === 'signin' ? 'auth-tab-signin' : 'auth-tab-register'}>
            {step === 'form' && (
              <form onSubmit={requestCode} className="rv" noValidate aria-busy={busy || undefined} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {mode === 'register' && (
                  <div className="fld">
                    <label className="lbl" htmlFor="auth-name">Full name</label>
                    <input
                      id="auth-name"
                      className="in"
                      type="text"
                      autoComplete="name"
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Wanjiku Kamau"
                      required
                      disabled={busy}
                    />
                  </div>
                )}

                <div className="fld">
                  <label className="lbl" htmlFor="auth-phone">Phone number</label>
                  <input
                    id="auth-phone"
                    className="in"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={16}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="07XX XXX XXX"
                    required
                    disabled={busy}
                    aria-describedby="auth-phone-hint"
                  />
                </div>

                {mode === 'register' && (
                  <div className="fld">
                    <label className="lbl" htmlFor="auth-email">Email address</label>
                    <input
                      id="auth-email"
                      className="in"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      disabled={busy}
                    />
                  </div>
                )}

                {notice && (
                  <p role="status" style={{ margin: '0', padding: '12px 14px', borderRadius: '12px', background: '#EFE9DB', fontSize: '13px', color: '#0B3B26', lineHeight: 1.5 }}>
                    {notice}
                  </p>
                )}
                {error && (
                  <p role="alert" style={{ margin: '0', padding: '12px 14px', borderRadius: '12px', background: '#FBEAE3', fontSize: '13px', color: '#8A2B12', lineHeight: 1.5 }}>
                    {error}
                  </p>
                )}

                <button type="submit" className="btn btn-p" disabled={busy} style={{ marginTop: '4px' }}>
                  {busy
                    ? (mode === 'register' ? 'Creating your account…' : 'Sending code…')
                    : (mode === 'register' ? 'Create account' : 'Send sign-in code')}
                </button>

                <p id="auth-phone-hint" style={{ margin: '0', fontSize: '13px', color: '#56655C', lineHeight: 1.55, textAlign: 'center' }}>
                  {mode === 'register'
                    ? 'We email you a link to activate the account. You sign in with this phone number afterwards.'
                    : 'We email a one-time code to the verified email address on your account.'}
                </p>
              </form>
            )}

            {step === 'code' && (
              <form onSubmit={verifyCode} className="rv" noValidate aria-busy={busy || undefined} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="fld">
                  <label className="lbl" htmlFor="auth-code">Verification code</label>
                  <input
                    id="auth-code"
                    className="in"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    required
                    disabled={busy}
                  />
                </div>

                {notice && (
                  <p role="status" style={{ margin: '0', padding: '12px 14px', borderRadius: '12px', background: '#EFE9DB', fontSize: '13px', color: '#0B3B26', lineHeight: 1.5 }}>
                    {notice}
                  </p>
                )}
                {error && (
                  <p role="alert" style={{ margin: '0', padding: '12px 14px', borderRadius: '12px', background: '#FBEAE3', fontSize: '13px', color: '#8A2B12', lineHeight: 1.5 }}>
                    {error}
                  </p>
                )}

                <button type="submit" className="btn btn-p" disabled={busy} style={{ marginTop: '4px' }}>
                  {busy ? 'Checking the code…' : 'Verify and sign in'}
                </button>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => { setStep('form'); setCode(''); resetMessages(); }}
                    disabled={busy}
                  >
                    Back to phone
                  </button>
                  <button type="button" className="btn" onClick={resendCode} disabled={busy}>
                    Resend code
                  </button>
                </div>
              </form>
            )}

            {step === 'pending' && (
              <div className="rv" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p style={{ margin: '0', padding: '14px 16px', borderRadius: '14px', background: '#EFE9DB', fontSize: '13px', color: '#0B3B26', lineHeight: 1.55 }}>
                  {notice || 'Account created. Check your email for a link to activate it.'}
                </p>
                <p style={{ margin: '0', fontSize: '13px', color: '#56655C', lineHeight: 1.55 }}>
                  Nobody is signed in yet. Open the link in that email, then sign in here with your phone number.
                </p>
                <button type="button" className="btn" onClick={() => switchMode('signin')}>
                  Back to sign in
                </button>
              </div>
            )}
          </div>

          <p style={{ margin: '0', padding: '14px 16px', borderRadius: '14px', background: '#F1ECDF', fontSize: '13px', color: '#3D4D44', lineHeight: 1.55 }}>
            Tracking a claim needs a Return4me account. You’re returned to where you were straight after signing in.
          </p>



          <section
            aria-labelledby="signin-owner-title"
            style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px', borderTop: '1px solid #E4DCCB' }}
          >
            <h2 id="signin-owner-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '0', fontSize: '15.5px', color: '#0B3B26' }}>
              <User size={ICON_SIZE.emphasis} aria-hidden="true" />
              Owner / Claimant
            </h2>
            <p style={{ margin: '0', fontSize: '13.5px', color: '#3D4D44', lineHeight: 1.55 }}>
              For people who lost something, want to claim a found item, or are tracking a claim they already started.
              You sign in with your phone number and a one-time code sent to your verified email address.
            </p>
            <ul style={{ margin: '0', paddingLeft: '18px', fontSize: '13px', color: '#56655C', lineHeight: 1.6 }}>
              <li>Search for a lost item</li>
              <li>Claim a found item you own</li>
              <li>Track or continue a claim</li>
            </ul>
          </section>

          <section aria-labelledby="signin-agent-title" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <h2 id="signin-agent-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '0', fontSize: '15.5px', color: '#0B3B26' }}>
              <Package size={ICON_SIZE.emphasis} aria-hidden="true" />
              Agent
            </h2>
            <p style={{ margin: '0', fontSize: '13.5px', color: '#3D4D44', lineHeight: 1.55 }}>
              For registered Return4me agents, or anyone applying to become one. Agents receive drop-offs, store items safely and hand them back to verified owners.
              Sign-in and new applications for agents are handled on the same secure page.
            </p>
            <p style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: '0', fontSize: '13px', color: '#56655C', lineHeight: 1.55 }}>
              <ShieldCheck size={ICON_SIZE.ui} aria-hidden="true" style={{ flex: 'none', marginTop: '2px' }} />
              <span>Agent applications are reviewed and vetted before an account is activated.</span>
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <Button variant="accent" size="lg" onClick={onAgentSignIn}>
                Agent sign in
                <ArrowRight size={ICON_SIZE.ui} aria-hidden="true" />
              </Button>
              <Button variant="outline" size="md" onClick={onBecomeAgent}>
                Apply to become an agent
              </Button>
            </div>
          </section>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <h2 style={{ margin: '0', fontSize: '15.5px', color: '#0B3B26' }}>Not an agent yet?</h2>
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#56655C', lineHeight: 1.55 }}>
                See what the work involves and what is required before you apply.
              </p>
            </div>
            <Button variant="outline" size="lg" onClick={onBecomeAgent}>
              Become an Agent
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
