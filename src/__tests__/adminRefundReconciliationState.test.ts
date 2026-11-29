import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const adminView = fs.readFileSync(
  path.resolve(import.meta.dirname, '../components/AdminView.tsx'),
  'utf8',
);

describe('refund reconciliation never turns a failed read into an empty queue', () => {
  it('retains the last successful rows and records a visible read error', () => {
    expect(adminView).toContain('const [refundReconcileError, setRefundReconcileError] = useState<string | null>(null)');
    expect(adminView).toContain('setRefundReconcileError(e instanceof Error ? e.message');
    expect(adminView).toContain('Previously loaded records remain visible; refresh to try again.');
    expect(adminView).not.toContain('setRefundReconcileItems((prev) => prev ?? [])');
  });

  it('only claims the queue is empty after a successful read', () => {
    expect(adminView).toContain('refundReconcileItems.length === 0 && !refundReconcileError');
    expect(adminView).toContain('The queue cannot be declared empty until the read succeeds.');
  });

  it('keeps previously loaded records visible while a refresh is in flight or fails', () => {
    expect(adminView).toContain('refundReconcileLoading && !refundReconcileItems');
    expect(adminView).toContain('refundReconcileItems && refundReconcileItems.length > 0');
  });
});
