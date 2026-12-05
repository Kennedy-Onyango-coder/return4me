import React from 'react';
import { ArrowRight, Check, LockKeyhole } from 'lucide-react';
import HomeMarketplace from './HomeMarketplace';
import Button from './ui/Button';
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

/** Full-page Home artboard composition. Operational item data and navigation
 * remain owned by the existing marketplace and App route handlers. */
export default function HomeMockupSections({
  setView, categories, recentItems, recentItemsLoading, recentItemsError,
  onRetryRecentItems, onOpenItem, searchRequest,
}: Props) {
  const steps = [
    { number: '01', title: 'The finder', copy: 'Snaps a photo, reports it in under two minutes and drops it at an agent.', points: ['Our system suggests the item type', 'Gets a drop-off code for the agent', 'Receives an M-Pesa reward on handover'], tone: 'orange' },
    { number: '02', title: 'The approved agent', copy: 'A verified partner shop that receives, holds and hands items over.', points: ['Confirms the finder’s drop-off code', 'Verifies and lists the item', 'Matches the owner’s ID before release'], tone: 'green' },
    { number: '03', title: 'The owner', copy: 'Searches or reports it lost, claims it and collects it in person.', points: ['Gets alerted when a match appears', 'Pays the recovery fee by M-Pesa', 'Collects with a code and their ID'], tone: 'sage' },
  ];
  const privacy = [
    ['Photos hidden', 'IDs, passports, logbooks and certificates are never shown publicly.'],
    ['Details masked', 'Names and numbers shown only as few characters, enough to recognise yours.'],
    ['ID-checked release', 'Agents match your national ID to the document before handing it over.'],
    ['Private lost reports', 'What you tell us to match your item is never published.'],
  ];
  return (
    <div className="r4m-home-mockup-sections">
      <div className="r4m-home-category-ticker" aria-label="Commonly found item categories">
        <div className="r4m-home-category-track">
          <div className="r4m-home-category-sequence">
            {['Passports','KCSE Certificates','Smartphones','Wallets','Bunch of Keys','Number Plates','Laptops','ATM Cards','Title Deeds','Backpacks','National IDs'].map((name) => <span key={name}>{name}</span>)}
          </div>
          <div className="r4m-home-category-sequence" aria-hidden="true">
            {['Passports','KCSE Certificates','Smartphones','Wallets','Bunch of Keys','Number Plates','Laptops','ATM Cards','Title Deeds','Backpacks','National IDs'].map((name) => <span key={name + '-duplicate'}>{name}</span>)}
          </div>
        </div>
      </div>

      <section id="how-it-works" aria-labelledby="home-how-heading" className="r4m-home-how">
        <div className="r4m-home-section-inner">
          <div className="r4m-home-section-heading">
            <div>
              <p className="r4m-home-eyebrow">How it works</p>
              <h2 id="home-how-heading">Three people. One safe handover.</h2>
            </div>
            <p>Items never change hands between strangers. Every handover happens at an approved agent who checks the owner’s ID against the item.</p>
          </div>
          <div className="r4m-home-step-grid">
            {steps.map((step) => (
              <article className={`r4m-home-step-card r4m-home-step-${step.tone}`} key={step.number}>
                <span className="r4m-home-step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
                <ul>{step.points.map((point) => <li key={point}><Check size={ICON_SIZE.metadata} aria-hidden="true"/>{point}</li>)}</ul>
              </article>
            ))}
          </div>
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

      <section className="r4m-home-privacy" aria-labelledby="home-privacy-heading">
        <div className="r4m-home-privacy-copy">
          <p className="r4m-home-eyebrow">Privacy by design</p>
          <h2 id="home-privacy-heading">Your documents stay private, even while they’re listed.</h2>
          <div className="r4m-home-privacy-grid">
            {privacy.map(([title, copy]) => <article key={title}><h3>{title}</h3><p>{copy}</p></article>)}
          </div>
        </div>
        <div className="r4m-home-document-art" aria-label="Illustration of a masked Kenyan identity document">
          <div className="r4m-home-document-top"><span>REPUBLIC OF KENYA</span><span><LockKeyhole size={ICON_SIZE.metadata}/> Masked</span></div>
          <div className="r4m-home-document-body"><div className="r4m-home-document-photo"><LockKeyhole size={ICON_SIZE.feature}/></div><div><span>NAME</span><strong>J•••• M•••• K••••</strong><span>DOCUMENT NUMBER</span><strong>•••••••• 17</strong><span>DATE OF BIRTH</span><strong>•• / •• / ••••</strong></div></div>
        </div>
      </section>

      <section className="r4m-home-promos" aria-label="More ways to use Return4me">
        <article className="r4m-home-promo r4m-home-promo-agent">
          <img src="/assets/return4me-agent-handover-1024w.webp" alt="A Return4me agent receiving an item at a partner location" loading="lazy" decoding="async"/>
          <div className="r4m-home-promo-copy"><p className="r4m-home-eyebrow">Approved agents</p><h2>Handovers happen at verified partner points.</h2><p>Shops, restaurants and receptions across Kenya receive found items, keep them safe and release them only to the verified owner.</p><Button variant="primary" size="sm" onClick={() => setView('becomeAgent')}>Become an Agent <ArrowRight size={ICON_SIZE.metadata}/></Button></div>
        </article>
        <article className="r4m-home-promo r4m-home-promo-phone">
          <img src="/assets/return4me-app-user-nairobi-1024w.webp" alt="A person using Return4me on a smartphone" loading="lazy" decoding="async"/>
          <div className="r4m-home-promo-copy"><p className="r4m-home-eyebrow">On any phone</p><h2>Report, search and track from your pocket.</h2><p>Add Return4me to your home screen and get notified the moment a matching item is handed in.</p><div className="r4m-home-promo-actions"><Button variant="accent" size="sm" onClick={() => setView('finder')}>Report a lost item</Button><Button variant="inverse" size="sm" onClick={() => setView('owner')}>Track my claim</Button></div></div>
        </article>
      </section>

      <section className="r4m-home-journey-ctas" aria-label="Choose your journey">
        <button type="button" className="r4m-home-journey-found" onClick={() => setView('finder')}><span><strong>Found something?</strong><small>Report it, drop it at an agent and get an M-Pesa reward when it is handed over.</small></span><i><ArrowRight size={ICON_SIZE.heading}/></i></button>
        <button type="button" className="r4m-home-journey-lost" onClick={() => setView('owner')}><span><strong>Lost something?</strong><small>Search what’s been found, or file a private lost report and we’ll alert you on a match.</small></span><i><ArrowRight size={ICON_SIZE.metadata}/></i></button>
      </section>
    </div>
  );
}
