import dotenv from 'dotenv';
import crypto from 'crypto';
import { db } from '../db/database';
import { getSignedPhotoUrl } from './storage';
import { buildSafePublicClues } from './publicRecognition';
// D-2B-C SOCIAL REDESIGN — Facebook, Telegram and X posts are renderings
// of ONE canonical set of privacy-transformed facts. buildPostFacts assembles
// the facts ONCE; the three formatters render each platform
// from those same facts, so the two can never drift on labels, content, the
// timestamp, the shop name or the claim link. The masking, verification
// fail-closed gate and location generalisation that decide WHICH values are
// safe still live in publicRecognition.ts — this module only formats what is
// already safe. All three public notice platforms now share these canonical facts;
// the reunited notice remains a separate event.
import {
  buildPostFacts,
  formatFacebookPost,
  formatTelegramPost,
  formatTwitterPost,
  formatFoundDateKenya,
  formatReportTimeKenya,
  resolveSocialSensitivity,
  resolvePublicBaseUrl,
  resolveSensitivePlaceholderUrl,
  type SocialPostStatus,
} from './socialPostContent';

dotenv.config();

// Defends against copy-paste corruption in .env values — the same class of bug
// that previously broke Africa's Talking (smart/curly quotes silently embedded
// instead of being stripped). For Telegram specifically, a "smart" or "en" dash
// (– U+2013, — U+2014) substituted for a plain hyphen-minus (- U+002D) in
// TELEGRAM_CHANNEL_ID would look visually identical in most fonts/screenshots
// but is a completely different character, silently breaking the "-100..."
// channel ID prefix and causing Telegram's API to report "chat not found" even
// though the channel, bot permissions, and everything else are correctly set up.
function sanitizeTelegramEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  let v = raw.trim();
  v = v.replace(/^["'\u201C\u201D\u2018\u2019]+|["'\u201C\u201D\u2018\u2019]+$/g, '');
  // Normalize any smart/en/em dash to a plain ASCII hyphen-minus.
  v = v.replace(/[\u2010\u2011\u2012\u2013\u2014\u2212]/g, '-');
  return v.trim();
}

/**
 * Sanitizes untrusted, Finder-controlled free text (item.description,
 * item.location_description) before it reaches ANY public social post.
 * A Finder filling out the found-item report is an anonymous member of the
 * public — this text must be treated the same as any other untrusted user
 * input, not as safe content just because it came through our own form.
 *
 * Strips:
 * - full URLs (http/https/www.) — prevents a Finder embedding a phishing
 *   link disguised as part of a legitimate Return4me post
 * - phone numbers (Kenyan mobile formats) and email addresses — prevents
 *   PII leakage and off-platform contact-fishing through a "found item"
 *   post
 * - excessive whitespace a Finder could use to visually break the post's
 *   formatting
 *
 * When htmlEscape is true (Telegram, which posts with parse_mode: 'HTML'),
 * also escapes &, <, > so the text can never be interpreted as markup —
 * without this, a description like `<a href="evil.com">real return4me
 * link</a>` would render as an actual clickable link inside our own post.
 */
export function sanitizeSocialText(raw: string | null | undefined, opts: { htmlEscape?: boolean } = {}): string {
  let text = (raw || '').toString();

  text = text.replace(/https?:\/\/\S+/gi, '[link removed]');
  text = text.replace(/\bwww\.\S+/gi, '[link removed]');
  text = text.replace(/(?:\+254|254|0)[71]\d{8}\b/g, '[phone removed]');
  text = text.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email removed]');
  text = text.replace(/\s{3,}/g, '  ').trim();

  if (opts.htmlEscape) {
    text = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  return text || 'Not provided.';
}

interface TwitterOAuthCreds {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  accessTokenSecret: string;
}

function oauthPercentEncode(str: string): string {
  return encodeURIComponent(str).replace(/[!*'()]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

/**
 * Builds an OAuth 1.0a "Authorization" header for a Twitter/X API request.
 * No extra dependency (e.g. `twitter-api-v2`) is used — this is a minimal,
 * self-contained HMAC-SHA1 signer since Twitter/X's media upload and tweet
 * creation endpoints both still require OAuth 1.0a user-context auth for a
 * bot posting as a specific account.
 */
function sanitizeAdminTelegramHtml(value: string): string {
  const escaped = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.replace(/&lt;(\/?b|\/?i|\/?u|\/?s|\/?code)&gt;/gi, (_match, tag: string) => '<' + tag + '>');
}

function buildOAuth1Header(
  method: 'POST' | 'GET' | 'DELETE',
  url: string,
  extraParams: Record<string, string>,
  creds: TwitterOAuthCreds
): string {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: creds.apiKey,
    oauth_nonce: crypto.randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: creds.accessToken,
    oauth_version: '1.0',
  };

  const allParams: Record<string, string> = { ...oauthParams, ...extraParams };
  const paramString = Object.keys(allParams)
    .sort()
    .map((key) => `${oauthPercentEncode(key)}=${oauthPercentEncode(allParams[key])}`)
    .join('&');

  const baseString = [
    method.toUpperCase(),
    oauthPercentEncode(url),
    oauthPercentEncode(paramString),
  ].join('&');

  const signingKey = `${oauthPercentEncode(creds.apiSecret)}&${oauthPercentEncode(creds.accessTokenSecret)}`;
  const signature = crypto.createHmac('sha1', signingKey).update(baseString).digest('base64');

  const headerParams = { ...oauthParams, oauth_signature: signature };
  const headerString = Object.keys(headerParams)
    .sort()
    .map((key) => `${oauthPercentEncode(key)}="${oauthPercentEncode(headerParams[key])}"`)
    .join(', ');

  return `OAuth ${headerString}`;
}

export interface SocialItem {
  id: string;
  withdrawn_at?: string | Date | null;
  item_name?: string | null;
  category_id: string | null;
  verified_category_id?: string | null;
  flaggedForReview?: boolean;
  location_description: string;
  description?: string | null;
  is_sensitive_document: boolean;
  locked_total_fee?: string | number | null;
  photo_url?: string | null;
  /** Separate, server-signed low-resolution blurred preview; never the original. */
  sensitive_preview_photo_url?: string | null;
  found_date?: string | null;
  status?: string;
  // The report's OWN creation timestamp. Passed through to the post formatter
  // so a public post can show when the item was actually reported, in Kenya
  // local time — never the publishing time. Optional because FoundItem's field
  // is optional and a caller may not carry it; when absent the formatter omits
  // the timestamp line rather than substituting the current time.
  created_at?: string | null;
  verified_name?: string | null;
  /** Legacy plaintext fallback for historical rows only. */
  verified_document_number?: string | null;
  verified_document_number_clues?: Record<string, string | null> | null;
  verified_found_area?: string | null;
  // P0: needed so non-sensitive items' public description never falls
  // back to the raw, Agent-unverified Finder description either — see
  // the fail-closed comment on buildSafePublicClues.
  verified_description?: string | null;
  // P0: buildSafePublicClues' fail-closed gate treats a missing/undefined
  // value here the same as any other non-verified status — it throws
  // rather than proceeding — so this stays optional (matching FoundItem's
  // own optional field) rather than forcing every caller to pass it
  // explicitly.
  verification_status?: string;
}

export interface SocialAgent {
  id: string;
  business_name: string;
  location_address: string;
  contact_phone: string;
}

export interface SocialPublicationTemplateData {
  status: 'FOUND' | 'LOST';
  sensitivity: 'sensitive_document' | 'sensitive_item' | 'ordinary_item';
  title: string;
  category: string;
  itemName: string | null;
  description: string | null;
  maskedName: string | null;
  maskedNumber: string | null;
  location: string;
  foundDate: string | null;
  timeReported: string | null;
  heldByAgent: string | null;
  referenceId: string;
  claimUrl: string | null;
}

export interface SocialCategory {
  id: string;
  name_en: string;
  /** Legacy storage field retained for compatibility; public copy remains English-only. */
  name_sw?: string;
  total_fee?: string | number;
  is_sensitive_document: boolean;
  public_clue_style?: string;
}

/**
 * Category label used in customer-facing social posts.
 *
 * Public copy is English-only. The legacy name_sw column remains in storage
 * for compatibility but is not read or serialized by social publication.
 */
export function buildCategoryLabel(category?: SocialCategory, fallback: string = 'Verified item category'): string {
  if (!category) return fallback;
  const englishName = typeof category.name_en === 'string' ? category.name_en.trim() : '';
  return englishName || fallback;
}

/**
 * Utility functions for protecting PII (Personally Identifiable Information)
 * in compliance with Kenya Data Protection Act 2019 (Section 40)
 */
export function maskName(name: string): string {
  if (!name) return '***';
  const parts = name.trim().split(/\s+/);
  return parts.map((part, index) => {
    if (index === 0) {
      if (part.length <= 2) return part;
      return part.slice(0, 2) + '***' + part.slice(-1);
    }
    if (part.length === 0) return '';
    return part[0] + '***';
  }).join(' ');
}

export function maskDocumentNumber(num: string): string {
  if (!num) return '****';
  const clean = num.trim();
  if (clean.length <= 4) return '***' + clean.slice(-1);
  return clean.slice(0, 2) + '****' + clean.slice(-2);
}

/**
 * HTML-escapes a value for Telegram's HTML parse mode ONLY — no URL/phone/
 * email scrubbing (unlike sanitizeSocialText). Use this for admin-
 * controlled values (category names, Agent business name/address) that
 * aren't Finder-supplied free text but should still never be able to
 * break Telegram's HTML parsing or inject markup — e.g. if a category
 * name is ever edited to include a stray `<` character. For genuinely
 * untrusted Finder-controlled text (description, location), use
 * sanitizeSocialText(..., { htmlEscape: true }) instead, which also
 * strips embedded links/phone numbers/emails.
 */
export function escapeTelegramHtml(raw: string | null | undefined): string {
  return (raw || '').toString().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// P0: social-publication retry/reconciliation state machine.
//
// Before this, every post function collapsed to a plain boolean: an
// explicit HTTP rejection from the provider (definitely didn't post —
// safe to retry) and a network-level exception like a timeout, DNS
// failure, or connection reset (we genuinely do NOT know whether the
// provider received and processed the request before the connection
// dropped) both just returned `false`, identically. Retrying a genuine
// 'unknown' automatically risks a duplicate post if the first attempt
// actually landed; never retrying it risks silently losing a real post if
// it didn't. The fix is to tell the two apart and handle them differently:
//
// - 'published'          — provider returned 2xx. Done.
// - 'retryable_failure'   — provider explicitly rejected with a transient-
//                           looking status (429 rate limit, 5xx server
//                           error). Safe to retry automatically with
//                           backoff — the request definitely did NOT
//                           succeed.
// - 'permanent_failure'   — provider explicitly rejected with a status
//                           that won't fix itself on retry (401/403 bad
//                           or revoked credentials, 400/404 bad request/
//                           chat/page). Automatic retry would just repeat
//                           the same failure; needs a human to fix
//                           configuration, not a retry loop.
// - 'unknown'             — the request itself failed before we got a
//                           definitive response (timeout, network error,
//                           aborted connection). Never auto-retried — see
//                           the comment on socialRetrySweep in server.ts —
//                           surfaced for admin manual reconciliation
//                           instead.
export type PublicationOutcome = 'published' | 'retryable_failure' | 'permanent_failure' | 'unknown';

// Classifies an explicit (non-network-error) HTTP failure response from a
// social provider. Only called when we DID get a response — i.e. we know
// for certain the request reached the provider and was rejected, which is
// what makes 'retryable_failure'/'permanent_failure' safe to distinguish
// from 'unknown' here (a definite rejection is never "unknown").
export function classifyHttpFailure(status: number): 'retryable_failure' | 'permanent_failure' {
  if (status === 429 || status >= 500) return 'retryable_failure';
  return 'permanent_failure'; // 400/401/403/404 etc — won't fix itself on retry
}

export const SocialService = {
  /**
   * Emergency-stop check enforced INSIDE the service itself, not just at
   * the calling route. Defense in depth: route.ts already checks this
   * before calling broadcastVerifiedItem/broadcastItemReunited, but that
   * means the guarantee lives only as long as every current and future
   * call site remembers to check first. Enforcing it here too means the
   * pause holds even if a future code path calls SocialService directly.
   * Fails safe: if the setting can't be read at all, treat that the same
   * as "paused" — never publish when uncertain.
   */
  async _isPublishingPaused(): Promise<boolean> {
    try {
      const value = await db.getSetting('social_publishing_paused');
      return value === 'true';
    } catch (err) {
      console.error('[SOCIAL SERVICE] Failed to read publishing-pause setting — failing safe (treating as paused):', err);
      return true;
    }
  },

  /**
   * Edit an already-published post where the provider supports in-place edits.
   * X does not expose a post-edit endpoint; callers must use takedown and a
   * fresh Admin-approved publication instead.
   */
  async editPublishedPost(platform: string, providerPostId: string, text: string): Promise<'success' | 'failed' | 'unknown' | 'unsupported'> {
    try {
      if (platform === 'twitter') return 'unsupported';
      if (platform === 'facebook') {
        const token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN?.trim();
        if (!token || !providerPostId) return 'failed';
        const url = `https://graph.facebook.com/v18.0/${encodeURIComponent(providerPostId)}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, access_token: token }),
        });
        if (!response.ok) return 'failed';
        const data = await response.json().catch(() => ({}));
        return data?.success === false ? 'failed' : 'success';
      }
      if (platform === 'telegram') {
        const token = sanitizeTelegramEnvValue(process.env.TELEGRAM_BOT_TOKEN);
        const separator = providerPostId.lastIndexOf(':');
        const chatId = separator > 0 ? providerPostId.slice(0, separator) : '';
        const messageId = Number(providerPostId.slice(separator + 1));
        if (!token || !chatId || !Number.isInteger(messageId) || messageId <= 0) return 'failed';
        const safeText = sanitizeAdminTelegramHtml(text);
        const call = async (method: 'editMessageCaption' | 'editMessageText', field: 'caption' | 'text') => {
          const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, message_id: messageId, [field]: safeText, parse_mode: 'HTML' }),
          });
          const data = await response.json().catch(() => ({}));
          return { ok: response.ok && data?.ok === true, description: String(data?.description || '').toLowerCase() };
        };
        const caption = await call('editMessageCaption', 'caption');
        if (caption.ok) return 'success';
        if (!caption.description.includes('no caption')) return 'failed';
        const message = await call('editMessageText', 'text');
        return message.ok ? 'success' : 'failed';
      }
      return 'unsupported';
    } catch {
      return 'unknown';
    }
  },

  /**
   * Remove a previously published post from its provider. Provider identifiers
   * are accepted only inside this service and are never returned to the Admin UI.
   */
  async takedownPublishedPost(platform: string, providerPostId: string): Promise<'success' | 'failed' | 'unknown'> {
    try {
      if (!providerPostId) return 'failed';
      if (platform === 'facebook') {
        const token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN?.trim();
        if (!token) return 'failed';
        const url = `https://graph.facebook.com/v18.0/${encodeURIComponent(providerPostId)}?access_token=${encodeURIComponent(token)}`;
        const response = await fetch(url, { method: 'DELETE' });
        return response.ok ? 'success' : 'failed';
      }
      if (platform === 'telegram') {
        const token = sanitizeTelegramEnvValue(process.env.TELEGRAM_BOT_TOKEN);
        const separator = providerPostId.lastIndexOf(':');
        const chatId = separator > 0 ? providerPostId.slice(0, separator) : '';
        const messageId = Number(providerPostId.slice(separator + 1));
        if (!token || !chatId || !Number.isInteger(messageId) || messageId <= 0) return 'failed';
        const response = await fetch(`https://api.telegram.org/bot${token}/deleteMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, message_id: messageId }),
        });
        const data = await response.json().catch(() => ({}));
        return response.ok && data?.ok === true ? 'success' : 'failed';
      }
      if (platform === 'twitter') {
        const apiKey = process.env.TWITTER_API_KEY?.trim();
        const apiSecret = process.env.TWITTER_API_SECRET?.trim();
        const accessToken = process.env.TWITTER_ACCESS_TOKEN?.trim();
        const accessTokenSecret = process.env.TWITTER_ACCESS_TOKEN_SECRET?.trim();
        if (!apiKey || !apiSecret || !accessToken || !accessTokenSecret) return 'failed';
        const url = `https://api.twitter.com/2/tweets/${encodeURIComponent(providerPostId)}`;
        const auth = buildOAuth1Header('DELETE', url, {}, { apiKey, apiSecret, accessToken, accessTokenSecret });
        const response = await fetch(url, { method: 'DELETE', headers: { Authorization: auth } });
        return response.ok ? 'success' : 'failed';
      }
      return 'failed';
    } catch {
      return 'unknown';
    }
  },

  /**
   * Post a verified recovery update to Telegram Channel
   */
  async postToTelegram(item: SocialItem, agent?: SocialAgent, category?: SocialCategory, onProviderPostId?: (id: string) => void, approvedText?: string, approvedSensitive?: boolean, approvedImageMode?: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none', approvedGraphicUrl?: string): Promise<PublicationOutcome> {
    const botToken = sanitizeTelegramEnvValue(process.env.TELEGRAM_BOT_TOKEN);
    const channelId = sanitizeTelegramEnvValue(process.env.TELEGRAM_CHANNEL_ID);

    const isSensitive = resolveSocialSensitivity(item.is_sensitive_document, category?.is_sensitive_document) || approvedSensitive === true;
    const categoryName = buildCategoryLabel(category);


    // P0 FAIL-CLOSED GUARANTEE: called unconditionally, for BOTH sensitive
    // and non-sensitive items — this used to only run inside the
    // isSensitive branch, meaning a non-sensitive item's location AND
    // description were published straight from raw, Agent-unverified
    // Finder fields (item.location_description / item.description) with
    // no verification check and no generalization at all. Throws if the
    // item hasn't actually been Agent-verified — see buildSafePublicClues.
    let clues;
    try {
      clues = buildSafePublicClues(item, category || { public_clue_style: 'generic' });
    } catch (e) {
      console.error('[SOCIAL SERVICE] Refusing to post to Telegram — public recognition fail-closed check failed:', e);
      return 'permanent_failure';
    }

    // D-2B-C SOCIAL REDESIGN — assemble the ONE canonical set of post facts
    // (status, category, masked clues, location label, report timestamp,
    // verified shop name, claim link) and render Telegram from them. The
    // privacy transformations above (buildSafePublicClues) already decided
    // which values are safe; this only formats them. Phone numbers and
    // claimant data are not representable in SocialPostFacts, so they cannot
    // leak. Sensitive photos are handled separately through the blurred copy only.
    const facts = buildPostFacts({
      status: 'FOUND' as SocialPostStatus,
      categoryLabel: categoryName,
      itemName: item.item_name ?? null,
      isSensitive,
      description: clues.description,
      nameClue: clues.nameClue,
      documentNumberClue: clues.documentNumberClue,
      location: clues.location,
      createdAtIso: item.created_at ?? null,
      foundDateIso: item.found_date ?? null,
      shopName: item.status === 'at_agent' || item.status === 'claimed' ? agent?.business_name ?? null : null,
      heldByAgentName: item.status === 'at_agent' || item.status === 'claimed' ? agent?.business_name ?? null : null,
      agentAddress: null,
      itemId: item.id,
    });
    const text = approvedText ?? formatTelegramPost(facts);

    // SAFETY: ordinary verified items may use their clear approved photo.
    // Sensitive documents may use ONLY the separate low-resolution blurred copy;
    // the original full-resolution photo is never sent to a social provider.
    const mediaUrl = approvedGraphicUrl || (approvedImageMode === 'none' ? undefined : approvedImageMode === 'sensitive_blurred_preview' ? (isSensitive ? item.sensitive_preview_photo_url : undefined) : approvedImageMode === 'sensitive_placeholder' ? resolveSensitivePlaceholderUrl(resolvePublicBaseUrl()) : approvedImageMode === 'verified_item_photo' ? (!isSensitive ? item.photo_url : undefined) : isSensitive ? (item.sensitive_preview_photo_url || resolveSensitivePlaceholderUrl(resolvePublicBaseUrl())) : item.photo_url);
    const canShowPhoto = !!mediaUrl;

    if (!botToken || botToken.trim() === '' || !channelId || channelId.trim() === '') {
      // P0: this used to unconditionally `return true` here — meaning a
      // production deploy with missing/misconfigured Telegram credentials
      // would report every post as successfully published, and
      // broadcastVerifiedItem below would write a 'published' row to
      // social_publications for a post that never actually went out. The
      // sandbox-outbox behavior (log the content, return success) is a
      // legitimate dev/preview convenience — same class of exception this
      // codebase already applies consistently elsewhere (storage,
      // payments, DB) — but must never silently happen in production.
      if (process.env.NODE_ENV === 'production') {
        console.error('[SOCIAL SERVICE] FATAL: TELEGRAM_BOT_TOKEN/TELEGRAM_CHANNEL_ID missing in production. Refusing to report a fake success.');
        // Missing config is never going to fix itself on a retry — it
        // needs a human to set the env vars — so this is a permanent, not
        // retryable, failure.
        return 'permanent_failure';
      }
      console.log(`\n=================== [SANDBOX TELEGRAM OUTBOX] ===================`);
      console.log(`Channel ID: ${channelId || '[NOT CONFIGURED]'}`);
      console.log(`Photo attached: ${canShowPhoto ? 'YES' : 'no'}`);
      console.log(`--- Post Content ---`);
      console.log(text.replace(/<[^>]*>/g, '')); // log stripped html for readability
      console.log(`=================================================================\n`);
      return 'published';
    }

    try {
      if (canShowPhoto) {
        // Telegram caption length limit is 1024 characters — truncate defensively
        // and point to the full text via the same claim link already embedded.
        const caption = text.length > 1024 ? text.slice(0, 1000) + '\u2026' : text;

        try {
          // Fetch the image bytes ourselves and upload as multipart binary rather
          // than passing the presigned storage URL directly — this avoids relying
          // on Telegram's own server successfully fetching a URL with a long AWS
          // Signature v4 query string, the same class of risk that broke this on
          // Facebook's side.
          const imageRes = await fetch(mediaUrl!);
          if (!imageRes.ok) {
            throw new Error(`Failed to fetch photo bytes from storage (HTTP ${imageRes.status})`);
          }
          const imageBuffer = await imageRes.arrayBuffer();
          const imageBlob = new Blob([imageBuffer], { type: imageRes.headers.get('content-type') || 'image/jpeg' });

          const form = new FormData();
          form.append('chat_id', channelId);
          form.append('photo', imageBlob, 'item-photo.jpg');
          form.append('caption', caption);
          form.append('parse_mode', 'HTML');

          const url = `https://api.telegram.org/bot${botToken}/sendPhoto`;
          const res = await fetch(url, { method: 'POST', body: form as any });

          if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            console.error('[SOCIAL SERVICE] Telegram sendPhoto API error, falling back to text-only post:', errorData);
            // Fall through to text-only send below rather than losing the post entirely.
          } else {
            const successData = await res.json().catch(() => ({}));
            const messageId = successData?.result?.message_id;
            if (messageId !== undefined && messageId !== null) onProviderPostId?.(`${channelId}:${messageId}`);
            console.log(`[SOCIAL SERVICE] Telegram photo broadcast success for item ${item.id}`);
            return 'published';
          }
        } catch (fetchErr) {
          console.error('[SOCIAL SERVICE] Failed to fetch/upload photo bytes for Telegram, falling back to text-only post:', fetchErr);
          // Fall through to text-only send below.
        }
      }

      const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: channelId,
          text: text,
          parse_mode: 'HTML',
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error('[SOCIAL SERVICE] Telegram API error:', errorData);
        return classifyHttpFailure(res.status);
      }

      const successData = await res.json().catch(() => ({}));
      const messageId = successData?.result?.message_id;
      if (messageId !== undefined && messageId !== null) onProviderPostId?.(`${channelId}:${messageId}`);
      console.log(`[SOCIAL SERVICE] Telegram broadcast success for item ${item.id}`);
      return 'published';
    } catch (e) {
      // A thrown exception here means the request itself never completed
      // — a network error, timeout, or aborted connection — NOT that
      // Telegram explicitly rejected it. We cannot tell whether Telegram
      // received and processed the message before the connection dropped,
      // so this is 'unknown', not 'retryable_failure': blindly retrying an
      // unknown risks a duplicate post if the first attempt actually
      // landed.
      console.error('[SOCIAL SERVICE] Failed to post to Telegram (network/timeout — outcome unknown):', e);
      return 'unknown';
    }
  },

  /**
   * Post a verified recovery update to Facebook Page Feed
   */
  async postToFacebook(item: SocialItem, agent?: SocialAgent, category?: SocialCategory, onProviderPostId?: (id: string) => void, approvedText?: string, approvedSensitive?: boolean, approvedImageMode?: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none', approvedGraphicUrl?: string): Promise<PublicationOutcome> {
    const pageId = process.env.FACEBOOK_PAGE_ID;
    const pageAccessToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;

    const isSensitive = resolveSocialSensitivity(item.is_sensitive_document, category?.is_sensitive_document) || approvedSensitive === true;
    const categoryName = buildCategoryLabel(category);


    // P0 FAIL-CLOSED GUARANTEE: see the matching comment in postToTelegram
    // above — same fix, same reasoning. Called unconditionally for both
    // sensitive and non-sensitive items.
    let clues;
    try {
      clues = buildSafePublicClues(item, category || { public_clue_style: 'generic' });
    } catch (e) {
      console.error('[SOCIAL SERVICE] Refusing to post to Facebook — public recognition fail-closed check failed:', e);
      return 'permanent_failure';
    }

    // D-2B-C SOCIAL REDESIGN — same ONE canonical facts object as Telegram,
    // rendered by the Facebook formatter. This is the fuller of the two
    // renderings (a longer description and a stronger heading), but it is
    // built from the identical privacy-transformed facts, so Facebook and
    // Telegram can never diverge on what is published or on the privacy rules.
    const facts = buildPostFacts({
      status: 'FOUND' as SocialPostStatus,
      categoryLabel: categoryName,
      itemName: item.item_name ?? null,
      isSensitive,
      description: clues.description,
      nameClue: clues.nameClue,
      documentNumberClue: clues.documentNumberClue,
      location: clues.location,
      createdAtIso: item.created_at ?? null,
      foundDateIso: item.found_date ?? null,
      shopName: item.status === 'at_agent' || item.status === 'claimed' ? agent?.business_name ?? null : null,
      heldByAgentName: item.status === 'at_agent' || item.status === 'claimed' ? agent?.business_name ?? null : null,
      agentAddress: null,
      itemId: item.id,
    });
    const text = approvedText ?? formatFacebookPost(facts);

    // SAFETY: ordinary verified items may use their clear approved photo.
    // Sensitive documents may use only the separate low-resolution blurred copy.
    const mediaUrl = approvedGraphicUrl || (approvedImageMode === 'none' ? undefined : approvedImageMode === 'sensitive_blurred_preview' ? (isSensitive ? item.sensitive_preview_photo_url : undefined) : approvedImageMode === 'sensitive_placeholder' ? resolveSensitivePlaceholderUrl(resolvePublicBaseUrl()) : approvedImageMode === 'verified_item_photo' ? (!isSensitive ? item.photo_url : undefined) : isSensitive ? (item.sensitive_preview_photo_url || resolveSensitivePlaceholderUrl(resolvePublicBaseUrl())) : item.photo_url);
    const canShowPhoto = !!mediaUrl;

    if (!pageId || pageId.trim() === '' || !pageAccessToken || pageAccessToken.trim() === '') {
      // P0: see the matching comment in postToTelegram above — same fix,
      // same reasoning.
      if (process.env.NODE_ENV === 'production') {
        console.error('[SOCIAL SERVICE] FATAL: FACEBOOK_PAGE_ID/FACEBOOK_PAGE_ACCESS_TOKEN missing in production. Refusing to report a fake success.');
        return 'permanent_failure';
      }
      console.log(`\n=================== [SANDBOX FACEBOOK OUTBOX] ===================`);
      console.log(`Page ID: ${pageId || '[NOT CONFIGURED]'}`);
      console.log(`Photo attached: ${canShowPhoto ? 'YES' : 'no'}`);
      console.log(`--- Post Content ---`);
      console.log(text);
      console.log(`=================================================================\n`);
      return 'published';
    }

    try {
      if (canShowPhoto) {
        // IMPORTANT: do NOT pass a presigned storage URL directly in the `url` field.
        // Facebook's server-side scraper frequently fails to fetch presigned URLs
        // that carry long AWS Signature v4 query strings (STORAGE bucket presigned
        // URLs), returning a cryptic "Please reduce the amount of data you're
        // asking for, then retry your request" (error code 1). Fetching the image
        // bytes ourselves and uploading as binary multipart data avoids Facebook's
        // scraper touching the signed URL entirely, and is the more reliable method
        // recommended for server-side integrations regardless.
        try {
          const imageRes = await fetch(mediaUrl!);
          if (!imageRes.ok) {
            throw new Error(`Failed to fetch photo bytes from storage (HTTP ${imageRes.status})`);
          }
          const imageBuffer = await imageRes.arrayBuffer();
          const imageBlob = new Blob([imageBuffer], { type: imageRes.headers.get('content-type') || 'image/jpeg' });

          const form = new FormData();
          form.append('source', imageBlob, 'item-photo.jpg');
          form.append('caption', text);
          form.append('access_token', pageAccessToken);

          const url = `https://graph.facebook.com/v18.0/${pageId}/photos`;
          const res = await fetch(url, { method: 'POST', body: form as any });

          if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            console.error('[SOCIAL SERVICE] Facebook photo post error, falling back to text-only post:', errorData);
            // Fall through to text-only feed post below rather than losing the post entirely.
          } else {
            const successData = await res.json().catch(() => ({}));
            const postId = successData?.post_id || successData?.id;
            if (postId) onProviderPostId?.(String(postId));
            console.log(`[SOCIAL SERVICE] Facebook photo post success for item ${item.id}`);
            return 'published';
          }
        } catch (fetchErr) {
          console.error('[SOCIAL SERVICE] Failed to fetch/upload photo bytes for Facebook, falling back to text-only post:', fetchErr);
          // Fall through to text-only feed post below.
        }
      }

      const url = `https://graph.facebook.com/v18.0/${pageId}/feed`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: text,
          access_token: pageAccessToken,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error('[SOCIAL SERVICE] Facebook Graph API error:', errorData);
        return classifyHttpFailure(res.status);
      }

      const successData = await res.json().catch(() => ({}));
      const postId = successData?.id || successData?.post_id;
      if (postId) onProviderPostId?.(String(postId));
      console.log(`[SOCIAL SERVICE] Facebook feed post success for item ${item.id}`);
      return 'published';
    } catch (e) {
      // See the matching comment in postToTelegram's catch block above —
      // a thrown exception here means we don't know if Facebook actually
      // received the post before the connection failed.
      console.error('[SOCIAL SERVICE] Failed to post to Facebook (network/timeout — outcome unknown):', e);
      return 'unknown';
    }
  },

  /**
   * Post a verified recovery update to Twitter/X
   */
  async postToTwitter(item: SocialItem, agent?: SocialAgent, category?: SocialCategory, onProviderPostId?: (id: string) => void, approvedText?: string, approvedSensitive?: boolean, approvedImageMode?: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none', approvedGraphicUrl?: string): Promise<PublicationOutcome> {
    const apiKey = process.env.TWITTER_API_KEY?.trim();
    const apiSecret = process.env.TWITTER_API_SECRET?.trim();
    const accessToken = process.env.TWITTER_ACCESS_TOKEN?.trim();
    const accessTokenSecret = process.env.TWITTER_ACCESS_TOKEN_SECRET?.trim();

    const isSensitive = resolveSocialSensitivity(item.is_sensitive_document, category?.is_sensitive_document) || approvedSensitive === true;
    const categoryName = category?.name_en || 'Verified item category';

    // X uses the same privacy-transformed facts as Facebook and Telegram, with
    // a compact formatter that preserves the secure claim link within 280 chars.
    let clues;
    try {
      clues = buildSafePublicClues(item, category || { public_clue_style: 'generic' });
    } catch (e) {
      console.error('[SOCIAL SERVICE] Refusing to post to Twitter/X — public recognition fail-closed check failed:', e);
      return 'permanent_failure';
    }
    const facts = buildPostFacts({
      status: 'FOUND' as SocialPostStatus,
      categoryLabel: categoryName,
      itemName: item.item_name ?? null,
      isSensitive,
      description: clues.description,
      nameClue: clues.nameClue,
      documentNumberClue: clues.documentNumberClue,
      location: clues.location,
      createdAtIso: item.created_at ?? null,
      foundDateIso: item.found_date ?? null,
      shopName: item.status === 'at_agent' || item.status === 'claimed' ? agent?.business_name ?? null : null,
      heldByAgentName: item.status === 'at_agent' || item.status === 'claimed' ? agent?.business_name ?? null : null,
      agentAddress: null,
      itemId: item.id,
    });
    const text = approvedText ?? formatTwitterPost(facts);

    // SAFETY: same deliberate redundant check as Telegram/Facebook — sensitive
    // items can use only the low-resolution blurred preview, never the original.
    const mediaUrl = approvedGraphicUrl || (approvedImageMode === 'none' ? undefined : approvedImageMode === 'sensitive_blurred_preview' ? (isSensitive ? item.sensitive_preview_photo_url : undefined) : approvedImageMode === 'sensitive_placeholder' ? resolveSensitivePlaceholderUrl(resolvePublicBaseUrl()) : approvedImageMode === 'verified_item_photo' ? (!isSensitive ? item.photo_url : undefined) : isSensitive ? (item.sensitive_preview_photo_url || resolveSensitivePlaceholderUrl(resolvePublicBaseUrl())) : item.photo_url);
    const canShowPhoto = !!mediaUrl;

    if (!apiKey || !apiSecret || !accessToken || !accessTokenSecret) {
      // P0: see the matching comment in postToTelegram above — same fix,
      // same reasoning.
      if (process.env.NODE_ENV === 'production') {
        console.error('[SOCIAL SERVICE] FATAL: TWITTER_API_KEY/TWITTER_API_SECRET/TWITTER_ACCESS_TOKEN/TWITTER_ACCESS_TOKEN_SECRET missing in production. Refusing to report a fake success.');
        return 'permanent_failure';
      }
      console.log(`\n=================== [SANDBOX TWITTER/X OUTBOX] ===================`);
      console.log(`Photo attached: ${canShowPhoto ? 'YES' : 'no'}`);
      console.log(`--- Post Content ---`);
      console.log(text);
      console.log(`====================================================================\n`);
      return 'published';
    }

    const oauthCreds = { apiKey, apiSecret, accessToken, accessTokenSecret };

    try {
      let mediaId: string | undefined;

      if (canShowPhoto) {
        try {
          const imageRes = await fetch(mediaUrl!);
          if (!imageRes.ok) {
            throw new Error(`Failed to fetch photo bytes from storage (HTTP ${imageRes.status})`);
          }
          const imageBuffer = Buffer.from(await imageRes.arrayBuffer());

          // Twitter/X media upload (v1.1) still requires OAuth 1.0a and expects
          // the image as base64-encoded form data for simple (non-chunked) uploads.
          const uploadUrl = 'https://upload.twitter.com/1.1/media/upload.json';
          const authHeader = buildOAuth1Header('POST', uploadUrl, {}, oauthCreds);
          const form = new URLSearchParams();
          form.append('media_data', imageBuffer.toString('base64'));

          const uploadRes = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
              Authorization: authHeader,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: form.toString(),
          });

          if (!uploadRes.ok) {
            const errorData = await uploadRes.json().catch(() => ({}));
            console.error('[SOCIAL SERVICE] Twitter/X media upload error, falling back to text-only post:', errorData);
          } else {
            const uploadData = await uploadRes.json();
            mediaId = uploadData.media_id_string;
          }
        } catch (fetchErr) {
          console.error('[SOCIAL SERVICE] Failed to fetch/upload photo bytes for Twitter/X, falling back to text-only post:', fetchErr);
        }
      }

      // Create the tweet via API v2, still authenticated with OAuth 1.0a user
      // context (supported by v2's tweet-creation endpoint alongside OAuth2).
      const tweetUrl = 'https://api.twitter.com/2/tweets';
      const authHeader = buildOAuth1Header('POST', tweetUrl, {}, oauthCreds);
      const body: any = { text };
      if (mediaId) {
        body.media = { media_ids: [mediaId] };
      }

      const res = await fetch(tweetUrl, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error('[SOCIAL SERVICE] Twitter/X API error:', errorData);
        return classifyHttpFailure(res.status);
      }

      const successData = await res.json().catch(() => ({}));
      const postId = successData?.data?.id;
      if (postId) onProviderPostId?.(String(postId));
      console.log(`[SOCIAL SERVICE] Twitter/X post success for item ${item.id}`);
      return 'published';
    } catch (e) {
      // See the matching comment in postToTelegram's catch block above.
      console.error('[SOCIAL SERVICE] Failed to post to Twitter/X (network/timeout — outcome unknown):', e);
      return 'unknown';
    }
  },

  /**
   * Broadcast verified recovery message to all configured social platforms
   */
  /**
   * Wraps a single platform post attempt with the durable idempotency
   * claim described on social_publications (schema.ts). Returns true only
   * if this call actually attempted the post AND it succeeded; returns
   * false both when the post genuinely failed and when it was skipped
   * because a slot was already claimed (already published, already
   * failed, or a concurrent attempt is in flight) — the caller doesn't
   * need to distinguish those cases for logging purposes, since either
   * way no further action is needed here.
   */
  async _runIdempotentPost(itemId: string, platform: string, publicationType: string, post: (captureProviderPostId: (id: string) => void) => Promise<PublicationOutcome>): Promise<PublicationOutcome> {
    const claimed = await db.claimSocialPublicationSlot(itemId, platform, publicationType);
    if (!claimed) {
      console.log(`[SOCIAL SERVICE] Skipping ${platform} ${publicationType} for item ${itemId} — already claimed/published (idempotency guard).`);
      return 'permanent_failure';
    }
    try {
      let providerPostId: string | null = null;
      const outcome = await post((id) => { providerPostId = id; });
      await db.recordSocialPublicationResult(itemId, platform, publicationType, { status: outcome, providerPostId });
      return outcome;
    } catch (err: any) {
      // A post() implementation throwing directly (rather than returning
      // 'unknown'/'retryable_failure'/'permanent_failure' itself) is a bug
      // in that implementation, not a known network-vs-provider outcome —
      // but since we genuinely can't classify it here, treat it the same
      // as a network-level failure: 'unknown', never silently 'published'.
      await db.recordSocialPublicationResult(itemId, platform, publicationType, { status: 'unknown', lastError: String(err?.message || err) });
      return 'unknown';
    }
  },

  async _runOrRetryPost(
    itemId: string,
    platform: string,
    publicationType: string,
    post: (captureProviderPostId: (id: string) => void) => Promise<PublicationOutcome>,
    retryExisting = false,
  ): Promise<PublicationOutcome> {
    if (!retryExisting) return this._runIdempotentPost(itemId, platform, publicationType, post);
    try {
      let providerPostId: string | null = null;
      const outcome = await post((id) => { providerPostId = id; });
      await db.recordSocialPublicationResult(itemId, platform, publicationType, { status: outcome, providerPostId });
      return outcome;
    } catch (err: any) {
      await db.recordSocialPublicationResult(itemId, platform, publicationType, {
        status: 'unknown',
        lastError: String(err?.message || err),
      });
      return 'unknown';
    }
  },

  // Re-attempts an existing found/reunited publication row without claiming
  // a second idempotency slot. The original row is the durable identity for
  // (item, platform, publication type); retry writes its outcome to that row.
  // Unknown outcomes remain manual-only because the provider may already have
  // accepted the original request. The reunited flow reuses its original
  // formatter and transport closures via _runOrRetryPost.
  async retryFoundNoticePost(itemId: string, platform: string, approvedPreview?: { text: string; sensitive: boolean; imageMode: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none'; photoHash: string | null; graphicPhotoUrl: string | null }): Promise<PublicationOutcome> {
    if (platform !== 'telegram' && platform !== 'facebook' && platform !== 'twitter') {
      return 'permanent_failure';
    }
    if (await this._isPublishingPaused()) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', { status: 'retryable_failure', lastError: 'Social publishing is paused; retry deferred.' });
      return 'retryable_failure';
    }
    const item = await db.getItem(itemId);
    if (!item) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', { status: 'permanent_failure', lastError: 'Item no longer exists.' });
      return 'permanent_failure';
    }
    if (item.withdrawn_at) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', { status: 'permanent_failure', lastError: 'The item listing was withdrawn by an administrator; publication is blocked.' });
      return 'permanent_failure';
    }
    if (item.status !== 'at_agent' || item.flaggedForReview) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', {
        status: 'retryable_failure',
        lastError: 'Item is not yet released from Admin review in Agent custody; retry deferred.',
      });
      return 'retryable_failure';
    }
    if (!item.verification_status || item.verification_status === 'pending') {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', {
        status: 'retryable_failure',
        lastError: 'Agent physical verification is still pending; retry deferred.',
      });
      return 'retryable_failure';
    }
    if (item.verification_status === 'rejected') {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', {
        status: 'permanent_failure',
        lastError: 'Agent rejected the item; publication is not permitted.',
      });
      return 'permanent_failure';
    }
    const agent = item.assigned_agent_id ? await db.getAgent(item.assigned_agent_id) : undefined;
    if (!item.verified_category_id || !Number.isFinite(Number(item.locked_total_fee)) || Number(item.locked_total_fee) <= 0) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', { status: 'retryable_failure', lastError: 'Item is missing its Agent-verified category or positive locked Admin recovery price; retry deferred until configured.' });
      return 'retryable_failure';
    }
    const verifiedCategoryId = item.verified_category_id;
    const category = await db.getCategory(verifiedCategoryId);
    if (!category || category.id !== verifiedCategoryId) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', { status: 'retryable_failure', lastError: 'Agent-verified category is unavailable; retry deferred until restored.' });
      return 'retryable_failure';
    }
    const currentSensitive = resolveSocialSensitivity(item.is_sensitive_document, category.is_sensitive_document);
    if (approvedPreview && currentSensitive && !approvedPreview.sensitive) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', {
        status: 'permanent_failure',
        lastError: 'The item became sensitive after the Admin preview. Generate and review a fresh preview before publication.',
      });
      return 'permanent_failure';
    }

    const currentPhotoHash = approvedPreview?.imageMode === 'sensitive_blurred_preview'
      ? (item.sensitive_preview_photo_url ? crypto.createHash('sha256').update(String(item.sensitive_preview_photo_url).split('?')[0]).digest('hex') : null)
      : (!currentSensitive && item.photo_url ? crypto.createHash('sha256').update(String(item.photo_url).split('?')[0]).digest('hex') : null);
    if (approvedPreview && (approvedPreview.imageMode === 'verified_item_photo' || approvedPreview.imageMode === 'sensitive_blurred_preview') && currentPhotoHash !== approvedPreview.photoHash) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', {
        status: 'permanent_failure',
        lastError: 'The item photo changed after the Admin preview. Generate and review a fresh preview before publication.',
      });
      return 'permanent_failure';
    }
    if (!approvedPreview?.graphicPhotoUrl) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', { status: 'permanent_failure', lastError: 'The Admin-approved branded social graphic is missing; regenerate the preview and approve it again.' });
      return 'permanent_failure';
    }
    const approvedGraphicUrl = await getSignedPhotoUrl(approvedPreview.graphicPhotoUrl);
    if (!approvedGraphicUrl) {
      await db.recordSocialPublicationResult(itemId, platform, 'found_notice', { status: 'permanent_failure', lastError: 'The Admin-approved social graphic could not be resolved for provider upload.' });
      return 'permanent_failure';
    }
    let outcome: PublicationOutcome;
    let providerPostId: string | null = null;
    const captureProviderPostId = (id: string) => { providerPostId = id; };
    if (platform === 'telegram') {
      outcome = await this.postToTelegram(item, agent ?? undefined, category ?? undefined, captureProviderPostId, approvedPreview?.text, approvedPreview?.sensitive, approvedPreview?.imageMode, approvedGraphicUrl);
    } else if (platform === 'facebook') {
      outcome = await this.postToFacebook(item, agent ?? undefined, category ?? undefined, captureProviderPostId, approvedPreview?.text, approvedPreview?.sensitive, approvedPreview?.imageMode, approvedGraphicUrl);
    } else {
      outcome = await this.postToTwitter(item, agent ?? undefined, category ?? undefined, captureProviderPostId, approvedPreview?.text, approvedPreview?.sensitive, approvedPreview?.imageMode, approvedGraphicUrl);
    }

    await db.recordSocialPublicationResult(itemId, platform, 'found_notice', { status: outcome, providerPostId });
    return outcome;
  },

  async retryReunitedNoticePost(itemId: string, platform: string, approvedPreview?: { text: string; sensitive: boolean; imageMode: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none'; photoHash: string | null; graphicPhotoUrl: string | null }): Promise<PublicationOutcome> {
    if (platform !== 'telegram' && platform !== 'facebook' && platform !== 'twitter') {
      return 'permanent_failure';
    }
    if (await this._isPublishingPaused()) {
      await db.recordSocialPublicationResult(itemId, platform, 'reunited_notice', { status: 'retryable_failure', lastError: 'Social publishing is paused; retry deferred.' });
      return 'retryable_failure';
    }
    const item = await db.getItem(itemId);
    if (!item) {
      await db.recordSocialPublicationResult(itemId, platform, 'reunited_notice', {
        status: 'permanent_failure',
        lastError: 'Item no longer exists.',
      });
      return 'permanent_failure';
    }
    if (!approvedPreview?.graphicPhotoUrl) {
      await db.recordSocialPublicationResult(itemId, platform, 'reunited_notice', { status: 'permanent_failure', lastError: 'The Admin-approved branded social graphic is missing; regenerate the preview and approve it again.' });
      return 'permanent_failure';
    }
    const approvedGraphicUrl = await getSignedPhotoUrl(approvedPreview.graphicPhotoUrl);
    if (!approvedGraphicUrl) {
      await db.recordSocialPublicationResult(itemId, platform, 'reunited_notice', { status: 'permanent_failure', lastError: 'The Admin-approved social graphic could not be resolved for provider upload.' });
      return 'permanent_failure';
    }
    const categoryId = item.verified_category_id || item.category_id;
    const category = categoryId ? await db.getCategory(categoryId) : undefined;
    const currentSensitive = resolveSocialSensitivity(item.is_sensitive_document, category?.is_sensitive_document);
    if (approvedPreview && currentSensitive && !approvedPreview.sensitive) {
      await db.recordSocialPublicationResult(itemId, platform, 'reunited_notice', {
        status: 'permanent_failure',
        lastError: 'The item became sensitive after the Admin preview. Generate and review a fresh preview before publication.',
      });
      return 'permanent_failure';
    }
    const outcome = await this.broadcastItemReunited(item, category ?? undefined, true, platform, { ...approvedPreview, graphicPhotoUrl: approvedGraphicUrl });
    if (!outcome) {
      await db.recordSocialPublicationResult(itemId, platform, 'reunited_notice', { status: 'retryable_failure', lastError: 'Social publishing was paused before the provider request.' });
      return 'retryable_failure';
    }
    return outcome;
  },

  async getPublicationPreview(itemId: string, platform: string, publicationType: string): Promise<{ text: string; sensitive: boolean; imageMode: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none'; hash: string; photoHash: string | null; imageUrl: string | null; template: SocialPublicationTemplateData | null } | null> {
    if (!['telegram', 'facebook', 'twitter'].includes(platform)) return null;
    if (!['found_notice', 'reunited_notice'].includes(publicationType)) return null;
    const item = await db.getItem(itemId);
    if (!item) return null;
    const categoryId = item.verified_category_id || item.category_id;
    const category = categoryId ? await db.getCategory(categoryId) : undefined;
    const agent = item.assigned_agent_id ? await db.getAgent(item.assigned_agent_id) : undefined;
    const sensitive = resolveSocialSensitivity(item.is_sensitive_document, category?.is_sensitive_document);

    if (publicationType === 'reunited_notice') {
      const categoryName = buildCategoryLabel(category, 'Item');
      const safeItemName = !sensitive && item.item_name?.trim() ? sanitizeSocialText(item.item_name) : null;
      const itemLabel = safeItemName ? `${safeItemName} (${categoryName})` : categoryName;
      const safeLocation = sanitizeSocialText(item.verified_found_area || 'the reported area');
      const text = `RETURN4ME | NOTICE CLOSED\\n\\n` +
        `The ${itemLabel} previously reported found near ${safeLocation} has been verified and returned to its rightful owner.\\n\\n` +
        `This listing is now closed and no longer available for claim.`;
      const imageMode = 'none' as const;
      const photoHash = null;
      const hash = crypto.createHash('sha256').update(JSON.stringify({ text, sensitive, imageMode, photoHash })).digest('hex');
      const isSensitiveDocument = sensitive && /\b(?:document|national id|passport|certificate|licen[cs]e|logbook|credit card|debit card|bank card|student id)\b/i.test(categoryName);
      const template: SocialPublicationTemplateData = {
        status: 'FOUND',
        sensitivity: isSensitiveDocument ? 'sensitive_document' : sensitive ? 'sensitive_item' : 'ordinary_item',
        title: 'ITEM REUNITED WITH ITS OWNER',
        category: categoryName,
        itemName: safeItemName,
        description: 'This item has been verified and returned to its rightful owner.',
        maskedName: null,
        maskedNumber: null,
        location: safeLocation,
        foundDate: formatFoundDateKenya(item.found_date ?? null),
        timeReported: formatReportTimeKenya(item.created_at ?? null),
        heldByAgent: null,
        referenceId: item.id,
        claimUrl: null,
      };
      return { text, sensitive, imageMode, hash, photoHash, imageUrl: null, template };
    }

    let clues;
    try {
      clues = buildSafePublicClues(item, category || { public_clue_style: 'generic' });
    } catch {
      return null;
    }
    const categoryName = buildCategoryLabel(category);
    const facts = buildPostFacts({
      status: 'FOUND' as SocialPostStatus,
      categoryLabel: categoryName,
      itemName: item.item_name ?? null,
      isSensitive: sensitive,
      description: clues.description,
      nameClue: clues.nameClue,
      documentNumberClue: clues.documentNumberClue,
      location: clues.location,
      createdAtIso: item.created_at ?? null,
      foundDateIso: item.found_date ?? null,
      shopName: item.status === 'at_agent' || item.status === 'claimed' ? agent?.business_name ?? null : null,
      heldByAgentName: item.status === 'at_agent' || item.status === 'claimed' ? agent?.business_name ?? null : null,
      agentAddress: null,
      itemId: item.id,
    });
    const text = platform === 'telegram'
      ? formatTelegramPost(facts)
      : platform === 'facebook'
        ? formatFacebookPost(facts)
        : formatTwitterPost(facts);
    const imageMode = sensitive
      ? (item.sensitive_preview_photo_url ? 'sensitive_blurred_preview' as const : 'sensitive_placeholder' as const)
      : item.photo_url ? 'verified_item_photo' as const : 'none' as const;
    const imageUrl = imageMode === 'sensitive_blurred_preview'
      ? item.sensitive_preview_photo_url ?? null
      : imageMode === 'verified_item_photo' ? item.photo_url ?? null : null;
    const photoHash = imageUrl ? crypto.createHash('sha256').update(String(imageUrl).split('?')[0]).digest('hex') : null;
    const hash = crypto.createHash('sha256').update(JSON.stringify({ text, sensitive, imageMode, photoHash })).digest('hex');
    const isSensitiveDocument = sensitive && /\b(?:document|national id|passport|certificate|licen[cs]e|logbook|credit card|debit card|bank card|student id)\b/i.test(categoryName);
    const template: SocialPublicationTemplateData = {
      status: 'FOUND',
      sensitivity: isSensitiveDocument ? 'sensitive_document' : sensitive ? 'sensitive_item' : 'ordinary_item',
      title: isSensitiveDocument ? 'IMPORTANT DOCUMENT FOUND' : sensitive ? 'A PERSONAL ITEM HAS BEEN FOUND' : 'ITEM FOUND',
      category: facts.categoryLabel,
      itemName: facts.itemName,
      description: facts.description,
      maskedName: facts.nameClue,
      maskedNumber: facts.documentNumberClue,
      location: facts.location,
      foundDate: facts.foundDate,
      timeReported: facts.timeReported,
      heldByAgent: facts.heldByAgent,
      referenceId: facts.referenceId,
      claimUrl: facts.claimUrl,
    };
    return { text, sensitive, imageMode, hash, photoHash, imageUrl, template };
  },

  async retryPublication(itemId: string, platform: string, publicationType: string, approvedPreview?: { text: string; sensitive: boolean; imageMode: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none'; photoHash: string | null; graphicPhotoUrl: string | null }): Promise<PublicationOutcome> {
    if (publicationType === 'found_notice') return this.retryFoundNoticePost(itemId, platform, approvedPreview);
    if (publicationType === 'reunited_notice') return this.retryReunitedNoticePost(itemId, platform, approvedPreview);
    return 'permanent_failure';
  },

  async broadcastVerifiedItem(item: SocialItem, agent?: SocialAgent, category?: SocialCategory): Promise<void> {
    if (item.withdrawn_at) {
      console.log(`[SOCIAL SERVICE] Refusing to publish withdrawn found item ${item.id}.`);
      return;
    }
    // CRITICAL RULE: public clues (identity clues for sensitive items;
    // description/location clues for all items) must be built from
    // Agent-VERIFIED data, never straight from an unverified Finder
    // submission. confirm-dropoff (server.ts) already requires
    // verification_status !== 'pending' before an item can even reach
    // 'at_agent' (the status that triggers this broadcast) — this is a
    // second, defensive check at the point publication actually happens,
    // so a future code path that calls broadcastVerifiedItem some other
    // way can't accidentally publish an unverified item. Applies to ALL
    // items now, not just sensitive ones — buildSafePublicClues (called
    // unconditionally inside each postTo* function below) enforces this
    // as the real, authoritative gate; this is an early exit so an
    // already-known-doomed broadcast doesn't even attempt three
    // concurrent provider calls first.
    if (!item.verification_status || item.verification_status === 'pending' || item.verification_status === 'rejected') {
      console.error(`[SOCIAL SERVICE] Refusing to broadcast item ${item.id} — verification_status is '${item.verification_status || 'pending'}', not yet Agent-verified. This should be unreachable given confirm-dropoff's own guard; treating as a bug and failing safe.`);
      return;
    }

    if (!item.verified_category_id || !category || category.id !== item.verified_category_id) {
      console.error(`[SOCIAL SERVICE] Refusing to publish item ${item.id} — Agent-verified category is unavailable or mismatched.`);
      return;
    }
    if (!Number.isFinite(Number(item.locked_total_fee)) || Number(item.locked_total_fee) <= 0) {
      console.error(`[SOCIAL SERVICE] Refusing to publish item ${item.id} — verified category or Admin-configured recovery price is missing.`);
      return;
    }
    if (item.flaggedForReview) {
      console.log(`[SOCIAL SERVICE] Skipping item ${item.id} — additional Admin review is required.`);
      return;
    }
    // NEW-PUBLICATION APPROVAL GATE: Agent verification makes the item
    // eligible for review, never permission to contact a provider. Claim one
    // durable approval row per platform. This code path deliberately contains
    // no provider transport call; only the Admin approval route may send.
    const platforms = ['telegram', 'facebook', 'twitter'];
    const queued = await Promise.all(platforms.map(platform =>
      db.claimSocialPublicationSlot(item.id, platform, 'found_notice')
    ));
    console.log(`[SOCIAL SERVICE] Queued item ${item.id} for Admin approval on ${queued.filter(Boolean).length}/3 platforms. No provider requests were made.`);
    return;
  },

  /**
   * Post a short follow-up notice once an item has been collected by its verified
   * owner, closing out the original listing publicly. Deliberately minimal — no
   * owner details (name, phone, photo) are ever included here, regardless of
   * whether the original item was sensitive or not, since this notice concerns
   * the person who claimed it, not the item itself.
   */
  /**
   * Remove any still-live found notices when an Admin withdraws a listing or
   * when the item has been handed to its verified claimant. This is a cleanup
   * action, not a new publication; all provider IDs remain server-side.
   */
  async takedownItemPublications(itemId: string, reason: string, actor = 'system'): Promise<{ total: number; takenDown: number; unknown: number; failed: number }> {
    const publications = await db.getLiveSocialPublicationsForItem(itemId, 'found_notice');
    let takenDown = 0;
    let unknown = 0;
    let failed = 0;
    for (const publication of publications) {
      const outcome = await this.takedownPublishedPost(publication.platform, publication.provider_post_id);
      if (outcome === 'success') {
        if (await db.recordSocialPublicationTakedown(publication.id, 'taken_down')) takenDown += 1;
        else unknown += 1;
      } else if (outcome === 'unknown') {
        await db.recordSocialPublicationTakedown(publication.id, 'takedown_unknown');
        unknown += 1;
      } else {
        failed += 1;
      }
    }
    if (publications.length) {
      await db.logAudit(actor, 'SOCIAL_PUBLICATIONS_AUTO_TAKEDOWN', `Found notices for item ${itemId}: ${takenDown} removed, ${unknown} uncertain, ${failed} not confirmed. Reason: ${reason}.`);
    }
    return { total: publications.length, takenDown, unknown, failed };
  },

  async broadcastItemReunited(item: SocialItem, category?: SocialCategory, retryExisting = false, onlyPlatform?: string, approvedPreview?: { text: string; sensitive: boolean; imageMode: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none'; photoHash: string | null; graphicPhotoUrl: string | null }): Promise<PublicationOutcome | void> {
    await this.takedownItemPublications(item.id, 'The found item was handed over to its verified claimant.', 'system');
    // The initial close-out notice is also a new social post and therefore
    // follows the same per-platform Admin approval gate. retryExisting is
    // reserved for an already-approved publication/reconciliation path.
    if (!retryExisting) {
      const platforms = onlyPlatform ? [onlyPlatform] : ['telegram', 'facebook', 'twitter'];
      const queued = await Promise.all(platforms.map(platform =>
        db.claimSocialPublicationSlot(item.id, platform, 'reunited_notice')
      ));
      console.log(`[SOCIAL SERVICE] Queued reunited notice for item ${item.id} for Admin approval on ${queued.filter(Boolean).length}/${platforms.length} platforms. No provider requests were made.`);
      return;
    }
    if (await this._isPublishingPaused()) {
      // Keep the closure notice visible in the same Admin retry monitor.
      // Retry invocations are handled by retryReunitedNoticePost's pause
      // guard; this branch is for the initial publication event.
      const pauseReason = 'Social publishing is paused; retry deferred.';
      await Promise.all(['telegram', 'facebook', 'twitter'].map(async platform => {
        const claimed = await db.claimSocialPublicationSlot(item.id, platform, 'reunited_notice');
        if (claimed) {
          await db.recordSocialPublicationResult(item.id, platform, 'reunited_notice', {
            status: 'retryable_failure',
            lastError: pauseReason,
          });
        }
      }));
      console.log(`[SOCIAL SERVICE] Publishing is paused — deferred reunited notice for item ${item.id} into the retry monitor.`);
      return;
    }
    const categoryName = buildCategoryLabel(category, 'Item');
    const isSensitive = resolveSocialSensitivity(item.is_sensitive_document, category?.is_sensitive_document) || approvedPreview?.sensitive === true;
    const safeItemName = !isSensitive && item.item_name?.trim() ? sanitizeSocialText(item.item_name) : null;
    const itemLabel = safeItemName ? `${safeItemName} (${categoryName})` : categoryName;
    const safeLocation = sanitizeSocialText(item.verified_found_area || 'the reported area');
    const text = approvedPreview?.text ?? (`RETURN4ME | NOTICE CLOSED\\n\\n` +
      `The ${itemLabel} previously reported found near ${safeLocation} has been verified and returned to its rightful owner.\\n\\n` +
      `This listing is now closed and no longer available for claim.`);

    const botToken = sanitizeTelegramEnvValue(process.env.TELEGRAM_BOT_TOKEN);
    const channelId = sanitizeTelegramEnvValue(process.env.TELEGRAM_CHANNEL_ID);
    const pageId = process.env.FACEBOOK_PAGE_ID;
    const pageAccessToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
    const twApiKey = process.env.TWITTER_API_KEY?.trim();
    const twApiSecret = process.env.TWITTER_API_SECRET?.trim();
    const twAccessToken = process.env.TWITTER_ACCESS_TOKEN?.trim();
    const twAccessTokenSecret = process.env.TWITTER_ACCESS_TOKEN_SECRET?.trim();

    const tgPromise = onlyPlatform && onlyPlatform !== 'telegram' ? Promise.resolve('published' as PublicationOutcome) : this._runOrRetryPost(item.id, 'telegram', 'reunited_notice', async (captureProviderPostId) => {
      if (!botToken || !channelId) {
        // P0: see the matching comment in postToTelegram above.
        if (process.env.NODE_ENV === 'production') {
          console.error('[SOCIAL SERVICE] FATAL: TELEGRAM_BOT_TOKEN/TELEGRAM_CHANNEL_ID missing in production. Refusing to report a fake success (reunited notice).');
          return 'permanent_failure';
        }
        console.log(`\n=================== [SANDBOX TELEGRAM OUTBOX - REUNITED] ===================`);
        console.log(text);
        console.log(`==============================================================================\n`);
        return 'published';
      }
      try {
        const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: channelId, text }),
        });
        if (!res.ok) {
          console.error('[SOCIAL SERVICE] Telegram reunited-notice error:', await res.json().catch(() => ({})));
          return classifyHttpFailure(res.status);
        }
        const successData = await res.json().catch(() => ({}));
        const messageId = successData?.result?.message_id;
        if (messageId !== undefined && messageId !== null) captureProviderPostId(`${channelId}:${messageId}`);
        return 'published';
      } catch (e) {
        console.error('[SOCIAL SERVICE] Failed to post reunited notice to Telegram (network/timeout — outcome unknown):', e);
        return 'unknown';
      }
    }, retryExisting);

    const fbPromise = onlyPlatform && onlyPlatform !== 'facebook' ? Promise.resolve('published' as PublicationOutcome) : this._runOrRetryPost(item.id, 'facebook', 'reunited_notice', async (captureProviderPostId) => {
      if (!pageId || !pageAccessToken) {
        // P0: see the matching comment in postToTelegram above.
        if (process.env.NODE_ENV === 'production') {
          console.error('[SOCIAL SERVICE] FATAL: FACEBOOK_PAGE_ID/FACEBOOK_PAGE_ACCESS_TOKEN missing in production. Refusing to report a fake success (reunited notice).');
          return 'permanent_failure';
        }
        console.log(`\n=================== [SANDBOX FACEBOOK OUTBOX - REUNITED] ===================`);
        console.log(text);
        console.log(`==============================================================================\n`);
        return 'published';
      }
      try {
        const res = await fetch(`https://graph.facebook.com/v18.0/${pageId}/feed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, access_token: pageAccessToken }),
        });
        if (!res.ok) {
          console.error('[SOCIAL SERVICE] Facebook reunited-notice error:', await res.json().catch(() => ({})));
          return classifyHttpFailure(res.status);
        }
        const successData = await res.json().catch(() => ({}));
        const postId = successData?.id || successData?.post_id;
        if (postId) captureProviderPostId(String(postId));
        return 'published';
      } catch (e) {
        console.error('[SOCIAL SERVICE] Failed to post reunited notice to Facebook (network/timeout — outcome unknown):', e);
        return 'unknown';
      }
    }, retryExisting);

    const twPromise = onlyPlatform && onlyPlatform !== 'twitter' ? Promise.resolve('published' as PublicationOutcome) : this._runOrRetryPost(item.id, 'twitter', 'reunited_notice', async (captureProviderPostId) => {
      if (!twApiKey || !twApiSecret || !twAccessToken || !twAccessTokenSecret) {
        // P0: see the matching comment in postToTelegram above.
        if (process.env.NODE_ENV === 'production') {
          console.error('[SOCIAL SERVICE] FATAL: TWITTER_API_KEY/TWITTER_API_SECRET/TWITTER_ACCESS_TOKEN/TWITTER_ACCESS_TOKEN_SECRET missing in production. Refusing to report a fake success (reunited notice).');
          return 'permanent_failure';
        }
        console.log(`\n=================== [SANDBOX TWITTER/X OUTBOX - REUNITED] ===================`);
        console.log(text);
        console.log(`===============================================================================\n`);
        return 'published';
      }
      try {
        const tweetUrl = 'https://api.twitter.com/2/tweets';
        const authHeader = buildOAuth1Header('POST', tweetUrl, {}, {
          apiKey: twApiKey,
          apiSecret: twApiSecret,
          accessToken: twAccessToken,
          accessTokenSecret: twAccessTokenSecret,
        });
        const res = await fetch(tweetUrl, {
          method: 'POST',
          headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: text.length > 280 ? text.slice(0, 277) + '\u2026' : text }),
        });
        if (!res.ok) {
          console.error('[SOCIAL SERVICE] Twitter/X reunited-notice error:', await res.json().catch(() => ({})));
          return classifyHttpFailure(res.status);
        }
        const successData = await res.json().catch(() => ({}));
        const postId = successData?.data?.id;
        if (postId) captureProviderPostId(String(postId));
        return 'published';
      } catch (e) {
        console.error('[SOCIAL SERVICE] Failed to post reunited notice to Twitter/X (network/timeout — outcome unknown):', e);
        return 'unknown';
      }
    }, retryExisting);

    const [tgResult, fbResult, twResult] = await Promise.all([tgPromise, fbPromise, twPromise]);
    console.log(`[SOCIAL SERVICE] Reunited notice completed for item ${item.id}. Telegram: ${tgResult}, Facebook: ${fbResult}, Twitter/X: ${twResult}`);
    if (onlyPlatform === 'telegram') return tgResult;
    if (onlyPlatform === 'facebook') return fbResult;
    if (onlyPlatform === 'twitter') return twResult;
  }
};
