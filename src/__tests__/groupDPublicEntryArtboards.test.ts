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
// Nothing here claims visual parity — neither page matched its artboard in this
// slice. These assertions pin the two things the slice DID establish, so a later
// edit cannot quietly undo them:
//   1. every drawn state is mapped and measurable — a real route plus the public
//      chrome mocks — instead of the empty `/* setup: ... *​/` stub, which
//      measured nothing because the page answered the real API, the navbar's
//      session read came back 401, and the walk photographed an error state the
//      drawing never shows;
//   2. where the drawing and the page differ, the difference is WRITTEN DOWN in
//      that state's own note, not hidden behind a mask or a skipped state.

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
    // The drawing's Auth page is the phone-and-code form with Sign in / Register
    // tabs; the live route is the two-account chooser.
    expect(stateBlock('Auth--sign-in')).toContain('the live route is the two-account chooser');
    // The code step and the Register tab have no counterpart on this route.
    expect(stateBlock('Auth--sign-in-code')).toContain('the destination surface does');
    expect(stateBlock('Auth--register')).toContain('registration belongs to the account surface');
  });
});
