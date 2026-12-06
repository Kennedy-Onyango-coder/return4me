// GENERATED from mockup-source/Agent.dc.html, state "handovers-verified". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AgentHandoversVerifiedReference() {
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
            {/* bind: title */}Handovers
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
            <button className="tab" /* onClick -> t.pick */>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h10" />
              </svg>
              {/* bind: t.label */}Work queue
            </button>
            <button className="tab on" /* onClick -> t.pick */>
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
            <section className="card rv" style={{ padding: "28px", display: "flex", flexDirection: "column", gap: "18px" }}>
              <div>
                <h2 className="d" style={{ margin: "0", fontSize: "28px", fontWeight: "700" }}>
                  Complete a handover
                </h2>
                <p style={{ margin: "6px 0 0", color: "#3D4D44" }}>
                  Owner at the counter? Check their ID first, then enter their collection code.
                </p>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
                <div style={{ flex: "1 1 280px", padding: "20px", borderRadius: "18px", background: "#F7F4EC" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", color: "#56655C", letterSpacing: ".1em" }}>
                    ITEM
                  </div>
                  <div style={{ fontWeight: "800", fontSize: "18px", marginTop: "4px" }}>
                    National ID Card · R4M-342KID
                  </div>
                  <div style={{ marginTop: "12px", fontSize: "12px", fontWeight: "800", color: "#56655C", letterSpacing: ".1em" }}>
                    NAME ON THE DOCUMENT (AGENT VIEW)
                  </div>
                  <div className="m" style={{ fontSize: "18px", fontWeight: "600", marginTop: "4px" }}>
                    JANE WANJIRU KAMAU
                  </div>
                </div>
                <div style={{ flex: "1 1 280px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <label className="chk on">
                    <input type="checkbox" defaultChecked /* onChange -> tog1 */ />
                    Name on the owner's national ID matches the name above
                  </label>
                  <label className="chk on">
                    <input type="checkbox" defaultChecked /* onChange -> tog2 */ />
                    The photo on the ID matches the person at the counter
                  </label>
                </div>
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <label htmlFor="cc" style={{ position: "absolute", left: "-9999px" }}>
                  Owner collection code
                </label>
                <input id="cc" className="in m" placeholder="6-digit collection code" style={{ flex: "1 1 240px", fontSize: "18px", letterSpacing: ".2em" }} />
                <button className="btn btn-p">
                  Complete handover
                </button>
              </div>
              <div style={{ fontSize: "13px", color: "#56655C" }}>
                The button unlocks once both checks are ticked.
              </div>
            </section>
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
