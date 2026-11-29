import { beforeEach, describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  NotificationService,
  __setEmailProvider,
  __setSmsProvider,
  buildNotificationIdempotencyKey,
} from '../services/notificationService';
import { getNotificationPolicy } from '../config/notificationEvents';
import { sendCodeViaSms, AuthService, isLiveSmsEnabled, SMS_NOT_ENABLED_MESSAGE } from '../services/auth';
import { db } from '../db/database';

const root = path.resolve(__dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.join(root, relative), 'utf8');
const smsCalls: unknown[] = [];
const emailCalls: Array<{ to: string; subject: string; body: string }> = [];

const emailProvider = {
  name: 'email-only-test',
  async send(to: string, subject: string, body: string) {
    emailCalls.push({ to, subject, body });
    return { accepted: true, providerMessageId: 'email-test-id' };
  },
};
const forbiddenSmsProvider = {
  name: 'forbidden-sms-test',
  async send(...args: unknown[]) {
    smsCalls.push(args);
    return { accepted: true };
  },
};

beforeEach(async () => {
  smsCalls.length = 0;
  emailCalls.length = 0;
  const { db: rawDb } = await import('../db/index');
  const { notification_events } = await import('../db/schema');
  await rawDb.delete(notification_events);
  __setEmailProvider(emailProvider);
  __setSmsProvider(forbiddenSmsProvider as any);
});

describe('email-only notification migration contract', () => {
  it('retains legacy SMS event names only so historical rows remain interpretable', () => {
    expect(getNotificationPolicy('PICKUP_CODE')?.channel).toBe('sms');
    expect(getNotificationPolicy('CUSTOMER_LOGIN_OTP')?.channel).toBe('sms');
    expect(isLiveSmsEnabled()).toBe(false);
  });

  it('rejects every historical SMS event before persistence or provider dispatch', async () => {
    for (const eventType of [
      'PICKUP_CODE',
      'CUSTOMER_LOGIN_OTP',
      'OWNER_CLAIM_VERIFICATION_CODE',
      'PHONE_VERIFICATION_OTP',
    ] as const) {
      const idempotencyKey = `retired-sms:${eventType}`;
      const result = await NotificationService.notify({
        eventType,
        recipient: '+254712345678',
        idempotencyKey,
        render: () => ({ body: 'this credential must never be sent' }),
      });
      expect(result.status).toBe('rejected');
      expect(result.reason).toBe('email_only_policy');
      expect(await db.getNotificationEventByIdempotencyKey(idempotencyKey)).toBeUndefined();
    }
    expect(smsCalls).toHaveLength(0);
    expect(emailCalls).toHaveLength(0);
  });

  it('keeps the direct legacy SMS compatibility functions permanently disabled', async () => {
    const otp = await sendCodeViaSms('+254712345678', '123456', 'OTP', 'test');
    const message = await AuthService.sendSms('+254712345678', 'sensitive code 123456');
    expect(otp).toEqual({ success: false, message: SMS_NOT_ENABLED_MESSAGE });
    expect(message).toBe(false);
    expect(smsCalls).toHaveLength(0);
  });

  it('routes transactional email through the durable notification boundary', async () => {
    const idempotencyKey = buildNotificationIdempotencyKey('CUSTOMER_EMAIL_ACTIVATION', 'CUS-EMAIL-ONLY-1');
    const request = {
      eventType: 'CUSTOMER_EMAIL_ACTIVATION' as const,
      recipient: 'Finder@Example.com',
      idempotencyKey,
      render: () => ({ subject: 'Progress update', body: '<p>Your report was received.</p>' }),
    };
    const first = await NotificationService.notify(request);
    const duplicate = await NotificationService.notify(request);
    expect(first.status).toBe('sent');
    expect(duplicate.status).toBe('duplicate');
    expect(emailCalls).toEqual([{
      to: 'finder@example.com',
      subject: 'Progress update',
      body: '<p>Your report was received.</p>',
    }]);
    expect(smsCalls).toHaveLength(0);
  });

  it('migrates every user-facing code flow to the email OTP seam', () => {
    for (const file of ['src/server.ts', 'src/routes/claims.ts', 'src/routes/customerClaims.ts']) {
      const source = read(file);
      expect(source, file).toContain('sendEmailOtp(');
      expect(source, file).not.toMatch(/sendCodeViaSms\(|AuthService\.sendSms\(|sendSmsNotification\(/);
    }
  });

  it('does not configure a provider or environment switch that can reactivate SMS', () => {
    const auth = read('src/services/auth.ts');
    const providers = read('src/services/notificationProviders.ts');
    const env = read('.env.example');
    expect(auth).not.toContain('africastalking');
    expect(auth).toContain('return false;');
    expect(providers).toContain('AuthService.sendSms');
    expect(providers).toContain('sendCodeViaSms');
    // The legacy adapter only reaches fixed fail-closed compatibility stubs;
    // the notification service rejects historical SMS channels before it can run.
    expect(env).not.toMatch(/^SMS_ENABLED=/m);
    expect(env).not.toMatch(/^AFRICASTALKING_/m);
  });
});
