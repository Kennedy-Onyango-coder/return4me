// GENERATED from mockup-source/ReportFound.dc.html, state "success". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportFoundSuccessReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden", paddingBottom: "90px" }}>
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
            <a href="/found" className="on">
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
      <div className="wrap" style={{ paddingTop: "52px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "14px" }}>
        <div className="eyebrow">
          I found something
        </div>
        <h1 className="d" style={{ margin: "0", fontSize: "56px", lineHeight: "1", fontWeight: "800", color: "#0B3B26" }}>
          Report a found item
        </h1>
        <p style={{ margin: "0", maxWidth: "620px", fontSize: "17px", lineHeight: "1.6", color: "#3D4D44" }}>
          Your honesty reunites people with their things. Handover happens safely through approved agents, and you receive an M-Pesa reward.
        </p>
      </div>
      <div className="wrap" style={{ maxWidth: "900px", marginTop: "36px" }}>
        <div className="rv" style={{ padding: "48px 36px", borderRadius: "28px", background: "#0B3B26", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "16px" }}>
          <div className="pop" style={{ width: "80px", height: "80px", borderRadius: "50%", background: "#EA7A1C", color: "#1F1003", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
          <h2 className="d" style={{ margin: "0", fontSize: "38px", fontWeight: "800" }}>
            Thank you. Now drop it off.
          </h2>
          <p style={{ margin: "0", maxWidth: "480px", color: "#CFE3D6", lineHeight: "1.6" }}>
            {"Take the item to "}
            <b style={{ color: "#fff" }}>
              {/* bind: agentShow */}Furusato Japanese Restaurant
            </b>
            {" and show this drop-off code. The agent confirms it and your reward is booked."}
          </p>
          <div className="m code" style={{ marginTop: "6px", padding: "22px 30px", borderRadius: "20px", background: "#F7F4EC", color: "#0B3B26", fontSize: "44px", fontWeight: "600", letterSpacing: ".08em" }}>
            <span>
              R
            </span>
            <span style={{ animationDelay: ".05s" }}>
              4
            </span>
            <span style={{ animationDelay: ".1s" }}>
              M
            </span>
            <span style={{ animationDelay: ".15s" }}>
              -
            </span>
            <span style={{ animationDelay: ".2s" }}>
              9
            </span>
            <span style={{ animationDelay: ".25s" }}>
              K
            </span>
            <span style={{ animationDelay: ".3s" }}>
              2
            </span>
            <span style={{ animationDelay: ".35s" }}>
              P
            </span>
            <span style={{ animationDelay: ".4s" }}>
              Q
            </span>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center", marginTop: "8px" }}>
            <button className="btn btn-o">
              Copy code
            </button>
            <a href="/account" className="btn" style={{ background: "rgba(255,255,255,.08)", color: "#fff", borderColor: "rgba(255,255,255,.35)" }}>
              See my found reports
            </a>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
