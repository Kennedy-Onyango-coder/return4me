import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (relative: string) => fs.readFileSync(path.resolve(__dirname, relative), 'utf8');
const server = read('../server.ts');
const database = read('../db/database.ts');
const monitor = read('../components/admin/social/SocialPublicationMonitor.tsx');
const admin = read('../components/AdminView.tsx');
const safeViews = read('../services/adminSafeViews.ts');
const socialService = read('../services/social.ts');
const postContent = read('../services/socialPostContent.ts');

describe('Admin social publication monitoring boundary', () => {
  it('exposes a bounded read-only endpoint behind current Admin authentication and an explicit role check', () => {
    const start = server.indexOf("app.get('/api/admin/social-publications'");
    expect(start).toBeGreaterThan(-1);
    const body = server.slice(start, start + 4000);
    expect(body).toContain('authenticateJWT, requireCurrentAdminSession');
    expect(body).toContain("req.user?.role !== 'admin'");
    expect(body).toContain('limit === null || limit < 1 || offset === null');
    expect(body).toContain('allowedStatuses.includes(status)');
    expect(body).toContain("res.setHeader('Cache-Control', 'no-store')");
    expect(body).toContain('db.getRecentSocialPublications({');
    expect(body).toContain('pagination: { limit, offset, hasMore: result.hasMore }');
  });

  it('returns only bounded operational metadata and never exposes raw provider errors or provider post IDs', () => {
    const start = database.indexOf('public async getRecentSocialPublications(');
    expect(start).toBeGreaterThan(-1);
    const body = database.slice(start, start + 2400);
    expect(body).toContain('.orderBy(desc(socialPublicationsTable.created_at), desc(socialPublicationsTable.id))');
    expect(body).toContain('.limit(offset + boundedLimit + 1)');
    expect(body).toContain('hasMore');
    expect(body).toContain('ilike(socialPublicationsTable.item_id');
    expect(body).toContain('has_error: Boolean(row.last_error)');
    expect(body).not.toContain('provider_post_id:');
    expect(body).not.toContain('last_error: row.last_error');
  });

  it('wires a manually refreshed operations monitor into the Admin console', () => {
    expect(admin).toContain("import SocialPublicationMonitor from './admin/social/SocialPublicationMonitor';");
    expect(admin).toContain("activeTab === 'social'");
    expect(admin).toContain("setActiveTab('social')");
    expect((admin.match(/<SocialPublicationMonitor token={token} \/>/g) || []).length).toBe(1);
    expect(admin).not.toMatch(/<SocialPublicationMonitor token=\{token\} \/>\s*<SocialPublicationMonitor/);
    expect(monitor).toContain("new URLSearchParams({ limit: '50', offset: String(offset) })");
    expect(monitor).toContain('id="social-publication-search"');
    expect(monitor).toContain('id="social-publication-platform"');
    expect(monitor).toContain('id="social-publication-status"');
    expect(monitor).toContain('setOffset((value) => value + 50)');
    expect(monitor).toContain('cache: \'no-store\'');
    expect(monitor).toContain('Review / retry');
    expect(monitor).toContain('Unknown outcomes are never retried automatically.');
  });

  it('lets Admin reconcile uncertain provider outcomes without replaying provider actions', () => {
    const start = server.indexOf("app.post('/api/admin/social/:id/reconcile'");
    expect(start).toBeGreaterThan(-1);
    const body = server.slice(start, start + 2600);
    expect(body).toContain("req.user?.role !== 'admin'");
    expect(body).toContain('verification_basis');
    expect(body).toContain('db.reconcileSocialPublication');
    expect(body).not.toContain('SocialService.');
    expect(database).toContain('public async reconcileSocialPublication(');
    expect(database).toContain("'SOCIAL_PUBLICATION_RECONCILED'");
    expect(monitor).toContain("reconcile(row, 'edit_applied')");
    expect(monitor).toContain("reconcile(row, 'edit_not_applied')");
    expect(monitor).toContain("reconcile(row, 'takedown_removed')");
    expect(monitor).toContain("reconcile(row, 'takedown_still_live')");
    expect(monitor).toContain('This records your verification only; it will not contact the provider.');
  });

  it('supports audited live-post editing and takedown without exposing provider identifiers', () => {
    expect(server).toContain("app.post('/api/admin/social/:id/edit'");
    expect(server).toContain("app.post('/api/admin/social/:id/takedown'");
    expect(server).toContain('SocialService.editPublishedPost');
    expect(server).toContain('SocialService.takedownPublishedPost');
    expect(server).toContain('SOCIAL_PUBLICATION_EDITED');
    expect(server).toContain('SOCIAL_PUBLICATION_TAKEN_DOWN');
    expect(monitor).toContain('Edit post');
    expect(monitor).toContain('Take down');
    expect(monitor).toContain('X does not support in-place edits.');
    expect(monitor).not.toContain('provider_post_id');
  });

  it('removes live found notices after Admin withdrawal and successful claimant handover', () => {
    expect(server).toContain('SocialService.takedownItemPublications(itemId, validatedReason.reason, actor)');
    expect(server).toContain('social_takedown_warning');
    expect(socialService).toContain("recordSocialPublicationTakedown(publication.id, 'taken_down')");
    expect(socialService).toContain("recordSocialPublicationTakedown(publication.id, 'takedown_unknown')");
    expect(postContent).toContain('View item and submit a claim');
    expect(monitor).toContain('Post text');
    expect(monitor).not.toContain('SocialPostGraphicPreview');
    expect(monitor).not.toContain('graphic_base64');
    expect(database).toContain('public async getLiveSocialPublicationsForItem');
    expect(database).toContain("inArray(socialPublicationsTable.status, ['published', 'edited', 'edit_unknown'])");
  });

  it('uses only a separate blurred preview for sensitive social media and a clear photo for ordinary items', () => {
    expect(monitor).toContain('sensitive_blurred_preview');
    expect(socialService).toContain("approvedImageMode === 'sensitive_blurred_preview'");
    expect(socialService).toContain('item.sensitive_preview_photo_url');
    expect(socialService).toContain("approvedImageMode === 'verified_item_photo'");
    expect(database).toContain('sensitive_preview_photo_url');
    const itemViewStart = safeViews.indexOf('export function toAdminSafeItemView(');
    const itemViewEnd = safeViews.indexOf('\n}', itemViewStart);
    expect(itemViewStart).toBeGreaterThan(-1);
    expect(safeViews.slice(itemViewStart, itemViewEnd)).not.toContain('sensitive_preview_photo_url');
  });

  it('warns before retrying an unknown provider outcome and does not render raw provider error text', () => {
    expect(monitor).toContain('The provider outcome is unknown.');
    expect(monitor).toContain('retrying can create a duplicate');
    expect(monitor).toContain('row.has_error &&');
    expect(monitor).not.toContain('row.last_error');
    expect(monitor).not.toContain('provider_post_id');
  });
  it('approves the exact text preview without requiring or uploading a generated graphic', () => {
    const start = server.indexOf("app.post('/api/admin/social/:id/approve'");
    const end = server.indexOf("app.post('/api/admin/social/:id/reject'", start);
    const approval = server.slice(start, end);
    expect(approval).toContain('previewHash');
    expect(approval).toContain("approveSocialPublicationForSend(String(req.params.id || ''), actor, reason, previewHash, '')");
    expect(approval).not.toContain('graphic_base64');
    expect(approval).not.toContain('isValidSocialGraphicDataUrl');
    expect(approval).not.toContain("uploadBase64Image(graphicBase64");
    expect(monitor).not.toContain('branded social graphic');
    expect(monitor).not.toContain('graphicBase64');
  });

  it('publishes approved text-first Facebook notices without requiring a generated graphic', () => {
    expect(socialService).toContain("if (platform !== 'facebook')");
    expect(socialService).toContain('const approvedGraphicUrl = approvedPreview?.graphicPhotoUrl');
    expect(socialService).toContain("approvedImageMode === 'none' ? undefined");
    expect(socialService).toContain('if (canShowPhoto)');
    expect(socialService).not.toContain('The Admin-approved branded social graphic is missing');
    expect(socialService).toContain("const platforms = ['facebook'];");
    expect(monitor).toContain("const platformEnabled = row.platform === 'facebook'");
    expect(monitor).toContain('Telegram and X publishing are deferred');
  });

});
