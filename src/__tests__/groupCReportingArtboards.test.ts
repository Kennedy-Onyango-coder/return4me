import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// ============================================================================
// GROUP C — Report lost and Report found artboard parity.
// ============================================================================
// These assertions pin the decisions the port made, so a later change cannot
// quietly undo them. They are source assertions, in the same style as the other
// artboard-parity suites in this folder: the parity tool itself
// (design/return4me-design-handoff/tools/design-parity.mjs) is what measures the
// pixels, and these tests are the guard rails around the behaviour it cannot
// observe.

const root = process.cwd();
const read = (relative: string) => fs.readFileSync(path.join(root, relative), 'utf8');

const app = read('src/App.tsx');
const reportLostView = read('src/components/ReportLostView.tsx');
const lostSection = read('src/components/customer/LostReportsSection.tsx');
const lostWizard = read('src/components/customer/LostReportWizard.tsx');
const finderView = read('src/components/FinderView.tsx');
const stepperTsx = read('src/components/ui/Stepper.tsx');
const reportingOverrides = read('src/styles/r4m-ui/r2-reporting-overrides.css');
const parityConfig = read('design/return4me-design-handoff/tools/parity.config.mjs');
const lostPresentation = read('src/config/lostReportPresentation.ts');

// The React-free descriptor is imported, not re-read as text: its behaviour (the
// short drawn label, and the fall-through for a category the drawing does not
// draw) is what the two source assertions below are checking the wizard honours.
import { getLostReportCategoryTile } from '../config/lostReportPresentation';
// GROUP C v2 — the found journey's drawn type tile is exercised, not restated.
import { getFoundReportTypeTile } from '../config/foundReportPresentation';

describe('GROUP C — the lost-report page survives a remount', () => {
  it('re-arms its mounted ref when the effect runs, like FinderView does', () => {
    // The ref used to be set false on unmount and never re-armed, so a
    // mount -> cleanup -> re-run cycle threw away the resolved category and
    // report reads: the wizard stayed on "Loading categories…" forever.
    expect(lostSection).toContain('mountedRef.current = true;');
    expect(lostSection).toContain('return () => { mountedRef.current = false; };');
  });
});

describe('GROUP C — the lost-report category tiles are the drawing\'s tiles', () => {
  // The drawing's step 1 is eight tiles, each an icon chip over one or two words.
  // The live page used to print the whole taxonomy name in a tile with no chip,
  // which is why that grid was the largest single block of difference on the
  // state. These assertions pin both halves of the fix: the descriptor prints the
  // short word, and the wizard renders the chip.
  it('prints the drawing\'s short word for each drawn category', () => {
    expect(getLostReportCategoryTile('national-id', 'National ID Card')).toEqual({
      label: 'National ID',
      icon: 'document',
      drawn: true,
    });
    expect(getLostReportCategoryTile('kenya-driving-licence', 'Kenya Driving Licence (Smart DL)'))
      .toMatchObject({ label: 'Driving Licence', icon: 'licence', drawn: true });
    expect(getLostReportCategoryTile('passport', 'Travelling Passport'))
      .toMatchObject({ label: 'Passport', drawn: true });
    expect(getLostReportCategoryTile('bunch-of-keys', 'Bunch of Keys'))
      .toMatchObject({ label: 'Keys', icon: 'keys', drawn: true });
  });

  it('falls through to the real name for a category the drawing does not draw', () => {
    // No invented short word and no invented icon: an unknown category renders its
    // true taxonomy name, so a newly seeded category can never be mislabelled.
    expect(getLostReportCategoryTile('drone', 'Drone (quadcopter)')).toEqual({
      label: 'Drone (quadcopter)',
      icon: null,
      drawn: false,
    });
  });

  it('renders the chip and keeps the full category name as the accessible name', () => {
    expect(lostPresentation).toContain('export function getLostReportCategoryTile');
    expect(lostWizard).toContain('CATEGORY_TILE_ICONS');
    // The descriptor is called with the live category and its live name; the
    // second argument is the wizard's own `categoryNameText` local.
    expect(lostWizard).toContain('getLostReportCategoryTile(categoryId, categoryNameText)');
    // The chip: `.ic` is the class the reporting overrides already style at 36px,
    // and the glyph inside it is decorative (the label carries the meaning).
    expect(lostWizard).toContain('<span className="ic" aria-hidden="true">');
    // Neither the announced name nor the hover title is shortened. Both read the
    // wizard's own `categoryNameText` local — the same value handed to the
    // descriptor above — so the accessible name is the live taxonomy name.
    expect(lostWizard).toContain('aria-label={categoryNameText}');
    expect(lostWizard).toContain('title={categoryNameText}');
    // The visible text is the descriptor's word, never the raw taxonomy name.
    expect(lostWizard).toContain('<span>{tile.label}</span>');
  });
});

describe('GROUP C — the ReportLost success state is the artboard panel', () => {
  it('renders the drawing\'s panel instead of the wizard once a report exists', () => {
    expect(reportLostView).toContain('r4m-lost-report-success');
    expect(reportLostView).toContain('Your lost report is live');
    expect(reportLostView).toContain('REPORT REFERENCE');
    expect(reportLostView).toContain('Go to My Account');
    expect(reportLostView).toContain('Keep searching found items');
  });

  it('is told about the new report by the section that owns the submission', () => {
    expect(lostSection).toContain('onReportCreated?: (reference: string, unclassified: boolean) => void');
    expect(lostSection).toContain('onReportCreated?.(reference, unclassified);');
    expect(reportLostView).toContain('onReportCreated={(reference, unclassified) => setCreated({ reference, unclassified })}');
  });

  it('reaches the customer\'s account through the existing navigation', () => {
    expect(app).toContain('onOpenAccount={() => navigate(\'/account\', \'owner\')}');
  });

  it('keeps the alert promise email-only', () => {
    // The product alerts by email. The success panel must not promise a channel
    // the app does not have, and the drawing's own copy is email-only too.
    expect(reportLostView).toContain('You\'ll get an email as soon as something looks like a match.');
    for (const channel of ['SMS', 'WhatsApp', 'Whatsapp']) {
      expect(reportLostView).not.toContain(channel);
    }
  });
});

describe('GROUP C — the identifier cluster asks where the drawing asks', () => {
  it('lives on step 2, not on step 1', () => {
    const stepTwo = lostWizard.indexOf('STEP 2 — DESCRIBE IT');
    const stepThree = lostWizard.indexOf('STEP 3 — WHERE AND WHEN');
    // GROUP C v2 — the cluster is the drawn `<fieldset>` (its style lives in the
    // module's own IDENTIFIER_FIELDSET constant) rather than the old
    // `r4m-lost-identifier-cluster` wrapper class. Same block, same position.
    const cluster = lostWizard.indexOf('<fieldset style={IDENTIFIER_FIELDSET}>');
    expect(stepTwo).toBeGreaterThan(-1);
    expect(stepThree).toBeGreaterThan(stepTwo);
    expect(cluster).toBeGreaterThan(stepTwo);
    expect(cluster).toBeLessThan(stepThree);
  });

  it('keeps every identifier field, handler and hint unchanged', () => {
    // Presentation only: the same three controls, the same state keys.
    expect(lostWizard).toContain("label={'What kind of number is it?'}");
    expect(lostWizard).toContain("onChange={(e) => set('documentType', e.target.value)}");
    expect(lostWizard).toContain("onChange={(e) => set('documentNumber', e.target.value)}");
    expect(lostWizard).toContain('Stored only as a one-way fingerprint.');
  });
});

describe('GROUP C — the reporting artboards draw no site footer', () => {
  it('suppresses the public footer on /report-lost and /found, like /item/:id', () => {
    expect(app).toContain("route.kind !== 'item'");
    expect(app).toContain("&& route.kind !== 'reportLost'");
    expect(app).toContain("&& !(route.kind === 'view' && route.view === 'finder') && (");
  });
});

describe('GROUP C — the reporting cards carry the drawing\'s progress bar', () => {
  it('draws the rail\'s `.bar` once, inside the shared Stepper, derived from the step', () => {
    // The ReportLost artboard carries a 4px `.bar` > `i` under the four circles
    // at 0% / 33.3333% / 66.6666% / 100%. GROUP C slice 1 first hand-rolled that
    // bar in each wizard beside a `<ol>` rail that then had to be bent back into
    // the drawing with stylesheet overrides. It now lives where
    // IMPLEMENTATION_SPEC.md §5 puts it — inside the shared `Stepper` — so there
    // is one rail, one bar and no override layer. This guard pins that ownership.
    expect(stepperTsx).toContain("<div className=\"bar\" style={{ marginTop: '20px' }}>");
    expect(stepperTsx).toContain('(safeIndex / (steps.length - 1)) * 100');
    expect(stepperTsx).toContain("className={isCompleted ? 'stp done' : isCurrent ? 'stp cur' : 'stp'}");
    for (const [name, source] of [['lost wizard', lostWizard], ['found wizard', finderView]] as const) {
      expect(source, `${name} must not hand-roll a second progress bar`).not.toContain('<div className="bar"');
    }
  });
});

describe('GROUP C — /report-lost is ONE card, drawn once', () => {
  it('strips the legacy wizard card so the page card is the only frame', () => {
    // `mockup-fidelity.css` still gives `.r4m-lost-report-wizard` a border,
    // radius, padding and shadow for the legacy shell. Inside the artboard card
    // that drew a card inside a card (two frames, 56px of invented padding) in
    // every drawn state. The override wins on specificity, so the legacy rule
    // itself is untouched.
    const rule = reportingOverrides.slice(reportingOverrides.indexOf('.r4m-ui[data-r4m-page="report-lost"] .r4m-lost-report-wizard{'));
    expect(rule.startsWith('.r4m-ui[data-r4m-page="report-lost"] .r4m-lost-report-wizard{')).toBe(true);
    for (const declaration of ['padding:0', 'border:0', 'border-radius:0', 'background:transparent', 'box-shadow:none']) {
      expect(rule.slice(0, rule.indexOf('}'))).toContain(declaration);
    }
  });

  it('shows the page heading once: the section\'s copy is dashboard-only', () => {
    // The public entry point renders the drawing's heading above the card and
    // opens the section with `startInWizard`, so the section must not print a
    // second "Report a lost item" inside the card. The private account dashboard
    // (no page heading, wizard opened from a button) still gets it.
    expect(lostSection).toContain('{!startInWizard && (');
    expect(reportLostView).toContain("{'Report a lost item'}");
    expect(reportLostView).toContain('startInWizard');
  });
});

describe('GROUP C — the harness mocks the endpoints\' real contract', () => {
  it('answers the category suggestion as services/ocr.ts does', () => {
    // services/ocr.ts returns `{ categoryId, confidence, available: true }`, and
    // the page only accepts a suggestion when `available` is truthy. A mock
    // without it made the walk render the "could not identify the item type"
    // fallback — an error state the drawing never shows.
    expect(parityConfig).toContain("json: { categoryId: 'other', confidence: 0.92, available: true }");
    expect(parityConfig).toContain('available: true }');
  });
});

describe('GROUP C — the parity harness covers all twelve drawn states', () => {
  it('maps every ReportLost and ReportFound state with a walk, not a guess', () => {
    for (const state of [
      'ReportLost--step-1', 'ReportLost--step-2', 'ReportLost--step-3', 'ReportLost--step-4', 'ReportLost--success',
      'ReportFound--step-1', 'ReportFound--step-1-photo-accepted', 'ReportFound--step-2', 'ReportFound--step-3',
      'ReportFound--step-4', 'ReportFound--step-5', 'ReportFound--success',
    ]) {
      expect(parityConfig).toContain(`'${state}': {`);
    }
  });

  it('records why a state cannot match instead of relaxing the threshold', () => {
    expect(parityConfig).toContain('note:');
    // The two pages' own reads are mocked; the camera and the OCR are not.
    expect(parityConfig).toContain("await page.route('**/api/items/analyze'");
    expect(parityConfig).toContain('const FINDER_PHOTO_PNG');
  });
});

describe('GROUP C v2 — the drawn type tile, the cream photo tile and the review walk', () => {
  it('prints the drawing\'s own review tile: short word, dot, document kind', () => {
    // reference/jsx/ReportFound--step-5.tsx binds the `Item type` value to
    // `catShow` and draws "Other · Non-document". The seeded taxonomy name is the
    // same fact in a sentence ("Other (describe it) — Non-Document Item"), and
    // printing it there wrapped onto a second line at 390px.
    expect(getFoundReportTypeTile('other-item', 'Other (describe it) — Non-Document Item', false)).toBe('Other · Non-document');
    expect(getFoundReportTypeTile('other-document', 'Other (describe it) — Sensitive Document', true)).toBe('Other document · Document');
    expect(getFoundReportTypeTile('national-id', 'National ID Card', true)).toBe('National ID · Document');
    // A category the map does not draw falls through to the real name, the same
    // honest fall-through the heading and the lost flow's tiles use.
    expect(getFoundReportTypeTile('mystery-thing', 'Mystery Thing', false)).toBe('Mystery Thing · Non-document');
    // The journey reads it from the confirmed category, not from an id alone.
    expect(finderView).toContain('getFoundReportTypeTile(confirmedCategory.id, confirmedCategory.name_en, isSensitiveCategory)');
  });

  it('paints the accept-state tile on the drawing\'s cream radial ground', () => {
    // The artboard's `.ph` rule (styles/r4m-ui.base.css) gives the 220×180 tile a
    // radial cream ground. Without it the live tile was a transparent rectangle
    // wherever the drawing shows that ground.
    const rule = reportingOverrides.slice(
      reportingOverrides.indexOf('.r4m-ui[data-r4m-page="report-found"] .r4m-finder-photo-tile{'),
    );
    const declarations = rule.slice(0, rule.indexOf('}'));
    expect(declarations).toContain('flex:0 0 220px');
    expect(declarations).toContain('height:180px');
    expect(declarations).toContain('background:radial-gradient(120% 90% at 50% 30%,#F4EFE3 0%,#E2DACA 100%)');
  });

  it('walks the review with the answers the drawing prints', () => {
    // The review tiles draw "Not provided" for the description and
    // "Kangaroo · 520 · Blue" for brand/model/colour, and the masked contacts
    // "0712 ••• 345" / "j••••@gmail.com". Typing the describe stage's long prose
    // instead cost the 390px state a wrapped line in two different rows.
    expect(parityConfig).toContain('const walkFinderToReview = async (page) => {');
    expect(parityConfig).toContain("await page.getByLabel('M-Pesa phone number').fill('0712333345');");
    expect(parityConfig).toContain("await page.getByLabel('Email address').fill('jwanjiru@gmail.com');");
    expect(parityConfig).toContain("await page.getByLabel('Colour', { exact: true }).fill('Blue');");
    expect(parityConfig).toContain("await page.getByLabel('Model', { exact: true }).fill('520');");
    // The review state uses it, and only the review state does.
    expect(parityConfig.match(/await walkFinderToReview\(page\);/g)?.length).toBe(1);
  });

  it('masks the drawing\'s own photograph, and nothing else, on the accept state', () => {
    // The 220×180 frame holds the visitor's photograph. The drawing stands a
    // sample illustration in it, which can never match an upload, so only that
    // illustration is masked — the tile's size, radius and ground stay compared.
    expect(parityConfig).toContain("refMask: ['div.ph > svg']");
    // The mask is the REFERENCE's, so the live photograph is still painted,
    // screenshotted and diffed; it is the drawing's sample that is excluded.
    expect(parityConfig).not.toContain("mask: ['div.ph > svg']");
  });
});
