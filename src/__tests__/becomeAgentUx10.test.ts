import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// The live Become Agent screen was ported to the approved five-part artboard in
// Group D/E/F. These source contracts protect that implementation (not the
// superseded UX-10 component hierarchy) and its real agent/payout boundaries.
const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.resolve(root, file), 'utf8');
const source = read('src/components/BecomeAgentView.tsx');
const code = source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const pageCss = read('src/styles/r4m-ui/pages/become-agent.css');

describe('Become Agent artboard structure', () => {
  it('renders the approved hero, why, process and FAQ sections in order', () => {
    const ids = ['agent-hero-heading', 'agent-why-heading', 'agent-how-heading', 'agent-faq-heading'];
    const positions = ids.map(id => source.indexOf(`aria-labelledby="${id}"`));
    expect(positions.every(position => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect((code.match(/<section\b/g) || []).length).toBe(4);
    expect(code).toContain('className="fade-in rv ba-page"');
  });

  it('keeps the three real responsibilities and four operational handover steps', () => {
    const responsibilities = source.slice(source.indexOf('const responsibilities:'), source.indexOf('const handoverSteps'));
    expect([...responsibilities.matchAll(/title: '([^']+)'/g)].map(match => match[1])).toEqual([
      'Receive and store items', 'Verify owners in person', 'Earn on completed handovers',
    ]);
    const steps = source.slice(source.indexOf('const handoverSteps'), source.indexOf('const requirements'));
    expect([...steps.matchAll(/title: (["'])(.*?)\1/g)].map(match => match[2])).toEqual([
      "Confirm the finder's drop-off code", 'Keep it safe', "Match the owner's national ID", 'Hand over and get paid',
    ]);
    expect(code).toContain('responsibilities.map');
    expect(code).toContain('handoverSteps.map');
  });

  it('states the real five application requirements and supported payout method', () => {
    const requirements = source.slice(source.indexOf('const requirements:'), source.indexOf('const approvalStages'));
    expect((requirements.match(/^  '/gm) || []).length).toBe(5);
    expect(requirements).toContain('An M-Pesa payout number');
    expect(requirements).toContain('a personal M-Pesa phone number');
    expect(requirements).toMatch(/not supported at launch/i);
    expect(requirements).toContain('M-Pesa Send Money');
    expect(requirements).toContain('national ID');
    expect(requirements).toContain('business email address');
  });

  it('describes the actual three approval stages and both activation gates', () => {
    const stages = source.slice(source.indexOf('const approvalStages'), source.indexOf('const approvalNotes'));
    expect([...stages.matchAll(/label: '([^']+)'/g)].map(match => match[1])).toEqual([
      'Details & location', 'Identity and premises review', 'Activation notice',
    ]);
    expect(code).toContain('approvalStages.map');
    expect(code).toContain('An administrator approves your application before you can receive any item.');
    expect(code).toContain('Both steps must be complete before you can operate.');
  });

  it('keeps the same existing portal as the only registration and sign-in destination', () => {
    expect(code).toContain('onContinueToAgentPortal');
    expect(code).toContain('Agent sign in');
    expect(code).toContain('Agent sign-in and registration are handled on the same secure page.');
    expect(code).not.toMatch(/fetch\(|XMLHttpRequest|axios|apiFetch/);
    expect(code).not.toMatch(/localStorage|sessionStorage|document\.cookie/);
    expect(code).not.toMatch(/<form|<input|<textarea|<select/);
    expect(code).not.toContain('/api/');
  });

  it('preserves truthful payout and settlement wording without invented economics', () => {
    expect(code).toContain('a share of the recovery fee for that handover');
    expect(code).toContain('Personal M-Pesa');
    expect(code).toContain('pending settlement');
    expect(code).toMatch(/not supported at launch/i);
    expect(code).not.toMatch(/\bKES\b|\bKSh\b|shillings|\d+(?:\.\d+)?\s*%/i);
  });

  it('uses native accessible FAQ controls and artboard touch targets', () => {
    expect(code).toContain('aria-expanded={open}');
    expect(code).toContain('aria-controls={`agent-faq-answer-${index}`}');
    expect(code).toContain('type="button"');
    expect(pageCss).toContain('.ba-faq button');
    expect(pageCss).toMatch(/\.ba-faq button\{[^}]*min-height:44px/);
    expect(pageCss).toMatch(/\.btn\{[^}]*min-height:48px/);
    expect(code).not.toMatch(/role="button"|<div[^>]*onClick=/);
  });

  it('keeps the four FAQ topics and their truthful answers', () => {
    for (const question of [
      'How much do I earn per handover?', 'When do I get paid?',
      'What if the wrong person collects an item?', 'Can I change my payout number later?',
    ]) expect(source).toContain(question);
    expect(code).toContain('faqs.map');
  });
});
