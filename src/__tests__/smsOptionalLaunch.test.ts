import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const auth = read('src/services/auth.ts');
const server = read('src/server.ts');
const notifications = read('src/services/notificationService.ts');

const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const authCode = stripComments(auth);
const serverCode = stripComments(server);

function bootGuardSource(): string {
  const start = server.indexOf('function assertBootSecrets()');
  const endMarker = 'assertEmailTransportConfiguration();';
  const end = server.indexOf(endMarker, start);
  return start >= 0 && end >= 0 ? server.slice(start, end + endMarker.length) : '';
}

const guard = stripComments(bootGuardSource());

describe('platform-wide email-only notification policy', () => {
  it('cannot be enabled by an obsolete SMS_ENABLED environment variable', () => {
    expect(authCode).toContain('const smsEnabled = false;');
    expect(serverCode).toContain('const smsEnabled = false;');
    expect(authCode).not.toContain("process.env.SMS_ENABLED === 'true'");
    expect(serverCode).not.toContain("process.env.SMS_ENABLED === 'true'");
  });

  it('refuses both legacy direct SMS send methods without simulation or provider calls', () => {
    expect(authCode).toMatch(/sendCodeViaSms\([\s\S]*?return \{ success: false, message: SMS_NOT_ENABLED_MESSAGE \};/);
    expect(authCode).toMatch(/async sendSms\(_phone: string, _message: string\): Promise<boolean> \{\s*return false;/);
  });

  it('rejects historical SMS notification events before durable write or provider dispatch', () => {
    expect(notifications).toContain("if (policy.channel !== 'email') return rejected('email_only_policy');");
    expect(notifications.indexOf("if (policy.channel !== 'email')"))
      .toBeLessThan(notifications.indexOf('db.createNotificationEvent'));
  });

  it('does not make SMS credentials a production boot requirement', () => {
    expect(guard).toContain('const smsEnabled = false;');
    expect(guard).not.toContain('if (smsEnabled && (isPlaceholderKey(process.env.AFRICASTALKING_API_KEY)');
    expect(guard).not.toContain('if (realEnvExists && smsEnabled)');
  });

  it('keeps all non-SMS production secrets mandatory', () => {
    for (const required of [
      "checkSecret('JWT_SECRET', process.env.JWT_SECRET, 32);",
      "checkSecret('DOC_HASH_SALT', process.env.DOC_HASH_SALT, 32);",
      "if (!process.env.ADMIN_PASSCODE || process.env.ADMIN_PASSCODE === '4114' || process.env.ADMIN_PASSCODE === '1234') {",
      "if (process.env.ALLOW_MOCK_OTP_BYPASS === 'true') {",
      "if (process.env.ENABLE_DEV_PAYMENT_SIMULATION === 'true') {",
      'if (isPlaceholderKey(process.env.INTASEND_PUBLISHABLE_KEY) || isPlaceholderKey(process.env.INTASEND_SECRET_KEY)) {',
      'if (isPlaceholderKey(process.env.INTASEND_WEBHOOK_CHALLENGE)) {',
      'assertEmailTransportConfiguration();',
    ]) {
      expect(guard, required).toContain(required);
    }
  });

  it('retains the boot guard before database schema initialization', () => {
    expect(server).toContain('assertBootSecrets();');
    expect(server.indexOf('assertBootSecrets();')).toBeLessThan(server.indexOf('await ensureSchemaUpToDate(pool);'));
  });
});
