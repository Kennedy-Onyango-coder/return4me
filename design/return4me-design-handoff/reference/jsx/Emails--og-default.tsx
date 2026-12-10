// GENERATED from mockup-source/Emails.dc.html, state "og-default". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function EmailsOgDefaultReference() {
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
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Sign-in code
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Activate account
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Possible match
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Claim code
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pickup code
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Payment received
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Item handed over
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Finder: item collected
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Agent: payment confirmed
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Phone change
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Email change
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Data deletion
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin alert
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Link preview · item
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Link preview · document
          </button>
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Link preview · default
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", alignItems: "center" }}>
          <div style={{ width: "100%", maxWidth: "720px", aspectRatio: "1200/630", position: "relative", borderRadius: "14px", overflow: "hidden", boxShadow: "0 30px 60px -40px rgba(11,59,38,.6)", border: "1px solid #E4DDCC" }}>
            <div style={{ position: "absolute", left: "0", top: "0", transform: "scale(.6)", transformOrigin: "0 0" }}>
              <div style={{ width: "1200px", height: "630px", background: "#0B3B26", color: "#fff", position: "relative", overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", backgroundImage: "repeating-linear-gradient(135deg,rgba(255,255,255,.03) 0 2px,transparent 2px 18px)" }}>
                <span style={{ alignSelf: "flex-start", background: "#fff", borderRadius: "16px", padding: "12px 18px" }}>
                  <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: "52px" }} />
                </span>
                <div>
                  <div className="d" style={{ fontSize: "84px", fontWeight: "800", lineHeight: ".98", maxWidth: "900px" }}>
                    {"Lost it? Found it? "}
                    <span style={{ color: "#EA7A1C" }}>
                      Return4me.
                    </span>
                  </div>
                  <div style={{ fontSize: "30px", color: "#CFE3D6", marginTop: "18px" }}>
                    Kenya's safe way to get lost things back to their owners.
                  </div>
                </div>
                <div className="m" style={{ fontSize: "26px", color: "#F5A25C" }}>
                  return4me.co.ke
                </div>
              </div>
            </div>
          </div>
          <div className="help">
            1200 × 630. Shown when someone shares the link on WhatsApp, Facebook, X or Telegram.
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
