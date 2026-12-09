// GENERATED from mockup-source/FinderExtra.dc.html, state "track-done". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function FinderExtraTrackDoneReference() {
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
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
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
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Camera · blocked
          </button>
        </div>
        <div style={{ textAlign: "center" }}>
          <div className="eyebrow">
            Your report
          </div>
          <h1 className="d" style={{ margin: "6px 0 0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
            Paper Punch
          </h1>
          <p style={{ margin: "6px auto 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "600px" }}>
            Reference R4M-717HER. Only you can see this page.
          </p>
        </div>
        <div className="card" style={{ maxWidth: "640px", margin: "0 auto", width: "100%" }}>
          <div className="bn n-ok" style={{ marginBottom: "16px" }}>
            <b>
              Thank you.
            </b>
            {" Your KES 100 reward was sent by M-Pesa."}
          </div>
          <div style={{ position: "relative", display: "flex", gap: "16px", paddingBottom: "22px" }}>
            <span style={{ position: "absolute", left: "15px", top: "34px", bottom: "-6px", width: "2px", background: "#0B3B26" }} />
            <span className="" style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0B3B26", color: "#fff", display: "grid", placeItems: "center", fontWeight: "800", flex: "none", zIndex: "1" }}>
              ✓
            </span>
            <div>
              <b style={{ color: "#0F2419" }}>
                Report received
              </b>
              <div className="help" style={{ fontSize: "13.5px" }}>
                Your report is in · 6 Dec, 10:30
              </div>
            </div>
          </div>
          <div style={{ position: "relative", display: "flex", gap: "16px", paddingBottom: "22px" }}>
            <span style={{ position: "absolute", left: "15px", top: "34px", bottom: "-6px", width: "2px", background: "#0B3B26" }} />
            <span className="" style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0B3B26", color: "#fff", display: "grid", placeItems: "center", fontWeight: "800", flex: "none", zIndex: "1" }}>
              ✓
            </span>
            <div>
              <b style={{ color: "#0F2419" }}>
                Agent assigned
              </b>
              <div className="help" style={{ fontSize: "13.5px" }}>
                Furusato Japanese Restaurant, Westlands · 6 Dec, 10:30
              </div>
            </div>
          </div>
          <div style={{ position: "relative", display: "flex", gap: "16px", paddingBottom: "22px" }}>
            <span style={{ position: "absolute", left: "15px", top: "34px", bottom: "-6px", width: "2px", background: "#0B3B26" }} />
            <span className="" style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0B3B26", color: "#fff", display: "grid", placeItems: "center", fontWeight: "800", flex: "none", zIndex: "1" }}>
              ✓
            </span>
            <div>
              <b style={{ color: "#0F2419" }}>
                Dropped off
              </b>
              <div className="help" style={{ fontSize: "13.5px" }}>
                The agent confirmed the item with your code · 6 Dec, 14:10
              </div>
            </div>
          </div>
          <div style={{ position: "relative", display: "flex", gap: "16px", paddingBottom: "22px" }}>
            <span style={{ position: "absolute", left: "15px", top: "34px", bottom: "-6px", width: "2px", background: "#0B3B26" }} />
            <span className="" style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0B3B26", color: "#fff", display: "grid", placeItems: "center", fontWeight: "800", flex: "none", zIndex: "1" }}>
              ✓
            </span>
            <div>
              <b style={{ color: "#0F2419" }}>
                Owner verified
              </b>
              <div className="help" style={{ fontSize: "13.5px" }}>
                Someone proved the item is theirs
              </div>
            </div>
          </div>
          <div style={{ position: "relative", display: "flex", gap: "16px", paddingBottom: "22px" }}>
            <span style={{ position: "absolute", left: "15px", top: "34px", bottom: "-6px", width: "2px", background: "#0B3B26" }} />
            <span className="" style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0B3B26", color: "#fff", display: "grid", placeItems: "center", fontWeight: "800", flex: "none", zIndex: "1" }}>
              ✓
            </span>
            <div>
              <b style={{ color: "#0F2419" }}>
                Item collected
              </b>
              <div className="help" style={{ fontSize: "13.5px" }}>
                The owner collected it
              </div>
            </div>
          </div>
          <div style={{ position: "relative", display: "flex", gap: "16px", paddingBottom: "22px" }}>
            <span className="" style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0B3B26", color: "#fff", display: "grid", placeItems: "center", fontWeight: "800", flex: "none", zIndex: "1" }}>
              ✓
            </span>
            <div>
              <b style={{ color: "#0F2419" }}>
                Reward paid
              </b>
              <div className="help" style={{ fontSize: "13.5px" }}>
                M-Pesa reward sent to 0712 ••• 345
              </div>
            </div>
          </div>
          <div className="bn n-neu" style={{ marginTop: "6px" }}>
            Bookmark this page. If you lose the link, we cannot show it again for your privacy.
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
