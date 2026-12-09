// GENERATED from mockup-source/AgentStates.dc.html, state "payout-pending". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AgentStatesPayoutPendingReference() {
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
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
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
            Your new payout account is waiting for approval.
          </h1>
          <p style={{ margin: "6px 0 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "680px" }}>
            Until then you are paid to your current account.
          </p>
        </div>
        <div style={{ display: "flex", gap: "22px", flexWrap: "wrap", alignItems: "flex-start" }}>
          <div className="card" style={{ flex: "1 1 460px" }}>
            <div className="bn n-warn" style={{ marginBottom: "16px", display: "flex", gap: "12px" }}>
              <span className="pulse" style={{ width: "12px", height: "12px", borderRadius: "50%", background: "#EA7A1C", marginTop: "5px", flex: "none" }} />
              <div>
                <b>
                  Waiting for an administrator
                </b>
                <div>
                  Changes to where money goes are always checked by a person. This usually takes one working day.
                </div>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div style={{ padding: "16px", borderRadius: "16px", background: "#E3EFE6" }}>
                <div className="help" style={{ fontWeight: "800" }}>
                  PAID TO NOW
                </div>
                <div style={{ fontWeight: "800", fontSize: "17px", marginTop: "4px" }}>
                  M-Pesa 0722 ••• 410
                </div>
                <span className="pill" style={{ marginTop: "8px", background: "#fff", color: "#16834A" }}>
                  In use
                </span>
              </div>
              <div style={{ padding: "16px", borderRadius: "16px", background: "#FCE9D6" }}>
                <div className="help" style={{ fontWeight: "800" }}>
                  REQUESTED
                </div>
                <div style={{ fontWeight: "800", fontSize: "17px", marginTop: "4px" }}>
                  Equity bank ••• 6621
                </div>
                <span className="pill" style={{ marginTop: "8px", background: "#fff", color: "#8A3E0B" }}>
                  Pending approval
                </span>
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", marginTop: "18px", flexWrap: "wrap" }}>
              <button className="btn btn-g">
                Cancel this change
              </button>
            </div>
          </div>
          <div className="card" style={{ flex: "1 1 280px" }}>
            <div className="eyebrow">
              Requested
            </div>
            <div style={{ fontWeight: "700", marginTop: "6px" }}>
              6 Dec, 09:20
            </div>
            <div className="help" style={{ marginTop: "8px" }}>
              If you did not ask for this, cancel it and tell support now.
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
