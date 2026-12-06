// GENERATED from mockup-source/Main.dc.html, state "default". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function MainDefaultReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden" }}>
      <header className="nav">
        <div className="wrap navin">
          <a href="/" aria-label="Return4me home">
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me — Find your way back" style={{ height: "42px", width: "auto" }} />
          </a>
          <nav className="links" aria-label="Main">
            <a href="/" className="on">
              Home
            </a>
            <a href="/lost">
              Browse found items
            </a>
            <a href="/report-lost">
              I Lost Something
            </a>
            <a href="/found">
              I Found Something
            </a>
            <a href="/become-an-agent">
              Become an Agent
            </a>
          </nav>
          <div className="acts">
            <button className="ib" aria-label="Switch to dark appearance">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            </button>
            <a href="/sign-in" className="btn btn-g">
              Sign in
            </a>
            <a href="/sign-in" className="btn btn-p">
              Register
            </a>
          </div>
        </div>
      </header>
      <section className="wrap" style={{ paddingTop: "28px" }}>
        <div style={{ position: "relative", borderRadius: "32px", overflow: "hidden", minHeight: "640px", display: "flex", alignItems: "center", background: "#0B3B26" }}>
          <img className="heroimg" src="/assets/return4me-hero-found-id-nairobi-1440w.webp" alt="A passer-by picking up a Kenyan national ID card from a Nairobi pavement" style={{ position: "absolute", inset: "0" }} />
          <div className="scrim" />
          <div style={{ position: "relative", padding: "64px", maxWidth: "700px", display: "flex", flexDirection: "column", gap: "24px", color: "#fff" }}>
            <div className="rv" style={{ display: "inline-flex", alignSelf: "flex-start", alignItems: "center", gap: "10px", padding: "8px 14px", borderRadius: "999px", background: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.2)", fontSize: "13px", fontWeight: "700" }}>
              <span className="dot" />
              {"Kenya's lost & found coordination platform"}
            </div>
            <h1 className="d rv d1" style={{ margin: "0", fontSize: "72px", lineHeight: ".98", fontWeight: "800" }}>
              Lost something?
              <br />
              <span style={{ color: "#F5A25C" }}>
                Find your way back.
              </span>
            </h1>
            <p className="rv d2" style={{ margin: "0", fontSize: "19px", lineHeight: "1.6", color: "#DCEBE1", maxWidth: "560px" }}>
              Report lost items, browse found items and collect yours from an approved agent near you. Document photos stay hidden and personal details stay masked.
            </p>
            <form className="search rv d3" action="Browse.dc.html" role="search">
              <label htmlFor="hq" style={{ position: "absolute", left: "-9999px" }}>
                Search found items
              </label>
              <div style={{ display: "flex", alignItems: "center", paddingLeft: "12px", color: "#6B786F" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </div>
              <input id="hq" className="in" placeholder="Name, ID number, plate number or item details" />
              <a href="/lost" className="btn btn-p" style={{ minHeight: "50px" }}>
                Search
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </form>
            <div className="rv d4" style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <a href="/report-lost" className="btn btn-o">
                I lost something
              </a>
              <a href="/found" className="btn btn-l">
                I found something
              </a>
            </div>
            <p className="rv d5" style={{ margin: "0", fontSize: "13px", color: "#A9C4B3" }}>
              Recovery is not guaranteed. Results are masked to protect privacy.
            </p>
          </div>
          <div className="bob" style={{ position: "absolute", right: "48px", top: "64px", width: "290px", padding: "16px", borderRadius: "18px", background: "rgba(255,255,255,.96)", boxShadow: "0 24px 50px -20px rgba(0,0,0,.5)", display: "flex", gap: "12px", alignItems: "center" }}>
            <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#E3EFE6", display: "flex", alignItems: "center", justifyContent: "center", color: "#0B3B26", flex: "none" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <path d="m3 9 2.5-5h13L21 9" />
                <path d="M12 13v4" />
              </svg>
            </div>
            <div style={{ minWidth: "0" }}>
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#B65410" }}>
                New found item
              </div>
              <div style={{ fontWeight: "800", fontSize: "15px" }}>
                Paper Punch
              </div>
              <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                With approved agent · Westlands
              </div>
            </div>
          </div>
          <div className="bob2" style={{ position: "absolute", right: "120px", bottom: "56px", width: "270px", padding: "16px", borderRadius: "18px", background: "#0B3B26", color: "#fff", border: "1px solid rgba(255,255,255,.18)", boxShadow: "0 24px 50px -20px rgba(0,0,0,.6)", display: "flex", gap: "12px", alignItems: "center" }}>
            <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "rgba(245,162,92,.18)", display: "flex", alignItems: "center", justifyContent: "center", color: "#F5A25C", flex: "none" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: "800", fontSize: "15px" }}>
                National ID Card
              </div>
              <div className="m" style={{ fontSize: "12.5px", color: "#A9C4B3" }}>
                J•••• W•••• · ••17
              </div>
              <div style={{ fontSize: "12px", color: "#A9C4B3" }}>
                Photo hidden for privacy
              </div>
            </div>
          </div>
        </div>
      </section>
      <section aria-label="Items people report" style={{ marginTop: "36px", padding: "18px 0", borderTop: "1px solid #E4DDCC", borderBottom: "1px solid #E4DDCC", overflow: "hidden", background: "#F1ECDF" }}>
        <div className="mq">
          <div className="mqi">
            National ID Card
            <i />
            Kenya Driving Licence
            <i />
            Vehicle Logbook
            <i />
            Travelling Passport
            <i />
            KCSE Certificates
            <i />
            Smartphones
            <i />
            Wallets
            <i />
            Bunch of Keys
            <i />
            Number Plates
            <i />
            Laptops
            <i />
            ATM Cards
            <i />
            Title Deeds
            <i />
            Backpacks
            <i />
            AirPods
            <i />
          </div>
          <div className="mqi" aria-hidden="true">
            National ID Card
            <i />
            Kenya Driving Licence
            <i />
            Vehicle Logbook
            <i />
            Travelling Passport
            <i />
            KCSE Certificates
            <i />
            Smartphones
            <i />
            Wallets
            <i />
            Bunch of Keys
            <i />
            Number Plates
            <i />
            Laptops
            <i />
            ATM Cards
            <i />
            Title Deeds
            <i />
            Backpacks
            <i />
            AirPods
            <i />
          </div>
        </div>
      </section>
      <section className="wrap" style={{ paddingTop: "110px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "24px", flexWrap: "wrap" }}>
          <div style={{ maxWidth: "640px", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="eyebrow">
              How it works
            </div>
            <h2 className="d" style={{ margin: "0", fontSize: "52px", lineHeight: "1.02", fontWeight: "800" }}>
              Three people. One safe handover.
            </h2>
          </div>
          <p style={{ margin: "0", maxWidth: "420px", fontSize: "16.5px", lineHeight: "1.65", color: "#3D4D44" }}>
            Items never change hands between strangers. Every handover happens at an approved agent who checks the owner's ID against the item.
          </p>
        </div>
        <div style={{ position: "relative", marginTop: "48px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
          <svg aria-hidden="true" width="100%" height="4" style={{ position: "absolute", top: "58px", left: "0", zIndex: "0" }}>
            <line x1="8%" y1="2" x2="92%" y2="2" stroke="#D9CBAE" strokeWidth="2" className="dashline" />
          </svg>
          <article className="step lift" style={{ zIndex: "1" }}>
            <div className="num" style={{ background: "#FCE9D6", color: "#B65410" }}>
              01
            </div>
            <h3 className="d" style={{ margin: "22px 0 0", fontSize: "26px", fontWeight: "700" }}>
              The finder
            </h3>
            <p style={{ margin: "8px 0 0", color: "#56655C", fontSize: "15px", lineHeight: "1.55" }}>
              Snaps a photo, reports it in under two minutes and drops it at an agent.
            </p>
            <ul>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Our system suggests the item type
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Gets a drop-off code for the agent
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Receives an M-Pesa reward on handover
              </li>
            </ul>
          </article>
          <article className="step lift" style={{ zIndex: "1" }}>
            <div className="num" style={{ background: "#0B3B26", color: "#fff" }}>
              02
            </div>
            <h3 className="d" style={{ margin: "22px 0 0", fontSize: "26px", fontWeight: "700" }}>
              The approved agent
            </h3>
            <p style={{ margin: "8px 0 0", color: "#56655C", fontSize: "15px", lineHeight: "1.55" }}>
              A verified partner shop that receives, holds and hands items over.
            </p>
            <ul>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Confirms the finder's drop-off code
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Verifies and lists the item
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Matches the owner's ID before release
              </li>
            </ul>
          </article>
          <article className="step lift" style={{ zIndex: "1" }}>
            <div className="num" style={{ background: "#E3EFE6", color: "#0B3B26" }}>
              03
            </div>
            <h3 className="d" style={{ margin: "22px 0 0", fontSize: "26px", fontWeight: "700" }}>
              The owner
            </h3>
            <p style={{ margin: "8px 0 0", color: "#56655C", fontSize: "15px", lineHeight: "1.55" }}>
              Searches or reports it lost, claims it and collects it in person.
            </p>
            <ul>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Gets alerted when a match appears
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Pays the recovery fee by M-Pesa
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Collects with a code and their ID
              </li>
            </ul>
          </article>
        </div>
      </section>
      <section className="wrap" style={{ paddingTop: "120px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "24px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="eyebrow">
              Recently found
            </div>
            <h2 className="d" style={{ margin: "0", fontSize: "52px", lineHeight: "1.02", fontWeight: "800" }}>
              Waiting for their owners
            </h2>
          </div>
          <a href="/lost" className="btn btn-g">
            Browse all found items
            <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>
        </div>
        <div style={{ marginTop: "40px", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "24px" }}>
          <a href="/item/R4M-717HER" className="icard lift">
            <div className="media ph">
              <svg className="obj" viewBox="0 0 200 140" width="100%" height="100%" aria-hidden="true">
                <ellipse cx="100" cy="118" rx="66" ry="8" fill="#000" opacity=".08" />
                <rect x="48" y="62" width="104" height="50" rx="10" fill="#1E5BB8" />
                <rect x="48" y="62" width="104" height="14" rx="7" fill="#2E72D6" />
                <path d="M62 62c0-18 76-18 76 0" fill="none" stroke="#1A3F7A" strokeWidth="10" strokeLinecap="round" />
                <circle cx="80" cy="96" r="5" fill="#0F2E5C" />
                <circle cx="120" cy="96" r="5" fill="#0F2E5C" />
              </svg>
              <span className="pill" style={{ position: "absolute", left: "14px", top: "14px", background: "#fff", color: "#0B3B26" }}>
                <span className="dot" />
                With approved agent
              </span>
              <span className="pill" style={{ position: "absolute", right: "14px", top: "14px", background: "rgba(15,36,25,.75)", color: "#fff" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                Photo
              </span>
            </div>
            <div className="ibody">
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#B65410", textTransform: "uppercase", letterSpacing: ".08em" }}>
                Other · Non-document
              </div>
              <h3 className="d" style={{ margin: "0", fontSize: "24px", fontWeight: "700" }}>
                Paper Punch
              </h3>
              <p style={{ margin: "0", fontSize: "14.5px", color: "#56655C" }}>
                Blue Kangaroo 520 paper punch
              </p>
              <ul className="facts">
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </svg>
                  Westgate Mall Reception · Westlands · Nairobi City
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M3 10h18M8 3v4M16 3v4" />
                  </svg>
                  Date found not provided · Reported 1 Dec 2026, 16:58
                </li>
              </ul>
              <div className="agent">
                <div className="av">
                  FJ
                </div>
                <div style={{ minWidth: "0" }}>
                  <div style={{ fontSize: "13.5px", fontWeight: "700" }}>
                    Held by Furusato Japanese Restaurant
                  </div>
                  <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                    Agent area: Off General Mathenge Roundabout
                  </div>
                </div>
              </div>
            </div>
            <div className="ifoot">
              <span>
                View item details
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                  R4M-717H
                </span>
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </div>
          </a>
          <a href="/item/R4M-717HER" className="icard lift">
            <div className="media ph">
              <svg className="obj" viewBox="0 0 200 140" width="100%" height="100%" aria-hidden="true">
                <ellipse cx="100" cy="122" rx="40" ry="6" fill="#000" opacity=".08" />
                <rect x="80" y="18" width="40" height="102" rx="14" fill="#1C1F1E" transform="rotate(-14 100 70)" />
                <g transform="rotate(-14 100 70)">
                  <circle cx="100" cy="36" r="5" fill="#C9372C" />
                  <circle cx="92" cy="56" r="3.2" fill="#555" />
                  <circle cx="108" cy="56" r="3.2" fill="#555" />
                  <circle cx="92" cy="68" r="3.2" fill="#555" />
                  <circle cx="108" cy="68" r="3.2" fill="#555" />
                  <circle cx="92" cy="80" r="3.2" fill="#555" />
                  <circle cx="108" cy="80" r="3.2" fill="#555" />
                  <rect x="91" y="94" width="18" height="10" rx="3" fill="#444" />
                </g>
              </svg>
              <span className="pill" style={{ position: "absolute", left: "14px", top: "14px", background: "#fff", color: "#0B3B26" }}>
                <span className="dot" />
                With approved agent
              </span>
              <span className="pill" style={{ position: "absolute", right: "14px", top: "14px", background: "rgba(15,36,25,.75)", color: "#fff" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                Photo
              </span>
            </div>
            <div className="ibody">
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#B65410", textTransform: "uppercase", letterSpacing: ".08em" }}>
                TV Remote
              </div>
              <h3 className="d" style={{ margin: "0", fontSize: "24px", fontWeight: "700" }}>
                TV Remote
              </h3>
              <p style={{ margin: "0", fontSize: "14.5px", color: "#56655C" }}>
                Black Vitron Remote
              </p>
              <ul className="facts">
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </svg>
                  Kiambiu · Kamukunji · Nairobi City
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M3 10h18M8 3v4M16 3v4" />
                  </svg>
                  Date found not provided · Reported 9 Oct 2026, 23:42
                </li>
              </ul>
              <div className="agent">
                <div className="av" style={{ background: "#B65410" }}>
                  MI
                </div>
                <div style={{ minWidth: "0" }}>
                  <div style={{ fontSize: "13.5px", fontWeight: "700" }}>
                    Held by Mustafa innerwears
                  </div>
                  <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                    Agent area: Eastleigh Section 1
                  </div>
                </div>
              </div>
            </div>
            <div className="ifoot">
              <span>
                View item details
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                  R4M-801Y
                </span>
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </div>
          </a>
          <a href="/item/R4M-717HER" className="icard lift">
            <div className="media sens" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "14px" }}>
              <svg viewBox="0 0 160 100" width="150" height="94" aria-hidden="true">
                <rect x="4" y="4" width="152" height="92" rx="12" fill="none" stroke="#7FB394" strokeWidth="2.5" />
                <rect x="16" y="22" width="36" height="46" rx="6" fill="#16503A" />
                <circle cx="34" cy="38" r="8" fill="#2C6E50" />
                <path d="M22 62c3-10 21-10 24 0" fill="#2C6E50" />
                <rect x="62" y="24" width="72" height="6" rx="3" fill="#2C6E50" />
                <rect x="62" y="38" width="56" height="6" rx="3" fill="#2C6E50" />
                <rect x="62" y="52" width="64" height="6" rx="3" fill="#2C6E50" />
                <rect x="16" y="78" width="118" height="6" rx="3" fill="#1E5E44" />
              </svg>
              <span className="pill" style={{ background: "rgba(245,162,92,.16)", color: "#F5B37A", border: "1px solid rgba(245,162,92,.35)" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                Photo hidden for privacy
              </span>
              <span className="pill" style={{ position: "absolute", left: "14px", top: "14px", background: "#fff", color: "#0B3B26" }}>
                <span className="dot" />
                With approved agent
              </span>
            </div>
            <div className="ibody">
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#B65410", textTransform: "uppercase", letterSpacing: ".08em" }}>
                Sensitive document
              </div>
              <h3 className="d" style={{ margin: "0", fontSize: "24px", fontWeight: "700" }}>
                National ID Card
              </h3>
              <p className="m" style={{ margin: "0", fontSize: "13.5px", color: "#56655C" }}>
                Name J•••• W•••• K•••• · ID ends ••17
              </p>
              <ul className="facts">
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </svg>
                  Kencom Stage · Starehe · Nairobi City
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M3 10h18M8 3v4M16 3v4" />
                  </svg>
                  Found 28 Nov 2026 · Reported 28 Nov 2026, 09:14
                </li>
              </ul>
              <div className="agent">
                <div className="av">
                  FJ
                </div>
                <div style={{ minWidth: "0" }}>
                  <div style={{ fontSize: "13.5px", fontWeight: "700" }}>
                    Held by Furusato Japanese Restaurant
                  </div>
                  <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                    Agent area: Off General Mathenge Roundabout
                  </div>
                </div>
              </div>
            </div>
            <div className="ifoot">
              <span>
                View item details
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span className="m" style={{ fontSize: "12.5px", color: "#56655C" }}>
                  R4M-342K
                </span>
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </div>
          </a>
        </div>
      </section>
      <section className="wrap" style={{ paddingTop: "120px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "48px", alignItems: "center", padding: "56px", borderRadius: "32px", background: "#0B3B26", color: "#fff" }}>
          <div style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", gap: "18px" }}>
            <div className="eyebrow" style={{ color: "#F5A25C" }}>
              Privacy by design
            </div>
            <h2 className="d" style={{ margin: "0", fontSize: "48px", lineHeight: "1.04", fontWeight: "800" }}>
              Your documents stay private, even while they're listed.
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "18px", marginTop: "12px" }}>
              <div style={{ padding: "20px", borderRadius: "18px", background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)" }}>
                <div style={{ fontWeight: "800", fontSize: "16px" }}>
                  Photos hidden
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "1.55", color: "#BFD6C7" }}>
                  IDs, passports, logbooks and certificates are never shown publicly.
                </p>
              </div>
              <div style={{ padding: "20px", borderRadius: "18px", background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)" }}>
                <div style={{ fontWeight: "800", fontSize: "16px" }}>
                  Details masked
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "1.55", color: "#BFD6C7" }}>
                  Names and numbers show only a few characters, enough to recognise yours.
                </p>
              </div>
              <div style={{ padding: "20px", borderRadius: "18px", background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)" }}>
                <div style={{ fontWeight: "800", fontSize: "16px" }}>
                  ID-checked release
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "1.55", color: "#BFD6C7" }}>
                  Agents match your national ID to the document before handing it over.
                </p>
              </div>
              <div style={{ padding: "20px", borderRadius: "18px", background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)" }}>
                <div style={{ fontWeight: "800", fontSize: "16px" }}>
                  Private lost reports
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "1.55", color: "#BFD6C7" }}>
                  What you tell us to match your item is never published.
                </p>
              </div>
            </div>
          </div>
          <div style={{ flex: "1 1 360px", display: "flex", justifyContent: "center" }}>
            <div style={{ position: "relative", width: "100%", maxWidth: "420px", aspectRatio: "1.58", borderRadius: "22px", background: "#F7F4EC", color: "#0F2419", padding: "26px", boxShadow: "0 40px 80px -30px rgba(0,0,0,.6)", transform: "rotate(-4deg)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: "800", fontSize: "13px", letterSpacing: ".12em", color: "#0B3B26" }}>
                  REPUBLIC OF KENYA
                </div>
                <span className="pill" style={{ background: "#0B3B26", color: "#fff" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                  Masked
                </span>
              </div>
              <div style={{ display: "flex", gap: "18px", marginTop: "20px" }}>
                <div style={{ width: "86px", height: "104px", borderRadius: "12px", background: "#DCD3C0", display: "flex", alignItems: "center", justifyContent: "center", color: "#8A7F69" }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M3 3l18 18" />
                    <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-3 4.2M6.4 6.4C4.2 7.8 2.7 10 2 12c1 2.5 5 7 10 7a9.6 9.6 0 0 0 4.2-1" />
                  </svg>
                </div>
                <div className="m" style={{ display: "flex", flexDirection: "column", gap: "9px", fontSize: "14px" }}>
                  <div>
                    <span style={{ color: "#6B786F", fontSize: "11px" }}>
                      NAME
                    </span>
                    <br />
                    J•••• W•••• K••••
                  </div>
                  <div>
                    <span style={{ color: "#6B786F", fontSize: "11px" }}>
                      ID NUMBER
                    </span>
                    <br />
                    ••••••17
                  </div>
                  <div>
                    <span style={{ color: "#6B786F", fontSize: "11px" }}>
                      DATE OF BIRTH
                    </span>
                    <br />
                    ••.••.19••
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap" style={{ paddingTop: "120px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "24px" }}>
          <div className="zoom" style={{ position: "relative", borderRadius: "28px", overflow: "hidden", minHeight: "520px", background: "#0B3B26" }}>
            <img src="/assets/return4me-agent-handover-1440w.webp" alt="A Return4me agent handing a wallet to its owner at a partner counter" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ position: "absolute", left: "20px", right: "20px", bottom: "20px", padding: "24px", borderRadius: "20px", background: "rgba(255,255,255,.95)", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div className="eyebrow">
                Approved agents
              </div>
              <h3 className="d" style={{ margin: "0", fontSize: "30px", lineHeight: "1.08", fontWeight: "800" }}>
                Handovers happen at verified partner points.
              </h3>
              <p style={{ margin: "0", fontSize: "15px", lineHeight: "1.6", color: "#3D4D44" }}>
                Shops, restaurants and receptions across Kenya receive found items, keep them safe and release them only to the verified owner.
              </p>
              <div>
                <a href="/become-an-agent" className="btn btn-p" style={{ marginTop: "6px" }}>
                  Become an Agent
                  <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
          <div className="zoom" style={{ position: "relative", borderRadius: "28px", overflow: "hidden", minHeight: "520px", background: "#F1ECDF" }}>
            <img src="/assets/return4me-app-user-nairobi-1440w.webp" alt="A woman in a Nairobi café using the Return4me app on her phone" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: "40% 50%" }} />
            <div style={{ position: "absolute", left: "20px", right: "20px", bottom: "20px", padding: "24px", borderRadius: "20px", background: "rgba(11,59,38,.94)", color: "#fff", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div className="eyebrow" style={{ color: "#F5A25C" }}>
                On any phone
              </div>
              <h3 className="d" style={{ margin: "0", fontSize: "30px", lineHeight: "1.08", fontWeight: "800" }}>
                Report, search and track from your pocket.
              </h3>
              <p style={{ margin: "0", fontSize: "15px", lineHeight: "1.6", color: "#CFE3D6" }}>
                Add Return4me to your home screen and get notified the moment a matching item is handed in.
              </p>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "6px" }}>
                <a href="/report-lost" className="btn btn-o">
                  Report a lost item
                </a>
                <a href="/account" className="btn btn-l">
                  Track my claim
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap" style={{ paddingTop: "120px", paddingBottom: "120px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "24px" }}>
          <a href="/found" className="lift" style={{ flex: "1 1 380px", padding: "40px", borderRadius: "28px", background: "#EA7A1C", color: "#1F1003", textDecoration: "none", display: "flex", flexDirection: "column", gap: "14px", minHeight: "260px", justifyContent: "space-between" }}>
            <div className="d" style={{ fontSize: "44px", lineHeight: "1", fontWeight: "800" }}>
              Found something?
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "16px" }}>
              <p style={{ margin: "0", fontSize: "16.5px", lineHeight: "1.55", maxWidth: "360px" }}>
                Report it, drop it at an agent and get an M-Pesa reward when it's handed over.
              </p>
              <span style={{ width: "56px", height: "56px", borderRadius: "50%", background: "#1F1003", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </div>
          </a>
          <a href="/report-lost" className="lift" style={{ flex: "1 1 380px", padding: "40px", borderRadius: "28px", background: "#fff", border: "1px solid #E4DDCC", color: "#0F2419", textDecoration: "none", display: "flex", flexDirection: "column", gap: "14px", minHeight: "260px", justifyContent: "space-between" }}>
            <div className="d" style={{ fontSize: "44px", lineHeight: "1", fontWeight: "800", color: "#0B3B26" }}>
              Lost something?
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "16px" }}>
              <p style={{ margin: "0", fontSize: "16.5px", lineHeight: "1.55", maxWidth: "360px", color: "#3D4D44" }}>
                Search what's been found, or file a private lost report and we'll alert you on a match.
              </p>
              <span style={{ width: "56px", height: "56px", borderRadius: "50%", background: "#0B3B26", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </div>
          </a>
        </div>
      </section>
      <footer className="foot" style={{ background: "#0B3B26", color: "#fff" }}>
        <div className="wrap" style={{ paddingTop: "72px", paddingBottom: "40px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "48px", justifyContent: "space-between" }}>
            <div style={{ maxWidth: "360px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ background: "#fff", borderRadius: "14px", padding: "10px 14px", alignSelf: "flex-start" }}>
                <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: "38px", width: "auto" }} />
              </div>
              <p style={{ margin: "0", color: "#BFD6C7", fontSize: "14.5px", lineHeight: "1.65" }}>
                Return4me helps people in Kenya report lost items, browse found items and coordinate verified handovers through approved agents. Recovery is not guaranteed.
              </p>
            </div>
            <div style={{ display: "flex", gap: "64px", flexWrap: "wrap" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ fontWeight: "800", fontSize: "13px", letterSpacing: ".12em", color: "#F5A25C" }}>
                  PLATFORM
                </div>
                <a href="/lost">
                  Browse found items
                </a>
                <a href="/report-lost">
                  I Lost Something
                </a>
                <a href="/found">
                  I Found Something
                </a>
                <a href="/become-an-agent">
                  Become an Agent
                </a>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ fontWeight: "800", fontSize: "13px", letterSpacing: ".12em", color: "#F5A25C" }}>
                  POLICIES
                </div>
                <a href="#">
                  Terms of Use
                </a>
                <a href="#">
                  Privacy Policy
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
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ fontWeight: "800", fontSize: "13px", letterSpacing: ".12em", color: "#F5A25C" }}>
                  ACCOUNT
                </div>
                <a href="/sign-in">
                  Sign in
                </a>
                <a href="/account">
                  My Account
                </a>
                <a href="/agent_portal">
                  Agent Portal
                </a>
                <a href="#">
                  Contact Support
                </a>
              </div>
            </div>
          </div>
          <div style={{ marginTop: "56px", paddingTop: "24px", borderTop: "1px solid rgba(255,255,255,.14)", display: "flex", justifyContent: "space-between", gap: "16px", flexWrap: "wrap", fontSize: "13.5px", color: "#A9C4B3" }}>
            <span>
              © 2026 Return4me · return4me.co.ke
            </span>
            <span>
              Payments and rewards via M-Pesa
            </span>
          </div>
        </div>
      </footer>
    </div>
    </>
  );
}
