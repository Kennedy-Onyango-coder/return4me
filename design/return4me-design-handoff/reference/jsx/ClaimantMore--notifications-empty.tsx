// GENERATED from mockup-source/ClaimantMore.dc.html, state "notifications-empty". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ClaimantMoreNotificationsEmptyReference() {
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
            {/* bind: t.label */}Notifications
          </button>
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Notifications · empty
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}{"Account & Security"}
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Change phone
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Data deletion
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · prompt sent
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · waiting
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · paid
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · failed
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Pay · refunded
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Link claim
          </button>
        </div>
        <div>
          <div className="eyebrow">
            My account
          </div>
          <h1 className="d" style={{ margin: "6px 0 0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
            Notifications
          </h1>
          <p style={{ margin: "6px 0 0", color: "#3D4D44", lineHeight: "1.55", maxWidth: "680px" }}>
            Everything we emailed you, in one place. Email is the only way we alert you.
          </p>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", padding: "6px", borderRadius: "16px", background: "#EFE9DB" }} role="tablist">
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            Overview
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            My Lost Reports
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            My Claims
          </span>
          <span className="tab on" style={{ minHeight: "44px" }} role="tab">
            Notifications
          </span>
          <span className="tab" style={{ minHeight: "44px" }} role="tab">
            {"Account & Security"}
          </span>
        </div>
        <div className="card" style={{ textAlign: "center", padding: "56px 24px", border: "1.5px dashed #D9CBAE", background: "#FBF9F4" }}>
          <span style={{ width: "64px", height: "64px", borderRadius: "50%", background: "#E3EFE6", color: "#0B3B26", display: "inline-grid", placeItems: "center" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
            </svg>
          </span>
          <h2 className="d" style={{ margin: "14px 0 6px", fontSize: "26px" }}>
            No notifications yet
          </h2>
          <p style={{ margin: "0 auto", maxWidth: "420px", color: "#3D4D44", lineHeight: "1.55" }}>
            Report something you lost and we will email you when a possible match appears.
          </p>
          <a href="/report-lost" className="btn btn-p" style={{ marginTop: "18px" }}>
            Report a lost item
          </a>
        </div>
      </div>
    </div>
    </>
  );
}
