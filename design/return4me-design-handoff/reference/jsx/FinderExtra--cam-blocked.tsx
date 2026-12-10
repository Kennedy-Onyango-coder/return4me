// GENERATED from mockup-source/FinderExtra.dc.html, state "cam-blocked". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function FinderExtraCamBlockedReference() {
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
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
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
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Camera · blocked
          </button>
        </div>
        <div style={{ textAlign: "center" }}>
          <div className="eyebrow">
            I found something
          </div>
          <h1 className="d" style={{ margin: "6px 0 0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
            Take a photo
          </h1>
          <p style={{ margin: "6px auto 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "600px" }}>
            We cannot use your camera, but you can still report this.
          </p>
        </div>
        <div style={{ margin: "0 auto", width: "360px", maxWidth: "100%", borderRadius: "36px", background: "#0B1511", padding: "12px", boxShadow: "0 40px 80px -40px rgba(11,59,38,.7)" }}>
          <div style={{ borderRadius: "26px", overflow: "hidden", background: "#10201A", height: "640px", position: "relative", display: "flex", flexDirection: "column", color: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 18px" }}>
              <b>
                Camera blocked
              </b>
              <button style={{ width: "44px", height: "44px", borderRadius: "50%", border: "0", background: "rgba(255,255,255,.12)", color: "#fff", fontSize: "18px", cursor: "pointer" }} aria-label="Close">
                ×
              </button>
            </div>
            <div style={{ flex: "1", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ textAlign: "center", padding: "0 28px" }}>
                <span style={{ width: "68px", height: "68px", borderRadius: "50%", background: "rgba(255,95,80,.15)", display: "inline-grid", placeItems: "center", color: "#FFB4A8" }}>
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </span>
                <h2 className="d" style={{ margin: "14px 0 6px", fontSize: "24px" }}>
                  Camera is blocked
                </h2>
                <p style={{ margin: "0", color: "#CFE3D6", fontSize: "14px", lineHeight: "1.55" }}>
                  Allow the camera for this site in your browser settings, then try again. Or upload a photo from your phone.
                </p>
              </div>
            </div>
            <div style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "10px", alignItems: "center" }}>
              <button className="btn btn-o" style={{ width: "100%" }}>
                Upload a photo
              </button>
              <button className="btn btn-l" style={{ width: "100%" }}>
                Try the camera again
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
