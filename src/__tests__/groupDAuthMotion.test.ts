import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// ============================================================================
// GROUP D — the motion the Auth artboard draws, and the motion the page runs.
// ============================================================================
// `design/return4me-design-handoff/mockup-source/Auth.dc.html` declares four
// moving things and one switch that turns them all off:
//
//   :30  .thumbk   the Sign in / Register thumb, `transition:transform .45s
//                  cubic-bezier(.2,.7,.2,1)`
//   :31  @keyframes rise  16px up, 0.55s, `cubic-bezier(.2,.7,.2,1)`
//   :33  @keyframes kb    scale 1.1 -> 1 over 10s on the photo
//   :35  @media (prefers-reduced-motion:reduce) — animation and transition off
//
// A drawn motion the page does not run is a parity gap the pixel harness cannot
// see (both sides are photographed at rest), so it is pinned here instead: every
// drawn keyframe has an implemented counterpart with the SAME values, every
// drawn moving element exists on the page, and motion has a keyboard path and a
// reduced-motion path. `docs/motion-audit.md` records the same trace in prose.

const DRAWING = readFileSync(
  path.join(process.cwd(), 'design/return4me-design-handoff/mockup-source/Auth.dc.html'),
  'utf8',
);
const AUTH_CSS = readFileSync(path.join(process.cwd(), 'src/styles/r4m-ui/pages/auth.css'), 'utf8');
const BASE_CSS = readFileSync(path.join(process.cwd(), 'src/styles/r4m-ui/base.css'), 'utf8');
const OVERRIDES_CSS = readFileSync(path.join(process.cwd(), 'src/styles/r4m-ui/entry-overrides.css'), 'utf8');
const VIEW = readFileSync(path.join(process.cwd(), 'src/components/SignInView.tsx'), 'utf8');


describe('GROUP D — the Auth board moves the way it is drawn', () => {
  it('runs the drawn rise on the same three forms, at the drawn 16px and 0.55s', () => {
    // The drawing's own curve and distance, not the app-wide 24px/0.6s default:
    // auth.css loads after base.css precisely so these values win.
    expect(DRAWING).toContain('@keyframes rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}');
    expect(AUTH_CSS).toContain('@keyframes r4m-auth-rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}');
    expect(AUTH_CSS).toContain('.r4m-ui[data-r4m-page="auth"] .rv{animation:r4m-auth-rise .55s cubic-bezier(.2,.7,.2,1) both}');
    // Three drawn forms (sign-in, code step, register) and three on the page:
    // the form, which sign-in and register share, the code step and the pending
    // panel. The count is the inventory: none of the stages may stay static.
    expect((DRAWING.match(/class="rv"/g) || []).length).toBe(3);
    expect((VIEW.match(/className="rv"/g) || []).length).toBe(3);
  });

  it('keeps the drawn ten-second Ken Burns on the photo', () => {
    expect(DRAWING).toContain('@keyframes kb{from{transform:scale(1.1)}to{transform:scale(1)}}');
    expect(DRAWING).toContain('.kb{animation:kb 10s cubic-bezier(.2,.7,.2,1) both}');
    expect(AUTH_CSS).toContain('@keyframes r4m-auth-kb{from{transform:scale(1.1)}to{transform:scale(1)}}');
    expect(AUTH_CSS).toContain('.r4m-ui[data-r4m-page="auth"] .kb{animation:r4m-auth-kb 10s cubic-bezier(.2,.7,.2,1) both}');
    // The class is on the photograph itself, and the photograph is the drawn one.
    expect(VIEW).toContain('className="kb"');
    expect(VIEW).toContain('/assets/return4me-app-user-nairobi-1440w.webp');
  });

  it('slides the tab thumb on the drawn curve, driven by state, not by a class', () => {
    expect(DRAWING).toContain('transition:transform .45s cubic-bezier(.2,.7,.2,1)');
    expect(AUTH_CSS).toContain('transition:transform .45s cubic-bezier(.2,.7,.2,1)');
    // The thumb is one element that moves (transform: thumbShift), so the drawn
    // slide happens on the same two-position track the drawing has.
    expect(VIEW).toContain('className="thumbk"');
    expect(VIEW).toContain('transform: thumbShift');
    expect(VIEW).toContain('aria-hidden="true"');
    expect(AUTH_CSS).toContain('transition:color .3s');
    expect(AUTH_CSS).toContain('.r4m-ui[data-r4m-page="auth"] .tabs button.on{color:#0B3B26}');
  });

  it('gives the keyboard the same path through the tabs that the mouse has', () => {
    expect(VIEW).toContain('role="tablist"');
    expect((VIEW.match(/role="tab"/g) || []).length).toBe(2);
    expect(VIEW).toContain("aria-selected={mode === 'signin'}");
    expect(VIEW).toContain("aria-selected={mode === 'register'}");
    // Roving tabindex: one stop in the tablist, arrows move within it.
    expect(VIEW).toContain("tabIndex={mode === 'signin' ? 0 : -1}");
    expect(VIEW).toContain("tabIndex={mode === 'register' ? 0 : -1}");
    expect(VIEW).toContain("if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;");
    expect(VIEW).toContain('e.preventDefault();');
    expect(VIEW).toContain('tabRefs.current[next]?.focus();');
    // Both tabs are the SAME code path as a click, so keyboard and pointer cannot
    // drift apart: one switchMode, used by onKeyDown and onClick alike. (The third
    // switchMode caller is the pending panel's way back, at :479.)
    expect(VIEW).toContain("onClick={() => switchMode('signin')}");
    expect(VIEW).toContain("onClick={() => switchMode('register')}");
    expect((VIEW.match(/switchMode\(/g) || []).length).toBe(4);
    expect((VIEW.match(/onKeyDown=\{\(e\) => onTabKeyDown\(/g) || []).length).toBe(2);
  });

  it('keeps the drawn hover and focus feedback on the controls it applies to', () => {
    // The drawing's buttons and inputs animate transform/background/border; the
    // page keeps those transitions and adds the focus ring the drawing implies
    // but cannot show in a still.
    expect(AUTH_CSS).toContain('transition:transform .2s,background .2s,box-shadow .25s');
    expect(AUTH_CSS).toContain('transition:border-color .2s,box-shadow .2s');
    expect(BASE_CSS).toContain('.r4m-ui .btn-p:hover{background:#145236;color:#fff;transform:translateY(-1px);');
    expect(BASE_CSS).toContain('.r4m-ui .in:focus{outline:none;border-color:#145236;box-shadow:0 0 0 4px rgba(20,82,54,.15)}');
    expect(BASE_CSS).toContain('.r4m-ui .lift:hover{transform:translateY(-6px)');
  });

  it('turns every one of those off when the visitor asks for less motion', () => {
    // Three layers, all of them required: the drawing declares the intent, base
    // neutralises the app-wide motion, and the entry overrides collapse what the
    // public pages add on top.
    expect(DRAWING).toContain('@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}');
    expect(BASE_CSS).toContain('@media (prefers-reduced-motion:reduce){.r4m-ui, .r4m-ui *, .r4m-ui *::before, .r4m-ui *::after{animation:none!important;transition:none!important}}');
    expect(OVERRIDES_CSS).toContain('@media (prefers-reduced-motion: reduce)');
    expect(OVERRIDES_CSS).toContain('animation-duration: .01ms !important;');
    expect(OVERRIDES_CSS).toContain('transition-duration: .01ms !important;');
  });
});
