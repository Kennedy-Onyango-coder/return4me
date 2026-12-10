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
// artboard now, and all six of its measurements pass — Auth--sign-in at 0.63%
// (1440) and 1.87% (390), Auth--sign-in-code at 0.66% and 1.83%, Auth--register
// at 0.64% and 1.51%, each one reading the same page height on both sides. The
// three code-step and Register states were closed by correcting the DRAWING, not
// the page: its sample "Code sent to j••••@gmail.com. It expires in 10 minutes."
// and its consent tick-box are copy no contract can produce, so the artboard now
// draws the sentence the endpoint answers with and the statement the register row
// really prints (mockup-source/Auth.dc.html:62 and :74). The BecomeAgent board is
// unchanged by this slice.

const parityConfig = readFileSync(
  path.join(process.cwd(), 'design/return4me-design-handoff/tools/parity.config.mjs'),
  'utf8',
);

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
    // moved, the drawing did.
    expect(stateBlock('Auth--sign-in-code')).toContain('DRAWING now draws that same sentence');
    expect(stateBlock('Auth--register')).toContain('DRAWING now draws that statement');
  });

  it('draws the copy the page can really print, not sample copy', () => {
    const drawing = readFileSync(
      path.join(process.cwd(), 'design/return4me-design-handoff/mockup-source/Auth.dc.html'),
      'utf8',
    );
    const view = readFileSync(path.join(process.cwd(), 'src/components/SignInView.tsx'), 'utf8');

    // The notice the code step prints is the login endpoint's own sentence
    // (src/server.ts:2106-2109), and the drawing carries that sentence, not a
    // sample. The register row is the statement the page prints, not a control.
    const notice =
      'If this account has a verified email address, a sign-in code has been sent to it. Otherwise, verify your email address first.';
    const consent = 'By creating an account you agree to the';
    // The panel prints whatever /api/customer/login answered — the page never
    // re-words that sentence — and the drawing carries the same sentence.
    expect(view).toContain('{notice ||');
    expect(drawing).toContain(notice);
    expect(view).toContain(consent);
    expect(drawing).toContain(consent);

    // Neither side may carry the claims that cannot be printed: an address that
    // would confirm the account exists, the ten-minute life the code does not
    // have (services/customerAuth.ts:38 is five minutes), the old consent label,
    // or a tick-box no register request accepts.
    for (const file of [drawing, view]) {
      expect(file).not.toContain('@gmail.com');
      expect(file).not.toContain('It expires in 10 minutes');
      expect(file).not.toContain('type="checkbox"');
    }
    // The drawing has no history to keep, so even the old wording is gone from it.
    expect(drawing).not.toContain('Terms of Use');
  });
});
