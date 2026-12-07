// GENERATED from mockup-source/ReportLost.dc.html, state "step-4". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportLostStep4Reference() {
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
          <div style={{ marginTop: "22px", padding: "14px 16px", borderRadius: "14px", background: "#FCE9D6", display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", fontSize: "14px", color: "#5C2A06" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span>
              <b>
                Carried over from your search:
              </b>
              {" “national id” · Nairobi City"}
            </span>
            <button style={{ marginLeft: "auto", border: "0", background: "none", font: "700 13px 'Plus Jakarta Sans'", color: "#8A3E0B", cursor: "pointer", minHeight: "40px" }} /* onClick -> clearCarry */>
              {/* bind: carryLabel */}Clear
            </button>
          </div>
          <div style={{ marginTop: "28px", padding: "32px", borderRadius: "28px", background: "#fff", border: "1px solid #E4DDCC" }}>
            <div style={{ display: "flex", gap: "8px" }}>
              <div className="stp done">
                <span className="c">
                  {/* bind: s.mark */}✓
                </span>
                <span className="t">
                  {/* bind: s.label */}What
                </span>
              </div>
              <div className="stp done">
                <span className="c">
                  {/* bind: s.mark */}✓
                </span>
                <span className="t">
                  {/* bind: s.label */}Describe
                </span>
              </div>
              <div className="stp done">
                <span className="c">
                  {/* bind: s.mark */}✓
                </span>
                <span className="t">
                  {/* bind: s.label */}{"Where & when"}
                </span>
              </div>
              <div className="stp cur">
                <span className="c">
                  {/* bind: s.mark */}4
                </span>
                <span className="t">
                  {/* bind: s.label */}Review
                </span>
              </div>
            </div>
            <div className="bar" style={{ marginTop: "20px" }}>
              <i style={{ width: "100%" }} />
            </div>
            <div className="rv" style={{ marginTop: "30px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <h2 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                  Check your report
                </h2>
                <p className="help" style={{ margin: "6px 0 0", fontSize: "14px" }}>
                  You can go back and change anything before submitting.
                </p>
              </div>
              <div style={{ padding: "18px 20px", borderRadius: "18px", background: "#F7F4EC", border: "1px solid #E4DDCC" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontWeight: "800", fontSize: "15px" }}>
                    What you lost
                  </div>
                  <button type="button" className="rvedit" /* onClick -> edit1 */>
                    Edit
                  </button>
                </div>
                <dl style={{ margin: "10px 0 0", display: "grid", gridTemplateColumns: "150px 1fr", gap: "8px 16px", fontSize: "14px" }}>
                  <dt style={{ color: "#56655C" }}>
                    Item name
                  </dt>
                  <dd style={{ margin: "0", fontWeight: "700" }}>
                    Brown leather wallet
                  </dd>
                  <dt style={{ color: "#56655C" }}>
                    Item category
                  </dt>
                  <dd style={{ margin: "0", fontWeight: "700" }}>
                    {/* bind: catShow */}National ID Card
                  </dd>
                </dl>
              </div>
              <div style={{ padding: "18px 20px", borderRadius: "18px", background: "#F7F4EC", border: "1px solid #E4DDCC" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontWeight: "800", fontSize: "15px" }}>
                    Identifying details
                  </div>
                  <button type="button" className="rvedit" /* onClick -> edit2 */>
                    Edit
                  </button>
                </div>
                <dl style={{ margin: "10px 0 0", display: "grid", gridTemplateColumns: "150px 1fr", gap: "8px 16px", fontSize: "14px" }}>
                  <dt style={{ color: "#56655C" }}>
                    Classification
                  </dt>
                  <dd style={{ margin: "0", fontWeight: "700" }}>
                    National ID number
                  </dd>
                  <dt style={{ color: "#56655C" }}>
                    Identifying number
                  </dt>
                  <dd style={{ margin: "0", fontWeight: "700" }}>
                    Saved privately (never shown)
                  </dd>
                  <dt style={{ color: "#56655C" }}>
                    Brand, model, colour
                  </dt>
                  <dd style={{ margin: "0", fontWeight: "700" }}>
                    Not provided
                  </dd>
                  <dt style={{ color: "#56655C" }}>
                    Distinctive marks
                  </dt>
                  <dd style={{ margin: "0", fontWeight: "700" }}>
                    A lion sticker on the front pocket
                  </dd>
                </dl>
              </div>
              <div style={{ padding: "18px 20px", borderRadius: "18px", background: "#F7F4EC", border: "1px solid #E4DDCC" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontWeight: "800", fontSize: "15px" }}>
                    Where you lost it
                  </div>
                  <button type="button" className="rvedit" /* onClick -> edit3 */>
                    Edit
                  </button>
                </div>
                <dl style={{ margin: "10px 0 0", display: "grid", gridTemplateColumns: "150px 1fr", gap: "8px 16px", fontSize: "14px" }}>
                  <dt style={{ color: "#56655C" }}>
                    Place
                  </dt>
                  <dd style={{ margin: "0", fontWeight: "700" }}>
                    Westlands, near Sarit Centre · Westlands · Nairobi City
                  </dd>
                </dl>
              </div>
              <div style={{ padding: "18px 20px", borderRadius: "18px", background: "#F7F4EC", border: "1px solid #E4DDCC" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontWeight: "800", fontSize: "15px" }}>
                    When you lost it
                  </div>
                  <button type="button" className="rvedit" /* onClick -> edit3 */>
                    Edit
                  </button>
                </div>
                <dl style={{ margin: "10px 0 0", display: "grid", gridTemplateColumns: "150px 1fr", gap: "8px 16px", fontSize: "14px" }}>
                  <dt style={{ color: "#56655C" }}>
                    Time window
                  </dt>
                  <dd style={{ margin: "0", fontWeight: "700" }}>
                    28 Nov 2026, 2:00 pm until not sure
                  </dd>
                </dl>
              </div>
              <p style={{ margin: "0", fontSize: "13.5px", color: "#56655C", lineHeight: "1.55" }}>
                Your report is linked to your signed-in account. We never ask for contact details here, and you'll get an email as soon as something looks like a match.
              </p>
            </div>
            <div style={{ marginTop: "30px", paddingTop: "22px", borderTop: "1px solid #EFE9DB", display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              <button className="btn btn-g" /* onClick -> back */>
                Back
              </button>
              <span />
              <button className="btn btn-p" /* onClick -> next */>
                {/* bind: nextLabel */}Submit lost report
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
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
