import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(process.cwd(), 'design/return4me-design-handoff');
const copies = {
  jsx: readFileSync(join(root, 'reference/jsx/BecomeAgent--default.tsx'), 'utf8'),
  html: readFileSync(join(root, 'reference/html/BecomeAgent--default.html'), 'utf8'),
  mockup: readFileSync(join(root, 'mockup-source/BecomeAgent.dc.html'), 'utf8'),
};

describe('BecomeAgent original drawing with narrowly documented corrections', () => {
  it('retains the drawn Apply action and routes it to the existing agent application', () => {
    for (const source of Object.values(copies)) {
      expect(source).toContain('Apply to become an agent');
      expect(source).toContain('href="/agent_portal"');
      expect(source).not.toContain('id="apply"');
      expect(source).not.toContain('Agent application');
    }
  });

  it('pins the three original responsibility card titles and their copy', () => {
    for (const source of Object.values(copies)) {
      expect(source).toContain('Earn on each handover');
      expect(source).toContain('New people through your door');
      expect(source).toContain('Simple tools');
      expect(source).toContain('A commission share for every completed handover');
      expect(source).toContain('Finders and owners visit your shop, and your business is named on every listing you hold.');
      expect(source).toContain("One dashboard to confirm drop-off codes, see what's in your custody and complete handovers.");
    }
  });

  it('pins the original FAQ topics and records only the false payout-timing correction', () => {
    expect(copies.mockup).toContain('Your commission share depends on the item category and is set by Return4me.');
    expect(copies.mockup).toContain('Commission is booked when a handover completes and paid to your Personal M-Pesa after the dispute window closes and settlement is approved and initiated.');
    expect(copies.mockup).toContain('Always match the name on the owner’s national ID with the document name on the system before typing the collection code.');
    expect(copies.mockup).toContain('Yes. A new number is never used until an administrator has called to confirm you control it and a second, different administrator has approved the change.');
    for (const source of Object.values(copies)) {
      expect(source).toContain('When do I get paid?');
      expect(source).toContain('What if the wrong person collects an item?');
      expect(source).toContain('Can I change my payout number later?');
    }
  });

  it('keeps the app-owned appearance preference control available inside the hero action group', () => {
    const page = readFileSync(join(process.cwd(), 'src/components/BecomeAgentView.tsx'), 'utf8');
    const nav = readFileSync(join(process.cwd(), 'src/components/Navbar.tsx'), 'utf8');
    const app = readFileSync(join(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(page).toContain('<div className="ba-actions rv d3">');
    expect(page).toContain('<AppearanceControl');
    expect(nav).toContain('showAppearanceControl = true');
    expect(app).toContain("showAppearanceControl={currentView !== 'becomeAgent'}");
    expect(app).toContain('appearance={appearancePreference}');
  });

  it('corrects inert footer placeholders without inventing unsupported destinations', () => {
    for (const source of Object.values(copies)) {
      expect(source).not.toContain('href="#"');
      expect(source).toContain('Agent Partner Agreement');
      expect(source).toContain('Code of Conduct');
      expect(source).toContain('href="/legal/index.html#claims"');
      expect(source).toContain('href="/terms#fee-schedule"');
      expect(source).toContain('href="/legal/index.html#complaints"');
      expect(source).toContain('href="/help"');
    }
  });
});
