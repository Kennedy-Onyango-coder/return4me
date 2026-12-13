import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(process.cwd(), 'design/return4me-design-handoff');
const copies = {
  jsx: readFileSync(join(root, 'reference/jsx/BecomeAgent--default.tsx'), 'utf8'),
  html: readFileSync(join(root, 'reference/html/BecomeAgent--default.html'), 'utf8'),
  mockup: readFileSync(join(root, 'mockup-source/BecomeAgent.dc.html'), 'utf8'),
};

describe('BecomeAgent corrected reference copies', () => {
  it('does not invent a second public application form or inert application CTA', () => {
    for (const source of Object.values(copies)) {
      expect(source).not.toContain('href="#apply"');
      expect(source).not.toContain('id="apply"');
      expect(source).not.toContain('type="file"');
      expect(source).not.toContain('type="checkbox"');
      expect(source).not.toContain('Submit application');
    }
  });

  it('keeps the real agent responsibilities and approval stages inside the drawn sections', () => {
    for (const source of Object.values(copies)) {
      expect(source).toContain('Receive and store items');
      expect(source).toContain('Verify owners in person');
      expect(source).toContain('Earn on completed handovers');
      expect(source).toContain('How your application is approved');
      expect(source).toContain('Back to Sign In');
    }
  });

  it('uses the real payout wording without inventing an amount or timing', () => {
    const answer = 'Your share of the service fee is paid to a personal M-Pesa phone number, using M-Pesa Send Money.';
    for (const source of Object.values(copies)) expect(source).toContain(answer);
    expect(copies.mockup).toContain('This records your payout as pending settlement');
  });

  it('keeps the appearance preference control available inside the hero action group', () => {
    const page = readFileSync(join(process.cwd(), 'src/components/BecomeAgentView.tsx'), 'utf8');
    const nav = readFileSync(join(process.cwd(), 'src/components/Navbar.tsx'), 'utf8');
    const app = readFileSync(join(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(page).toContain('<div className="ba-actions rv d3">');
    expect(page).toContain('<AppearanceControl');
    expect(nav).toContain('showAppearanceControl = true');
    expect(app).toContain("showAppearanceControl={currentView !== 'becomeAgent'}");
    expect(app).toContain('appearance={appearancePreference}');
  });

  it('replaces dead footer placeholders with real public destinations', () => {
    for (const source of [copies.html, copies.mockup]) {
      expect(source).not.toContain('href="#"');
      expect(source).toContain('href="/terms"');
      expect(source).toContain('href="/privacy"');
      expect(source).toContain('href="/legal/index.html#claims"');
      expect(source).toContain('href="/help"');
      expect(source).toContain('Elligrace Technologies Ltd');
      expect(source).toContain('support@return4me.co.ke');
    }
  });
});
