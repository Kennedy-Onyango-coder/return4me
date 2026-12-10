// GENERATED from mockup-source/AgentStates.dc.html, state "policies". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AgentStatesPoliciesReference() {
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
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Vetting pending
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Application rejected
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Payout change pending
          </button>
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}{"Policies & support"}
          </button>
        </div>
        <div>
          <div className="eyebrow">
            Agent portal
          </div>
          <h1 className="d" style={{ margin: "6px 0 0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
            Agent policies and support
          </h1>
          <p style={{ margin: "6px 0 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "680px" }}>
            Everything you need to hold items safely and get paid.
          </p>
        </div>
        <div className="card">
          <div className="eyebrow">
            Agent policies and support
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "12px", marginTop: "12px" }}>
            <a href="#" style={{ padding: "14px 16px", borderRadius: "14px", background: "#F7F4EC", border: "1px solid #E4DDCC", textDecoration: "none", color: "#0B3B26", fontWeight: "700" }}>
              Custody rules
              <div className="help" style={{ fontWeight: "500" }}>
                How to hold and log items
              </div>
            </a>
            <a href="#" style={{ padding: "14px 16px", borderRadius: "14px", background: "#F7F4EC", border: "1px solid #E4DDCC", textDecoration: "none", color: "#0B3B26", fontWeight: "700" }}>
              Payout policy
              <div className="help" style={{ fontWeight: "500" }}>
                When and how you are paid
              </div>
            </a>
            <a href="#" style={{ padding: "14px 16px", borderRadius: "14px", background: "#F7F4EC", border: "1px solid #E4DDCC", textDecoration: "none", color: "#0B3B26", fontWeight: "700" }}>
              Safety guidance
              <div className="help" style={{ fontWeight: "500" }}>
                Handing items to owners
              </div>
            </a>
            <a href="#" style={{ padding: "14px 16px", borderRadius: "14px", background: "#F7F4EC", border: "1px solid #E4DDCC", textDecoration: "none", color: "#0B3B26", fontWeight: "700" }}>
              Contact support
              <div className="help" style={{ fontWeight: "500" }}>
                Reply within one working day
              </div>
            </a>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
