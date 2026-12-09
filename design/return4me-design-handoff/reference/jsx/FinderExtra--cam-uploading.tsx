// GENERATED from mockup-source/FinderExtra.dc.html, state "cam-uploading". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function FinderExtraCamUploadingReference() {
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
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Camera · uploading
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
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
            Uploading your photo.
          </p>
        </div>
        <div style={{ margin: "0 auto", width: "360px", maxWidth: "100%", borderRadius: "36px", background: "#0B1511", padding: "12px", boxShadow: "0 40px 80px -40px rgba(11,59,38,.7)" }}>
          <div style={{ borderRadius: "26px", overflow: "hidden", background: "#10201A", height: "640px", position: "relative", display: "flex", flexDirection: "column", color: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 18px" }}>
              <b>
                Uploading
              </b>
              <button style={{ width: "44px", height: "44px", borderRadius: "50%", border: "0", background: "rgba(255,255,255,.12)", color: "#fff", fontSize: "18px", cursor: "pointer" }} aria-label="Close">
                ×
              </button>
            </div>
            <div style={{ flex: "1", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ position: "absolute", inset: "18px", border: "2px dashed rgba(255,255,255,.55)", borderRadius: "20px" }} />
              <div style={{ position: "absolute", inset: "0", background: "radial-gradient(90% 70% at 50% 40%,#2B4A3C,#10201A)" }} />
              <svg viewBox="0 0 200 140" width="60%" style={{ position: "relative" }}>
                <rect x="80" y="18" width="40" height="102" rx="14" fill="#E7E1D2" transform="rotate(-14 100 70)" />
                <circle cx="96" cy="38" r="5" fill="#C9372C" />
              </svg>
              <div style={{ position: "absolute", inset: "0", background: "rgba(7,33,21,.6)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px" }}>
                <span className="spin" style={{ width: "48px", height: "48px", borderRadius: "50%", border: "4px solid rgba(255,255,255,.25)", borderTopColor: "#EA7A1C" }} />
                <b>
                  Checking your photo…
                </b>
                <div style={{ width: "180px", height: "6px", borderRadius: "6px", background: "rgba(255,255,255,.2)", overflow: "hidden" }}>
                  <div style={{ width: "62%", height: "100%", background: "#EA7A1C" }} />
                </div>
              </div>
            </div>
            <div style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "10px", alignItems: "center" }}>
              <span style={{ fontSize: "12.5px", color: "#CFE3D6" }}>
                This takes a few seconds. Do not close this screen.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
