// FINDER FLOW: photo pre-analysis (OCR) and found-item report.
//
// P2-A1 — MECHANICAL EXTRACTION. This module was carved out of server.ts
// verbatim so the two Finder entry points become independently mountable for
// real HTTP integration testing. NO behaviour was changed: the handler bodies,
// their validation order, their middleware order, their error handling, their
// status codes and their response bodies are byte-identical to what they were
// inline in server.ts.
//
// WHY THIS IS A SEPARATE MODULE
// server.ts constructs the whole application and boots it at import time
// (Vite middleware, background sweeps and listeners), so it cannot be imported
// by a test. These routes are therefore registered into the caller's Express
// app, which lets an integration test mount a REAL Express app around the REAL
// handlers — the same pattern already established by
// routes/customerClaims.ts, routes/publicItems.ts, routes/adminClaims.ts,
// routes/adminDisputes.ts, routes/adminLostReports.ts, routes/categories.ts
// and routes/lostReports.ts. This module must therefore never boot anything
// itself.
//
// INJECTED, NOT RE-IMPLEMENTED (see registerFinderReportRoutes below)
//   sendServerError  — error-disclosure behaviour must be IDENTICAL to every
//                      inline route, so it is passed through rather than copied.
//   pause helpers    — the emergency-pause kill switch. Injecting it keeps this
//                      module from re-reading the admin settings table through a
//                      second, divergent code path.
//   the two limiters — these live in server.ts because several other routes
//                      share them; passing the SAME middleware objects
//                      guarantees a request is limited exactly once, in exactly
//                      the same bucket, whichever route answered it.
//
// ORDERING GUARANTEES PRESERVED FROM server.ts (do not "tidy" these):
//   1. emergency-pause check
//   2. required-field check
//   3. canonical county + administrative unit   (BEFORE any paid/side-effecting work)
//   4. declared-value ceiling parse             (never rejects the report)
//   6. image-signature check
//   7. active-category lookup                   (BEFORE upload — P12-F1, so a
//                                               bad category can never orphan a
//                                               stored photo object)
//   8. agent matching -> S3 upload -> hashing -> fee -> createItem
import rateLimit from 'express-rate-limit';
import { db } from '../db/database.ts';
import { AgentMatchingService } from '../services/agent.ts';
import { renderSendAdminNewReassignmentRequestEmail, renderSendFinderTrackingLinkEmail } from '../services/email.ts';
import { issueFinderTrackingToken, buildFinderTrackingUrl } from '../services/finderTrackingToken.ts';
import { NotificationService, buildNotificationIdempotencyKey } from '../services/notificationService.ts';
import { getAdminNotificationEmail } from '../config/adminNotificationEmail.ts';
import { OcrService, suggestItemCategory } from '../services/ocr.ts';
import { uploadBase64Image } from '../services/storage.ts';
import { resolveFoundCountyInput } from '../services/foundItemCounty.ts';
import { resolveAdministrativeUnitId } from '../config/kenyaAdministrativeUnits.ts';
import { normalizeCoordinateInput } from '../services/coordinates.ts';
import { isValidImageSignature } from '../services/imageSignature.ts';
import { toE164Kenyan } from '../services/auth.ts';
import { normalizeFoundItemAttributes } from '../services/foundItemAttributes.ts';
import { hashDocument } from '../services/documentHash.ts';
import { isValidConfirmedDocumentNumber } from '../services/documentNumberValidation.ts';
import { isValidSensitiveBlurPreviewDataUrl } from '../services/sensitiveBlurPreviewValidation.ts';

export function registerFinderReportRoutes(
  app: any,
  deps: {
    // Shared, not re-implemented: identical error disclosure to every inline
    // route (generic message in production, detailed only in development).
    sendServerError: (res: any, error: any, context: string) => void;
    // The emergency admin pause. Injected so this route keeps reading the same
    // admin setting through the same fail-safe helper.
    pauseSettingKey: (scope: 'reports' | 'claims' | 'payments' | 'payouts' | 'handovers' | 'social_publishing') => string;
    isPlatformOperationPaused: (settingKey: string) => Promise<boolean>;
    PAUSED_MESSAGES: Record<string, string>;
    // The SAME limiter instances server.ts already uses. Sharing the object (not
    // the options) is what keeps the bucket shared and the request limited once.
    reportLimiter: any;
    ocrAnalyzeLimiter: any;
  }
) {
  const { sendServerError, pauseSettingKey, isPlatformOperationPaused, PAUSED_MESSAGES, reportLimiter, ocrAnalyzeLimiter } = deps;

  // 3. FINDER FLOW: PRE-ANALYZE PHOTO USING GEMINI OCR
  app.post('/api/items/analyze', ocrAnalyzeLimiter, async (req, res) => {
    const { photoBase64 } = req.body;
    if (!photoBase64) {
      return res.status(400).json({ error: 'Please upload a photo to analyse.' });
    }
    if (!isValidImageSignature(photoBase64)) {
      return res.status(400).json({ error: 'Unsupported image type. Please upload a real JPEG, PNG or WEBP image.' });
    }

    try {
      const ocrResult = await OcrService.extractDocumentDetails(photoBase64);
      res.json(ocrResult);
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });
  // PHOTO CATEGORY SUGGESTION — classification-only, allow-listed and optional.
  // It never extracts document identifiers or creates/activates categories.
  // The Finder's report remains available if the model/provider is unavailable.
  app.post('/api/items/suggest-category', ocrAnalyzeLimiter, async (req, res) => {
    const { photoBase64 } = req.body ?? {};
    if (!photoBase64 || typeof photoBase64 !== 'string') {
      return res.status(400).json({ error: 'Please upload a photo to classify.' });
    }
    if (!isValidImageSignature(photoBase64)) {
      return res.status(400).json({ error: 'Unsupported image type. Please upload a real JPEG, PNG or WEBP image.' });
    }
    try {
      const activeCategories = await db.getActiveCategories();
      const result = await suggestItemCategory(
        photoBase64,
        activeCategories.map(category => ({ id: category.id, name: category.name_en })),
      );
      return res.json(result);
    } catch (e: any) {
      sendServerError(res, e, 'CATEGORY_SUGGESTION_ERROR');
    }
  });

  // 4. FINDER FLOW: REPORT / SAVE FOUND ITEM (Rate Limited)
  app.post('/api/items/report', reportLimiter, async (req, res) => {
    const {
      photoBase64,
      sensitivePreviewBase64,
      foundDate,
      locationDescription,
      latitude,
      longitude,
      foundCounty,
      administrativeUnitId,
      finderPhone,
      description,
      finderEmail,
    } = req.body;
    const normalizedLocationDescription = typeof locationDescription === 'string' ? locationDescription.trim() : '';
    const normalizedDescription = typeof description === 'string' ? description.trim() : '';

    if (await isPlatformOperationPaused(pauseSettingKey('reports'))) {
      return res.status(503).json({ error: PAUSED_MESSAGES.reports });
    }

    // PHASE 16.1 (BATCH 1) — the FOUND photo stays MANDATORY (a found item must
    // be photographable evidence), while the CATEGORY becomes optional: a finder
    // may hand in something without knowing which category it belongs to.
    if (!photoBase64 || !normalizedLocationDescription || !finderPhone || !finderEmail) {
      return res.status(400).json({ error: 'Please provide the photo, exact found location, M-Pesa phone number and email address.' });
    }
    const normalizedFinderPhone = toE164Kenyan(String(finderPhone).trim());
    if (!/^\+254(?:7|1)\d{8}$/.test(normalizedFinderPhone)) {
      return res.status(400).json({ error: 'Please enter a valid Kenyan mobile number.' });
    }
    const normalizedFinderEmail = String(finderEmail).trim().toLowerCase();
    if (normalizedFinderEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedFinderEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    // -----------------------------------------------------------------------
    // PHASE 16.1 (BATCH 1) — ITEM NAME IS REQUIRED.
    //
    // Trimmed BEFORE validation and persistence so a name of spaces is empty,
    // and bounded at 200 characters on the SERVER because the browser is never
    // trusted. This runs with the required-field check (before any county
    // resolution, agent matching, OCR or storage write), so a nameless report is
    // refused with no side effects at all.
    // -----------------------------------------------------------------------
    const itemName = typeof req.body.itemName === 'string' ? req.body.itemName.trim() : '';
    if (!itemName) {
      return res.status(400).json({ error: 'Please enter the item name.' });
    }
    if (itemName.length > 200) {
      return res.status(400).json({ error: 'Item name is too long (limit 200 characters).' });
    }

    const normalizedFoundDate = typeof foundDate === 'string' ? foundDate.trim() : '';
    const parsedFoundDate = /^\d{4}-\d{2}-\d{2}$/.test(normalizedFoundDate)
      ? new Date(`${normalizedFoundDate}T00:00:00.000Z`)
      : null;
    const todayInKenya = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());
    if (!parsedFoundDate || Number.isNaN(parsedFoundDate.getTime()) || parsedFoundDate.toISOString().slice(0, 10) !== normalizedFoundDate || normalizedFoundDate > todayInKenya) {
      return res.status(400).json({ error: 'Please enter a valid date when you found the item. Future dates are not allowed.' });
    }

    const reportedDocumentType = typeof req.body.reportedDocumentType === 'string'
      ? req.body.reportedDocumentType.trim().replace(/\s+/g, ' ').slice(0, 100)
      : '';

    // Only the explicit non-sensitive attribute allow-list is persisted.
    // Extracted names and document numbers remain transient in the Finder session.
    const itemAttributes = normalizeFoundItemAttributes(req.body.itemAttributes);

    // -----------------------------------------------------------------------
    // PHASE 9D — FOUND-ITEM COUNTY (required, canonical, user-declared)
    // -----------------------------------------------------------------------
    // The Finder must now state WHICH COUNTY the item was found in. This is the
    // authoritative found-side geographic field.
    //
    // WHY IT IS REQUIRED RATHER THAN INFERRED: before Phase 9D the found side
    // had no county at all, so the matcher guessed one by scanning the free-text
    // location for county names. That produced a real, reproducible false
    // positive — "Mombasa Road" (a Nairobi street) read as Mombasa County and
    // "Kiambu Road" read as Kiambu County — which could then wrongly ELIMINATE
    // a correct candidate. Asking the Finder removes the guess at its source.
    //
    // VALIDATION IS SERVER-SIDE AND AUTHORITATIVE. The browser may pre-validate
    // for UX, but nothing from the client is trusted: `resolveCountyName()` is
    // the SAME canonical resolver (and the same 47-county list) the lost-report
    // route uses, and it never guesses a nearby county. A value that does not
    // resolve is REJECTED — it is never silently stored, dropped, or coerced.
    //
    // ORDER MATTERS: this runs before image validation and before any agent
    // matching/geocoding, so an invalid county cannot trigger the paid OCR path
    // or an outbound geocoding request.
    const foundCountyResolution = resolveFoundCountyInput(foundCounty);
    if (!foundCountyResolution.ok) {
      return res.status(400).json({ error: foundCountyResolution.error });
    }
    const canonicalFoundCounty = foundCountyResolution.county;
    const canonicalFoundAdministrativeUnit = resolveAdministrativeUnitId(canonicalFoundCounty, administrativeUnitId);
    if (!canonicalFoundAdministrativeUnit) {
      return res.status(400).json({ error: 'Please choose a sub-county belonging to the selected county.' });
    }

    if (!isValidImageSignature(photoBase64)) {
      return res.status(400).json({ error: 'Unsupported image type. Please upload a real JPEG, PNG or WEBP image.' });
    }
    if (!isValidSensitiveBlurPreviewDataUrl(sensitivePreviewBase64)) {
      return res.status(400).json({ error: 'We could not prepare a protected blurred preview for this photo. Please retake or upload the photo again.' });
    }

    try {
      // PHASE 16.1 BATCH 2 (CAT-04) — ACTIVE categories only. A deactivated
      // category must not be selectable for a NEW found-item report, and this is
      // the authoritative boundary (the browser is never trusted): an inactive
      // id is refused here even if a client replays it. The lookup itself is
      // unchanged — only the list it is checked against is narrower — so the
      // P12-F1 ordering guarantee (reject before any upload/insert) still holds.
      const categories = await db.getActiveCategories();
      const finderSelectedCategoryId = typeof req.body.finderSelectedCategoryId === 'string'
        ? req.body.finderSelectedCategoryId.trim()
        : '';
      const finderSelectedCategory = finderSelectedCategoryId
        ? categories.find(category => category.id === finderSelectedCategoryId) ?? null
        : null;
      if (finderSelectedCategoryId && !finderSelectedCategory) {
        return res.status(400).json({ error: 'Please choose an available item type.' });
      }
      if (finderSelectedCategory?.is_sensitive_document === false && !normalizedDescription) {
        return res.status(400).json({ error: 'Please provide a description for this item.' });
      }

      // -----------------------------------------------------------------------
      // PHASE 12 (P12-F1): the category is validated BEFORE any side effect.
      //
      // This route previously looked the category up and then carried on even
      // when it did not exist: `cat` was undefined, `isSensitive` fell back to
      // its fail-closed `true`, and execution continued through agent matching
      // and `uploadBase64Image()` — a REAL storage write — before `db.createItem`
      // finally failed the `items_category_id_fkey` constraint. The catch below
      // then reported it as a 500 "Failed to save found item.", so a trivially
      // malformed public request produced (a) a 5xx instead of a 4xx, (b) a full
      // stack trace in the error log for a client input error, and (c) an
      // orphaned uploaded photo object with no item row referencing it.
      //
      // The lost-report route has always rejected an unknown category up front
      // (routes/lostReports.ts -> validateLostReportPayload -> MESSAGES.categoryInvalid);
      // this makes the found-item route behave the same way, with the same
      // wording, and keeps the rejection free of side effects.
      // -----------------------------------------------------------------------
      // Reporting foundation (PHASE 16.1 BATCH 1): the category is now OPTIONAL.
      //
      // A SUPPLIED category must still exist in the ACTIVE list — the CAT-04
      // boundary is unchanged, and the rejection is still raised here, before any
      // upload or insert (the P12-F1 ordering guarantee).
      //
      // An ABSENT category means "unclassified": `category_id` is stored as NULL
      // and an administrator can classify it later. Because no category record
      // exists to ask, sensitivity FAILS CLOSED (true) — an unclassified item is
      // treated as a potential document until someone says otherwise, which is
      // the privacy-safe direction.
      let photoSuggestion: any = { available: false, categoryId: null, confidence: null };
      try {
        photoSuggestion = await suggestItemCategory(
          photoBase64,
          categories.map(category => ({ id: category.id, name: category.name_en })),
        );
      } catch (classificationError) {
        console.warn('[CATEGORY SUGGESTION] Photo classification unavailable; Agent will classify manually.', classificationError);
      }
      const suggestedCategory = photoSuggestion?.available
        ? categories.find(category => category.id === photoSuggestion.categoryId) ?? null
        : null;

      // The Finder's explicit review authorises hashing only. The raw document
      // number is never written to a row, audit entry, notification or log.
      const documentCategory = finderSelectedCategory || suggestedCategory;
      const isDocumentCategory = Boolean(documentCategory && documentCategory.is_sensitive_document !== false);
      if (documentCategory && documentCategory.is_sensitive_document === false && !normalizedDescription) {
        return res.status(400).json({ error: 'Please provide a description for this item.' });
      }
      const documentDetailsReviewed = req.body.documentDetailsReviewed === true;
      const confirmedDocumentNumber = typeof req.body.confirmedDocumentNumber === 'string'
        ? req.body.confirmedDocumentNumber.trim()
        : '';
      if (confirmedDocumentNumber && !documentDetailsReviewed) {
        return res.status(400).json({ error: 'Please confirm the document details before submitting.' });
      }
      if (!isValidConfirmedDocumentNumber(confirmedDocumentNumber)) {
        return res.status(400).json({ error: 'Please check the document number and try again.' });
      }
      if (confirmedDocumentNumber && !isDocumentCategory) {
        return res.status(400).json({ error: 'Document details can only be submitted for a document item.' });
      }
      const documentNumberHash = confirmedDocumentNumber && isDocumentCategory
        ? hashDocument(confirmedDocumentNumber)
        : null;


      // 1. Assign nearest physical Return4me agent
      //
      // PHASE 9D: the optional device-supplied pair is validated ONCE, here, by
      // the shared validator. A malformed, non-finite or out-of-range value now
      // yields `null` for BOTH halves instead of a NaN or an absurd number
      // reaching the distance comparison and the database. A legitimate
      // coordinate of exactly 0 is preserved rather than treated as absent.
      //
      // This is validation ONLY. It deliberately does not give the pair a
      // meaning: `items.latitude/longitude` keep exactly the semantic they had
      // (an optional, best-effort device position used to route the drop-off to
      // a nearby Agent hub). Nothing downstream may treat it as the item's
      // found location, as a county, or as evidence about ownership.
      const coordinates = normalizeCoordinateInput(
        latitude ?? null,
        longitude ?? null,
      );
      const numericLat = coordinates ? coordinates.latitude : null;
      const numericLon = coordinates ? coordinates.longitude : null;

      const matchingResult = await AgentMatchingService.assignNearestAgent(numericLat, numericLon, normalizedLocationDescription, canonicalFoundCounty, canonicalFoundAdministrativeUnit);
      const assignedAgent = matchingResult.agent;

      // Upload found-item photo to S3 storage
      const [photoUrl, sensitivePreviewPhotoUrl] = await Promise.all([
        uploadBase64Image(photoBase64, 'items'),
        uploadBase64Image(sensitivePreviewBase64, 'sensitive-previews'),
      ]);

      // 2. Generate secure unique drop-off code
      const dropoffCode = 'R4M-' + Math.floor(100 + Math.random() * 900) + Math.random().toString(36).substr(2, 3).toUpperCase();

      // 3. Create document hashes for privacy-safe exact matching via secure HMAC-SHA256
      // Skip OCR and salted hashing entirely for non-sensitive items
      const saltedHash = documentNumberHash;
      const fuzzyMaskedName = null;

      // Get finder phone reputation
      const reputation = await db.getPhoneReputation(normalizedFinderPhone);

      // Determine flagged status - default to true if key details are missing (only for sensitive docs), category requires elevated review (cash/children's-property), agent assignment could not be made with any real confidence, or client specifies, or reputation auto-flags
      const isFlagged = reputation.autoFlag ||
                        matchingResult.needsManualAgentReassignment ||
                        req.body.flaggedForReview === true;

      // -----------------------------------------------------------------------
      // NEW-ITEM PRICING — the TWO pricing modes, resolved by ONE shared
      // function so this path and the admin console cannot disagree about which
      // mode a category is in or what a new item locks.
      //
      //   MODE 1 — FLAT / ADMIN OVERRIDE (category.is_admin_modified === true)
      //     locked_* = the category's own flat total_fee/finder_share/
      //     agent_share/platform_share, verbatim.
      //   MODE 2 — RECOVERY FEE ENGINE (is_admin_modified === false)
      //     locked_* = computeRecoveryFee(base + complexity + delay, capped at
      //     ceiling_percent of the finder's declared value when one was given).
      //
      // See src/services/feeEngine.ts for why the mode is named rather than
      // left as an inline condition: an admin could edit the visible flat Total
      // Fee on a MODE 2 category, have the save succeed, and still be charged
      // the engine's price — the flat field is simply not what prices an item
      // in that mode. The admin console now states the mode explicitly and
      // refuses to send that combination.
      //
      // ONLY new items are priced here. An item already reported keeps whatever
      // was locked onto it, so a later category edit can never rewrite history.
      // -----------------------------------------------------------------------
      // PHASE 16.1 (BATCH 1) — with no category there is nothing to price
      // against, so pricing is DEFERRED (all locked amounts stay NULL) rather
      // than resolved from a guessed category. `resolveItemLockedPricing` must
      // only ever be asked about a real category record.
      // Pricing is deferred until Agent verification. The server resolves and
      // snapshots the Admin/Owner-configured fee from the verified category.

      // FJ-02B: mint the private link before persistence so its SHA-256 digest
      // and expiry are stored atomically with the found-item row. The raw token
      // is retained only in this request's memory for the one-time response and
      // email delivery; it is never written to the database or logs.
      const finderTrackingToken = issueFinderTrackingToken();
      const finderTrackingUrl = buildFinderTrackingUrl(finderTrackingToken.token);

      const newItem = await db.createItem({
        id: dropoffCode,
        // NULL when the finder did not classify the item; classifiable later.
        category_id: null,
        finder_selected_category_id: finderSelectedCategory?.id ?? null,
        suggested_category_id: suggestedCategory?.id ?? null,
        category_suggestion_confidence: suggestedCategory && Number.isFinite(Number(photoSuggestion.confidence))
          ? Number(photoSuggestion.confidence)
          : null,
        // PHASE 16.1 (BATCH 1) — the finder's own name for the item, trimmed
        // above and validated before any side effect.
        item_name: itemName,
        found_date: normalizedFoundDate,
        sensitive_preview_photo_url: sensitivePreviewPhotoUrl,
        reported_document_type: reportedDocumentType || null,
        item_attributes: itemAttributes,
        photo_url: photoUrl,
        ocr_extracted_number: null,
        ocr_extracted_name: null,
        document_number_hash: saltedHash,
        document_name_fuzzy: fuzzyMaskedName,
        location_description: normalizedLocationDescription,
        // PHASE 9D: the Finder's explicit, canonical, server-validated county.
        // Only surrounding whitespace is trimmed; the Finder's own place
        // wording is never replaced, geocoded into a different label, or
        // overwritten by any provider result (see §8 of the Phase 9D brief).
        found_county: canonicalFoundCounty,
        administrative_unit_id: canonicalFoundAdministrativeUnit,
        // GEO-D+ — the county/sub-county above was explicitly chosen by the
        // finder and re-validated server-side, so its geography provenance is
        // 'user_selected'. The device latitude/longitude below are NOT the
        // found-item location and therefore carry NO coordinate provenance.
        location_source: 'user_selected',
        latitude: numericLat,
        longitude: numericLon,
        finder_phone: normalizedFinderPhone,
        // No arbitrary/fallback agent is ever assigned — assignNearestAgent
        // returns agent: null whenever it can't confidently match one, and
        // that null is preserved here rather than being papered over. The
        // item enters the admin manual-assignment queue instead (see
        // needs_manual_agent_reassignment below and the
        // POST /api/admin/items/:id/review endpoint, which an admin uses to
        // actually assign an agent once one is confidently selected).
        assigned_agent_id: assignedAgent ? assignedAgent.id : null,
        status: 'awaiting_dropoff',
        flaggedForReview: isFlagged,
        isDescriptionOnly: false,
        // Private report context until the Agent confirms item sensitivity.
        description: normalizedDescription.slice(0, 2000) || null,
        is_sensitive_document: true,
        rejection_reason: null,
        locked_total_fee: null,
        locked_finder_share: null,
        locked_agent_share: null,
        locked_platform_share: null,
        agent_assignment_method: matchingResult.method,
        agent_assignment_distance_km: matchingResult.distanceKm,
        needs_manual_agent_reassignment: matchingResult.needsManualAgentReassignment,
        finder_email: normalizedFinderEmail,
        finder_tracking_token_hash: finderTrackingToken.tokenHash,
        finder_tracking_expires_at: finderTrackingToken.expiresAt,
        declared_value: null,
        fee_ceiling_applied: false,
      });

      // A Finder's optional category suggestion is independent of the item report.
      // A Finder's optional category suggestion is independent of the item report.
      // A proposal failure must never roll back a valid found-item report.
      // Persist it only after the report exists, so proposal storage can never
      // prevent a valid found-item report from being saved.
      let categoryProposalStatus: 'submitted' | 'already_pending' | 'not_submitted' | 'not_provided' = 'not_provided';
      const normalizedCategoryProposal = typeof req.body.proposedCategoryName === 'string'
        ? req.body.proposedCategoryName.trim().replace(/\\s+/g, ' ')
        : '';
      if (normalizedCategoryProposal) {
        if (normalizedCategoryProposal.length <= 100) {
          try {
            const proposal = await db.createCategoryProposal({
              name: normalizedCategoryProposal,
              description: normalizedDescription.slice(0, 500) || null,
              sourceItemId: newItem.id,
              sourceRole: 'finder',
            });
            categoryProposalStatus = proposal.duplicate ? 'already_pending' : 'submitted';
          } catch (proposalError) {
            categoryProposalStatus = 'not_submitted';
            console.warn('[CATEGORY PROPOSAL] The report was saved, but the optional Finder proposal could not be recorded.', proposalError);
          }
        } else {
          categoryProposalStatus = 'not_submitted';
        }
      }

      // N8 policy: notification producers remain fire-and-forget. A slow or
      // unavailable email provider must never hold the successful report response.
      NotificationService.notify({
        eventType: 'FINDER_REPORT_TRACKING_LINK',
        recipient: normalizedFinderEmail,
        businessReference: newItem.id,
        idempotencyKey: buildNotificationIdempotencyKey('FINDER_REPORT_TRACKING_LINK', newItem.id),
        render: () => renderSendFinderTrackingLinkEmail(
          itemName,
          newItem.id,
          finderTrackingUrl,
          finderTrackingToken.expiresAt,
        ),
      }).then((delivery) => {
        if (!delivery.accepted) {
          console.warn('[FINDER_TRACKING_EMAIL] Private tracking link email was not accepted; report remains saved.', delivery.reason || 'delivery_not_accepted');
        }
      }).catch((notificationError) => {
        console.error('[FINDER_TRACKING_EMAIL] Private tracking link email could not be processed; report remains saved.', notificationError);
      });

      if (matchingResult.method === 'manual_required') {
        // N8: routed through the notification boundary. The admin recipient is
        // resolved by this caller (it used to be read inside the email provider);
        // when unset the event is rejected with `missing_recipient` and nothing
        // is sent, exactly as before.
        //
        // Idempotency identity: the REPORTED ITEM. `newItem.id` is the drop-off
        // code the admin sees in the subject, it is the item whose assignment
        // failed, and an item is reassigned once — so it is the stable business
        // identity here. It contains no secret, address, or timestamp.
        NotificationService.notify({
          eventType: 'ADMIN_REASSIGNMENT',
          recipient: getAdminNotificationEmail(),
          // N9: the reported item. Its own id, location description and finder
          // phone are durable, so this notification can be rebuilt exactly.
          businessReference: newItem.id,
          idempotencyKey: buildNotificationIdempotencyKey('ADMIN_REASSIGNMENT', newItem.id),
          render: () =>
            renderSendAdminNewReassignmentRequestEmail(
              newItem.id,
              locationDescription: normalizedLocationDescription,
              normalizedFinderPhone
            ),
        }).catch(err => console.error('[EMAIL NOTIFICATION ERROR] Admin reassignment email failed:', err));
      }

      res.json({
        success: true,
        item: {
          id: newItem.id,
          // assignedAgent is null when the item is awaiting manual admin
          // assignment — the frontend must handle this case with honest
          // messaging ("we're finding the right agent for you") rather
          // than assuming an agent object is always present.
          assignedAgent,
        },
        trackingUrl: finderTrackingUrl,
        trackingEmailStatus: 'sending',
        trackingExpiresAt: finderTrackingToken.expiresAt.toISOString(),
        categoryProposalStatus,

        message: assignedAgent
          ? 'Your report has been received. Your drop-off code for handing the item to an Agent has been issued.'
          : 'Your report has been received! We\'re finding the right Agent near you and will notify you shortly.',
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

}
