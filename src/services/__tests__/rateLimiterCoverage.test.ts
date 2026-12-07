import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (relative: string) => fs.readFileSync(path.resolve(__dirname, '../../../', relative), 'utf8');
const sources = {
  server: read('src/server.ts'),
  customerClaims: read('src/routes/customerClaims.ts'),
  lostReports: read('src/config/lostReportLimiter.ts'),
  claimStatus: read('src/config/claimStatusPollLimiter.ts'),
  publicItems: read('src/routes/publicItems.ts'),
  finderTracking: read('src/routes/finderTracking.ts'),
  factory: read('src/services/createRateLimiter.ts'),
};

describe('production request limiter coverage', () => {
  it('routes every production limiter through the single shared factory', () => {
    expect((sources.server.match(/createRateLimiter\('/g) || []).length).toBe(13);
    expect((sources.customerClaims.match(/createRateLimiter\('/g) || []).length).toBe(5);
    expect(sources.lostReports).toContain("buildLimiter('lost-report-ip'");
    expect(sources.lostReports).toContain("buildLimiter('lost-report-customer'");
    expect(sources.lostReports).toContain("buildLimiter('lost-report-match-ip'");
    expect(sources.lostReports).toContain("buildLimiter('lost-report-match-customer'");
    expect(sources.claimStatus).toContain("namespace: 'claim-status-poll'");
    expect(sources.claimStatus).toContain("namespace: 'payment-session-status-poll'");
    expect(sources.publicItems).toContain("createRateLimiter('pickup-details'");
    expect(sources.finderTracking).toContain("createRateLimiter('finder-tracking'");
  });

  it('does not leave a production module on the process-local MemoryStore by accident', () => {
    for (const [name, source] of Object.entries(sources)) {
      if (name === 'factory') continue;
      expect(source, name).not.toMatch(/rateLimit\s*\(/);
    }
    expect(sources.factory).toContain("process.env.NODE_ENV === 'production'");
    expect(sources.factory).toContain('createPostgresRateLimitStore(pool, namespace)');
    expect(sources.factory).toContain('passOnStoreError: false');
  });

  it('keeps claim-status and payment-session polling in separate limiter namespaces', () => {
    expect(sources.claimStatus).toContain("createClaimStatusPollLimiter({ namespace: 'claim-status-poll' })");
    expect(sources.claimStatus).toContain("createClaimStatusPollLimiter({ namespace: 'payment-session-status-poll' })");
  });
});
