import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  NotificationService,
  __setEmailProvider,
  __setSmsProvider,
  buildNotificationIdempotencyKey,
} from '../services/notificationService';
import { getNotificationPolicy } from '../config/notificationEvents';
import { db } from '../db/database';

const emailSent: Array<{ to: string; subject: string; body: string }> = [];
const smsSent: Array<{ to: string; body: string }> = [];
let sequence = 0;
const key = (label: string) => `email-only-${label}-${sequence++}`;

const emailProvider = {
  name: 'email-only-test-provider',
  async send(to: string, subject: string, body: string) {
    emailSent.push({ to, subject, body });
    return { accepted: true, providerMessageId: 'test-email-id' };
  },
};
const smsProvider = {
  name: 'must-never-run-sms-provider',
  async send(to: string, body: string) {
    smsSent.push({ to, body });
    return { accepted: true, providerMessageId: 'unexpected-sms-id' };
  },
};

beforeEach(async () => {
  vi.resetModules();
  emailSent.length = 0;
  smsSent.length = 0;
  sequence = 0;
  const { db: rawDb } = await import('../db/index');
  const { notification_events } = await import('../db/schema');
  await rawDb.delete(notification_events);
  __setEmailProvider(emailProvider);
  __setSmsProvider(smsProvider);
});

describe('N6 replacement — email-only delivery and durable idempotency', () => {
  it('retains legacy SMS event definitions only for historical record interpretation', () => {
    expect(getNotificationPolicy('PICKUP_CODE')?.channel).toBe('sms');
    expect(getNotificationPolicy('CUSTOMER_LOGIN_OTP')?.channel).toBe('sms');
  });

  it('refuses every historical SMS event before creating a durable event or calling a provider', async () => {
    for (const eventType of ['PICKUP_CODE', 'CUSTOMER_LOGIN_OTP', 'PHONE_VERIFICATION_OTP']) {
      const idempotencyKey = key(eventType);
      const result = await NotificationService.notify({
        eventType,
        recipient: '+254712345678',
        idempotencyKey,
        render: () => ({ body: 'sensitive code must never be sent' }),
      });
      expect(result.status).toBe('rejected');
      expect(result.reason).toBe('email_only_policy');
      expect(await db.getNotificationEventByIdempotencyKey(idempotencyKey)).toBeNull();
    }
    expect(smsSent).toHaveLength(0);
    expect(emailSent).toHaveLength(0);
  });

  it('continues to deliver transactional email through the durable notification boundary', async () => {
    const idempotencyKey = key('email');
    const result = await NotificationService.notify({
      eventType: 'CUSTOMER_EMAIL_ACTIVATION',
      recipient: 'Owner@Example.com',
      idempotencyKey,
      render: () => ({ subject: 'Activate account', body: '<p>Use your email link</p>' }),
    });
    expect(result.status).toBe('sent');
    expect(result.dispatched).toBe(true);
    expect(emailSent).toEqual([{
      to: 'owner@example.com',
      subject: 'Activate account',
      body: '<p>Use your email link</p>',
    }]);
    expect(smsSent).toHaveLength(0);
  });

  it('keeps email idempotency: a duplicate logical event is not sent twice', async () => {
    const idempotencyKey = buildNotificationIdempotencyKey('CUSTOMER_EMAIL_ACTIVATION', 'CUS-EMAIL-1');
    const request = {
      eventType: 'CUSTOMER_EMAIL_ACTIVATION',
      recipient: 'owner@example.com',
      idempotencyKey,
      render: () => ({ subject: 'Activate', body: 'one message' }),
    };
    const first = await NotificationService.notify(request);
    const duplicate = await NotificationService.notify(request);
    expect(first.status).toBe('sent');
    expect(duplicate.status).toBe('duplicate');
    expect(emailSent).toHaveLength(1);
    expect(smsSent).toHaveLength(0);
  });
});
