import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Email-only policy regression: legacy SMS compatibility functions must never
// simulate, log, or claim delivery in any environment.
const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  vi.resetModules();
  process.env = { ...ORIGINAL_ENV };
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.restoreAllMocks();
});

describe('retired SMS adapters fail closed without logging credentials', () => {
  it('OTP compatibility adapter refuses delivery without logging the phone or code', async () => {
    const { sendCodeViaSms } = await import('../auth.ts');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const phone = '+254712345678';
    const code = '482913';
    try {
      const result = await sendCodeViaSms(phone, code, 'OTP', 'A test message');
      expect(result.success).toBe(false);
      expect(result.message).toContain('SMS code delivery is not switched on');
      expect(log).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it('full-message compatibility adapter refuses delivery without logging the message', async () => {
    const { AuthService } = await import('../auth.ts');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const delivered = await AuthService.sendSms(
        '+254712345678',
        'Your Return4me pickup code is 739184. Do not share it.',
      );
      expect(delivered).toBe(false);
      expect(log).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});
