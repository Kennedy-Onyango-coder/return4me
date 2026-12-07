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
          Your honesty reunites people with their things. You're matched to a nearby approved agent for a safe handover, and you receive an M-Pesa reward.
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
                Where did you find it?
              </h2>
              <p className="help" style={{ margin: "6px 0 0", fontSize: "14px" }}>
                The county is what your report is compared against. The exact place is your own description of where the item was found.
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
                  Optional. Your browser asks permission only when you press this. It helps match you to a nearby agent hub.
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
                  {"County where you found it "}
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
                    Mombasa
                  </option>
                  <option>
                    Nakuru
                  </option>
                  <option>
                    Kisumu
                  </option>
                </select>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="w2">
                  {"Sub-county where you found it "}
                  <span style={{ color: "#B42318" }}>
                    *
                  </span>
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
                  <option>
                    Roysambu
                  </option>
                </select>
              </div>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="w3">
                {"Where exactly did you find it? "}
                <span style={{ color: "#B42318" }}>
                  *
                </span>
              </label>
              <input id="w3" className="in" placeholder="e.g. Westgate Mall Reception" defaultValue="Westgate Mall Reception" />
              <span className="help">
                Owners and agents search this description.
              </span>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="w4">
                {"Date you found the item "}
                <span style={{ color: "#B42318" }}>
                  *
                </span>
              </label>
              <input id="w4" className="in " type="date" placeholder="" defaultValue="2026-12-01" />
              <span className="help">
                You can pick today or an earlier day.
              </span>
            </div>
            <div style={{ padding: "16px", borderRadius: "14px", background: "#F1ECDF", fontSize: "13.5px", color: "#3D4D44", lineHeight: "1.55" }}>
              After you submit, we match you to the nearest available approved agent. If none is available we say so, and an administrator assigns one.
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
      </div>
    </div>
    </>
  );
}
