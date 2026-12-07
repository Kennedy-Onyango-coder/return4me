import { describe, expect, it, vi } from 'vitest';
import { PostgresRateLimitStore } from '../postgresRateLimitStore';

const SECRET = 'test-rate-limit-secret-with-at-least-32-characters';
type QueryFn = (sql: string, values?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }>;

describe('PostgresRateLimitStore', () => {
  it('uses an atomic upsert and persists only a namespaced HMAC key', async () => {
    const query = vi.fn<QueryFn>(async (_sql, _values) => ({
      rows: [{ total_hits: 2, reset_at: new Date(Date.now() + 60_000) }],
    }));
    const store = new PostgresRateLimitStore({ query }, 'otp-phone', SECRET);
    store.init({ windowMs: 300_000 });

    const result = await store.increment('+254700000000');

    expect(result.totalHits).toBe(2);
    expect(result.resetTime).toBeInstanceOf(Date);
    const [sql, values] = query.mock.calls[0]!;
    expect(sql).toContain('INSERT INTO api_rate_limit_counters');
    expect(sql).toContain('ON CONFLICT (key_hash) DO UPDATE');
    expect(sql).toContain('api_rate_limit_counters.total_hits + 1');
    expect(values?.[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(values?.[0]).not.toContain('254700000000');
    expect(values?.[1]).toBe(300_000);
  });

  it('issues concurrent hits as independent atomic database increments', async () => {
    let total = 0;
    const query = vi.fn<QueryFn>(async (_sql, _values) => {
      total += 1;
      return { rows: [{ total_hits: total, reset_at: new Date(Date.now() + 60_000) }] };
    });
    const store = new PostgresRateLimitStore({ query }, 'concurrent-login', SECRET);
    const results = await Promise.all(Array.from({ length: 64 }, () => store.increment('shared-client')));

    expect(query).toHaveBeenCalledTimes(64);
    expect(results.map((result) => result.totalHits).sort((a, b) => a - b))
      .toEqual(Array.from({ length: 64 }, (_, index) => index + 1));
    expect(query.mock.calls.every(([sql]) => String(sql).includes('ON CONFLICT (key_hash) DO UPDATE'))).toBe(true);
  });

  it('isolates equal client keys across limiter namespaces', async () => {
    const queryA = vi.fn<QueryFn>(async (_sql, _values) => ({ rows: [{ total_hits: 1, reset_at: new Date(Date.now() + 1000) }] }));
    const queryB = vi.fn<QueryFn>(async (_sql, _values) => ({ rows: [{ total_hits: 1, reset_at: new Date(Date.now() + 1000) }] }));
    const a = new PostgresRateLimitStore({ query: queryA }, 'login', SECRET);
    const b = new PostgresRateLimitStore({ query: queryB }, 'otp', SECRET);

    await a.increment('192.0.2.1');
    await b.increment('192.0.2.1');

    expect(queryA.mock.calls[0]![1]?.[0]).not.toBe(queryB.mock.calls[0]![1]?.[0]);
  });

  it('returns an expired bucket as zero hits', async () => {
    const query = vi.fn<QueryFn>(async (_sql, _values) => ({ rows: [{ total_hits: 12, reset_at: new Date(Date.now() - 1000) }] }));
    const store = new PostgresRateLimitStore({ query }, 'general', SECRET);
    await expect(store.get('client-key')).resolves.toMatchObject({ totalHits: 0 });
  });

  it('supports success decrement and explicit reset using the hashed key', async () => {
    const query = vi.fn<QueryFn>(async (_sql, _values) => ({ rows: [] }));
    const store = new PostgresRateLimitStore({ query }, 'settlement-password', SECRET);
    await store.decrement('admin-123');
    await store.resetKey('admin-123');

    expect(query.mock.calls[0]![0]).toContain('GREATEST(total_hits - 1, 0)');
    expect(query.mock.calls[1]![0]).toContain('DELETE FROM api_rate_limit_counters');
    expect(query.mock.calls[0]![1]?.[0]).toBe(query.mock.calls[1]![1]?.[0]);
  });

  it('propagates database errors so production rate limiting fails closed', async () => {
    const query = vi.fn<QueryFn>(async (_sql, _values) => { throw new Error('database unavailable'); });
    const store = new PostgresRateLimitStore({ query }, 'general', SECRET);
    await expect(store.increment('client-key')).rejects.toThrow('database unavailable');
  });

  it('rejects weak HMAC secrets', () => {
    expect(() => new PostgresRateLimitStore({ query: vi.fn() }, 'general', 'short')).toThrow(/at least 32/);
  });
});
