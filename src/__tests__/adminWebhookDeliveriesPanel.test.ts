import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const panel = fs.readFileSync(
  path.resolve(import.meta.dirname, '../components/admin/payments/AdminWebhookDeliveriesPanel.tsx'),
  'utf8',
);
const adminView = fs.readFileSync(
  path.resolve(import.meta.dirname, '../components/AdminView.tsx'),
  'utf8',
);

describe('payment webhook diagnostics are visible and read-only', () => {
  it('mounts the existing backend read endpoint in its own console section', () => {
    expect(adminView).toContain("{activeTab === 'webhook_deliveries' && (");
    expect(adminView).toContain('<AdminWebhookDeliveriesPanel token={token} />');
    expect(panel).toContain("'/api/admin/webhook-deliveries?");
  });

  it('does not expose replay, retry, resolve or money-movement actions', () => {
    expect(panel).not.toMatch(/method:\s*['"]POST['"]/i);
    expect(panel).not.toMatch(/fetch\([^)]*\/replay/i);
    expect(panel).not.toMatch(/fetch\([^)]*\/retry/i);
    expect(panel).not.toMatch(/mark.{0,20}resolved/i);
  });

  it('distinguishes loading, failed reads, empty results and retained data', () => {
    expect(panel).toContain('setError(cause instanceof Error ? cause.message');
    expect(panel).toContain('rows && rows.length > 0');
    expect(panel).toContain('rows && rows.length === 0 && !error');
    expect(panel).toContain('Previously loaded records remain visible');
  });

  it('uses bounded server pagination and validated backend filter fields', () => {
    expect(panel).toContain('limit: String(PAGE_SIZE)');
    expect(panel).toContain("params.set('status', status)");
    expect(panel).toContain("params.set('eventCategory', eventCategory)");
    expect(panel).toContain("params.set('claimId', appliedClaimId)");
    expect(panel).toContain('pagination?.hasMore');
  });
});
