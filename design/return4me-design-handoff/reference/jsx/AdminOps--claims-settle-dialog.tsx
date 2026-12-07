// GENERATED from mockup-source/AdminOps.dc.html, state "claims-settle-dialog". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AdminOpsClaimsSettleDialogReference() {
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
          <a href="#" /* onClick -> n_overview.go */>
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
          <a href="#" className="on" /* onClick -> n_ledger.go */>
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
              {/* bind: S.group */}{"Finance & Payments"}
            </span>
            <span style={{ color: "#B9B09A" }}>
              /
            </span>
            <span style={{ fontWeight: "800" }}>
              {/* bind: S.title */}Ledger
            </span>
            <span className="pill" style={{ marginLeft: "auto", background: "#E3EFE6", color: "#16834A", border: "1px solid #8CC2A0" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22A05A" }} />
              Signed in as Amina · re-check on money actions
            </span>
          </div>
          <div className="rv" key="ledger">
            <h1 className="d" style={{ margin: "0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: S.title */}Ledger
            </h1>
            <p style={{ margin: "6px 0 0", color: "#3D4D44", maxWidth: "760px", lineHeight: "1.55" }}>
              {/* bind: S.sub */}Settlements waiting for approval or payout, and the most recent ledger transactions. Recording an approval does not pay the claim; payout is a separate, re-authenticated step.
            </p>
          </div>
          <div className="rv d1" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px" }}>
            <div className="kp">
              <b>
                {/* bind: k.l */}PENDING SETTLEMENTS
              </b>
              <span style={{ color: "#B65410" }}>
                {/* bind: k.v */}5
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}AUTO-PAYOUT DUE
              </b>
              <span>
                {/* bind: k.v */}2
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}NEEDS MANUAL RECOVERY
              </b>
              <span style={{ color: "#B42318" }}>
                {/* bind: k.v */}1
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}PLATFORM SHARE HELD
              </b>
              <span>
                {/* bind: k.v */}KES 3,150
              </span>
            </div>
          </div>
          <div className="rv d2" style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center", padding: "12px", borderRadius: "18px", background: "#fff", border: "1px solid #E4DDCC" }}>
            <div style={{ position: "relative", flex: "1 1 240px" }}>
              <span style={{ position: "absolute", left: "14px", top: "14px", color: "#6B786F" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </span>
              <input className="in" style={{ paddingLeft: "42px" }} placeholder="Search by reference or claim" aria-label="Search" />
            </div>
            <button className="chip on" /* onClick -> c.go */>
              {/* bind: c.label */}All
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Automatic payout due
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Blocked
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Payout processing
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Completed
            </button>
            <select className="in" style={{ width: "auto", minWidth: "150px" }} aria-label="Period">
              <option>
                Last 30 days
              </option>
              <option>
                Last 7 days
              </option>
              <option>
                Today
              </option>
              <option>
                This year
              </option>
            </select>
            <button className="btn btn-g">
              Export CSV
            </button>
          </div>
          <div className="rv d3" style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-start" }}>
            <div style={{ flex: "1 1 640px", minWidth: "0", background: "#fff", border: "1px solid #E4DDCC", borderRadius: "22px", overflow: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>
                      {/* bind: h */}Reference
                    </th>
                    <th>
                      {/* bind: h */}Kind
                    </th>
                    <th>
                      {/* bind: h */}Claim
                    </th>
                    <th>
                      {/* bind: h */}Amount (KES)
                    </th>
                    <th>
                      {/* bind: h */}Settle time
                    </th>
                    <th>
                      {/* bind: h */}Stage
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr tabIndex="0" aria-selected="true" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}SET-2201
                    </td>
                    <td>
                      {/* bind: c.t */}Settlement
                    </td>
                    <td>
                      {/* bind: c.t */}CLM-4821
                    </td>
                    <td>
                      {/* bind: c.t */}300
                    </td>
                    <td>
                      {/* bind: c.t */}In 2 h
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#FCE9D6", color: "#8A3E0B" }}>
                        {/* bind: c.pill */}Automatic payout due
                      </span>
                    </td>
                  </tr>
                  <tr tabIndex="0" aria-selected="" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}SET-2200
                    </td>
                    <td>
                      {/* bind: c.t */}Settlement
                    </td>
                    <td>
                      {/* bind: c.t */}CLM-4802
                    </td>
                    <td>
                      {/* bind: c.t */}300
                    </td>
                    <td>
                      {/* bind: c.t */}No settle time set
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#FDF1EF", color: "#B42318" }}>
                        {/* bind: c.pill */}Blocked
                      </span>
                    </td>
                  </tr>
                  <tr tabIndex="0" aria-selected="" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}SET-2196
                    </td>
                    <td>
                      {/* bind: c.t */}Settlement
                    </td>
                    <td>
                      {/* bind: c.t */}CLM-4790
                    </td>
                    <td>
                      {/* bind: c.t */}300
                    </td>
                    <td>
                      {/* bind: c.t */}Past
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#EFE9DB", color: "#3D4D44" }}>
                        {/* bind: c.pill */}Payout processing
                      </span>
                    </td>
                  </tr>
                  <tr tabIndex="0" aria-selected="" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}TX-9931
                    </td>
                    <td>
                      {/* bind: c.t */}Transaction
                    </td>
                    <td>
                      {/* bind: c.t */}CLM-4821
                    </td>
                    <td>
                      {/* bind: c.t */}+300
                    </td>
                    <td>
                      {/* bind: c.t */}—
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                        {/* bind: c.pill */}Completed
                      </span>
                    </td>
                  </tr>
                  <tr tabIndex="0" aria-selected="" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}TX-9932
                    </td>
                    <td>
                      {/* bind: c.t */}Transaction
                    </td>
                    <td>
                      {/* bind: c.t */}CLM-4821
                    </td>
                    <td>
                      {/* bind: c.t */}-99
                    </td>
                    <td>
                      {/* bind: c.t */}—
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                        {/* bind: c.pill */}Completed
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", fontSize: "13px", color: "#56655C", borderTop: "1px solid #EFE9DB" }}>
                <span>
                  {/* bind: rowCount */}5 of 5 shown
                </span>
                <span style={{ display: "flex", gap: "6px" }}>
                  <button className="btn btn-g" style={{ minHeight: "36px", padding: "0 12px" }} disabled>
                    Previous
                  </button>
                  <button className="btn btn-g" style={{ minHeight: "36px", padding: "0 12px" }}>
                    Next
                  </button>
                </span>
              </div>
            </div>
            <aside className="slide" key="SET-2201" style={{ flex: "0 1 300px", minWidth: "280px", width: "100%", background: "#fff", border: "1px solid #E4DDCC", borderRadius: "22px", padding: "22px", display: "flex", flexDirection: "column", gap: "14px" }} aria-label="Details">
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div>
                  <div className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                    {/* bind: d.id */}SET-2201
                  </div>
                  <h2 className="d" style={{ margin: "2px 0 0", fontSize: "24px", fontWeight: "800", lineHeight: "1.1" }}>
                    {/* bind: d.title */}SET-2201
                  </h2>
                </div>
                <span className="pill" style={{ background: "#FCE9D6", color: "#8A3E0B" }}>
                  {/* bind: d.status */}Automatic payout due
                </span>
              </div>
              <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(96px, 120px) minmax(0, 1fr)", gap: "8px 14px", fontSize: "13.5px", overflowWrap: "anywhere" }}>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Reference
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}SET-2201
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Kind
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Settlement
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Claim
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}CLM-4821
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Amount (KES)
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}300
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Settle time
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}In 2 h
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Stage
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Automatic payout due
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Approved total
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}KES 300
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Finder
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}KES 99
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Agent
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}KES 75
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Platform (retained)
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}KES 126
                </dd>
              </dl>
              <div className="bn n-warn" style={{ fontSize: "13px" }}>
                {/* bind: d.note */}The settlement worker records approval and initiates payout when all checks pass. No routine admin action is required.
              </div>
              <div>
                <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", marginBottom: "6px" }}>
                  HISTORY
                </div>
                <div className="chk">
                  <span className="ok" style={{ background: "#EFE9DB", color: "#3D4D44", fontSize: "10px" }}>
                    ●
                  </span>
                  <div>
                    <div style={{ fontWeight: "700" }}>
                      {/* bind: e.text */}Status: Automatic payout due
                    </div>
                    <div style={{ fontSize: "12px", color: "#56655C" }}>
                      {/* bind: e.at */}Today
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button className="btn btn-g" style={{ minHeight: "44px" }} /* onClick -> a.go */>
                  {/* bind: a.label */}Record manual approval
                </button>
                <button className="btn btn-p" style={{ minHeight: "44px" }} /* onClick -> a.go */>
                  {/* bind: a.label */}{"Manual approve & pay"}
                </button>
              </div>
            </aside>
          </div>
        </main>
      </div>
      <div className="scrim" /* onClick -> closeDlg */>
        <form className="dlg" role="dialog" aria-modal="true" aria-label="Manual approve and pay" /* onClick -> stop */>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <span style={{ width: "40px", height: "40px", borderRadius: "12px", display: "grid", placeItems: "center", flex: "none" }}>
              {/* bind: dlg.icon */}KES
            </span>
            <h2 className="d" style={{ margin: "0", fontSize: "24px", fontWeight: "800" }}>
              {/* bind: dlg.title */}Manual approve and pay
            </h2>
          </div>
          <p style={{ margin: "0", fontSize: "14px", lineHeight: "1.6", color: "#3D4D44" }}>
            {/* bind: dlg.body */}This pays the finder and the agent for this claim and cannot be undone. The server refuses it if the approval and payout rows do not match.
          </p>
          <dl style={{ margin: "0", padding: "14px 16px", borderRadius: "14px", background: "#F7F4EC", display: "grid", gridTemplateColumns: "1fr auto", gap: "8px 16px", fontSize: "14px" }}>
            <dt style={{ color: "#56655C" }}>
              {/* bind: p.k */}Claim fee received
            </dt>
            <dd className="m" style={{ margin: "0", fontWeight: "700", textAlign: "right" }}>
              {/* bind: p.v */}KES 300
            </dd>
            <dt style={{ color: "#56655C" }}>
              {/* bind: p.k */}Finder (33%)
            </dt>
            <dd className="m" style={{ margin: "0", fontWeight: "700", textAlign: "right" }}>
              {/* bind: p.v */}KES 99
            </dd>
            <dt style={{ color: "#56655C" }}>
              {/* bind: p.k */}Agent (25%)
            </dt>
            <dd className="m" style={{ margin: "0", fontWeight: "700", textAlign: "right" }}>
              {/* bind: p.v */}KES 75
            </dd>
            <dt style={{ color: "#56655C" }}>
              {/* bind: p.k */}Platform (42%, retained)
            </dt>
            <dd className="m" style={{ margin: "0", fontWeight: "700", textAlign: "right" }}>
              {/* bind: p.v */}KES 126
            </dd>
          </dl>
          <p style={{ margin: "0", fontSize: "12px", color: "#56655C" }}>
            Sample figures. The real amounts come from the server.
          </p>
          <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", fontWeight: "800" }}>
            Reason (kept in the audit log)
            <input className="in" placeholder="At least 5 characters" defaultValue="" /* onInput -> setReason */ />
          </label>
          <div className="bn n-warn" style={{ fontSize: "13px" }}>
            Money and access actions ask for your password again, even though you are signed in.
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", fontWeight: "800" }}>
            Confirm your password
            <input className="in" type="password" placeholder="Admin password" />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", fontWeight: "800" }}>
            2-step code
            <input className="in m" inputMode="numeric" placeholder="••••••" style={{ letterSpacing: ".3em" }} />
          </label>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "flex-end", marginTop: "4px" }}>
            <button type="button" className="btn btn-g" /* onClick -> closeDlg */>
              Cancel
            </button>
            <button type="button" className="btn btn-o" disabled /* onClick -> confirm */>
              {/* bind: dlg.btn */}Approve and pay
            </button>
          </div>
        </form>
      </div>
    </div>
    </>
  );
}
