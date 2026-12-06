// GENERATED from mockup-source/ReportLost.dc.html, state "step-2". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportLostStep2Reference() {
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
              <div className="stp cur">
                <span className="c">
                  {/* bind: s.mark */}2
                </span>
                <span className="t">
                  {/* bind: s.label */}Describe
                </span>
              </div>
              <div className="stp">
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
              <i style={{ width: "33.33333333333333%" }} />
            </div>
            <div className="rv" style={{ marginTop: "30px", display: "flex", flexDirection: "column", gap: "20px" }}>
              <div>
                <h2 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                  Describe the item
                </h2>
                <p className="help" style={{ margin: "6px 0 0", fontSize: "14px" }}>
                  Everything here is optional. The more detail you give, the easier it is to tell your item apart from similar ones.
                </p>
              </div>
              <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#E3EFE6", display: "flex", gap: "10px", fontSize: "13.5px", color: "#0B3B26", fontWeight: "600" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ flex: "none" }}>
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                Private to you, the holding agent and Return4me reviewers.
              </div>
              <fieldset style={{ margin: "0", padding: "18px 18px 20px", border: "1px solid #E4DDCC", borderRadius: "18px", display: "flex", flexDirection: "column", gap: "14px" }}>
                <legend className="lbl" style={{ padding: "0 6px", fontSize: "15px" }}>
                  Identifying number (optional)
                </legend>
                <p className="help" style={{ margin: "0", fontSize: "13.5px" }}>
                  If your item has a number on it, we can match it exactly.
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
                  <div className="fld">
                    <label className="lbl" htmlFor="k1">
                      What kind of number is it?
                    </label>
                    <select id="k1" className="in">
                      <option>
                        Not sure / prefer not to say
                      </option>
                      <option>
                        National ID number
                      </option>
                      <option>
                        Passport number
                      </option>
                      <option>
                        Driving licence number
                      </option>
                      <option>
                        Student ID number
                      </option>
                      <option>
                        KRA / SHA / NSSF number
                      </option>
                      <option>
                        Card number
                      </option>
                      <option>
                        Vehicle logbook number
                      </option>
                      <option>
                        Number plate
                      </option>
                      <option>
                        IMEI (phone)
                      </option>
                      <option>
                        Serial number
                      </option>
                    </select>
                  </div>
                  <div className="fld">
                    <label className="lbl" htmlFor="k2">
                      The number
                    </label>
                    <input id="k2" className="in m" placeholder="e.g. 12345678" />
                    <span className="help">
                      Stored only as a one-way fingerprint. It is never shown back to you, to a finder, or to an agent.
                    </span>
                  </div>
                </div>
              </fieldset>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
                <div className="fld">
                  <label className="lbl" htmlFor="d1">
                    Brand (optional)
                  </label>
                  <input id="d1" className="in" placeholder="e.g. Samsung" />
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="d2">
                    Model (optional)
                  </label>
                  <input id="d2" className="in" placeholder="e.g. Galaxy A54" />
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="d3">
                    Colour (optional)
                  </label>
                  <input id="d3" className="in" placeholder="e.g. Black" />
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="d4">
                    Material (optional)
                  </label>
                  <input id="d4" className="in" placeholder="e.g. Leather" />
                </div>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="d5">
                  Description (optional)
                </label>
                <textarea id="d5" className="in" rows="3" style={{ padding: "12px 14px", minHeight: "96px", resize: "vertical" }} placeholder="e.g. Brown leather wallet, worn on one corner, contains a bank card" />
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="d6">
                  Distinctive marks (optional)
                </label>
                <input id="d6" className="in" placeholder="e.g. A lion sticker on the front pocket" />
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
