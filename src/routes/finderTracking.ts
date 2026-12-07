import { createRateLimiter } from '../services/createRateLimiter';
import { db } from '../db/database.ts';
import { hashFinderTrackingToken } from '../services/finderTrackingToken.ts';
import { toFinderSafeTrackingView } from '../services/finderTrackingView.ts';

const INVALID_LINK_MESSAGE = 'This private tracking link is invalid, expired, or has been revoked.';

function bearerToken(req: any): string | null {
  const header = typeof req.headers?.authorization === 'string' ? req.headers.authorization : '';
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(header);
  return match?.[1] ?? null;
}

function setPrivateResponseHeaders(res: any) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

export function registerFinderTrackingRoutes(app: any, deps: {
  sendServerError: (res: any, error: any, context: string) => void;
  /** Injectable only so the HTTP integration suite can exercise the real limiter at a small threshold. */
  trackingRateLimiter?: any;
}) {
  const trackingLimiter = deps.trackingRateLimiter ?? createRateLimiter('finder-tracking', {
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many tracking attempts. Please try again later.' },
  });

  const privateHeaders = (_req: any, res: any, next: any) => {
    setPrivateResponseHeaders(res);
    next();
  };

  app.get('/api/finder/tracking', privateHeaders, trackingLimiter, async (req: any, res: any) => {
    const token = bearerToken(req);
    const tokenHash = token ? hashFinderTrackingToken(token) : null;
    if (!tokenHash) return res.status(404).json({ error: INVALID_LINK_MESSAGE });

    try {
      const item = await db.getFoundItemTrackingByTokenHash(tokenHash);
      if (!item) return res.status(404).json({ error: INVALID_LINK_MESSAGE });
      const [assignments, claims] = await Promise.all([
        db.getItemAssignmentHistory(item.id),
        db.getFinderTrackingClaims(item.id),
      ]);
      return res.json({ tracking: toFinderSafeTrackingView(item, assignments, claims) });
    } catch (error) {
      return deps.sendServerError(res, error, 'FINDER_TRACKING_READ_ERROR');
    }
  });

  app.post('/api/finder/tracking/revoke', privateHeaders, trackingLimiter, async (req: any, res: any) => {
    const token = bearerToken(req);
    const tokenHash = token ? hashFinderTrackingToken(token) : null;
    if (!tokenHash) return res.status(404).json({ error: INVALID_LINK_MESSAGE });

    try {
      const revoked = await db.revokeFoundItemTrackingByTokenHash(tokenHash);
      if (!revoked) return res.status(404).json({ error: INVALID_LINK_MESSAGE });
      return res.json({ success: true });
    } catch (error) {
      return deps.sendServerError(res, error, 'FINDER_TRACKING_REVOKE_ERROR');
    }
  });
}
