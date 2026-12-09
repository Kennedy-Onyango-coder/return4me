import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import FoundItemsTable from '../AdminFoundItemsTable';
import AdminFoundItemsDetail, { ADMIN_FOUND_ITEM_DETAIL_ID } from '../AdminFoundItemsDetail';

// =============================================================================
// STEP 9 (GROUP H - item 8) — WHAT THE DRAWN FOUND ITEMS BOARD ACTUALLY RENDERS
// =============================================================================
// The drawn board is where an administrator reads an item and acts on it, so what
// it states is asserted against REAL rendered HTML (`react-dom/server`, the same
// approach as the payout / webhook / agent-hub boards), not against the source
// alone.
//
// Pinned, in order of consequence:
//   1. the six drawn columns, in the drawn order, and no seventh;
//   2. the table is read-only by construction — the only control it can print is
//      the caller's row button plus the caller's footer strip;
//   3. a value the row does not carry says so — never blank, and a guess is never
//      printed as the category;
//   4. opening an item issues nothing: the panel is filled from the row in memory;
//   5. the panel's controls are the caller's handlers, and the row's own state
//      decides which of them are enabled.
// =============================================================================

const items = [
  {
    id: 'R4M-342KFJ',
    item_name: 'National ID Card',
    status: 'at_agent',
    verified_category_id: 'national-id',
    assigned_agent_id: 'AGT-0121',
    created_at: '2026-12-05T09:15:00.000Z',
    is_sensitive_document: true,
    flaggedForReview: false,
  },
  {
    id: 'R4M-717HER',
    item_name: 'Paper Punch',
    status: 'awaiting_dropoff',
    verified_category_id: null,
    assigned_agent_id: null,
    created_at: '2026-12-01T09:15:00.000Z',
    is_sensitive_document: false,
    flaggedForReview: true,
  },
];

const categoryNameById = { 'national-id': 'National ID' };
const agentNameById = { 'AGT-0121': 'Starehe Stationers' };

const tableHtml = renderToStaticMarkup(
  React.createElement(FoundItemsTable, { rows: items, categoryNameById, agentNameById }),
);
const tableWithControls = renderToStaticMarkup(
  React.createElement(FoundItemsTable, {
    rows: items,
    selectedId: 'R4M-342KFJ',
    onSelect: () => {},
    footer: React.createElement('span', null, 'footer strip'),
    emptyMessage: 'No loaded items match the current filters.',
    categoryNameById,
    agentNameById,
  }),
);
const emptyTable = renderToStaticMarkup(
  React.createElement(FoundItemsTable, {
    rows: [],
    emptyMessage: 'No loaded items match the current filters.',
  }),
);

describe('the drawn item table prints the drawing\u2019s six columns, in order', () => {
  it('heads exactly the six drawn columns', () => {
    const headers = [...tableHtml.matchAll(/<th scope="col"[^>]*>([^<]*)<\/th>/g)].map((match) => match[1]);
    expect(headers).toEqual(['Reference', 'Item', 'Category', 'Agent station', 'Reported', 'Status']);
  });

  it('keeps the six columns inside the card with a fixed layout and a phone floor', () => {
    const source = readFileSync(
      path.resolve(process.cwd(), 'src/components/admin/foundItems/AdminFoundItemsTable.tsx'),
      'utf8',
    );
    expect(source).toContain('table-fixed');
    expect(source).toContain('min-w-[44rem]');
    expect(source).toContain('<colgroup>');
    // Six `<col>` widths, summing to 100%: the drawn proportions cannot drift.
    const widths = [...source.matchAll(/width: '([\d.]+)%'/g)].map((match) => Number(match[1]));
    expect(widths).toHaveLength(6);
    expect(widths.reduce((total, width) => total + width, 0)).toBeCloseTo(100, 5);
  });

  it('prints the row\u2019s facts through the board model, not raw DTO keys', () => {
    expect(tableHtml).toContain('R4M-342KFJ');
    expect(tableHtml).toContain('National ID Card');
    expect(tableHtml).toContain('National ID');
    expect(tableHtml).toContain('Starehe Stationers');
    expect(tableHtml).toContain('At agent station');
    // An unverified category and an unreachable hub both say so.
    expect(tableHtml).toContain('Awaiting agent verification');
    expect(tableHtml).toContain('No Assigned Agent (Error)');
    // The review flag is visible on the row it applies to.
    expect(tableHtml).toContain('Flagged');
  });
});

describe('the drawn panel is filled from the row in memory', () => {
  const filled = renderToStaticMarkup(
    React.createElement(AdminFoundItemsDetail, {
      item: items[0],
      categoryNameById,
      agentNameById,
      onClose: () => {},
      onOpenDetails: () => {},
      onEdit: () => {},
      onFlagStolen: () => {},
      onLegalHold: () => {},
      onClearHold: () => {},
      onWithdraw: () => {},
      onArchive: () => {},
      onRestore: () => {},
    }),
  );
  const empty = renderToStaticMarkup(
    React.createElement(AdminFoundItemsDetail, {
      item: null,
      onClose: () => {},
      onOpenDetails: () => {},
      onEdit: () => {},
      onFlagStolen: () => {},
      onLegalHold: () => {},
      onClearHold: () => {},
      onWithdraw: () => {},
      onArchive: () => {},
      onRestore: () => {},
    }),
  );

  it('is a dashed placeholder, with no control, when nothing is open', () => {
    expect(empty).toContain(`id="${ADMIN_FOUND_ITEM_DETAIL_ID}"`);
    expect(empty).toContain('r4m-admin-case-aside--empty');
    expect(empty).not.toContain('<button');
  });

  it('prints the drawn reference, title, six field pairs and the note', () => {
    expect(filled).toContain('R4M-342KFJ');
    expect(filled).toContain('National ID Card');
    for (const term of ['Reference', 'Item', 'Category', 'Agent station', 'Reported', 'Status']) {
      expect(filled).toContain(`<dt>${term}</dt>`);
    }
    expect(filled).toContain('Sensitive document. Admins see the full photo. Others never do.');
    expect(filled).toContain('View full details and photos');
  });

  it('offers the drawn controls and disables the ones this row refuses', () => {
    expect(filled).toContain('Edit details');
    expect(filled).toContain('Flag suspected stolen');
    expect(filled).toContain('Place legal hold');
    expect(filled).toContain('Remove listing');
    expect(filled).toContain('Archive');
    // `at_agent` with a hub holding it: archive is refused (physical custody),
    // withdraw and both flags are available.
    expect(filled).toMatch(/<button[^>]*disabled[^>]*>Archive<\/button>/);
    expect(filled).toMatch(/<button[^>]*>Remove listing<\/button>/);
  });

  it('offers Clear hold, not both flags, for a held row', () => {
    const held = renderToStaticMarkup(
      React.createElement(AdminFoundItemsDetail, {
        item: { ...items[0], status: 'legal_hold' },
        onClose: () => {},
        onOpenDetails: () => {},
        onEdit: () => {},
        onFlagStolen: () => {},
        onLegalHold: () => {},
        onClearHold: () => {},
        onWithdraw: () => {},
        onArchive: () => {},
        onRestore: () => {},
      }),
    );
    expect(held).toContain('Clear hold');
    expect(held).not.toContain('Flag suspected stolen');
    expect(held).toMatch(/<button[^>]*disabled[^>]*>Remove listing<\/button>/);
  });

  it('offers Restore, not Archive, once the row is archived', () => {
    const archived = renderToStaticMarkup(
      React.createElement(AdminFoundItemsDetail, {
        item: { ...items[0], archived_at: '2026-12-06T10:00:00.000Z' },
        onClose: () => {},
        onOpenDetails: () => {},
        onEdit: () => {},
        onFlagStolen: () => {},
        onLegalHold: () => {},
        onClearHold: () => {},
        onWithdraw: () => {},
        onArchive: () => {},
        onRestore: () => {},
      }),
    );
    expect(archived).toContain('Restore');
    expect(archived).not.toMatch(/>Archive</);
    expect(archived).toContain('Archived');
  });

  it('renders in the shared board classes, so it sits beside the table', () => {
    expect(filled).toContain('r4m-admin-case-aside');
    expect(filled).toContain('r4m-admin-case-detail');
  });
});

describe('the item table is read-only by construction', () => {
  it('renders no control at all when the caller passes none', () => {
    expect(tableHtml).not.toContain('<button');
    // No row expander either: the full record is opened from the panel, so the row
    // itself is a single control (or plain text).
    expect(tableHtml).not.toContain('aria-expanded');
  });

  it('renders the caller\u2019s row button, wired to the panel it opens', () => {
    const buttons = tableWithControls.match(/<button[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button).toContain(`aria-controls="${ADMIN_FOUND_ITEM_DETAIL_ID}"`);
    }
    expect(tableWithControls).toContain('aria-expanded="true"');
    expect(tableWithControls).toContain(
      'aria-label="Open found item R4M-342KFJ: National ID Card"',
    );
    // The caller's footer strip is rendered inside the drawn card.
    expect(tableWithControls).toContain('footer strip');
  });

  it('says the caller\u2019s words when there is nothing to show', () => {
    expect(emptyTable).toContain('No loaded items match the current filters.');
    expect(emptyTable).not.toContain('<button');
  });
});

