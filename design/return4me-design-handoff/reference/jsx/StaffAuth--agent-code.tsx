// GENERATED from mockup-source/StaffAuth.dc.html, state "agent-code". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function StaffAuthAgentCodeReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden" }}>
      <div className="wrap" style={{ paddingTop: "14px", paddingBottom: "14px" }}>
        <div className="vtabs" role="tablist" aria-label="Screens">
          <span className="vl">
            SCREEN
          </span>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · Password
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · 2-step check
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · Wrong details
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · Locked
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · Session expired
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Agent · Phone
          </button>
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Agent · Code
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Agent · Wrong code
          </button>
        </div>
      </div>
      <div style={{ minHeight: "800px", display: "flex", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 520px", position: "relative", minHeight: "420px", overflow: "hidden", background: "#0B3B26" }}>
          <img src="/assets/return4me-agent-handover-1440w.webp" alt="An agent handing a found item to its owner" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover" }} />
          <div style={{ position: "absolute", inset: "0", background: "linear-gradient(0deg, rgba(7,33,21,.9) 0%, rgba(7,33,21,.1) 55%)" }} />
          <a href="/" style={{ position: "absolute", left: "32px", top: "32px", background: "#fff", borderRadius: "14px", padding: "10px 14px" }}>
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me home" style={{ height: "36px", width: "auto" }} />
          </a>
          <div style={{ position: "absolute", left: "40px", right: "40px", bottom: "44px", color: "#fff" }}>
            <p className="d" style={{ margin: "0", fontSize: "38px", lineHeight: "1.05", fontWeight: "800", maxWidth: "520px" }}>
              Agent sign-in
            </p>
            <p style={{ margin: "12px 0 0", fontSize: "15.5px", color: "#CFE3D6", maxWidth: "480px", lineHeight: "1.6" }}>
              Hold items safely, confirm drop-offs and handovers, and track what you have earned.
            </p>
          </div>
        </div>
        <div style={{ flex: "1 1 480px", display: "flex", alignItems: "center", justifyContent: "center", padding: "56px 24px" }}>
          <div className="rv" style={{ width: "100%", maxWidth: "440px", display: "flex", flexDirection: "column", gap: "22px" }}>
            <div>
              <h1 className="d" style={{ margin: "0", fontSize: "38px", fontWeight: "800", color: "#0B3B26" }}>
                Check your email
              </h1>
              <p style={{ margin: "8px 0 0", color: "#3D4D44", lineHeight: "1.6" }}>
                Enter the code we sent to sign in.
              </p>
            </div>
            <form style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="bn n-ok">
                {"Code sent to "}
                <b>
                  f••••@furusato.co.ke
                </b>
                . It expires in 10 minutes.
              </div>
              <div className="fld">
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <label className="lbl" htmlFor="e1">
                    6-digit code
                  </label>
                  <button type="button" style={{ border: "0", background: "none", padding: "0", color: "#145236", font: "700 13px 'Plus Jakarta Sans'", cursor: "pointer" }}>
                    Change number
                  </button>
                </div>
                <input id="e1" className="in" inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" style={{ font: "600 24px 'JetBrains Mono', monospace", letterSpacing: ".4em", textAlign: "center", minHeight: "56px" }} />
              </div>
              <a href="/agent_portal" className="btn btn-p" style={{ minHeight: "52px" }}>
                Verify and sign in
              </a>
              <p className="help" style={{ margin: "0", textAlign: "center" }}>
                {"Did not get it? "}
                <a href="#" style={{ fontWeight: "700" }}>
                  Resend code
                </a>
                {" in 0:45"}
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
