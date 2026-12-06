// GENERATED from mockup-source/ItemDetail.dc.html, state "ordinary". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ItemDetailOrdinaryReference() {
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
            {/* bind: v.catShort */}Other · Non-document
          </span>
          <span aria-hidden="true">
            /
          </span>
          <span className="m" style={{ color: "#0F2419" }}>
            {/* bind: v.code */}R4M-717HER
          </span>
        </nav>
        <div style={{ marginTop: "22px", display: "flex", flexWrap: "wrap", gap: "36px", alignItems: "flex-start" }}>
          <div className="rv" style={{ flex: "1 1 520px", minWidth: "0", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="ph" style={{ position: "relative", borderRadius: "28px", aspectRatio: "4 / 3", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg viewBox="0 0 200 140" width="80%" height="80%" aria-hidden="true">
                <ellipse cx="100" cy="118" rx="66" ry="8" fill="#000" opacity=".08" />
                <rect x="48" y="62" width="104" height="50" rx="10" fill="#1E5BB8" />
                <rect x="48" y="62" width="104" height="14" rx="7" fill="#2E72D6" />
                <path d="M62 62c0-18 76-18 76 0" fill="none" stroke="#1A3F7A" strokeWidth="10" strokeLinecap="round" />
                <circle cx="80" cy="96" r="5" fill="#0F2E5C" />
                <circle cx="120" cy="96" r="5" fill="#0F2E5C" />
              </svg>
              <span className="pill" style={{ position: "absolute", right: "18px", top: "18px", background: "rgba(15,36,25,.78)", color: "#fff" }}>
                Finder photo · 1 of 3
              </span>
              <button aria-label="Enlarge photo" style={{ position: "absolute", right: "18px", bottom: "18px", width: "46px", height: "46px", borderRadius: "14px", border: "0", background: "#fff", color: "#0B3B26", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                </svg>
              </button>
            </div>
            <div style={{ display: "flex", gap: "10px" }}>
              <button className="thumb ph on" aria-label="Photo 1" />
              <button className="thumb ph" aria-label="Photo 2" style={{ filter: "brightness(.95)" }} />
              <button className="thumb ph" aria-label="Photo 3" style={{ filter: "brightness(.9)" }} />
            </div>
            <div style={{ marginTop: "14px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
              <div className="fact">
                <div className="k">
                  Where found
                </div>
                <div className="v">
                  {/* bind: v.loc */}Westgate Mall Reception · Westlands · Nairobi City
                </div>
              </div>
              <div className="fact">
                <div className="k">
                  Date found
                </div>
                <div className="v">
                  {/* bind: v.found */}Date found not provided
                </div>
              </div>
              <div className="fact">
                <div className="k">
                  Reported
                </div>
                <div className="v">
                  {/* bind: v.reported */}1 Dec 2026, 16:58
                </div>
              </div>
              <div className="fact">
                <div className="k">
                  Category
                </div>
                <div className="v">
                  {/* bind: v.cat */}Other (describe it) — Non-Document Item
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
            </div>
            <h1 className="d" style={{ margin: "0", fontSize: "54px", lineHeight: "1", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: v.title */}Paper Punch
            </h1>
            <p style={{ margin: "0", fontSize: "18px", color: "#3D4D44", lineHeight: "1.5" }}>
              {/* bind: v.desc */}Blue Kangaroo 520 paper punch
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "13px", color: "#56655C" }}>
                Item code
              </span>
              <span className="m" style={{ padding: "6px 10px", borderRadius: "8px", background: "#EFE9DB", fontWeight: "600", fontSize: "14px" }}>
                {/* bind: v.code */}R4M-717HER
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
