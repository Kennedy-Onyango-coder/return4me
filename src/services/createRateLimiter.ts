import rateLimit from 'express-rate-limit';
import { pool } from '../db/index';
import { createPostgresRateLimitStore } from './postgresRateLimitStore';

/**
 * Single production factory for all Express request limiters.
 *
 * In production, each named limiter gets an isolated namespace over the shared
 * PostgreSQL store, so counters are consistent across Render instances. Keys
 * are HMACed before persistence by PostgresRateLimitStore. Local/test runs keep
 * express-rate-limit's in-memory store and never require a database.
 */
export function createRateLimiter(namespace: string, options: any): any {
  return rateLimit({
    ...options,
    ...(process.env.NODE_ENV === 'production'
      ? { store: createPostgresRateLimitStore(pool, namespace) }
      : {}),
    // If PostgreSQL cannot enforce the limit, pass the error to Express rather
    // than silently admitting requests without abuse protection.
    passOnStoreError: false,
  } as any);
}
