import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.join(root, relative), 'utf8');

const policy = read('src/config/customerNotifications.ts');
const service = read('src/services/customerNotifications.ts');
const route = read('src/routes/customerNotifications.ts');
const centre = read('src/components/customer/NotificationCentre.tsx');
const dashboard = read('src/components/CustomerDashboard.tsx');
const agentHub = read('src/components/agent/AgentHub.tsx');

describe('Batch 6 — email and in-app notification preferences', () => {
  it('offers only email and in-app in the customer preference contract', () => {
    expect(policy).toContain("export type CustomerNotificationChannel = 'email' | 'in_app';");
    expect(policy).toMatch(/CUSTOMER_NOTIFICATION_CHANNELS[\s\S]*?= \[[\s\S]*?'in_app',[\s\S]*?'email'/);
    expect(service).toContain('if (!isKnownCategory(category) || !isKnownChannel(channel)) return true;');
    expect(service).toContain("if (!isKnownChannel(channel)) throw new Error('Unknown notification channel.');");
    expect(route).toContain('CUSTOMER_NOTIFICATION_CHANNELS');
  });

  it('does not allow a legacy SMS preference row to appear or be changed', () => {
    expect(policy).not.toContain("CustomerNotificationChannel = 'sms'");
    expect(centre).not.toContain("c.channel === 'sms'");
    expect(service).toContain('historical SMS preference rows');
  });

  it('makes preferences visible and recovers from a failed preferences read', () => {
    expect(centre).toContain("{'Notification preferences'}");
    expect(centre).toContain('const loadPreferences = useCallback(async () => {');
    expect(centre).toContain('setPrefsError("We couldn\'t load your notification preferences. Please try again.")');
    expect(centre).toContain('onClick={() => void loadPreferences()}');
    expect(centre).not.toContain('setPrefs([])');
    expect(centre).toContain('prefsLoading && prefs.length === 0');
  });

  it('describes claim linking as verified-email delivery, not SMS', () => {
    expect(dashboard).toContain('send a verification code to your verified email address');
    expect(dashboard).not.toContain('we will text a code');
  });
});

describe('Batch 6 — Agent queue context', () => {
  it('shows the existing reported timestamp with a valid semantic time element', () => {
    expect(agentHub).toContain('formatAgentReportedAt(item.created_at)');
    expect(agentHub).toContain('<time dateTime={String(item.created_at)}>');
    expect(agentHub).toContain("hour: '2-digit'");
    expect(agentHub).not.toContain('dueAt');
  });
});
