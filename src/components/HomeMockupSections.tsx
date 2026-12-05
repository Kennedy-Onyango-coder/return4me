import React from 'react';
import { ArrowRight, Check, LockKeyhole } from 'lucide-react';
import HomeMarketplace from './HomeMarketplace';
import Button from './r4m/Button';
import { ICON_SIZE } from './ui/iconSize';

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

/** Full-page Main artboard sections, with live categories and item listings. */
export default function HomeMockupSections({
  setView, categories, recentItems, recentItemsLoading, recentItemsError,
  onRetryRecentItems, onOpenItem, searchRequest,
}: Props) {
  const categoryNames = categories
    .map((category: any) => category?.name_en)
    .filter((name: unknown): name is string => typeof name === 'string' && name.trim().length > 0);
  const tickerItems = categoryNames.slice(0, 14);

  const steps = [
    { number: '01', title: 'The finder', copy: 'Snaps a photo, reports it in under two minutes and drops it at an agent.', points: ['Our system suggests the item type', 'Gets a drop-off code for the agent', 'Receives an M-Pesa reward on handover'], tone: '#FCE9D6', color: '#B65410' },
    { number: '02', title: 'The approved agent', copy: 'A verified partner shop that receives, holds and hands items over.', points: ["Confirms the finder's drop-off code", 'Verifies and lists the item', "Matches the owner's ID before release"], tone: '#0B3B26', color: '#fff' },
    { number: '03', title: 'The owner', copy: 'Searches or reports it lost, claims it and collects it in person.', points: ['Gets alerted when a match appears', 'Pays the recovery fee by M-Pesa', 'Collects with a code and their ID'], tone: '#E3EFE6', color: '#0B3B26' },
  ];
  const privacy = [
    ['Photos hidden', 'IDs, passports, logbooks and certificates are never shown publicly.'],
    ['Details masked', 'Names and numbers show only a few characters, enough to recognise yours.'],
    ['ID-checked release', 'Agents match your national ID to the document before handing it over.'],
    ['Private lost reports', 'What you tell us to match your item is never published.'],
  ];

  return (
    <>
      <section aria-label="Items people report" style={{ marginTop: 36, padding: '18px 0', borderTop: '1px solid #E4DDCC', borderBottom: '1px solid #E4DDCC', overflow: 'hidden', background: '#F1ECDF' }}>
        <div className="mq">
          <div className="mqi">
            {tickerItems.map((name, index) => <React.Fragment key={name + index}>{name}<i aria-hidden="true" /></React.Fragment>)}
          </div>
          <div className="mqi" aria-hidden="true">
            {tickerItems.map((name, index) => <React.Fragment key={name + index}>{name}<i aria-hidden="true" /></React.Fragment>)}
          </div>
        </div>
      </section>

      <section className="wrap" style={{ paddingTop: 110 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' }}>
          <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="eyebrow">How it works</div>
            <h2 className="d" style={{ margin: 0, fontSize: 52, lineHeight: 1.02, fontWeight: 800 }}>Three people. One safe handover.</h2>
          </div>
          <p style={{ margin: 0, maxWidth: 420, fontSize: 16.5, lineHeight: 1.65, color: '#3D4D44' }}>
            Items never change hands between strangers. Every handover happens at an approved agent who checks the owner's ID against the item.
          </p>
        </div>
        <div style={{ position: 'relative', marginTop: 48, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          <svg aria-hidden="true" width="100%" height="4" style={{ position: 'absolute', top: 58, left: 0, zIndex: 0 }}>
            <line x1="8%" y1="2" x2="92%" y2="2" stroke="#D9CBAE" strokeWidth="2" className="dashline" />
          </svg>
          {steps.map((step) => (
            <article className="step lift" style={{ zIndex: 1 }} key={step.number}>
              <div className="num" style={{ background: step.tone, color: step.color }}>{step.number}</div>
              <h3 className="d" style={{ margin: '22px 0 0', fontSize: 26, fontWeight: 700 }}>{step.title}</h3>
              <p style={{ margin: '8px 0 0', color: '#56655C', fontSize: 15, lineHeight: 1.55 }}>{step.copy}</p>
              <ul>{step.points.map((point) => <li key={point}><Check size={16} strokeWidth={2.4} aria-hidden="true" />{point}</li>)}</ul>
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

      <section className="wrap" style={{ paddingTop: 120 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'center', padding: 56, borderRadius: 32, background: '#0B3B26', color: '#fff' }}>
          <div style={{ flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="eyebrow" style={{ color: '#F5A25C' }}>Privacy by design</div>
            <h2 className="d" style={{ margin: 0, fontSize: 48, lineHeight: 1.04, fontWeight: 800 }}>Your documents stay private, even while they're listed.</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18, marginTop: 12 }}>
              {privacy.map(([title, copy]) => (
                <div key={title} style={{ padding: 20, borderRadius: 18, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.12)' }}>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{title}</div>
                  <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.55, color: '#BFD6C7' }}>{copy}</p>
                </div>
              ))}
            </div>
          </div>
          <div style={{ flex: '1 1 360px', display: 'flex', justifyContent: 'center' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: 420, aspectRatio: '1.58', borderRadius: 22, background: '#F7F4EC', color: '#0F2419', padding: 26, boxShadow: '0 40px 80px -30px rgba(0,0,0,.6)', transform: 'rotate(-4deg)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 800, fontSize: 13, letterSpacing: '.12em', color: '#0B3B26' }}>REPUBLIC OF KENYA</div>
                <span className="pill" style={{ background: '#0B3B26', color: '#fff' }}><LockKeyhole size={12} aria-hidden="true" />Masked</span>
              </div>
              <div style={{ display: 'flex', gap: 18, marginTop: 20 }}>
                <div style={{ width: 86, height: 104, borderRadius: 12, background: '#DCD3C0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A7F69' }}><LockKeyhole size={32} aria-hidden="true" /></div>
                <div className="m" style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 14 }}>
                  <div><span style={{ color: '#6B786F', fontSize: 11 }}>NAME</span><br />J•••• W•••• K••••</div>
                  <div><span style={{ color: '#6B786F', fontSize: 11 }}>ID NUMBER</span><br />••••••17</div>
                  <div><span style={{ color: '#6B786F', fontSize: 11 }}>DATE OF BIRTH</span><br />••.••.19••</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ paddingTop: 120 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24 }}>
          <div className="zoom" style={{ position: 'relative', borderRadius: 28, overflow: 'hidden', minHeight: 520, background: '#0B3B26' }}>
            <img src="/assets/return4me-agent-handover-1440w.webp" alt="A Return4me agent handing a wallet to its owner at a partner counter" loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', left: 20, right: 20, bottom: 20, padding: 24, borderRadius: 20, background: 'rgba(255,255,255,.95)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="eyebrow">Approved agents</div>
              <h3 className="d" style={{ margin: 0, fontSize: 30, lineHeight: 1.08, fontWeight: 800 }}>Handovers happen at verified partner points.</h3>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#3D4D44' }}>Shops, restaurants and receptions across Kenya receive found items, keep them safe and release them only to the verified owner.</p>
              <div><Button variant="primary" arrow onClick={() => setView('becomeAgent')} style={{ marginTop: 6 }}>Become an Agent</Button></div>
            </div>
          </div>
          <div className="zoom" style={{ position: 'relative', borderRadius: 28, overflow: 'hidden', minHeight: 520, background: '#F1ECDF' }}>
            <img src="/assets/return4me-app-user-nairobi-1440w.webp" alt="A woman in a Nairobi café using the Return4me app on her phone" loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '40% 50%' }} />
            <div style={{ position: 'absolute', left: 20, right: 20, bottom: 20, padding: 24, borderRadius: 20, background: 'rgba(11,59,38,.94)', color: '#fff', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="eyebrow" style={{ color: '#F5A25C' }}>On any phone</div>
              <h3 className="d" style={{ margin: 0, fontSize: 30, lineHeight: 1.08, fontWeight: 800 }}>Report, search and track from your pocket.</h3>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#CFE3D6' }}>Add Return4me to your home screen and get notified the moment a matching item is handed in.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
                <Button variant="orange" onClick={() => setView('finder')}>Report a lost item</Button>
                <Button variant="light" onClick={() => setView('owner')}>Track my claim</Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ paddingTop: 120, paddingBottom: 120 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
          <button type="button" className="lift" onClick={() => setView('finder')} style={{ flex: '1 1 380px', padding: 40, borderRadius: 28, background: '#EA7A1C', color: '#1F1003', textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: 14, minHeight: 260, justifyContent: 'space-between', textAlign: 'left', border: 0, cursor: 'pointer' }}>
            <span className="d" style={{ fontSize: 44, lineHeight: 1, fontWeight: 800 }}>Found something?</span>
            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
              <span style={{ margin: 0, fontSize: 16.5, lineHeight: 1.55, maxWidth: 360 }}>Report it, drop it at an agent and get an M-Pesa reward when it's handed over.</span>
              <span style={{ width: 56, height: 56, borderRadius: '50%', background: '#1F1003', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><ArrowRight size={22} aria-hidden="true" /></span>
            </span>
          </button>
          <button type="button" className="lift" onClick={() => setView('owner')} style={{ flex: '1 1 380px', padding: 40, borderRadius: 28, background: '#fff', border: '1px solid #E4DDCC', color: '#0F2419', textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: 14, minHeight: 260, justifyContent: 'space-between', textAlign: 'left', cursor: 'pointer' }}>
            <span className="d" style={{ fontSize: 44, lineHeight: 1, fontWeight: 800, color: '#0B3B26' }}>Lost something?</span>
            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
              <span style={{ margin: 0, fontSize: 16.5, lineHeight: 1.55, maxWidth: 360, color: '#3D4D44' }}>Search what's been found, or file a private lost report and we'll alert you on a match.</span>
              <span style={{ width: 56, height: 56, borderRadius: '50%', background: '#0B3B26', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><ArrowRight size={22} aria-hidden="true" /></span>
            </span>
          </button>
        </div>
      </section>
    </>
  );
}
