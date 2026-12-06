// GENERATED from mockup-source/Claimant.dc.html, state "found". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ClaimantFoundReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden", paddingBottom: "80px" }}>
      <header className="top">
        <div className="wrap" style={{ display: "flex", alignItems: "center", gap: "20px", minHeight: "72px", flexWrap: "wrap" }}>
          <a href="/" aria-label="Return4me home">
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: "38px", width: "auto" }} />
          </a>
          <span style={{ fontWeight: "800", color: "#0B3B26", paddingLeft: "16px", borderLeft: "1px solid #E4DDCC" }}>
            My Account
          </span>
          <div style={{ marginLeft: "auto", display: "flex", gap: "10px", alignItems: "center" }}>
            <a href="/lost" className="btn btn-g">
              Browse found items
            </a>
            <button aria-label="Notifications, 2 new" style={{ position: "relative", width: "46px", height: "46px", borderRadius: "12px", border: "1px solid #D9D1BE", background: "#fff", color: "#0B3B26", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
              </svg>
              <span style={{ position: "absolute", top: "9px", right: "10px", width: "9px", height: "9px", borderRadius: "50%", background: "#EA7A1C", border: "2px solid #fff" }} />
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "5px 14px 5px 5px", borderRadius: "999px", background: "#fff", border: "1px solid #E4DDCC" }}>
              <span style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#E3EFE6", color: "#0B3B26", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800", fontSize: "13px" }}>
                JW
              </span>
              <span style={{ fontWeight: "700", fontSize: "14px" }}>
                Jane W.
              </span>
            </div>
          </div>
        </div>
      </header>
      <div className="wrap" style={{ paddingTop: "32px", display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>
        <nav className="side" aria-label="Account" style={{ flex: "1 1 240px", maxWidth: "100%", padding: "12px", borderRadius: "22px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", flexDirection: "column", gap: "4px" }}>
          <button /* onClick -> t.pick */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12l9-8 9 8M5 10v10h14V10" />
            </svg>
            {/* bind: t.label */}Overview
          </button>
          <button /* onClick -> t.pick */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />
            </svg>
            {/* bind: t.label */}My claims
            <span className="cnt">
              {/* bind: t.cnt */}1
            </span>
          </button>
          <button /* onClick -> t.pick */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4" />
            </svg>
            {/* bind: t.label */}{"Lost reports & matches"}
            <span className="cnt">
              {/* bind: t.cnt */}2
            </span>
          </button>
          <button className="on" /* onClick -> t.pick */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 9h18v11H3zM3 9l2.5-5h13L21 9M12 13v4" />
            </svg>
            {/* bind: t.label */}{"Found items & rewards"}
          </button>
          <button /* onClick -> t.pick */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0" />
            </svg>
            {/* bind: t.label */}{"Profile & alerts"}
          </button>
          <div style={{ height: "1px", background: "#EFE9DB", margin: "8px 6px" }} />
          <a href="/report-lost">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Report a lost item
          </a>
          <a href="/sign-in">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
            Sign out
          </a>
        </nav>
        <main style={{ flex: "999 1 640px", minWidth: "0", display: "flex", flexDirection: "column", gap: "22px" }}>
          <section className="card rv" style={{ overflow: "hidden" }}>
            <div style={{ padding: "24px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <div>
                <h2 className="d" style={{ margin: "0", fontSize: "24px", fontWeight: "700" }}>
                  Items you found
                </h2>
                <div style={{ fontSize: "13.5px", color: "#56655C", marginTop: "4px" }}>
                  Rewards are paid to your Personal M-Pesa after the owner collects.
                </div>
              </div>
              <a href="/found" className="btn btn-p">
                Report a found item
              </a>
            </div>
            <div className="row">
              <span className="m" style={{ fontSize: "13px", color: "#56655C", minWidth: "100px" }}>
                R4M-717HER
              </span>
              <span style={{ flex: "1", fontWeight: "700", minWidth: "160px" }}>
                Paper Punch
              </span>
              <span style={{ fontSize: "13.5px", color: "#56655C" }}>
                Dropped at Furusato · 1 Dec
              </span>
              <span className="pill" style={{ background: "#F3EEE2", color: "#5C4A1E" }}>
                Awaiting owner
              </span>
              <span style={{ fontWeight: "800", minWidth: "90px", textAlign: "right" }}>
                Reward pending
              </span>
            </div>
            <div className="row">
              <span className="m" style={{ fontSize: "13px", color: "#56655C", minWidth: "100px" }}>
                R4M-9K2PQ
              </span>
              <span style={{ flex: "1", fontWeight: "700", minWidth: "160px" }}>
                Bunch of Keys
              </span>
              <span style={{ fontSize: "13.5px", color: "#56655C" }}>
                Drop-off code issued · 4 Dec
              </span>
              <span className="pill" style={{ background: "#FCE9D6", color: "#8A3E0B" }}>
                Not dropped off yet
              </span>
              <span style={{ fontWeight: "800", minWidth: "90px", textAlign: "right" }}>
                —
              </span>
            </div>
          </section>
        </main>
      </div>
    </div>
    </>
  );
}
