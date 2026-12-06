import React from 'react';
import HomeMarketplace from './HomeMarketplace';

type ViewName = 'home' | 'finder' | 'owner' | 'agent' | 'admin' | 'terms' | 'privacy' | 'signin' | 'becomeAgent';

interface Props {
  setView: (view: ViewName) => void;
  categories: any[];
  recentItems: any[];
  recentItemsLoading: boolean;
  recentItemsError: boolean;
  onRetryRecentItems?: () => void;
  onOpenItem: (itemId: string) => void;
  searchRequest: string;
}

/** The artboards' chevron used inside buttons, card footers and journey tiles. */
const ArrowGlyph = ({ size = 16, strokeWidth = 2.4 }: { size?: number; strokeWidth?: number }) => (
  <svg className="arr" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** The artboards' checklist tick inside the three handover steps. */
const TickGlyph = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

/** Item types named in the artboard marquee (Main.dc.html). Marketing copy, not
 *  record data: the live category list still reaches the marketplace below. */
const marqueeTypes = [
  'National ID Card', 'Kenya Driving Licence', 'Vehicle Logbook', 'Travelling Passport',
  'KCSE Certificates', 'Smartphones', 'Wallets', 'Bunch of Keys', 'Number Plates',
  'Laptops', 'ATM Cards', 'Title Deeds', 'Backpacks', 'AirPods',
];

interface Step {
  number: string;
  title: string;
  copy: string;
  points: string[];
  tone: { background: string; color: string };
}

const steps: Step[] = [
  {
    number: '01',
    title: 'The finder',
    copy: 'Snaps a photo, reports it in under two minutes and drops it at an agent.',
    points: ['Our system suggests the item type', 'Gets a drop-off code for the agent', 'Receives an M-Pesa reward on handover'],
    tone: { background: '#FCE9D6', color: '#B65410' },
  },
  {
    number: '02',
    title: 'The approved agent',
    copy: 'A verified partner shop that receives, holds and hands items over.',
    points: ['Confirms the finder\u2019s drop-off code', 'Verifies and lists the item', 'Matches the owner\u2019s ID before release'],
    tone: { background: '#0B3B26', color: '#fff' },
  },
  {
    number: '03',
    title: 'The owner',
    copy: 'Searches or reports it lost, claims it and collects it in person.',
    points: ['Gets alerted when a match appears', 'Pays the recovery fee by M-Pesa', 'Collects with a code and their ID'],
    tone: { background: '#E3EFE6', color: '#0B3B26' },
  },
];

const privacyPoints: Array<[string, string]> = [
  ['Photos hidden', 'IDs, passports, logbooks and certificates are never shown publicly.'],
  ['Details masked', 'Names and numbers show only a few characters, enough to recognise yours.'],
  ['ID-checked release', 'Agents match your national ID to the document before handing it over.'],
  ['Private lost reports', 'What you tell us to match your item is never published.'],
];

/** Full-page Home artboard composition. Operational item data and navigation
 * remain owned by the existing marketplace and App route handlers. */
export default function HomeMockupSections({
  setView, categories, recentItems, recentItemsLoading, recentItemsError,
  onRetryRecentItems, onOpenItem, searchRequest,
}: Props) {
  return (
    <div className="r4m-home-mockup-sections">
      <section aria-label="Items people report" style={{ marginTop: '36px', padding: '18px 0', borderTop: '1px solid #E4DDCC', borderBottom: '1px solid #E4DDCC', overflow: 'hidden', background: '#F1ECDF' }}>
        <div className="mq">
          <div className="mqi">
            {marqueeTypes.map((type) => (
              <React.Fragment key={type}>
                {type}
                <i />
              </React.Fragment>
            ))}
          </div>
          <div className="mqi" aria-hidden="true">
            {marqueeTypes.map((type) => (
              <React.Fragment key={type + '-duplicate'}>
                {type}
                <i />
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" aria-labelledby="home-how-heading" className="wrap" style={{ paddingTop: '110px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '24px', flexWrap: 'wrap' }}>
          <div style={{ maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="eyebrow">How it works</div>
            <h2 id="home-how-heading" className="d" style={{ margin: '0', fontSize: '52px', lineHeight: '1.02', fontWeight: '800' }}>
              Three people. One safe handover.
            </h2>
          </div>
          <p style={{ margin: '0', maxWidth: '420px', fontSize: '16.5px', lineHeight: '1.65', color: '#3D4D44' }}>
            Items never change hands between strangers. Every handover happens at an approved agent who checks the owner&rsquo;s ID against the item.
          </p>
        </div>
        <div style={{ position: 'relative', marginTop: '48px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <svg aria-hidden="true" width="100%" height="4" style={{ position: 'absolute', top: '58px', left: '0', zIndex: '0' }}>
            <line x1="8%" y1="2" x2="92%" y2="2" stroke="#D9CBAE" strokeWidth="2" className="dashline" />
          </svg>
          {steps.map((step) => (
            <article className="step lift" style={{ zIndex: '1' }} key={step.number}>
              <div className="num" style={step.tone}>{step.number}</div>
              <h3 className="d" style={{ margin: '22px 0 0', fontSize: '26px', fontWeight: '700' }}>{step.title}</h3>
              <p style={{ margin: '8px 0 0', color: '#56655C', fontSize: '15px', lineHeight: '1.55' }}>{step.copy}</p>
              <ul>
                {step.points.map((point) => (
                  <li key={point}><TickGlyph />{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <HomeMarketplace
        categories={categories}
        items={recentItems}
        loading={recentItemsLoading}
        error={recentItemsError}
        onRetry={onRetryRecentItems}
        onOpenItem={onOpenItem}
        onReportLost={() => setView('owner')}
        onReportFound={() => setView('finder')}
        searchRequest={searchRequest}
        homepagePreview
        onBrowseAll={() => setView('owner')}
      />

      <section className="wrap" style={{ paddingTop: '120px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '48px', alignItems: 'center', padding: '56px', borderRadius: '32px', background: '#0B3B26', color: '#fff' }}>
          <div style={{ flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="eyebrow" style={{ color: '#F5A25C' }}>Privacy by design</div>
            <h2 id="home-privacy-heading" className="d" style={{ margin: '0', fontSize: '48px', lineHeight: '1.04', fontWeight: '800' }}>
              Your documents stay private, even while they&rsquo;re listed.
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px', marginTop: '12px' }}>
              {privacyPoints.map(([title, copy]) => (
                <div key={title} style={{ padding: '20px', borderRadius: '18px', background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.12)' }}>
                  <div style={{ fontWeight: '800', fontSize: '16px' }}>{title}</div>
                  <p style={{ margin: '6px 0 0', fontSize: '14px', lineHeight: '1.55', color: '#BFD6C7' }}>{copy}</p>
                </div>
              ))}
            </div>
          </div>
          <div style={{ flex: '1 1 360px', display: 'flex', justifyContent: 'center' }}>
            <div aria-label="Illustration of a masked Kenyan identity document" style={{ position: 'relative', width: '100%', maxWidth: '420px', aspectRatio: '1.58', borderRadius: '22px', background: '#F7F4EC', color: '#0F2419', padding: '26px', boxShadow: '0 40px 80px -30px rgba(0,0,0,.6)', transform: 'rotate(-4deg)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: '800', fontSize: '13px', letterSpacing: '.12em', color: '#0B3B26' }}>REPUBLIC OF KENYA</div>
                <span className="pill" style={{ background: '#0B3B26', color: '#fff' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                  Masked
                </span>
              </div>
              <div style={{ display: 'flex', gap: '18px', marginTop: '20px' }}>
                <div style={{ width: '86px', height: '104px', borderRadius: '12px', background: '#DCD3C0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A7F69' }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M3 3l18 18" />
                    <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-3 4.2M6.4 6.4C4.2 7.8 2.7 10 2 12c1 2.5 5 7 10 7a9.6 9.6 0 0 0 4.2-1" />
                  </svg>
                </div>
                <div className="m" style={{ display: 'flex', flexDirection: 'column', gap: '9px', fontSize: '14px' }}>
                  <div><span style={{ color: '#6B786F', fontSize: '11px' }}>NAME</span><br />J&bull;&bull;&bull;&bull; W&bull;&bull;&bull;&bull; K&bull;&bull;&bull;&bull;</div>
                  <div><span style={{ color: '#6B786F', fontSize: '11px' }}>ID NUMBER</span><br />&bull;&bull;&bull;&bull;&bull;&bull;17</div>
                  <div><span style={{ color: '#6B786F', fontSize: '11px' }}>DATE OF BIRTH</span><br />&bull;&bull;.&bull;&bull;.19&bull;&bull;</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ paddingTop: '120px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
          <div className="zoom" style={{ position: 'relative', borderRadius: '28px', overflow: 'hidden', minHeight: '520px', background: '#0B3B26' }}>
            <img src="/assets/return4me-agent-handover-1440w.webp" alt="A Return4me agent handing a wallet to its owner at a partner counter" loading="lazy" decoding="async" style={{ position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', left: '20px', right: '20px', bottom: '20px', padding: '24px', borderRadius: '20px', background: 'rgba(255,255,255,.95)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div className="eyebrow">Approved agents</div>
              <h3 className="d" style={{ margin: '0', fontSize: '30px', lineHeight: '1.08', fontWeight: '800' }}>Handovers happen at verified partner points.</h3>
              <p style={{ margin: '0', fontSize: '15px', lineHeight: '1.6', color: '#3D4D44' }}>
                Shops, restaurants and receptions across Kenya receive found items, keep them safe and release them only to the verified owner.
              </p>
              <div>
                <button type="button" className="btn btn-p" style={{ marginTop: '6px' }} onClick={() => setView('becomeAgent')}>
                  Become an Agent
                  <ArrowGlyph />
                </button>
              </div>
            </div>
          </div>
          <div className="zoom" style={{ position: 'relative', borderRadius: '28px', overflow: 'hidden', minHeight: '520px', background: '#F1ECDF' }}>
            <img src="/assets/return4me-app-user-nairobi-1440w.webp" alt="A woman in a Nairobi cafe using the Return4me app on her phone" loading="lazy" decoding="async" style={{ position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '40% 50%' }} />
            <div style={{ position: 'absolute', left: '20px', right: '20px', bottom: '20px', padding: '24px', borderRadius: '20px', background: 'rgba(11,59,38,.94)', color: '#fff', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div className="eyebrow" style={{ color: '#F5A25C' }}>On any phone</div>
              <h3 className="d" style={{ margin: '0', fontSize: '30px', lineHeight: '1.08', fontWeight: '800' }}>Report, search and track from your pocket.</h3>
              <p style={{ margin: '0', fontSize: '15px', lineHeight: '1.6', color: '#CFE3D6' }}>
                Add Return4me to your home screen and get notified the moment a matching item is handed in.
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
                <button type="button" className="btn btn-o" onClick={() => setView('finder')}>Report a lost item</button>
                <button type="button" className="btn btn-l" onClick={() => setView('owner')}>Track my claim</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Choose your journey" className="wrap" style={{ paddingTop: '120px', paddingBottom: '120px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
          <button type="button" className="lift" onClick={() => setView('finder')} style={{ flex: '1 1 380px', padding: '40px', borderRadius: '28px', background: '#EA7A1C', color: '#1F1003', textAlign: 'left', font: 'inherit', border: '0', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '14px', minHeight: '260px', justifyContent: 'space-between' }}>
            <div className="d" style={{ fontSize: '44px', lineHeight: '1', fontWeight: '800' }}>Found something?</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px' }}>
              <p style={{ margin: '0', fontSize: '16.5px', lineHeight: '1.55', maxWidth: '360px' }}>
                Report it, drop it at an agent and get an M-Pesa reward when it&rsquo;s handed over.
              </p>
              <span style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#1F1003', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <ArrowGlyph size={22} />
              </span>
            </div>
          </button>
          <button type="button" className="lift" onClick={() => setView('owner')} style={{ flex: '1 1 380px', padding: '40px', borderRadius: '28px', background: '#fff', border: '1px solid #E4DDCC', color: '#0F2419', textAlign: 'left', font: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '14px', minHeight: '260px', justifyContent: 'space-between' }}>
            <div className="d" style={{ fontSize: '44px', lineHeight: '1', fontWeight: '800', color: '#0B3B26' }}>Lost something?</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px' }}>
              <p style={{ margin: '0', fontSize: '16.5px', lineHeight: '1.55', maxWidth: '360px', color: '#3D4D44' }}>
                Search what&rsquo;s been found, or file a private lost report and we&rsquo;ll alert you on a match.
              </p>
              <span style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#0B3B26', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <ArrowGlyph size={22} />
              </span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
