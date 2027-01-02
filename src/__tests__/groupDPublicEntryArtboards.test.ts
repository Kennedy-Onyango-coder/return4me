import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// ============================================================================
// GROUP D — Become an Agent and Sign in / Register artboard parity.
// ============================================================================
// Group D is the pair of public entry boards that follow the reporting pages:
// BecomeAgent--default (/become-an-agent) and the three Auth states that share
// /sign-in (sign-in, its code step, and Register).
//
// Nothing here measures pixels — the harness does that. These assertions pin what
// this slice established, so a later edit cannot quietly undo it:
//   1. every drawn state is mapped and measurable — a real route plus the public
//      chrome mocks — instead of the empty `/* setup: ... *​/` stub, which
//      measured nothing because the page answered the real API, the navbar's
//      session read came back 401, and the walk photographed an error state the
//      drawing never shows;
//   2. where the drawing and the page differ, the difference is WRITTEN DOWN in
//      that state's own note, not hidden behind a mask or a skipped state.
//
// GROUP D RE-PIN result, for the record: the Auth page is the drawn split
// artboard, and all six of its measurements pass after Step 2f — Auth--sign-in at
// 0.09% (1440) and 0.30-0.39% (390), Auth--sign-in-code at 0.13-0.16% and
// 0.37-0.46% (heights 900/900 and 1143/1143), Auth--register at 0.31% and
// 0.86/0.78/0.86% on three consecutive runs (1331/1331), each one reading the
// same page height on both sides. Step 2e closed the code step by correcting the
// DRAWING, not the page (bucket b, docs/drawing-corrections.md): the drawn sample
// "Code sent to j••••@gmail.com. It expires in 10 minutes." names an address the
// endpoint never names and a life that is really five, so the artboard now draws
// the sentence /api/customer/login answers with (src/server.ts:2108) at
// mockup-source/Auth.dc.html:62, reference/html/Auth--sign-in-code.html:53 and
// reference/jsx/Auth--sign-in-code.tsx:45-47. Step 2f applied the other recorded
// bucket-b correction — the left photo panel's caption — to all seven Auth
// drawing copies: the artboard had said "Owners, finders, agents and
// administrators all sign in here. You're taken to the right dashboard for your
// role.", which is false (administrators use /console, agents /agent_portal), and
// at 390 it was 6 350 of the register board's differing pixels (1.22% of the
// page). The page never changed. The register consent tick-box is still
// drawing-only copy no contract can produce. The BecomeAgent board is unchanged
// by this slice.

const parityConfig = readFileSync(
  path.join(process.cwd(), 'design/return4me-design-handoff/tools/parity.config.mjs'),
  'utf8',
);

// The one sentence the sent panel may draw: the /api/customer/login answer,
// verbatim (src/server.ts:2108). The drawn sample it replaces is recorded in
// docs/drawing-corrections.md so the correction stays reversible.
const SENT_PANEL_SENTENCE =
  'If this account has a verified email address, a sign-in code has been sent to it. Otherwise, verify your email address first.';

// The one sentence the left photo panel may draw: the page's own caption
// (src/components/SignInView.tsx:260). The artboard's old sentence — "Owners,
// finders, agents and administrators all sign in here. You're taken to the right
// dashboard for your role." — is false: administrators sign in at /console and
// agents at /agent_portal (src/App.tsx:266-271). Step 2f applied that recorded
// bucket-b correction to all seven Auth drawing copies; the old sentence stays
// in docs/drawing-corrections.md so the change is reversible.
const LEFT_PANEL_SENTENCE =
  'Customers and claimants sign in with a phone and a one-time code. Agents and administrators have their own pages.';

const GROUP_D_STATES = [
  'BecomeAgent--default',
  'Auth--sign-in',
  'Auth--sign-in-code',
  'Auth--register',
] as const;

/** The text of one state's entry, from its key to the entry's closing brace. */
function stateBlock(state: string): string {
  const start = parityConfig.indexOf(`'${state}': {`);
  expect(start).toBeGreaterThan(-1);
  const end = parityConfig.indexOf('\n  },', start);
  expect(end).toBeGreaterThan(start);
  return parityConfig.slice(start, end);
}

describe('GROUP D — every drawn public entry state is mapped and measurable', () => {
  it('replaces the empty stub with a route and the chrome the page reads', () => {
    for (const state of GROUP_D_STATES) {
      const block = stateBlock(state);
      expect(block).toContain('route: ');
      // Both pages are public and fetch nothing of their own, so the shared
      // public-chrome mock is the whole setup — no walk, no invented state.
      expect(block).toContain('mockPublicChrome(page)');
      expect(block).not.toContain('/* setup:');
    }
  });

  it('skips nothing and masks nothing: both pages are reachable public routes', () => {
    for (const state of GROUP_D_STATES) {
      const block = stateBlock(state);
      // A skip would mean the state is unreachable. It is not: /become-an-agent
      // and /sign-in are both in the public route table.
      expect(block).not.toContain('skip:');
      // An empty mask is the honest default here — nothing on either page is
      // hidden because the app cannot draw it.
      expect(block).toContain('mask: []');
    }
  });

  it('records each divergence in the note instead of relaxing the gate', () => {
    // The drawing's BecomeAgent ends in the six-field application with two photo
    // uploads and the agreement checkbox. The live page carries no form at all:
    // /agent_portal owns those fields, and a second form here would be a second
    // registration path.
    expect(stateBlock('BecomeAgent--default')).toContain('hands registration to /agent_portal');
    // GROUP D RE-PIN — the drawing's Auth page is no longer "the two-account
    // chooser": /sign-in now IS the drawn split artboard and runs the customer
    // flow in place. The code step and the Register tab are therefore reachable
    // states of that same page, and each note says which drawn control reaches
    // it and what the live-only content does.
    expect(stateBlock('Auth--sign-in')).toContain('the drawn split artboard as a whole page');
    expect(stateBlock('Auth--sign-in')).toContain('Agent or administrator?');
    expect(stateBlock('Auth--sign-in-code')).toContain('reached by the drawn phone field');
    expect(stateBlock('Auth--register')).toContain('First / Last name');
    // The one element removed from the drawing is recorded, with its reason.
    expect(stateBlock('Auth--register')).toContain('docs/drawing-corrections.md');
    // Both closing rows are copy corrections, and both say so: the page never
    // moved, the drawing did — and Step 1 then restored the drawings, so the
    // notes have to say the correction is recorded and unapplied again, not
    // that the artboard now prints the page's sentence.
    expect(stateBlock('Auth--sign-in-code')).toContain('the drawing now draws the endpoint sentence');
    expect(stateBlock('Auth--register')).toContain('the restored drawing still draws that control');
  });

  it('keeps the immutable Auth drawings and records non-live sample copy as a correction', () => {
    const drawing = readFileSync(
      path.join(process.cwd(), 'design/return4me-design-handoff/mockup-source/Auth.dc.html'),
      'utf8',
    );
    const register = readFileSync(
      path.join(process.cwd(), 'design/return4me-design-handoff/reference/html/Auth--register.html'),
      'utf8',
    );
    const codeStep = readFileSync(
      path.join(process.cwd(), 'design/return4me-design-handoff/reference/html/Auth--sign-in-code.html'),
      'utf8',
    );
    const corrections = readFileSync(path.join(process.cwd(), 'docs/drawing-corrections.md'), 'utf8');
    const view = readFileSync(path.join(process.cwd(), 'src/components/SignInView.tsx'), 'utf8');

    // The sent-panel sample is now corrected IN the drawing (bucket b, docs/
    // drawing-corrections.md): the panel draws the endpoint's own sentence
    // (src/server.ts:2108), because naming the address and a ten-minute life
    // cannot be printed. The register consent checkbox is still drawing-only.
    expect(drawing).toContain(SENT_PANEL_SENTENCE);
    expect(drawing).not.toContain('It expires in 10 minutes');
    expect(drawing).toContain('I agree to the');
    expect(register).toContain('type="checkbox"');
    expect(codeStep).toContain(SENT_PANEL_SENTENCE);

    // Step 2f, bucket b: the left-panel caption is the page's own sentence in
    // every drawn copy, and the false "administrators all sign in here" wording
    // is gone from the drawing (it is kept in the corrections record).
    expect(drawing).toContain(LEFT_PANEL_SENTENCE);
    expect(drawing).not.toContain('administrators all sign in here');
    expect(register).toContain(LEFT_PANEL_SENTENCE);
    expect(codeStep).toContain(LEFT_PANEL_SENTENCE);
    expect(view).toContain(LEFT_PANEL_SENTENCE);
    expect(corrections).toContain('APPLIED in Step 2f');
    expect(view).not.toContain('type="checkbox"');
    expect(view).not.toContain('@gmail.com');
    expect(view).toContain('{notice ||');

    // These known false/sample drawing elements stay documented, not silently
    // rewritten. Step 1 intentionally restores the immutable originals.
    expect(corrections).toContain('Auth artboards — GROUP D re-pin');
    expect(corrections).toContain('j••••@gmail.com');
    expect(corrections).toContain('ten-minute life is really five');
    expect(corrections).toContain('RECORDED — immutable 6f896c04 restoration');
  });
});
