import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// =============================================================================
// THE NAV'S TWO CLOSING BUTTONS FOLLOW THE PAGE'S OWN DRAWING
// =============================================================================
// The public artboards do not agree on the header's two buttons:
//
//   Main--default.html, Browse--default.html, ItemDetail--ordinary.html
//       .btn{min-height:46px;padding:0 20px}
//   BecomeAgent--default.html (and the ReportLost / ReportFound / Support
//   boards, which draw the same header)
//       .btn{min-height:48px;padding:0 22px}
//
// The live rule followed the partner board, so the three discovery pages
// painted a 2px taller header than their own artboard and pushed every row
// below it down 2px (harness element dump of Main--default@390: drawing
// `div.acts 256x46`, `Sign in 90x46`; live `264x48`, `94x48`). docs/
// drawing-corrections.md records the measurement and the fix.
//
// This tripwire pins the scoping: the partner metrics stay the default, and the
// three discovery boards get their own drawn 46/20 through the `R4mPage` the
// shell renders. Removing either half re-opens the gap on one side or the other.

const repoRoot = path.resolve(import.meta.dirname, '..', '..');
const componentsCss = fs.readFileSync(path.resolve(repoRoot, 'src/styles/r4m-ui/components.css'), 'utf8');

describe('public nav closing buttons follow the page drawing', () => {
  it('keeps the partner board metrics as the default', () => {
    expect(componentsCss).toContain('.r4m-ui .nav .acts .btn{min-height:48px;padding:0 22px;font-size:15px}');
  });

  it('gives Home, Browse and the item page their own drawn 46px/20px boxes', () => {
    for (const page of ['home', 'browse', 'item']) {
      expect(componentsCss, page).toContain(
        `.r4m-ui[data-r4m-page="shell"]:has(.r4m-ui[data-r4m-page="${page}"]) .nav .acts .btn`,
      );
    }
    expect(componentsCss).toContain('.nav .acts .btn{min-height:46px;padding:0 20px}');
  });

  it('does not reach the partner, report or legal boards', () => {
    for (const page of ['become-agent', 'report-lost', 'report-found', 'support']) {
      expect(componentsCss, page).not.toContain(`:has(.r4m-ui[data-r4m-page="${page}"]) .nav .acts .btn`);
    }
  });
});
