import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import AdminWebhookDeliveryDetail, { WEBHOOK_DELIVERY_DETAIL_ID } from '../AdminWebhookDeliveryDetail';
import {
  NO_DIAGNOSTIC_TEXT,
  NO_TOPIC_TEXT,
  NOT_CHECKED_TEXT,
  webhookAuthenticationLabel,
  webhookDateTimeLabel,
  webhookDeliveryLabel,
  webhookDiagnosticLabel,
  webhookProcessedNote,
  webhookReferencesLabel,
  webhookRetryableLabel,
  type WebhookDeliveryRow,
} from '../webhookDeliveryDetail';

// =============================================================================
// GROUP H item 6 - WHAT THE DRAWN DELIVERY PANEL ACTUALLY RENDERS
// =============================================================================
// The drawn board (`AdminOps--webhooks.tsx`) puts a read-only panel beside the
// table: the delivery id, the time it arrived, its authentication verdict and six
// field pairs. The live console did not have it; the row already did.
//
// These assertions are made against REAL rendered HTML (`react-dom/server`, the
// same approach as the sibling payout rendering tests) and they pin, in order of
// consequence:
//   1. opening a delivery requests nothing and offers no control but Close;
//   2. an absent value is STATED (Not checked / Unknown / No diagnostic recorded /
//      —), never blank and never a guess;
//   3. the panel and the table print the same words for the same value, because
//      both go through ./webhookDeliveryDetail;
//   4. a delivery that was never processed is not described as processed.
// =============================================================================

const panelSource = readFileSync(
  path.resolve(import.meta.dirname, '../AdminWebhookDeliveriesPanel.tsx'),
  'utf8',
);

const RESOLVED: WebhookDeliveryRow = {
  id: 'WH-7710',
  provider: 'intasend',
  eventTopic: 'payment.complete',
  eventCategory: 'collection_complete',
  authenticated: true,
  status: 'reconciled',
  outcomeCode: 'matched_claim',
  retryable: false,
  httpStatus: 200,
  claimId: 'CLM-4821',
  paymentSessionId: 'PS-4821',
  providerInvoiceId: 'INV-9931',
  providerReference: 'REF-9931',
  diagnostic: null,
  receivedAt: '2026-02-11T10:42:00.000Z',
  processedAt: '2026-02-11T10:42:01.000Z',
  incomplete: false,
  sessionResolution: 'resolved_by_this_delivery',
};

const UNMATCHED: WebhookDeliveryRow = {
  ...RESOLVED,
  id: 'WH-7709',
  eventTopic: null,
  authenticated: null,
  retryable: null,
  claimId: null,
  paymentSessionId: null,
  providerInvoiceId: null,
  diagnostic: '   ',
  processedAt: null,
  incomplete: true,
  sessionResolution: 'session_not_found',
};

// No JSX in a .ts test (this suite includes `src/**/*.test.ts` only), so the element
// is built with createElement, exactly as the sibling payout rendering test does.
const panelFor = (row: WebhookDeliveryRow | null) =>
  renderToStaticMarkup(React.createElement(AdminWebhookDeliveryDetail, { row, onClose: () => {} }));

describe('the drawn delivery panel', () => {
  it('is the drawn read-only panel: no request, no control but Close', () => {
    const html = panelFor(RESOLVED);
    expect(html).toContain(`id="${WEBHOOK_DELIVERY_DETAIL_ID}"`);
    expect(html).toContain('aria-label="Delivery details"');
    // the drawn field list, in the drawn order
    const labels = ['Received', 'Delivery', 'Authentication', 'References', 'Session resolution', 'Diagnostic'];
    const positions = labels.map((label) => html.indexOf(`<dt>${label}</dt>`));
    expect(positions.every((at) => at > -1)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    // exactly one control, and it only dismisses
    expect(html.match(/<button/g)?.length).toBe(1);
    expect(html).toContain('Close');
  });

  it('prints the delivery, its references and its resolution from the row', () => {
    const html = panelFor(RESOLVED);
    expect(html).toContain('WH-7710 · payment.complete');
    expect(html).toContain('Claim CLM-4821 · Session PS-4821 · Invoice INV-9931');
    expect(html).toContain('resolved by this delivery');
    expect(html).toContain('Processed');
  });

  it('states an absent value instead of leaving it blank', () => {
    const html = panelFor(UNMATCHED);
    expect(html).toContain(NOT_CHECKED_TEXT);
    expect(html).toContain(`Retryable: ${webhookRetryableLabel(null)}`);
    expect(html).toContain('Claim — · Session — · Invoice —');
    expect(html).toContain(NO_TOPIC_TEXT);
    expect(html).toContain(NO_DIAGNOSTIC_TEXT);
    expect(html).toContain('Not processed yet');
  });

  it('shows the drawn empty panel, dashed, before anything is opened', () => {
    const html = panelFor(null);
    expect(html).toContain('r4m-admin-case-aside--empty');
    expect(html).toContain('issues no request');
    expect(html).not.toContain('<dl');
    expect(html).not.toContain('<button');
  });
});

describe('the words this panel and the table share', () => {
  it('never turns an unchecked delivery into a rejection', () => {
    expect(webhookAuthenticationLabel(null)).toBe('Not checked');
    expect(webhookAuthenticationLabel(true)).toBe('Authenticated');
    expect(webhookAuthenticationLabel(false)).toBe('Rejected');
    expect(webhookRetryableLabel(null)).toBe('Unknown');
  });

  it('names a missing topic, diagnostic and timestamp', () => {
    expect(webhookDeliveryLabel({ id: 'WH-1', eventTopic: null })).toBe('WH-1 · No topic');
    expect(webhookDiagnosticLabel('   ')).toBe(NO_DIAGNOSTIC_TEXT);
    expect(webhookDiagnosticLabel('signature mismatch')).toBe('signature mismatch');
    expect(webhookDateTimeLabel(null)).toBe('—');
    expect(webhookDateTimeLabel('not-a-date')).toBe('—');
    expect(
      webhookReferencesLabel({ claimId: null, paymentSessionId: null, providerInvoiceId: null }),
    ).toBe('Claim — · Session — · Invoice —');
  });

  it('does not describe an unprocessed delivery as processed', () => {
    expect(webhookProcessedNote({ processedAt: null, sessionResolution: 'session_not_found' })).toBe(
      'Not processed yet · session not found',
    );
  });
});

describe('the drawn board around that panel', () => {
  it('puts the table card and the panel in the shared case-board grid', () => {
    expect(panelSource).toContain('r4m-admin-case-board');
    expect(panelSource).toContain('<AdminDataTable');
    expect(panelSource).toContain('<AdminWebhookDeliveryDetail row={selectedRow}');
  });

  it('keeps the row window and pager inside the card', () => {
    expect(panelSource).toContain('footer={');
    expect(panelSource).toMatch(/Showing \{offset \+ 1\}–\{offset \+ rows\.length\} records/);
  });

  it('opens a delivery with a real, announced button rather than a table row', () => {
    expect(panelSource).toContain('aria-controls={WEBHOOK_DELIVERY_DETAIL_ID}');
    expect(panelSource).toContain('aria-expanded={selectedId === row.id}');
    expect(panelSource).toContain('aria-label={`Open delivery ${row.id}`}');
    expect(panelSource).not.toMatch(/<tr[^>]*onClick/);
  });

  it('carries the wrap hook this table needs to be readable at 1440', () => {
    expect(panelSource).toContain('r4m-admin-webhook-deliveries');
  });

  // The drawn board fits its six columns in a 736px card. Auto layout does not:
  // it sizes a column to the longest unbreakable word, so `signature_mismatch` and
  // a nowrap `Authenticated` pill pushed the table to 801px and the Diagnostic
  // column - the reason the board exists - fell off the right edge. The fixed
  // layout with six declared shares is what puts all six on the drawn card, so it
  // is pinned here rather than left to the next edit.
  it('declares the six drawn columns so the Diagnostic stays on the drawn card', () => {
    expect(panelSource).toContain('table-fixed');
    expect(panelSource.match(/<col className="w-\[/g)?.length).toBe(6);
    expect(panelSource).toContain('min-w-[45rem]');
  });

  // The chip belongs in the Authentication column (the drawing puts `Authenticated`
  // and `Incomplete` there, beside the field they describe) and it is the SHARED
  // label helper that words it, so the panel and the table cannot disagree.
  it('words the authentication chip through the shared helper', () => {
    expect(panelSource).toContain('<Badge variant={authenticationVariant(row.authenticated)}>{webhookAuthenticationLabel(row.authenticated)}</Badge>');
    expect(panelSource).toContain('Status: {row.status.replaceAll');
    expect(panelSource).toContain('Retryable: {webhookRetryableLabel(row.retryable)}');
  });

  it('still offers no replay, retry, resolve or money movement', () => {
    expect(panelSource).not.toMatch(/method:\s*['"]POST['"]/i);
    expect(panelSource).not.toMatch(/\/replay|\/retry|\/resolve/i);
  });
});
