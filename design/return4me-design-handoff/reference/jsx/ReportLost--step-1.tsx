// GENERATED from mockup-source/ReportLost.dc.html, state "step-1". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportLostStep1Reference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden", paddingBottom: "90px" }}>
      <header className="nav">
        <div className="wrap navin">
          <a href="/" aria-label="Return4me home">
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me — Find your way back" style={{ height: "42px", width: "auto" }} />
          </a>
          <nav className="links" aria-label="Main">
            <a href="/">
              Home
            </a>
            <a href="/lost">
              Browse found items
            </a>
            <a href="/report-lost" className="on">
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
            <a href="/account" className="btn btn-g">
              My Account
            </a>
          </div>
        </div>
      </header>
      <div className="wrap" style={{ paddingTop: "48px", display: "flex", flexWrap: "wrap", gap: "36px", alignItems: "flex-start" }}>
        <main style={{ flex: "999 1 640px", minWidth: "0" }}>
          <a href="/lost" style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: "700", textDecoration: "none", minHeight: "44px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            Back to found items
          </a>
          <h1 className="d" style={{ margin: "10px 0 0", fontSize: "52px", lineHeight: "1", fontWeight: "800", color: "#0B3B26" }}>
            Report a lost item
          </h1>
          <p style={{ margin: "12px 0 0", fontSize: "17px", color: "#3D4D44", lineHeight: "1.6", maxWidth: "620px" }}>
            Not in the found list yet? Tell us what you lost. Your report stays private, and we check every new found item against it.
          </p>
          <div style={{ marginTop: "22px", padding: "14px 16px", borderRadius: "14px", background: "#FCE9D6", display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", fontSize: "14px", color: "#5C2A06" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span>
              <b>
                Carried over from your search:
              </b>
              {" “national id” · Nairobi City"}
            </span>
            <button style={{ marginLeft: "auto", border: "0", background: "none", font: "700 13px 'Plus Jakarta Sans'", color: "#8A3E0B", cursor: "pointer", minHeight: "40px" }} /* onClick -> clearCarry */>
              {/* bind: carryLabel */}Clear
            </button>
          </div>
          <div style={{ marginTop: "28px", padding: "32px", borderRadius: "28px", background: "#fff", border: "1px solid #E4DDCC" }}>
            <div style={{ display: "flex", gap: "8px" }}>
              <div className="stp cur">
                <span className="c">
                  {/* bind: s.mark */}1
                </span>
                <span className="t">
                  {/* bind: s.label */}What
                </span>
              </div>
              <div className="stp">
                <span className="c">
                  {/* bind: s.mark */}2
                </span>
                <span className="t">
                  {/* bind: s.label */}Describe
                </span>
              </div>
              <div className="stp">
                <span className="c">
                  {/* bind: s.mark */}3
                </span>
                <span className="t">
                  {/* bind: s.label */}{"Where & when"}
                </span>
              </div>
              <div className="stp">
                <span className="c">
                  {/* bind: s.mark */}4
                </span>
                <span className="t">
                  {/* bind: s.label */}Review
                </span>
              </div>
            </div>
            <div className="bar" style={{ marginTop: "20px" }}>
              <i style={{ width: "0%" }} />
            </div>
            <div className="rv" style={{ marginTop: "30px", display: "flex", flexDirection: "column", gap: "22px" }}>
              <div>
                <h2 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                  What did you lose?
                </h2>
                <p className="help" style={{ margin: "6px 0 0", fontSize: "14px" }}>
                  Name the item, then choose the closest category if you know it. The category helps us compare your report with found items of the same kind.
                </p>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="ln">
                  {"Item name "}
                  <span style={{ color: "#B42318" }}>
                    *
                  </span>
                </label>
                <input id="ln" className="in" placeholder="e.g. Brown leather wallet" />
                <span className="help">
                  What you would call it: the kind of thing it is, not who owns it.
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "10px" }}>
                <button type="button" className="tile on" /* onClick -> t.pick */>
                  <span className="ic">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 6h18v12H3zM7 10h4M7 14h6" />
                    </svg>
                  </span>
                  {/* bind: t.label */}National ID
                </button>
                <button type="button" className="tile" /* onClick -> t.pick */>
                  <span className="ic">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 6h18v12H3zM7 10h4M7 14h6" />
                    </svg>
                  </span>
                  {/* bind: t.label */}Driving Licence
                </button>
                <button type="button" className="tile" /* onClick -> t.pick */>
                  <span className="ic">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M6 3h12v18H6zM12 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 17h6" />
                    </svg>
                  </span>
                  {/* bind: t.label */}Passport
                </button>
                <button type="button" className="tile" /* onClick -> t.pick */>
                  <span className="ic">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 3h11l3 3v15H5zM9 9h6M9 13h6M9 17h4" />
                    </svg>
                  </span>
                  {/* bind: t.label */}Logbook
                </button>
                <button type="button" className="tile" /* onClick -> t.pick */>
                  <span className="ic">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7 2h10v20H7zM11 18h2" />
                    </svg>
                  </span>
                  {/* bind: t.label */}Smartphone
                </button>
                <button type="button" className="tile" /* onClick -> t.pick */>
                  <span className="ic">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 7h18v12H3zM16 13h2M3 7l12-4v4" />
                    </svg>
                  </span>
                  {/* bind: t.label */}Wallet
                </button>
                <button type="button" className="tile" /* onClick -> t.pick */>
                  <span className="ic">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M8 14a4 4 0 1 1 0-8 4 4 0 0 1 0 8M11 11l9 9M17 17l2-2" />
                    </svg>
                  </span>
                  {/* bind: t.label */}Keys
                </button>
                <button type="button" className="tile" /* onClick -> t.pick */>
                  <span className="ic">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 5h16v11H4zM2 19h20" />
                    </svg>
                  </span>
                  {/* bind: t.label */}Laptop
                </button>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="lc">
                  Item category (optional)
                </label>
                <select id="lc" className="in" defaultValue="National ID Card" /* onChange -> setCat */>
                  <option value="">
                    Not sure / let an administrator classify it
                  </option>
                  <option value="National ID Card">
                    {/* bind: o */}National ID Card
                  </option>
                  <option value="Travelling Passport">
                    {/* bind: o */}Travelling Passport
                  </option>
                  <option value="Work / Student / Staff ID">
                    {/* bind: o */}Work / Student / Staff ID
                  </option>
                  <option value="Cash / Money Found">
                    {/* bind: o */}Cash / Money Found
                  </option>
                  <option value="Kenya Driving Licence (Smart DL)">
                    {/* bind: o */}Kenya Driving Licence (Smart DL)
                  </option>
                  <option value="ATM / Debit / Credit Cards (Single Card)">
                    {/* bind: o */}ATM / Debit / Credit Cards (Single Card)
                  </option>
                  <option value="KRA PIN / NHIF (SHA) / NSSF Card">
                    {/* bind: o */}KRA PIN / NHIF (SHA) / NSSF Card
                  </option>
                  <option value="Vehicle Logbook">
                    {/* bind: o */}Vehicle Logbook
                  </option>
                  <option value="Number Plate (Single/Pair)">
                    {/* bind: o */}Number Plate (Single/Pair)
                  </option>
                  <option value="Birth Certificate">
                    {/* bind: o */}Birth Certificate
                  </option>
                  <option value="Job Portfolio / Academic Certificate">
                    {/* bind: o */}Job Portfolio / Academic Certificate
                  </option>
                  <option value="Title Deed / Land Document">
                    {/* bind: o */}Title Deed / Land Document
                  </option>
                  <option value="Wallet with Contents (cards/IDs inside)">
                    {/* bind: o */}Wallet with Contents (cards/IDs inside)
                  </option>
                  <option value="Bag/Backpack (with documents inside)">
                    {/* bind: o */}Bag/Backpack (with documents inside)
                  </option>
                  <option value="ID Lanyard & Corporate Badge">
                    {/* bind: o */}{"ID Lanyard & Corporate Badge"}
                  </option>
                  <option value="Work Permit / Alien ID / Visa Document">
                    {/* bind: o */}Work Permit / Alien ID / Visa Document
                  </option>
                  <option value="Insurance Document / Cover Note">
                    {/* bind: o */}Insurance Document / Cover Note
                  </option>
                  <option value="Other (describe it) — Sensitive Document">
                    {/* bind: o */}Other (describe it) — Sensitive Document
                  </option>
                  <option value="Budget / Mid-Range Smartphone (Tecno, Infinix, Redmi, Samsung A-series)">
                    {/* bind: o */}Budget / Mid-Range Smartphone (Tecno, Infinix, Redmi, Samsung A-series)
                  </option>
                  <option value="Mulika Mwizi Phone">
                    {/* bind: o */}Mulika Mwizi Phone
                  </option>
                  <option value="Tablet">
                    {/* bind: o */}Tablet
                  </option>
                  <option value="Laptop">
                    {/* bind: o */}Laptop
                  </option>
                  <option value="Watch / Smartwatch">
                    {/* bind: o */}Watch / Smartwatch
                  </option>
                  <option value="Wireless Earphones / AirPods">
                    {/* bind: o */}Wireless Earphones / AirPods
                  </option>
                  <option value="Headphones">
                    {/* bind: o */}Headphones
                  </option>
                  <option value="USB Cable">
                    {/* bind: o */}USB Cable
                  </option>
                  <option value="Smartphone Charger">
                    {/* bind: o */}Smartphone Charger
                  </option>
                  <option value="Powerbank">
                    {/* bind: o */}Powerbank
                  </option>
                  <option value="USB Flash Drive / External Hard Drive">
                    {/* bind: o */}USB Flash Drive / External Hard Drive
                  </option>
                  <option value="Cameras, Lenses, Hard Drives, Flash Disks">
                    {/* bind: o */}Cameras, Lenses, Hard Drives, Flash Disks
                  </option>
                  <option value="Gaming Console / Controller">
                    {/* bind: o */}Gaming Console / Controller
                  </option>
                  <option value="Memory Card / SD Card">
                    {/* bind: o */}Memory Card / SD Card
                  </option>
                  <option value="Empty Wallet">
                    {/* bind: o */}Empty Wallet
                  </option>
                  <option value="Bunch of Keys">
                    {/* bind: o */}Bunch of Keys
                  </option>
                  <option value="Single Key">
                    {/* bind: o */}Single Key
                  </option>
                  <option value="Padlock">
                    {/* bind: o */}Padlock
                  </option>
                  <option value="Optical Glasses & Sunglasses">
                    {/* bind: o */}{"Optical Glasses & Sunglasses"}
                  </option>
                  <option value="Umbrella">
                    {/* bind: o */}Umbrella
                  </option>
                  <option value="Jewelry (rings, necklaces, bracelets)">
                    {/* bind: o */}Jewelry (rings, necklaces, bracelets)
                  </option>
                  <option value="Bicycle / Scooter">
                    {/* bind: o */}Bicycle / Scooter
                  </option>
                  <option value="Bag (without documents)">
                    {/* bind: o */}Bag (without documents)
                  </option>
                  <option value="Bible">
                    {/* bind: o */}Bible
                  </option>
                  <option value="School Test Book / Exercise Book">
                    {/* bind: o */}School Test Book / Exercise Book
                  </option>
                  <option value="Novel">
                    {/* bind: o */}Novel
                  </option>
                  <option value="Notebook / Diary / Planner">
                    {/* bind: o */}Notebook / Diary / Planner
                  </option>
                  <option value="Other (describe it) — Non-Document Item">
                    {/* bind: o */}Other (describe it) — Non-Document Item
                  </option>
                  <option value="Empty Backpack">
                    {/* bind: o */}Empty Backpack
                  </option>
                  <option value="Office / Building Access Card">
                    {/* bind: o */}Office / Building Access Card
                  </option>
                  <option value="SIM Card / SIM Pack">
                    {/* bind: o */}SIM Card / SIM Pack
                  </option>
                  <option value="TV Remote">
                    {/* bind: o */}TV Remote
                  </option>
                  <option value="Academic Document">
                    {/* bind: o */}Academic Document
                  </option>
                  <option value="Vehicle Keys / Remote Key Fob">
                    {/* bind: o */}Vehicle Keys / Remote Key Fob
                  </option>
                  <option value="Refugee ID / Alien Card / Work Permit">
                    {/* bind: o */}Refugee ID / Alien Card / Work Permit
                  </option>
                  <option value="Motorcycle / Bicycle Helmet">
                    {/* bind: o */}Motorcycle / Bicycle Helmet
                  </option>
                  <option value="KCPE / KCSE Original Certificates">
                    {/* bind: o */}KCPE / KCSE Original Certificates
                  </option>
                  <option value="Router / MiFi / Modem">
                    {/* bind: o */}Router / MiFi / Modem
                  </option>
                  <option value="Computer Accessories / Adapter">
                    {/* bind: o */}Computer Accessories / Adapter
                  </option>
                  <option value="Land Title Deed / Lease Certificate">
                    {/* bind: o */}Land Title Deed / Lease Certificate
                  </option>
                  <option value="Business Registration / CR12 / Incorporation Cert">
                    {/* bind: o */}Business Registration / CR12 / Incorporation Cert
                  </option>
                  <option value="Desktop Computer / Monitor">
                    {/* bind: o */}Desktop Computer / Monitor
                  </option>
                  <option value="Cheque Books / Sacco Passbooks">
                    {/* bind: o */}Cheque Books / Sacco Passbooks
                  </option>
                  <option value="Printer / Scanner">
                    {/* bind: o */}Printer / Scanner
                  </option>
                  <option value="Clothing / Jacket / Uniform">
                    {/* bind: o */}Clothing / Jacket / Uniform
                  </option>
                  <option value="Shoes / Footwear">
                    {/* bind: o */}Shoes / Footwear
                  </option>
                  <option value="Sports / Recreational Equipment">
                    {/* bind: o */}Sports / Recreational Equipment
                  </option>
                  <option value="Musical Instrument">
                    {/* bind: o */}Musical Instrument
                  </option>
                  <option value="Tools / Tool Kit">
                    {/* bind: o */}Tools / Tool Kit
                  </option>
                  <option value="Water Bottle / Flask / Lunchbox">
                    {/* bind: o */}Water Bottle / Flask / Lunchbox
                  </option>
                  <option value="Suitcase / Travel Luggage">
                    {/* bind: o */}Suitcase / Travel Luggage
                  </option>
                </select>
                <span className="help">
                  Optional. If you skip it, an administrator will classify the report. Possible matches are checked after classification.
                </span>
              </div>
            </div>
            <div style={{ marginTop: "30px", paddingTop: "22px", borderTop: "1px solid #EFE9DB", display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              <span />
              <button className="btn btn-p" /* onClick -> next */>
                {/* bind: nextLabel */}Continue
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        </main>
        <aside style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: "16px", paddingTop: "70px" }}>
          <div style={{ padding: "26px", borderRadius: "24px", background: "#0B3B26", color: "#fff" }}>
            <div className="eyebrow" style={{ color: "#F5A25C" }}>
              How matching works
            </div>
            <ol style={{ margin: "16px 0 0", padding: "0", listStyle: "none", display: "flex", flexDirection: "column", gap: "16px" }}>
              <li style={{ display: "flex", gap: "12px" }}>
                <span className="m" style={{ color: "#F5A25C", fontWeight: "600" }}>
                  01
                </span>
                <span style={{ fontSize: "14.5px", lineHeight: "1.55", color: "#DCEBE1" }}>
                  Finders hand items to approved agents, who list them.
                </span>
              </li>
              <li style={{ display: "flex", gap: "12px" }}>
                <span className="m" style={{ color: "#F5A25C", fontWeight: "600" }}>
                  02
                </span>
                <span style={{ fontSize: "14.5px", lineHeight: "1.55", color: "#DCEBE1" }}>
                  We compare each new item with your private report.
                </span>
              </li>
              <li style={{ display: "flex", gap: "12px" }}>
                <span className="m" style={{ color: "#F5A25C", fontWeight: "600" }}>
                  03
                </span>
                <span style={{ fontSize: "14.5px", lineHeight: "1.55", color: "#DCEBE1" }}>
                  You get an alert, review the masked listing and claim it.
                </span>
              </li>
            </ol>
          </div>
          <div style={{ padding: "22px", borderRadius: "22px", background: "#fff", border: "1px solid #E4DDCC", fontSize: "14px", lineHeight: "1.6", color: "#3D4D44" }}>
            <b style={{ color: "#0F2419" }}>
              Recovery is not guaranteed.
            </b>
            {" Many items are never handed in. Reporting early gives you the best chance."}
          </div>
        </aside>
      </div>
    </div>
    </>
  );
}
