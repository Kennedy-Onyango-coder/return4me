// GENERATED from mockup-source/Support.dc.html, state "help". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function SupportHelpReference() {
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
      <div className="wrap" style={{ maxWidth: "1180px", paddingTop: "24px", display: "flex", flexDirection: "column", gap: "22px" }}>
        <div className="vtabs" role="tablist" aria-label="Screens">
          <span className="vl">
            SCREEN
          </span>
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Help centre
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Privacy policy
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Terms of use
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Activating
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Activated
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Link expired
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Agent activated
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}404
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Something broke
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Offline
          </button>
        </div>
        <div style={{ textAlign: "center" }}>
          <div className="eyebrow">
            Help
          </div>
          <h1 className="d" style={{ margin: "6px 0 0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
            How can we help?
          </h1>
          <p style={{ margin: "6px auto 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "600px" }}>
            Quick answers first. If you are stuck, contact us.
          </p>
        </div>
        <div style={{ position: "relative", maxWidth: "560px", margin: "0 auto", width: "100%" }}>
          <span style={{ position: "absolute", left: "16px", top: "16px", color: "#6B786F" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </span>
          <input className="in" style={{ paddingLeft: "46px", minHeight: "52px" }} placeholder="Search help" />
        </div>
        <div style={{ display: "flex", gap: "18px", flexWrap: "wrap" }}>
          <div className="card" style={{ flex: "1 1 440px" }}>
            <h2 className="d" style={{ margin: "0 0 6px", fontSize: "24px" }}>
              Reporting
            </h2>
            <details open style={{ borderTop: "1px solid #EFE9DB", padding: "14px 4px" }}>
              <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "16px", minHeight: "32px", listStyle: "none", display: "flex", justifyContent: "space-between", gap: "12px" }}>
                I found something. What happens next?
                <span style={{ color: "#EA7A1C" }}>
                  +
                </span>
              </summary>
              <p style={{ margin: "8px 0 0", color: "#3D4D44", lineHeight: "1.65", maxWidth: "680px" }}>
                You take a photo, tell us where you found it and we match you to the nearest approved agent. You drop it off with your code and get an M-Pesa reward when the owner collects it.
              </p>
            </details>
            <details style={{ borderTop: "1px solid #EFE9DB", padding: "14px 4px" }}>
              <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "16px", minHeight: "32px", listStyle: "none", display: "flex", justifyContent: "space-between", gap: "12px" }}>
                Do I need an account to report a found item?
                <span style={{ color: "#EA7A1C" }}>
                  +
                </span>
              </summary>
              <p style={{ margin: "8px 0 0", color: "#3D4D44", lineHeight: "1.65", maxWidth: "680px" }}>
                No. You get a private link to follow your report.
              </p>
            </details>
          </div>
          <div className="card" style={{ flex: "1 1 440px" }}>
            <h2 className="d" style={{ margin: "0 0 6px", fontSize: "24px" }}>
              Claiming
            </h2>
            <details open style={{ borderTop: "1px solid #EFE9DB", padding: "14px 4px" }}>
              <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "16px", minHeight: "32px", listStyle: "none", display: "flex", justifyContent: "space-between", gap: "12px" }}>
                How do I claim an item?
                <span style={{ color: "#EA7A1C" }}>
                  +
                </span>
              </summary>
              <p style={{ margin: "8px 0 0", color: "#3D4D44", lineHeight: "1.65", maxWidth: "680px" }}>
                Open the item, answer the private questions and pay the claim fee by M-Pesa. You get a pickup code.
              </p>
            </details>
            <details style={{ borderTop: "1px solid #EFE9DB", padding: "14px 4px" }}>
              <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "16px", minHeight: "32px", listStyle: "none", display: "flex", justifyContent: "space-between", gap: "12px" }}>
                Why do you ask for a fee?
                <span style={{ color: "#EA7A1C" }}>
                  +
                </span>
              </summary>
              <p style={{ margin: "8px 0 0", color: "#3D4D44", lineHeight: "1.65", maxWidth: "680px" }}>
                The fee covers agents who keep items safe and the reward for the finder.
              </p>
            </details>
          </div>
          <div className="card" style={{ flex: "1 1 440px" }}>
            <h2 className="d" style={{ margin: "0 0 6px", fontSize: "24px" }}>
              {"Privacy & safety"}
            </h2>
            <details open style={{ borderTop: "1px solid #EFE9DB", padding: "14px 4px" }}>
              <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "16px", minHeight: "32px", listStyle: "none", display: "flex", justifyContent: "space-between", gap: "12px" }}>
                Why can I not see photos of documents?
                <span style={{ color: "#EA7A1C" }}>
                  +
                </span>
              </summary>
              <p style={{ margin: "8px 0 0", color: "#3D4D44", lineHeight: "1.65", maxWidth: "680px" }}>
                Documents never show a picture. We show masked clues so only the real owner can recognise them.
              </p>
            </details>
          </div>
        </div>
        <h2 className="d" style={{ margin: "10px 0 0", fontSize: "28px", textAlign: "center" }}>
          Still stuck?
        </h2>
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
          <div className="card" style={{ flex: "1 1 220px" }}>
            <b>
              Email
            </b>
            <div className="help" style={{ marginTop: "4px" }}>
              Reply within one working day
            </div>
            <a href="#" style={{ fontWeight: "700", display: "inline-block", marginTop: "10px" }}>
              support@return4me.co.ke
            </a>
          </div>
          <div className="card" style={{ flex: "1 1 220px" }}>
            <b>
              Phone
            </b>
            <div className="help" style={{ marginTop: "4px" }}>
              Mon to Fri, 8am to 5pm
            </div>
            <a href="#" style={{ fontWeight: "700", display: "inline-block", marginTop: "10px" }}>
              +254 700 000 000
            </a>
          </div>
          <div className="card" style={{ flex: "1 1 220px" }}>
            <b>
              Agent support
            </b>
            <div className="help" style={{ marginTop: "4px" }}>
              For approved agents only
            </div>
            <a href="#" style={{ fontWeight: "700", display: "inline-block", marginTop: "10px" }}>
              Open from your portal
            </a>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
