// GENERATED from mockup-source/AdminOps.dc.html, state "overview". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AdminOpsOverviewReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden", paddingBottom: "60px" }}>
      <header style={{ background: "#0B3B26", color: "#fff" }}>
        <div className="wrap" style={{ display: "flex", alignItems: "center", gap: "16px", minHeight: "76px", flexWrap: "wrap", paddingTop: "10px", paddingBottom: "10px" }}>
          <a href="/" style={{ background: "#fff", borderRadius: "12px", padding: "7px 10px" }} aria-label="Return4me home">
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: "30px", width: "auto" }} />
          </a>
          <span className="d" style={{ fontSize: "20px", fontWeight: "700" }}>
            Admin Console
          </span>
          <div style={{ marginLeft: "auto", display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <span className="pill" style={{ background: "rgba(255,255,255,.1)", color: "#fff", border: "1px solid rgba(255,255,255,.2)" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
              </svg>
              return4me_admin · role admin
            </span>
            <button aria-label="Switch appearance" style={{ width: "44px", height: "44px", borderRadius: "50%", border: "0", background: "#fff", color: "#0B3B26", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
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
      <div className="wrap" style={{ paddingTop: "24px", display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
        <nav className="side" aria-label="Admin sections" style={{ flex: "1 1 260px", maxWidth: "100%" }}>
          <div className="g">
            OVERVIEW
          </div>
          <a href="#" className="on" /* onClick -> n_overview.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
            </svg>
            Overview
          </a>
          <div className="g">
            {"FINANCE & PAYMENTS"}
          </div>
          <a href="#" /* onClick -> n_claims.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="4" width="14" height="17" rx="2" />
              <path d="M9 9h6M9 13h6M9 17h4" />
            </svg>
            Claims
          </a>
          <a href="#" /* onClick -> n_ledger.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="9" cy="9" r="6" />
              <path d="M15.5 9.5A6 6 0 1 1 9.5 15.5" />
            </svg>
            Ledger
          </a>
          <a href="#" /* onClick -> n_disputes.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01" />
            </svg>
            {"Disputes & Refunds"}
            <span className="bd">
              {/* bind: n_disputes.badge */}1
            </span>
          </a>
          <a href="#" /* onClick -> n_payout.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
            Payout Integrity
            <span className="bd">
              {/* bind: n_payout.badge */}2
            </span>
          </a>
          <a href="#" /* onClick -> n_webhooks.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 12h-4l-3 8L9 4l-3 8H2" />
            </svg>
            Payment Webhooks
          </a>
          <div className="g">
            RECOVERY OPERATIONS
          </div>
          <a href="#" /* onClick -> n_agents.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="9" cy="8" r="4" />
              <path d="M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3" />
            </svg>
            Agent Hub
            <span className="bd">
              {/* bind: n_agents.badge */}3
            </span>
          </a>
          <a href="#" /* onClick -> n_found.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8" />
            </svg>
            Found Items
          </a>
          <a href="#" /* onClick -> n_stranded.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 8 12 3 3 8v8l9 5 9-5zM12 9v4M12 16h.01" />
            </svg>
            Stranded Items
          </a>
          <a href="#" /* onClick -> n_lost.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            Lost Reports
          </a>
          <a href="#" /* onClick -> n_review.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M9 15l2 2 4-4" />
            </svg>
            Manual Review
            <span className="bd">
              {/* bind: n_review.badge */}4
            </span>
          </a>
          <a href="#" /* onClick -> n_outbox.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
            </svg>
            Notification Outbox
          </a>
          <div className="g">
            PUBLISHING
          </div>
          <a href="/console">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 12h-4l-3 8L9 4l-3 8H2" />
            </svg>
            Publication Activity
          </a>
          <div className="g">
            PLATFORM SETTINGS
          </div>
          <a href="#" /* onClick -> n_categories.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01" />
            </svg>
            {"Categories & Fees"}
          </a>
          <a href="#" /* onClick -> n_strikes.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3 2 20h20zM12 10v4M12 17h.01" />
            </svg>
            Payment Strikes
          </a>
          <div className="g">
            {"SECURITY & ACCESS"}
          </div>
          <a href="#" /* onClick -> n_admins.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
            </svg>
            Administrators
          </a>
          <a href="#" /* onClick -> n_audit.go */>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 5h6M9 12h6M9 16h4" />
            </svg>
            Audit Log
          </a>
        </nav>
        <main style={{ flex: "999 1 640px", minWidth: "0", display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ padding: "14px 18px", borderRadius: "18px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <span className="pill" style={{ background: "#EFE9DB", color: "#3D4D44", letterSpacing: ".1em" }}>
              ADMIN
            </span>
            <span style={{ color: "#B9B09A" }}>
              /
            </span>
            <span style={{ color: "#56655C" }}>
              {/* bind: S.group */}Overview
            </span>
            <span style={{ color: "#B9B09A" }}>
              /
            </span>
            <span style={{ fontWeight: "800" }}>
              {/* bind: S.title */}Overview
            </span>
            <span className="pill" style={{ marginLeft: "auto", background: "#E3EFE6", color: "#16834A", border: "1px solid #8CC2A0" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22A05A" }} />
              Signed in as Amina · re-check on money actions
            </span>
          </div>
          <div className="rv" key="overview">
            <h1 className="d" style={{ margin: "0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: S.title */}Overview
            </h1>
            <p style={{ margin: "6px 0 0", color: "#3D4D44", maxWidth: "760px", lineHeight: "1.55" }}>
              {/* bind: S.sub */}What needs you today, where the money is, and what just happened.
            </p>
          </div>
          <div className="rv" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", padding: "12px 16px", borderRadius: "16px", background: "#fff", border: "1px solid #E4DDCC" }}>
              <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22A05A" }} />
                Snapshot read 1 minute ago
              </span>
              <span className="help">
                Figures refresh when you open this page and every few minutes.
              </span>
              <button className="btn btn-g" style={{ marginLeft: "auto", minHeight: "40px" }}>
                Refresh
              </button>
            </div>
            <section className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "8px" }}>
                <h2 className="d" style={{ margin: "0", fontSize: "26px" }}>
                  Needs attention
                </h2>
                <span className="help">
                  Everything waiting for an administrator.
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px", marginTop: "14px" }}>
                <div className="kp">
                  <b>
                    PENDING AGENT APPROVALS
                  </b>
                  <span style={{ color: "#B65410" }}>
                    3
                  </span>
                  <div className="help">
                    Agent applications waiting for a decision.
                  </div>
                  <button className="btn btn-g" style={{ minHeight: "40px", marginTop: "8px" }} /* onClick -> ov.agents */>
                    Review agents
                  </button>
                </div>
                <div className="kp">
                  <b>
                    OPEN DISPUTES
                  </b>
                  <span style={{ color: "#B42318" }}>
                    1
                  </span>
                  <div className="help">
                    Disputes with no recorded resolution yet.
                  </div>
                  <button className="btn btn-g" style={{ minHeight: "40px", marginTop: "8px" }} /* onClick -> ov.disputes */>
                    Review disputes
                  </button>
                </div>
                <div className="kp">
                  <b>
                    ITEMS FLAGGED FOR REVIEW
                  </b>
                  <span style={{ color: "#B65410" }}>
                    4
                  </span>
                  <div className="help">
                    Active found items needing a human decision.
                  </div>
                  <button className="btn btn-g" style={{ minHeight: "40px", marginTop: "8px" }} /* onClick -> ov.review */>
                    Open review queue
                  </button>
                </div>
                <div className="kp">
                  <b>
                    SETTLEMENTS AWAITING ACTION
                  </b>
                  <span>
                    5
                  </span>
                  <div className="help">
                    Handovers in the settlement review or payout queue.
                  </div>
                  <button className="btn btn-g" style={{ minHeight: "40px", marginTop: "8px" }} /* onClick -> ov.ledger */>
                    Open settlements
                  </button>
                </div>
                <div className="kp">
                  <b>
                    UNRESOLVED PAYOUTS
                  </b>
                  <span style={{ color: "#B42318" }}>
                    1
                  </span>
                  <div className="help">
                    Needs a provider check before it can be closed.
                  </div>
                  <button className="btn btn-g" style={{ minHeight: "40px", marginTop: "8px" }} /* onClick -> ov.payout */>
                    Open payout integrity
                  </button>
                </div>
              </div>
            </section>
            <section className="card">
              <h2 className="d" style={{ margin: "0", fontSize: "26px" }}>
                Financial position
              </h2>
              <p className="help" style={{ margin: "4px 0 0" }}>
                Money in flight and money held. Platform share is retained and is never paid to a recipient.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px", marginTop: "14px" }}>
                <div className="kp">
                  <b>
                    FUNDS HELD (NOT YET PAID OUT)
                  </b>
                  <span>
                    KES 38,400
                  </span>
                </div>
                <div className="kp">
                  <b>
                    CLAIMS IN ESCROW
                  </b>
                  <span>
                    12
                  </span>
                </div>
                <div className="kp">
                  <b>
                    ESCROW FUNDS HELD
                  </b>
                  <span>
                    KES 3,600
                  </span>
                </div>
                <div className="kp">
                  <b>
                    AWAITING PAYOUT
                  </b>
                  <span>
                    KES 1,800
                  </span>
                </div>
                <div className="kp">
                  <b>
                    PAYOUT IN FLIGHT
                  </b>
                  <span>
                    KES 600
                  </span>
                </div>
                <div className="kp">
                  <b>
                    HUBS THAT CANNOT BE PAID
                  </b>
                  <span style={{ color: "#B42318" }}>
                    2
                  </span>
                </div>
                <div className="kp">
                  <b>
                    ACTIVE HOLDING ITEMS
                  </b>
                  <span>
                    86
                  </span>
                </div>
                <div className="kp">
                  <b>
                    PENDING AGENTS
                  </b>
                  <span style={{ color: "#B65410" }}>
                    3
                  </span>
                </div>
              </div>
            </section>
            <section className="card" style={{ padding: "0", overflow: "hidden" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 22px", flexWrap: "wrap", gap: "8px" }}>
                <div>
                  <h2 className="d" style={{ margin: "0", fontSize: "26px" }}>
                    Recent platform activity
                  </h2>
                  <div className="help">
                    The five most recent platform ledger entries
                  </div>
                </div>
                <button className="btn btn-g" /* onClick -> ov.ledger */>
                  Open ledger
                </button>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>
                      Reference
                    </th>
                    <th>
                      Kind
                    </th>
                    <th>
                      Amount (KES)
                    </th>
                    <th>
                      Status
                    </th>
                    <th>
                      When
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <b>
                        TX-9932
                      </b>
                    </td>
                    <td>
                      Finder payout
                    </td>
                    <td>
                      -99
                    </td>
                    <td>
                      <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                        Completed
                      </span>
                    </td>
                    <td>
                      Today 10:44
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <b>
                        TX-9931
                      </b>
                    </td>
                    <td>
                      Claim fee
                    </td>
                    <td>
                      +300
                    </td>
                    <td>
                      <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                        Completed
                      </span>
                    </td>
                    <td>
                      Today 10:42
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <b>
                        TX-9930
                      </b>
                    </td>
                    <td>
                      Agent payout
                    </td>
                    <td>
                      -75
                    </td>
                    <td>
                      <span className="pill" style={{ background: "#FCE9D6", color: "#8A3E0B" }}>
                        In flight
                      </span>
                    </td>
                    <td>
                      Today 10:40
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <b>
                        TX-9927
                      </b>
                    </td>
                    <td>
                      Claim fee
                    </td>
                    <td>
                      +300
                    </td>
                    <td>
                      <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                        Completed
                      </span>
                    </td>
                    <td>
                      Today 09:58
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <b>
                        TX-9921
                      </b>
                    </td>
                    <td>
                      Refund
                    </td>
                    <td>
                      -300
                    </td>
                    <td>
                      <span className="pill" style={{ background: "#EFE9DB", color: "#3D4D44" }}>
                        Refunding
                      </span>
                    </td>
                    <td>
                      Yesterday
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>
        </main>
      </div>
    </div>
    </>
  );
}
