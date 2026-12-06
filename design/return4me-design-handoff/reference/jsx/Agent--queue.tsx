// GENERATED from mockup-source/Agent.dc.html, state "queue". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AgentQueueReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden", paddingBottom: "60px" }}>
      <header style={{ background: "#0B3B26", color: "#fff" }}>
        <div className="wrap" style={{ display: "flex", alignItems: "center", gap: "16px", minHeight: "76px", flexWrap: "wrap", paddingTop: "10px", paddingBottom: "10px" }}>
          <a href="/" style={{ background: "#fff", borderRadius: "12px", padding: "7px 10px" }} aria-label="Return4me home">
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: "30px", width: "auto" }} />
          </a>
          <span className="d" style={{ fontSize: "20px", fontWeight: "700" }}>
            Agent Portal
          </span>
          <div style={{ marginLeft: "auto", display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <span className="pill" style={{ background: "rgba(255,255,255,.1)", color: "#fff", border: "1px solid rgba(255,255,255,.2)" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
              Agent
            </span>
            <button aria-label="Switch appearance" style={{ width: "46px", height: "46px", borderRadius: "50%", border: "0", background: "#fff", color: "#0B3B26", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            </button>
            <a href="/" className="btn btn-l">
              View site
            </a>
            <a href="/sign-in" className="btn btn-l">
              Sign out
            </a>
          </div>
        </div>
      </header>
      <div className="wrap" style={{ paddingTop: "30px" }}>
        <div className="eyebrow" style={{ color: "#56655C" }}>
          Return4me agent workspace
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "16px", flexWrap: "wrap", marginTop: "6px" }}>
          <h1 className="d" style={{ margin: "0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
            {/* bind: title */}Operations
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "8px 14px 8px 8px", borderRadius: "16px", background: "#fff", border: "1px solid #E4DDCC" }}>
            <span style={{ width: "40px", height: "40px", borderRadius: "12px", background: "#0B3B26", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800" }}>
              FJ
            </span>
            <div>
              <div style={{ fontWeight: "800", fontSize: "14px" }}>
                Furusato Japanese Restaurant
              </div>
              <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                Off General Mathenge Roundabout
              </div>
            </div>
          </div>
        </div>
        <p style={{ margin: "8px 0 0", color: "#3D4D44" }}>
          Everything waiting on you, in one place. Receive drop-offs, verify items and complete handovers here.
        </p>
        <div style={{ marginTop: "18px", padding: "14px 18px", borderRadius: "16px", background: "#E3EFE6", display: "flex", gap: "14px", alignItems: "center", flexWrap: "wrap" }}>
          <span className="pill" style={{ background: "#0B3B26", color: "#fff" }}>
            Next step
          </span>
          <span style={{ fontWeight: "600", color: "#0B3B26" }}>
            No drop-off is waiting. Open the item you're holding below and complete the handover.
          </span>
        </div>
        <div style={{ marginTop: "26px", display: "flex", flexWrap: "wrap", gap: "26px", alignItems: "flex-start" }}>
          <nav aria-label="Agent sections" style={{ flex: "1 1 220px", maxWidth: "100%", padding: "10px", borderRadius: "20px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", flexDirection: "column", gap: "4px" }}>
            <button className="tab on" /* onClick -> t.pick */>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h10" />
              </svg>
              {/* bind: t.label */}Work queue
            </button>
            <button className="tab" /* onClick -> t.pick */>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 11l5-5 5 5M12 6v12M5 20h14" />
              </svg>
              {/* bind: t.label */}Handovers
            </button>
            <button className="tab" /* onClick -> t.pick */>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
              {/* bind: t.label */}Earnings
            </button>
            <button className="tab" /* onClick -> t.pick */>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h18v12H3zM3 10h18M7 15h3" />
              </svg>
              {/* bind: t.label */}Payout settings
            </button>
          </nav>
          <main style={{ flex: "999 1 640px", minWidth: "0", display: "flex", flexDirection: "column", gap: "22px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
                <div className="kpi rv">
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C" }}>
                      NEEDS YOUR ACTION
                    </span>
                    <span className="ic">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <rect x="5" y="4" width="14" height="17" rx="2" />
                        <path d="M9 4h6v3H9zM9 12h6M9 16h4" />
                      </svg>
                    </span>
                  </div>
                  <span className="d" style={{ fontSize: "44px", fontWeight: "800" }}>
                    0
                  </span>
                  <span style={{ fontSize: "13.5px", color: "#56655C" }}>
                    Drop-offs to receive, and claims to verify or hand over.
                  </span>
                </div>
                <div className="kpi rv d1" style={{ background: "#0B3B26", color: "#fff", borderColor: "#0B3B26" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#A9C4B3" }}>
                      IN YOUR CUSTODY
                    </span>
                    <span className="ic" style={{ background: "rgba(255,255,255,.1)", color: "#F5A25C" }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8" />
                      </svg>
                    </span>
                  </div>
                  <span className="d" style={{ fontSize: "44px", fontWeight: "800" }}>
                    5
                  </span>
                  <span style={{ fontSize: "13.5px", color: "#CFE3D6" }}>
                    Items currently held at your station.
                  </span>
                </div>
                <div className="kpi rv d2">
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C" }}>
                      WAITING ON THE OWNER
                    </span>
                    <span className="ic">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                    </span>
                  </div>
                  <span className="d" style={{ fontSize: "44px", fontWeight: "800" }}>
                    0
                  </span>
                  <span style={{ fontSize: "13.5px", color: "#56655C" }}>
                    Held until the owner completes payment.
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
                <div style={{ flex: "1 1 380px", padding: "24px", borderRadius: "22px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", flexDirection: "column", gap: "14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: "800", fontSize: "14px", letterSpacing: ".04em", color: "#0B3B26" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EA7A1C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                    CONFIRM PHYSICAL DROP-OFF
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <label htmlFor="dc" style={{ position: "absolute", left: "-9999px" }}>
                      Finder drop-off code
                    </label>
                    <input id="dc" className="in m" placeholder="Finder drop-off code (e.g. R4M-…)" defaultValue="" style={{ textTransform: "uppercase" }} /* onChange -> setCode */ />
                    <button className="btn btn-o" /* onClick -> verify */>
                      Verify
                    </button>
                  </div>
                </div>
                <div style={{ flex: "1 1 320px", padding: "24px", borderRadius: "22px", background: "#F1ECDF", display: "flex", gap: "14px" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#B65410" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}>
                    <path d="M12 9v4M12 17h.01" />
                    <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                  </svg>
                  <div>
                    <div style={{ fontWeight: "800" }}>
                      Hub handover golden rule
                    </div>
                    <p style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "1.6", color: "#3D4D44" }}>
                      Always visually match the name on the owner's national ID against the document name on the system before typing collection codes. Incorrect handovers result in permanent agent suspension.
                    </p>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginTop: "8px" }}>
                <h2 className="d" style={{ margin: "0", fontSize: "28px", fontWeight: "700" }}>
                  Your physical processing queues
                </h2>
                <button className="btn btn-g" /* onClick -> refresh */>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: "rotate(0deg)", transition: "transform .8s cubic-bezier(.2,.7,.2,1)" }}>
                    <path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />
                  </svg>
                  Refresh queue
                </button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start" }}>
                <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ fontSize: "12.5px", fontWeight: "800", letterSpacing: ".08em", color: "#56655C" }}>
                    PENDING DROP-OFFS · EXPECTED FROM FINDERS (0)
                  </div>
                  <div style={{ padding: "40px 24px", borderRadius: "20px", border: "1.5px dashed #D9CBAE", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#6B786F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22 12h-6l-2 3h-4l-2-3H2" />
                      <path d="M5.5 5h13L22 12v7H2v-7z" />
                    </svg>
                    <div style={{ fontWeight: "800" }}>
                      No physical drop-offs are pending now.
                    </div>
                    <div style={{ fontSize: "13px", color: "#56655C", maxWidth: "280px", lineHeight: "1.5" }}>
                      A drop-off appears here as soon as a finder hands an item in at your station.
                    </div>
                  </div>
                </div>
                <div style={{ flex: "1.4 1 380px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ fontSize: "12.5px", fontWeight: "800", letterSpacing: ".08em", color: "#56655C" }}>
                    AWAITING PICKUP · EXPECT OWNERS (5)
                  </div>
                  <div className="qitem rv">
                    <div className="ph" style={{ width: "56px", height: "56px", borderRadius: "14px", flex: "none" }} />
                    <div style={{ flex: "1", minWidth: "180px" }}>
                      <div className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                        R4M-717HER
                      </div>
                      <div style={{ fontWeight: "800", fontSize: "16px" }}>
                        Paper Punch
                      </div>
                      <div style={{ fontSize: "13px", color: "#56655C" }}>
                        Other — Non-document · Westgate Mall Reception · Reported 1 Dec, 16:58
                      </div>
                    </div>
                    <span className="pill" style={{ background: "#F3EEE2", color: "#5C4A1E" }}>
                      No claim information
                    </span>
                  </div>
                  <div className="qitem rv d1">
                    <div className="sens" style={{ width: "56px", height: "56px", borderRadius: "14px", flex: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F5B37A" strokeWidth="2.2" aria-hidden="true">
                        <rect x="4" y="11" width="16" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                    </div>
                    <div style={{ flex: "1", minWidth: "180px" }}>
                      <div className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                        R4M-342KID
                      </div>
                      <div style={{ fontWeight: "800", fontSize: "16px" }}>
                        National ID Card
                      </div>
                      <div style={{ fontSize: "13px", color: "#56655C" }}>
                        Sensitive · Kencom Stage · Claim C-20931
                      </div>
                    </div>
                    <span className="pill" style={{ background: "#FCE9D6", color: "#8A3E0B" }}>
                      Claim · awaiting payment
                    </span>
                  </div>
                  <div className="qitem rv d2">
                    <div className="ph" style={{ width: "56px", height: "56px", borderRadius: "14px", flex: "none" }} />
                    <div style={{ flex: "1", minWidth: "180px" }}>
                      <div className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                        R4M-655TPH
                      </div>
                      <div style={{ fontWeight: "800", fontSize: "16px" }}>
                        Tecno Spark smartphone
                      </div>
                      <div style={{ fontSize: "13px", color: "#56655C" }}>
                        Smartphone · Moi Avenue · Reported 30 Nov
                      </div>
                    </div>
                    <span className="pill" style={{ background: "#F3EEE2", color: "#5C4A1E" }}>
                      No claim information
                    </span>
                  </div>
                  <button className="btn btn-g" style={{ alignSelf: "flex-start" }}>
                    Show 2 more
                  </button>
                </div>
              </div>
            </div>
            <div style={{ padding: "20px 22px", borderRadius: "20px", background: "#fff", border: "1px solid #E4DDCC" }}>
              <div style={{ fontWeight: "800" }}>
                Agent policies and support
              </div>
              <div style={{ marginTop: "10px", display: "flex", gap: "18px", flexWrap: "wrap", fontSize: "14px", fontWeight: "600" }}>
                <a href="#">
                  Agent Partner Agreement
                </a>
                <a href="#">
                  Code of Conduct
                </a>
                <a href="#">
                  Claims and Handover
                </a>
                <a href="#">
                  Fees and Payouts
                </a>
                <a href="#">
                  Complaints
                </a>
                <a href="#">
                  Contact Support
                </a>
              </div>
            </div>
            <div style={{ fontSize: "12.5px", color: "#56655C" }}>
              You're signed in. Dashboard actions are recorded against your session.
            </div>
          </main>
        </div>
      </div>
    </div>
    </>
  );
}
