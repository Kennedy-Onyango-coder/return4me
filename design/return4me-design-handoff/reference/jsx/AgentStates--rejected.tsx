// GENERATED from mockup-source/AgentStates.dc.html, state "rejected". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AgentStatesRejectedReference() {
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
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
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
            Your application was not approved.
          </h1>
          <p style={{ margin: "6px 0 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "680px" }}>
            Here is why, and how to apply again.
          </p>
        </div>
        <div style={{ display: "flex", gap: "22px", flexWrap: "wrap", alignItems: "flex-start" }}>
          <div className="card" style={{ flex: "1 1 440px" }}>
            <div className="bn n-bad" role="alert">
              <b>
                Reason from the reviewer
              </b>
              <div style={{ marginTop: "4px" }}>
                The business permit you uploaded expired in October. We cannot approve an agent without a valid permit.
              </div>
            </div>
            <h2 className="d" style={{ margin: "20px 0 8px", fontSize: "22px" }}>
              What to fix
            </h2>
            <ul style={{ margin: "0", paddingLeft: "20px", lineHeight: "1.8", color: "#3D4D44" }}>
              <li>
                Upload a current business permit
              </li>
              <li>
                Make sure the photo shows all four corners
              </li>
            </ul>
            <div style={{ display: "flex", gap: "10px", marginTop: "18px", flexWrap: "wrap" }}>
              <button className="btn btn-p">
                Fix and resubmit
              </button>
              <a href="#" className="btn btn-g">
                Contact support
              </a>
            </div>
          </div>
          <div className="card" style={{ flex: "1 1 300px" }}>
            <div className="eyebrow">
              Decision
            </div>
            <div style={{ marginTop: "6px", fontWeight: "700" }}>
              Rejected on 6 Dec by Amina Yusuf
            </div>
            <div className="help" style={{ marginTop: "6px" }}>
              You can resubmit as many times as you need. Your earlier documents are kept so you do not upload them again.
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
