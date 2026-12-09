import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import AdminPaymentStrikeTable from '../AdminPaymentStrikeTable';
import AdminPaymentStrikeDetail, { ADMIN_STRIKE_DETAIL_ID } from '../AdminPaymentStrikeDetail';
import type { AdminPaymentStrikeRow } from '../strikesBoard';

// =============================================================================
// STEP 15 (GROUP H - item 14) - WHAT THE STRIKES BOARD AND PANEL RENDER
// =============================================================================
// Assertions are made against REAL rendered HTML (`react-dom/server`, the same
// approach as the sibling categories, outbox and payout rendering tests), so the
// components are exercised rather than their source being grepped for class names.
//
// The invariants this file exists for:
//   1. the table is the drawing's SIX columns, in the drawn order;
//   2. the table masks the phone and the panel prints it in full - the mask is
//      presentation, not a loss of the number an operator has to verify;
//   3. a figure the payload did not carry prints an em dash and the pill says
//      `Not counted`, never `Clear`;
//   4. the restriction is carried by TEXT (the pill's words), so colour only
//      reinforces it and a screen reader hears what a sighted operator sees;
//   5. the clear control is the console's: it is a callback, and it disappears
//      from the table when the caller supplies no handler;
//   6. nothing in these components logs, injects markup or reaches an endpoint.
// =============================================================================

const blocked: AdminPaymentStrikeRow = {
  phone_number: '+254733123551',
  strike_count: 3,
  active_strike_count: 3,
  last_strike_at: '2026-12-04T09:20:00.000Z',
  is_cleared_by_admin: false,
  legacy_strike_count: 3,
};

const oneAway: AdminPaymentStrikeRow = {
  phone_number: '+254711456220',
  strike_count: 2,
  active_strike_count: 2,
  last_strike_at: '2026-12-03T16:05:00.000Z',
  is_cleared_by_admin: false,
};

const uncounted: AdminPaymentStrikeRow = { phone_number: '+254700000009' };

const noop = () => undefined;

function renderTable(
  rows: AdminPaymentStrikeRow[],
  selectedId: string | null = null,
  withClear = true,
): string {
  // The clear prop is added CONDITIONALLY on purpose: passing `onClear: undefined`
  // would trigger the component's default `clearing` handling and, more importantly,
  // this helper's own default - so the "no handler" case has to omit the prop.
  const props: Record<string, unknown> = {
    rows,
    selectedId,
    onSelect: noop,
    emptyMessage: 'No loaded strike records on this page.',
  };
  if (withClear) props.onClear = noop;
  return renderToStaticMarkup(
    React.createElement(AdminPaymentStrikeTable, props as any),
  );
}

function renderDetail(row: AdminPaymentStrikeRow | null): string {
  return renderToStaticMarkup(
    React.createElement(AdminPaymentStrikeDetail, { row, onClose: noop, onClear: noop }),
  );
}

describe('the table is the drawing’s six columns', () => {
  const html = renderTable([blocked, oneAway], `strike:${blocked.phone_number}`);

  it('renders exactly the drawn headers, in the drawn order', () => {
    const headers = [...html.matchAll(/<th scope="col"[^>]*>([^<]*)<\/th>/g)].map((match) => match[1]);
    expect(headers).toEqual([
      'User phone number',
      'Active strikes',
      'Status limit',
      'Blocked from claims',
      'Last strike',
      'Action',
    ]);
  });

  it('no longer renders the legacy four-column labels', () => {
    expect(html).not.toContain('User Phone Number');
    expect(html).not.toContain('Active Strikes Count');
    expect(html).not.toContain('Status Limit');
    expect(html).not.toContain('Strike(s)');
  });

  it('masks the phone in the cell and never prints the whole number there', () => {
    expect(html).toContain('0733 \u2022\u2022\u2022 551');
    expect(html).not.toContain('+254733123551');
  });

  it('prints the day and the state in words', () => {
    expect(html).toContain('4 Dec');
    expect(html).toContain('3 Dec');
    expect(html).toContain('Blocked from claims');
    expect(html).toContain('1 away from limit');
    // The limit is the policy constant, printed on every row.
    expect(html).toContain('>3</td>');
  });

  it('prints an em dash and `Not counted` for a row the payload never counted', () => {
    const uncountedHtml = renderTable([uncounted]);
    expect(uncountedHtml).toContain('\u2014');
    expect(uncountedHtml).toContain('Not counted');
    expect(uncountedHtml).not.toContain('>Clear<');
  });

  it('offers the clear control with a per-row accessible name', () => {
    expect(html).toContain('Clear strikes');
    expect(html).toContain('aria-label="Clear the strikes for 0733 \u2022\u2022\u2022 551"');
    expect(html).toContain('aria-label="Clear the strikes for 0711 \u2022\u2022\u2022 220"');
  });

  it('renders no clear control at all when the caller supplies no handler', () => {
    const inert = renderTable([blocked], null, false);
    expect(inert).not.toContain('Clear strikes');
  });

  it('marks the open row for a keyboard and a screen reader', () => {
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-current="true"');
    expect(html).toContain(`aria-controls="${ADMIN_STRIKE_DETAIL_ID}"`);
    expect(html).toContain('aria-label="Open the strike record for 0733 \u2022\u2022\u2022 551"');
  });

  it('opens a closed page with no selection at all', () => {
    expect(renderTable([blocked], null)).not.toContain('aria-expanded="true"');
  });

  it('says what to do when there is nothing to show', () => {
    expect(renderTable([])).toContain('No loaded strike records on this page.');
  });

  it('keeps the tested scroll-region contract and the wrap hook', () => {
    expect(html).toContain('r4m-admin-strikes');
    expect(html).toContain('min-w-[44rem]');
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Payment strikes table"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('r4m-scroll-x');
  });

  it('describes itself without leaking database column names', () => {
    expect(html).toContain('Payment strikes.');
    expect(html).not.toContain('phone_number');
    expect(html).not.toContain('active_strike_count');
    expect(html).not.toContain('legacy_strike_count');
  });
});

describe('the panel prints the drawing’s five field pairs, and the whole number', () => {
  const html = renderDetail(blocked);

  it('leads with the stored phone, the masked title and the state pill', () => {
    expect(html).toContain(`id="${ADMIN_STRIKE_DETAIL_ID}"`);
    expect(html).toContain('+254733123551');
    expect(html).toContain('0733 \u2022\u2022\u2022 551');
    expect(html).toContain('Blocked from claims');
  });

  it('renders the pairs in the drawn order', () => {
    const labels = [...html.matchAll(/<dt>([^<]*)<\/dt>/g)].map((match) => match[1]);
    expect(labels.slice(0, 5)).toEqual([
      'User phone number',
      'Active strikes',
      'Status limit',
      'Blocked from claims',
      'Last strike',
    ]);
  });

  it('states the drawn consequence sentence for a blocked person', () => {
    expect(html).toContain('Cannot start new claims until strikes are cleared.');
  });

  it('prints the exact stamp, not just the day', () => {
    expect(html).toContain('4 Dec 2026, 09:20 UTC');
  });

  it('prints the record the row carries instead of inventing a history', () => {
    expect(html).toContain('Record');
    expect(html).not.toContain('History');
    expect(html).toContain('Raw strike count');
    expect(html).toContain('Before the window');
    expect(html).toContain('Cleared by admin');
    expect(html).toContain('5 days');
    expect(html).toContain('No strike-history endpoint exists');
  });

  it('offers the drawn clear action, wired to the caller', () => {
    expect(html).toContain('Clear strikes');
    expect(html).toContain('aria-label="Clear the strikes for 0733 \u2022\u2022\u2022 551"');
  });
});

describe('the panel says only what is true of the row', () => {
  it('says one more strike blocks, rather than that claims are already blocked', () => {
    const html = renderDetail(oneAway);
    expect(html).toContain('One more strike blocks new claims until an administrator clears them.');
    expect(html).not.toContain('Cannot start new claims until strikes are cleared.');
  });

  it('says nothing about claims for a clear row, and prints the em dashes it has', () => {
    const html = renderDetail(uncounted);
    expect(html).toContain('Not counted');
    expect(html).not.toContain('Cannot start new claims');
    expect(html).not.toContain('One more strike blocks');
    expect(html).toContain('\u2014');
    expect(html).toContain('Not recorded');
  });

  it('renders the dashed empty panel with its own name', () => {
    const html = renderDetail(null);
    expect(html).toContain('r4m-admin-case-aside--empty');
    expect(html).toContain('aria-label="Payment strike detail panel"');
    expect(html).toContain('Select a person to read their strike record');
  });
});

describe('source hygiene', () => {
  const files = [
    'src/components/admin/strikes/strikesBoard.ts',
    'src/components/admin/strikes/AdminPaymentStrikeTable.tsx',
    'src/components/admin/strikes/AdminPaymentStrikeDetail.tsx',
  ];

  it('never injects markup, logs, or reaches an endpoint from the board', () => {
    for (const file of files) {
      const source = readFileSync(path.join(process.cwd(), file), 'utf8');
      expect(source, `${file} must not inject markup`).not.toContain('dangerouslySetInnerHTML');
      expect(source, `${file} must not log`).not.toContain('console.');
      expect(source, `${file} must issue no request`).not.toMatch(/\bfetch\(/);
    }
  });

  it('the panel asks the console for its read and its clear - it never performs them', () => {
    const panel = readFileSync(
      path.join(process.cwd(), 'src/components/admin/strikes/AdminPaymentStrikesPanel.tsx'),
      'utf8',
    );
    expect(panel).not.toMatch(/\bfetch\(/);
    expect(panel).not.toContain('dangerouslySetInnerHTML');
    expect(panel).not.toContain('console.');
  });
});


