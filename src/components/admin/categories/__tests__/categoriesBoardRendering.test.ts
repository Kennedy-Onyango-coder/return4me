import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import AdminCategoryTable from '../AdminCategoryTable';
import AdminCategoryDetail, { ADMIN_CATEGORY_DETAIL_ID } from '../AdminCategoryDetail';
import {
  categoryBoardRows,
  type AdminCategoryRow,
  type CategoryBoardRow,
  type CategoryProposalRow,
} from '../categoriesBoard';

// =============================================================================
// STEP 14 (GROUP H - item 13) - WHAT THE CATEGORIES BOARD AND PANEL RENDER
// =============================================================================
// Assertions are made against REAL rendered HTML (`react-dom/server`, the same
// approach as the sibling outbox and payout rendering tests), so the components
// are exercised rather than their source being grepped for class names.
//
// The invariants this file exists for:
//   1. the table is the drawing's SIX columns - the nine-column legacy table's
//      payout-share and per-row Action columns are gone, and the actions live in
//      the panel where the drawing puts them;
//   2. a figure the payload did not carry prints an em dash, never a blank cell,
//      never a zero;
//   3. the state is carried by TEXT (the pill's words), so colour only reinforces
//      it and a screen reader hears the same thing a sighted operator sees;
//   4. the destructive control is the SERVER's: a canonical category is offered no
//      Delete at all, and a category holding items gets a disabled one plus the
//      sentence that says why;
//   5. nothing in these components logs, injects markup or reaches an endpoint.
// =============================================================================

const nationalId: AdminCategoryRow = {
  id: 'national-id-card',
  name_en: 'National ID Card',
  is_sensitive_document: true,
  is_active: true,
  item_count: 212,
  is_canonical: true,
  base_fee: 150,
  complexity_fee: 100,
  delay_fee: 50,
  ceiling_percent: 10,
  replacement_value_reference: 1500,
  public_clue_style: 'national_id',
  is_admin_modified: false,
};

const stationery: AdminCategoryRow = {
  id: 'stationery',
  name_en: 'Stationery',
  total_fee: 300,
  is_sensitive_document: false,
  is_active: false,
  item_count: 0,
  is_canonical: false,
  base_fee: 150,
  complexity_fee: 100,
  delay_fee: 50,
  ceiling_percent: 10,
  replacement_value_reference: 0,
  public_clue_style: 'card',
  is_admin_modified: true,
};

const proposal: CategoryProposalRow = {
  id: 'PROP-01',
  proposed_name: 'Stationery',
  description: 'Reporters keep asking for a stationery bucket.',
  source_role: 'agent',
  source_item_id: 'R4M-342KFJ',
  submitted_at: '2026-12-01T09:00:00.000Z',
  status: 'pending',
};

const rows = categoryBoardRows([nationalId, stationery], [proposal]);
const rowOf = (key: string): CategoryBoardRow => {
  const found = rows.find((row) => row.key === key);
  if (!found) throw new Error(`fixture row ${key} is missing`);
  return found;
};

const noop = () => undefined;

function renderTable(list: CategoryBoardRow[], selectedId: string | null = null): string {
  return renderToStaticMarkup(
    React.createElement(AdminCategoryTable, {
      rows: list,
      selectedId,
      onSelect: noop,
      emptyMessage: 'No loaded categories on this page.',
    }),
  );
}

function renderDetail(selected: CategoryBoardRow | null): string {
  return renderToStaticMarkup(
    React.createElement(AdminCategoryDetail, {
      row: selected,
      categories: [nationalId, stationery],
      onClose: noop,
      onEdit: noop,
      onToggleActive: noop,
      onDelete: noop,
      onProposalNoteChange: noop,
      proposalNote: 'Needs a price first.',
    }),
  );
}

describe('the table is the drawing’s six columns', () => {
  const html = renderTable(rows, rowOf('category:national-id-card').key);

  it('renders exactly the drawn headers, in the drawn order', () => {
    const headers = [...html.matchAll(/<th scope="col"[^>]*>([^<]*)<\/th>/g)].map((match) => match[1]);
    expect(headers).toEqual(['Name', 'ID', 'Sensitive', 'Customer fee', 'Items', 'Active']);
  });

  it('no longer renders the legacy payout-share or per-row Action column', () => {
    expect(html).not.toContain('Finder Share');
    expect(html).not.toContain('Agent Share');
    expect(html).not.toContain('Platform Share');
    expect(html).not.toContain('New Item Fee');
    expect(html).not.toContain('Items Count');
    expect(html).not.toContain('>Actions<');
  });

  it('prints the locked fee, the item count and the state in words', () => {
    expect(html).toContain('KES 300');
    expect(html).toContain('212');
    expect(html).toContain('Active');
    expect(html).toContain('Inactive');
    expect(html).toContain('Pending proposal');
  });

  it('prints an em dash in every cell a proposal does not have', () => {
    const proposalOnly = renderTable([rowOf('proposal:PROP-01')]);
    const dashes = (proposalOnly.match(/\u2014/g) ?? []).length;
    expect(dashes).toBe(4); // id, sensitive, fee, items - never a 0, never a blank cell
    expect(proposalOnly).toContain('Stationery');
  });

  it('marks the open row for a keyboard and a screen reader', () => {
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-current="true"');
    expect(html).toContain(`aria-controls="${ADMIN_CATEGORY_DETAIL_ID}"`);
    expect(html).toContain(`aria-label="Open National ID Card"`);
  });

  it('opens a closed page with no selection at all', () => {
    const closed = renderTable(rows, null);
    expect(closed).not.toContain('aria-expanded="true"');
  });

  it('says what to do when there is nothing to show', () => {
    expect(renderTable([])).toContain('No loaded categories on this page.');
  });

  it('keeps the tested scroll-region contract and the wrap hook', () => {
    expect(html).toContain('r4m-admin-categories');
    expect(html).toContain('min-w-[44rem]');
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Category pricing table"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('r4m-scroll-x');
  });

  it('describes itself for a screen reader without leaking pricing internals', () => {
    expect(html).toContain('Categories and pending proposals.');
    expect(html).not.toContain('base_fee');
    expect(html).not.toContain('ceiling_percent');
    expect(html).not.toContain('finder_pct');
  });
});

describe('the panel prints the drawing’s twelve field pairs', () => {
  const html = renderDetail(rowOf('category:national-id-card'));

  it('leads with the id, the name and the state pill', () => {
    expect(html).toContain(`id="${ADMIN_CATEGORY_DETAIL_ID}"`);
    expect(html).toContain('national-id-card');
    expect(html).toContain('National ID Card');
    expect(html).toContain('Active');
  });

  it('renders the pairs in the drawn order', () => {
    const labels = [...html.matchAll(/<dt>([^<]*)<\/dt>/g)].map((match) => match[1]);
    expect(labels.slice(0, 12)).toEqual([
      'Name',
      'ID',
      'Sensitive',
      'Customer fee',
      'Items',
      'Active',
      'Base fee',
      'Complexity fee',
      'Processing allowance',
      'Recovery fee ceiling',
      'Reference replacement value',
      'Document-number clue style',
    ]);
  });

  it('prints the fee components, the ceiling as a percentage and the clue style', () => {
    expect(html).toContain('KES 150');
    expect(html).toContain('KES 100');
    expect(html).toContain('KES 50');
    expect(html).toContain('10%');
    expect(html).toContain('KES 1500');
    expect(html).toContain('National ID \u2014 first 2 characters');
  });

  it('states why the delete is impossible instead of offering a dead control', () => {
    expect(html).toContain('Cannot delete: 212 items are categorised under it.');
    expect(html).toContain('Canonical category: deactivate only');
    expect(html).not.toContain('>Delete<');
  });

  it('offers the drawn actions, and only the legal ones', () => {
    expect(html).toContain('Edit pricing');
    expect(html).toContain('Deactivate');
    expect(html).not.toContain('Reactivate');
  });

  it('names the pricing model the record is actually priced by', () => {
    expect(html).toContain('Recovery Fee Engine');
    // The reference ceiling caps this category at 150, so the split is derived from
    // 150 - not from the 300 the components add up to. The panel shows the engine's
    // numbers rather than its own arithmetic.
    expect(html).toContain('Finder KES 49.50');
    expect(html).toContain('Platform KES 63');
  });
});

describe('the panel keeps the destructive control the server’s', () => {
  it('offers Delete on a custom category that holds nothing, and says Reactivate when inactive', () => {
    const html = renderDetail(rowOf('category:stationery'));
    expect(html).toContain('>Delete<');
    expect(html).not.toContain('Cannot delete:');
    expect(html).toContain('Reactivate');
    expect(html).toContain('Flat admin override');
  });

  it('disables Delete on a custom category that still holds items, with the reason', () => {
    const holding: AdminCategoryRow = { ...stationery, item_count: 5, is_active: true };
    const html = renderDetail({
      kind: 'category',
      key: 'category:stationery',
      category: holding,
    });
    expect(html).toContain('Cannot delete: 5 items are categorised under it.');
    const deleteButton = html.slice(html.lastIndexOf('<button'));
    expect(deleteButton).toContain('Delete');
    expect(deleteButton).toContain('disabled=""');
  });
});

describe('a proposal opens in the same panel', () => {
  const html = renderDetail(rowOf('proposal:PROP-01'));

  it('leads with the proposed name and its state', () => {
    expect(html).toContain('PROP-01');
    expect(html).toContain('Pending proposal');
  });

  it('shows who suggested it, when, and that it prices nothing yet', () => {
    expect(html).toContain('Assigned Agent');
    expect(html).toContain('Suggested times');
    expect(html).toContain('A proposed category is not in the live taxonomy and prices nothing.');
    expect(html).toContain('Reporters keep asking for a stationery bucket.');
  });

  it('keeps the note the server requires to reject, and both decisions', () => {
    expect(html).toContain('Review note (required for rejection)');
    expect(html).toContain('Needs a price first.');
    expect(html).toContain('Approve and set pricing');
    expect(html).toContain('Reject proposal');
  });

  it('offers the create action once approved, unless the name is already live', () => {
    const approved = renderDetail({
      kind: 'proposal',
      key: 'proposal:PROP-01',
      proposal: { ...proposal, status: 'approved', proposed_name: 'Stationery Box' },
      suggestionCount: 1,
    });
    expect(approved).toContain('Create category and set pricing');
    expect(approved).not.toContain('Approve and set pricing');

    const alreadyLive = renderDetail({
      kind: 'proposal',
      key: 'proposal:PROP-01',
      proposal: { ...proposal, status: 'approved' },
      suggestionCount: 1,
    });
    expect(alreadyLive).toContain('This category is already in the live taxonomy.');
    expect(alreadyLive).not.toContain('Create category and set pricing');
  });
});

describe('an empty panel is a place to put a row, not a failed card', () => {
  it('renders the dashed empty state with its own name', () => {
    const html = renderDetail(null);
    expect(html).toContain('r4m-admin-case-aside--empty');
    expect(html).toContain('aria-label="Category detail panel"');
    expect(html).toContain('Select a category or a pending proposal');
  });
});

describe('source hygiene', () => {
  const files = [
    'src/components/admin/categories/categoriesBoard.ts',
    'src/components/admin/categories/AdminCategoryTable.tsx',
    'src/components/admin/categories/AdminCategoryDetail.tsx',
  ];

  it('never injects markup, logs, or reaches an endpoint from the board', () => {
    for (const file of files) {
      const source = readFileSync(path.join(process.cwd(), file), 'utf8');
      expect(source, `${file} must not inject markup`).not.toContain('dangerouslySetInnerHTML');
      expect(source, `${file} must not log`).not.toContain('console.');
      expect(source, `${file} must issue no request`).not.toMatch(/\bfetch\(/);
    }
  });

  it('the panel asks the console for its reads and its writes - it never performs them', () => {
    const panel = readFileSync(
      path.join(process.cwd(), 'src/components/admin/categories/AdminCategoriesPanel.tsx'),
      'utf8',
    );
    expect(panel).not.toMatch(/\bfetch\(/);
    expect(panel).not.toContain('dangerouslySetInnerHTML');
    expect(panel).not.toContain('console.');
  });
});



