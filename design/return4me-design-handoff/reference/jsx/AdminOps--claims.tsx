// GENERATED from mockup-source/AdminOps.dc.html, state "claims". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AdminOpsClaimsReference() {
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
          <a href="#" className="on" /* onClick -> n_claims.go */>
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
              {/* bind: S.group */}{"Finance & Payments"}
            </span>
            <span style={{ color: "#B9B09A" }}>
              /
            </span>
            <span style={{ fontWeight: "800" }}>
              {/* bind: S.title */}Claims
            </span>
            <span className="pill" style={{ marginLeft: "auto", background: "#E3EFE6", color: "#16834A", border: "1px solid #8CC2A0" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22A05A" }} />
              Signed in as Amina · re-check on money actions
            </span>
          </div>
          <div className="rv" key="claims">
            <h1 className="d" style={{ margin: "0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: S.title */}Claims
            </h1>
            <p style={{ margin: "6px 0 0", color: "#3D4D44", maxWidth: "760px", lineHeight: "1.55" }}>
              {/* bind: S.sub */}Every claim with its payment and dispute state. Search runs on the server and filters stay applied across pages. This view is read-only; settlement happens in the Ledger.
            </p>
          </div>
          <div className="rv d1" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px" }}>
            <div className="kp">
              <b>
                {/* bind: k.l */}CLAIMS
              </b>
              <span>
                {/* bind: k.v */}412
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}NOT PAID
              </b>
              <span style={{ color: "#B65410" }}>
                {/* bind: k.v */}3
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}OPEN DISPUTES
              </b>
              <span style={{ color: "#B42318" }}>
                {/* bind: k.v */}1
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}FLAGGED
              </b>
              <span>
                {/* bind: k.v */}2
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
              <input className="in" style={{ paddingLeft: "42px" }} placeholder="Search by claim ID, claimant phone or item ID" aria-label="Search" />
            </div>
            <button className="chip on" /* onClick -> c.go */>
              {/* bind: c.label */}All
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Paid
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Not paid
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Open dispute
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Resolved
            </button>
            <select className="in" style={{ width: "auto", minWidth: "150px" }} aria-label="Search by">
              <option>
                {/* bind: o.o */}Claim ID
              </option>
              <option>
                {/* bind: o.o */}Claimant phone
              </option>
              <option>
                {/* bind: o.o */}Item ID
              </option>
            </select>
            <select className="in" style={{ width: "auto", minWidth: "150px" }} aria-label="Payment">
              <option>
                {/* bind: o.o */}Paid or not paid
              </option>
              <option>
                {/* bind: o.o */}Paid
              </option>
              <option>
                {/* bind: o.o */}Not paid
              </option>
            </select>
            <select className="in" style={{ width: "auto", minWidth: "150px" }} aria-label="Dispute">
              <option>
                {/* bind: o.o */}Any dispute state
              </option>
              <option>
                {/* bind: o.o */}No dispute
              </option>
              <option>
                {/* bind: o.o */}Open
              </option>
              <option>
                {/* bind: o.o */}Resolved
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
                      {/* bind: h */}Claim ID
                    </th>
                    <th>
                      {/* bind: h */}Claimant
                    </th>
                    <th>
                      {/* bind: h */}Payment
                    </th>
                    <th>
                      {/* bind: h */}Dispute
                    </th>
                    <th>
                      {/* bind: h */}Flags
                    </th>
                    <th>
                      {/* bind: h */}Created
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr tabIndex="0" aria-selected="true" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}CLM-4821
                    </td>
                    <td>
                      {/* bind: c.t */}0712 ••• 345
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                        {/* bind: c.pill */}Paid
                      </span>
                    </td>
                    <td>
                      {/* bind: c.t */}No dispute
                    </td>
                    <td>
                      {/* bind: c.t */}Sensitive document
                    </td>
                    <td>
                      {/* bind: c.t */}6 Dec
                    </td>
                  </tr>
                  <tr tabIndex="0" aria-selected="" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}CLM-4820
                    </td>
                    <td>
                      {/* bind: c.t */}0733 ••• 901
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#FCE9D6", color: "#8A3E0B" }}>
                        {/* bind: c.pill */}Not paid
                      </span>
                    </td>
                    <td>
                      {/* bind: c.t */}No dispute
                    </td>
                    <td>
                      {" "}
                    </td>
                    <td>
                      {/* bind: c.t */}6 Dec
                    </td>
                  </tr>
                  <tr tabIndex="0" aria-selected="" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}CLM-4817
                    </td>
                    <td>
                      {/* bind: c.t */}0711 ••• 220
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#FDF1EF", color: "#B42318" }}>
                        {/* bind: c.pill */}Open dispute
                      </span>
                    </td>
                    <td>
                      {/* bind: c.t */}Open
                    </td>
                    <td>
                      {/* bind: c.t */}Flagged for review
                    </td>
                    <td>
                      {/* bind: c.t */}5 Dec
                    </td>
                  </tr>
                  <tr tabIndex="0" aria-selected="" /* onClick -> r.pick */>
                    <td style={{ fontWeight: "800" }}>
                      {/* bind: c.t */}CLM-4809
                    </td>
                    <td>
                      {/* bind: c.t */}0720 ••• 118
                    </td>
                    <td>
                      {" "}
                      <span className="pill" style={{ background: "#EFE9DB", color: "#3D4D44" }}>
                        {/* bind: c.pill */}Resolved
                      </span>
                    </td>
                    <td>
                      {/* bind: c.t */}Resolved
                    </td>
                    <td>
                      {" "}
                    </td>
                    <td>
                      {/* bind: c.t */}2 Dec
                    </td>
                  </tr>
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", fontSize: "13px", color: "#56655C", borderTop: "1px solid #EFE9DB" }}>
                <span>
                  {/* bind: rowCount */}4 of 4 shown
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
            <aside className="slide" key="CLM-4821" style={{ flex: "0 1 300px", minWidth: "280px", width: "100%", background: "#fff", border: "1px solid #E4DDCC", borderRadius: "22px", padding: "22px", display: "flex", flexDirection: "column", gap: "14px" }} aria-label="Details">
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div>
                  <div className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                    {/* bind: d.id */}CLM-4821
                  </div>
                  <h2 className="d" style={{ margin: "2px 0 0", fontSize: "24px", fontWeight: "800", lineHeight: "1.1" }}>
                    {/* bind: d.title */}CLM-4821
                  </h2>
                </div>
                <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                  {/* bind: d.status */}Paid
                </span>
              </div>
              <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(96px, 120px) minmax(0, 1fr)", gap: "8px 14px", fontSize: "13.5px", overflowWrap: "anywhere" }}>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Claim ID
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}CLM-4821
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Claimant
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}0712 ••• 345
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Payment
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Paid
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Dispute
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}No dispute
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Flags
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Sensitive document
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Created
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}6 Dec
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Item ID
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}R4M-342KFJ
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Category
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}National ID Card
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Item status
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Claimed
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Identifying detail
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}ID ends ••17
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Agent confirmed
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Yes, 6 Dec 15:02
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Business
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Starehe Stationers
                </dd>
                <dt style={{ color: "#56655C" }}>
                  {/* bind: p.k */}Financial stage
                </dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>
                  {/* bind: p.v */}Listed under Pending Settlements
                </dd>
              </dl>
              <div className="bn n-ok" style={{ fontSize: "13px" }}>
                {/* bind: d.note */}Handover photo is on file. Sensitive document: no public photo.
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
                      {/* bind: e.text */}Status: Paid
                    </div>
                    <div style={{ fontSize: "12px", color: "#56655C" }}>
                      {/* bind: e.at */}Today
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button className="btn btn-p" style={{ minHeight: "44px" }} /* onClick -> a.go */>
                  {/* bind: a.label */}Open settlement row
                </button>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
    </>
  );
}
