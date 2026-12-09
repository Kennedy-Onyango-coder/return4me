// GENERATED from mockup-source/StaffAuth.dc.html, state "admin-locked". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function StaffAuthAdminLockedReference() {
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
          <button role="tab" className="tab on" aria-selected="true" /* onClick -> t.go */>
            {/* bind: t.label */}Admin · Locked
          </button>
          <button role="tab" className="tab" aria-selected="" /* onClick -> t.go */>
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
              <span style={{ width: "52px", height: "52px", borderRadius: "16px", background: "#FDF1EF", color: "#B42318", display: "grid", placeItems: "center" }}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <h1 className="d" style={{ margin: "0", fontSize: "32px", fontWeight: "800", color: "#0B3B26" }}>
                Account locked
              </h1>
              <p style={{ margin: "0", color: "#3D4D44", lineHeight: "1.55", fontSize: "14.5px" }}>
                Too many wrong attempts. For your security this account is locked for a short time.
              </p>
            </div>
            <div style={{ textAlign: "center", padding: "20px", borderRadius: "18px", background: "#FDF1EF" }}>
              <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".12em", color: "#7A1710" }}>
                TRY AGAIN IN
              </div>
              <div className="m" style={{ fontSize: "44px", fontWeight: "600", color: "#B42318", marginTop: "4px" }}>
                14:32
              </div>
            </div>
            <p className="help" style={{ margin: "0" }}>
              If this was not you, tell another administrator now. They can unlock the account and review the audit log.
            </p>
            <button type="button" className="btn btn-g" disabled>
              Sign in
            </button>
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
