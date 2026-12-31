import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// ============================================================================
// Become Agent — UX-10 behavioural contracts against the DRAWN page.
// ============================================================================
// RE-POINTED, with its reason. This suite was first written against a port that
// had rewritten the artboard to match itself: the responsibility cards, the hero
// action group, the cream panel and the FAQ answer had all been replaced with
// the page's own words, and the drawn `#apply` application section had been
// deleted. The drawing is the specification, so the three copies are the
// immutable `612ccb6f` artboard again and every assertion below now pins the
// drawn sentence.
//
// RE-POINTED AGAIN, with its reason. A second pass had built the drawn
// application form (inputs, two uploads, a consent checkbox, a submit) and then
// thrown every value away when handing over to /agent_portal. That is a drawn
// element with no live behaviour (bucket (c)), and it misleads applicants:
// handling a national ID photograph belongs only in the real, secured
// registration. The form is NOT built. The card keeps the drawing's frame,
// eyebrow, heading and paragraph and prints what registration actually is, with
// one primary real link to /agent_portal. The drawn fields stay in the drawing
// and are recorded as DRAWN-NOT-LIVE in docs/drawing-corrections.md (GROUP D).
const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.resolve(root, file), 'utf8');
const liveSource = read('src/components/BecomeAgentView.tsx');
const drawing = read('design/return4me-design-handoff/reference/jsx/BecomeAgent--default.tsx');
const styles = read('src/styles/r4m-ui/pages/become-agent.css');
const clean = (value: string) => value.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const live = clean(liveSource);
const responsibilities = liveSource.slice(liveSource.indexOf('const responsibilities'), liveSource.indexOf('const handoverSteps'));
const steps = liveSource.slice(liveSource.indexOf('const handoverSteps'), liveSource.indexOf('const requirements'));
// The end anchor was `const counties`. Reason: the drawn county select is one of
// the drawn form controls this page does not build, so the table is gone.
const requirements = liveSource.slice(liveSource.indexOf('const requirements'), liveSource.indexOf('const registrationSteps'));
const registrationSteps = liveSource.slice(liveSource.indexOf('const registrationSteps'), liveSource.indexOf('const faqs'));
const faqs = liveSource.slice(liveSource.indexOf('const faqs'), liveSource.indexOf('export default'));

describe('Become Agent — behavioural contracts against the drawn page', () => {
  it('retains the drawn page as the structural source of truth', () => {
    for (const label of ['Become an Agent', 'Why join', 'How it works', "What you'll need", 'Agent application', 'Agent FAQ']) {
      expect(drawing).toContain(label);
    }
  });

  it('keeps the live page section order aligned to the drawing', () => {
    const labels = ['agent-hero-heading', 'agent-why-heading', 'agent-how-heading', 'agent-apply-heading', 'agent-faq-heading'];
    const positions = labels.map((label) => liveSource.indexOf('aria-labelledby="' + label + '"'));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('renders exactly one page-level h1', () => {
    expect((live.match(/<h1\b/g) || []).length).toBe(1);
  });

  it('keeps the hero heading and core role description from the drawing', () => {
    expect(drawing).toContain('Turn your counter into a');
    expect(liveSource).toContain('Turn your counter into a');
    expect(liveSource).toContain('Approved agents');
  });

  it('keeps the drawn hero actions, including the Apply action and the agent portal', () => {
    // RE-POINTED, with its reason. The drawing's Apply action is `href="#apply"`,
    // an anchor into the form that is not built. The page keeps the action and
    // makes it a real link to /agent_portal, the surface it really leads to; the
    // click is handed to the same navigation App.tsx already uses.
    expect(drawing).toContain('href="#apply"');
    expect(live).toContain('href="/agent_portal"');
    expect(live).not.toContain('href="#apply"');
    expect(live).toContain('Apply to become an agent');
    expect(live).toContain('onClick={openPortal}');
    expect(live).toContain('onContinueToAgentPortal()');
    expect(live).toContain('Agent sign in');
    expect(live).not.toContain('window.location');
  });

  it('keeps the hero image and its meaningful alternative text', () => {
    expect(liveSource).toContain('/assets/return4me-agent-handover-1440w.webp');
    expect(liveSource).toContain('A Return4me agent handing a wallet back to its owner');
  });

  it('retains the verified-partner badge shown in the drawing', () => {
    expect(live).toContain('ba-badge');
    expect(live).toContain('ShieldCheck');
    expect(drawing).toContain('Shown on every item you hold');
  });

  it('keeps the three responsibilities in their drawn order and words', () => {
    expect([...responsibilities.matchAll(/title: '([^']+)'/g)].map((match) => match[1])).toEqual([
      'Earn on each handover', 'New people through your door', 'Simple tools',
    ]);
  });

  it('explains that a handover is what earns the commission', () => {
    expect(responsibilities).toContain('A commission share for every completed handover');
    expect(responsibilities).toContain('once the dispute window closes');
  });

  it('explains the footfall the drawing promises without inventing a figure', () => {
    expect(responsibilities).toContain('Finders and owners visit your shop');
    expect(responsibilities).toContain('your business is named on every listing you hold');
    expect(live).not.toMatch(/\bKES\b|\bKSh\b|shillings|\d+(?:\.\d+)?\s*%/i);
  });

  it('keeps the tools responsibility to the three real actions', () => {
    expect(responsibilities).toContain('One dashboard to confirm drop-off codes');
    expect(responsibilities).toContain('complete handovers');
  });

  it('keeps the four handover steps in operational order', () => {
    expect([...steps.matchAll(/title: (["'])(.*?)\1/g)].map((match) => match[2])).toEqual([
      "Confirm the finder's drop-off code", 'Keep it safe', "Match the owner's national ID", 'Hand over and get paid',
    ]);
  });

  it('does not promise a handover before identity and code verification', () => {
    expect(steps).toContain('owner');
    expect(steps).toContain('collection code');
    expect(requirements).toContain('seen only by reviewers');
  });

  it('keeps exactly five application requirements', () => {
    // One of the five is written with double quotes because it contains an
    // apostrophe (`aren't supported`), so the count accepts either quote mark.
    expect((requirements.match(/^  ['"]/gm) || []).length).toBe(5);
  });

  it('requires a real, public-facing premises', () => {
    expect(requirements).toMatch(/business|shop/i);
    expect(requirements).toMatch(/physical business location|counter or reception/i);
  });

  it('keeps the payout requirement limited to personal M-Pesa', () => {
    expect(requirements).toContain('A Personal M-Pesa number');
    expect(requirements).toMatch(/Till, Paybill and Pochi la Biashara aren't supported/i);
  });

  it('requires national ID vetting without exposing an identity document publicly', () => {
    expect(requirements).toContain('national ID');
    expect(live).not.toMatch(/public.*(?:national ID|identity document)|(?:national ID|identity document).*public/i);
  });

  it('keeps the drawn agreement requirement', () => {
    expect(requirements).toContain('Agent Partner Agreement and Code of Conduct');
  });

  it('does not imply applicants can be approved without an administrator', () => {
    expect(live).toContain('An administrator reviews every application and confirms your payout number by phone before you go live.');
  });

  it('retains the four drawn FAQ topics', () => {
    for (const question of [
      'How much do I earn per handover?', 'When do I get paid?',
      'What if the wrong person collects an item?', 'Can I change my payout number later?',
    ]) expect(faqs).toContain(question);
  });

  it('uses an accessible button for each FAQ disclosure', () => {
    expect(live).toContain('aria-expanded={open}');
    expect(live).toContain('aria-controls=');
    expect(live).toContain('type="button"');
  });

  it('keeps FAQ state local to disclosure behaviour only', () => {
    expect(live).toContain('const [openFaq, setOpenFaq] = useState(0)');
    expect(live).not.toMatch(/useEffect|useReducer|useMemo|useCallback/);
    // RE-POINTED, with its reason. This used to assert that the two `useRef`
    // handles in the file belonged to the drawn file inputs. The file inputs are
    // not built (DRAWN-NOT-LIVE), so the page holds no refs at all and no
    // component state beyond the open FAQ row.
    expect([...live.matchAll(/useRef/g)].length).toBe(0);
    expect([...live.matchAll(/useState\(/g)].length).toBe(1);
  });

  it('hands the drawn application card to the existing agent portal without building a form', () => {
    // RE-POINTED, with its reason. This used to pin `onApply` and the drawn
    // "Submit application" control. Neither exists any more: the drawn form's
    // fields, uploads and consent checkbox are DRAWN-NOT-LIVE, and the card
    // carries a real link to /agent_portal with the registration steps instead.
    expect(live).toContain('id="apply"');
    expect(live).toContain('Agent application');
    expect(live).toContain('ba-applycard');
    expect(live).toContain('href="/agent_portal"');
    expect(live).toContain('Start your application');
    expect(live).not.toContain('Submit application');
    expect(live).not.toContain('onApply');
    expect(live).not.toContain('<form');
    expect(live).not.toContain('<input');
    expect(live).not.toContain('<select');
    expect(live).not.toContain('type="file"');
    expect(live).not.toContain('type="checkbox"');
    expect(live).not.toMatch(/fetch\(|XMLHttpRequest|axios|apiFetch/);
    expect(live).not.toContain('/api/');
    // The registration the button leads to is described truthfully: the emailed
    // verification link, the business name, the service county and sub-county,
    // the personal M-Pesa number and the two vetting photographs.
    expect(registrationSteps).toContain('confirm your email address with the link it emails you');
    expect(registrationSteps).toContain('your business name');
    expect(registrationSteps).toContain('service county and sub-county');
    expect(registrationSteps).toContain('personal M-Pesa number');
    expect(registrationSteps).toContain('national ID and a shop-front photograph');
    // …and it promises nothing the drawing does not: no fee, no percentage, no
    // "contact person" or "opening hours" the registration never asks for.
    expect(registrationSteps).not.toContain('Contact person');
    expect(registrationSteps).not.toContain('Opening hours');
  });

  it('does not read or write browser storage or cookies', () => {
    expect(live).not.toMatch(/localStorage|sessionStorage|document\.cookie/);
  });

  it('keeps the drawn step-four settlement wording and invents no figure', () => {
    expect(steps).toContain('Your commission is booked, then paid once the dispute window closes.');
    expect(live).not.toMatch(/\bKES\b|\bKSh\b|shillings|\d+(?:\.\d+)?\s*%/i);
  });

  it("uses the drawing's hero, card, apply, FAQ and motion vocabulary", () => {
    for (const className of ['ba-hero', 'ba-photo', 'ba-badge', 'ba-cards', 'ba-howrow', 'ba-need', 'ba-apply', 'ba-faq', 'faq']) {
      expect(live).toContain(className);
    }
    for (const motionClass of ['rv', 'd1', 'd2', 'd3', 'kb', 'lift']) {
      expect(live).toContain(motionClass);
    }
  });

  it('keeps the three icon sizes explicit and within the drawn scale', () => {
    const sizes = [...live.matchAll(/size=\{(\d+)\}/g)].map((match) => Number(match[1]));
    expect(sizes).toEqual([20, 20, 14]);
    expect(sizes.every((size) => size >= 14 && size <= 20)).toBe(true);
  });

  it('keeps the drawn FAQ touch target and hover treatment in the page stylesheet', () => {
    expect(styles).toMatch(/\.faq button\{[^}]*min-height:44px/);
    expect(styles).toContain('.faq.open .pl');
    expect(styles).toContain('transition');
  });

  it('keeps the drawn primary button minimum target size', () => {
    expect(styles).toMatch(/\.btn\{[^}]*min-height:48px/);
  });
});
