// GENERATED from mockup-source/ReportLost.dc.html, state "success". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportLostSuccessReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden", paddingBottom: "90px" }}>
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
            <a href="/report-lost" className="on">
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
      <div className="wrap" style={{ paddingTop: "48px", display: "flex", flexWrap: "wrap", gap: "36px", alignItems: "flex-start" }}>
        <main style={{ flex: "999 1 640px", minWidth: "0" }}>
          <a href="/lost" style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: "700", textDecoration: "none", minHeight: "44px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            Back to found items
          </a>
          <h1 className="d" style={{ margin: "10px 0 0", fontSize: "52px", lineHeight: "1", fontWeight: "800", color: "#0B3B26" }}>
            Report a lost item
          </h1>
          <p style={{ margin: "12px 0 0", fontSize: "17px", color: "#3D4D44", lineHeight: "1.6", maxWidth: "620px" }}>
            Not in the found list yet? Tell us what you lost. Your report stays private, and we check every new found item against it.
          </p>
          <div className="rv" style={{ marginTop: "28px", padding: "48px 36px", borderRadius: "28px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "16px" }}>
            <div className="pop" style={{ width: "84px", height: "84px", borderRadius: "50%", background: "#0B3B26", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path className="draw" d="M20 6 9 17l-5-5" />
              </svg>
            </div>
            <h2 className="d" style={{ margin: "0", fontSize: "36px", fontWeight: "800", color: "#0B3B26" }}>
              Your lost report is live
            </h2>
            <p style={{ margin: "0", maxWidth: "460px", color: "#3D4D44", lineHeight: "1.6" }}>
              We're checking it against every new found item. You'll get an email as soon as something looks like a match.
            </p>
            <div style={{ padding: "14px 22px", borderRadius: "14px", background: "#F3EEE2" }}>
              <span style={{ fontSize: "12px", fontWeight: "800", color: "#56655C", letterSpacing: ".1em" }}>
                REPORT REFERENCE
              </span>
              <div className="m" style={{ fontSize: "24px", fontWeight: "600", marginTop: "4px" }}>
                R4M-L-4821
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center", marginTop: "6px" }}>
              <a href="/account" className="btn btn-p">
                Go to My Account
              </a>
              <a href="/lost" className="btn btn-g">
                Keep searching found items
              </a>
            </div>
          </div>
        </main>
        <aside style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: "16px", paddingTop: "70px" }}>
          <div style={{ padding: "26px", borderRadius: "24px", background: "#0B3B26", color: "#fff" }}>
            <div className="eyebrow" style={{ color: "#F5A25C" }}>
              How matching works
            </div>
            <ol style={{ margin: "16px 0 0", padding: "0", listStyle: "none", display: "flex", flexDirection: "column", gap: "16px" }}>
              <li style={{ display: "flex", gap: "12px" }}>
                <span className="m" style={{ color: "#F5A25C", fontWeight: "600" }}>
                  01
                </span>
                <span style={{ fontSize: "14.5px", lineHeight: "1.55", color: "#DCEBE1" }}>
                  Finders hand items to approved agents, who list them.
                </span>
              </li>
              <li style={{ display: "flex", gap: "12px" }}>
                <span className="m" style={{ color: "#F5A25C", fontWeight: "600" }}>
                  02
                </span>
                <span style={{ fontSize: "14.5px", lineHeight: "1.55", color: "#DCEBE1" }}>
                  We compare each new item with your private report.
                </span>
              </li>
              <li style={{ display: "flex", gap: "12px" }}>
                <span className="m" style={{ color: "#F5A25C", fontWeight: "600" }}>
                  03
                </span>
                <span style={{ fontSize: "14.5px", lineHeight: "1.55", color: "#DCEBE1" }}>
                  You get an alert, review the masked listing and claim it.
                </span>
              </li>
            </ol>
          </div>
          <div style={{ padding: "22px", borderRadius: "22px", background: "#fff", border: "1px solid #E4DDCC", fontSize: "14px", lineHeight: "1.6", color: "#3D4D44" }}>
            <b style={{ color: "#0F2419" }}>
              Recovery is not guaranteed.
            </b>
            {" Many items are never handed in. Reporting early gives you the best chance."}
          </div>
        </aside>
      </div>
    </div>
    </>
  );
}
