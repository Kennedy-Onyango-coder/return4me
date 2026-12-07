// GENERATED from mockup-source/ReportFound.dc.html, state "step-5". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportFoundStep5Reference() {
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
            <div className="stp done">
              <span className="c">
                {/* bind: s.mark */}✓
              </span>
              <span className="t">
                {/* bind: s.label */}Where
              </span>
            </div>
            <div className="stp done">
              <span className="c">
                {/* bind: s.mark */}✓
              </span>
              <span className="t">
                {/* bind: s.label */}Contact
              </span>
            </div>
            <div className="stp cur">
              <span className="c">
                {/* bind: s.mark */}5
              </span>
              <span className="t">
                {/* bind: s.label */}{"Review & submit"}
              </span>
            </div>
          </div>
          <div className="bar" style={{ marginTop: "20px" }}>
            <i style={{ width: "100%" }} />
          </div>
          <div className="rv" style={{ marginTop: "30px", display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <h2 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                Review and submit
              </h2>
              <p className="help" style={{ margin: "6px 0 0", fontSize: "14px" }}>
                You can go back and change anything before submitting.
              </p>
            </div>
            <div style={{ padding: "18px 20px", borderRadius: "18px", background: "#F7F4EC", border: "1px solid #E4DDCC" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: "800", fontSize: "15px" }}>
                  What you found
                </div>
                <button type="button" className="rvedit" /* onClick -> edit1 */>
                  Edit
                </button>
              </div>
              <dl style={{ margin: "10px 0 0", display: "grid", gridTemplateColumns: "minmax(96px, 160px) minmax(0, 1fr)", overflowWrap: "anywhere", gap: "8px 16px", fontSize: "14px" }}>
                <dt style={{ color: "#56655C" }}>
                  Photo
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  Attached
                </dd>
                <dt style={{ color: "#56655C" }}>
                  Item type
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: catShow */}Other · Non-document
                </dd>
              </dl>
            </div>
            <div style={{ padding: "18px 20px", borderRadius: "18px", background: "#F7F4EC", border: "1px solid #E4DDCC" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: "800", fontSize: "15px" }}>
                  Identify
                </div>
                <button type="button" className="rvedit" /* onClick -> edit2 */>
                  Edit
                </button>
              </div>
              <dl style={{ margin: "10px 0 0", display: "grid", gridTemplateColumns: "minmax(96px, 160px) minmax(0, 1fr)", overflowWrap: "anywhere", gap: "8px 16px", fontSize: "14px" }}>
                <dt style={{ color: "#56655C" }}>
                  Item name
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  Paper Punch
                </dd>
                <dt style={{ color: "#56655C" }}>
                  Description
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  Not provided
                </dd>
                <dt style={{ color: "#56655C" }}>
                  Brand · Model · Colour
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  Kangaroo · 520 · Blue
                </dd>
              </dl>
            </div>
            <div style={{ padding: "18px 20px", borderRadius: "18px", background: "#F7F4EC", border: "1px solid #E4DDCC" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: "800", fontSize: "15px" }}>
                  Where
                </div>
                <button type="button" className="rvedit" /* onClick -> edit3 */>
                  Edit
                </button>
              </div>
              <dl style={{ margin: "10px 0 0", display: "grid", gridTemplateColumns: "minmax(96px, 160px) minmax(0, 1fr)", overflowWrap: "anywhere", gap: "8px 16px", fontSize: "14px" }}>
                <dt style={{ color: "#56655C" }}>
                  Place
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  Westgate Mall Reception · Westlands · Nairobi City
                </dd>
                <dt style={{ color: "#56655C" }}>
                  Date found
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  1 Dec 2026
                </dd>
                <dt style={{ color: "#56655C" }}>
                  Coordinates shared
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  No
                </dd>
              </dl>
            </div>
            <div style={{ padding: "18px 20px", borderRadius: "18px", background: "#F7F4EC", border: "1px solid #E4DDCC" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: "800", fontSize: "15px" }}>
                  Contact
                </div>
                <button type="button" className="rvedit" /* onClick -> edit4 */>
                  Edit
                </button>
              </div>
              <dl style={{ margin: "10px 0 0", display: "grid", gridTemplateColumns: "minmax(96px, 160px) minmax(0, 1fr)", overflowWrap: "anywhere", gap: "8px 16px", fontSize: "14px" }}>
                <dt style={{ color: "#56655C" }}>
                  M-Pesa phone
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  0712 ••• 345
                </dd>
                <dt style={{ color: "#56655C" }}>
                  Email
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  j••••@gmail.com
                </dd>
              </dl>
            </div>
            <div style={{ padding: "16px 18px", borderRadius: "16px", background: "#F1ECDF", fontSize: "12.5px", color: "#3D4D44", lineHeight: "1.6" }}>
              {"By submitting this report, you confirm that the details are true and that you found this item. "}
              <span style={{ display: "block", marginTop: "8px", fontWeight: "700", color: "#145236" }}>
                Finder Privacy Notice · How we use your information · Public Listing and Image Disclosure Notice
              </span>
            </div>
          </div>
          <div style={{ marginTop: "30px", paddingTop: "22px", borderTop: "1px solid #EFE9DB", display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
            <button className="btn btn-g" /* onClick -> back */>
              Back
            </button>
            <span />
            <button className="btn btn-p" /* onClick -> next */>
              {/* bind: nextLabel */}Submit found report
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
