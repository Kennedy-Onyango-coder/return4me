// GENERATED from mockup-source/FinderExtra.dc.html, state "track-unavailable". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function FinderExtraTrackUnavailableReference() {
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
      <div className="wrap" style={{ maxWidth: "980px", paddingTop: "24px", display: "flex", flexDirection: "column", gap: "22px" }}>
        <div className="vtabs" role="tablist" aria-label="Screens">
          <span className="vl">
            SCREEN
          </span>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Track · received
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Track · dropped off
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Track · reward paid
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Link revoked
          </button>
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Unavailable
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Camera · permission
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Camera · viewfinder
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Camera · captured
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Camera · uploading
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Camera · blocked
          </button>
        </div>
        <div className="card" style={{ maxWidth: "560px", margin: "40px auto", width: "100%", textAlign: "center", padding: "44px 28px" }}>
          <span style={{ width: "68px", height: "68px", borderRadius: "50%", background: "#FCE9D6", color: "#8A3E0B", display: "inline-grid", placeItems: "center" }}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16h.01" />
            </svg>
          </span>
          <h1 className="d" style={{ margin: "16px 0 6px", fontSize: "32px" }}>
            We cannot show this right now
          </h1>
          <p style={{ margin: "0 auto", color: "#3D4D44", lineHeight: "1.55", maxWidth: "420px" }}>
            Something went wrong on our side, or the link is not complete. Your report is safe. Please try again in a minute.
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginTop: "20px" }}>
            <button className="btn btn-p">
              Try again
            </button>
            <a href="#" className="btn btn-g">
              Contact support
            </a>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
