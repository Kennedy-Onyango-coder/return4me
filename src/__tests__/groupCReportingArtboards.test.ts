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
const parityConfig = read('design/return4me-design-handoff/tools/parity.config.mjs');

describe('GROUP C — the lost-report page survives a remount', () => {
  it('re-arms its mounted ref when the effect runs, like FinderView does', () => {
    // The ref used to be set false on unmount and never re-armed, so a
    // mount -> cleanup -> re-run cycle threw away the resolved category and
    // report reads: the wizard stayed on "Loading categories…" forever.
    expect(lostSection).toContain('mountedRef.current = true;');
    expect(lostSection).toContain('return () => { mountedRef.current = false; };');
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
    const cluster = lostWizard.indexOf('r4m-lost-identifier-cluster');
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
