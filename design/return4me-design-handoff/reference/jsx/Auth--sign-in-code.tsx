// GENERATED from mockup-source/Auth.dc.html, state "sign-in-code". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AuthSignInCodeReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", display: "flex", flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 520px", position: "relative", minHeight: "420px", overflow: "hidden", background: "#0B3B26" }}>
        <img className="kb" src="/assets/return4me-app-user-nairobi-1440w.webp" alt="A woman in a Nairobi café using Return4me on her phone" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: "45% 50%" }} />
        <div style={{ position: "absolute", inset: "0", background: "linear-gradient(0deg, rgba(7,33,21,.9) 0%, rgba(7,33,21,.1) 55%)" }} />
        <a href="/" style={{ position: "absolute", left: "32px", top: "32px", background: "#fff", borderRadius: "14px", padding: "10px 14px" }}>
          <img src="/assets/logo_wordmark_transparent.png" alt="Return4me home" style={{ height: "36px", width: "auto" }} />
        </a>
        <div style={{ position: "absolute", left: "40px", right: "40px", bottom: "44px", color: "#fff" }}>
          <p className="d" style={{ margin: "0", fontSize: "40px", lineHeight: "1.05", fontWeight: "800", maxWidth: "520px" }}>
            One account to report, claim and track.
          </p>
          <p style={{ margin: "12px 0 0", fontSize: "15.5px", color: "#CFE3D6", maxWidth: "480px", lineHeight: "1.6" }}>
            Owners, finders, agents and administrators all sign in here. You're taken to the right dashboard for your role.
          </p>
        </div>
      </div>
      <div style={{ flex: "1 1 480px", display: "flex", alignItems: "center", justifyContent: "center", padding: "56px 24px" }}>
        <div style={{ width: "100%", maxWidth: "440px", display: "flex", flexDirection: "column", gap: "24px" }}>
          <div>
            <h1 className="d" style={{ margin: "0", fontSize: "40px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: heading */}Welcome back
            </h1>
            <p style={{ margin: "8px 0 0", color: "#3D4D44", lineHeight: "1.6" }}>
              {/* bind: sub */}Enter your phone number and we’ll email you a one-time code.
            </p>
          </div>
          <div className="tabs" role="tablist">
            <span className="thumbk" style={{ transform: "translateX(0)" }} />
            <button role="tab" className="on" /* onClick -> toSignin */>
              Sign in
            </button>
            <button role="tab" /* onClick -> toReg */>
              Register
            </button>
          </div>
          <form className="rv" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#E3EFE6", fontSize: "13.5px", color: "#0B3B26", lineHeight: "1.55" }}>
              {/* bind: notice */}If this account has a verified email address, a sign-in code has been sent to it. Otherwise, verify your email address first.
            </div>
            <div className="fld">
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <label className="lbl" htmlFor="s2">
                  6-digit code
                </label>
                <button type="button" style={{ border: "0", background: "none", padding: "0", color: "#145236", font: "700 13px 'Plus Jakarta Sans'", cursor: "pointer" }} /* onClick -> backToPhone */>
                  Change number
                </button>
              </div>
              <input id="s2" className="in" inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" style={{ font: "600 22px 'JetBrains Mono', monospace", letterSpacing: ".4em", textAlign: "center" }} />
            </div>
            <a href="/account" className="btn btn-p" style={{ marginTop: "4px" }}>
              Verify and sign in
            </a>
            <p style={{ margin: "0", fontSize: "13px", color: "#56655C", textAlign: "center" }}>
              {"Didn't get it? "}
              <a href="#" style={{ fontWeight: "700" }}>
                Resend code
              </a>
              {" in 0:45"}
            </p>
          </form>
          <p style={{ margin: "0", padding: "14px 16px", borderRadius: "14px", background: "#F1ECDF", fontSize: "13px", color: "#3D4D44", lineHeight: "1.55" }}>
            Tracking a claim needs a Return4me account. You're returned to where you were straight after signing in.
          </p>
        </div>
      </div>
    </div>
    </>
  );
}
