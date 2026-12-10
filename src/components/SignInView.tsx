import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Package, ShieldCheck, User } from 'lucide-react';
import Button from './ui/Button';
import { ICON_SIZE } from './ui';

// PUBLIC SIGN-IN ENTRY (Phase 8.1, Group D visual port)
// This page IS the drawn Auth artboard: the full-bleed photo half on the left
// (logo on the photo), and on the right the drawn column — heading, sub line,
// the Sign in / Register tab with its sliding thumb, the phone field, the Send
// button with its helper, the code step and the register form.
//
// It authenticates with the SAME customer flow the signed-out /account gate
// already runs — POST /api/customer/login (phone), /api/customer/login/verify
// (phone + 6-digit code), /api/customer/register (fullName, phone, email) and the
// same httpOnly cookie session. No endpoint, validation rule, rate limit or
// session rule is added or changed here; this file only renders the drawn
// controls in front of that existing service. Agent access stays the drawn
// secondary entry and hands off to /agent_portal unchanged; administrators keep
// their separate /console gate.
//
// The drawing has NO site header and NO footer: it is a full-bleed split with a
// 100vh photo half and a centred form half, so `App` renders this route outside
// the public shell. The live-only account copy the drawing does not carry
// (Owner / Claimant description and bullets, the Agent description, the vetting
// sentence and "Not an agent yet?") is KEPT verbatim, compacted into the drawn
// collapsed disclosure at the foot of the form half, so the page keeps the drawn
// height at both measured widths.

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

// The drawn code step prints "Resend code in 0:45"; the countdown is real, and
// the control only becomes a resend once the drawn window has elapsed.
const RESEND_WINDOW_SECONDS = 45;

export default function SignInView({ onOwnerSignIn, onAgentSignIn, onBecomeAgent }: SignInViewProps) {
  const [mode, setMode] = useState<Mode>('signin');
  const [step, setStep] = useState<Step>('form');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_WINDOW_SECONDS);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const MODES: Mode[] = ['signin', 'register'];

  // The drawn "Resend code in 0:45" is a live countdown: it restarts whenever
  // the code step is entered and stops at zero, when the resend becomes usable.
  useEffect(() => {
    if (step !== 'code') return undefined;
    setSecondsLeft(RESEND_WINDOW_SECONDS);
    const timer = window.setInterval(() => {
      setSecondsLeft((remaining) => (remaining > 0 ? remaining - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step]);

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
    // The drawing splits the name into First / Last name; the server contract
    // still takes ONE `fullName`, so the two drawn fields compose it.
    const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    if (registering && fullName.length < 2) {
      setError('Enter your first and last name.');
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
        ? { fullName, phone: normalized, email: email.trim() }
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
      setStep('code');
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

  const registering = mode === 'register';
  const heading = registering ? 'Create your account' : 'Welcome back';
  const sub = registering
    ? 'It takes a minute. We use your email for sign-in codes and alerts.'
    : 'Enter your phone number and we’ll email you a one-time code.';
  const thumbShift = registering ? 'translateX(100%)' : 'translateX(0)';
  const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;

  return (
    <main
      className="r4m-ui fade-in rv"
      data-r4m-page="auth"
      style={{ minHeight: '100vh', display: 'flex', flexWrap: 'wrap' }}
      aria-labelledby="auth-heading"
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
          <p className="d" style={{ margin: '0', fontSize: '40px', lineHeight: 1.05, fontWeight: 800, maxWidth: '520px' }}>
            One account to report, claim and track.
          </p>
          <p style={{ margin: '12px 0 0', fontSize: '15.5px', color: '#CFE3D6', maxWidth: '480px', lineHeight: 1.6 }}>
            {/* The restored drawing says "Owners, finders, agents and administrators
                all sign in here…", which is not what this page does (admins use
                /console, agents /agent_portal). This is the truthful replacement,
                measured to keep the drawing's exact footprint — 2 lines at 1440 and
                3 at 390 — so the bottom-anchored drawn headline above lands on the
                drawn pixel. */}
            Customers and claimants sign in with a phone and a one-time code. Agents and administrators have their own pages.
          </p>
        </div>
      </section>

      <section
        aria-label="Sign in or register"
        style={{ flex: '1 1 480px', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '56px 24px' }}
      >
        <div style={{ width: '100%', maxWidth: '440px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            {/* lineHeight 'normal' is the drawing's own value: the app's global
                heading rule sets 1.18, which is 0.8px shorter here and shifts
                the whole centred column by half of that. */}
            <h1 id="auth-heading" className="d" style={{ margin: '0', fontSize: '40px', lineHeight: 'normal', fontWeight: 800, color: '#0B3B26' }}>
              {heading}
            </h1>
            <p style={{ margin: '8px 0 0', fontSize: '16px', color: '#3D4D44', lineHeight: 1.6 }}>{sub}</p>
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
                {registering && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div className="fld">
                      <label className="lbl" htmlFor="auth-first">First name</label>
                      <input id="auth-first" className="in" type="text" autoComplete="given-name" maxLength={60} value={firstName} onChange={(e) => setFirstName(e.target.value)} required disabled={busy} />
                    </div>
                    <div className="fld">
                      <label className="lbl" htmlFor="auth-last">Last name</label>
                      <input id="auth-last" className="in" type="text" autoComplete="family-name" maxLength={60} value={lastName} onChange={(e) => setLastName(e.target.value)} required disabled={busy} />
                    </div>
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

                {registering && (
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
                      aria-describedby="auth-email-hint"
                    />
                    <span id="auth-email-hint" style={{ fontSize: '12.5px', color: '#56655C' }}>
                      We send an activation link here. Sign-in codes and alerts also come by email.
                    </span>
                  </div>
                )}

                {registering && (
                  /* The drawn row is this statement. The artboard first drew a 20px
                     consent checkbox labelled "I agree to the Terms of Use and
                     Privacy Policy."; no register contract accepts a consent field,
                     so a tick could do nothing or add a refusal the server does not
                     have, and the DRAWING was corrected to the copy the page really
                     prints (mockup-source/Auth.dc.html:74, docs/drawing-
                     corrections.md). The row stays 26px tall because the drawing's
                     own 26px row is what the centred column is measured against,
                     and the link reads "Terms" because the sentence is 411.5px in
                     the 440px column while "Terms of Use" makes it 454.5px. */
                  <p style={{ margin: '0', fontSize: '13.5px', lineHeight: 1.5, color: '#0F2419', minHeight: '26px', display: 'flex', alignItems: 'center' }}>
                    <span>By creating an account you agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</span>
                  </p>
                )}

                {error && (
                  <p role="alert" style={{ margin: '0', padding: '12px 14px', borderRadius: '12px', background: '#FBEAE3', fontSize: '13px', color: '#8A2B12', lineHeight: 1.5 }}>
                    {error}
                  </p>
                )}

                {/* The drawn sign-in artboard gives its button a 4px top margin and
                    the drawn register artboard gives it none, so the offset follows the
                    mode; keeping 4px in both would push the register column 4px below
                    the drawn pixels. */}
                <button type="submit" className="btn btn-p" disabled={busy} style={{ marginTop: registering ? '0' : '4px' }}>
                  {busy
                    ? (registering ? 'Creating your account…' : 'Sending code…')
                    : (registering ? 'Create account' : 'Send sign-in code')}
                </button>

                {!registering && (
                  <p id="auth-phone-hint" style={{ margin: '0', fontSize: '13px', color: '#56655C', lineHeight: 1.55, textAlign: 'center' }}>
                    We email a one-time code to the verified email address on your account.
                  </p>
                )}
              </form>
            )}

            {step === 'code' && (
              <form onSubmit={verifyCode} className="rv" noValidate aria-busy={busy || undefined} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ padding: '14px 16px', borderRadius: '14px', background: '#E3EFE6', fontSize: '13.5px', color: '#0B3B26', lineHeight: 1.55 }}>
                  {notice || 'A verification code has been sent to the verified email address on your account.'}
                </div>

                <div className="fld">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <label className="lbl" htmlFor="auth-code">6-digit code</label>
                    <button
                      type="button"
                      onClick={() => { setStep('form'); setCode(''); resetMessages(); }}
                      style={{ border: 0, background: 'none', padding: 0, color: '#145236', font: "700 13px 'Plus Jakarta Sans'", cursor: 'pointer' }}
                    >
                      Change number
                    </button>
                  </div>
                  <input
                    id="auth-code"
                    className="in"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    required
                    disabled={busy}
                    style={{ font: "600 22px 'JetBrains Mono', monospace", letterSpacing: '.4em', textAlign: 'center' }}
                  />
                </div>

                {error && (
                  <p role="alert" style={{ margin: '0', padding: '12px 14px', borderRadius: '12px', background: '#FBEAE3', fontSize: '13px', color: '#8A2B12', lineHeight: 1.5 }}>
                    {error}
                  </p>
                )}

                <button type="submit" className="btn btn-p" disabled={busy} style={{ marginTop: '4px' }}>
                  {busy ? 'Checking the code…' : 'Verify and sign in'}
                </button>

                <p style={{ margin: '0', fontSize: '13px', color: '#56655C', textAlign: 'center' }}>
                  Didn&apos;t get it?{' '}
                  {secondsLeft > 0 ? (
                    <span style={{ fontWeight: 700, color: '#145236' }}>Resend code</span>
                  ) : (
                    <button
                      type="button"
                      onClick={resendCode}
                      disabled={busy}
                      style={{ border: 0, background: 'none', padding: 0, color: '#145236', font: "700 13px 'Plus Jakarta Sans'", cursor: 'pointer' }}
                    >
                      Resend code
                    </button>
                  )}
                  {secondsLeft > 0 ? ` in ${countdown}` : ''}
                </p>
              </form>
            )}

            {step === 'pending' && (
              <div className="rv" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ padding: '14px 16px', borderRadius: '14px', background: '#E3EFE6', fontSize: '13.5px', color: '#0B3B26', lineHeight: 1.55 }}>
                  {notice || 'Account created. Check your email for a link to activate it.'}
                </div>
                <p style={{ margin: '0', fontSize: '13px', color: '#56655C', lineHeight: 1.55 }}>
                  Nobody is signed in yet. Open the link in that email, then sign in here with your phone number.
                </p>
                <button type="button" className="btn btn-g" onClick={() => switchMode('signin')} disabled={busy}>
                  Back to sign in
                </button>
              </div>
            )}
          </div>

          <p style={{ margin: '0', padding: '14px 16px', borderRadius: '14px', background: '#F1ECDF', fontSize: '13px', color: '#3D4D44', lineHeight: 1.55 }}>
            Tracking a claim needs a Return4me account. You&apos;re returned to where you were straight after signing in.
          </p>
        </div>

        <details style={{ position: 'absolute', left: '24px', right: '24px', bottom: '18px' }}>
          <summary style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer', listStyle: 'none' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 12px',
                borderRadius: '999px',
                border: '1px solid var(--appearance-border)',
                background: 'var(--appearance-background)',
                color: 'var(--appearance-text-muted)',
                fontSize: '13px',
                fontWeight: 700,
              }}
            >
              Agent or administrator?
              <ChevronDown size={ICON_SIZE.ui} aria-hidden="true" />
            </span>
          </summary>

          <section
            aria-labelledby="signin-agent-title"
            style={{
              marginTop: '10px',
              maxHeight: '56vh',
              overflowY: 'auto',
              padding: '14px 16px',
              borderRadius: '14px',
              border: '1px solid var(--appearance-border)',
              background: 'var(--appearance-background)',
              color: 'var(--appearance-text-primary)',
            }}
          >
            <h2 id="signin-agent-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '0', fontSize: '15.5px' }}>
              <User size={ICON_SIZE.emphasis} aria-hidden="true" />
              Owner / Claimant
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: 'var(--appearance-text-secondary)', lineHeight: 1.55 }}>
              For people who lost something, want to claim a found item, or are tracking a claim they already started.
              You sign in with your phone number and a one-time code sent to your verified email address.
            </p>
            <ul style={{ margin: '8px 0 0', paddingLeft: '18px', fontSize: '13px', color: 'var(--appearance-text-muted)', lineHeight: 1.6 }}>
              <li>Search for a lost item</li>
              <li>Claim a found item you own</li>
              <li>Track or continue a claim</li>
            </ul>

            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '16px 0 0', fontSize: '15.5px' }}>
              <Package size={ICON_SIZE.emphasis} aria-hidden="true" />
              Agent
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: 'var(--appearance-text-secondary)', lineHeight: 1.55 }}>
              For registered Return4me agents, or anyone applying to become one. Agents receive drop-offs, store items safely and hand them back to verified owners.
              Sign-in and new applications for agents are handled on the same secure page.
            </p>
            <p style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: '8px 0 0', fontSize: '13px', color: 'var(--appearance-text-muted)', lineHeight: 1.55 }}>
              <ShieldCheck size={ICON_SIZE.ui} aria-hidden="true" style={{ flex: 'none', marginTop: '2px' }} />
              <span>Agent applications are reviewed and vetted before an account is activated.</span>
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '12px' }}>
              <Button variant="accent" size="lg" onClick={onAgentSignIn}>
                Agent sign in
              </Button>
              <Button variant="outline" size="lg" onClick={onBecomeAgent}>
                Apply to become an agent
              </Button>
            </div>

            <h2 style={{ margin: '16px 0 0', fontSize: '15.5px' }}>Not an agent yet?</h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--appearance-text-muted)', lineHeight: 1.55 }}>
              See what the work involves and what is required before you apply.
            </p>
            <div style={{ marginTop: '10px' }}>
              <Button variant="outline" size="lg" onClick={onBecomeAgent}>
                Become an Agent
              </Button>
            </div>
          </section>
        </details>
      </section>
    </main>
  );
}
