// GENERATED from mockup-source/Claimant.dc.html, state "overview". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ClaimantOverviewReference() {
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
          <button className="on" /* onClick -> t.pick */>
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
          <button /* onClick -> t.pick */>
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
          <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            <div className="rv">
              <div className="eyebrow">
                Good morning
              </div>
              <h1 className="d" style={{ margin: "6px 0 0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
                Hi Jane, your ID is one step away.
              </h1>
            </div>
            <div className="rv d1" style={{ padding: "16px 20px", borderRadius: "16px", background: "#FCE9D6", display: "flex", gap: "14px", alignItems: "center", flexWrap: "wrap" }}>
              <span className="pill" style={{ background: "#EA7A1C", color: "#1F1003" }}>
                Next step
              </span>
              <span style={{ fontWeight: "600", color: "#5C2A06" }}>
                {/* bind: nextStep */}Pay the recovery fee for your National ID so the agent can release it.
              </span>
            </div>
            <div className="rv d2" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "14px" }}>
              <div className="kpi">
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#56655C", letterSpacing: ".1em" }}>
                  ACTIVE CLAIMS
                </div>
                <div className="d" style={{ fontSize: "40px", fontWeight: "800", marginTop: "6px" }}>
                  1
                </div>
                <div style={{ fontSize: "13px", color: "#56655C" }}>
                  {/* bind: claimShort */}Awaiting payment
                </div>
              </div>
              <div className="kpi">
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#56655C", letterSpacing: ".1em" }}>
                  LOST REPORTS
                </div>
                <div className="d" style={{ fontSize: "40px", fontWeight: "800", marginTop: "6px" }}>
                  1
                </div>
                <div style={{ fontSize: "13px", color: "#56655C" }}>
                  Private · matching on
                </div>
              </div>
              <div className="kpi" style={{ background: "#0B3B26", color: "#fff", borderColor: "#0B3B26" }}>
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#A9C4B3", letterSpacing: ".1em" }}>
                  POSSIBLE MATCHES
                </div>
                <div className="d" style={{ fontSize: "40px", fontWeight: "800", marginTop: "6px" }}>
                  2
                </div>
                <div style={{ fontSize: "13px", color: "#CFE3D6" }}>
                  For “Tecno smartphone”
                </div>
              </div>
              <div className="kpi">
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#56655C", letterSpacing: ".1em" }}>
                  FINDER REWARDS
                </div>
                <div className="d" style={{ fontSize: "40px", fontWeight: "800", marginTop: "6px" }}>
                  KES 0
                </div>
                <div style={{ fontSize: "13px", color: "#56655C" }}>
                  1 pending handover
                </div>
              </div>
            </div>
          </div>
          <section className="card rv d3" style={{ overflow: "hidden" }}>
            <div style={{ padding: "24px", display: "flex", gap: "18px", alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid #EFE9DB" }}>
              <div className="sens" style={{ width: "72px", height: "72px", borderRadius: "18px", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#F5B37A" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </div>
              <div style={{ flex: "1", minWidth: "200px" }}>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                  <span className="m" style={{ fontSize: "13px", color: "#56655C" }}>
                    CLAIM C-20931 · R4M-342KID
                  </span>
                  <span className="pill" style={{ background: "#FCE9D6", color: "#8A3E0B" }}>
                    {/* bind: claimStatus */}Awaiting payment
                  </span>
                </div>
                <h2 className="d" style={{ margin: "4px 0 0", fontSize: "28px", fontWeight: "700" }}>
                  National ID Card
                </h2>
                <div style={{ fontSize: "14px", color: "#56655C" }}>
                  Held by Furusato Japanese Restaurant · Off General Mathenge Roundabout
                </div>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 340px", padding: "26px" }}>
                <div className="tlr">
                  <span className="ln" style={{ background: "#0B3B26" }} />
                  <span className="b done">
                    ✓
                  </span>
                  <div>
                    <div style={{ fontWeight: "800" }}>
                      Claim submitted
                    </div>
                    <div style={{ fontSize: "13px", color: "#56655C" }}>
                      3 Dec 2026, 10:12
                    </div>
                  </div>
                </div>
                <div className="tlr">
                  <span className="ln" style={{ background: "#0B3B26" }} />
                  <span className="b done">
                    ✓
                  </span>
                  <div>
                    <div style={{ fontWeight: "800" }}>
                      Ownership verified
                    </div>
                    <div style={{ fontSize: "13px", color: "#56655C" }}>
                      Your answers matched the agent's record
                    </div>
                  </div>
                </div>
                <div className="tlr">
                  <span className="ln" style={{ background: "#E4DDCC" }} />
                  <span className="b cur">
                    {/* bind: m3 */}3
                  </span>
                  <div>
                    <div style={{ fontWeight: "800" }}>
                      Pay recovery fee by M-Pesa
                    </div>
                    <div style={{ fontSize: "13px", color: "#56655C" }}>
                      {/* bind: payNote */}Waiting for you
                    </div>
                  </div>
                </div>
                <div className="tlr">
                  <span className="ln" style={{ background: "#E4DDCC" }} />
                  <span className="b todo">
                    4
                  </span>
                  <div>
                    <div style={{ fontWeight: "800" }}>
                      Collect at the agent
                    </div>
                    <div style={{ fontSize: "13px", color: "#56655C" }}>
                      Bring your national ID and collection code
                    </div>
                  </div>
                </div>
                <div className="tlr">
                  <span className="b todo">
                    5
                  </span>
                  <div>
                    <div style={{ fontWeight: "800" }}>
                      Handed over
                    </div>
                    <div style={{ fontSize: "13px", color: "#56655C" }}>
                      You'll get a receipt by email
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ flex: "1 1 320px", padding: "26px", background: "#F7F4EC", display: "flex", flexDirection: "column", gap: "14px", justifyContent: "center" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", color: "#56655C", letterSpacing: ".1em" }}>
                    RECOVERY FEE
                  </div>
                  <div className="d" style={{ fontSize: "38px", fontWeight: "800" }}>
                    KES 300
                  </div>
                  <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", fontWeight: "800" }}>
                    M-Pesa number
                    <input defaultValue="0712 345 678" style={{ minHeight: "50px", padding: "0 14px", borderRadius: "12px", border: "1px solid #D9D1BE", font: "600 15px 'JetBrains Mono'", background: "#fff", color: "#0F2419" }} />
                  </label>
                  <button className="btn btn-o" style={{ minHeight: "52px" }} /* onClick -> pay */>
                    {/* bind: payLabel */}Pay with M-Pesa
                  </button>
                  <div style={{ fontSize: "12.5px", color: "#56655C", lineHeight: "1.5" }}>
                    You'll get an M-Pesa prompt on your phone. Enter your PIN to confirm.
                  </div>
                </div>
              </div>
            </div>
          </section>
          <section className="card rv" style={{ padding: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <div>
                <h2 className="d" style={{ margin: "0", fontSize: "24px", fontWeight: "700" }}>
                  Possible matches for your lost report
                </h2>
                <div style={{ fontSize: "13.5px", color: "#56655C", marginTop: "4px" }}>
                  Lost report R4M-L-4790 · Tecno smartphone · Moi Avenue, 29 Nov
                </div>
              </div>
              <a href="/report-lost" className="btn btn-g">
                Edit report
              </a>
            </div>
            <div style={{ marginTop: "18px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
              <a href="/item/R4M-717HER" className="mini">
                <div className="ph" style={{ width: "64px", height: "64px", borderRadius: "14px", flex: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="26" height="40" viewBox="0 0 26 40" aria-hidden="true">
                    <rect x="1" y="1" width="24" height="38" rx="5" fill="#151817" />
                    <rect x="3" y="4" width="20" height="32" rx="3" fill="#2A3D52" />
                  </svg>
                </div>
                <div style={{ flex: "1", minWidth: "0" }}>
                  <div style={{ fontWeight: "800" }}>
                    Tecno Spark smartphone
                  </div>
                  <div style={{ fontSize: "13px", color: "#56655C" }}>
                    Moi Avenue · Starehe · Found 30 Nov
                  </div>
                  <span className="pill" style={{ marginTop: "6px", background: "#E3EFE6", color: "#0B3B26" }}>
                    Strong match
                  </span>
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B3B26" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
              <a href="/item/R4M-717HER" className="mini">
                <div className="ph" style={{ width: "64px", height: "64px", borderRadius: "14px", flex: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="26" height="40" viewBox="0 0 26 40" aria-hidden="true">
                    <rect x="1" y="1" width="24" height="38" rx="5" fill="#3A3F44" />
                    <rect x="3" y="4" width="20" height="32" rx="3" fill="#56708A" />
                  </svg>
                </div>
                <div style={{ flex: "1", minWidth: "0" }}>
                  <div style={{ fontWeight: "800" }}>
                    Smartphone, grey
                  </div>
                  <div style={{ fontSize: "13px", color: "#56655C" }}>
                    Kencom · Starehe · Found 1 Dec
                  </div>
                  <span className="pill" style={{ marginTop: "6px", background: "#F3EEE2", color: "#5C4A1E" }}>
                    Possible match
                  </span>
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B3B26" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </section>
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
