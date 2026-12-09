// GENERATED from mockup-source/ClaimantMore.dc.html, state "delete-request". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ClaimantMoreDeleteRequestReference() {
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
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Data deletion
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · prompt sent
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · waiting
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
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
            {"Account & Security"}
          </h1>
          <p style={{ margin: "6px 0 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "680px" }}>
            Your sign-in details, privacy requests and where you are signed in.
          </p>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", padding: "6px", borderRadius: "16px", background: "#EFE9DB" }} role="tablist">
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            Overview
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            My Lost Reports
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            My Claims
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            Notifications
          </span>
          <span className="tab on" style={{ minHeight: "44px" }} role="tab">
            {"Account & Security"}
          </span>
        </div>
        <div className="card" style={{ maxWidth: "600px", borderColor: "#F1C4BE" }}>
          <h2 className="d" style={{ margin: "0", fontSize: "26px", color: "#912018" }}>
            Request data deletion
          </h2>
          <p style={{ margin: "6px 0 14px", color: "#3D4D44", lineHeight: "1.55" }}>
            We review every request. You get an email with the result within 30 days.
          </p>
          <div className="bn n-warn" style={{ marginBottom: "14px" }}>
            <b>
              You have 1 open claim.
            </b>
            {" Finish or cancel it first, or it will be kept until it ends."}
          </div>
          <div className="fld">
            <label className="lbl" htmlFor="q1">
              Why are you leaving? (optional)
            </label>
            <textarea id="q1" className="in" rows="3" style={{ padding: "12px 14px", minHeight: "90px" }} />
          </div>
          <label style={{ display: "flex", gap: "10px", marginTop: "14px", fontSize: "14px", lineHeight: "1.5" }}>
            <input type="checkbox" style={{ width: "20px", height: "20px", accentColor: "#B42318", flex: "none" }} />
            I understand this cannot be undone and I will be signed out everywhere.
          </label>
          <div style={{ display: "flex", gap: "10px", marginTop: "18px", flexWrap: "wrap" }}>
            <button className="btn btn-r">
              Send deletion request
            </button>
            <button className="btn btn-g" /* onClick -> toSecurity */>
              Keep my account
            </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
