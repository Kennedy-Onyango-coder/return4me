import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.resolve(root, file), 'utf8');
const liveSource = read('src/components/BecomeAgentView.tsx');
const drawing = read('design/return4me-design-handoff/reference/jsx/BecomeAgent--default.tsx');
const styles = read('src/styles/r4m-ui/pages/become-agent.css');
const clean = (value: string) => value.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const live = clean(liveSource);
const requirements = liveSource.slice(liveSource.indexOf('const requirements'), liveSource.indexOf('const approvalStages'));
const responsibilities = liveSource.slice(liveSource.indexOf('const responsibilities'), liveSource.indexOf('const handoverSteps'));
const steps = liveSource.slice(liveSource.indexOf('const handoverSteps'), liveSource.indexOf('const requirements'));
const stages = liveSource.slice(liveSource.indexOf('const approvalStages'), liveSource.indexOf('const approvalNotes'));
const faqs = liveSource.slice(liveSource.indexOf('const faqs'), liveSource.indexOf('export default'));

describe('Become Agent — restored UX-10 behavioural contracts against the drawn page', () => {
  it('retains the drawn page as the structural source of truth', () => {
    for (const label of ['Become an Agent', 'Why join', 'How it works', "What you'll need", 'Agent FAQ']) {
      expect(drawing).toContain(label);
    }
  });

  it('keeps the live page section order aligned to the drawing', () => {
    const labels = ['agent-hero-heading', 'agent-why-heading', 'agent-how-heading', 'agent-faq-heading'];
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

  it('keeps the primary hero action on the existing agent portal', () => {
    expect(live).toContain('onClick={onContinueToAgentPortal}');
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

  it('keeps the three responsibilities in their drawn order', () => {
    expect([...responsibilities.matchAll(/title: '([^']+)'/g)].map((match) => match[1])).toEqual([
      'Earn on each handover', 'New people through your door', 'Simple tools',
    ]);
  });

  it('preserves the original community-footfall responsibility copy', () => {
    expect(responsibilities).toContain('New people through your door');
    expect(responsibilities).toContain('your business is named on every listing you hold');
  });

  it('preserves the original simple-tools responsibility copy', () => {
    expect(responsibilities).toContain('Simple tools');
    expect(responsibilities).toContain('confirm drop-off codes');
    expect(responsibilities).toContain('complete handovers');
  });

  it('preserves the original earnings responsibility with the approved settlement qualification', () => {
    expect(responsibilities).toContain('Earn on each handover');
    expect(responsibilities).toContain('A commission share for every completed handover');
    expect(responsibilities).toContain('settlement is approved and initiated');
  });

  it('keeps the four handover steps in operational order', () => {
    expect([...steps.matchAll(/title: (["'])(.*?)\1/g)].map((match) => match[2])).toEqual([
      "Confirm the finder's drop-off code", 'Keep it safe', "Match the owner's national ID", 'Hand over and get paid',
    ]);
  });

  it('does not promise a handover before identity and code verification', () => {
    expect(steps).toContain('owner');
    expect(steps).toContain('collection code');
    expect(faqs).toContain('guarded moment between two people in one place');
    expect(faqs).toContain('never an arrangement between strangers');
  });

  it('keeps exactly five application requirements', () => {
    expect((requirements.match(/^  '/gm) || []).length).toBe(5);
  });

  it('requires a real business or public-facing premises', () => {
    expect(requirements).toMatch(/business|shop/i);
    expect(requirements).toMatch(/fixed location|premises/i);
  });

  it('keeps the payout requirement limited to personal M-Pesa Send Money', () => {
    expect(requirements).toContain('An M-Pesa payout number');
    expect(requirements).toContain('a personal M-Pesa phone number');
    expect(requirements).toContain('M-Pesa Send Money');
  });

  it('does not present Till, Paybill or Pochi as supported payout destinations', () => {
    expect(requirements).toMatch(/Till numbers, Paybill numbers and Pochi la Biashara are not supported at launch/i);
  });

  it('requires national ID vetting without exposing an identity document publicly', () => {
    expect(requirements).toContain('national ID');
    expect(requirements).toContain('photograph of the ID document itself');
    expect(live).not.toMatch(/public.*(?:national ID|identity document)|(?:national ID|identity document).*public/i);
  });

  it('requires a business email address', () => {
    expect(requirements).toContain('business email address');
  });

  it('keeps the three real approval stages in order', () => {
    expect([...stages.matchAll(/label: '([^']+)'/g)].map((match) => match[1])).toEqual([
      'Details & location', 'Identity and premises review', 'Activation notice',
    ]);
  });

  it('does not imply applicants can receive items before administrator approval', () => {
    expect(live).toContain('An administrator approves your application before you can receive any item.');
  });

  it('keeps both activation gates explicit', () => {
    expect(live).toContain('Both steps must be complete before you can operate.');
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
    expect(live).not.toMatch(/useEffect|useReducer|useRef|useMemo|useCallback/);
  });

  it('routes both drawn agent actions through the existing agent portal callback', () => {
    expect(live).toContain('onClick={onContinueToAgentPortal}');
    expect(live).toContain('Agent sign in');
    expect(live).not.toContain('onClick={onSignIn}');
    expect(live).not.toMatch(/fetch\(|XMLHttpRequest|axios|apiFetch/);
    expect(live).not.toContain('/api/');
  });

  it('creates no second registration form or credential collection UI', () => {
    expect(live).not.toMatch(/<form|<input|<textarea|<select/);
  });

  it('does not read or write browser storage or cookies', () => {
    expect(live).not.toMatch(/localStorage|sessionStorage|document\.cookie/);
  });

  it('does not invent fixed earnings, percentages or payout amounts', () => {
    expect(live).not.toMatch(/\bKES\b|\bKSh\b|shillings|\d+(?:\.\d+)?\s*%/i);
  });

  it('keeps settlement conditional on the dispute window and approval', () => {
    expect(live).toContain('pending settlement');
    expect(live).toContain('dispute window closes');
    expect(live).toContain('settlement is approved and initiated');
  });

  it('uses the drawing’s hero, card, FAQ and motion vocabulary', () => {
    for (const className of ['ba-hero', 'ba-photo', 'ba-badge', 'ba-cards', 'ba-howrow', 'ba-need', 'ba-faq', 'faq']) {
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
  it('keeps the drawn typography ladder instead of introducing arbitrary sizes', () => {
    const sizes = [...new Set([...drawing.matchAll(/fontSize:\s*"(\d+px)"/g)].map((match) => match[1]))]
      .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));
    // The 14px sample existed only inside the inert application form, which is a documented drawing correction.
    expect(sizes).toEqual(['15px', '17px', '18px', '24px', '26px', '44px', '48px', '68px']);
  });

  it('keeps public-facing copy free of demo and placeholder language', () => {
    expect(live).not.toMatch(/coming soon|under construction|lorem ipsum|placeholder text|this is a demo|fake data|sample data/i);
  });

  it('keeps the drawn page free of emoji decoration', () => {
    expect(liveSource).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u);
  });

});
