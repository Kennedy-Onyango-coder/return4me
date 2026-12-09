// GENERATED from mockup-source/Emails.dc.html, state "claimcode". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function EmailsClaimcodeReference() {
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
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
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
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Link preview · default
          </button>
        </div>
        <div className="rv" key="claimcode" style={{ margin: "0 auto", width: "100%", maxWidth: "640px", background: "#E9E4D6", padding: "26px", borderRadius: "22px" }}>
          <div style={{ fontSize: "12px", color: "#6B786F", marginBottom: "10px", textAlign: "center" }}>
            {"Inbox preview: "}
            <b>
              {/* bind: em.subject */}Your claim is open
            </b>
          </div>
          <div style={{ background: "#fff", borderRadius: "18px", overflow: "hidden", boxShadow: "0 20px 40px -28px rgba(11,59,38,.5)" }}>
            <div style={{ background: "#0B3B26", padding: "20px 28px" }}>
              <span style={{ display: "inline-block", background: "#fff", borderRadius: "10px", padding: "6px 10px" }}>
                <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: "28px" }} />
              </span>
            </div>
            <div style={{ padding: "30px 28px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <h1 className="d" style={{ margin: "0", fontSize: "28px", color: "#0B3B26", lineHeight: "1.1" }}>
                {/* bind: em.heading */}Your claim is open
              </h1>
              <p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#3D4D44" }}>
                {/* bind: em.body */}Pay the claim fee by M-Pesa to get your pickup code.
              </p>
              <div className="m" style={{ padding: "18px", borderRadius: "14px", background: "#F7F4EC", border: "1px dashed #D9CBAE", textAlign: "center", fontSize: "32px", fontWeight: "600", letterSpacing: ".12em", color: "#0B3B26" }}>
                {/* bind: em.code */}R4M-9K2PQ
              </div>
              <a href="#" style={{ alignSelf: "flex-start", display: "inline-block", background: "#EA7A1C", color: "#1F1003", textDecoration: "none", fontWeight: "700", padding: "14px 22px", borderRadius: "12px" }}>
                {/* bind: em.cta */}Finish payment
              </a>
              <p style={{ margin: "6px 0 0", fontSize: "13.5px", lineHeight: "1.55", color: "#56655C" }}>
                {/* bind: em.note */}Keep this code private.
              </p>
            </div>
            <div style={{ background: "#F7F4EC", padding: "18px 28px", fontSize: "12.5px", color: "#6B786F", lineHeight: "1.6", borderTop: "1px solid #E4DDCC" }}>
              {"Return4me · Nairobi, Kenya · "}
              <a href="#">
                Help
              </a>
              {" · "}
              <a href="#">
                Privacy
              </a>
              <br />
              You are getting this because of activity on your account. Email is the only way we alert you.
            </div>
          </div>
        </div>
        <p className="help" style={{ textAlign: "center", margin: "0" }}>
          One shared layout for all 13 emails. 600px wide, one button, one note.
        </p>
      </div>
    </div>
    </>
  );
}
