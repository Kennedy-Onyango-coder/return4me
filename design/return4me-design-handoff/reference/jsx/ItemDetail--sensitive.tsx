// GENERATED from mockup-source/ItemDetail.dc.html, state "sensitive". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ItemDetailSensitiveReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden", paddingBottom: "100px" }}>
      <header className="nav">
        <div className="wrap navin">
          <a href="/" aria-label="Return4me home">
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me — Find your way back" style={{ height: "42px", width: "auto" }} />
          </a>
          <nav className="links" aria-label="Main">
            <a href="/">
              Home
            </a>
            <a href="/lost" className="on">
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
            <a href="/sign-in" className="btn btn-g">
              Register
            </a>
            <a href="/sign-in" className="btn btn-p">
              Sign in
            </a>
          </div>
        </div>
      </header>
      <div className="wrap" style={{ paddingTop: "28px" }}>
        <nav aria-label="Breadcrumb" style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "13.5px", color: "#56655C", flexWrap: "wrap" }}>
          <a href="/lost" style={{ fontWeight: "700", textDecoration: "none" }}>
            Found items
          </a>
          <span aria-hidden="true">
            /
          </span>
          <span>
            {/* bind: v.catShort */}National ID Card
          </span>
          <span aria-hidden="true">
            /
          </span>
          <span className="m" style={{ color: "#0F2419" }}>
            {/* bind: v.code */}R4M-342KID
          </span>
        </nav>
        <div style={{ marginTop: "22px", display: "flex", flexWrap: "wrap", gap: "36px", alignItems: "flex-start" }}>
          <div className="rv" style={{ flex: "1 1 520px", minWidth: "0", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="sens" style={{ position: "relative", borderRadius: "28px", aspectRatio: "4 / 3", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "20px", color: "#fff", padding: "32px", textAlign: "center" }}>
              <svg viewBox="0 0 160 100" width="240" height="150" aria-hidden="true">
                <rect x="4" y="4" width="152" height="92" rx="12" fill="none" stroke="#7FB394" strokeWidth="2" />
                <rect x="16" y="22" width="36" height="46" rx="6" fill="#16503A" />
                <circle cx="34" cy="38" r="8" fill="#2C6E50" />
                <path d="M22 62c3-10 21-10 24 0" fill="#2C6E50" />
                <rect x="62" y="24" width="72" height="6" rx="3" fill="#2C6E50" />
                <rect x="62" y="38" width="56" height="6" rx="3" fill="#2C6E50" />
                <rect x="62" y="52" width="64" height="6" rx="3" fill="#2C6E50" />
                <rect x="16" y="78" width="118" height="6" rx="3" fill="#1E5E44" />
              </svg>
              <span className="pill" style={{ background: "rgba(245,162,92,.16)", color: "#F5B37A", border: "1px solid rgba(245,162,92,.35)", fontSize: "13.5px", padding: "8px 14px" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                Photo hidden for privacy
              </span>
              <p style={{ margin: "0", maxWidth: "380px", color: "#BFD6C7", fontSize: "14.5px", lineHeight: "1.6" }}>
                This is a sensitive document. Only the holding agent sees it, and they check your national ID against it at handover.
              </p>
            </div>
            <div style={{ marginTop: "14px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
              <div className="fact">
                <div className="k">
                  Where found
                </div>
                <div className="v">
                  {/* bind: v.loc */}Kencom Stage · Starehe · Nairobi City
                </div>
              </div>
              <div className="fact">
                <div className="k">
                  Date found
                </div>
                <div className="v">
                  {/* bind: v.found */}28 Nov 2026
                </div>
              </div>
              <div className="fact">
                <div className="k">
                  Reported
                </div>
                <div className="v">
                  {/* bind: v.reported */}28 Nov 2026, 09:14
                </div>
              </div>
              <div className="fact">
                <div className="k">
                  Category
                </div>
                <div className="v">
                  {/* bind: v.cat */}National ID Card
                </div>
              </div>
            </div>
          </div>
          <div className="rv d1" style={{ flex: "1 1 420px", minWidth: "0", display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <span className="pill" style={{ background: "#E3EFE6", color: "#0B3B26" }}>
                <span className="dot" />
                With approved agent
              </span>
              <span className="pill" style={{ background: "#FCE9D6", color: "#8A3E0B" }}>
                Sensitive document
              </span>
            </div>
            <h1 className="d" style={{ margin: "0", fontSize: "54px", lineHeight: "1", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: v.title */}National ID Card
            </h1>
            <p className="m" style={{ margin: "0", fontSize: "18px", color: "#3D4D44", lineHeight: "1.5" }}>
              {/* bind: v.desc */}Name J•••• W•••• K•••• · ID ends ••17
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "13px", color: "#56655C" }}>
                Item code
              </span>
              <span className="m" style={{ padding: "6px 10px", borderRadius: "8px", background: "#EFE9DB", fontWeight: "600", fontSize: "14px" }}>
                {/* bind: v.code */}R4M-342KID
              </span>
              <button aria-label="Copy item code" style={{ minHeight: "44px", border: "0", background: "none", color: "#B65410", font: "700 13px 'Plus Jakarta Sans'", cursor: "pointer" }} /* onClick -> copy */>
                {/* bind: copyLabel */}Copy
              </button>
            </div>
            <div style={{ padding: "20px", borderRadius: "22px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", gap: "16px", alignItems: "center" }}>
              <div style={{ width: "56px", height: "56px", borderRadius: "16px", background: "#0B3B26", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800", fontSize: "18px", flex: "none" }}>
                FJ
              </div>
              <div style={{ flex: "1", minWidth: "0" }}>
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#B65410", letterSpacing: ".1em" }}>
                  HELD BY VERIFIED PARTNER POINT
                </div>
                <div style={{ fontWeight: "800", fontSize: "17px", marginTop: "2px" }}>
                  Furusato Japanese Restaurant
                </div>
                <div style={{ fontSize: "13.5px", color: "#56655C" }}>
                  Agent area: Off General Mathenge Roundabout
                </div>
              </div>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#145236" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Verified" role="img">
                <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div style={{ padding: "26px", borderRadius: "24px", background: "#0B3B26", color: "#fff", display: "flex", flexDirection: "column", gap: "16px" }}>
              <h2 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                Is this yours?
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div className="tl">
                  <span className="b" style={{ background: "#EA7A1C", color: "#1F1003" }}>
                    1
                  </span>
                  <div>
                    <div style={{ fontWeight: "700" }}>
                      Prove it's yours
                    </div>
                    <div style={{ fontSize: "13.5px", color: "#BFD6C7", lineHeight: "1.5" }}>
                      Answer a few questions only the owner would know.
                    </div>
                  </div>
                </div>
                <div className="tl">
                  <span className="b" style={{ background: "rgba(255,255,255,.12)" }}>
                    2
                  </span>
                  <div>
                    <div style={{ fontWeight: "700" }}>
                      Pay the recovery fee by M-Pesa
                    </div>
                    <div style={{ fontSize: "13.5px", color: "#BFD6C7", lineHeight: "1.5" }}>
                      The fee for this category is shown before you pay.
                    </div>
                  </div>
                </div>
                <div className="tl">
                  <span className="b" style={{ background: "rgba(255,255,255,.12)" }}>
                    3
                  </span>
                  <div>
                    <div style={{ fontWeight: "700" }}>
                      Collect with your code and ID
                    </div>
                    <div style={{ fontSize: "13.5px", color: "#BFD6C7", lineHeight: "1.5" }}>
                      The agent matches your national ID before release.
                    </div>
                  </div>
                </div>
              </div>
              <button className="btn btn-o" style={{ minHeight: "54px", fontSize: "16px", marginTop: "4px" }} /* onClick -> startClaim */>
                This is mine, start a claim
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <p style={{ margin: "0", fontSize: "12.5px", color: "#A9C4B3" }}>
                You'll need a Return4me account. False claims are logged and can be reported.
              </p>
            </div>
            <div style={{ padding: "16px 18px", borderRadius: "16px", background: "#F1ECDF", fontSize: "13px", lineHeight: "1.55", color: "#3D4D44" }}>
              Recovery is not guaranteed. Return4me coordinates the handover through approved agents and doesn't hold items itself.
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
