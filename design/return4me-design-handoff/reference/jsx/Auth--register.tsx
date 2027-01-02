// GENERATED from mockup-source/Auth.dc.html, state "register". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AuthRegisterReference() {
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
            Customers and claimants sign in with a phone and a one-time code. Agents and administrators have their own pages.
          </p>
        </div>
      </div>
      <div style={{ flex: "1 1 480px", display: "flex", alignItems: "center", justifyContent: "center", padding: "56px 24px" }}>
        <div style={{ width: "100%", maxWidth: "440px", display: "flex", flexDirection: "column", gap: "24px" }}>
          <div>
            <h1 className="d" style={{ margin: "0", fontSize: "40px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: heading */}Create your account
            </h1>
            <p style={{ margin: "8px 0 0", color: "#3D4D44", lineHeight: "1.6" }}>
              {/* bind: sub */}It takes a minute. We use your email for sign-in codes and alerts.
            </p>
          </div>
          <div className="tabs" role="tablist">
            <span className="thumbk" style={{ transform: "translateX(100%)" }} />
            <button role="tab" /* onClick -> toSignin */>
              Sign in
            </button>
            <button role="tab" className="on" /* onClick -> toReg */>
              Register
            </button>
          </div>
          <form className="rv" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div className="fld">
                <label className="lbl" htmlFor="r1">
                  First name
                </label>
                <input id="r1" className="in" autoComplete="given-name" />
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="r2">
                  Last name
                </label>
                <input id="r2" className="in" autoComplete="family-name" />
              </div>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="r3">
                Phone number
              </label>
              <input id="r3" className="in" inputMode="tel" autoComplete="tel" placeholder="07XX XXX XXX" />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="r4">
                Email address
              </label>
              <input id="r4" className="in" type="email" autoComplete="email" placeholder="you@example.com" />
              <span style={{ fontSize: "12.5px", color: "#56655C" }}>
                We send an activation link here. Sign-in codes and alerts also come by email.
              </span>
            </div>
            <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "13.5px", lineHeight: "1.5" }}>
              <input type="checkbox" style={{ width: "20px", height: "20px", accentColor: "#0B3B26", flex: "none" }} />
              {"I agree to the "}
              <a href="#">
                Terms of Use
              </a>
              {" and "}
              <a href="#">
                Privacy Policy
              </a>
              .
            </label>
            <a href="/account" className="btn btn-p">
              Create account
            </a>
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
