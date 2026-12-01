import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(import.meta.dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.resolve(root, relative), 'utf8');
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const dashboard = stripComments(read('src/components/CustomerDashboard.tsx'));
const notifications = stripComments(read('src/components/customer/NotificationCentre.tsx'));

describe('Claimant dashboard recovery — claims', () => {
  it('renders the recorded claims error with a real refresh action', () => {
    expect(dashboard).toContain('{loadError && claims !== null && (');
    expect(dashboard).toContain('role="alert"');
    expect(dashboard).toContain('onClick={() => void loadClaims()}');
    expect(dashboard).toContain("{'Refresh claims'}");
  });

  it('does not render an empty-account state when the first claims read failed', () => {
    expect(dashboard).toContain(') : claims === null ? (');
    expect(dashboard).toContain("{loadError || 'Your claims are not available yet.'}");
    expect(dashboard).toContain(') : claims.length === 0 ? (');
  });

  it('retains the existing customer claims API contract', () => {
    expect(dashboard).toContain("fetch('/api/customer/claims'");
    expect(dashboard).toContain("fetch('/api/customer/claims/link/request-otp'");
    expect(dashboard).toContain("fetch('/api/customer/claims/link/verify'");
    expect(dashboard).toContain("'/api/customer/claims/' + encodeURIComponent(claimId) + '/link'");
  });
});

describe('Claimant dashboard recovery — notifications', () => {
  it('provides a retry action for a failed active or history read', () => {
    expect(notifications).toContain('<Banner kind="error" className="flex-1">{error}</Banner>');
    expect(notifications).toContain("onClick={() => void load()}");
    expect(notifications).toContain("{'Try again'}");
  });

  it('does not describe a failed initial read as an empty notification inbox', () => {
    expect(notifications).toContain('error && entries.length === 0 ? null : entries.length === 0 ?');
    expect(notifications).toContain("'No new notifications'");
    expect(notifications).toContain("'No history yet'");
  });

  it('keeps the existing active/history notification service reads', () => {
    expect(notifications).toContain('listMyNotifications()');
    expect(notifications).toContain('listMyNotificationHistory()');
  });
});
