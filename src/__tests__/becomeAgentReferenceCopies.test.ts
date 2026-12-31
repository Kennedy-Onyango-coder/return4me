import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(process.cwd(), 'design/return4me-design-handoff');
const copies = {
  jsx: readFileSync(join(root, 'reference/jsx/BecomeAgent--default.tsx'), 'utf8'),
  html: readFileSync(join(root, 'reference/html/BecomeAgent--default.html'), 'utf8'),
  mockup: readFileSync(join(root, 'mockup-source/BecomeAgent.dc.html'), 'utf8'),
};
const live = readFileSync(join(process.cwd(), 'src/components/BecomeAgentView.tsx'), 'utf8');
const footer = readFileSync(join(process.cwd(), 'src/components/PublicFooter.tsx'), 'utf8');

// RE-POINTED, with its reason. The first port of this board rewrote the three
// drawing copies to match the page it had built — it replaced the responsibility
// card titles, dropped the hero "Apply to become an agent" action and the drawn
// `#apply` section, rewrote the FAQ answer, and grew the cream panel and the
// footer — and then locked that altered copy here. That is the wrong direction:
// the drawing is the specification, and only a documented (a)/(b) correction may
// change it. The three copies are the immutable `612ccb6f` artboard again, and
// these assertions now pin THE DRAWING and the page that prints it.
//
// The live page's only differences from the drawing are the documented ones in
// docs/drawing-corrections.md (GROUP D):
//   · the six `href="#"` footer placeholders point at the real destinations;
//   · the hero "Apply to become an agent" action is a real link to /agent_portal
//     instead of the `#apply` anchor (the form it anchored to is not built);
//   · the drawn application form is NOT BUILT (bucket (c) — a drawn element with
//     no live behaviour). Its fields, uploads and consent checkbox stay in the
//     drawing and stay out of the page: the registration contract, the consent
//     and the secured upload flow live at /agent_portal.
describe('BecomeAgent — the drawing is the specification and the page prints it', () => {
  it('keeps the three responsibility cards as the artboard draws them', () => {
    for (const source of Object.values(copies)) {
      expect(source).toContain('Earn on each handover');
      expect(source).toContain('New people through your door');
      expect(source).toContain('Simple tools');
    }
    for (const title of ['Earn on each handover', 'New people through your door', 'Simple tools']) {
      expect(live).toContain(title);
    }
  });

  it('keeps the drawn hero action group, including the Apply action', () => {
    // The drawing points "Apply" at its own `#apply` anchor. The page keeps the
    // action, the arrow and the label, and points them at the registration that
    // actually exists. Reason for the live-side change: the drawn destination was
    // the drawn form, which is not built (DRAWN-NOT-LIVE, GROUP D).
    for (const source of Object.values(copies)) {
      expect(source).toContain('Apply to become an agent');
    }
    expect(copies.jsx).toContain('href="#apply"');
    expect(live).toContain('Apply to become an agent');
    expect(live).toContain('href="/agent_portal"');
    expect(live).not.toContain('href="#apply"');
    expect(live).toContain('Agent sign in');
  });

  it('keeps the drawn application form in the drawing, and builds none of it', () => {
    // The three copies are the 612ccb6f artboard: the form the designer drew is
    // still there, field for field, and stays there — the drawing is not edited
    // to fit the code. The page reproduces the card's frame, eyebrow, heading and
    // paragraph only; collecting a name, an M-Pesa number and an ID photograph on
    // a page that has nowhere to send them would be a drawn element with no live
    // behaviour (bucket (c)) and would mislead applicants.
    for (const source of Object.values(copies)) {
      expect(source).toContain('id="apply"');
      expect(source).toContain('Agent application');
    }
    for (const source of [copies.html, copies.mockup]) {
      expect(source).toContain('Submit application');
    }
    for (const field of [
      'Business name',
      'Contact person',
      'Area / landmark',
      'Opening hours',
      'National ID photograph',
      'Shop-front photograph',
    ]) {
      expect(copies.html).toContain(field);
      expect(live).not.toContain(field);
    }
    // `Personal M-Pesa number` is the one drawn form label the live page still
    // says, because the drawn "What you'll need" requirement says it: it is the
    // requirement line, not a form control.
    expect(copies.html).toContain('Personal M-Pesa number');
    expect(live).toContain('A Personal M-Pesa number');
    expect(live).toContain('Agent application');
    expect(live).not.toContain('Submit application');
    expect(live).not.toContain('<form');
    expect(live).not.toContain('type="file"');
    expect(live).not.toContain('type="checkbox"');
    expect(live).not.toContain('<input');
    expect(live).not.toContain('<select');
  });

  it('keeps the drawn FAQ answer and the drawn FAQ head', () => {
    const answer =
      'Your commission share depends on the item category and is set by Return4me. You see it on each handover in your Earnings tab before it is paid.';
    for (const source of Object.values(copies)) expect(source).toContain(answer);
    expect(live).toContain(answer);
    expect(live).not.toContain('Back to Sign In');
  });

  it('keeps the application hand-off inside the existing agent portal', () => {
    // The card's one primary action is a real link to /agent_portal, the single
    // surface that issues a code, holds a session, records consent and writes the
    // application. This page still calls no API of its own.
    expect(live).toContain('href="/agent_portal"');
    expect(live).toContain('onContinueToAgentPortal');
    expect(live).not.toContain('onApply');
    expect(live).not.toContain('/api/');
    expect(live).not.toMatch(/fetch\(|XMLHttpRequest|axios|apiFetch/);
    const app = readFileSync(join(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(app).toContain("onContinueToAgentPortal={() => navigate('/agent_portal', 'agent')}");
  });

  it('gives every drawn footer placeholder a real destination', () => {
    // The drawing prints six partner-policy labels over `href="#"`. The page
    // keeps the labels and answers each one.
    for (const label of [
      'Agent Partner Agreement',
      'Code of Conduct',
      'Claims and Handover',
      'Fees and Payouts',
      'Complaints',
      'Contact Support',
    ]) {
      expect(footer).toContain(label);
    }
    expect(footer).toContain('/legal/index.html#agent-agreement');
    expect(footer).toContain('/legal/index.html#agent-code');
    expect(footer).toContain('/legal/index.html#claims');
    expect(footer).toContain('/legal/index.html#complaints');
    expect(footer).not.toContain('href="#"');
  });
});
