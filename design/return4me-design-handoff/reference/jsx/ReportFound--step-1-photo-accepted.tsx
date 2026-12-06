// GENERATED from mockup-source/ReportFound.dc.html, state "step-1-photo-accepted". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function ReportFoundStep1PhotoAcceptedReference() {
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
            <a href="/report-lost">
              I Lost Something
            </a>
            <a href="/found" className="on">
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
      <div className="wrap" style={{ paddingTop: "52px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "14px" }}>
        <div className="eyebrow">
          I found something
        </div>
        <h1 className="d" style={{ margin: "0", fontSize: "56px", lineHeight: "1", fontWeight: "800", color: "#0B3B26" }}>
          Report a found item
        </h1>
        <p style={{ margin: "0", maxWidth: "620px", fontSize: "17px", lineHeight: "1.6", color: "#3D4D44" }}>
          Your honesty reunites people with their things. You're matched to a nearby approved agent for a safe handover, and you receive an M-Pesa reward.
        </p>
      </div>
      <div className="wrap" style={{ maxWidth: "900px", marginTop: "36px" }}>
        <div style={{ padding: "32px", borderRadius: "28px", background: "#fff", border: "1px solid #E4DDCC", boxShadow: "0 30px 60px -44px rgba(11,59,38,.5)" }}>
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
                {/* bind: s.label */}Identify
              </span>
            </div>
            <div className="stp">
              <span className="c">
                {/* bind: s.mark */}3
              </span>
              <span className="t">
                {/* bind: s.label */}Where
              </span>
            </div>
            <div className="stp">
              <span className="c">
                {/* bind: s.mark */}4
              </span>
              <span className="t">
                {/* bind: s.label */}Contact
              </span>
            </div>
            <div className="stp">
              <span className="c">
                {/* bind: s.mark */}5
              </span>
              <span className="t">
                {/* bind: s.label */}{"Review & submit"}
              </span>
            </div>
          </div>
          <div className="bar" style={{ marginTop: "20px" }}>
            <i style={{ width: "0%" }} />
          </div>
          <div className="rv" style={{ marginTop: "30px", display: "flex", flexDirection: "column", gap: "22px" }}>
            <div>
              <h2 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                What did you find?
              </h2>
              <p className="help" style={{ margin: "6px 0 0", fontSize: "14px" }}>
                Take or upload a clear photo. You don't need to know the category; our system suggests an item type and an agent verifies it.
              </p>
            </div>
            <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", alignItems: "stretch" }}>
              <div className="ph" style={{ position: "relative", flex: "0 0 220px", height: "180px", borderRadius: "20px", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg viewBox="0 0 200 140" width="90%" height="90%" aria-hidden="true">
                  <rect x="48" y="62" width="104" height="50" rx="10" fill="#1E5BB8" />
                  <rect x="48" y="62" width="104" height="14" rx="7" fill="#2E72D6" />
                  <path d="M62 62c0-18 76-18 76 0" fill="none" stroke="#1A3F7A" strokeWidth="10" strokeLinecap="round" />
                </svg>
              </div>
              <div className="rv" style={{ flex: "1 1 260px", padding: "20px", borderRadius: "20px", background: "#F7F4EC", border: "1px solid #E4DDCC", display: "flex", flexDirection: "column", gap: "10px" }}>
                <div className="eyebrow">
                  {/* bind: sugTitle */}Type confirmed
                </div>
                <div className="d" style={{ fontSize: "24px", fontWeight: "700" }}>
                  {/* bind: sugName */}Paper Punch
                </div>
                <div className="help" style={{ fontSize: "13.5px" }}>
                  {/* bind: sugNote */}Other (describe it) — Non-Document Item. An agent checks this at drop-off.
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "auto" }}>
                  <button className="btn btn-p" style={{ minHeight: "44px" }} /* onClick -> accept */>
                    {/* bind: acceptLabel */}Confirmed
                  </button>
                  <button className="btn btn-g" style={{ minHeight: "44px" }} /* onClick -> retake */>
                    Retake photo
                  </button>
                </div>
              </div>
            </div>
            <div style={{ padding: "22px", borderRadius: "20px", border: "1px solid #E4DDCC", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="fld">
                <span className="eyebrow" style={{ color: "#56655C" }}>
                  Item type
                </span>
                <label className="lbl" htmlFor="ft">
                  Choose or correct the item type
                </label>
                <select id="ft" className="in" defaultValue="" /* onChange -> setCat */>
                  <option value="">
                    Select item type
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
                  The suggested type isn't final. You can change it at any time. Recovery fees are configured by Return4me and aren't shown during finder reporting.
                </span>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="fs">
                  Category not listed? Suggest one (optional)
                </label>
                <input id="fs" className="in" placeholder="e.g. musical instrument, umbrella, bicycle" />
                <span className="help">
                  Your suggestion goes to Return4me review. It doesn't create a category or set a price, and you can submit without it.
                </span>
              </div>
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
      </div>
    </div>
    </>
  );
}
