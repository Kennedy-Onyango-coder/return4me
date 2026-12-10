// GENERATED from mockup-source/StaffAuth.dc.html, state "admin-expired". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function StaffAuthAdminExpiredReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden" }}>
      <div className="wrap" style={{ paddingTop: "14px", paddingBottom: "14px" }}>
        <div className="vtabs" role="tablist" aria-label="Screens">
          <span className="vl">
            SCREEN
          </span>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · Password
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · 2-step check
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · Wrong details
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · Locked
          </button>
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · Session expired
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Agent · Phone
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Agent · Code
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
            {/* bind: t.label */}Agent · Wrong code
          </button>
        </div>
      </div>
      <div style={{ minHeight: "900px", background: "#0B3B26", backgroundImage: "repeating-linear-gradient(135deg, rgba(255,255,255,.03) 0 2px, transparent 2px 16px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 20px" }}>
        <div className="rv" style={{ width: "100%", maxWidth: "460px", display: "flex", flexDirection: "column", gap: "22px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", color: "#fff" }}>
            <span style={{ background: "#fff", borderRadius: "12px", padding: "7px 10px" }}>
              <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: "30px", width: "auto" }} />
            </span>
            <span className="d" style={{ fontSize: "22px", fontWeight: "700" }}>
              Admin Console
            </span>
          </div>
          <div style={{ background: "#fff", borderRadius: "28px", padding: "32px", display: "flex", flexDirection: "column", gap: "20px", boxShadow: "0 40px 80px -40px rgba(0,0,0,.6)" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <span style={{ width: "52px", height: "52px", borderRadius: "16px", background: "#FCE9D6", color: "#8A3E0B", display: "grid", placeItems: "center" }}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
              </span>
              <h1 className="d" style={{ margin: "0", fontSize: "32px", fontWeight: "800", color: "#0B3B26" }}>
                Your session ended
              </h1>
              <p style={{ margin: "0", color: "#3D4D44", lineHeight: "1.55", fontSize: "14.5px" }}>
                You were signed out after a period of no activity. Nothing was lost, but you need to sign in again.
              </p>
            </div>
            <a href="#" className="btn btn-p" style={{ minHeight: "52px" }}>
              Sign in again
            </a>
            <p className="help" style={{ margin: "0", textAlign: "center" }}>
              Money actions ask for your password again, even when you are signed in.
            </p>
          </div>
          <p style={{ margin: "0", textAlign: "center", fontSize: "13px", color: "#A9C4B3" }}>
            Administrators only. Every sign-in is recorded.
          </p>
        </div>
      </div>
    </div>
    </>
  );
}
