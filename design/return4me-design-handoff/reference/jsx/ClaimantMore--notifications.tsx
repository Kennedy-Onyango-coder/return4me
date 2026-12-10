// GENERATED from mockup-source/ClaimantMore.dc.html, state "notifications". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ClaimantMoreNotificationsReference() {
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
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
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
            Notifications
          </h1>
          <p style={{ margin: "6px 0 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "680px" }}>
            Everything we emailed you, in one place. Email is the only way we alert you.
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
          <span className="tab on" style={{ minHeight: "44px" }} role="tab">
            Notifications
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            {"Account & Security"}
          </span>
        </div>
        <div className="card" style={{ padding: "0", overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderBottom: "1px solid #EFE9DB", flexWrap: "wrap", gap: "10px" }}>
            <div style={{ display: "flex", gap: "6px" }}>
              <span className="tab on">
                All
              </span>
              <span className="tab">
                {"Unread "}
                <span className="pill" style={{ background: "#EA7A1C", color: "#1F1003", padding: "1px 8px" }}>
                  2
                </span>
              </span>
            </div>
            <button className="btn btn-g" style={{ minHeight: "40px" }}>
              Mark all as read
            </button>
          </div>
          <div style={{ display: "flex", gap: "14px", padding: "16px 18px", borderBottom: "1px solid #EFE9DB", background: "#FFFDF8" }}>
            <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#EA7A1C", flex: "none", marginTop: "6px" }} />
            <span style={{ width: "40px", height: "40px", borderRadius: "12px", background: "#E3EFE6", color: "#0B3B26", display: "grid", placeItems: "center", flex: "none" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
              </svg>
            </span>
            <div style={{ flex: "1", minWidth: "0" }}>
              <div style={{ display: "flex", gap: "10px", justifyContent: "space-between", flexWrap: "wrap" }}>
                <b style={{ fontSize: "15px" }}>
                  Possible match for your lost wallet
                </b>
                <span className="help">
                  Today 10:40
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3D4D44", lineHeight: "1.55" }}>
                A brown leather wallet was found in Nairobi City. Open it to check the masked details and start a claim.
              </p>
              <span className="pill" style={{ marginTop: "8px", background: "#EFE9DB", color: "#3D4D44" }}>
                Match
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "14px", padding: "16px 18px", borderBottom: "1px solid #EFE9DB", background: "#FFFDF8" }}>
            <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#EA7A1C", flex: "none", marginTop: "6px" }} />
            <span style={{ width: "40px", height: "40px", borderRadius: "12px", background: "#E3EFE6", color: "#0B3B26", display: "grid", placeItems: "center", flex: "none" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
              </svg>
            </span>
            <div style={{ flex: "1", minWidth: "0" }}>
              <div style={{ display: "flex", gap: "10px", justifyContent: "space-between", flexWrap: "wrap" }}>
                <b style={{ fontSize: "15px" }}>
                  Your claim payment was received
                </b>
                <span className="help">
                  Today 10:42
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3D4D44", lineHeight: "1.55" }}>
                KES 300 received for Paper Punch. Your pickup code is ready.
              </p>
              <span className="pill" style={{ marginTop: "8px", background: "#EFE9DB", color: "#3D4D44" }}>
                Payment
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "14px", padding: "16px 18px", borderBottom: "1px solid #EFE9DB", background: "#fff" }}>
            <span style={{ width: "10px", flex: "none" }} />
            <span style={{ width: "40px", height: "40px", borderRadius: "12px", background: "#E3EFE6", color: "#0B3B26", display: "grid", placeItems: "center", flex: "none" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
              </svg>
            </span>
            <div style={{ flex: "1", minWidth: "0" }}>
              <div style={{ display: "flex", gap: "10px", justifyContent: "space-between", flexWrap: "wrap" }}>
                <b style={{ fontSize: "15px" }}>
                  Your lost report was saved
                </b>
                <span className="help">
                  Yesterday
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3D4D44", lineHeight: "1.55" }}>
                We will email you when something looks like a match for “Brown leather wallet”.
              </p>
              <span className="pill" style={{ marginTop: "8px", background: "#EFE9DB", color: "#3D4D44" }}>
                Report
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "14px", padding: "16px 18px", borderBottom: "1px solid #EFE9DB", background: "#fff" }}>
            <span style={{ width: "10px", flex: "none" }} />
            <span style={{ width: "40px", height: "40px", borderRadius: "12px", background: "#E3EFE6", color: "#0B3B26", display: "grid", placeItems: "center", flex: "none" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
              </svg>
            </span>
            <div style={{ flex: "1", minWidth: "0" }}>
              <div style={{ display: "flex", gap: "10px", justifyContent: "space-between", flexWrap: "wrap" }}>
                <b style={{ fontSize: "15px" }}>
                  Your claim was approved
                </b>
                <span className="help">
                  2 Dec
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3D4D44", lineHeight: "1.55" }}>
                The agent confirmed the details. You can collect the item with your code.
              </p>
              <span className="pill" style={{ marginTop: "8px", background: "#EFE9DB", color: "#3D4D44" }}>
                Claim
              </span>
            </div>
          </div>
        </div>
        <p className="help" style={{ margin: "0" }}>
          {"Alerts go to j••••@gmail.com. Change it under Account & Security."}
        </p>
      </div>
    </div>
    </>
  );
}
