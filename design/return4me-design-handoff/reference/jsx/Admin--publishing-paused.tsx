// GENERATED from mockup-source/Admin.dc.html, state "publishing-paused". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AdminPublishingPausedReference() {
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
      <div className="wrap" style={{ paddingTop: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
        <div className="sw off" style={{ padding: "16px 18px" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B3B26" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16" />
            <circle cx="5" cy="19" r="1.5" />
          </svg>
          <span style={{ fontWeight: "800", fontSize: "16px" }}>
            Social media publishing
          </span>
          <span className="pill" style={{ background: "#FDF1EF", color: "#B42318", border: "1px solid #F1C4BE" }}>
            {/* bind: pubState */}Paused
          </span>
          <button className="btn btn-r" style={{ marginLeft: "auto", background: "#0B3B26" }} /* onClick -> togPub */>
            {/* bind: pubBtn */}Resume publishing
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
          <div className="sw">
            <div style={{ flex: "1", minWidth: "0" }}>
              <div style={{ fontWeight: "800", fontSize: "14.5px" }}>
                {/* bind: w.label */}New reports
              </div>
              <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#16834A" }}>
                {/* bind: w.state */}Active
              </div>
            </div>
            <button className="tg on" aria-label="Pause new reports" aria-pressed="true" /* onClick -> w.toggle */>
              <i />
            </button>
          </div>
          <div className="sw">
            <div style={{ flex: "1", minWidth: "0" }}>
              <div style={{ fontWeight: "800", fontSize: "14.5px" }}>
                {/* bind: w.label */}New claims
              </div>
              <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#16834A" }}>
                {/* bind: w.state */}Active
              </div>
            </div>
            <button className="tg on" aria-label="Pause new claims" aria-pressed="true" /* onClick -> w.toggle */>
              <i />
            </button>
          </div>
          <div className="sw">
            <div style={{ flex: "1", minWidth: "0" }}>
              <div style={{ fontWeight: "800", fontSize: "14.5px" }}>
                {/* bind: w.label */}Payments
              </div>
              <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#16834A" }}>
                {/* bind: w.state */}Active
              </div>
            </div>
            <button className="tg on" aria-label="Pause payments" aria-pressed="true" /* onClick -> w.toggle */>
              <i />
            </button>
          </div>
          <div className="sw">
            <div style={{ flex: "1", minWidth: "0" }}>
              <div style={{ fontWeight: "800", fontSize: "14.5px" }}>
                {/* bind: w.label */}Payouts
              </div>
              <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#16834A" }}>
                {/* bind: w.state */}Active
              </div>
            </div>
            <button className="tg on" aria-label="Pause payouts" aria-pressed="true" /* onClick -> w.toggle */>
              <i />
            </button>
          </div>
          <div className="sw">
            <div style={{ flex: "1", minWidth: "0" }}>
              <div style={{ fontWeight: "800", fontSize: "14.5px" }}>
                {/* bind: w.label */}Handovers
              </div>
              <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#16834A" }}>
                {/* bind: w.state */}Active
              </div>
            </div>
            <button className="tg on" aria-label="Pause handovers" aria-pressed="true" /* onClick -> w.toggle */>
              <i />
            </button>
          </div>
        </div>
        <div className="rv" style={{ padding: "14px 18px", borderRadius: "16px", background: "#FDF1EF", border: "1px solid #F1C4BE", color: "#7A1A12", fontWeight: "600", fontSize: "14px" }}>
          {/* bind: Paused: {{ pausedList }}. New activity of that kind is blocked until you resume it. */}Paused: social media publishing. New activity of that kind is blocked until you resume it.
        </div>
      </div>
      <div className="wrap" style={{ paddingTop: "22px", display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
        <nav className="side" aria-label="Admin sections" style={{ flex: "1 1 260px", maxWidth: "100%" }}>
          <div className="g">
            OVERVIEW
          </div>
          <a href="#" className="on">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
            </svg>
            Overview
          </a>
          <div className="g">
            {"FINANCE & PAYMENTS"}
          </div>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <rect x="5" y="4" width="14" height="17" rx="2" />
              <path d="M9 9h6M9 13h6M9 17h4" />
            </svg>
            Claims
          </a>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="9" cy="9" r="6" />
              <path d="M15.5 9.5A6 6 0 1 1 9.5 15.5" />
            </svg>
            Ledger
          </a>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01" />
            </svg>
            {"Disputes & Refunds"}
          </a>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
            Payout Integrity
            <span className="bd">
              12
            </span>
          </a>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M22 12h-4l-3 8L9 4l-3 8H2" />
            </svg>
            Payment Webhooks
          </a>
          <div className="g">
            RECOVERY OPERATIONS
          </div>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="9" cy="8" r="4" />
              <path d="M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3" />
            </svg>
            Agent Hub
          </a>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8" />
            </svg>
            Found Items
          </a>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M21 8 12 3 3 8v8l9 5 9-5zM12 9v4M12 16h.01" />
            </svg>
            Stranded Items
          </a>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            Lost Reports
          </a>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M9 15l2 2 4-4" />
            </svg>
            Manual Review
            <span className="bd">
              3
            </span>
          </a>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
            </svg>
            Notification Outbox
          </a>
          <div className="g">
            PUBLISHING
          </div>
          <a href="#">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M22 12h-4l-3 8L9 4l-3 8H2" />
            </svg>
            Publication Activity
          </a>
        </nav>
        <main style={{ flex: "999 1 640px", minWidth: "0", display: "flex", flexDirection: "column", gap: "22px" }}>
          <div style={{ padding: "14px 18px", borderRadius: "18px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <span className="pill" style={{ background: "#EFE9DB", color: "#3D4D44", letterSpacing: ".1em" }}>
              ADMIN
            </span>
            <span style={{ color: "#B9B09A" }}>
              /
            </span>
            <span style={{ fontWeight: "800" }}>
              Overview
            </span>
            <span style={{ marginLeft: "auto", fontSize: "13px", color: "#56655C" }}>
              {/* bind: Last updated {{ updated }} */}Last updated 10:32:12 AM
            </span>
            <button className="btn btn-g" /* onClick -> refresh */>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: "rotate(0deg)", transition: "transform .8s cubic-bezier(.2,.7,.2,1)" }}>
                <path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />
              </svg>
              Refresh overview
            </button>
          </div>
          <div className="rv">
            <h1 className="d" style={{ margin: "0", fontSize: "46px", fontWeight: "800", color: "#0B3B26" }}>
              Overview
            </h1>
            <p style={{ margin: "6px 0 0", color: "#3D4D44" }}>
              Monitor platform activity, recovery performance and operational health.
            </p>
          </div>
          <section className="rv d1" style={{ position: "relative", overflow: "hidden", padding: "34px", borderRadius: "26px", background: "#0B3B26", color: "#fff", display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "center" }}>
            <span className="ringa" style={{ right: "-60px", bottom: "-120px", width: "300px", height: "300px" }} aria-hidden="true" />
            <span className="ringa" style={{ right: "-60px", bottom: "-120px", width: "300px", height: "300px", animationDelay: "1.6s" }} aria-hidden="true" />
            <div style={{ flex: "1 1 360px", position: "relative" }}>
              <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".14em", color: "#F5A25C" }}>
                RETURN4ME OPERATIONS
              </div>
              <h2 className="d" style={{ margin: "10px 0 0", fontSize: "38px", lineHeight: "1.05", fontWeight: "800" }}>
                Your operational overview
              </h2>
              <p style={{ margin: "10px 0 0", color: "#CFE3D6", lineHeight: "1.6", maxWidth: "480px" }}>
                Prioritise recovery work, monitor financial exposure and review the latest platform activity from one place.
              </p>
            </div>
            <div style={{ position: "relative", display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <a href="#" className="btn btn-l">
                Review agents
                <svg className="arr" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
              <a href="#" className="btn btn-l">
                Open claims
                <svg className="arr" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
              <a href="#" className="btn btn-l">
                View ledger
                <svg className="arr" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </section>
          <div className="rv d2" style={{ padding: "18px 20px", borderRadius: "18px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ flex: "1", minWidth: "240px" }}>
              <div style={{ fontWeight: "800" }}>
                Publication activity
              </div>
              <div style={{ fontSize: "13.5px", color: "#56655C" }}>
                Review posts awaiting approval, platform outcomes and publication history. Each platform needs its own admin approval.
              </div>
            </div>
            <a href="#" className="btn btn-g">
              Open publication activity
            </a>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "6px" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B65410" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 9v4M12 17h.01" />
              <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
            </svg>
            <span style={{ fontWeight: "800", letterSpacing: ".1em", fontSize: "13px" }}>
              NEEDS ATTENTION
            </span>
            <span style={{ fontSize: "13.5px", color: "#56655C" }}>
              Work waiting on an administrator right now.
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "14px" }}>
            <div className="att rv">
              <span className="k">
                PENDING AGENT APPROVALS
              </span>
              <span className="n d">
                0
              </span>
              <span style={{ fontSize: "13.5px", color: "#56655C" }}>
                Agent applications waiting for a decision.
              </span>
              <a href="#">
                Review agents
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
            <div className="att rv d1">
              <span className="k">
                SETTLEMENTS AWAITING ACTION
              </span>
              <span className="n d">
                0
              </span>
              <span style={{ fontSize: "13.5px", color: "#56655C" }}>
                4 payout activity recorded · 2 need review
              </span>
              <a href="#">
                Open settlements
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
            <div className="att rv d2" style={{ borderColor: "#F0D3B4" }}>
              <span className="k">
                ITEMS FLAGGED FOR REVIEW
              </span>
              <span className="n d" style={{ color: "#B65410" }}>
                3
              </span>
              <span style={{ fontSize: "13.5px", color: "#56655C" }}>
                Listings with low-confidence or missing details waiting for a manual check.
              </span>
              <a href="#">
                Open review queue
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
            <div className="att rv d3">
              <span className="k">
                OPEN DISPUTES
              </span>
              <span className="n d">
                0
              </span>
              <span style={{ fontSize: "13.5px", color: "#56655C" }}>
                Disputes with no recorded resolution yet.
              </span>
              <a href="#">
                Review disputes
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
            <div className="att rv d4" style={{ gridColumn: "span 2", background: "#FBF3E8", borderColor: "#EA7A1C" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
                <span className="k" style={{ color: "#8A3E0B" }}>
                  UNRESOLVED PAYOUTS
                </span>
                <span className="pill" style={{ background: "#fff", color: "#8A3E0B", border: "1px solid #EA7A1C" }}>
                  Needs provider check
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "16px", flexWrap: "wrap" }}>
                <span className="n d">
                  12
                </span>
                <span className="d" style={{ fontSize: "24px", fontWeight: "700", color: "#8A3E0B" }}>
                  KES 660.00
                </span>
              </div>
              <span style={{ fontSize: "13.5px", color: "#5C2A06", lineHeight: "1.55" }}>
                Neither confirmed paid nor safe to resend automatically. Verify each row with the provider before taking action.
              </span>
              <a href="#" style={{ color: "#8A3E0B" }}>
                Open payout integrity
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </div>
          <section className="rv" style={{ borderRadius: "22px", background: "#fff", border: "1px solid #E4DDCC", overflow: "hidden" }}>
            <div style={{ padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <h2 className="d" style={{ margin: "0", fontSize: "22px", fontWeight: "700" }}>
                Recent found items
              </h2>
              <a href="/lost" className="btn btn-g">
                Open found items
              </a>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>
                      Code
                    </th>
                    <th>
                      Item
                    </th>
                    <th>
                      Location
                    </th>
                    <th>
                      Held by
                    </th>
                    <th>
                      Reported
                    </th>
                    <th>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="m">
                      R4M-717HER
                    </td>
                    <td style={{ fontWeight: "700" }}>
                      Paper Punch
                    </td>
                    <td>
                      Westgate Mall Reception · Westlands
                    </td>
                    <td>
                      Furusato Japanese Restaurant
                    </td>
                    <td>
                      1 Dec 2026, 16:58
                    </td>
                    <td>
                      <span className="pill" style={{ background: "#E3EFE6", color: "#0B3B26" }}>
                        With approved agent
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="m">
                      R4M-801YAI
                    </td>
                    <td style={{ fontWeight: "700" }}>
                      TV Remote
                    </td>
                    <td>
                      Kiambiu · Kamukunji
                    </td>
                    <td>
                      Mustafa innerwears
                    </td>
                    <td>
                      9 Oct 2026, 23:42
                    </td>
                    <td>
                      <span className="pill" style={{ background: "#E3EFE6", color: "#0B3B26" }}>
                        With approved agent
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
    </>
  );
}
