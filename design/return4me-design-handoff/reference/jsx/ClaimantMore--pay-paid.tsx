// GENERATED from mockup-source/ClaimantMore.dc.html, state "pay-paid". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ClaimantMorePayPaidReference() {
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
      <div className="wrap" style={{ maxWidth: "1100px", paddingTop: "24px", display: "flex", flexDirection: "column", gap: "22px" }}>
        <div className="vtabs" role="tablist" aria-label="Screens">
          <span className="vl">
            SCREEN
          </span>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Notifications
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Notifications · empty
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}{"Account & Security"}
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Change phone
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Data deletion
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · prompt sent
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · waiting
          </button>
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · paid
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · failed
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · refunded
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Link claim
          </button>
        </div>
        <div>
          <div className="eyebrow">
            My account
          </div>
          <h1 className="d" style={{ margin: "6px 0 0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
            My claims
          </h1>
          <p style={{ margin: "6px 0 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "680px" }}>
            Pay the claim fee to get your pickup code.
          </p>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", padding: "6px", borderRadius: "16px", background: "#EFE9DB" }} role="tablist">
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            Overview
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            My Lost Reports
          </span>
          <span className="tab on" style={{ minHeight: "44px" }} role="tab">
            My Claims
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            Notifications
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            {"Account & Security"}
          </span>
        </div>
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ width: "72px", height: "72px", borderRadius: "18px", background: "radial-gradient(120% 90% at 50% 30%,#F4EFE3,#E2DACA)", display: "grid", placeItems: "center" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <circle cx="9" cy="10" r="1.8" />
                <path d="m21 16-5-5-9 9" />
              </svg>
            </span>
            <div style={{ flex: "1", minWidth: "200px" }}>
              <div className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                R4M-717HER · Claim CLM-4821
              </div>
              <h2 className="d" style={{ margin: "2px 0 0", fontSize: "26px" }}>
                Paper Punch
              </h2>
              <div className="help">
                Westgate Mall Reception, Westlands
              </div>
            </div>
          </div>
          <div className="bn n-ok" style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
            <span style={{ flex: "none", display: "grid", placeItems: "center" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <div>
              <b style={{ fontSize: "16px" }}>
                Payment received
              </b>
              <div style={{ marginTop: "2px" }}>
                KES 300 received. M-Pesa receipt SLK4X9P2QA.
              </div>
            </div>
          </div>
          <div style={{ padding: "22px", borderRadius: "20px", background: "#0B3B26", color: "#fff", textAlign: "center" }}>
            <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".14em", color: "#A9C4B3" }}>
              YOUR PICKUP CODE
            </div>
            <div className="m" style={{ fontSize: "40px", fontWeight: "600", letterSpacing: ".08em", marginTop: "6px" }}>
              R4M-9K2PQ
            </div>
            <div style={{ fontSize: "13.5px", color: "#CFE3D6", marginTop: "6px" }}>
              Show it to the agent with your ID. Collect at Furusato Japanese Restaurant, Westlands.
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
