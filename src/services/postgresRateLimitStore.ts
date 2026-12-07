import { createHmac } from 'node:crypto';

type QueryResult = { rows?: Array<Record<string, unknown>> };
export interface RateLimitQueryable {
  query(sql: string, values?: unknown[]): Promise<QueryResult>;
}

/**
 * PostgreSQL-backed express-rate-limit store.
 *
 * Each limiter has its own namespace. The client key is HMACed before it is
 * persisted, so IPs, phone numbers and account identifiers never enter this
 * table in plaintext. The single INSERT .. ON CONFLICT statement is the
 * concurrency boundary: Postgres serializes competing increments for a key.
 */
export class PostgresRateLimitStore {
  private windowMs = 60_000;
  private incrementCount = 0;

  constructor(
    private readonly pool: RateLimitQueryable,
    private readonly namespace: string,
    private readonly keySecret: string,
  ) {
    if (!namespace.trim()) throw new Error('Rate-limit store namespace is required.');
    if (keySecret.length < 32) throw new Error('Rate-limit key secret must contain at least 32 characters.');
  }

  init(options: { windowMs?: number }): void {
    if (typeof options.windowMs === 'number' && Number.isFinite(options.windowMs) && options.windowMs > 0) {
      this.windowMs = Math.floor(options.windowMs);
    }
  }

  private hashKey(key: string): string {
    return createHmac('sha256', this.keySecret)
      .update(this.namespace)
      .update('\0')
      .update(String(key))
      .digest('hex');
  }

  async increment(key: string): Promise<{ totalHits: number; resetTime: Date }> {
    const keyHash = this.hashKey(key);
    const result = await this.pool.query(
      `INSERT INTO api_rate_limit_counters (key_hash, total_hits, reset_at, updated_at)
       VALUES ($1, 1, now() + ($2::double precision * interval '1 millisecond'), now())
       ON CONFLICT (key_hash) DO UPDATE SET
         total_hits = CASE
           WHEN api_rate_limit_counters.reset_at <= now() THEN 1
           ELSE api_rate_limit_counters.total_hits + 1
         END,
         reset_at = CASE
           WHEN api_rate_limit_counters.reset_at <= now()
             THEN now() + ($2::double precision * interval '1 millisecond')
           ELSE api_rate_limit_counters.reset_at
         END,
         updated_at = now()
       RETURNING total_hits, reset_at`,
      [keyHash, this.windowMs],
    );
    const row = result.rows?.[0];
    if (!row) throw new Error('Rate-limit counter update returned no row.');
    const resetTime = new Date(row.reset_at as string | number | Date);
    if (!Number.isFinite(resetTime.getTime())) throw new Error('Rate-limit counter returned an invalid expiry.');

    // Bound table growth without putting cleanup on the hot path. Every
    // thousand increments per store instance removes at most 500 rows whose
    // windows expired more than a day ago; cleanup failure never changes
    // the admission decision above.
    this.incrementCount += 1;
    if (this.incrementCount % 1000 === 0) {
      try {
        await this.pool.query(`DELETE FROM api_rate_limit_counters
          WHERE key_hash IN (
            SELECT key_hash FROM api_rate_limit_counters
            WHERE reset_at < now() - interval '24 hours'
            ORDER BY reset_at LIMIT 500
          )`);
      } catch {
        // Expired-row cleanup is best-effort; counter admission remains authoritative.
      }
    }
    return { totalHits: Number(row.total_hits), resetTime };
  }

  async get(key: string): Promise<{ totalHits: number; resetTime: Date } | undefined> {
    const result = await this.pool.query(
      'SELECT total_hits, reset_at FROM api_rate_limit_counters WHERE key_hash = $1',
      [this.hashKey(key)],
    );
    const row = result.rows?.[0];
    if (!row) return undefined;
    const resetTime = new Date(row.reset_at as string | number | Date);
    if (!Number.isFinite(resetTime.getTime())) return undefined;
    return {
      totalHits: resetTime.getTime() <= Date.now() ? 0 : Number(row.total_hits),
      resetTime,
    };
  }

  async decrement(key: string): Promise<void> {
    await this.pool.query(
      'UPDATE api_rate_limit_counters SET total_hits = GREATEST(total_hits - 1, 0), updated_at = now() WHERE key_hash = $1',
      [this.hashKey(key)],
    );
  }

  async resetKey(key: string): Promise<void> {
    await this.pool.query('DELETE FROM api_rate_limit_counters WHERE key_hash = $1', [this.hashKey(key)]);
  }
}

/** Production-only factory; local tests retain express-rate-limit's MemoryStore. */
export function createPostgresRateLimitStore(
  pool: RateLimitQueryable,
  namespace: string,
): PostgresRateLimitStore {
  const secret = process.env.RATE_LIMIT_KEY_SECRET || process.env.JWT_SECRET || '';
  return new PostgresRateLimitStore(pool, namespace, secret);
}
