import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import DisputesWorkspace from '../DisputesWorkspace';
import DisputeCaseDetail from '../DisputeCaseDetail';
import { toDisputeCases, type DisputeCase } from '../disputeCases';

// =============================================================================
// STEP 6 (GROUP H - item 4, Disputes & Refunds) - THE DRAWN BOARD, RENDERED.
// =============================================================================
// The Disputes tab used to be a stack of full-width cards. It is now the drawing
// from design/return4me-design-handoff/reference/jsx/AdminOps--disputes.tsx:
// KPI strip -> filter card -> six-column case table -> the case panel beside it.
//
// These assertions render the REAL components (react-dom/server) and pin:
//   * the four tiles and the five chips, in the drawing's order;
//   * the six drawn columns, in the drawing's order;
//   * the empty board's wording, which must never imply a queue was checked when
//     the read did not happen;
//   * that the container renders NO decision control of its own - the Award
//     buttons and the evidence loader stay in AdminView, where the guards are;
//   * that the case panel is an inline, labelled `<section>`, not a second
//     `aria-modal` dialog stacked under the resolve confirmation.
// =============================================================================

const claimant = (role: string, claimId: string, phone: string | null = null) => ({
  role,
  claim_id: claimId,
  owner_phone: phone,
  claim_status: 'active',
  has_paid_escrow: true,
});

const disputeRow = (overrides: Record<string, unknown> = {}) => ({
  id: 'DSP-1',
  item_id: 'ITM-1',
  created_at: '2026-11-01T09:00:00.000Z',
  resolved_at: null,
  resolved_by: null,
  resolved_claim_id: null,
  claimants: [
    claimant('original', 'CLM-A', '254700000001'),
    claimant('contesting', 'CLM-B', '254700000002'),
  ],
  ...overrides,
});

const oneCase = (overrides: Record<string, unknown> = {}): DisputeCase =>
  toDisputeCases([disputeRow(overrides)])[0];

const board = (disputes: unknown, refundsToReconcile: number | null = null) =>
  renderToStaticMarkup(
    React.createElement(DisputesWorkspace, {
      disputes,
      refundsToReconcile,
      regionLabel: 'Ownership disputes',
      renderCaseBody: () => null,
    }),
  );

describe('STEP 6: the board opens with the drawn KPI strip and filter card', () => {
  it('states the four tiles, in the drawing\u2019s order', () => {
    const html = board([]);

    expect(html).toContain('aria-label="Dispute queue summary"');

    const labels = ['Open disputes', 'Resolved', 'Refunds to reconcile', 'Missing claimant details'];
    const positions = labels.map((label) => html.indexOf(`>${label}</span>`));
    for (const position of positions) expect(position).toBeGreaterThan(-1);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('prints an em dash for the refund queue until that read has succeeded', () => {
    expect(board([], null)).toContain('has not been read successfully yet');
    // A real zero is a figure; an unread queue is not.
    expect(board([], 0)).toContain('Claims locked in refunding with an unknown provider outcome');
  });

  it('renders the drawn chips, the labelled search field and the period select', () => {
    const html = board([]);

    expect(html).toContain('aria-label="Quick dispute filters"');
    for (const label of ['All', 'Open', 'Resolved', 'Awarded to Claimant A', 'Awarded to Claimant B']) {
      expect(html).toContain(`>${label}</button>`);
    }
    expect(html).toContain('>Search disputes</label>');
    expect(html).toContain('Dispute ID, item, claim ID or phone');
    expect(html).toContain('>Raised</label>');
    expect(html).toContain('Filtering runs over the disputes this dashboard read already loaded');
    expect(html).toContain('aria-label="Clear all dispute filters"');
  });

  it('never offers the drawn Export CSV action, which has no endpoint behind it', () => {
    expect(board([disputeRow()], 1)).not.toContain('Export CSV');
  });
});

describe('STEP 6: the six drawn columns, in the drawing\u2019s order', () => {
  it('renders the header cells in the order the drawing draws them', () => {
    const html = board([disputeRow()]);
    const head = html.slice(html.indexOf('<thead>'), html.indexOf('</thead>'));

    const columns = ['Case', 'Kind', 'Item or claim', 'Claimants', 'Raised on', 'Status'];
    const positions = columns.map((column) => head.indexOf(`>${column}</th>`));
    for (const position of positions) expect(position).toBeGreaterThan(-1);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    // Six columns: no seventh invented and no column dropped for a narrow screen.
    expect(head.match(/<th scope="col"/g) ?? []).toHaveLength(6);
  });

  it('prints the server\u2019s own row facts and nothing calculated', () => {
    const html = board([disputeRow()]);

    expect(html).toContain('Ownership disputes from the dashboard snapshot');
    expect(html).toContain('aria-label="Open dispute DSP-1"');
    expect(html).toContain('DSP-1');
    expect(html).toContain('ITM-1');
    // Both claimants, in the server's order, with the phone the safe view ships.
    expect(html).toContain('Claimant A');
    expect(html).toContain('254700000001');
    expect(html).toContain('Claimant B');
    expect(html).toContain('254700000002');
    expect(html).toContain('>Open</');
    expect(html).toContain('Showing 1\u20131 of 1 loaded disputes');
  });

  it('reports the recorded award on the row of a resolved case', () => {
    const html = board([disputeRow({ resolved_by: 'admin@r4m.test', resolved_claim_id: 'CLM-B' })]);

    expect(html).toContain('>Resolved</');
    expect(html).toContain('Awarded claim: ');
    expect(html).toContain('Awarded to Claimant B');
  });

  it('says a claimant row came back empty rather than leaving the cell blank', () => {
    expect(board([disputeRow({ claimants: [] })])).toContain('Claimant details not returned');
  });

  it('says the board is empty in the words of what was actually loaded', () => {
    const html = board([]);

    expect(html).toContain('No ownership disputes have been raised.');
    expect(html).toContain('No loaded disputes to show');
    expect(html).toContain('This dashboard read returned no ownership disputes');
  });

  it('keeps the table inside the named, keyboard-reachable scroll region', () => {
    const html = board([disputeRow()]);

    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Ownership disputes"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('r4m-scroll-x');
  });
});

describe('STEP 6: the container renders no decision control of its own', () => {
  it('does not call the decision-block renderer while no case is open', () => {
    const renderCaseBody = vi.fn(() => null);
    const html = renderToStaticMarkup(
      React.createElement(DisputesWorkspace, {
        disputes: [disputeRow()],
        refundsToReconcile: null,
        regionLabel: 'Ownership disputes',
        renderCaseBody,
      }),
    );

    expect(renderCaseBody).not.toHaveBeenCalled();
    // Neither Award button and neither evidence loader belongs to the container.
    expect(html).not.toMatch(/Award Claimant [AB]</);
    expect(html).not.toMatch(/>Load evidence</);
  });

  it('states that opening a case issues no request', () => {
    expect(board([disputeRow()])).toContain(
      'Opening a case issues no request. A case\u2019s submitted evidence is read only when you press Load evidence, one case at a time.',
    );
  });
});

describe('STEP 6: the case panel is an inline, labelled section', () => {
  const panel = (entry: DisputeCase | null, children?: React.ReactNode) =>
    renderToStaticMarkup(
      React.createElement(DisputeCaseDetail, {
        entry,
        onClose: () => {},
        children,
      }),
    );

  it('draws a dashed placeholder while no case is open', () => {
    const html = panel(null);

    expect(html).toContain('r4m-admin-case-aside--empty');
    expect(html).toContain('aria-label="Dispute case panel"');
    expect(html).toContain('Open a case from the table to see its claimants');
    // Nothing of a case is claimed for a case that is not open.
    expect(html).not.toContain('r4m-admin-case-detail');
  });

  it('states the selected case\u2019s own facts', () => {
    const html = panel(oneCase());

    expect(html).toContain('aria-labelledby="r4m-admin-dispute-case-title"');
    expect(html).toContain('id="r4m-admin-dispute-case-title"');
    expect(html).toContain('Ownership dispute');
    expect(html).toContain('DSP-1');
    for (const term of ['Item', 'Raised on', 'Claimants', 'Decision']) {
      expect(html).toContain(`<dt>${term}</dt>`);
    }
    expect(html).toContain('2 returned');
    expect(html).toContain('Not decided');
    expect(html).toContain('aria-label="Close dispute case"');
  });

  it('reports the recorded winner and the administrator who recorded it', () => {
    const html = panel(
      oneCase({
        resolved_by: 'admin@r4m.test',
        resolved_at: '2026-11-05T10:00:00.000Z',
        resolved_claim_id: 'CLM-B',
      }),
    );

    expect(html).toContain('Awarded to Claimant B \u2014 claim CLM-B');
    expect(html).toContain('<dt>Decided by</dt>');
    expect(html).toContain('admin@r4m.test');
    expect(html).not.toContain('Not decided');
  });

  it('says claimant details were missing rather than printing a zero', () => {
    expect(panel(oneCase({ claimants: [] }))).toContain('Claimant details were not returned');
  });

  it('carries the supplied decision block inside the panel, and is not a second dialog', () => {
    const html = panel(oneCase(), React.createElement('button', { type: 'button' }, 'Award Claimant A'));

    expect(html.indexOf('r4m-admin-case-aside')).toBeLessThan(html.indexOf('Award Claimant A'));
    // An aria-modal drawer under the resolve confirmation would be a second
    // surface claiming to own the screen, which is why the panel is inline.
    expect(html).not.toContain('aria-modal');
    expect(html).not.toContain('role="dialog"');
  });
});

describe('STEP 6: the board adds no request, no endpoint and no second source of truth', () => {
  const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

  const boardModules = [
    'src/components/admin/disputes/disputeCases.ts',
    'src/components/admin/disputes/DisputesWorkspace.tsx',
    'src/components/admin/disputes/DisputesSummary.tsx',
    'src/components/admin/disputes/DisputesFilters.tsx',
    'src/components/admin/disputes/DisputesTable.tsx',
    'src/components/admin/disputes/DisputeCaseDetail.tsx',
  ];

  it('mentions no endpoint and calls no transport from any board module', () => {
    for (const path of boardModules) {
      const source = read(path);
      // No request of any kind: no URL literal, no transport, no client.
      expect(source).not.toMatch(/['"`]\s*\/api\//);
      expect(source).not.toContain('fetch(');
      expect(source).not.toContain('axios');
      expect(source).not.toContain('XMLHttpRequest');
      expect(source).not.toContain('apiClient');
    }
  });

  it('keeps the one resolve call, the evidence read and the guards in AdminView', () => {
    const view = read('src/components/AdminView.tsx');

    // Still exactly one resolve call, and still the screen's own handler.
    expect(view.split("fetch('/api/admin/disputes/resolve'").length - 1).toBe(1);
    expect(view).toContain('handleResolveDispute(dispute, claimant)');
    expect(view).toContain('onClick={() => fetchDisputeEvidence(caseId)}');
    expect(view).toContain('Award ${disputeClaimantRoleShort(claimant.role)}');
  });

  it('hands the board the snapshot it already read, never a fresh read', () => {
    const view = read('src/components/AdminView.tsx');

    expect(view).toContain('disputes={dashboardData.disputes}');
    expect(view).toContain(
      'refundsToReconcile={refundReconcileItems ? refundReconcileItems.length : null}',
    );
    expect(view).toContain('renderCaseBody=');
  });

  it('keeps the guarded refund reconciliation card, below the case board', () => {
    const view = read('src/components/AdminView.tsx');

    expect(view.indexOf('<DisputesWorkspace')).toBeLessThan(
      view.indexOf('Refunds Requiring Reconciliation'),
    );
    expect(view).toContain('Confirm refund EXECUTED');
    expect(view).toContain('Confirm refund NOT executed');
    expect(view).toContain('The queue cannot be declared empty until the read succeeds.');
  });
});

describe('STEP 6: the board geometry and tokens resolve in both appearances', () => {
  const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
  const sections = () => read('src/styles/r4m-ui/pages/admin-sections.css');

  it('sets the table and the case panel side by side from 1024px', () => {
    const css = sections();

    expect(css).toContain('.r4m-admin-case-board{');
    // STEP 7 (Group H, item 5): the drawn panel is 300px (`flex: 0 1 300px`), not
    // the 384px this rule reserved. The 640px table basis beside it is what makes
    // the drawn table card 738px wide; at 18.75rem the live card measures 736px.
    expect(css).toContain('grid-template-columns:minmax(0,1fr) minmax(0,18.75rem)');
    expect(css).toContain('@media (min-width:1024px)');
    expect(css).toContain('.r4m-admin-case-detail{');
  });

  it('draws the empty panel dashed, so it reads as a place to put a case', () => {
    const css = sections();

    expect(css).toContain('.r4m-admin-case-aside--empty{');
    expect(css).toContain('border-style:dashed');
  });

  it('takes its colours from tokens declared for the light and the dark appearance', () => {
    const tokens = read('src/index.css');

    // Light appearance on the console root, dark override on the same selector.
    expect(tokens).toContain('--r4m-admin-line: #e2e8e1;');
    expect(tokens).toContain("html[data-theme='dark'] .r4m-admin-console");
    expect(tokens).toContain('--r4m-admin-line: #2a3b31;');

    // The board layer introduces no literal colour of its own.
    const css = sections();
    expect(css).toContain('var(--r4m-admin-line)');
    expect(css).toContain('var(--r4m-admin-muted)');
  });
});
