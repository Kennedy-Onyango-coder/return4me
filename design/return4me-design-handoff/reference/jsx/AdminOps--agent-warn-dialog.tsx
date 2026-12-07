// GENERATED from mockup-source/AdminOps.dc.html, state "agent-warn-dialog". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AdminOpsAgentWarnDialogReference() {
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
          <a href="#" className="on" /* onClick -> n_agents.go */>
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
              {/* bind: S.group */}Recovery Operations
            </span>
            <span style={{ color: "#B9B09A" }}>
              /
            </span>
            <span style={{ fontWeight: "800" }}>
              {/* bind: S.title */}Agent Hub
            </span>
            <span className="pill" style={{ marginLeft: "auto", background: "#E3EFE6", color: "#16834A", border: "1px solid #8CC2A0" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22A05A" }} />
              Signed in as Amina · re-check on money actions
            </span>
          </div>
          <div className="rv" key="agents">
            <h1 className="d" style={{ margin: "0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: S.title */}Agent Hub
            </h1>
            <p style={{ margin: "6px 0 0", color: "#3D4D44", maxWidth: "760px", lineHeight: "1.55" }}>
              {/* bind: S.sub */}Every agent hub: applications, active hubs and suspensions. Open an agent to see all their details, verification photos, rating, earnings and the items they hold.
            </p>
          </div>
          <div className="rv d1" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px" }}>
            <div className="kp">
              <b>
                {/* bind: k.l */}ALL AGENTS
              </b>
              <span>
                {/* bind: k.v */}48
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}PENDING APPROVAL
              </b>
              <span style={{ color: "#B65410" }}>
                {/* bind: k.v */}3
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}ACTIVE HUBS
              </b>
              <span>
                {/* bind: k.v */}44
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}SUSPENDED HUBS
              </b>
              <span style={{ color: "#B42318" }}>
                {/* bind: k.v */}1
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
              <input className="in" style={{ paddingLeft: "42px" }} placeholder="Search by business name, phone, email, till…" aria-label="Search" />
            </div>
            <button className="chip on" /* onClick -> c.go */>
              {/* bind: c.label */}All
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Pending approval
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Active
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Suspended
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
          <div className="rv" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
              <button className="btn btn-g" /* onClick -> pg.back */>
                ← Back to list
              </button>
              <span className="m" style={{ color: "#56655C" }}>
                {/* bind: pg.id */}AGT-0014
              </span>
              <span className="pill" style={{ background: "#E3EFE6", color: "#16834A" }}>
                {/* bind: pg.status */}Active
              </span>
            </div>
            <h2 className="d" style={{ margin: "0", fontSize: "36px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: pg.title */}Furusato Japanese Restaurant
            </h2>
            <div className="bn n-ok">
              {/* bind: pg.bannerText */}Active hub. 3 items in custody.
            </div>
            <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", alignItems: "flex-start" }}>
              <div style={{ flex: "1 1 520px", minWidth: "0", display: "flex", flexDirection: "column", gap: "16px" }}>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    {/* bind: b.h */}Agent contact details
                  </div>
                  <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(130px, 210px) minmax(0, 1fr)", gap: "9px 16px", fontSize: "14px", overflowWrap: "anywhere" }}>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Business name
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Furusato Japanese Restaurant
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Contact phone
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}0722 123 410
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Contact email
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}furusato@example.co.ke
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Date registered
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}2 Oct 2026, 11:20
                    </dd>
                  </dl>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    {/* bind: b.h */}Physical coordinates
                  </div>
                  <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(130px, 210px) minmax(0, 1fr)", gap: "9px 16px", fontSize: "14px", overflowWrap: "anywhere" }}>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Full address
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Off General Mathenge Roundabout, Westlands, Nairobi
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Latitude
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}-1.265300
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Longitude
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}36.803900
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Map
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}View on Google Maps
                    </dd>
                  </dl>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    {/* bind: b.h */}Service geography
                  </div>
                  <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(130px, 210px) minmax(0, 1fr)", gap: "9px 16px", fontSize: "14px", overflowWrap: "anywhere" }}>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}County / Sub-county
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Nairobi City / Westlands
                    </dd>
                  </dl>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    {/* bind: b.h */}Financials, rating and warnings
                  </div>
                  <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(130px, 210px) minmax(0, 1fr)", gap: "9px 16px", fontSize: "14px", overflowWrap: "anywhere" }}>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Payout method
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Till Number
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}M-Pesa target
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}5••••21
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Refundable security deposit
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}KES 2,000
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Rating score
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}4.7 (38 ratings)
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Total earned
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}KES 6,150
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Owed (not yet paid)
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}KES 450
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Warnings
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}1 · “Late drop-off confirmation” · 12 Nov
                    </dd>
                  </dl>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    Items held by this hub
                  </div>
                  <div className="chk" style={{ alignItems: "center" }}>
                    <span className="m" style={{ fontWeight: "600", minWidth: "110px" }}>
                      {/* bind: h.ref */}R4M-717HER
                    </span>
                    <b style={{ flex: "1" }}>
                      {/* bind: h.title */}Paper Punch
                    </b>
                    <span className="pill" style={{ background: "#EFE9DB", color: "#3D4D44" }}>
                      {/* bind: h.st */}At agent station
                    </span>
                    <span className="help">
                      {/* bind: h.d */}5 days
                    </span>
                  </div>
                  <div className="chk" style={{ alignItems: "center" }}>
                    <span className="m" style={{ fontWeight: "600", minWidth: "110px" }}>
                      {/* bind: h.ref */}R4M-342KFJ
                    </span>
                    <b style={{ flex: "1" }}>
                      {/* bind: h.title */}National ID Card
                    </b>
                    <span className="pill" style={{ background: "#EFE9DB", color: "#3D4D44" }}>
                      {/* bind: h.st */}At agent station
                    </span>
                    <span className="help">
                      {/* bind: h.d */}2 days
                    </span>
                  </div>
                  <div className="chk" style={{ alignItems: "center" }}>
                    <span className="m" style={{ fontWeight: "600", minWidth: "110px" }}>
                      {/* bind: h.ref */}R4M-655TFJ
                    </span>
                    <b style={{ flex: "1" }}>
                      {/* bind: h.title */}Backpack
                    </b>
                    <span className="pill" style={{ background: "#EFE9DB", color: "#3D4D44" }}>
                      {/* bind: h.st */}Awaiting drop-off
                    </span>
                    <span className="help">
                      {/* bind: h.d */}1 day
                    </span>
                  </div>
                </section>
              </div>
              <div style={{ flex: "1 1 320px", display: "flex", flexDirection: "column", gap: "16px" }}>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    Photos
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
                    <div>
                      <div style={{ position: "relative", width: "100%", aspectRatio: "4/3", borderRadius: "16px", overflow: "hidden", display: "grid", placeItems: "center", background: "#EFE9DB" }}>
                        <svg viewBox="0 0 160 120" width="82%" aria-hidden="true">
                          <rect x="10" y="40" width="140" height="70" fill="#D8CDB4" />
                          <rect x="10" y="22" width="140" height="22" fill="#0B3B26" />
                          <rect x="24" y="58" width="40" height="52" fill="#8FB7A0" />
                          <rect x="78" y="58" width="58" height="30" fill="#F7F4EC" />
                        </svg>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginTop: "8px" }}>
                        <b style={{ fontSize: "13px" }}>
                          {/* bind: f.label */}Shop / business location front
                        </b>
                        <button className="btn btn-g" style={{ minHeight: "36px", padding: "0 12px", fontSize: "13px" }} /* onClick -> f.zoomIt */>
                          Zoom view
                        </button>
                      </div>
                    </div>
                    <div>
                      <div style={{ position: "relative", width: "100%", aspectRatio: "4/3", borderRadius: "16px", overflow: "hidden", display: "grid", placeItems: "center", background: "#EFE9DB" }}>
                        <svg viewBox="0 0 160 100" width="78%" aria-hidden="true">
                          <rect x="4" y="4" width="152" height="92" rx="10" fill="#F7F4EC" stroke="#145236" strokeWidth="3" />
                          <rect x="16" y="22" width="36" height="46" rx="6" fill="#8FB7A0" />
                          <rect x="62" y="24" width="72" height="7" rx="3" fill="#145236" />
                          <rect x="62" y="40" width="56" height="7" rx="3" fill="#145236" />
                          <rect x="62" y="56" width="40" height="7" rx="3" fill="#145236" />
                        </svg>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginTop: "8px" }}>
                        <b style={{ fontSize: "13px" }}>
                          {/* bind: f.label */}National ID document photo
                        </b>
                        <button className="btn btn-g" style={{ minHeight: "36px", padding: "0 12px", fontSize: "13px" }} /* onClick -> f.zoomIt */>
                          Zoom view
                        </button>
                      </div>
                    </div>
                  </div>
                  <p className="help" style={{ margin: "12px 0 0" }}>
                    {/* bind: pg.photoNote */}Verification photos. Visible to administrators only. Never shown publicly.
                  </p>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    Actions
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button className="btn btn-g" style={{ minHeight: "44px" }} /* onClick -> a.go */>
                      {/* bind: a.label */}Issue warning
                    </button>
                    <button className="btn btn-r" style={{ minHeight: "44px" }} /* onClick -> a.go */>
                      {/* bind: a.label */}Suspend agent
                    </button>
                  </div>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "6px" }}>
                    History
                  </div>
                  <div className="chk">
                    <span className="ok" style={{ background: "#EFE9DB", color: "#3D4D44", fontSize: "10px" }}>
                      ●
                    </span>
                    <div>
                      <div style={{ fontWeight: "700" }}>
                        {/* bind: e.text */}Application received
                      </div>
                      <div className="help">
                        {/* bind: e.at */}2 Oct
                      </div>
                    </div>
                  </div>
                  <div className="chk">
                    <span className="ok" style={{ background: "#EFE9DB", color: "#3D4D44", fontSize: "10px" }}>
                      ●
                    </span>
                    <div>
                      <div style={{ fontWeight: "700" }}>
                        {/* bind: e.text */}Approved by Amina Yusuf
                      </div>
                      <div className="help">
                        {/* bind: e.at */}4 Oct
                      </div>
                    </div>
                  </div>
                  <div className="chk">
                    <span className="ok" style={{ background: "#EFE9DB", color: "#3D4D44", fontSize: "10px" }}>
                      ●
                    </span>
                    <div>
                      <div style={{ fontWeight: "700" }}>
                        {/* bind: e.text */}Warning issued: late drop-off confirmation
                      </div>
                      <div className="help">
                        {/* bind: e.at */}12 Nov
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </main>
      </div>
      <div className="scrim" /* onClick -> closeDlg */>
        <form className="dlg" role="dialog" aria-modal="true" aria-label="Issue agent warning" /* onClick -> stop */>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <span style={{ width: "40px", height: "40px", borderRadius: "12px", display: "grid", placeItems: "center", flex: "none" }}>
              {/* bind: dlg.icon */}!
            </span>
            <h2 className="d" style={{ margin: "0", fontSize: "24px", fontWeight: "800" }}>
              {/* bind: dlg.title */}Issue agent warning
            </h2>
          </div>
          <p style={{ margin: "0", fontSize: "14px", lineHeight: "1.6", color: "#3D4D44" }}>
            {/* bind: dlg.body */}A warning is never recorded without a reason. The agent sees it in their portal.
          </p>
          <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", fontWeight: "800" }}>
            Reason (kept in the audit log)
            <input className="in" placeholder="At least 5 characters" defaultValue="" /* onInput -> setReason */ />
          </label>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "flex-end", marginTop: "4px" }}>
            <button type="button" className="btn btn-g" /* onClick -> closeDlg */>
              Cancel
            </button>
            <button type="button" className="btn btn-o" disabled /* onClick -> confirm */>
              {/* bind: dlg.btn */}Issue warning
            </button>
          </div>
        </form>
      </div>
    </div>
    </>
  );
}
