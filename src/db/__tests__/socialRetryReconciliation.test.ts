import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { db } from '../database';
import { classifyHttpFailure } from '../../services/social';
import { ensureTestCategory, testRunId } from './ensureTestCategory';

// P0 REGRESSION TEST — social-publication retry/reconciliation state
// machine (services/social.ts: PublicationOutcome, classifyHttpFailure,
// _runIdempotentPost, retryFoundNoticePost; database.ts:
// recordSocialPublicationResult, getSocialPublicationsDueForRetry,
// resetSocialPublicationForManualRetry; server.ts: socialRetrySweep, the
// admin manual-retry route).
//
// The actual guarantee: an explicit provider rejection (safe to retry —
// we know for certain it didn't succeed) and a network-level failure like
// a timeout (we do NOT know whether the provider received and processed
// the request) must never be treated the same way. Blindly auto-retrying
// the second case risks a duplicate post if the first attempt actually
// landed on the provider's side.

describe('classifyHttpFailure distinguishes retryable from permanent HTTP failures', () => {
  it('429 (rate limited) is retryable', () => {
    expect(classifyHttpFailure(429)).toBe('retryable_failure');
  });

  it('5xx (provider-side error) is retryable', () => {
    expect(classifyHttpFailure(500)).toBe('retryable_failure');
    expect(classifyHttpFailure(502)).toBe('retryable_failure');
    expect(classifyHttpFailure(503)).toBe('retryable_failure');
  });

  it('401/403 (bad or revoked credentials) is permanent — will not fix itself on retry', () => {
    expect(classifyHttpFailure(401)).toBe('permanent_failure');
    expect(classifyHttpFailure(403)).toBe('permanent_failure');
  });

  it('400/404 (bad request / not found) is permanent', () => {
    expect(classifyHttpFailure(400)).toBe('permanent_failure');
    expect(classifyHttpFailure(404)).toBe('permanent_failure');
  });
});

let counter = 0;
async function makeTestItem() {
  const id = `TEST-ITEM-SOCIALRETRY-${testRunId}-${counter++}`;
  await ensureTestCategory('phone');
  await db.createItem({
    id,
    category_id: 'phone',
    photo_url: 'test-photo.jpg',
    ocr_extracted_number: null,
    ocr_extracted_name: null,
    document_number_hash: null,
    document_name_fuzzy: null,
    location_description: 'Test location',
    latitude: null,
    longitude: null,
    finder_phone: '+254700000002',
    assigned_agent_id: null,
    status: 'at_agent',
    flaggedForReview: false,
    isDescriptionOnly: true,
    description: 'Test item',
    is_sensitive_document: false,
    rejection_reason: null,
  } as any);
  return id;
}

async function approveTestPublication(itemId: string, platform: string, publicationType: string) {
  const publicationId = await db.getSocialPublicationId(itemId, platform, publicationType);
  expect(publicationId).not.toBeNull();
  const previewHash = 'a'.repeat(64);
  expect(await db.saveSocialPublicationPreview(publicationId!, {
    text: 'Approved synthetic test notice',
    hash: previewHash,
    sensitive: false,
    imageMode: 'none',
  })).toBe(true);
  const approved = await db.approveSocialPublicationForSend(publicationId!, 'test-admin', 'Synthetic test approval', previewHash, 'social-graphics/synthetic-test.png');
  expect(approved).not.toBeNull();
  return { publicationId: publicationId!, previewHash };
}

describe('recordSocialPublicationResult schedules retry only for retryable_failure', () => {
  it('a retryable_failure result sets a future next_attempt_at', async () => {
    const itemId = await makeTestItem();
    await db.claimSocialPublicationSlot(itemId, 'telegram', 'found_notice');
    await db.recordSocialPublicationResult(itemId, 'telegram', 'found_notice', { status: 'retryable_failure', lastError: 'simulated 503' });

    const due = await db.getSocialPublicationsDueForRetry();
    // Not due yet — next_attempt_at is in the future (backoff).
    expect(due.find(r => r.item_id === itemId)).toBeUndefined();
  });

  it('an unknown result is NEVER picked up by the automatic retry sweep query', async () => {
    const itemId = await makeTestItem();
    await db.claimSocialPublicationSlot(itemId, 'facebook', 'found_notice');
    await db.recordSocialPublicationResult(itemId, 'facebook', 'found_notice', { status: 'unknown', lastError: 'simulated timeout' });

    const due = await db.getSocialPublicationsDueForRetry();
    expect(due.find(r => r.item_id === itemId && r.platform === 'facebook')).toBeUndefined();
  });

  it('a permanent_failure result is NEVER picked up by the automatic retry sweep query', async () => {
    const itemId = await makeTestItem();
    await db.claimSocialPublicationSlot(itemId, 'twitter', 'found_notice');
    await db.recordSocialPublicationResult(itemId, 'twitter', 'found_notice', { status: 'permanent_failure', lastError: 'simulated 401' });

    const due = await db.getSocialPublicationsDueForRetry();
    expect(due.find(r => r.item_id === itemId && r.platform === 'twitter')).toBeUndefined();
  });

  it('a published result clears the row from the retry-due query and sets completed_at implicitly (no next_attempt_at)', async () => {
    const itemId = await makeTestItem();
    await db.claimSocialPublicationSlot(itemId, 'telegram', 'found_notice');
    await db.recordSocialPublicationResult(itemId, 'telegram', 'found_notice', { status: 'published', providerPostId: 'msg123' });

    const due = await db.getSocialPublicationsDueForRetry();
    expect(due.find(r => r.item_id === itemId)).toBeUndefined();
  });
});

describe('automatic retry claims are single-winner across concurrent sweep workers', () => {
  it('only one worker can claim a due retryable_failure row', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    try {
      const itemId = await makeTestItem();
      await db.claimSocialPublicationSlot(itemId, 'telegram', 'found_notice');
      await approveTestPublication(itemId, 'telegram', 'found_notice');
      await db.recordSocialPublicationResult(itemId, 'telegram', 'found_notice', {
        status: 'retryable_failure',
        lastError: 'simulated 503',
      });
      vi.advanceTimersByTime(6 * 60 * 1000);

      const due = await db.getSocialPublicationsDueForRetry();
      const row = due.find((candidate) => candidate.item_id === itemId);
      expect(row).toBeDefined();

      const [first, second] = await Promise.all([
        db.claimSocialPublicationForRetry(row!.id),
        db.claimSocialPublicationForRetry(row!.id),
      ]);
      expect(first).toMatchObject({ item_id: itemId, platform: 'telegram', publication_type: 'found_notice' });
      expect(second).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('expired retry leases become manual-reconciliation unknown outcomes', () => {
  it('never auto-resends a row left retrying after its worker lease expires', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    try {
      const itemId = await makeTestItem();
      await db.claimSocialPublicationSlot(itemId, 'facebook', 'reunited_notice');
      const approval = await approveTestPublication(itemId, 'facebook', 'reunited_notice');
      await db.recordSocialPublicationResult(itemId, 'facebook', 'reunited_notice', {
        status: 'unknown',
        lastError: 'simulated timeout',
      });
      const publicationId = await db.getSocialPublicationId(itemId, 'facebook', 'reunited_notice');
      expect(publicationId).not.toBeNull();
      const claimed = await db.resetSocialPublicationForManualRetry(
        publicationId!,
        approval.previewHash,
        ['found_notice', 'reunited_notice'],
        ['facebook'],
      );
      expect(claimed).not.toBeNull();

      vi.advanceTimersByTime(31 * 60 * 1000);
      expect(await db.markStaleSocialPublicationAttemptsUnknown(new Date())).toBeGreaterThanOrEqual(1);
      const recent = await db.getRecentSocialPublications({ limit: 100 });
      expect(recent.publications.find((row) => row.id === publicationId)?.status).toBe('unknown');
      expect((await db.getSocialPublicationsDueForRetry()).find((row) => row.id === publicationId)).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('resetSocialPublicationForManualRetry', () => {
  it('atomically claims an eligible row as retrying and returns its item/platform/type', async () => {
    const itemId = await makeTestItem();
    await db.claimSocialPublicationSlot(itemId, 'facebook', 'found_notice');
    const approval = await approveTestPublication(itemId, 'facebook', 'found_notice');
    await db.recordSocialPublicationResult(itemId, 'facebook', 'found_notice', { status: 'unknown', lastError: 'simulated timeout' });

    const publicationId = await db.getSocialPublicationId(itemId, 'facebook', 'found_notice');
    expect(publicationId).not.toBeNull();

    // 'unknown' rows are never picked up by the automatic sweep query.
    const beforeReset = await db.getSocialPublicationsDueForRetry();
    expect(beforeReset.find(r => r.item_id === itemId)).toBeUndefined();

    const reset = await db.resetSocialPublicationForManualRetry(publicationId!, approval.previewHash);
    expect(reset).toMatchObject({
      item_id: itemId,
      platform: 'facebook',
      publication_type: 'found_notice',
      preview_text: 'Approved synthetic test notice',
      preview_sensitive: false,
    });

    // A claimed row is 'retrying', not due. A second Admin cannot win the
    // same compare-and-swap and therefore cannot send a duplicate post.
    const afterReset = await db.getSocialPublicationsDueForRetry();
    expect(afterReset.find(r => r.item_id === itemId)).toBeUndefined();
    const secondReset = await db.resetSocialPublicationForManualRetry(publicationId!, approval.previewHash);
    expect(secondReset).toBeNull();
  });

  it('refuses manual retry for historical Telegram/X rows without changing their state', async () => {
    const itemId = await makeTestItem();
    await db.claimSocialPublicationSlot(itemId, 'telegram', 'found_notice');
    const approval = await approveTestPublication(itemId, 'telegram', 'found_notice');
    await db.recordSocialPublicationResult(itemId, 'telegram', 'found_notice', { status: 'retryable_failure', lastError: 'historical row' });
    const publicationId = await db.getSocialPublicationId(itemId, 'telegram', 'found_notice');
    expect(publicationId).not.toBeNull();

    const reset = await db.resetSocialPublicationForManualRetry(publicationId!, approval.previewHash);
    expect(reset).toBeNull();
    const row = (await db.getRecentSocialPublications({ limit: 100 })).publications.find((entry) => entry.id === publicationId);
    expect(row?.platform).toBe('telegram');
    expect(row?.status).toBe('retryable_failure');
  });

  it('returns null for a publication id that does not exist', async () => {
    const result = await db.resetSocialPublicationForManualRetry('TEST-NONEXISTENT-PUBLICATION-ID', 'a'.repeat(64));
    expect(result).toBeNull();
  });
});

const serverTs = fs.readFileSync(path.resolve(__dirname, '../../server.ts'), 'utf8');
const socialTs = fs.readFileSync(path.resolve(__dirname, '../../services/social.ts'), 'utf8');
const databaseTs = fs.readFileSync(path.resolve(__dirname, '../database.ts'), 'utf8');

describe('socialRetrySweep only retries retryable_failure, never unknown or permanent_failure', () => {
  it('the sweep function is defined and scheduled', () => {
    expect(serverTs).toMatch(/async function socialRetrySweep\(\)/);
    expect(serverTs).toMatch(/setInterval\(socialRetrySweep,/);
  });

  it('the sweep only queries getSocialPublicationsDueForRetry (which itself only selects retryable_failure — see the classifyHttpFailure describe block above)', () => {
    const start = serverTs.indexOf('async function socialRetrySweep()');
    expect(start).toBeGreaterThan(-1);
    const body = serverTs.slice(start, start + 1200);
    expect(body).toMatch(/getSocialPublicationsDueForRetry/);
    expect(serverTs.slice(start, start + 1800)).toContain('claimSocialPublicationForRetry(row.id)');
    expect(serverTs.slice(start, start + 1800)).toContain('markStaleSocialPublicationAttemptsUnknown');
    expect(serverTs).toContain('SocialService.retryPublication(claimed.item_id, claimed.platform, claimed.publication_type, {');
  });
});

describe('Agent lifecycle always hands social publication to the durable service boundary', () => {
  it('does not skip found or reunited notices at the route-level pause check', () => {
    const agentOps = fs.readFileSync(path.resolve(__dirname, '../../routes/agentOps.ts'), 'utf8');
    expect(agentOps).toContain('SocialService.broadcastVerifiedItem(');
    expect(agentOps).toContain('await SocialService.broadcastItemReunited(');
    expect(agentOps).toContain('Passing item');
    expect(agentOps).toContain('Passing reunited notice');
    expect(agentOps).not.toContain('Reunited-notice skipped');
    expect(agentOps).not.toContain('Skipped for item');
  });
});

describe('social retry covers found and reunited publication types', () => {
  it('exposes a single dispatcher for both supported publication types', () => {
    expect(socialTs).toContain("if (publicationType === 'found_notice') return this.retryFoundNoticePost(itemId, platform, approvedPreview);");
    expect(socialTs).toContain("if (publicationType === 'reunited_notice') return this.retryReunitedNoticePost(itemId, platform, approvedPreview);");
  });

  it('reuses the original reunited notice transport and existing publication slot', () => {
    expect(socialTs).toContain('async retryReunitedNoticePost(itemId: string, platform: string, approvedPreview?');
    expect(socialTs).toContain('this.broadcastItemReunited(item, category ?? undefined, true, platform, { ...approvedPreview, graphicPhotoUrl: approvedGraphicUrl })');
    expect(socialTs).toContain('async broadcastItemReunited(item: SocialItem, category?: SocialCategory, retryExisting = false, onlyPlatform?: string, approvedPreview?');
    expect(socialTs).toContain('this._runOrRetryPost(item.id, \'facebook\', \'reunited_notice\'');
    expect(socialTs).not.toContain('this._runOrRetryPost(item.id, \'telegram\', \'reunited_notice\'');
    expect(socialTs).not.toContain('this._runOrRetryPost(item.id, \'twitter\', \'reunited_notice\'');
  });

  it('selects only Facebook for automatic retry and refuses other platforms in both notice handlers', () => {
    expect(databaseTs).toContain("eq(socialPublicationsTable.platform, 'facebook')");
    expect(socialTs).toContain("if (platform !== 'facebook') {");
  });

  it('defers missing verified category or locked recovery fee for automatic retry after Admin configuration', () => {
    expect(socialTs).toContain("status: 'retryable_failure', lastError: 'Item is missing its Agent-verified category or positive locked Admin recovery price; retry deferred until configured.'");
    expect(socialTs).toContain("status: 'retryable_failure', lastError: 'Agent-verified category is unavailable; retry deferred until restored.'");
  });

  it('queues new found notices for Admin approval instead of sending while Agent verification completes', () => {
    const start = socialTs.indexOf('async broadcastVerifiedItem(');
    const end = socialTs.indexOf('async broadcastItemReunited(', start);
    const body = socialTs.slice(start, end);
    expect(body).toContain("db.claimSocialPublicationSlot(item.id, platform, 'found_notice')");
    expect(body).toContain('No provider requests were made');
    expect(body).not.toContain('postToTelegram(');
  });

  it('records a retryable per-platform row when the reunited notice is held by the global pause', () => {
    expect(socialTs).toContain("const claimed = await db.claimSocialPublicationSlot(item.id, 'facebook', 'reunited_notice')");
    expect(socialTs).toContain("lastError: 'Social publishing is paused; retry deferred.'");
  });

  it('refuses retry while the item is flagged or not yet in Agent custody/verified', () => {
    expect(socialTs).toContain("if (item.status !== 'at_agent' || item.flaggedForReview)");
    expect(socialTs).toContain("item.verification_status === 'pending'");
    expect(socialTs).toContain("item.verification_status === 'rejected'");
  });

  it('applies the emergency publishing pause to retry execution', () => {
    expect(socialTs).toContain("if (await this._isPublishingPaused()) {");
    expect(socialTs).toContain("lastError: 'Social publishing is paused; retry deferred.'");
    const sweepStart = serverTs.indexOf('async function socialRetrySweep()');
    const sweepBody = serverTs.slice(sweepStart, sweepStart + 2600);
    expect(sweepBody).toContain('if (await SocialService._isPublishingPaused()) {');
    expect(sweepBody).toContain('break;');
    expect(sweepBody).toContain('SocialService.retryPublication(claimed.item_id, claimed.platform, claimed.publication_type, {');
  });
});

describe('the admin manual-retry route enforces admin auth and rejects unsupported publication types', () => {
  it('POST /api/admin/social/:id/retry is admin-only and session-current', () => {
    const start = serverTs.indexOf("app.post('/api/admin/social/:id/retry'");
    expect(start).toBeGreaterThan(-1);
    const body = serverTs.slice(start, start + 1200);
    expect(body).toMatch(/authenticateJWT,\s*requireCurrentAdminSession,/);
    expect(body).toMatch(/role\s*!==\s*['"]admin['"]/);
  });

  it('the route supports found_notice and reunited_notice while rejecting other types', () => {
    const start = serverTs.indexOf("app.post('/api/admin/social/:id/retry'");
    expect(start).toBeGreaterThan(-1);
    const body = serverTs.slice(start, start + 3600);
    expect(body).toContain("publication_type !== 'found_notice' && reset.publication_type !== 'reunited_notice'");
    expect(body).toContain("resetSocialPublicationForManualRetry(publicationId, previewHash, ['found_notice', 'reunited_notice'], ['facebook'])");
    expect(body).toContain('SocialService.retryPublication(reset.item_id, reset.platform, reset.publication_type, {');
    expect(body).toContain("if (await SocialService._isPublishingPaused())");
  });
});
