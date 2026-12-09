import { describe, expect, it } from 'vitest';
import {
  AGENT_HUB_EMPTY_CELL_TEXT,
  AGENT_HUB_PAGE_SIZE,
  agentHubDecisionNote,
  agentHubFlags,
  agentHubFlagsText,
  agentHubOpenLabel,
  agentHubPhone,
  agentHubRating,
  agentHubRatingOf,
  agentHubRowKey,
  agentHubRowWindowText,
  agentHubStatusLabel,
  agentHubStatusVariant,
  agentHubTotalEarned,
  paginateAgentHubRows,
} from './agentHubBoard';

// STEP 8 (Group H - item 7). The drawn Agent Hub table prints six facts per hub
// and the panel beside it repeats them. These tests pin the two rules that turn a
// dashboard row into those cells, because both are cases where the "obvious"
// rendering is a lie:
//   * an absent money total must not read as KES 0.00;
//   * a hub with no reviews must not read as a five-star hub - `agents.rating`
//     DEFAULTS to 5.00 with `rating_count` 0 (src/db/schema.ts:175-176).

describe('Agent Hub — the Rating cell', () => {
  it('prints a real average beside a real review count, as the drawing does', () => {
    expect(agentHubRating('4.70', 38).text).toBe('4.7 (38)');
    expect(agentHubRating(3.9, 12).text).toBe('3.9 (12)');
    expect(agentHubRating('4.7', 38).reported).toBe(true);
  });

  it('prints no average at all when no review has been recorded', () => {
    // The column DEFAULT (5.00 / 0 reviews) is not a reputation.
    const untouched = agentHubRating('5.00', 0);
    expect(untouched.text).toBe(AGENT_HUB_EMPTY_CELL_TEXT);
    expect(untouched.text).not.toContain('5.0');
    expect(untouched.reported).toBe(false);
  });

  it('states that the count could not be read instead of implying one review', () => {
    const noCount = agentHubRating('4.7', null);
    expect(noCount.text).toBe('4.7 (reviews not recorded)');
    expect(noCount.reported).toBe(false);
  });

  it('never invents an average from a missing or malformed rating', () => {
    for (const [rating, count] of [
      [null, 12],
      ['', 12],
      ['not-a-number', 12],
      [Number.NaN, 12],
      [7.5, 12],
      [-1, 12],
    ] as const) {
      expect(agentHubRating(rating, count).text).toBe(AGENT_HUB_EMPTY_CELL_TEXT);
    }
  });

  it('reads the row fields the dashboard actually sends', () => {
    expect(agentHubRatingOf({ rating: '4.70', rating_count: 38 }).text).toBe('4.7 (38)');
    expect(agentHubRatingOf({}).text).toBe(AGENT_HUB_EMPTY_CELL_TEXT);
    expect(agentHubRatingOf(null).text).toBe(AGENT_HUB_EMPTY_CELL_TEXT);
  });
});

describe('Agent Hub — the Total earned cell', () => {
  it('prints the figure the server reported, including a genuine zero', () => {
    expect(agentHubTotalEarned({ total_earned: 6150 }).text).toBe('KES 6150.00');
    expect(agentHubTotalEarned({ total_earned: '1950' }).text).toBe('KES 1950.00');
    expect(agentHubTotalEarned({ total_earned: 0 })).toEqual({
      text: 'KES 0.00',
      reported: true,
    });
  });

  it('says the total was not recorded rather than printing KES 0.00', () => {
    for (const row of [{}, { total_earned: null }, { total_earned: 'unreadable' }, null]) {
      expect(agentHubTotalEarned(row)).toEqual({ text: 'Not recorded', reported: false });
    }
  });
});

describe('Agent Hub — the Flags cell', () => {
  it('prints the two flags the bulk payload can prove, in the drawn words', () => {
    const flags = agentHubFlags({ needs_manual_geocoding: true, warning_count: 2 });
    expect(flags.map((flag) => flag.text)).toEqual(['Needs geocoding', 'Warned 2\u00d7']);
    expect(flags[0].tone).toBe('warning');
    expect(flags[1].tone).toBe('danger');
    expect(agentHubFlagsText({ needs_manual_geocoding: true, warning_count: 2 })).toBe(
      'Needs geocoding \u00b7 Warned 2\u00d7',
    );
  });

  it('does not fabricate the drawn `Missing: ID photo` flag', () => {
    // The verification photographs are fetched per hub on demand and are not on
    // this row, so the Flags cell cannot know. It must stay empty here rather
    // than guess - the details surface states the gap where the documents were
    // actually read.
    expect(agentHubFlags({ has_id_document: false })).toEqual([]);
    expect(agentHubFlagsText({ has_id_document: false })).toBe(AGENT_HUB_EMPTY_CELL_TEXT);
  });

  it('treats a malformed warning count as no flag, never as `Warned 0x`', () => {
    expect(agentHubFlags({ warning_count: 0 })).toEqual([]);
    expect(agentHubFlags({ warning_count: -3 })).toEqual([]);
    expect(agentHubFlags({ warning_count: 'two' })).toEqual([]);
    expect(agentHubFlagsText({})).toBe(AGENT_HUB_EMPTY_CELL_TEXT);
  });
});

describe('Agent Hub — the Status cell and the panel decision line', () => {
  it('prints the drawing\u2019s words for the three statuses the console knows', () => {
    expect(agentHubStatusLabel('pending')).toBe('Pending approval');
    expect(agentHubStatusLabel('active')).toBe('Active');
    expect(agentHubStatusLabel('suspended')).toBe('Suspended');
  });

  it('prints an unrecognised status as words instead of showing it as Active', () => {
    expect(agentHubStatusLabel('under_review')).toBe('under review');
    expect(agentHubStatusLabel('under_review')).not.toBe('Active');
    expect(agentHubStatusVariant('under_review')).toBe('neutral');
    expect(agentHubStatusLabel(null)).toBe('Status not recorded');
  });

  it('states what a status is waiting on without prompting a refused action', () => {
    expect(agentHubDecisionNote('pending')).toBe('Awaiting a decision.');
    expect(agentHubDecisionNote('active')).toBe('Approved and active.');
    expect(agentHubDecisionNote('suspended')).toContain('no decision is pending');
  });
});

describe('Agent Hub — the drawn footer strip', () => {
  const hubs = Array.from({ length: 48 }, (_, index) => ({ id: `AGT-${index + 1}` }));

  it('pages the loaded hubs without dropping any of them', () => {
    const first = paginateAgentHubRows(hubs, 1);
    expect(first.rows).toHaveLength(AGENT_HUB_PAGE_SIZE);
    expect(first.start).toBe(1);
    expect(first.end).toBe(AGENT_HUB_PAGE_SIZE);
    expect(first.pageCount).toBe(2);
    expect(agentHubRowWindowText(first)).toBe(
      `Showing 1\u2013${AGENT_HUB_PAGE_SIZE} of 48 loaded hubs`,
    );

    const second = paginateAgentHubRows(hubs, 2);
    expect(second.rows).toHaveLength(48 - AGENT_HUB_PAGE_SIZE);
    expect(second.end).toBe(48);
  });

  it('clamps a page past the end rather than showing an empty table', () => {
    const clamped = paginateAgentHubRows(hubs, 99);
    expect(clamped.page).toBe(2);
    expect(clamped.rows.length).toBeGreaterThan(0);
  });

  it('says so plainly when there is nothing loaded to show', () => {
    const empty = paginateAgentHubRows([], 1);
    expect(empty.rows).toEqual([]);
    expect(empty.start).toBe(0);
    expect(agentHubRowWindowText(empty)).toBe('No loaded hubs to show');
  });

  it('keys a row by its reference and falls back to the index only when absent', () => {
    expect(agentHubRowKey({ id: 'AGT-0014' }, 0)).toBe('AGT-0014');
    expect(agentHubRowKey({}, 3)).toBe('hub:3');
  });

  it('names the row control by the reference AND the hub it opens', () => {
    expect(agentHubOpenLabel({ id: 'AGT-0014', business_name: 'Kasarani Phone Repair' })).toBe(
      'Open hub AGT-0014: Kasarani Phone Repair',
    );
    expect(agentHubPhone({})).toBe('Not recorded');
  });
});

