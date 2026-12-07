// GENERATED from mockup-source/DarkMode.dc.html, state "dark". Do not restyle.
// Exact rendered markup of the artboard. Copy this structure, class names and inline styles
// into the real component, then replace sample text marked {/* bind: ... */} with real data
// and wire the handlers noted as /* onClick -> name */. CSS: styles/r4m-ui.base.css + styles/pages/*.css.
/* eslint-disable */
export default function DarkModeDarkReference() {
  return (
    <>
    <div className="sheet dk" style={{ minHeight: "100vh", padding: "28px 0 80px" }}>
      <div className="wrap" style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
        <div style={{ display: "flex", gap: "16px", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          <div>
            <div className="eyebrow">
              Appearance
            </div>
            <h1 className="d" style={{ margin: "6px 0 0", fontSize: "44px", fontWeight: "800", color: "var(--pri)" }}>
              Dark mode
            </h1>
            <p style={{ margin: "6px 0 0", color: "var(--t2)", maxWidth: "640px", lineHeight: "1.55" }}>
              Same layout, sizes and motion. Only the tokens change. Press the switch to compare.
            </p>
          </div>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <span style={{ fontSize: "13.5px", color: "var(--mut)" }}>
              Same button as the live site: one tap switches, the icon turns.
            </span>
            <button type="button" aria-label="{ actionLabel }" aria-pressed="{ dark }" title="{ actionLabel }" data-appearance-toggle="" style={{ width: "44px", height: "44px", flex: "none", borderRadius: "50%", border: "1px solid var(--line)", background: "var(--surf)", color: "var(--ink)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 1px 2px rgba(0,0,0,.08)" }}>
              <span style={{ display: "inline-flex", transition: "transform .35s cubic-bezier(.22,1,.36,1)", transform: "rotate({ rot })" }} />
            </button>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(380px,1fr))", gap: "20px" }}>
          <div className="sc" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="sl">
              NAV AND BUTTONS
            </div>
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", padding: "12px 14px", borderRadius: "16px", background: "var(--bg)", border: "1px solid var(--line)" }}>
              <img src="/assets/logo_wordmark_transparent.png" alt="" style={{ height: "30px", background: "#fff", borderRadius: "8px", padding: "3px 6px" }} />
              <span style={{ fontWeight: "700", color: "var(--pri)", borderBottom: "2px solid var(--acc)", padding: "4px 2px" }}>
                Browse
              </span>
              <span style={{ color: "var(--t2)", fontWeight: "600" }}>
                I Lost Something
              </span>
              <span style={{ marginLeft: "auto" }}>
                <button className="sg" style={{ minHeight: "40px" }}>
                  My Account
                </button>
              </span>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button className="sp">
                Primary
              </button>
              <button className="so">
                Accent
              </button>
              <button className="sg">
                Ghost
              </button>
            </div>
          </div>
          <div className="sc" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="sl">
              FORM FIELD
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <label style={{ fontWeight: "800", fontSize: "13.5px" }}>
                Phone number
              </label>
              <input className="si" placeholder="07XX XXX XXX" />
              <span style={{ fontSize: "12.5px", color: "var(--mut)" }}>
                We email a one-time code to the verified email address.
              </span>
            </div>
            <div style={{ padding: "14px 16px", borderRadius: "14px", background: "var(--mint)", color: "var(--mintt)", fontWeight: "600", fontSize: "14px" }}>
              Code sent to j••••@gmail.com.
            </div>
            <div style={{ padding: "14px 16px", borderRadius: "14px", background: "var(--badbg)", color: "var(--badt)", fontWeight: "600", fontSize: "14px" }}>
              That code is wrong or has expired.
            </div>
          </div>
          <div className="sc" style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <div style={{ width: "96px", height: "96px", borderRadius: "16px", background: "var(--surf2)", display: "grid", placeItems: "center", flex: "none" }}>
              <svg viewBox="0 0 200 140" width="70%">
                <rect x="80" y="18" width="40" height="102" rx="14" fill="#8FB7A0" transform="rotate(-14 100 70)" />
                <circle cx="96" cy="38" r="5" fill="#C9372C" />
              </svg>
            </div>
            <div>
              <span className="pill" style={{ background: "var(--acc)", color: "var(--onacc)" }}>
                FOUND
              </span>
              <div className="d" style={{ fontSize: "26px", fontWeight: "800", marginTop: "6px" }}>
                TV remote
              </div>
              <div style={{ color: "var(--mut)", fontSize: "13.5px" }}>
                Kiambiu, Kamukunji · 9 Oct 2026
              </div>
            </div>
          </div>
          <div className="sc">
            <div className="sl" style={{ marginBottom: "10px" }}>
              TABLE ROW AND STATUS
            </div>
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", padding: "10px 0", borderTop: "1px solid var(--line)" }}>
              <b>
                CLM-4821
              </b>
              <span style={{ color: "var(--t2)" }}>
                Paper Punch
              </span>
              <span className="pill" style={{ marginLeft: "auto", background: "var(--mint)", color: "var(--mintt)" }}>
                Paid
              </span>
            </div>
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", padding: "10px 0", borderTop: "1px solid var(--line)" }}>
              <b>
                CLM-4820
              </b>
              <span style={{ color: "var(--t2)" }}>
                National ID Card
              </span>
              <span className="pill" style={{ marginLeft: "auto", background: "var(--warnbg)", color: "var(--warnt)" }}>
                Awaiting payment
              </span>
            </div>
          </div>
        </div>
        <div className="sc">
          <div className="sl" style={{ marginBottom: "10px" }}>
            TOKEN MAPPING
          </div>
          <div style={{ overflow: "auto" }}>
            <table style={{ color: "var(--ink)" }}>
              <thead>
                <tr>
                  <th>
                    Token
                  </th>
                  <th>
                    Light
                  </th>
                  <th>
                    Dark
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    Page background
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#F7F4EC", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #F7F4EC
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#0C1712", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #0C1712
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Card / surface
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#FFFFFF", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #FFFFFF
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#14231B", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #14231B
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Note box
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#F1ECDF", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #F1ECDF
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#1A2C22", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #1A2C22
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Border
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#E4DDCC", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #E4DDCC
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#25382D", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #25382D
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Text
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#0F2419", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #0F2419
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#EAF2EC", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #EAF2EC
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Muted text
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#56655C", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #56655C
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#93AA9B", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #93AA9B
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Primary button
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#0B3B26", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #0B3B26
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#3FA374", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #3FA374
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Accent button
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#EA7A1C", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #EA7A1C
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#F28B2E", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #F28B2E
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Link
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#145236", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #145236
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#7BD6A6", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #7BD6A6
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Success tint
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#E3EFE6", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #E3EFE6
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#173626", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #173626
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Warning tint
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#FCE9D6", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #FCE9D6
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#3A2412", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #3A2412
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    Error tint
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#FDF1EF", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #FDF1EF
                    </span>
                  </td>
                  <td>
                    <span style={{ display: "inline-block", width: "16px", height: "16px", borderRadius: "5px", background: "#3C1A17", border: "1px solid #D9D1BE", verticalAlign: "-3px", marginRight: "8px" }} />
                    <span className="m">
                      #3C1A17
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p style={{ margin: "12px 0 0", color: "var(--mut)", fontSize: "13.5px", lineHeight: "1.55" }}>
            Contrast: body text is at least 7:1 on every surface; buttons at least 4.5:1. Photos are never dimmed. Documents keep the same lock tile. Follow the visitor's system setting first, then remember their choice.
          </p>
        </div>
      </div>
    </div>
    </>
  );
}
