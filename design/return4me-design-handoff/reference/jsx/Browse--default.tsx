// GENERATED from mockup-source/Browse.dc.html, state "default". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function BrowseDefaultReference() {
  return (
    <>
    <div style={{ minHeight: "100vh", overflowX: "hidden" }}>
      <header className="nav">
        <div className="wrap navin">
          <a href="/" aria-label="Return4me home">
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me — Find your way back" style={{ height: "42px", width: "auto" }} />
          </a>
          <nav className="links" aria-label="Main">
            <a href="/">
              Home
            </a>
            <a href="/lost" className="on">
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
              Register
            </a>
            <a href="/sign-in" className="btn btn-p">
              Sign in
            </a>
          </div>
        </div>
      </header>
      <section className="wrap" style={{ paddingTop: "64px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "18px" }}>
        <div className="eyebrow rv">
          I lost something
        </div>
        <h1 className="d rv d1" style={{ margin: "0", fontSize: "64px", lineHeight: "1", fontWeight: "800", color: "#0B3B26" }}>
          Find my lost item
        </h1>
        <p className="rv d2" style={{ margin: "0", maxWidth: "600px", fontSize: "18px", lineHeight: "1.6", color: "#3D4D44" }}>
          Search found items by name, identifying number, plate number or other details. Results are masked to protect privacy.
        </p>
        <div className="rv d3" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
          <a href="/account" className="btn btn-g">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#B65410" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            Track my existing claim
          </a>
          <span style={{ fontSize: "12.5px", color: "#56655C" }}>
            Tracking a claim needs a Return4me account. You're returned here straight after signing in.
          </span>
        </div>
      </section>
      <section className="wrap" style={{ paddingTop: "44px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
          <div className="journey" style={{ background: "#0B3B26", color: "#fff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ width: "40px", height: "40px", borderRadius: "12px", background: "rgba(245,162,92,.18)", color: "#F5A25C", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 9v4M12 17h.01" />
                  <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                </svg>
              </span>
              <h2 className="d" style={{ margin: "0", fontSize: "22px", fontWeight: "700" }}>
                I've lost it and want to report it
              </h2>
            </div>
            <p style={{ margin: "0", fontSize: "14.5px", lineHeight: "1.6", color: "#CFE3D6" }}>
              File a private lost-item report. We compare it with found items that can be claimed and alert you when something looks similar.
            </p>
            <div style={{ marginTop: "6px" }}>
              <a href="/report-lost" className="btn btn-o">
                Report a lost item
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </div>
          <div className="journey" style={{ background: "#fff", border: "1px solid #E4DDCC" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ width: "40px", height: "40px", borderRadius: "12px", background: "#E3EFE6", color: "#0B3B26", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </span>
              <h2 className="d" style={{ margin: "0", fontSize: "22px", fontWeight: "700", color: "#0B3B26" }}>
                It may have been found and I want to search
              </h2>
            </div>
            <p style={{ margin: "0", fontSize: "14.5px", lineHeight: "1.6", color: "#3D4D44" }}>
              Search the items reported as found below, then claim the one that's yours. Already started a claim? Track its status above.
            </p>
            <div style={{ marginTop: "6px" }}>
              <a href="#results" className="btn btn-g">
                Use the search below
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 5v14M6 13l6 6 6-6" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>
      <section id="results" className="wrap" style={{ paddingTop: "48px" }}>
        <div style={{ padding: "10px", borderRadius: "22px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", gap: "10px", alignItems: "center", boxShadow: "0 20px 40px -32px rgba(11,59,38,.5)" }}>
          <span style={{ paddingLeft: "10px", color: "#6B786F", display: "flex" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </span>
          <label htmlFor="q" style={{ position: "absolute", left: "-9999px" }}>
            Search found items
          </label>
          <input id="q" className="in" style={{ border: "0", minHeight: "54px", fontSize: "16px", boxShadow: "none" }} placeholder="Search by name, ID number, plate number or item details…" defaultValue="" /* onChange -> setQ */ />
        </div>
        <div style={{ marginTop: "18px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button className="chipb on" /* onClick -> c.pick */>
            {/* bind: c.label */}All items
          </button>
          <button className="chipb" /* onClick -> c.pick */>
            {/* bind: c.label */}{"Documents & IDs"}
          </button>
          <button className="chipb" /* onClick -> c.pick */>
            {/* bind: c.label */}Electronics
          </button>
          <button className="chipb" /* onClick -> c.pick */>
            {/* bind: c.label */}Everyday items
          </button>
        </div>
        <div style={{ marginTop: "28px", display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>
          <aside style={{ flex: "1 1 280px", maxWidth: "100%", padding: "24px", borderRadius: "22px", background: "#fff", border: "1px solid #E4DDCC", display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="d" style={{ margin: "0", fontSize: "20px", fontWeight: "700" }}>
                Filter items
              </h2>
              <button style={{ border: "0", background: "none", font: "700 13px 'Plus Jakarta Sans'", color: "#B65410", cursor: "pointer", minHeight: "44px" }} /* onClick -> reset */>
                Reset all
              </button>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="cat">
                Category
              </label>
              <select id="cat" className="in" defaultValue="" /* onChange -> setCat */>
                <option value="">
                  All categories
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
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="county">
                County
              </label>
              <select id="county" className="in" defaultValue="" /* onChange -> setCounty */>
                <option value="">
                  All counties
                </option>
                <option value="Mombasa">
                  {/* bind: o */}Mombasa
                </option>
                <option value="Kwale">
                  {/* bind: o */}Kwale
                </option>
                <option value="Kilifi">
                  {/* bind: o */}Kilifi
                </option>
                <option value="Tana River">
                  {/* bind: o */}Tana River
                </option>
                <option value="Lamu">
                  {/* bind: o */}Lamu
                </option>
                <option value="Taita-Taveta">
                  {/* bind: o */}Taita-Taveta
                </option>
                <option value="Garissa">
                  {/* bind: o */}Garissa
                </option>
                <option value="Wajir">
                  {/* bind: o */}Wajir
                </option>
                <option value="Mandera">
                  {/* bind: o */}Mandera
                </option>
                <option value="Marsabit">
                  {/* bind: o */}Marsabit
                </option>
                <option value="Isiolo">
                  {/* bind: o */}Isiolo
                </option>
                <option value="Meru">
                  {/* bind: o */}Meru
                </option>
                <option value="Tharaka-Nithi">
                  {/* bind: o */}Tharaka-Nithi
                </option>
                <option value="Embu">
                  {/* bind: o */}Embu
                </option>
                <option value="Kitui">
                  {/* bind: o */}Kitui
                </option>
                <option value="Machakos">
                  {/* bind: o */}Machakos
                </option>
                <option value="Makueni">
                  {/* bind: o */}Makueni
                </option>
                <option value="Nyandarua">
                  {/* bind: o */}Nyandarua
                </option>
                <option value="Nyeri">
                  {/* bind: o */}Nyeri
                </option>
                <option value="Kirinyaga">
                  {/* bind: o */}Kirinyaga
                </option>
                <option value="Murang'a">
                  {/* bind: o */}Murang'a
                </option>
                <option value="Kiambu">
                  {/* bind: o */}Kiambu
                </option>
                <option value="Turkana">
                  {/* bind: o */}Turkana
                </option>
                <option value="West Pokot">
                  {/* bind: o */}West Pokot
                </option>
                <option value="Samburu">
                  {/* bind: o */}Samburu
                </option>
                <option value="Trans Nzoia">
                  {/* bind: o */}Trans Nzoia
                </option>
                <option value="Uasin Gishu">
                  {/* bind: o */}Uasin Gishu
                </option>
                <option value="Elgeyo-Marakwet">
                  {/* bind: o */}Elgeyo-Marakwet
                </option>
                <option value="Nandi">
                  {/* bind: o */}Nandi
                </option>
                <option value="Baringo">
                  {/* bind: o */}Baringo
                </option>
                <option value="Laikipia">
                  {/* bind: o */}Laikipia
                </option>
                <option value="Nakuru">
                  {/* bind: o */}Nakuru
                </option>
                <option value="Narok">
                  {/* bind: o */}Narok
                </option>
                <option value="Kajiado">
                  {/* bind: o */}Kajiado
                </option>
                <option value="Kericho">
                  {/* bind: o */}Kericho
                </option>
                <option value="Bomet">
                  {/* bind: o */}Bomet
                </option>
                <option value="Kakamega">
                  {/* bind: o */}Kakamega
                </option>
                <option value="Vihiga">
                  {/* bind: o */}Vihiga
                </option>
                <option value="Bungoma">
                  {/* bind: o */}Bungoma
                </option>
                <option value="Busia">
                  {/* bind: o */}Busia
                </option>
                <option value="Siaya">
                  {/* bind: o */}Siaya
                </option>
                <option value="Kisumu">
                  {/* bind: o */}Kisumu
                </option>
                <option value="Homa Bay">
                  {/* bind: o */}Homa Bay
                </option>
                <option value="Migori">
                  {/* bind: o */}Migori
                </option>
                <option value="Kisii">
                  {/* bind: o */}Kisii
                </option>
                <option value="Nyamira">
                  {/* bind: o */}Nyamira
                </option>
                <option value="Nairobi City">
                  {/* bind: o */}Nairobi City
                </option>
              </select>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="sub">
                Sub-county
              </label>
              <select id="sub" className="in" defaultValue="" disabled /* onChange -> setSub */>
                <option value="">
                  {/* bind: subPh */}Select county first
                </option>
              </select>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="area">
                Area or neighbourhood
              </label>
              <input id="area" className="in" placeholder="e.g. Westgate, Kencom, Eastleigh" defaultValue="" /* onChange -> setArea */ />
            </div>
            <div style={{ padding: "14px", borderRadius: "14px", background: "#F3EEE2", display: "flex", gap: "10px", fontSize: "12.5px", lineHeight: "1.5", color: "#3D4D44" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B3B26" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flex: "none", marginTop: "1px" }}>
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <span>
                Sensitive documents never show photos. Names and numbers are partly masked; you prove ownership when you claim.
              </span>
            </div>
          </aside>
          <div style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontWeight: "800", fontSize: "18px" }}>
                  {/* bind: Showing {{ count }} found {{ noun }} */}Showing 6 found items
                </div>
                <div style={{ fontSize: "13px", color: "#56655C", display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                  <span className="dot" />
                  Approved-agent listings
                </div>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", fontWeight: "700" }}>
                Sort
                <select className="in" style={{ width: "auto", minHeight: "44px" }}>
                  <option>
                    Newest first
                  </option>
                  <option>
                    Oldest first
                  </option>
                  <option>
                    Nearest agent
                  </option>
                </select>
              </label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "22px" }}>
              <a href="/item/R4M-717HER" className="icard lift rv" style={{ animationDelay: "0s" }}>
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
                    Finder photo
                  </span>
                </div>
                <div className="ibody">
                  <div style={{ fontSize: "11.5px", fontWeight: "800", color: "#B65410", textTransform: "uppercase", letterSpacing: ".08em" }}>
                    {/* bind: it.tag */}Other · Non-document
                  </div>
                  <h3 className="d" style={{ margin: "0", fontSize: "23px", fontWeight: "700" }}>
                    {/* bind: it.title */}Paper Punch
                  </h3>
                  <p style={{ margin: "0", fontSize: "14px", color: "#56655C" }}>
                    {/* bind: it.desc */}Blue Kangaroo 520 paper punch
                  </p>
                  <ul className="facts">
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                      {/* bind: it.loc */}Westgate Mall Reception · Westlands · Nairobi City
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="16" rx="2" />
                        <path d="M3 10h18M8 3v4M16 3v4" />
                      </svg>
                      {/* bind: it.found */}Date found not provided
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      {/* bind: it.reported */}Reported 1 Dec 2026, 16:58
                    </li>
                  </ul>
                  <div className="agent">
                    <div className="av" style={{ background: "#0B3B26" }}>
                      {/* bind: it.ini */}FJ
                    </div>
                    <div style={{ minWidth: "0" }}>
                      <div style={{ fontSize: "13.5px", fontWeight: "700" }}>
                        {/* bind: Held by {{ it.agent }} */}Held by Furusato Japanese Restaurant
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                        {/* bind: Agent area: {{ it.area }} */}Agent area: Off General Mathenge Roundabout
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
                      {/* bind: it.short */}R4M-717H
                    </span>
                    <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </a>
              <a href="/item/R4M-717HER" className="icard lift rv" style={{ animationDelay: "0.06s" }}>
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
                    Finder photo
                  </span>
                </div>
                <div className="ibody">
                  <div style={{ fontSize: "11.5px", fontWeight: "800", color: "#B65410", textTransform: "uppercase", letterSpacing: ".08em" }}>
                    {/* bind: it.tag */}TV Remote
                  </div>
                  <h3 className="d" style={{ margin: "0", fontSize: "23px", fontWeight: "700" }}>
                    {/* bind: it.title */}TV Remote
                  </h3>
                  <p style={{ margin: "0", fontSize: "14px", color: "#56655C" }}>
                    {/* bind: it.desc */}Black Vitron Remote
                  </p>
                  <ul className="facts">
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                      {/* bind: it.loc */}Kiambiu · Kamukunji · Nairobi City
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="16" rx="2" />
                        <path d="M3 10h18M8 3v4M16 3v4" />
                      </svg>
                      {/* bind: it.found */}Date found not provided
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      {/* bind: it.reported */}Reported 9 Oct 2026, 23:42
                    </li>
                  </ul>
                  <div className="agent">
                    <div className="av" style={{ background: "#B65410" }}>
                      {/* bind: it.ini */}MI
                    </div>
                    <div style={{ minWidth: "0" }}>
                      <div style={{ fontSize: "13.5px", fontWeight: "700" }}>
                        {/* bind: Held by {{ it.agent }} */}Held by Mustafa innerwears
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                        {/* bind: Agent area: {{ it.area }} */}Agent area: Eastleigh Section 1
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
                      {/* bind: it.short */}R4M-801Y
                    </span>
                    <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </a>
              <a href="/item/R4M-717HER" className="icard lift rv" style={{ animationDelay: "0.12s" }}>
                <div className="media sens" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "14px" }}>
                  <svg className="doc" viewBox="0 0 160 100" width="140" height="88" aria-hidden="true">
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
                  <div style={{ fontSize: "11.5px", fontWeight: "800", color: "#B65410", textTransform: "uppercase", letterSpacing: ".08em" }}>
                    {/* bind: it.tag */}Sensitive document
                  </div>
                  <h3 className="d" style={{ margin: "0", fontSize: "23px", fontWeight: "700" }}>
                    {/* bind: it.title */}National ID Card
                  </h3>
                  <p className="m" style={{ margin: "0", fontSize: "14px", color: "#56655C" }}>
                    {/* bind: it.desc */}Name J•••• W•••• K•••• · ID ends ••17
                  </p>
                  <ul className="facts">
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                      {/* bind: it.loc */}Kencom Stage · Starehe · Nairobi City
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="16" rx="2" />
                        <path d="M3 10h18M8 3v4M16 3v4" />
                      </svg>
                      {/* bind: it.found */}Found 28 Nov 2026
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      {/* bind: it.reported */}Reported 28 Nov 2026, 09:14
                    </li>
                  </ul>
                  <div className="agent">
                    <div className="av" style={{ background: "#0B3B26" }}>
                      {/* bind: it.ini */}FJ
                    </div>
                    <div style={{ minWidth: "0" }}>
                      <div style={{ fontSize: "13.5px", fontWeight: "700" }}>
                        {/* bind: Held by {{ it.agent }} */}Held by Furusato Japanese Restaurant
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                        {/* bind: Agent area: {{ it.area }} */}Agent area: Off General Mathenge Roundabout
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
                      {/* bind: it.short */}R4M-342K
                    </span>
                    <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </a>
              <a href="/item/R4M-717HER" className="icard lift rv" style={{ animationDelay: "0.18s" }}>
                <div className="media ph">
                  <svg className="obj" viewBox="0 0 200 140" width="100%" height="100%" aria-hidden="true">
                    <ellipse cx="100" cy="124" rx="44" ry="6" fill="#000" opacity=".08" />
                    <g transform="rotate(8 100 70)">
                      <rect x="72" y="12" width="56" height="110" rx="12" fill="#151817" />
                      <rect x="77" y="20" width="46" height="94" rx="7" fill="#2A3D52" />
                      <path d="M77 28l20-8" stroke="#9DB4C9" strokeWidth="2" />
                      <path d="M105 20l18 12" stroke="#C7D5E2" strokeWidth="1.5" />
                      <circle cx="100" cy="17" r="1.6" fill="#555" />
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
                    Finder photo
                  </span>
                </div>
                <div className="ibody">
                  <div style={{ fontSize: "11.5px", fontWeight: "800", color: "#B65410", textTransform: "uppercase", letterSpacing: ".08em" }}>
                    {/* bind: it.tag */}Smartphone
                  </div>
                  <h3 className="d" style={{ margin: "0", fontSize: "23px", fontWeight: "700" }}>
                    {/* bind: it.title */}Tecno Spark smartphone
                  </h3>
                  <p style={{ margin: "0", fontSize: "14px", color: "#56655C" }}>
                    {/* bind: it.desc */}Black, cracked top-left corner, no case
                  </p>
                  <ul className="facts">
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                      {/* bind: it.loc */}Moi Avenue · Starehe · Nairobi City
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="16" rx="2" />
                        <path d="M3 10h18M8 3v4M16 3v4" />
                      </svg>
                      {/* bind: it.found */}Found 30 Nov 2026
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      {/* bind: it.reported */}Reported 30 Nov 2026, 13:05
                    </li>
                  </ul>
                  <div className="agent">
                    <div className="av" style={{ background: "#0B3B26" }}>
                      {/* bind: it.ini */}FJ
                    </div>
                    <div style={{ minWidth: "0" }}>
                      <div style={{ fontSize: "13.5px", fontWeight: "700" }}>
                        {/* bind: Held by {{ it.agent }} */}Held by Furusato Japanese Restaurant
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                        {/* bind: Agent area: {{ it.area }} */}Agent area: Off General Mathenge Roundabout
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
                      {/* bind: it.short */}R4M-655T
                    </span>
                    <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </a>
              <a href="/item/R4M-717HER" className="icard lift rv" style={{ animationDelay: "0.24s" }}>
                <div className="media sens" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "14px" }}>
                  <svg className="doc" viewBox="0 0 160 100" width="140" height="88" aria-hidden="true">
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
                  <div style={{ fontSize: "11.5px", fontWeight: "800", color: "#B65410", textTransform: "uppercase", letterSpacing: ".08em" }}>
                    {/* bind: it.tag */}Sensitive document
                  </div>
                  <h3 className="d" style={{ margin: "0", fontSize: "23px", fontWeight: "700" }}>
                    {/* bind: it.title */}Vehicle Logbook
                  </h3>
                  <p className="m" style={{ margin: "0", fontSize: "14px", color: "#56655C" }}>
                    {/* bind: it.desc */}Reg. KD• •••Q · Owner M•••• O••••
                  </p>
                  <ul className="facts">
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                      {/* bind: it.loc */}Thika Road Mall · Roysambu · Nairobi City
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="16" rx="2" />
                        <path d="M3 10h18M8 3v4M16 3v4" />
                      </svg>
                      {/* bind: it.found */}Found 2 Dec 2026
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      {/* bind: it.reported */}Reported 2 Dec 2026, 18:20
                    </li>
                  </ul>
                  <div className="agent">
                    <div className="av" style={{ background: "#B65410" }}>
                      {/* bind: it.ini */}MI
                    </div>
                    <div style={{ minWidth: "0" }}>
                      <div style={{ fontSize: "13.5px", fontWeight: "700" }}>
                        {/* bind: Held by {{ it.agent }} */}Held by Mustafa innerwears
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                        {/* bind: Agent area: {{ it.area }} */}Agent area: Eastleigh Section 1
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
                      {/* bind: it.short */}R4M-590L
                    </span>
                    <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </a>
              <a href="/item/R4M-717HER" className="icard lift rv" style={{ animationDelay: "0.3s" }}>
                <div className="media sens" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "14px" }}>
                  <svg className="doc" viewBox="0 0 160 100" width="140" height="88" aria-hidden="true">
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
                  <div style={{ fontSize: "11.5px", fontWeight: "800", color: "#B65410", textTransform: "uppercase", letterSpacing: ".08em" }}>
                    {/* bind: it.tag */}Sensitive · contains cards
                  </div>
                  <h3 className="d" style={{ margin: "0", fontSize: "23px", fontWeight: "700" }}>
                    {/* bind: it.title */}Wallet with contents
                  </h3>
                  <p className="m" style={{ margin: "0", fontSize: "14px", color: "#56655C" }}>
                    {/* bind: it.desc */}Brown leather · 3 cards inside · names masked
                  </p>
                  <ul className="facts">
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                      {/* bind: it.loc */}Eastleigh Section 1 · Kamukunji · Nairobi City
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="16" rx="2" />
                        <path d="M3 10h18M8 3v4M16 3v4" />
                      </svg>
                      {/* bind: it.found */}Found 3 Dec 2026
                    </li>
                    <li>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      {/* bind: it.reported */}Reported 3 Dec 2026, 11:47
                    </li>
                  </ul>
                  <div className="agent">
                    <div className="av" style={{ background: "#B65410" }}>
                      {/* bind: it.ini */}MI
                    </div>
                    <div style={{ minWidth: "0" }}>
                      <div style={{ fontSize: "13.5px", fontWeight: "700" }}>
                        {/* bind: Held by {{ it.agent }} */}Held by Mustafa innerwears
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#56655C" }}>
                        {/* bind: Agent area: {{ it.area }} */}Agent area: Eastleigh Section 1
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
                      {/* bind: it.short */}R4M-718W
                    </span>
                    <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </a>
            </div>
            <div style={{ marginTop: "12px", padding: "32px", borderRadius: "26px", background: "#0B3B26", color: "#fff", display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ flex: "1 1 380px", display: "flex", gap: "18px", alignItems: "flex-start" }}>
                <span style={{ width: "56px", height: "56px", borderRadius: "18px", background: "#EA7A1C", color: "#1F1003", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                    <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
                  </svg>
                </span>
                <div>
                  <h3 className="d" style={{ margin: "0", fontSize: "26px", fontWeight: "700" }}>
                    Not in the list? Report it as lost.
                  </h3>
                  <p style={{ margin: "8px 0 0", fontSize: "15px", lineHeight: "1.6", color: "#CFE3D6" }}>
                    We'll carry over your search and filters, keep your report private, and alert you by email the moment a similar item is handed in.
                  </p>
                </div>
              </div>
              <a href="/report-lost" className="btn btn-o" style={{ minHeight: "52px", padding: "0 24px" }}>
                {/* bind: Report {{ reportLabel }} as lost */}Report your item as lost
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>
      <footer className="foot" style={{ marginTop: "110px", background: "#0B3B26", color: "#fff" }}>
        <div className="wrap" style={{ paddingTop: "40px", paddingBottom: "40px", display: "flex", justifyContent: "space-between", gap: "24px", flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ background: "#fff", borderRadius: "12px", padding: "8px 12px" }}>
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" style={{ height: "32px", width: "auto" }} />
          </div>
          <div style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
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
              Contact Support
            </a>
          </div>
          <span style={{ fontSize: "13px", color: "#A9C4B3" }}>
            © 2026 Return4me · Recovery is not guaranteed.
          </span>
        </div>
      </footer>
    </div>
    </>
  );
}
