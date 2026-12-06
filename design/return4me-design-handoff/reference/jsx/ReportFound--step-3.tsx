// GENERATED from mockup-source/ReportFound.dc.html, state "step-3". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportFoundStep3Reference() {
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
            <a href="/report-lost">
              I Lost Something
            </a>
            <a href="/found" className="on">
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
      <div className="wrap" style={{ paddingTop: "52px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "14px" }}>
        <div className="eyebrow">
          I found something
        </div>
        <h1 className="d" style={{ margin: "0", fontSize: "56px", lineHeight: "1", fontWeight: "800", color: "#0B3B26" }}>
          Report a found item
        </h1>
        <p style={{ margin: "0", maxWidth: "620px", fontSize: "17px", lineHeight: "1.6", color: "#3D4D44" }}>
          Your honesty reunites people with their things. Handover happens safely through approved agents, and you receive an M-Pesa reward.
        </p>
      </div>
      <div className="wrap" style={{ maxWidth: "900px", marginTop: "36px" }}>
        <div style={{ padding: "32px", borderRadius: "28px", background: "#fff", border: "1px solid #E4DDCC", boxShadow: "0 30px 60px -44px rgba(11,59,38,.5)" }}>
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
                {/* bind: s.label */}Identify
              </span>
            </div>
            <div className="stp cur">
              <span className="c">
                {/* bind: s.mark */}3
              </span>
              <span className="t">
                {/* bind: s.label */}Where
              </span>
            </div>
            <div className="stp">
              <span className="c">
                {/* bind: s.mark */}4
              </span>
              <span className="t">
                {/* bind: s.label */}Contact
              </span>
            </div>
            <div className="stp">
              <span className="c">
                {/* bind: s.mark */}5
              </span>
              <span className="t">
                {/* bind: s.label */}{"Review & submit"}
              </span>
            </div>
          </div>
          <div className="bar" style={{ marginTop: "20px" }}>
            <i style={{ width: "50%" }} />
          </div>
          <div className="rv" style={{ marginTop: "30px", display: "flex", flexDirection: "column", gap: "20px" }}>
            <div>
              <h2 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                Where did you find it, and where will you drop it?
              </h2>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
              <div className="fld">
                <label className="lbl" htmlFor="w1">
                  County
                </label>
                <select id="w1" className="in">
                  <option>
                    Nairobi City
                  </option>
                  <option>
                    Kiambu
                  </option>
                  <option>
                    Mombasa
                  </option>
                </select>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="w2">
                  Sub-county
                </label>
                <select id="w2" className="in">
                  <option>
                    Westlands
                  </option>
                  <option>
                    Starehe
                  </option>
                  <option>
                    Kamukunji
                  </option>
                </select>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="w3">
                  Area or exact spot
                </label>
                <input id="w3" className="in" defaultValue="Westgate Mall Reception" />
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="w4">
                  Date found
                </label>
                <input id="w4" className="in" type="date" />
              </div>
            </div>
            <div className="fld">
              <span className="lbl">
                Choose a drop-off agent near you
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <button className="agentopt on" /* onClick -> a.pick */>
                  <span className="radio" />
                  <span style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#0B3B26", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800", flex: "none" }}>
                    {/* bind: a.ini */}FJ
                  </span>
                  <span style={{ flex: "1", minWidth: "0" }}>
                    <span style={{ display: "block", fontWeight: "800", fontSize: "15px" }}>
                      {/* bind: a.name */}Furusato Japanese Restaurant
                    </span>
                    <span style={{ display: "block", fontSize: "13px", color: "#56655C" }}>
                      {/* bind: a.area */}Off General Mathenge Roundabout · Westlands
                    </span>
                  </span>
                  <span className="pill" style={{ fontSize: "12px", fontWeight: "700", color: "#0B3B26", background: "#fff", border: "1px solid #CFE0D5", padding: "5px 10px", borderRadius: "999px" }}>
                    Verified
                  </span>
                </button>
                <button className="agentopt" /* onClick -> a.pick */>
                  <span className="radio" />
                  <span style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#B65410", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800", flex: "none" }}>
                    {/* bind: a.ini */}MI
                  </span>
                  <span style={{ flex: "1", minWidth: "0" }}>
                    <span style={{ display: "block", fontWeight: "800", fontSize: "15px" }}>
                      {/* bind: a.name */}Mustafa innerwears
                    </span>
                    <span style={{ display: "block", fontSize: "13px", color: "#56655C" }}>
                      {/* bind: a.area */}Eastleigh Section 1 · Kamukunji
                    </span>
                  </span>
                  <span className="pill" style={{ fontSize: "12px", fontWeight: "700", color: "#0B3B26", background: "#fff", border: "1px solid #CFE0D5", padding: "5px 10px", borderRadius: "999px" }}>
                    Verified
                  </span>
                </button>
              </div>
            </div>
          </div>
          <div style={{ marginTop: "30px", paddingTop: "22px", borderTop: "1px solid #EFE9DB", display: "flex", justifyContent: "space-between", gap: "12px" }}>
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
      </div>
    </div>
    </>
  );
}
