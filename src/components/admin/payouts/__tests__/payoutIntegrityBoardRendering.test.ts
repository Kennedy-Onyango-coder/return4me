import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import PayoutIntegrityFilters from '../PayoutIntegrityFilters';
import PayoutIntegrityHubDetail from '../PayoutIntegrityHubDetail';
import PayoutIntegritySummary from '../PayoutIntegritySummary';
import PayoutIntegrityWorkspace from '../PayoutIntegrityWorkspace';
import { PENDING_EARNINGS_UNSTATABLE_TEXT } from '../PayoutIntegrityHubsTable';
import { NOT_RECORDED_TEXT } from '../PayoutReconciliationTable';
import { EMPTY_PAYOUT_INTEGRITY_FILTERS } from '../payoutIntegrityBoard';
import {
  readPayoutIntegrityHubs,
  summarizePayoutIntegrity,
} from '../payoutIntegrityPresentation';

// =============================================================================
// STEP 7 (GROUP H - item 5, Payout Integrity) — WHAT THE DRAWN BOARD RENDERS
// =============================================================================
// The drawing puts four metric tiles, a filter card, a hub table (with the row
// window and pager in its footer) and a right-hand panel for the selected hub on
// one screen. This file pins that the console renders those PARTS, in that order,
// from the rows the dashboard payload already returned — and that the parts it
// does NOT render (a Period select, an Export action, a correction control) stay
// absent, because the console has nothing behind them.
//
// Assertions run against REAL rendered HTML via `react-dom/server`, the same
// approach as the sibling rendering tests: the workspace's initial state is the
// unfiltered first page, which is exactly the state a first paint shows.
// =============================================================================

const EM_DASH = '\u2014';
const EN_DASH = '\u2013';

const source = (file: string) =>
  readFileSync(path.resolve(process.cwd(), 'src/components/admin/payouts', file), 'utf8');

const rows = readPayoutIntegrityHubs([
  {
    id: 'hub-payable',
    business_name: 'Payable Hub',
    payout_eligibility: {
      eligible: true,
      risk_class: 'eligible',
      masked_destination: '2547****789',
      summary: 'Format and method only.',
    },
    pending_earnings: 1500,
    pending_earnings_count: 2,
  },
  {
    id: 'hub-refused',
    business_name: 'Refused Hub',
    payout_eligibility: {
      eligible: false,
      risk_class: 'refused_destination_not_a_personal_mpesa_phone',
      masked_destination: '2541****222',
    },
    pending_earnings: null,
    pending_earnings_count: 4,
  },
  { id: 'hub-unreadable', business_name: 'Unreadable Hub' },
]);

const summary = summarizePayoutIntegrity(rows);

const boardHtml = renderToStaticMarkup(
  React.createElement(PayoutIntegrityWorkspace, {
    rows,
    source: 'read' as const,
    summary,
    sentence: 'SENTENCE-UNDER-THE-TABLE',
    policyNote: 'LAUNCH-POLICY-NOTE',
    unresolvedPayoutsCount: 5,
    regionLabel: 'Payout eligibility by hub',
  }),
);

describe('the board renders the drawn parts, in the drawn order', () => {
  it('opens with the metric strip, then the filter card, then the table card', () => {
    const strip = boardHtml.indexOf('r4m-admin-kpi-strip');
    const filters = boardHtml.indexOf('r4m-admin-filter-bar');
    const table = boardHtml.indexOf('r4m-admin-data-table');
    const aside = boardHtml.indexOf('r4m-admin-case-aside');
    expect(strip).toBeGreaterThan(-1);
    expect(filters).toBeGreaterThan(strip);
    expect(table).toBeGreaterThan(filters);
    expect(aside).toBeGreaterThan(table);
  });

  it('prints the section\u2019s own counts and the server\u2019s unresolved figure', () => {
    expect(boardHtml).toContain('aria-label="Payout integrity summary"');
    // 1 payable, 2 not payable - the same counts the sentence under the table states.
    expect(boardHtml).toContain(`r4m-admin-kpi__value">${summary.payable}<`);
    expect(boardHtml).toContain(`r4m-admin-kpi__value">${summary.notPayable}<`);
    expect(boardHtml).toContain(`r4m-admin-kpi__value">5<`);
    // A refusal is drawn as a risk, an unresolved queue as attention.
    expect(boardHtml).toContain('r4m-admin-kpi--risk');
    expect(boardHtml).toContain('r4m-admin-kpi--attention');
  });

  it('offers no Period select and no Export action it could not honour', () => {
    // A hub row carries no timestamp of its own and there is no export endpoint, so
    // either control would be a control that does nothing.
    expect(boardHtml).not.toContain('Period');
    expect(boardHtml).not.toContain('Export');
    expect(boardHtml).not.toContain('<select');
  });

  it('says in the filter card that it narrows the hubs already loaded', () => {
    // The search field carries a visible, labelled <label for>, not a placeholder
    // standing in for a name.
    expect(boardHtml).toContain('Search hubs</label>');
    expect(boardHtml).toMatch(/<label for="[^"]*"[^>]*>Search hubs<\/label>/);
    expect(boardHtml).toContain('placeholder="Hub name, hub reference or masked destination"');
    expect(boardHtml).toContain(
      'Filtering runs over the hubs this dashboard read already loaded',
    );
    expect(boardHtml).toContain('aria-label="Quick payout-integrity filters"');
    expect(boardHtml).toContain('Verdict unreadable');
    expect(boardHtml).toContain('aria-label="Clear all payout-integrity filters"');
  });

  it('states how many of the loaded hubs matched', () => {
    expect(boardHtml).toContain('All 3 loaded hubs shown');
  });
});

describe('the hub table keeps its footer, its pager and its keyboard reach', () => {
  it('writes the row window and keeps both pager buttons in the footer', () => {
    expect(boardHtml).toContain('r4m-admin-data-table-footer');
    expect(boardHtml).toContain(`Showing 1${EN_DASH}3 of 3 loaded hubs`);
    expect(boardHtml).toContain('aria-label="Show the previous page of hubs"');
    expect(boardHtml).toContain('aria-label="Show the next page of hubs"');
    // Three rows fit on one page, so both pager buttons are disabled - and so is
    // Clear filters, because nothing is filtered yet. No other control is.
    expect(boardHtml.match(/disabled=""/g)).toHaveLength(3);
  });

  it('makes each row reference a real button that opens that hub', () => {
    expect(boardHtml).toContain('aria-label="Open hub hub-payable"');
    expect(boardHtml).toContain('aria-label="Open hub hub-refused"');
    // The reference value is the button's own text, so a keyboard user can read the
    // hub and press it in one stop.
    expect(boardHtml).toContain('>hub-payable</button>');
  });

  it('keeps the select-a-row handler on a button, not on the <tr>', () => {
    // A click handler on a table row is unreachable by keyboard; the drawn board's
    // clickable row is therefore implemented as a button inside the row header.
    const tableSource = source('PayoutIntegrityHubsTable.tsx');
    expect(tableSource).not.toMatch(/<tr[^>]*onClick/);
    expect(tableSource).toContain('<th scope="row"');
    expect(tableSource).toContain('aria-label={payoutIntegrityHubOpenLabel(row)}');
  });
});

describe('the two statements under the table are printed in place', () => {
  it('prints the list-state sentence and the launch-policy note below the table', () => {
    const table = boardHtml.indexOf('</table>');
    expect(table).toBeGreaterThan(-1);
    expect(boardHtml.indexOf('SENTENCE-UNDER-THE-TABLE')).toBeGreaterThan(table);
    expect(boardHtml.indexOf('LAUNCH-POLICY-NOTE')).toBeGreaterThan(table);
  });

  it('omits the policy note entirely when the caller passes none', () => {
    const withoutNote = renderToStaticMarkup(
      React.createElement(PayoutIntegrityWorkspace, {
        rows,
        source: 'read' as const,
        summary,
        sentence: 'SENTENCE',
        unresolvedPayoutsCount: 5,
        regionLabel: 'Payout eligibility by hub',
      }),
    );
    expect(withoutNote).toContain('SENTENCE');
    expect(withoutNote).not.toContain('LAUNCH-POLICY-NOTE');
  });

  it('leaves the aside in its empty state until a hub is opened', () => {
    expect(boardHtml).toContain('r4m-admin-case-aside--empty');
    expect(boardHtml).toContain('aria-label="Hub payout panel"');
    expect(boardHtml).toContain('Opening a hub issues no request.');
  });
});

describe('the summary strip never prints a figure the payload did not carry', () => {
  it('prints em dashes for the hub counts when the list was not read', () => {
    const unread = renderToStaticMarkup(
      React.createElement(PayoutIntegritySummary, {
        summary: { total: 0, payable: 0, notPayable: 0, unreadable: 0 },
        source: 'unreadable' as const,
        unresolvedPayoutsCount: 5,
      }),
    );
    // The two hub counts and the uncounted destination-changes tile are all em
    // dashes - and no 0 claiming every hub is payable.
    expect(unread.match(new RegExp(`r4m-admin-kpi__value">${EM_DASH}<`, 'g'))).toHaveLength(3);
    expect(unread).not.toContain('r4m-admin-kpi__value">0<');
    expect(unread).toContain('did not carry a readable list of hubs');
  });

  it('prints the em dash for an unresolved count the server did not report', () => {
    const unreported = renderToStaticMarkup(
      React.createElement(PayoutIntegritySummary, {
        summary,
        source: 'read' as const,
        unresolvedPayoutsCount: undefined,
      }),
    );
    expect(unreported).toContain('did not report a count');
    expect(unreported).not.toContain('r4m-admin-kpi__value">5<');
  });
});

describe('the filter card states what it matched, from the numbers it was given', () => {
  const html = renderToStaticMarkup(
    React.createElement(PayoutIntegrityFilters, {
      value: { ...EMPTY_PAYOUT_INTEGRITY_FILTERS, search: 'refused' },
      onChange: () => {},
      onReset: () => {},
      shown: 1,
      loaded: 3,
      source: 'read' as const,
    }),
  );

  it('keeps the typed term in the field and counts only what matched', () => {
    expect(html).toContain('value="refused"');
    expect(html).toContain('1 of 3 loaded hubs match');
    // With a filter applied, Clear filters becomes the one enabled control.
    expect(html).not.toContain('disabled=""');
  });

  it('marks the chip row as a group and reports the active chip', () => {
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Quick payout-integrity filters"');
    expect(html).toContain('aria-pressed="true"');
  });

  it('prints no matching figure when the hub list was never read', () => {
    const unread = renderToStaticMarkup(
      React.createElement(PayoutIntegrityFilters, {
        value: EMPTY_PAYOUT_INTEGRITY_FILTERS,
        onChange: () => {},
        onReset: () => {},
        shown: 0,
        loaded: 0,
        source: 'unreadable' as const,
      }),
    );
    expect(unread).toContain('The hub list was not read, so nothing can be matched');
  });
});

describe('the hub panel reports one hub and offers only a close', () => {
  const refusedHtml = renderToStaticMarkup(
    React.createElement(PayoutIntegrityHubDetail, { row: rows[1], onClose: () => {} }),
  );

  it('states the verdict, the masked destination and the money owed', () => {
    expect(refusedHtml).toContain('Hub eligibility');
    expect(refusedHtml).toContain('Refused Hub');
    expect(refusedHtml).toContain('2541****222');
    expect(refusedHtml).toContain('Earned, not yet paid');
    expect(refusedHtml).toContain('Launch-policy class');
    // The refused class is quoted verbatim, so an operator can grep the token.
    expect(refusedHtml).toContain('refused_destination_not_a_personal_mpesa_phone');
    expect(refusedHtml).toContain('Refused');
  });

  it('offers exactly one control - the close button - and no correction', () => {
    expect(refusedHtml.match(/<button/g)).toHaveLength(1);
    expect(refusedHtml).toContain('aria-label="Close hub payout panel"');
    expect(refusedHtml).not.toContain('<input');
    expect(refusedHtml).not.toContain('<select');
    expect(refusedHtml).not.toContain('<form');
    expect(refusedHtml).toContain(
      'This build provides no control that corrects a stored destination or method',
    );
  });

  it('is an inline aside, not a modal that claims the whole screen', () => {
    expect(refusedHtml).toContain('r4m-admin-case-aside');
    expect(refusedHtml).not.toContain('aria-modal');
    expect(refusedHtml).not.toContain('role="dialog"');
  });

  it('says a total it cannot state, in words, instead of a smaller sum', () => {
    const unreadableHtml = renderToStaticMarkup(
      React.createElement(PayoutIntegrityHubDetail, { row: rows[2], onClose: () => {} }),
    );
    expect(unreadableHtml).toContain(PENDING_EARNINGS_UNSTATABLE_TEXT);
    expect(unreadableHtml).toContain(NOT_RECORDED_TEXT);
  });

  it('does not claim what settlement will do with a verdict it could not read', () => {
    // The refused panel may say "the verdict the settlement executor applies",
    // because it read one. The unreadable panel read nothing, so it may only warn.
    const unreadableHtml = renderToStaticMarkup(
      React.createElement(PayoutIntegrityHubDetail, { row: rows[2], onClose: () => {} }),
    );
    expect(unreadableHtml).toContain('nothing here knows whether settlement would pay it');
    expect(unreadableHtml).not.toContain('Settlement refuses this hub as it stands.');
    expect(unreadableHtml).not.toContain(
      'This panel only reports the verdict the settlement executor applies',
    );
  });

  it('explains itself when nothing is open, without a placeholder hub', () => {
    const emptyHtml = renderToStaticMarkup(
      React.createElement(PayoutIntegrityHubDetail, { row: null, onClose: () => {} }),
    );
    expect(emptyHtml).toContain('r4m-admin-case-aside--empty');
    expect(emptyHtml).not.toContain('<button');
    expect(emptyHtml).toContain('Open a hub from the table');
  });
});

describe('the board issues no request and names no mutation', () => {
  it('holds no fetch, no await and no write verb in any of its files', () => {
    for (const file of [
      'PayoutIntegrityWorkspace.tsx',
      'PayoutIntegrityFilters.tsx',
      'PayoutIntegritySummary.tsx',
      'PayoutIntegrityHubDetail.tsx',
      'payoutIntegrityBoard.ts',
    ]) {
      const text = source(file);
      expect(text, `${file} must not fetch`).not.toContain('fetch(');
      expect(text, `${file} must not await`).not.toContain('await ');
      expect(text, `${file} must not name a write method`).not.toMatch(
        /method:\s*'(POST|PUT|PATCH|DELETE)'/,
      );
    }
  });

  it('mounts no request-capable panel of its own', () => {
    // Reconciliation and destination changes are separate guarded panels the
    // SECTION renders below this board; folding them in here would move a money
    // control away from the file that guards it.
    const workspace = source('PayoutIntegrityWorkspace.tsx');
    expect(workspace).not.toContain('PayoutReconciliationPanel');
    expect(workspace).not.toContain('AgentPayoutDestinationChangesPanel');
  });
});
