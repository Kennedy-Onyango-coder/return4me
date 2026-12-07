// GENERATED from mockup-source/AdminOps.dc.html, state "found-reassign-dialog". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function AdminOpsFoundReassignDialogReference() {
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
          <a href="#" className="on" /* onClick -> n_found.go */>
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
              {/* bind: S.title */}Found Items
            </span>
            <span className="pill" style={{ marginLeft: "auto", background: "#E3EFE6", color: "#16834A", border: "1px solid #8CC2A0" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22A05A" }} />
              Signed in as Amina · re-check on money actions
            </span>
          </div>
          <div className="rv" key="found">
            <h1 className="d" style={{ margin: "0", fontSize: "44px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: S.title */}Found Items
            </h1>
            <p style={{ margin: "6px 0 0", color: "#3D4D44", maxWidth: "760px", lineHeight: "1.55" }}>
              {/* bind: S.sub */}Every item a finder reported, with full photos (including sensitive documents, visible to administrators only), custody, and the review status. Open an item to edit details, reassign the hub, hold, withdraw or archive it.
            </p>
          </div>
          <div className="rv d1" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px" }}>
            <div className="kp">
              <b>
                {/* bind: k.l */}ITEMS IN OPERATIONS
              </b>
              <span>
                {/* bind: k.v */}98
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}AT AGENT STATION
              </b>
              <span>
                {/* bind: k.v */}86
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}FLAGGED
              </b>
              <span style={{ color: "#B65410" }}>
                {/* bind: k.v */}2
              </span>
            </div>
            <div className="kp">
              <b>
                {/* bind: k.l */}LEGAL HOLD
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
              <input className="in" style={{ paddingLeft: "42px" }} placeholder="Search by code, OCR info, location, phone…" aria-label="Search" />
            </div>
            <button className="chip on" /* onClick -> c.go */>
              {/* bind: c.label */}All
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}At agent station
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Flagged
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Legal hold
            </button>
            <button className="chip" /* onClick -> c.go */>
              {/* bind: c.label */}Claimed
            </button>
            <select className="in" style={{ width: "auto", minWidth: "150px" }} aria-label="Category">
              <option>
                {/* bind: o.o */}All Categories
              </option>
              <option>
                {/* bind: o.o */}National ID Card
              </option>
              <option>
                {/* bind: o.o */}Phones
              </option>
              <option>
                {/* bind: o.o */}Other
              </option>
            </select>
            <select className="in" style={{ width: "auto", minWidth: "150px" }} aria-label="Review status">
              <option>
                {/* bind: o.o */}All Items
              </option>
              <option>
                {/* bind: o.o */}Normal
              </option>
              <option>
                {/* bind: o.o */}Flagged
              </option>
              <option>
                {/* bind: o.o */}Suspected Stolen
              </option>
              <option>
                {/* bind: o.o */}Legal Hold
              </option>
            </select>
            <select className="in" style={{ width: "auto", minWidth: "150px" }} aria-label="Record view">
              <option>
                {/* bind: o.o */}Active workspace
              </option>
              <option>
                {/* bind: o.o */}Withdrawn listings
              </option>
              <option>
                {/* bind: o.o */}Archived records
              </option>
              <option>
                {/* bind: o.o */}All records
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
          <div className="rv" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
              <button className="btn btn-g" /* onClick -> pg.back */>
                ← Back to list
              </button>
              <span className="m" style={{ color: "#56655C" }}>
                {/* bind: pg.id */}R4M-801YAI
              </span>
              <span className="pill" style={{ background: "#FCE9D6", color: "#8A3E0B" }}>
                {/* bind: pg.status */}Flagged
              </span>
            </div>
            <h2 className="d" style={{ margin: "0", fontSize: "36px", fontWeight: "800", color: "#0B3B26" }}>
              {/* bind: pg.title */}TV remote
            </h2>
            <div className="bn n-warn">
              {/* bind: pg.bannerText */}Flagged for review: no agent could be assigned. Fix details or reassign the hub.
            </div>
            <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", alignItems: "flex-start" }}>
              <div style={{ flex: "1 1 520px", minWidth: "0", display: "flex", flexDirection: "column", gap: "16px" }}>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    {/* bind: b.h */}Item details
                  </div>
                  <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(130px, 210px) minmax(0, 1fr)", gap: "9px 16px", fontSize: "14px", overflowWrap: "anywhere" }}>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Reference
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}R4M-342KFJ
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Category
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}National ID Card (sensitive document)
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Description
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Kenyan ID card found at the stage.
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Location
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Kencom Stage, Starehe, Nairobi City
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Date reported
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}5 Dec 2026, 14:05
                    </dd>
                  </dl>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    {/* bind: b.h */}Document identity (admin view)
                  </div>
                  <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(130px, 210px) minmax(0, 1fr)", gap: "9px 16px", fontSize: "14px", overflowWrap: "anywhere" }}>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Document identifier
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Stored securely for matching (HMAC only)
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Extracted name
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Jane Wanjiru Kamau
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Verified name
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}J•••• W•••• K••••
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Institution / Qualification / Year of issue
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Not provided
                    </dd>
                  </dl>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    {/* bind: b.h */}Finder information
                  </div>
                  <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(130px, 210px) minmax(0, 1fr)", gap: "9px 16px", fontSize: "14px", overflowWrap: "anywhere" }}>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Phone
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}0712 345 678
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Reputation
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Good · 4 reports · 0 rejected
                    </dd>
                  </dl>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    {/* bind: b.h */}Assigned physical agent station
                  </div>
                  <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(130px, 210px) minmax(0, 1fr)", gap: "9px 16px", fontSize: "14px", overflowWrap: "anywhere" }}>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Hub
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Starehe Stationers
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Address
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}Moi Avenue, Starehe
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Phone
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}0733 410 220
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Reputation
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}4.5 (21 ratings)
                    </dd>
                  </dl>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    {/* bind: b.h */}Locked pricing
                  </div>
                  <dl style={{ margin: "0", display: "grid", gridTemplateColumns: "minmax(130px, 210px) minmax(0, 1fr)", gap: "9px 16px", fontSize: "14px", overflowWrap: "anywhere" }}>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Total fee
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}KES 300
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Finder share
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}KES 99 (33%)
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Agent share
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}KES 75 (25%)
                    </dd>
                    <dt style={{ color: "#56655C" }}>
                      {/* bind: p.k */}Platform share
                    </dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>
                      {/* bind: p.v */}KES 126 (42%)
                    </dd>
                  </dl>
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
                        <svg viewBox="0 0 160 100" width="78%" aria-hidden="true">
                          <rect x="4" y="4" width="152" height="92" rx="10" fill="#F7F4EC" stroke="#145236" strokeWidth="3" />
                          <rect x="16" y="22" width="36" height="46" rx="6" fill="#8FB7A0" />
                          <rect x="62" y="24" width="72" height="7" rx="3" fill="#145236" />
                          <rect x="62" y="40" width="56" height="7" rx="3" fill="#145236" />
                          <rect x="62" y="56" width="40" height="7" rx="3" fill="#145236" />
                        </svg>
                        <span style={{ position: "absolute", left: "8px", top: "8px", display: "inline-flex", gap: "5px", alignItems: "center", padding: "4px 9px", borderRadius: "999px", background: "#0B3B26", color: "#F5B37A", fontSize: "11px", fontWeight: "800" }}>
                          Sensitive · admins only
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginTop: "8px" }}>
                        <b style={{ fontSize: "13px" }}>
                          {/* bind: f.label */}Uploaded photo (full size)
                        </b>
                        <button className="btn btn-g" style={{ minHeight: "36px", padding: "0 12px", fontSize: "13px" }} /* onClick -> f.zoomIt */>
                          Zoom view
                        </button>
                      </div>
                    </div>
                  </div>
                  <p className="help" style={{ margin: "12px 0 0" }}>
                    {/* bind: pg.photoNote */}Administrators see the full photo, including sensitive documents. Visible to administrators only. Never shown publicly.
                  </p>
                </section>
                <section className="card" style={{ padding: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "800", letterSpacing: ".1em", color: "#56655C", textTransform: "uppercase", marginBottom: "10px" }}>
                    Actions
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button className="btn btn-p" style={{ minHeight: "44px" }} /* onClick -> a.go */>
                      {/* bind: a.label */}Fix details / Reassign hub
                    </button>
                    <button className="btn btn-g" style={{ minHeight: "44px" }} /* onClick -> a.go */>
                      {/* bind: a.label */}Open the Manual Review queue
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
                        {/* bind: e.text */}Reported by finder, matched to Starehe Stationers
                      </div>
                      <div className="help">
                        {/* bind: e.at */}5 Dec 14:05
                      </div>
                    </div>
                  </div>
                  <div className="chk">
                    <span className="ok" style={{ background: "#EFE9DB", color: "#3D4D44", fontSize: "10px" }}>
                      ●
                    </span>
                    <div>
                      <div style={{ fontWeight: "700" }}>
                        {/* bind: e.text */}Dropped off, code confirmed by agent
                      </div>
                      <div className="help">
                        {/* bind: e.at */}5 Dec 16:30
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
        <form className="dlg" role="dialog" aria-modal="true" aria-label="Edit details and reassign hub" /* onClick -> stop */>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <span style={{ width: "40px", height: "40px", borderRadius: "12px", display: "grid", placeItems: "center", flex: "none" }}>
              {/* bind: dlg.icon */}✓
            </span>
            <h2 className="d" style={{ margin: "0", fontSize: "24px", fontWeight: "800" }}>
              {/* bind: dlg.title */}Edit details and reassign hub
            </h2>
          </div>
          <p style={{ margin: "0", fontSize: "14px", lineHeight: "1.6", color: "#3D4D44" }}>
            {/* bind: dlg.body */}Correct the details and choose the hub that holds the item. The reason is stored with the assignment record.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxHeight: "38vh", overflow: "auto" }}>
            <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: "800" }}>
              {/* bind: f.l */}Item name
              <input className="in" placeholder="TV remote" />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: "800" }}>
              {/* bind: f.l */}Description
              <input className="in" placeholder="Black Vitron remote" />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: "800" }}>
              {/* bind: f.l */}Assigned hub
              <select className="in">
                <option>
                  {/* bind: o.o */}Furusato Japanese Restaurant
                </option>
                <option>
                  {/* bind: o.o */}Starehe Stationers
                </option>
                <option>
                  {/* bind: o.o */}Westlands Cyber Café
                </option>
                <option>
                  {/* bind: o.o */}Kasarani Phone Repair
                </option>
              </select>
            </label>
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", fontWeight: "800" }}>
            Reason (kept in the audit log)
            <input className="in" placeholder="At least 5 characters" defaultValue="" /* onInput -> setReason */ />
          </label>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "flex-end", marginTop: "4px" }}>
            <button type="button" className="btn btn-g" /* onClick -> closeDlg */>
              Cancel
            </button>
            <button type="button" className="btn btn-p" disabled /* onClick -> confirm */>
              {/* bind: dlg.btn */}Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
    </>
  );
}
