// GENERATED from mockup-source/AdminOps.dc.html, state "audit-log". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AdminOpsAuditLogReference() {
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
          <a href="#" className="on" /* onClick -> n_audit.go */>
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
              {/* bind: S.group */}{"Security & Access"}
            </span>
            <span style={{ color: "#B9B09A" }}>
              /
            </span>
            <span style={{ fontWeight: "800" }}>
              {/* bind: S.title */}Audit Log
            </span>
            <span className="pill" style={{ marginLeft: "auto", background: "#E3EFE6", color: "#16834A", border: "1px solid #8CC2A0" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22A05A" }} />
              Signed in as Amina · re-check on money actions
            </span>
          </div>
          <div className="rv" key="audit">
            <h1 className="d" style={{ margin: "0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: S.title */}Audit Log
            </h1>
            <p style={{ margin: "6px 0 0", color: "#3D4D44", maxWidth: "760px", lineHeight: "1.55" }}>
              {/* bind: S.sub */}A permanent record of every sensitive action. Choose a window size and an action code, then apply the filter. Entries cannot be edited or deleted.
            </p>
          </div>
          <div className="rv d1" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px" }}>
            <div className="kp">
              <b>
                {/* bind: k.l */}ACTIONS, 7 DAYS
              </b>
              <span>
                {/* bind: k.v */}412
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}MONEY ACTIONS
              </b>
              <span>
                {/* bind: k.v */}38
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}DENIED
              </b>
              <span style={{ color: "#B42318" }}>
                {/* bind: k.v */}3
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}RETENTION
              </b>
              <span>
                {/* bind: k.v */}7 years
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
              <input className="in" style={{ paddingLeft: "42px" }} placeholder="Filter by action code" aria-label="Search" />
            </div>
            <button className="chip on" /* onClick -> c.go */>
              {/* bind: c.label */}All
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Success
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Denied
            </button>
            <select className="in" style={{ width: "auto", minWidth: "150px" }} aria-label="Window size">
              <option>
                {/* bind: o.o */}50 entries
              </option>
              <option>
                {/* bind: o.o */}100 entries
              </option>
              <option>
                {/* bind: o.o */}200 entries
              </option>
            </select>
            <select className="in" style={{ width: "auto", minWidth: "150px" }} aria-label="Action code">
              <option>
                {/* bind: o.o */}Any action
              </option>
              <option>
                {/* bind: o.o */}SETTLEMENT_APPROVED
              </option>
              <option>
                {/* bind: o.o */}ITEM_WITHDRAWN
              </option>
              <option>
                {/* bind: o.o */}AGENT_SUSPENDED
              </option>
              <option>
                {/* bind: o.o */}CONFIGURATION
              </option>
            </select>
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
                      {/* bind: h */}Time
                    </th>
                    <th>
                      {/* bind: h */}Admin
                    </th>
                    <th>
                      {/* bind: h */}Action code
                    </th>
                    <th>
                      {/* bind: h */}Target
                    </th>
                    <th>
                      {/* bind: h */}Reason
                    </th>
                    <th>
                      {/* bind: h */}Result
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr tabIndex="0" aria-selected="true" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}Today 10:44
                    </td>
                    <td>
                      {/* bind: c.t */}Amina Yusuf
                    </td>
                    <td>
                      {/* bind: c.t */}SETTLEMENT_APPROVED
                    </td>
                    <td>
                      {/* bind: c.t */}CLM-4821
                    </td>
                    <td>
                      {/* bind: c.t */}Handover confirmed
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                        {/* bind: c.pill */}Success
                      </span>
                    </td>
                  </tr>
                  <tr tabIndex="0" aria-selected="" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}Today 10:31
                    </td>
                    <td>
                      {/* bind: c.t */}Amina Yusuf
                    </td>
                    <td>
                      {/* bind: c.t */}ITEM_WITHDRAWN
                    </td>
                    <td>
                      {/* bind: c.t */}R4M-718WMI
                    </td>
                    <td>
                      {/* bind: c.t */}Handed over
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                        {/* bind: c.pill */}Success
                      </span>
                    </td>
                  </tr>
                  <tr tabIndex="0" aria-selected="" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}Today 09:58
                    </td>
                    <td>
                      {/* bind: c.t */}Amina Yusuf
                    </td>
                    <td>
                      {/* bind: c.t */}CONFIGURATION
                    </td>
                    <td>
                      {/* bind: c.t */}CAT-02
                    </td>
                    <td>
                      {/* bind: c.t */}—
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#FDF1EF", color: "#B42318" }}>
                        {/* bind: c.pill */}Denied
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", fontSize: "13px", color: "#56655C", borderTop: "1px solid #EFE9DB" }}>
                <span>
                  {/* bind: rowCount */}3 of 3 shown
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
            <aside className="slide" key="AUD-30881" style={{ flex: "0 1 300px", minWidth: "280px", width: "100%", background: "#fff", border: "1px solid #E4DDCC", borderRadius: "22px", padding: "22px", display: "flex", flexDirection: "column", gap: "14px" }} aria-label="Details">
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div>
                  <div className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                    {/* bind: d.id */}AUD-30881
                  </div>
                  <h2 className="d" style={{ margin: "2px 0 0", fontSize: "24px", fontWeight: "800", lineHeight: "1.1" }}>
                    {/* bind: d.title */}Today 10:44
                  </h2>
                </div>
                <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                  {/* bind: d.status */}Success
                </span>
              </div>
              <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(96px, 120px) minmax(0, 1fr)", gap: "8px 14px", fontSize: "13.5px", overflowWrap: "anywhere" }}>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Time
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Today 10:44
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Admin
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Amina Yusuf
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Action code
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}SETTLEMENT_APPROVED
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Target
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}CLM-4821
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Reason
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Handover confirmed
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Result
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Success
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}IP address
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}102.•••.•••.41
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Re-authenticated
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Yes
                </dd>
              </dl>
              <div className="bn n-neu" style={{ fontSize: "13px" }}>
                {/* bind: d.note */}Entries are permanent.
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
                      {/* bind: e.text */}Status: Success
                    </div>
                    <div style={{ fontSize: "12px", color: "#56655C" }}>
                      {/* bind: e.at */}Today
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }} />
            </aside>
          </div>
        </main>
      </div>
    </div>
    </>
  );
}
