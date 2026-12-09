import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import AgentHubTable from '../AdminAgentHubTable';
import AdminAgentHubDetail, { ADMIN_AGENT_HUB_DETAIL_ID } from '../AdminAgentHubDetail';

// =============================================================================
// STEP 8 (GROUP H - item 7) — WHAT THE DRAWN AGENT HUB BOARD ACTUALLY RENDERS
// =============================================================================
// The drawn board is one of the two surfaces an administrator uses to approve,
// suspend and warn a hub, so what it states is asserted against REAL rendered
// HTML (`react-dom/server`, the same approach as the payout/webhook boards),
// not against the source alone.
//
// Pinned, in order of consequence:
//   1. the six drawn columns, in the drawn order, and no seventh;
//   2. the table is read-only by construction — the only control it can print is
//      the caller's row button plus the caller's footer strip;
//   3. a value the row does not carry says so — never blank, never 0, and never
//      the 5.00 rating DEFAULT dressed up as a reputation;
//   4. opening a hub issues nothing: the panel is filled from the row in memory;
//   5. the panel's controls are the caller's handlers, and a hub's own status
//      decides which of them exist.
// =============================================================================

const hubs = [
  {
    id: 'AGT-0121',
    business_name: 'Kasarani Phone Repair',
    contact_phone: '0711 220 330',
    status: 'pending',
    rating: '5.00',
    rating_count: 0,
    total_earned: null,
    needs_manual_geocoding: true,
    warning_count: 0,
    created_at: '2026-11-02T09:00:00.000Z',
  },
  {
    id: 'AGT-0130',
    business_name: 'Furusato Japanese Restaurant',
    contact_phone: '0722 123 410',
    status: 'active',
    rating: '4.70',
    rating_count: 38,
    total_earned: 6150,
    needs_manual_geocoding: false,
    warning_count: 2,
    last_warning_at: '2026-12-01T10:30:00.000Z',
    last_warning_reason: 'Repeated late handovers.',
    payout_eligibility: { eligible: true, risk_class: 'eligible', masked_destination: '2547****410' },
    pending_earnings: 1200,
    pending_earnings_count: 1,
  },
];

const tableHtml = renderToStaticMarkup(React.createElement(AgentHubTable, { rows: hubs }));
const tableWithControls = renderToStaticMarkup(
  React.createElement(AgentHubTable, {
    rows: hubs,
    selectedId: 'AGT-0121',
    onSelect: () => {},
    footer: React.createElement('span', null, 'footer strip'),
    emptyMessage: 'No loaded hubs match the current filters.',
  }),
);
const emptyTable = renderToStaticMarkup(
  React.createElement(AgentHubTable, { rows: [], emptyMessage: 'No loaded hubs match the current filters.' }),
);

describe('the drawn hub table prints the drawing\u2019s six columns, in order', () => {
  it('heads exactly the six drawn columns', () => {
    const headers = [...tableHtml.matchAll(/<th scope="col"[^>]*>([^<]*)<\/th>/g)].map((match) => match[1]);
    expect(headers).toEqual(['Business', 'Phone', 'Rating', 'Total earned', 'Flags', 'Status']);
    expect(tableHtml).not.toContain('Verdict');
  });

  it('keeps the six columns inside the card with a fixed layout and a phone floor', () => {
    const source = readFileSync(
      path.resolve(process.cwd(), 'src/components/admin/agents/AdminAgentHubTable.tsx'),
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
});

describe('the hub table is read-only by construction', () => {
  it('renders no form control at all when the caller passes no row handler', () => {
    expect(tableHtml).not.toContain('<input');
    expect(tableHtml).not.toContain('<select');
    expect(tableHtml).not.toContain('<form');
    expect(tableHtml).not.toContain('<button');
    expect(tableHtml).not.toContain('<a ');
  });

  it('carries no logging and no markup injection', () => {
    const source = readFileSync(
      path.resolve(process.cwd(), 'src/components/admin/agents/AdminAgentHubTable.tsx'),
      'utf8',
    );
    expect(source).not.toMatch(/console\./);
    expect(source).not.toContain('dangerouslySetInnerHTML');
  });

  it('scrolls on a phone instead of hiding a column', () => {
    const source = readFileSync(
      path.resolve(process.cwd(), 'src/components/admin/agents/AdminAgentHubTable.tsx'),
      'utf8',
    );
    expect(source).toContain('<AdminTableFrame label={regionLabel}>');
    expect(source).toContain('<AdminDataTable footer={footer}>');
    // The scroll region's own contract (`r4m-scroll-x`, `role="region"`,
    // `tabIndex`) lives in AdminTableFrame and is asserted by
    // adminWorkspaceTableFoundation; this table must not hide a column instead.
    expect(source).not.toContain('hidden sm:table-cell');
    expect(source).not.toContain('overflow-hidden');
  });
});

describe('every cell states what the row carries — and nothing it does not', () => {
  it('prints the real rating beside its review count', () => {
    expect(tableHtml).toContain('4.7 (38)');
  });

  it('prints no rating for a hub whose reviews are zero', () => {
    // `rating` is '5.00' on that row: the DEFAULT of a hub nobody has rated.
    expect(tableHtml).not.toContain('5.0 (0)');
    expect(tableHtml).not.toContain('5.0');
  });

  it('prints `Not recorded` for an earnings total the server did not report', () => {
    expect(tableHtml).toContain('Not recorded');
    expect(tableHtml).not.toContain('KES 0.00');
  });

  it('prints the recorded figure for a hub that has one', () => {
    expect(tableHtml).toContain('KES 6150.00');
  });

  it('prints the drawn flag words this payload can prove', () => {
    expect(tableHtml).toContain('Needs geocoding');
    expect(tableHtml).toContain('Warned 2\u00d7');
  });

  it('prints the drawing\u2019s status words rather than the raw enum', () => {
    expect(tableHtml).toContain('Pending approval');
    expect(tableHtml).toContain('>Active<');
    expect(tableHtml).not.toContain('>pending<');
  });

  it('renders the caller\u2019s footer strip and empty message', () => {
    expect(tableWithControls).toContain('footer strip');
    expect(emptyTable).toContain('No loaded hubs match the current filters.');
  });
});

describe('the row control opens the panel and says which hub it opens', () => {
  it('is a real button that points at the panel it fills', () => {
    expect(tableWithControls).toContain('<button');
    expect(tableWithControls).toContain(`aria-controls="${ADMIN_AGENT_HUB_DETAIL_ID}"`);
    expect(tableWithControls).toContain('aria-expanded="true"');
    expect(tableWithControls).toContain('aria-current="true"');
    expect(tableWithControls).toContain('aria-label="Open hub AGT-0121: Kasarani Phone Repair"');
  });

  it('marks only the selected row as current', () => {
    const current = (tableWithControls.match(/aria-current="true"/g) || []).length;
    expect(current).toBe(1);
  });
});

describe('the drawn panel', () => {
  const pendingHtml = renderToStaticMarkup(
    React.createElement(AdminAgentHubDetail, {
      agent: hubs[0],
      onClose: () => {},
      onOpenDetails: () => {},
      onApprove: () => {},
      onSuspend: () => {},
      onWarn: () => {},
    }),
  );
  const activeHtml = renderToStaticMarkup(
    React.createElement(AdminAgentHubDetail, {
      agent: hubs[1],
      onClose: () => {},
      onOpenDetails: () => {},
      onApprove: () => {},
      onSuspend: () => {},
      onWarn: () => {},
    }),
  );
  const emptyHtml = renderToStaticMarkup(
    React.createElement(AdminAgentHubDetail, {
      agent: null,
      onClose: () => {},
      onOpenDetails: () => {},
      onApprove: () => {},
      onSuspend: () => {},
      onWarn: () => {},
    }),
  );

  it('is the drawn dashed panel when nothing is selected, and says it reads nothing', () => {
    expect(emptyHtml).toContain('r4m-admin-case-aside--empty');
    expect(emptyHtml).toContain(`id="${ADMIN_AGENT_HUB_DETAIL_ID}"`);
    expect(emptyHtml).toContain('it issues no request');
    expect(emptyHtml).not.toContain('<button');
  });

  it('prints the drawing\u2019s six field pairs for the selected hub', () => {
    for (const label of ['Business', 'Phone', 'Rating', 'Total earned', 'Flags', 'Status']) {
      expect(pendingHtml).toContain(`<dt>${label}</dt>`);
    }
    expect(pendingHtml).toContain('AGT-0121');
    expect(pendingHtml).toContain('Kasarani Phone Repair');
  });

  it('states the decision note and the details door the drawing draws', () => {
    expect(pendingHtml).toContain('Awaiting a decision.');
    expect(pendingHtml).toContain('View full details and photos');
  });

  it('keeps the launch-policy verdict and the money already owed (live-only)', () => {
    expect(activeHtml).toContain('Payable');
    expect(activeHtml).toContain('KES 1200.00 owed, not yet paid');
    expect(pendingHtml).toContain('Verdict not readable by this console');
    expect(pendingHtml).toContain('Owed total not recorded');
  });

  it('offers the decision controls the hub\u2019s own status allows, and no others', () => {
    expect(pendingHtml).toContain('Approve agent');
    expect(pendingHtml).toContain('Issue warning');
    expect(pendingHtml).not.toContain('Suspend agent');
    expect(activeHtml).toContain('Suspend agent');
    expect(activeHtml).not.toContain('Approve agent');
  });

  it('prints the record it holds instead of an invented history timeline', () => {
    expect(pendingHtml).toContain('Record');
    expect(pendingHtml).toContain('Registered');
    expect(pendingHtml).not.toContain('HISTORY');
    expect(activeHtml).toContain('Last warning');
    expect(activeHtml).toContain('Repeated late handovers.');
  });

  it('waits on an in-flight administrator action instead of allowing a double submit', () => {
    const busyHtml = renderToStaticMarkup(
      React.createElement(AdminAgentHubDetail, {
        agent: hubs[0],
        busy: true,
        onClose: () => {},
        onOpenDetails: () => {},
        onApprove: () => {},
        onSuspend: () => {},
        onWarn: () => {},
      }),
    );
    expect(busyHtml).toContain('disabled');
  });
});

// The board is wired in AdminView, which is too large to render in this
// repository's node-only environment - so its wiring is pinned at source level,
// the way every other admin section guard in src/__tests__ does it.
describe('the drawn board is what the Agent Hub tab renders', () => {
  const adminView = readFileSync(path.resolve(process.cwd(), 'src/components/AdminView.tsx'), 'utf8');

  it('puts the table card and the panel in the shared case-board grid', () => {
    expect(adminView).toContain('r4m-admin-case-board');
    expect(adminView).toContain('<AgentHubTable');
    expect(adminView).toContain('<AdminAgentHubDetail');
    expect(adminView).toContain('selectedId={selectedId}');
    expect(adminView).toContain('agent={selectedAgent}');
  });

  it('opens on the first hub the filters return, and stays closed once dismissed', () => {
    // The drawing opens with a hub already in the panel, so "nobody has chosen
    // yet" (`undefined`) has to be a different state from "the administrator
    // closed it" (`null`) - otherwise the drawn opening state and a Close button
    // that works cannot both exist.
    expect(adminView).toContain('useState<string | null | undefined>(undefined)');
    expect(adminView).toContain('const firstAgentId = ((filteredAgents[0] as any)?.id');
    expect(adminView).toContain('const selectedId = selectedAgentId === null ? null : chosenId ?? firstAgentId;');
    expect(adminView).toContain('onClose={() => setSelectedAgentId(null)}');
    // A hub the current filters no longer return cannot stay in the panel.
    expect(adminView).toContain(
      'filteredAgents.some((agent: any) => agent.id === selectedAgentId)',
    );
    // The full record under the board follows the panel instead of describing a
    // different hub than the one selected above it.
    expect(adminView).toContain('setExpandedAgentId((current) =>');
  });

  it('no longer renders the hub list as a stack of cards', () => {
    expect(adminView).not.toContain('{filteredAgents.map(');
    // The card markup survives - as the full-details dialog body, not the list.
    expect(adminView).toContain('{/* Expanded Details Body */}');
    expect(adminView).toContain('className="r4m-admin-agent-card__details');
  });

  it('opens the full details from the panel\u2019s drawn button, below the board', () => {
    const panelStart = adminView.indexOf('<AdminAgentHubDetail');
    expect(panelStart).toBeGreaterThan(-1);
    expect(adminView.slice(panelStart, panelStart + 900)).toContain('onOpenDetails');
    expect(adminView).toContain("onOpenDetails={() =>");
    expect(adminView).toContain('setExpandedAgentId(');
  });

  it('keeps every decision control on the handler the console already owns', () => {
    const panelStart = adminView.indexOf('<AdminAgentHubDetail');
    const panel = adminView.slice(panelStart, panelStart + 900);
    expect(panel).toContain('onApprove={handleApproveAgent}');
    expect(panel).toContain('onSuspend={handleSuspendAgent}');
    expect(panel).toContain('onWarn={openAgentWarnDialog}');
    expect(panel).toContain('busy={adminActionProcessing}');
  });

  it('pages the loaded hubs in the drawn footer strip', () => {
    expect(adminView).toContain("agentHubRowWindowText(page)");
    expect(adminView).toContain("aria-label={'Show the previous page of hubs'}");
    expect(adminView).toContain("aria-label={'Show the next page of hubs'}");
  });
});


