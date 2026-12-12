import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// ============================================================================
// GROUP D — the BecomeAgent board moves the way it is drawn.
// ============================================================================
// `design/return4me-design-handoff/mockup-source/BecomeAgent.dc.html` declares
// five moving things and one switch that turns them all off:
//
//   :38  @keyframes rise   16px up, 0.9s, cubic-bezier(.2,.7,.2,1)  — hero eyebrow/h1/lead/CTA
//   :39  .d1/.d2/.d3       stagger .1/.2/.3s on h1, lead, CTA row
//   :40  @keyframes kb     scale 1.08 -> 1 over 8s on the photo
//   :41  .kb               animation:kb 8s ... both                  — on the photograph
//   :53-54 @keyframes slide 6px up, 0.4s, ease                       — opened FAQ answer
//   :56  @media (prefers-reduced-motion:reduce) — animation/transition off
//
// A drawn motion the page does not run is a parity gap the pixel harness cannot
// see (both sides are photographed at rest), so it is pinned here instead:
// every drawn keyframe has an implemented counterpart with the SAME values,
// every drawn moving element exists on the page, and motion has a
// reduced-motion path. `docs/motion-audit.md` records the same trace in prose.

const DRAWING = readFileSync(
  path.join(process.cwd(), 'design/return4me-design-handoff/mockup-source/BecomeAgent.dc.html'),
  'utf8',
);
const BECOME_CSS = readFileSync(path.join(process.cwd(), 'src/styles/r4m-ui/pages/become-agent.css'), 'utf8');
const BASE_CSS = readFileSync(path.join(process.cwd(), 'src/styles/r4m-ui/base.css'), 'utf8');
  it('keeps the drawn eight-second Ken Burns on the photo', () => {
    expect(DRAWING).toContain('@keyframes kb{from{transform:scale(1.08)}to{transform:scale(1)}}');
    expect(DRAWING).toContain('.kb{animation:kb 8s cubic-bezier(.2,.7,.2,1) both}');
    expect(BASE_CSS).toContain('@keyframes r4m-kb{from{transform:scale(1.08)}to{transform:scale(1)}}');
    expect(BASE_CSS).toContain('.r4m-ui .kb{animation:r4m-kb 8s cubic-bezier(.2,.7,.2,1) both}');
    // The class is on the photograph itself, and the photograph is the drawn one.
    expect(VIEW).toContain('className="kb"');
    expect(VIEW).toContain('/assets/return4me-agent-handover-1440w.webp');
  });

  it('lifts the three "Why join" cards on the drawn curve', () => {
    expect(DRAWING).toContain('transition:transform .45s cubic-bezier(.2,.7,.2,1)');
    expect(BECOME_CSS).toContain('transition:transform .45s cubic-bezier(.2,.7,.2,1),box-shadow .45s');
    expect(BECOME_CSS).toContain('.r4m-ui[data-r4m-page="become-agent"] .lift:hover{transform:translateY(-6px);box-shadow:0 28px 50px -26px rgba(11,59,38,.45)}');
    // Three drawn cards (one dark in the middle) and three on the page:
    expect((DRAWING.match(/class="lift"/g) || []).length).toBe(3);
    expect(VIEW).toContain("'ba-card lift'");
    expect(VIEW).toContain("'ba-card ba-card-dark lift'");
  });

const PUBLIC_OVERRIDES = readFileSync(path.join(process.cwd(), 'src/styles/r4m-ui/r3-public-overrides.css'), 'utf8');
const VIEW = readFileSync(path.join(process.cwd(), 'src/components/BecomeAgentView.tsx'), 'utf8');


describe('GROUP D — the BecomeAgent board moves the way it is drawn', () => {
  it('runs the drawn rise on the hero at the drawn .9s and .1/.2/.3s stagger', () => {
    // The drawing's own curve, distance and duration — become-agent.css loads
    // after base.css precisely so these values win.
    expect(DRAWING).toContain('@keyframes rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}');
    expect(BASE_CSS).toContain('@keyframes r4m-rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}');
    expect(BECOME_CSS).toContain('.r4m-ui[data-r4m-page="become-agent"] .rv{animation:r4m-rise .9s cubic-bezier(.2,.7,.2,1) both}');
    // Four drawn moving elements (eyebrow, h1, lead, CTA row) and four on the page:
    expect((DRAWING.match(/class="[^"]*rv[^"]*"/g) || []).length).toBeGreaterThanOrEqual(4);
    expect((VIEW.match(/className="eyebrow rv"/g) || []).length).toBe(1);
    expect((VIEW.match(/className="d rv d1"/g) || []).length).toBe(1);
    expect((VIEW.match(/className="ba-lead rv d2"/g) || []).length).toBe(1);
    expect((VIEW.match(/className="ba-actions rv d3"/g) || []).length).toBe(1);
    expect(BECOME_CSS).toContain('.r4m-ui[data-r4m-page="become-agent"] .d1{animation-delay:.1s}');
    expect(BECOME_CSS).toContain('.r4m-ui[data-r4m-page="become-agent"] .d2{animation-delay:.2s}');
    expect(BECOME_CSS).toContain('.r4m-ui[data-r4m-page="become-agent"] .d3{animation-delay:.3s}');
  });

  it('slides the opened FAQ answer on the drawn curve and rotates the plus', () => {
    expect(DRAWING).toContain('@keyframes slide{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}');
    expect(BECOME_CSS).toContain('@keyframes r4m-become-agent-slide{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}');
    expect(BECOME_CSS).toContain('.r4m-ui[data-r4m-page="become-agent"] .faq p{margin:0 0 22px;color:#3D4D44;line-height:1.65;font-size:15px;animation:r4m-become-agent-slide .4s ease both;max-width:760px}');
    // The drawing opens its first question; the page does the same.
    expect(VIEW).toContain('useState(0)');
    expect((VIEW.match(/'faq open'/g) || []).length).toBeGreaterThanOrEqual(1);
    expect((VIEW.match(/className="pl"/g) || []).length).toBeGreaterThanOrEqual(1);
    expect(BECOME_CSS).toContain('.r4m-ui[data-r4m-page="become-agent"] .faq.open .pl{transform:rotate(45deg);background:#EA7A1C}');
  });

  it('turns every one of those off when the visitor asks for less motion', () => {
    // Three layers, all of them required: the drawing declares the intent, base
    // neutralises the app-wide motion, and the entry overrides collapse what the
    // public pages add on top.
    expect(DRAWING).toContain('@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}');
    expect(BASE_CSS).toContain('@media (prefers-reduced-motion:reduce){.r4m-ui, .r4m-ui *, .r4m-ui *::before, .r4m-ui *::after{animation:none!important;transition:none!important}}');
    expect(PUBLIC_OVERRIDES).toContain('data-r4m-page="become-agent"');
    expect(PUBLIC_OVERRIDES).toContain('animation:none!important;transition:none!important');
  });
});
