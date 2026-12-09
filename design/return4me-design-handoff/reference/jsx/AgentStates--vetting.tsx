// GENERATED from mockup-source/AgentStates.dc.html, state "vetting". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AgentStatesVettingReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden", paddingBottom: "80px" }}>
      <header className="nav">
        <div className="wrap navin">
          <a href="/" aria-label="Return4me home">
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me — Find your way back" style={{ height: "42px", width: "auto" }} />
          </a>
          <nav className="links" aria-label="Main">
            <a href="/">
              Home
            </a>
            <a href="/lost">
              Browse found items
            </a>
            <a href="/report-lost">
              I Lost Something
            </a>
            <a href="/found">
              I Found Something
            </a>
            <a href="/become-an-agent">
              Become an Agent
            </a>
          </nav>
          <div className="acts">
            <a href="/account" className="btn btn-g">
              My Account
            </a>
          </div>
        </div>
      </header>
      <div className="wrap" style={{ maxWidth: "1180px", paddingTop: "24px", display: "flex", flexDirection: "column", gap: "22px" }}>
        <div className="vtabs" role="tablist" aria-label="Screens">
          <span className="vl">
            SCREEN
          </span>
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Vetting pending
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Application rejected
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Payout change pending
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}{"Policies & support"}
          </button>
        </div>
        <div>
          <div className="eyebrow">
            Agent portal
          </div>
          <h1 className="d" style={{ margin: "6px 0 0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
            Thanks, Furusato. We are checking your application.
          </h1>
          <p style={{ margin: "6px 0 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "680px" }}>
            You can sign in, but you cannot hold items until an administrator approves you.
          </p>
        </div>
        <div style={{ display: "flex", gap: "22px", flexWrap: "wrap", alignItems: "flex-start" }}>
          <div className="card" style={{ flex: "1 1 440px" }}>
            <div style={{ display: "flex", gap: "14px" }}>
              <span style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0B3B26", color: "#fff", display: "grid", placeItems: "center", fontWeight: "800", flex: "none" }} className="">
                ✓
              </span>
              <div style={{ paddingBottom: "18px" }}>
                <b>
                  Application received
                </b>
                <div className="help" style={{ fontSize: "13.5px" }}>
                  5 Dec, 14:02
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "14px" }}>
              <span style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0B3B26", color: "#fff", display: "grid", placeItems: "center", fontWeight: "800", flex: "none" }} className="">
                ✓
              </span>
              <div style={{ paddingBottom: "18px" }}>
                <b>
                  Documents checked
                </b>
                <div className="help" style={{ fontSize: "13.5px" }}>
                  ID and business permit look good
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "14px" }}>
              <span style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#EA7A1C", color: "#1F1003", display: "grid", placeItems: "center", fontWeight: "800", flex: "none" }} className="pulse">
                ●
              </span>
              <div style={{ paddingBottom: "18px" }}>
                <b>
                  Site check
                </b>
                <div className="help" style={{ fontSize: "13.5px" }}>
                  A Return4me visitor will call you to arrange a visit. Usually within 3 working days.
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "14px" }}>
              <span style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#EFE9DB", color: "#56655C", display: "grid", placeItems: "center", fontWeight: "800", flex: "none" }} className="">
                ○
              </span>
              <div style={{ paddingBottom: "18px" }}>
                <b>
                  Decision
                </b>
                <div className="help" style={{ fontSize: "13.5px" }}>
                  You will get an email either way.
                </div>
              </div>
            </div>
          </div>
          <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="bn n-warn">
              <b>
                While you wait
              </b>
              <div style={{ marginTop: "4px" }}>
                Keep your phone on and your shop open during normal hours. You can update your details below.
              </div>
            </div>
            <button className="btn btn-g">
              Edit my application
            </button>
            <a href="#" className="btn btn-g">
              Contact support
            </a>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
