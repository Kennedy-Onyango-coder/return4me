// GENERATED from mockup-source/ReportLost.dc.html, state "step-3". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportLostStep3Reference() {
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
              <div className="stp cur">
                <span className="c">
                  {/* bind: s.mark */}3
                </span>
                <span className="t">
                  {/* bind: s.label */}{"Where & when"}
                </span>
              </div>
              <div className="stp">
                <span className="c">
                  {/* bind: s.mark */}4
                </span>
                <span className="t">
                  {/* bind: s.label */}Review
                </span>
              </div>
            </div>
            <div className="bar" style={{ marginTop: "20px" }}>
              <i style={{ width: "66.66666666666666%" }} />
            </div>
            <div className="rv" style={{ marginTop: "30px", display: "flex", flexDirection: "column", gap: "20px" }}>
              <div>
                <h2 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                  Where and when did you lose it?
                </h2>
                <p className="help" style={{ margin: "6px 0 0", fontSize: "14px" }}>
                  A rough answer is fine. This is used to compare your report with items found in the same area and around the same time.
                </p>
              </div>
              <div style={{ padding: "18px", borderRadius: "18px", border: "1px solid #E4DDCC", display: "flex", gap: "14px", alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#E3EFE6", color: "#0B3B26", display: "grid", placeItems: "center", flex: "none" }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                </span>
                <div style={{ flex: "1", minWidth: "220px" }}>
                  <div style={{ fontWeight: "800" }}>
                    Use my current location
                  </div>
                  <div className="help" style={{ fontSize: "13.5px" }}>
                    Optional. Your browser asks permission only when you press this. It fills in the county and area for you.
                  </div>
                </div>
                <button type="button" className="btn btn-g" style={{ minHeight: "44px" }}>
                  Use my location
                </button>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", color: "#6B786F", fontSize: "12px", fontWeight: "800", letterSpacing: ".14em" }}>
                <span style={{ flex: "1", height: "1px", background: "#E4DDCC" }} />
                OR ENTER MANUALLY
                <span style={{ flex: "1", height: "1px", background: "#E4DDCC" }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
                <div className="fld">
                  <label className="lbl" htmlFor="w1">
                    {"County "}
                    <span style={{ color: "#B42318" }}>
                      *
                    </span>
                  </label>
                  <select id="w1" className="in">
                    <option>
                      Nairobi City
                    </option>
                    <option>
                      Kiambu
                    </option>
                    <option>
                      Machakos
                    </option>
                    <option>
                      Kajiado
                    </option>
                    <option>
                      Mombasa
                    </option>
                    <option>
                      Kisumu
                    </option>
                    <option>
                      Nakuru
                    </option>
                  </select>
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="w2">
                    {"Sub-county "}
                    <span style={{ color: "#B42318" }}>
                      *
                    </span>
                  </label>
                  <select id="w2" className="in">
                    <option>
                      Starehe
                    </option>
                    <option>
                      Westlands
                    </option>
                    <option>
                      Kamukunji
                    </option>
                    <option>
                      Roysambu
                    </option>
                    <option>
                      Lang'ata
                    </option>
                  </select>
                </div>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="w3">
                  {"Area or neighbourhood "}
                  <span style={{ color: "#B42318" }}>
                    *
                  </span>
                </label>
                <input id="w3" className="in" placeholder="e.g. Westlands, near Sarit Centre" />
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="w5">
                  Public landmark (optional)
                </label>
                <input id="w5" className="in" placeholder="e.g. Sarit Centre main entrance" />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
                <div className="fld">
                  <label className="lbl" htmlFor="w4">
                    {"Lost from "}
                    <span style={{ color: "#B42318" }}>
                      *
                    </span>
                  </label>
                  <input id="w4" className="in" type="datetime-local" defaultValue="2026-11-28T14:00" />
                  <span className="help">
                    The earliest time you could have lost it.
                  </span>
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="w6">
                    Lost until (optional)
                  </label>
                  <input id="w6" className="in" type="datetime-local" />
                  <span className="help">
                    The latest time. Leave empty if you are not sure.
                  </span>
                </div>
              </div>
            </div>
            <div style={{ marginTop: "30px", paddingTop: "22px", borderTop: "1px solid #EFE9DB", display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              <button className="btn btn-g" /* onClick -> back */>
                Back
              </button>
              <span />
              <button className="btn btn-p" /* onClick -> next */>
                {/* bind: nextLabel */}Continue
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
