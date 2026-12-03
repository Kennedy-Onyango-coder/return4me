import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (relative: string) => fs.readFileSync(path.resolve(__dirname, relative), 'utf8');
const social = read('../social.ts');
const database = read('../../db/database.ts');
const server = read('../../server.ts');
const monitor = read('../../components/admin/social/SocialPublicationMonitor.tsx');
const schema = read('../../db/schema.ts');
const dbIndex = read('../../db/index.ts');

describe('Admin approval gate for new social publications', () => {
  it('queues verified found notices per platform without invoking provider transports', () => {
    const start = social.indexOf('async broadcastVerifiedItem(');
    const end = social.indexOf('async broadcastItemReunited(', start);
    const body = social.slice(start, end);
    expect(body).toContain('db.claimSocialPublicationSlot');
    expect(body).not.toContain('postToTelegram(');
    expect(body).not.toContain('postToFacebook(');
    expect(body).not.toContain('postToTwitter(');
    expect(body).toContain('No provider requests were made');
  });

  it('queues new reunited notices for Facebook Admin approval and retries Facebook only', () => {
    const start = social.indexOf('async broadcastItemReunited(');
    const body = social.slice(start);
    expect(body).toContain('if (!retryExisting)');
    expect(body).toContain("db.claimSocialPublicationSlot(item.id, 'facebook', 'reunited_notice')");
    expect(body).toContain("this._runOrRetryPost(item.id, 'facebook', 'reunited_notice'");
    expect(body).toContain('takedownItemPublications');
    expect(body).not.toContain('postToTelegram(');
    expect(body).not.toContain('postToTwitter(');
  });

  it('creates new publication slots in the awaiting-approval state', () => {
    const start = database.indexOf('public async claimSocialPublicationSlot(');
    const body = database.slice(start, start + 1500);
    expect(body).toContain('status: "awaiting_admin_approval"');
  });

  it('uses compare-and-swap transitions for approval and rejection', () => {
    const approveStart = database.indexOf('public async approveSocialPublicationForSend(');
    const approveBody = database.slice(approveStart, approveStart + 1800);
    expect(approveBody).toContain("eq(socialPublicationsTable.status, 'awaiting_admin_approval')");
    expect(approveBody).toContain('isNull(socialPublicationsTable.approved_at)');
    expect(approveBody).toContain('approved_by: actor');
    expect(approveBody).toContain('eq(socialPublicationsTable.preview_hash, expectedPreviewHash)');
    expect(approveBody).toContain('isNotNull(socialPublicationsTable.preview_text)');
    const rejectStart = database.indexOf('public async rejectSocialPublication(');
    const rejectBody = database.slice(rejectStart, rejectStart + 1500);
    expect(rejectBody).toContain("status: 'rejected_by_admin'");
    expect(rejectBody).toContain("eq(socialPublicationsTable.status, 'awaiting_admin_approval')");
  });

  it('requires Admin session, reason capture and audit for approval and rejection', () => {
    const approveStart = server.indexOf("app.post('/api/admin/social/:id/approve'");
    const rejectStart = server.indexOf("app.post('/api/admin/social/:id/reject'");
    expect(approveStart).toBeGreaterThan(-1);
    expect(rejectStart).toBeGreaterThan(-1);
    const routes = server.slice(approveStart, rejectStart + 2200);
    expect(routes).toContain('authenticateJWT, requireCurrentAdminSession');
    expect(routes).toContain("req.user?.role !== 'admin'");
    expect(routes).toContain('Approval reason must be between 5 and 500 characters');
    expect(routes).toContain('Rejection reason must be between 5 and 500 characters');
    expect(routes).toContain("'SOCIAL_PUBLICATION_APPROVED'");
    expect(routes).toContain("'SOCIAL_PUBLICATION_REJECTED'");
  });

  it('does not automatically retry a publication without a recorded Admin approval', () => {
    const start = database.indexOf('public async getSocialPublicationsDueForRetry(');
    const body = database.slice(start, start + 1600);
    expect(body).toContain('isNotNull(socialPublicationsTable.approved_at)');
    const retryStart = database.indexOf('public async resetSocialPublicationForManualRetry(');
    expect(database.slice(retryStart, retryStart + 1300)).toContain('isNotNull(socialPublicationsTable.approved_at)');
  });

  it('keeps the Admin preview private and requires a preview before the UI enables approval', () => {
    expect(server).toContain("app.get('/api/admin/social/:id/preview', authenticateJWT, requireCurrentAdminSession");
    expect(server).toContain('SocialService.getPublicationPreview(');
    expect(server).toContain('db.saveSocialPublicationPreview(publication.id');
    expect(server).toContain('preview_hash: preview.hash');
    expect(monitor).toContain('/preview');
    expect(monitor).toContain('previewId !== row.id || !preview');
    expect(monitor).toContain('Sensitive document — image protected');
  });

  it('keeps the approval metadata in both Drizzle and runtime schema sync', () => {
    expect(schema).toContain('approved_by: varchar("approved_by"');
    expect(schema).toContain('rejection_reason: text("rejection_reason")');
    expect(dbIndex).toContain('ALTER TABLE social_publications ADD COLUMN IF NOT EXISTS approved_by');
    expect(dbIndex).toContain('DROP CONSTRAINT IF EXISTS social_publications_status_check');
    expect(dbIndex).toContain('awaiting_admin_approval');
  });
});
