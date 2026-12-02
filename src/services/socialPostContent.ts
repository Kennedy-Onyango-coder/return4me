// SOCIAL POST CONTENT — THE ONE CANONICAL SOURCE OF PUBLIC POST FACTS AND THE
// TWO PLATFORM FORMATTERS (PHASE 1, D-2B-C SOCIAL REDESIGN)
// ============================================================================
// Facebook, Telegram and X posts are renderings of ONE set of privacy-
// transformed facts. Before this module, each postTo* function assembled its
// own text inline inside social.ts, with platforms drifting on labels,
// content and the claim link. Everything a public post may contain is now
// decided once in buildPostFacts() and rendered by formatFacebookPost(), formatTelegramPost()
// and formatTwitterPost().
//
// WHAT LIVES HERE
//   * sanitizeSocialText / escapeTelegramHtml — moved VERBATIM from social.ts
//     (re-exported there, so existing import sites and their tests keep
//     working). They are formatting primitives every post consumes.
//   * resolvePublicBaseUrl — the canonical public origin, read from the SAME
//     PUBLIC_APP_URL the activation links use, with the deployed canonical
//     domain as the production fallback. Never a hardcoded development host.
//   * buildReportLink — the REAL supported public entry point
//     `/?claim=<itemId>` (App.tsx translates it to the safe public item page
//     /item/<itemId>; see legacyClaimItemId in utils/publicRoutes.ts). It
//     never carries tokens, phone numbers or internal-only identifiers: the
//     item id is the same public identifier the /item/:id page already uses.
//   * formatReportTimestampKenya — the report's OWN created_at rendered in
//     Africa/Nairobi time. When the timestamp is missing or unparseable the
//     line is OMITTED — the publishing time is never substituted.
//   * buildPostFacts — status, category, description, masked clues, location
//     label, timestamp, verified shop name and claim link. Phone numbers and
//     claimant data are not representable in this structure.
//   * formatFacebookPost / formatTelegramPost / formatTwitterPost — the three platform renderings,
//     emoji-free by construction, each inside its platform's documented
//     length bound.
//
// WHAT DELIBERATELY LIVES ELSEWHERE
//   * WHICH values are safe to publish (masking, verification fail-closed
//     gate, location generalisation) — services/publicRecognition.ts, the
//     only transform private item data may pass through before publication.
//   * transport, media upload, idempotency, retry classification —
//     services/social.ts.
//
// LOST versus FOUND: the current publish triggers (agentOps confirm-dropoff
// and confirm-handover) only ever publish FOUND notices and the reunited
// follow-up; there is no lost-report publication path in the application
// today. The formatters nevertheless model both statuses — with the location
// label each requires — so any future lost-report publisher reuses this one
// pipeline instead of assembling text again.

/**
 * The Agent-verified category is the authority for whether a public notice is
 * a sensitive document. Historical item-level flags can be stale (the column
 * defaults to true); allowing that stale flag to override a verified
 * non-sensitive category incorrectly labels ordinary objects as documents.
 */
export function resolveSocialSensitivity(
  itemSensitiveFlag: boolean | null | undefined,
  verifiedCategorySensitive: boolean | null | undefined,
): boolean {
  return typeof verifiedCategorySensitive === 'boolean'
    ? verifiedCategorySensitive
    : itemSensitiveFlag === true;
}

/** Report status rendered at the top of every post. */
export type SocialPostStatus = 'FOUND' | 'LOST';

export const FACEBOOK_POST_MAX_LENGTH = 6000;
export const TELEGRAM_POST_MAX_LENGTH = 4096; // Telegram sendMessage HTML limit
export const TELEGRAM_CAPTION_MAX_LENGTH = 1024; // sendPhoto caption limit

/**
 * The deployed canonical origin. Used when PUBLIC_APP_URL is unset or is a
 * development/loopback address that must never be published to a public
 * audience. This is the domain the platform's sitemap, privacy policy and
 * already-published social links use — the verified public entry point, not a
 * development host.
 */
export const CANONICAL_PUBLIC_BASE_URL = 'https://return4me.co.ke';

/**
 * The existing, supported public link form for a report. App.tsx translates
 * `/?claim=<itemId>` into the safe public item page — it is never an implicit
 * claim or authentication action — and links already published in this form
 * must keep working, so new posts keep the same shape.
 */
export function buildReportLink(baseUrl: string, itemId: string | null | undefined): string | null {
  if (!itemId) return null;
  const id = itemId.trim();
  // The public item id is the same identifier /item/:id already exposes. It
  // is validated as a bounded, URL-safe token so a hostile value can never
  // reshape the link, inject a query string or smuggle contact data.
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(id)) return null;
  return `${baseUrl}/?claim=${encodeURIComponent(id)}`;
}

/**
 * Resolves the canonical public origin for links that leave the platform.
 *
 * Order:
 *   1. PUBLIC_APP_URL — the SAME variable customerAuth.ts builds activation
 *      links from (one origin-resolution seam, not two) — but only when it is
 *      a real http(s) origin a member of the public can reach.
 *   2. Anything loopback (http://localhost, 127.0.0.1, [::1]) is rejected: a
 *      public post must never carry a development host.
 *   3. Otherwise the deployed canonical domain.
 */
export function resolvePublicBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const raw = (env.PUBLIC_APP_URL || '').trim();
  if (!raw) return CANONICAL_PUBLIC_BASE_URL;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return CANONICAL_PUBLIC_BASE_URL;
    const host = url.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]') {
      return CANONICAL_PUBLIC_BASE_URL;
    }
    return url.origin;
  } catch {
    return CANONICAL_PUBLIC_BASE_URL;
  }
}

/**
 * The branded image used IN PLACE of a sensitive document's photo. The real
 * document image is never published; this placeholder uses an existing
 * first-party brand asset (the logo wordmark on its neutral background) so
 * the post reads as intentional rather than as a broken attachment.
 */
export const SENSITIVE_DOCUMENT_PLACEHOLDER_ASSET = '/assets/logo_wordmark_white_bg.jpg';

/** Absolute URL of the privacy placeholder, on the canonical base URL. */
export function resolveSensitivePlaceholderUrl(baseUrl: string): string {
  return `${baseUrl}${SENSITIVE_DOCUMENT_PLACEHOLDER_ASSET}`;
}

/**
 * Formats the report's OWN created timestamp in Kenya local time
 * (Africa/Nairobi), in the application's established Kenyan display shape.
 * Returns null when the value is absent or unparseable — the publishing time
 * is never substituted for the report's original timestamp.
 */
export function formatFoundDateKenya(dateOnly: string | null | undefined): string | null {
  if (!dateOnly || !/^\\d{4}-\\d{2}-\\d{2}$/.test(dateOnly)) return null;
  const date = new Date(`${dateOnly}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateOnly) return null;
  return date.toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi', day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatReportTimeKenya(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatReportTimestampKenya(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return date.toLocaleString('en-GB', {
      timeZone: 'Africa/Nairobi',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return null;
  }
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

/** Everything a public post may contain. Built ONCE per broadcast. */
export interface SocialPostFacts {
  status: SocialPostStatus;
  /** Finder-declared date the item was found; null for legacy records. */
  foundDate: string | null;
  /** Report submission time in Kenya local time, distinct from date found. */
  timeReported: string | null;
  /** Verified holding agent's public business name only; never contact details. */
  heldByAgent: string | null;
  /** English category label, sourced from the Agent-verified Admin category. */
  categoryLabel: string;
  /** Public-facing item label from the Finder report; omitted for sensitive documents. */
  itemName: string | null;
  /** True when the item is a sensitive document (server-classified). */
  isSensitive: boolean;
  /** Verified description clue; only ever populated for non-sensitive items. */
  description: string | null;
  /** Masked recognition clues from PublicRecognitionService. */
  nameClue: string | null;
  documentNumberClue: string | null;
  /** Already-generalised public location ("Area, Town" shape). */
  location: string;
  /** Report-created timestamp in Kenya local time, or null when unknown. */
  reportedAt: string | null;
  /** Verified registered agent shop name, or null when absent. */
  shopName: string | null;
  /** "Shop, address" collection point, or null when no verified agent. */
  collectionPoint: string | null;
  /** The real supported public link, or null when it cannot be built safely. */
  claimUrl: string | null;
}

export interface SocialPostFactsInput {
  status: SocialPostStatus;
  categoryLabel: string;
  /** Finder's item name, used only for non-sensitive items. */
  itemName?: string | null;
  isSensitive: boolean;
  /** Sanitised description clue (never raw Finder text — caller's contract). */
  description: string | null;
  nameClue: string | null;
  documentNumberClue: string | null;
  location: string;
  createdAtIso?: string | null;
  foundDateIso?: string | null;
  /** Agent business name. A blank/unverified value is treated as absent. */
  shopName?: string | null;
  heldByAgentName?: string | null;
  agentAddress?: string | null;
  itemId: string;
}

/**
 * The location label each status requires. A found item describes where the
 * ITEM was found; a lost item describes the last place the OWNER reported.
 */
export function locationLabelFor(status: SocialPostStatus): string {
  return status === 'LOST' ? 'Last reported location' : 'Location found';
}

/**
 * Assembles the single source of public post facts.
 *
 * Invariants:
 *   * no phone number, claimant detail, raw identifier or raw document image
 *     URL is representable here — the inputs are the already-privacy-
 *     transformed clues and the verified shop name only;
 *   * a missing shop name is recorded as null (the formatters fall back to
 *     the approved neutral "Return4me Hub" — a business name is never
 *     fabricated);
 *   * a missing or unsafe claim link is null, and the formatters explain how
 *     to find the report instead of inventing a destination.
 */
export function buildPostFacts(input: SocialPostFactsInput): SocialPostFacts {
  const shopName = (input.shopName || '').trim();
  const agentAddress = (input.agentAddress || '').trim();
  const baseUrl = resolvePublicBaseUrl();

  return {
    status: input.status,
    categoryLabel: input.categoryLabel,
    // A sensitive document's user-entered label may itself disclose private identity.
    // Its verified category is the public label; never serialize itemName.
    itemName: input.isSensitive || !input.itemName?.trim() ? null : sanitizeSocialText(input.itemName),
    isSensitive: input.isSensitive,
    description: input.description,
    nameClue: input.nameClue,
    documentNumberClue: input.documentNumberClue,
    location: input.location,
    foundDate: formatFoundDateKenya(input.foundDateIso),
    timeReported: formatReportTimeKenya(input.createdAtIso),
    reportedAt: formatReportTimestampKenya(input.createdAtIso),
    shopName: shopName || null,
    // Never publish the Agent's street address or any personal contact field.
    collectionPoint: shopName || null,
    heldByAgent: (input.heldByAgentName || shopName).trim() || null,
    claimUrl: buildReportLink(baseUrl, input.itemId),
  };
}

/** The status heading each status renders with. */
function statusHeading(status: SocialPostStatus, kind: string): string {
  return status === 'LOST' ? `LOST ${kind}` : `FOUND ${kind}`;
}


/**
 * FACEBOOK — the fuller rendering. Plain text (a Page feed post needs no HTML
 * markup), one heading, the factual block, the shared call to action and the
 * claim link.
 */
export function formatFacebookPost(facts: SocialPostFacts): string {
  const kind = facts.isSensitive ? 'DOCUMENT' : 'ITEM';
  const lines: string[] = [];

  lines.push(`RETURN4ME  |  ${statusHeading(facts.status, kind)}`);
  lines.push('');
  lines.push(facts.status === 'FOUND'
    ? 'This item has been physically checked and is held through an authorized Return4me Agent hub.'
    : 'This is a customer-reported lost item. Its details are shared only with the report owner’s permission.');
  if (facts.itemName) lines.push(`ITEM NAME  ${sanitizeSocialText(facts.itemName)}`);
  lines.push('');
  lines.push(`ITEM CATEGORY  ${sanitizeSocialText(facts.categoryLabel)}`);
  if (facts.nameClue) lines.push(`RECOGNITION CLUE  ${sanitizeSocialText(facts.nameClue)}`);
  if (facts.documentNumberClue) lines.push(`DOCUMENT CLUE  ${sanitizeSocialText(facts.documentNumberClue)}`);
  if (facts.description) {
    lines.push('');
    lines.push(`ITEM DETAILS  ${sanitizeSocialText(facts.description)}`);
  }
  lines.push('');
  lines.push(`DATE FOUND  ${facts.foundDate || 'Not recorded'}`);
  lines.push(`${locationLabelFor(facts.status).toUpperCase()}  ${sanitizeSocialText(facts.location)}`);
  lines.push(`TIME REPORTED  ${facts.timeReported ? `${facts.timeReported} (Kenya time, EAT)` : 'Not recorded'}`);
  lines.push(`HELD BY  ${sanitizeSocialText(facts.heldByAgent || 'Agent assignment pending')}`);
  lines.push('');
  lines.push(privacyNote(facts));
  lines.push('');
  if (facts.claimUrl) lines.push(`SECURE CLAIM PAGE  ${facts.claimUrl}`);
  else lines.push('Visit return4me.co.ke and search for this report to begin a claim.');
  lines.push('');
  lines.push('Please do not post personal details or ownership documents in comments.');

  const text = lines.join('\n');
  return text.length > FACEBOOK_POST_MAX_LENGTH ? `${text.slice(0, FACEBOOK_POST_MAX_LENGTH - 1)}…` : text;
}

/**
 * TELEGRAM — the compact rendering of the SAME facts, with the same privacy
 * decisions. Uses parse_mode HTML, so every interpolated value is escaped
 * and the claim link is a real clickable <a>. Same 4096-character message
 * bound the provider enforces.
 */
export function formatTelegramPost(facts: SocialPostFacts): string {
  const kind = facts.isSensitive ? 'DOCUMENT' : 'ITEM';
  const esc = escapeTelegramHtml;
  const safe = (raw: string) => escapeTelegramHtml(sanitizeSocialText(raw));
  const lines: string[] = [];

  lines.push(`<b>RETURN4ME  |  ${esc(statusHeading(facts.status, kind))}</b>`);
  lines.push('');
  lines.push(facts.status === 'FOUND'
    ? 'This item has been physically checked and is held through an authorized Return4me Agent hub.'
    : 'This is a customer-reported lost item. Its details are shared only with the report owner’s permission.');
  if (facts.itemName) lines.push(`<b>Item name</b>  ${safe(facts.itemName)}`);
  lines.push('');
  lines.push(`<b>Item category</b>  ${esc(sanitizeSocialText(facts.categoryLabel))}`);
  if (facts.nameClue) lines.push(`<b>Recognition clue</b>  <code>${esc(sanitizeSocialText(facts.nameClue))}</code>`);
  if (facts.documentNumberClue) lines.push(`<b>Document clue</b>  <code>${esc(sanitizeSocialText(facts.documentNumberClue))}</code>`);
  if (facts.description) {
    lines.push('');
    lines.push(`<b>Item details</b>  ${safe(facts.description)}`);
  }
  lines.push('');
  lines.push(`<b>Date found</b>  ${esc(facts.foundDate || 'Not recorded')}`);
  lines.push(`<b>${esc(locationLabelFor(facts.status))}</b>  ${safe(facts.location)}`);
  lines.push(`<b>Time reported</b>  ${facts.timeReported ? `${esc(facts.timeReported)} (Kenya time, EAT)` : 'Not recorded'}`);
  lines.push(`<b>Held by</b>  ${safe(facts.heldByAgent || 'Agent assignment pending')}`);
  lines.push('');
  lines.push(esc(privacyNote(facts)));
  lines.push('');
  if (facts.claimUrl) lines.push(`<b>Secure claim page</b>  <a href="${esc(facts.claimUrl)}">Open Return4me</a>`);
  else lines.push('Visit return4me.co.ke and search for this report to begin a claim.');
  lines.push('');
  lines.push('Please do not post personal details or ownership documents in comments.');

  const text = lines.join('\n');
  return text.length > TELEGRAM_POST_MAX_LENGTH ? `${text.slice(0, TELEGRAM_POST_MAX_LENGTH - 1)}…` : text;
}

/** X/Twitter has a strict 280-character limit; keep the claim link intact. */
export const TWITTER_POST_MAX_LENGTH = 280;

/**
 * X/Twitter — the concise rendering of the same privacy-transformed facts.
 * The secure claim URL and privacy statement are reserved before optional clues
 * are shortened, so a long category/location can never cut the claim route off.
 */
export function formatTwitterPost(facts: SocialPostFacts): string {
  const kind = facts.isSensitive ? 'DOCUMENT' : 'ITEM';
  const heading = `RETURN4ME | ${statusHeading(facts.status, kind)}`;
  const itemName = facts.itemName ? sanitizeSocialText(facts.itemName) : '';
  const category = sanitizeSocialText(facts.categoryLabel);
  const location = sanitizeSocialText(facts.location);
  const locationLabel = locationLabelFor(facts.status).toUpperCase();
  const dateFound = facts.foundDate || 'Not recorded';
  const timeReported = facts.timeReported ? `${facts.timeReported} EAT` : 'Not recorded';
  const heldBy = sanitizeSocialText(facts.heldByAgent || 'Agent assignment pending');
  const clue = facts.isSensitive
    ? [facts.nameClue, facts.documentNumberClue].filter(Boolean).map(value => sanitizeSocialText(value!)).join(' / ')
    : '';
  const privacy = facts.isSensitive
    ? 'Sensitive details withheld. Verify privately.'
    : 'Ownership is verified privately through Return4me.';
  const claim = facts.claimUrl ? `CLAIM SECURELY: ${facts.claimUrl}` : 'Visit return4me.co.ke and search for this report.';

  const fixedLines = [
    heading,
    `DATE FOUND: ${dateFound}`,
    `TIME REPORTED: ${timeReported}`,
    `HELD BY: ${heldBy}`,
    privacy,
    claim,
  ];
  const optionalLabelLength =
    (itemName ? 'ITEM: '.length : 0) +
    'CATEGORY: '.length +
    `${locationLabel}: `.length +
    (clue ? 'CLUE: '.length : 0);
  const fixedLength = fixedLines.join('\\n').length + optionalLabelLength + 4;
  const contentBudget = Math.max(0, TWITTER_POST_MAX_LENGTH - fixedLength);
  const clueBudget = clue ? Math.min(clue.length, Math.min(24, Math.floor(contentBudget * 0.22))) : 0;
  const remaining = Math.max(0, contentBudget - clueBudget);
  const itemBudget = itemName ? Math.min(itemName.length, Math.floor(remaining * 0.28)) : 0;
  const categoryBudget = Math.min(category.length, Math.floor(remaining * 0.30));
  const locationBudget = Math.min(location.length, Math.max(0, remaining - itemBudget - categoryBudget));
  const lines = [
    heading,
    itemName && itemBudget > 0 ? `ITEM: ${itemName.slice(0, itemBudget)}` : '',
    `CATEGORY: ${category.slice(0, categoryBudget)}`,
    `${locationLabel}: ${location.slice(0, locationBudget)}`,
    clue && clueBudget > 0 ? `CLUE: ${clue.slice(0, clueBudget)}` : '',
    `DATE FOUND: ${dateFound}`,
    `TIME REPORTED: ${timeReported}`,
    `HELD BY: ${heldBy}`,
    privacy,
    claim,
  ].filter(Boolean);
  let text = lines.join('\\n');
  if (text.length > TWITTER_POST_MAX_LENGTH) {
    // Keep the secure link, time, date and holding agent; shorten descriptive
    // fields before sacrificing any operational metadata.
    const mandatory = [
      heading,
      `DATE FOUND: ${dateFound}`,
      `TIME REPORTED: ${timeReported}`,
      `HELD BY: ${heldBy.slice(0, 18)}`,
      privacy,
      claim,
    ];
    const room = Math.max(0, TWITTER_POST_MAX_LENGTH - mandatory.join('\\n').length - 4);
    const compactItem = itemName ? itemName.slice(0, Math.min(18, Math.floor(room * 0.25))) : '';
    const compactCategory = category.slice(0, Math.min(26, Math.floor(room * 0.35)));
    const compactLocation = location.slice(0, Math.max(0, room - compactItem.length - compactCategory.length));
    text = [
      heading,
      compactItem ? `ITEM: ${compactItem}` : '',
      `CATEGORY: ${compactCategory}`,
      `${locationLabel}: ${compactLocation}`,
      `DATE FOUND: ${dateFound}`,
      `TIME REPORTED: ${timeReported}`,
      `HELD BY: ${heldBy.slice(0, 18)}`,
      privacy,
      claim,
    ].filter(Boolean).join('\\n');
  }
  return text.length > TWITTER_POST_MAX_LENGTH ? text.slice(0, TWITTER_POST_MAX_LENGTH - 1) : text;
}

/** One facts object, rendered as the privacy note both platforms share. */
function privacyNote(facts: SocialPostFacts): string {
  if (!facts.isSensitive) {
    return 'Think this item is yours? Start the secure claim below. This post alone is never enough to claim an item — ownership is verified privately through Return4me.';
  }
  return 'The document image and sensitive details are withheld from this post to protect the owner. The clues above are for recognition only — verify ownership privately through Return4me, and never share your documents in replies to this post.';
}
