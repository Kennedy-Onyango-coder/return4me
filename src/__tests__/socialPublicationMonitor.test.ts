import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (relative: string) => fs.readFileSync(path.resolve(__dirname, relative), 'utf8');
const server = read('../server.ts');
const database = read('../db/database.ts');
const monitor = read('../components/admin/social/SocialPublicationMonitor.tsx');
const admin = read('../components/AdminView.tsx');

describe('Admin social publication monitoring boundary', () => {
  it('exposes a bounded read-only endpoint behind current Admin authentication and an explicit role check', () => {
    const start = server.indexOf("app.get('/api/admin/social-publications'");
    expect(start).toBeGreaterThan(-1);
    const body = server.slice(start, start + 1800);
    expect(body).toContain('authenticateJWT, requireCurrentAdminSession');
    expect(body).toContain("req.user?.role !== 'admin'");
    expect(body).toContain('limit < 1 || limit > 100');
    expect(body).toContain("res.setHeader('Cache-Control', 'no-store')");
    expect(body).toContain('db.getRecentSocialPublications(limit)');
  });

  it('returns only bounded operational metadata and never exposes raw provider errors or provider post IDs', () => {
    const start = database.indexOf('public async getRecentSocialPublications(');
    expect(start).toBeGreaterThan(-1);
    const body = database.slice(start, start + 2400);
    expect(body).toContain('.orderBy(desc(socialPublicationsTable.created_at))');
    expect(body).toContain('.limit(boundedLimit)');
    expect(body).toContain('has_error: Boolean(row.last_error)');
    expect(body).not.toContain('provider_post_id:');
    expect(body).not.toContain('last_error: row.last_error');
  });

  it('wires a manually refreshed operations monitor into the Admin console', () => {
    expect(admin).toContain("import SocialPublicationMonitor from './admin/social/SocialPublicationMonitor';");
    expect(admin).toContain('<SocialPublicationMonitor token={token} />');
    expect(monitor).toContain("fetch('/api/admin/social-publications?limit=50'");
    expect(monitor).toContain('cache: \'no-store\'');
    expect(monitor).toContain('Review / retry');
    expect(monitor).toContain('Unknown outcomes are never retried automatically.');
  });

  it('warns before retrying an unknown provider outcome and does not render raw provider error text', () => {
    expect(monitor).toContain('The provider outcome is unknown.');
    expect(monitor).toContain('retrying can create a duplicate');
    expect(monitor).toContain('row.has_error &&');
    expect(monitor).not.toContain('row.last_error');
    expect(monitor).not.toContain('provider_post_id');
  });
});
