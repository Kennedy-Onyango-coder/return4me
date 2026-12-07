// GENERATED from mockup-source/ReportFound.dc.html, state "step-2-document". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportFoundStep2DocumentReference() {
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
            <div className="stp cur">
              <span className="c">
                {/* bind: s.mark */}2
              </span>
              <span className="t">
                {/* bind: s.label */}Identify
              </span>
            </div>
            <div className="stp">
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
            <i style={{ width: "25%" }} />
          </div>
          <div className="rv" style={{ marginTop: "30px", display: "flex", flexDirection: "column", gap: "20px" }}>
            <div>
              <h2 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                Help us identify it
              </h2>
              <p className="help" style={{ margin: "6px 0 0", fontSize: "14px" }}>
                Describe what people can see. For documents, the full name and number stay private.
              </p>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="i1">
                {"Item name "}
                <span style={{ color: "#B42318" }}>
                  *
                </span>
              </label>
              <input id="i1" className="in" placeholder="e.g. Paper punch" defaultValue="Paper Punch" />
              <span className="help">
                What you would call it.
              </span>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="i4">
                Item description (optional)
              </label>
              <textarea id="i4" className="in" rows="3" style={{ padding: "12px 14px", minHeight: "90px", resize: "vertical" }} placeholder="Condition, what was with it…" />
            </div>
            <div style={{ padding: "18px", borderRadius: "18px", background: "#F7F4EC", border: "1px solid #E4DDCC", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <div className="eyebrow" style={{ color: "#56655C" }}>
                  {/* bind: detailsTitle */}Document details
                </div>
                <span className="pill" style={{ fontSize: "12px", fontWeight: "700", color: "#0B3B26", background: "#E3EFE6", padding: "5px 10px", borderRadius: "999px" }}>
                  Read from your photo. Check it.
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
                <div className="fld">
                  <label className="lbl" htmlFor="x1">
                    Document type
                  </label>
                  <input id="x1" className="in" placeholder="" defaultValue="National ID Card" />
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="x2">
                    Name on document
                  </label>
                  <input id="x2" className="in" placeholder="" defaultValue="Jane Wanjiru Kamau" />
                  <span className="help">
                    Shown publicly only in masked form, like J•••• W•••• K••••.
                  </span>
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="x3">
                    Document or reference number
                  </label>
                  <input id="x3" className="in m" placeholder="" defaultValue="12345617" />
                  <span className="help">
                    Shown publicly only as the last digits, like ••17.
                  </span>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
                <div className="fld">
                  <label className="lbl" htmlFor="x7">
                    Institution (academic documents)
                  </label>
                  <input id="x7" className="in" placeholder="e.g. University of Nairobi" />
                  <span className="help">
                    Only for a certificate or transcript. Visible to the owner only after verification.
                  </span>
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="x8">
                    Qualification
                  </label>
                  <input id="x8" className="in" placeholder="e.g. BSc Computer Science" />
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="x9">
                    Year of issue
                  </label>
                  <input id="x9" className="in m" placeholder="e.g. 2021" />
                </div>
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
      </div>
    </div>
    </>
  );
}
