import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import NotificationOutboxTable from '../NotificationOutboxTable';
import NotificationOutboxDetail from '../NotificationOutboxDetail';
import { mapAdminNotificationItem, type AdminNotificationRow } from '../../../../services/adminNotificationsApi';
import { NOT_RECORDED_TEXT } from '../notificationOutboxPresentation';

// =============================================================================
// BATCH A2 / STEP 13 - WHAT THE OUTBOX BOARD AND PANEL ACTUALLY RENDER
// =============================================================================
// Assertions are made against REAL rendered HTML (`react-dom/server`, the same
// approach as the sibling payout and audit rendering tests), with the fixtures built
// through the REAL mapper, so the whitelist and the components are exercised
// together.
//
// RETARGETED BY STEP 13 (Group H item 12): the drawn board has SIX columns and no
// per-row `Action` cell, so the re-send control moved out of the table and into the
// panel beside it. Every invariant this file existed for moved WITH the control -
// none was dropped:
//   1. a re-send control exists ONLY for a row the server would accept, and every
//      other row states WHY in the panel instead;
//   2. the recipient is the MASKED reference, never a raw number - and a field the
//      mapper does not name cannot reach the DOM at all;
//   3. a missing value says so instead of rendering a blank cell or a zero;
//   4. status meaning is carried by TEXT, so it survives greyscale and a screen
//      reader (the label is in the table, the meaning in the panel);
//   5. no logging and no markup injection in the components.
// =============================================================================

const RAW_PHONE = '254712345678';

function row(overrides: Record<string, unknown> = {}): AdminNotificationRow {
  const mapped = mapAdminNotificationItem({
    id: 'ne-1',
    eventType: 'ITEM_HANDED_OVER',
    channel: 'email',
    provider: 'resend',
    status: 'retryable_failure',
    recipientReference: 'o***@example.com',
    lastError: 'provider_550_message_rejected',
    businessReference: 'CLM-1',
    retryClass: 'reconstructable',
    retryable: true,
    attemptCount: 2,
    retryAttemptCount: 1,
    createdAt: '2026-01-01T09:00:00.000Z',
    updatedAt: null,
    sentAt: null,
    nextAttemptAt: null,
    ...overrides,
  });
  if (!mapped) throw new Error('fixture did not map');
  return mapped;
}

function renderTable(rows: AdminNotificationRow[], selectedId: string | null = null): string {
  return renderToStaticMarkup(
    React.createElement(NotificationOutboxTable, {
      rows,
      selectedId,
      onSelect: () => undefined,
      emptyMessage: 'No loaded notifications on this page.',
    }),
  );
}

function renderDetail(
  selected: AdminNotificationRow | null,
  inFlightId: string | null = null,
): string {
  return renderToStaticMarkup(
    React.createElement(NotificationOutboxDetail, {
      row: selected,
      inFlightId,
      onClose: () => undefined,
      onRequestRetry: () => undefined,
    }),
  );
}

describe('the drawn table is a labelled six-column data region', () => {
  it('names itself for assistive technology and declares its columns', () => {
    const html = renderTable([row()]);
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Notification delivery failures"');
    expect(html).toContain('<caption');
    expect(html).toContain('scope="col"');
    expect(html).toContain('Recorded at');
    expect(html).toContain('Recipient (masked)');
    expect(html).toContain('Attempts');
    expect(html).toContain('Status');
  });

  it('renders the drawing\u2019s six columns and no per-row action cell', () => {
    const html = renderTable([row()]);
    expect(html.match(/scope="col"/g)?.length).toBe(6);
    // The drawn board has no `Action` column: the re-send control is the panel's.
    expect(html).not.toContain('>Action<');
    expect(html).not.toContain('>Retry<');
  });

  it('opens a row from a real button that points at the panel', () => {
    const html = renderTable([row()], 'ne-1');
    expect(html).toContain('aria-controls="admin-notification-outbox-detail"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('Open notification ne-1: ITEM_HANDED_OVER recorded');
  });

  it('says the window is empty through the caller\u2019s message, never a blank card', () => {
    expect(renderTable([])).toContain('No loaded notifications on this page.');
  });
});

describe('the recipient is the masked reference — a named-field whitelist', () => {
  it('renders the masked reference and never a raw number from the payload', () => {
    const html = renderTable([row({ recipientPhone: RAW_PHONE, phone: RAW_PHONE })]);
    expect(html).toContain('o***@example.com');
    expect(html).not.toContain(RAW_PHONE);
  });

  it('says the recipient was not recorded instead of leaving a blank cell', () => {
    const html = renderTable([row({ recipientReference: null })]);
    expect(html).toContain(NOT_RECORDED_TEXT);
  });
});

describe('status meaning is carried by text, not by colour', () => {
  it('prints the stored status label in the row', () => {
    expect(renderTable([row({ status: 'unknown' })])).toContain('Unknown outcome');
  });

  it('prints the meaning sentence in the panel', () => {
    const html = renderDetail(row({ status: 'unknown' }));
    expect(html).toContain('Unknown outcome');
    expect(html).toContain('may already have arrived');
  });

  it('flags a status this console does not recognise', () => {
    expect(renderDetail(row({ status: 'quantum_failure' }))).toContain('Unrecognised status');
  });

  it('prints the attempt history, or says it was not recorded', () => {
    expect(renderDetail(row())).toContain('2 attempts, 1 retry');
    expect(renderDetail(row({ attemptCount: null, retryAttemptCount: null })))
      .toContain('Attempts not recorded');
  });
});

describe('a re-send control exists only where the server would accept one', () => {
  it('renders one enabled Re-send for an eligible row', () => {
    const html = renderDetail(row());
    expect(html).toContain('Re-send');
    expect(html).toContain('aria-label="Retry ITEM_HANDED_OVER notification"');
    expect(html).not.toContain('disabled=""');
  });

  it('renders NO re-send control for an ineligible row, and states why', () => {
    const html = renderDetail(row({ status: 'unknown' }));
    // The panel's only other button is its close control, so the assertion is made
    // on the re-send control itself rather than on "<button".
    expect(html).not.toContain('Retry ITEM_HANDED_OVER notification');
    expect(html).not.toContain('>Re-send<');
    // The reason is rendered, not implied. Its quoted status is HTML-escaped by
    // React, so the assertion is made on the unquoted leading sentence.
    expect(html).toContain('Only a retryable failure can be re-sent');
  });

  it('disables the control while a retry is in flight', () => {
    const html = renderDetail(row(), 'ne-1');
    expect(html).toContain('disabled=""');
    expect(html).toContain('aria-label="Retry ITEM_HANDED_OVER notification"');
  });

  it('prints the recorded provider error as the panel\u2019s note', () => {
    expect(renderDetail(row())).toContain('provider_550_message_rejected');
    expect(renderDetail(row({ lastError: null }))).toContain('No error text was recorded.');
  });

  it('renders the drawn dashed panel when nothing is selected', () => {
    const html = renderDetail(null);
    expect(html).toContain('r4m-admin-case-aside--empty');
    expect(html).toContain('Select a notification');
  });
});

describe('an age is printed only when the payload carried a timestamp', () => {
  it('never prints the mapper\u2019s "unknown" as a phrase', () => {
    const html = renderTable([row({ createdAt: null })]);
    expect(html).not.toContain('unknown ago');
    expect(html).toContain(NOT_RECORDED_TEXT);
  });
});

describe('the components cannot log or inject markup', () => {
  const sources = [
    'src/components/admin/notifications/NotificationOutboxTable.tsx',
    'src/components/admin/notifications/NotificationOutboxDetail.tsx',
    'src/components/admin/notifications/NotificationOutboxPanel.tsx',
    'src/components/admin/notifications/notificationOutboxBoard.ts',
    'src/components/admin/notifications/notificationOutboxPresentation.ts',
    'src/services/adminNotificationsApi.ts',
  ];

  it('contains no console call and no dangerouslySetInnerHTML', () => {
    for (const relative of sources) {
      const source = readFileSync(path.resolve(process.cwd(), relative), 'utf8');
      // Scoped to actual console CALLS: these modules are heavily commented, and a
      // prose sentence ending in "the console." is not a logging statement.
      expect(source, relative).not.toMatch(/console\.(log|error|warn|info|debug)\s*\(/);
      expect(source, relative).not.toContain('dangerouslySetInnerHTML');
    }
  });
});
