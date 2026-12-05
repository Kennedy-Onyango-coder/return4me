import { randomBytes } from 'node:crypto';
import { CATEGORY_PAYOUT_PERCENTAGES, calculateCategoryPayoutSplit, deriveCategoryFeeComponents } from '../services/categoryPayouts';
import { db as drizzleDb } from "./index.ts";
import { hashDocument } from "../services/documentHash.ts";
import { maskPublicName, maskPublicDocumentNumber, PUBLIC_CLUE_STYLES } from "../services/publicRecognition.ts";
import { normalizeFoundItemAttributes } from "../services/foundItemAttributes.ts";
import {
  categories as categoriesTable,
  agents as agentsTable,
  // AGENT DASHBOARD BATCH 2 — the proposed-but-unproven payout destination.
  // Deliberately a separate table: the unverified value must never sit in the
  // `agents` row the settlement executor reads.
  agent_payout_destination_changes as agentPayoutDestinationChangesTable,
  items as itemsTable,
  category_proposals as categoryProposalsTable,
  claims as claimsTable,
  disputes as disputesTable,
  dispute_evidence as disputeEvidenceTable,
  ledger as ledgerTable,
  audit_log as auditLogTable,
  phone_reputations as phoneReputationsTable,
  claim_payment_strikes as claimPaymentStrikesTable,
  // A1 (Batch 0A) — individual per-strike records. The aggregate table above is
  // retained untouched as the historical/legacy record; this is the
  // authoritative post-migration strike lifecycle.
  claim_payment_strike_records as claimPaymentStrikeRecordsTable,
  admin_users as adminUsersTable,
  // Administrative 2FA hardening — single-use recovery codes (bcrypt hashes).
  admin_recovery_codes as adminRecoveryCodesTable,
  otp_codes as otpCodesTable,
  claim_otps as claimOtpsTable,
  claim_pickup_codes as claimPickupCodesTable,
  claim_payment_auth as claimPaymentAuthTable,
  payment_sessions as paymentSessionsTable,
  platform_settings as platformSettingsTable,
  social_publications as socialPublicationsTable,
  item_verification_changes as itemVerificationChangesTable,
  customers as customersTable,
  customer_otps as customerOtpsTable,
  customer_sessions as customerSessionsTable,
  customer_claim_links as customerClaimLinksTable,
  // BATCH 2 (G3) — claimed-but-unverified email/phone. Deliberately NOT a
  // pending_* column on `customers`: the unproven value is kept out of the
  // authoritative row entirely so the old identifier keeps working until the
  // new one is proven.
  customer_identity_changes as customerIdentityChangesTable,
  lost_reports as lostReportsTable,
  // N3 — the shared account-activation token store (N2 schema). One table
  // serves customer and agent activation; `account_type` keeps ownership
  // unambiguous.
  account_activation_tokens as accountActivationTokensTable,
  // N5 — the durable notification record. Imported here for the first time as a
  // PRODUCTION writer; until now only the N2 schema test read this table.
  notification_events as notificationEventsTable,
  // BATCH 1 (customer-facing). Imported here for BATCH 2 (G2) ONLY, so account
  // erasure can remove a customer's notification history — purgeUserData predates
  // these tables and does not know about them. Batch 1's own semantics are
  // untouched: this module only deletes rows, it never reinterprets them.
  customer_notifications as customerNotificationsTable,
  customer_notification_prefs as customerNotificationPrefsTable,
  customer_notification_pref_audit as customerNotificationPrefAuditTable,
  // N6 — the durable SMS rate-limit bucket. See the table comment in schema.ts
  // for why the window is three timestamps rather than one counter.
  sms_rate_limit_buckets as smsRateLimitBucketsTable,
  // PHASE 1 (payout readiness) — the audited repair request table. See the
  // table comment in schema.ts: it is PROCESS state next to the ledger, never a
  // property of a payout row.
  payout_repair_requests as payoutRepairRequestsTable,
  // BATCH 3 (stage 3B-2) — the append-only item → agent assignment history.
  // This module only ever INSERTS into it (from the same transaction as the
  // assignment it describes); there is no update or delete path.
  item_agent_assignments as itemAgentAssignmentsTable,
  // GATE C / STAGE C2 — one row per incoming IntaSend delivery ATTEMPT. This
  // module INSERTS on arrival and UPDATEs only while the row is still open
  // (received/processing); there is no delete path and no settled row is ever
  // rewritten.
  intasend_webhook_deliveries as webhookDeliveriesTable,
} from "./schema.ts";
import { eq, and, or, isNull, isNotNull, inArray, notInArray, lt, lte, gte, gt, ne, desc, asc, sql, like, ilike } from "drizzle-orm";
import bcrypt from 'bcryptjs';
import { isAllowedClaimTransition, TERMINAL_CLAIM_STATUSES } from "../config/claimStatuses";
// E3A — the single source of truth for the payout submission-outcome
// vocabulary and the retry-eligibility rule. Imported here (not re-derived) so
// the data layer, the settlement executor and the schema definitions cannot
// disagree about what is safe to submit.
import { isPayoutOutcome, isUnresolvedPayoutRow, CONFIRMABLE_PAYOUT_OUTCOMES, type PayoutOutcome } from "../config/payoutOutcomes";
// B1 — the launch payout-METHOD policy, imported from the same pure config module
// the settlement executor asks. The write-path default for a new agent row is
// therefore the method that will actually be paid, not a literal that has to be
// kept in step by hand.
import {
  PERSONAL_MPESA_PAYOUT_METHOD,
  maskPayoutDestinationForLog,
} from "../config/payoutDestinations";
// BATCH 3 — the approval-time snapshot (total + payout rows) is built by the one
// pure rule in config/; this layer only persists it and reads it back.
import { buildSettlementAuthorizationSnapshot } from "../config/settlementAuthorizationSnapshot";
// PHASE 1 (payout readiness) — the ONE repair policy. Imported rather than
// restated so the decision, the request fingerprint and the audit vocabulary are
// identical in the service, the dry-run tool and this transaction.
import {
  evaluatePayoutRepairEligibility,
  isPayoutRepairRequestExpired,
  payoutRepairRequestFingerprint,
  payoutRowFingerprint,
  maskLedgerDestination,
  redactPayoutFailureReasonForAudit,
  PAYOUT_REPAIR_AUDIT_ACTIONS,
  PAYOUT_REPAIR_BATCH_SCOPED_AUDIT_ACTIONS,
  type PayoutRepairEligibility,
  type PayoutRepairEvidence,
  type PayoutRepairLedgerSnapshot,
} from "../config/payoutRepairPolicy";
// BATCH 3 (stage 3B-2) — the assignment-history vocabulary. The writer validates
// against these lists BEFORE inserting, because the in-memory test double does
// not enforce the CHECK constraints those same lists generate: without this, an
// out-of-vocabulary event would be persisted in tests and rejected only in
// production.
import {
  describeManualAssignmentRefusal,
  describeManualUnassignmentRefusal,
  isItemAssignmentActorRole,
  isItemAssignmentEventType,
  isItemAssignmentMethod,
  isItemAssignmentTriggerSource,
  // STAGE 3B-6B — the statuses in which an item is still outstanding work for
  // its assigned hub. Imported (never re-typed) so this read and the pure
  // classifier in services/strandedItemsQueue.ts cannot disagree about which
  // rows belong in the administrator's stranded-item queue.
  ITEM_STATUSES_AWAITING_AGENT_ACTION,
  type ItemAssignmentActorRole,
  type ItemAssignmentEventType,
  type ItemAssignmentMethod,
  type ItemAssignmentTriggerSource,
} from "../config/itemAgentAssignmentPolicy";
// GATE C / STAGE C2 — the ONE webhook-delivery vocabulary. Imported (never
// restated) so the stored row, the derived session resolution and the admin read
// cannot disagree with the DDL that constrains them.
import {
  isOpenWebhookDeliveryStatus,
  isWebhookDeliveryStatus,
  WEBHOOK_DELIVERY_OPEN_STATUSES,
  WEBHOOK_DELIVERY_PAGE_DEFAULT,
  WEBHOOK_DELIVERY_PAGE_MAX,
  type WebhookDeliveryEventCategory,
  type WebhookDeliveryStatus,
  type WebhookSessionResolution,
} from "../config/webhookDeliveries";

// AGENT DASHBOARD BATCH 2 — the ONE payout-destination-change policy. The data
// layer asks these pure functions rather than restating the activation rule, so
// the route, the console projection and the persistence guard cannot disagree
// about when a proposed destination may become active.
import {
  AGENT_PAYOUT_ATTESTATION_METHOD,
  AGENT_PAYOUT_ATTESTATION_NOTE_MAX_LENGTH,
  LIVE_AGENT_PAYOUT_CHANGE_STATUSES,
  agentPayoutAttesterApproverConflict,
  evaluateAgentPayoutActivation,
  evaluateAgentPayoutAttestation,
  normalizeAgentPayoutActor,
} from "../config/agentPayoutVerification";
// A1 (Batch 0A) — the single definition of the 5-day strike window, plus the
// repository's EXISTING canonical phone normalization (re-exported, never
// reimplemented) so every strike path resolves to one identity.
import {
  toE164Kenyan,
  paymentStrikeExpiresAt,
  isWithinActiveWindow,
} from "../config/paymentStrikePolicy";
// BATCH 2 (H9-a/G1) — the device label derivation used to project a stored
// User-Agent into something a customer can recognise. Pure and shared with the
// route layer, so the export and the session list can never label the same device
// two different ways.
import { deriveDeviceLabel } from "../config/customerAccountPolicy";
import crypto from "crypto";
import { getSignedPhotoUrl } from "../services/storage.ts";
import {
  isAuthoritativeLocationSource,
  isCoordinateSource,
  type LocationSource,
  type CoordinateSource,
} from "../services/locationProvenance.ts";
// STAGE 3B-6A — the ONE validator for an administrator's service-geography
// correction. Imported rather than re-implemented: a second copy of "is this a
// real county with a real sub-county belonging to it" is exactly how a row ends
// up holding a value no other code path can match. `agentGeography.ts` imports
// only config modules, so this cannot create a cycle.
import { validateAgentGeographyCorrection } from "../services/agentGeography.ts";

// Local copy of the phone-masking helper (also defined in services/auth.ts
// as maskPhoneForLog) — duplicated rather than imported to avoid a
// circular import, since auth.ts itself imports `db` from this file. Keep
// both in sync if the masking format ever changes.
function maskPhoneForLog(phone: string | null | undefined): string {
  if (!phone) return '(no phone)';
  const clean = phone.toString().replace(/\s+/g, '');
  if (clean.length < 7) return '***';
  return clean.slice(0, -6) + '***' + clean.slice(-3);
}

// --- DATA TYPES & SCHEMAS ---

export interface Category {
  id: string;
  name_en: string;
  name_sw: string;
  total_fee: number;
  finder_share: number;
  agent_share: number;
  platform_share: number;
  // NOTE FOR FUTURE AUTO-POSTING SYSTEM (Facebook/Telegram): 
  // Whenever the auto-posting module is built:
  // - Sensitive items (is_sensitive_document = true) MUST get the masked teaser post template.
  // - Non-sensitive items (is_sensitive_document = false) MUST get the full photo and description in the post.
  is_sensitive_document: boolean;
  is_admin_modified: boolean;
  // Recovery Fee Engine config — see src/services/feeEngine.ts. New categories
  // are always configured in the unified engine mode; legacy flag remains only
  // for compatibility with historical rows.
  base_fee: number;
  complexity_fee: number;
  delay_fee: number;
  ceiling_percent: number;
  replacement_value_reference?: number;
  pricing_policy_version?: number;
  finder_pct: number;
  agent_pct: number;
  platform_pct: number;
  finder_reward_cap: number | null;
  // Forces every item in this category through admin manual review before
  // it becomes publicly searchable — see feeEngine/schema.ts comments.
  elevated_review: boolean;
  public_clue_style: string;
  // CANONICAL DISPLAY ORDER (Phase 16.1 Batch 1 — CAT-03). The ONLY ordering
  // input for getCategories(); see the column comment in schema.ts. Not
  // admin-editable in this batch.
  sort_order: number;
  // LIFECYCLE STATE (Phase 16.1 Batch 2 — CAT-04). True = selectable for new
  // work; false = historical-only (still resolvable, still searchable, still
  // visible to admins, but never offered for a new report/verification).
  is_active: boolean;
}

export interface Agent {
  id: string;
  business_name: string;
  contact_phone: string;
  location_address: string;
  county?: string | null;
  administrative_unit_id?: string | null;
  location_accuracy?: number | null;
  // GEO-D+ — see services/locationProvenance.ts. location_source = how the
  // SERVICE geography was established; coordinate_source = how the operational
  // hub coordinate was established. Independent axes; null for legacy rows.
  location_source?: LocationSource | null;
  coordinate_source?: CoordinateSource | null;
  latitude: number | null;
  longitude: number | null;
  mpesa_till_or_paybill: string;
  payout_method_type: string;
  status: "pending" | "active" | "suspended";
  refundable_deposit: number;
  national_id_hash: string;
  rating: number;
  rating_count: number;
  needs_manual_geocoding: boolean;
  // N4 — independent EMAIL axis. NULL = not verified. `status` remains the
  // business-approval axis; see isAgentActionable() for how the two combine.
  email_verified_at?: string | null;
  contact_email?: string | null;
  shop_photo_url?: string | null;
  id_document_photo_url?: string | null;
  warning_count?: number;
  last_warning_reason?: string | null;
  last_warning_at?: string | Date | null;
  terms_accepted_at?: string | null;
  created_at: string;
}

export interface FoundItem {
  id: string; // Drop-off code like "7K2-941"
  // Finder category selection is intentionally absent in the new flow.
  category_id: string | null;
  suggested_category_id?: string | null;
  finder_selected_category_id?: string | null;
  category_suggestion_confidence?: number | string | null;
  /**
   * PHASE 16.1 (BATCH 1) — the name the FINDER typed for the item.
   *
   * Optional in the TYPE because every row created before Batch 1 has none (its
   * name lived only in `ocr_extracted_name`) and must stay readable. The API
   * boundary still requires it for a NEW report, so this is a storage-shape
   * allowance, not a relaxation of the product rule.
   */
  item_name?: string | null;
  found_date?: string | null;
  sensitive_preview_photo_url?: string | null;
  reported_document_type?: string | null;
  item_attributes?: Record<string, string> | null;
  photo_url: string;
  ocr_extracted_number: string | null;
  ocr_extracted_name: string | null;
  document_number_hash: string | null; // HMAC-SHA-256 for secure privacy-masked matching
  document_name_fuzzy: string | null; // Masked for search
  location_description: string;
  latitude: number | null;
  longitude: number | null;
  // PHASE 9D — the FINDER'S EXPLICIT canonical Kenyan county for this found
  // item (one of the 47 from config/kenyaCounties.ts), or null/undefined when
  // it is unknown (every pre-Phase-9D row, and any row created before this
  // field existed). Never inferred, never geocoded. See the column comment in
  // db/schema.ts for why it is nullable and why there is no backfill.
  found_county?: string | null;
  /** Supplied-baseline second-level administrative identity; null for historical rows. */
  administrative_unit_id?: string | null;
  // GEO-D+ — how the found county/sub-county was established (see
  // services/locationProvenance.ts). Null for legacy/unknown rows. There is
  // deliberately NO coordinate_source on items: items.latitude/longitude are a
  // device/routing hint, not the found-item location.
  location_source?: LocationSource | null;
  finder_phone: string; // Securely stored, never shown
  // Nullable: an item can be awaiting MANUAL agent assignment (see
  // needs_manual_agent_reassignment) when confident automatic matching
  // wasn't possible. Never populate this with an arbitrary/fallback
  // agent just to keep it non-null — see AgentMatchingService.
  assigned_agent_id: string | null;
  // suspected_stolen: owner-facing claim flow is blocked pending admin/legal
  // review; the platform does not adjudicate the accusation itself.
  // legal_hold: item is frozen entirely (no claim, no payment, no handover)
  // pending police/legal process — see docs on the stolen-property workflow.
  status: "awaiting_dropoff" | "at_agent" | "claimed" | "expired" | "rejected" | "suspected_stolen" | "legal_hold";
  flaggedForReview: boolean;
  isDescriptionOnly: boolean;
  description: string | null;
  is_sensitive_document: boolean;
  rejection_reason: string | null;
  agent_assignment_method?: string | null;
  agent_assignment_distance_km?: number | null;
  needs_manual_agent_reassignment?: boolean;
  finder_email?: string | null;
  /** FJ-02B: hash only; never return these fields from a public API. */
  finder_tracking_token_hash?: string | null;
  finder_tracking_expires_at?: string | Date | null;
  finder_tracking_revoked_at?: string | Date | null;
  created_at: string;
  withdrawn_at?: string | Date | null;
  withdrawn_by?: string | null;
  withdrawal_reason?: string | null;
  archived_at?: string | Date | null;
  archive_reason?: string | null;
  locked_total_fee?: number | null;
  locked_finder_share?: number | null;
  locked_agent_share?: number | null;
  locked_platform_share?: number | null;
  declared_value?: number | null;
  fee_ceiling_applied?: boolean;
  // Agent-verified fields — see the schema.ts comment on these columns.
  // Never populated by the Finder; only ever written by
  // db.recordItemVerification(), which populates EVERY one of them on a
  // successful verification (a field the Agent did not correct keeps the
  // Finder's original value, and a field with no value at all is stored as
  // null — which is itself the final answer, not a "not yet verified" signal;
  // `verification_status` is what says whether verification has happened).
  //
  // There is no shared "resolve verified fields with fallback" helper. The two
  // production consumers read these columns differently, on purpose:
  //   - services/publicRecognition.ts (buildSafePublicClues) reads
  //     verified_name / verified_document_number_clues / verified_found_area /
  //     verified_description and does NOT fall back to raw Finder identity fields —
  //     it refuses outright unless verification_status is
  //     'confirmed_as_reported' or 'corrected'.
  //   - services/lostReportMatching.ts reads verified_category_id /
  //     verified_found_area / verified_description / verified_name, each
  //     preferring the verified value and falling back to the Finder/reported
  //     field (verified_category_id -> category_id, verified_found_area ->
  //     location_description, verified_description -> description,
  //     verified_name -> document_name_fuzzy).
  // No other code should read these with fallback logic.
  verified_category_id?: string | null;
  verified_name?: string | null;
  /** Legacy plaintext field; new writes leave it null. */
  verified_document_number?: string | null;
  verified_document_number_clues?: Record<string, string | null> | null;
  verified_description?: string | null;
  verified_found_area?: string | null;
  verification_status?: "pending" | "confirmed_as_reported" | "corrected" | "rejected";
  physically_verified_at?: string | null;
}

export interface ItemVerificationChange {
  id: string;
  item_id: string;
  agent_id: string;
  field_name: string;
  original_value: string | null;
  verified_value: string | null;
  reason: string;
  reason_detail: string | null;
  created_at: string;
}

/**
 * BATCH 3 (stage 3B-2) — ONE append-only assignment event, as stored in
 * `item_agent_assignments`.
 *
 * WHY THIS IS NOT IN src/types.ts: that module is the shared domain surface used
 * by routes and DTO builders, and this stage deliberately adds NO public
 * surface. The history is internal to the database/service layer, so its record
 * type lives here next to the other storage projections
 * (ItemVerificationChange, AdminClaimListRow, ...) and is read only through
 * getItemAssignmentHistory().
 *
 * `previous_agent_id` is null for a first assignment. `new_agent_id` is
 * nullable only for a future, separately approved unassignment operation; this
 * stage never writes a null one.
 */
export interface ItemAgentAssignment {
  id: string;
  item_id: string;
  previous_agent_id: string | null;
  new_agent_id: string | null;
  event_type: ItemAssignmentEventType;
  assignment_method: ItemAssignmentMethod;
  trigger_source: ItemAssignmentTriggerSource;
  /** The acting administrator, or null for a system-triggered assignment. */
  actor_id: string | null;
  actor_role: ItemAssignmentActorRole;
  /** The administrator's stated reason; null when no human reason exists. */
  reason: string | null;
  /** Distance evidence in km, present only when the matcher measured one. */
  distance_km: string | null;
  created_at: string;
}

/**
 * The ATTRIBUTION a manual assignment must supply.
 *
 * It exists so a caller cannot write `items.assigned_agent_id` without saying
 * who did it, why, and through which route: `adminUpdateItem()` refuses an
 * assignment that arrives without one. Nothing here is defaulted or invented —
 * the route passes the administrator it already audit-logs and the reason it
 * already requires.
 */
export interface ItemAssignmentEventContext {
  /** The method the assignment used. Must equal `agent_assignment_method` if both are supplied. */
  method: ItemAssignmentMethod;
  triggerSource: ItemAssignmentTriggerSource;
  /** The acting administrator (username or user id). Never a credential. */
  actorId: string;
  actorRole: ItemAssignmentActorRole;
  /** The administrator's non-blank stated reason, or null when none exists. */
  reason?: string | null;
}

/**
 * The fields `adminUpdateItem()` may write.
 *
 * Extracted from that method's previously inline parameter type so its
 * assignment half can take EXACTLY the same shape instead of a restated copy
 * that a later edit could silently diverge from.
 */
export interface AdminItemUpdateFields {
  category_id: string;
  ocr_extracted_number: string | null;
  ocr_extracted_name: string | null;
  document_number_hash: string | null;
  document_name_fuzzy: string | null;
  description: string | null;
  isDescriptionOnly: boolean;
  flaggedForReview: boolean;
  assigned_agent_id?: string;
  agent_assignment_method?: string;
  agent_assignment_distance_km?: string | number | null;
  needs_manual_agent_reassignment?: boolean;
}

/**
 * STAGE 3B-3 — WHAT A COMMITTED MANUAL ASSIGNMENT MUTATION ACTUALLY DID.
 *
 * Returned by `adminUpdateItem()` (for an assignment) and by
 * `adminUnassignAgent()`, from INSIDE the transaction that performed it. The
 * route uses it for two things it cannot safely reconstruct afterwards:
 *
 *   * WHICH event was written, so the notification layer can key on the event
 *     rather than on the item (that key is what lets a second assignment of the
 *     same item be announced at all, while a retry of the same event is still
 *     suppressed); and
 *   * WHO held the item before, so the outgoing agent can be told that
 *     responsibility has changed — a fact the route's own pre-write read can
 *     only guess at once two administrators work at the same moment.
 *
 * `eventType` is never supplied by a caller: it is derived from the mutation.
 */
export interface ItemAssignmentOutcome {
  eventType: ItemAssignmentEventType;
  eventId: string;
  previousAgentId: string | null;
  newAgentId: string | null;
}

/** Why a manual assignment mutation was refused, for status-code mapping. */
export type ItemAssignmentRefusalCode =
  | 'item_not_found'
  | 'custody_blocked'
  | 'no_current_holder'
  | 'holder_changed'
  | 'reason_required'
  | 'unassignment_requires_endpoint';

/**
 * A refusal that is a CORRECT ANSWER, not a failure.
 *
 * The primitive throws this when the request is understandable but not allowed
 * (a custody state that forbids the change, an item that does not exist, a
 * removal with nothing to remove). It is deliberately distinguishable from an
 * infrastructure error so a route can answer 404/409 instead of turning a
 * correct decision into a 500 — and so the error does not get re-wrapped by the
 * generic "Failed to update item by admin." catch, which would hide the reason.
 */
export class ItemAssignmentRefusedError extends Error {
  public readonly code: ItemAssignmentRefusalCode;

  constructor(code: ItemAssignmentRefusalCode, message: string) {
    super(message);
    this.name = 'ItemAssignmentRefusedError';
    this.code = code;
  }
}

export interface Claim {
  id: string; // Handover/release code
  item_id: string;
  owner_phone: string;
  // Category-driven verification answers stored in a JSONB column. The keys
  // depend on the item's category verification profile (e.g. national-id →
  // {lastDigits, fullName, ...}; other-item → {description, ...}); legacy claims
  // may carry pre-profile keys. Never assume a fixed lastDigits/color/lostDetails
  // shape — readers must respect the category profile or treat the record as
  // opaque evidence (see toAgentVerificationEvidence).
  security_answers: Record<string, string>;
  verification_tier: 1 | 2 | 3;
  // pending_settlement: item has been physically handed over (pickup code +
  // handover photo verified) and the payout split is booked in the ledger as
  // 'pending', but the real M-Pesa disbursement has not been sent yet — it
  // waits for settle_at (the dispute window) so a late-arriving dispute can
  // still freeze the claim before money actually moves. 'releasing' is now
  // used only for the brief window while the settlement sweep (or an admin
  // override) is actively sending that disbursement.
  status: "pending_verification" | "pending_payment" | "escrow_held" | "pending_settlement" | "releasing" | "released" | "disputed" | "rejected" | "awaiting_agent_confirmation" | "payment_window_expired" | "refunding" | "refunded";
  owner_id_proof_url: string | null;
  /**
   * AUTHORITATIVE PAYMENT TRUTH (SC-4/SC-6). NULL = no confirmed payment;
   * non-NULL = payment was confirmed by attemptClaimEscrowHold()'s guarded
   * CAS. This — never `payment_reference` — is what "has this claimant
   * actually paid?" must be answered with. See config/claimStatuses.ts.
   */
  paid_at?: string | null;
  /** Provider reference (Daraja receipt / provider invoice id). NOT proof of payment. */
  payment_reference: string | null;
  owner_identifying_details: string | null;
  owner_email?: string | null;
  agent_confirmed_at?: string | null;
  handover_photo_url?: string | null;
  settle_at?: string | null;
  // D-2B-B — durable, queryable human sign-off that a claim's payout may be
  // *initiated*. NULL = no administrator has approved this claim. Approval
  // never changes claim status and is a strictly separate decision from the
  // payout initiation action; `settle_at` still gates the actual money moving.
  // Additive-only: a NULL is read as "never approved", so a row that predates
  // this column is never misread as approved. See schema.ts / adminSettlements.
  settlement_approved_at?: string | null;
  settlement_approved_by?: string | null;
  // BATCH 3 — WHAT that approval covered, written in the same CAS-guarded
  // transaction: the finder+agent total and the payout ledger rows (as canonical
  // `role:id` pairs). Both NULL = an approval recorded before this batch (a
  // legacy approval: reported, never refused, and still bound to its booked
  // ledger rows). Exactly one NULL = unverifiable state, refused at initiation.
  // See config/settlementAuthorizationSnapshot.ts.
  settlement_authorized_total?: string | null;
  settlement_authorized_ledger_ids?: string | null;
  // Set the first (and only) time POST /api/claims/:id/rate succeeds for
  // this claim — see the comment on that route. Without this, the same
  // guessable claim ID could be POSTed to repeatedly to arbitrarily
  // inflate or tank an agent's rating average, since rateAgent() is a
  // simple running average with no built-in dedup.
  agent_rated_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Dispute {
  id: string;
  item_id: string;
  claimant_1_claim_id: string;
  claimant_2_claim_id: string;
  claimant_1_id_proof_url: string;
  claimant_2_id_proof_url: string;
  resolved_by: string | null;
  resolved_claim_id: string | null;
  resolved_at: string | null;
  admin_notes: string | null;
  // SC-3 snapshot: each participant's status and authoritative payment truth
  // as they were immediately before the dispute was filed. Nullable for
  // disputes created before the snapshot existed.
  claimant_1_status_at_dispute?: string | null;
  claimant_2_status_at_dispute?: string | null;
  claimant_1_paid_at_dispute?: string | null;
  claimant_2_paid_at_dispute?: string | null;
  created_at: string;
}

/**
 * D-B2: a KNOWN state/concurrency conflict, as opposed to a genuine server
 * failure. Thrown by resolveDispute() when the dispute was resolved by a
 * concurrent request between this call's read and its compare-and-swap.
 *
 * Deliberately a distinct type so HTTP callers can map it to 409 Conflict
 * instead of funnelling every branch through the generic 500 error handler —
 * the two are not the same thing and must not be conflated.
 */
export class ClaimStateConflictError extends Error {
  readonly conflictCode = 'STATE_CONFLICT';
  constructor(message: string) {
    super(message);
    this.name = 'ClaimStateConflictError';
  }
}

/** A transition that is not present in CLAIM_ALLOWED_TRANSITIONS. */
export class ClaimInvalidTransitionError extends Error {
  readonly conflictCode = 'INVALID_TRANSITION';
  constructor(message: string) {
    super(message);
    this.name = 'ClaimInvalidTransitionError';
  }
}

export interface DisputeEvidence {
  id: string;
  dispute_id: string;
  claim_id: string;
  submitted_by_phone: string;
  evidence_text: string | null;
  evidence_photo_url: string | null;
  created_at: string;
}

// =============================================================================
// PHASE 6D — CLAIMS ADMINISTRATION READ MODEL
// =============================================================================
// Narrow, purpose-built projections for the future Claims Administration
// console. These are READ-ONLY shapes: nothing in this section mutates a claim
// (no UPDATE/INSERT/DELETE, no lifecycle transition, no OTP consumption, no
// payment or dispute side effect).
//
// Deliberately NOT a raw Claim row. The projections below never carry
// `security_answers`, `owner_id_proof_url`, `owner_identifying_details`,
// `owner_email`, `payment_reference` or any OTP/token/pickup-code hash — the
// SELECT column lists simply do not include them, so there is nothing to leak.

/** Server-side filters for the admin claims list. All optional. */
export interface AdminClaimListFilters {
  /** One or more of CLAIM_STATUS_VALUES (config/claimStatuses.ts). */
  statuses?: string[];
  /**
   * Payment truth filter. Derived from `paid_at` ONLY — never from
   * `payment_reference` (SC-4/SC-6).
   */
  hasPaid?: boolean;
  itemId?: string;
  claimId?: string;
  /** Exact claimant phone (E.164-normalised by the caller). Masked in the DTO. */
  claimantPhone?: string;
  createdFrom?: Date;
  createdTo?: Date;
  /**
   * `none`   = the claim's item has no dispute at all
   * `open`   = an unresolved dispute exists on the item
   * `resolved` = the item has at least one resolved dispute
   */
  disputeState?: 'none' | 'open' | 'resolved';
}

export interface AdminClaimListParams {
  filters?: AdminClaimListFilters;
  /** Server-side page size. Defaulted and capped by the data layer. */
  limit?: number;
  offset?: number;
}

/** Bounded page size for the admin claims list. */
export const ADMIN_CLAIMS_DEFAULT_LIMIT = 25;
export const ADMIN_CLAIMS_MAX_LIMIT = 100;

/**
 * Bounded page size for the ADMIN lost-report list (Phase 11A).
 *
 * A separate constant rather than a reuse of the claims limits: the two lists
 * are independent endpoints, and a future tuning of one must not silently move
 * the other. It exists at all because an admin list is a bulk operational read
 * and must never be an unbounded scan of a table that grows with every report.
 */
export const ADMIN_LOST_REPORTS_DEFAULT_LIMIT = 25;
export const ADMIN_LOST_REPORTS_MAX_LIMIT = 100;

// ============================================================================
// GATE C / STAGE C2 — WEBHOOK DELIVERY RECORDS (types shared with the writer,
// the read path and the admin route)
// ============================================================================

/**
 * An ARRIVAL: the facts known when the delivery is first seen. Everything here
 * is already sanitised by the caller through src/config/webhookDeliveries.ts —
 * this layer stores what it is given and never re-interprets a payload.
 */
export interface WebhookDeliveryRecordInput {
  /** Application-generated (`WHD-…`), bounded by WEBHOOK_DELIVERY_ID_MAX. */
  id: string;
  eventCategory: WebhookDeliveryEventCategory;
  eventTopic?: string | null;
  /**
   * `true`  — a challenge was configured and verified for this delivery
   * `false` — a challenge was configured and did NOT verify
   * `null`  — no challenge was configured, so nothing was checked
   */
  authenticated?: boolean | null;
  claimId?: string | null;
  paymentSessionId?: string | null;
  providerInvoiceId?: string | null;
  providerReference?: string | null;
  payloadFingerprint?: string | null;
  diagnostic?: string | null;
  /** Injected for determinism in tests; defaults to now. */
  receivedAt?: Date;
}

/**
 * A SETTLEMENT: what the application decided and what the provider was actually
 * told. `httpStatus` is mandatory because a settled delivery that does not know
 * the status it answered with is not settled — the DDL enforces the same rule.
 */
export interface WebhookDeliverySettlement {
  status: WebhookDeliveryStatus;
  httpStatus: number;
  outcomeCode?: string | null;
  retryable?: boolean | null;
  claimId?: string | null;
  paymentSessionId?: string | null;
  /**
   * The authentication verdict, when one was reached. `undefined` means "not
   * decided" (the request died, or no challenge was configured) and leaves the
   * stored value untouched rather than asserting a check that never happened.
   */
  authenticated?: boolean | null;
  diagnostic?: string | null;
  processedAt?: Date;
}

export interface AdminWebhookDeliveryListParams {
  limit?: number;
  offset?: number;
  /** One or more delivery statuses (closed vocabulary). */
  statuses?: string[];
  eventCategory?: string;
  claimId?: string;
  paymentSessionId?: string;
  providerInvoiceId?: string;
  receivedFrom?: Date;
  receivedTo?: Date;
}

/**
 * A delivery row as read back for administration. `session_resolution` is
 * DERIVED HERE, at read time, and never persisted: the stored HTTP result must
 * stay frozen, while "was this collection eventually reconciled, and by what"
 * is a property of the whole history and can change after the row was written.
 */
export interface AdminWebhookDeliveryRow {
  id: string;
  provider: string;
  event_topic: string | null;
  event_category: string;
  authenticated: boolean | null;
  status: string;
  outcome_code: string | null;
  retryable: boolean | null;
  http_status: number | null;
  claim_id: string | null;
  payment_session_id: string | null;
  provider_invoice_id: string | null;
  provider_reference: string | null;
  payload_fingerprint: string | null;
  diagnostic: string | null;
  received_at: string;
  processed_at: string | null;
  /** True while the delivery never reached a terminal status (INCOMPLETE). */
  is_open: boolean;
  /** Derived, never stored. See deriveWebhookSessionResolution(). */
  session_resolution: WebhookSessionResolution;
}

/**
 * DERIVES "was the underlying payment session resolved, and by what" for one
 * delivery, WITHOUT storing the answer.
 *
 * WHY DERIVED AND NOT A COLUMN. The stored row is a historical fact — "we
 * answered this delivery with this status" — and must never be rewritten. Whether
 * the collection was eventually reconciled is a property of the WHOLE history:
 * it can become true minutes later, via a later delivery or via the recovery
 * sweep. Persisting it would mean mutating a settled row and would let the record
 * of the past change; deriving it at read time keeps both statements true at once.
 *
 * Every branch is conservative:
 *   * silence is `unresolved`, never a success;
 *   * it never returns `no_payment_session` — only the caller knows whether a
 *     session id was recorded at all, so that verdict is assigned there;
 *   * `resolved_by_this_delivery` requires this delivery's OWN status to be
 *     `reconciled` — the canonical confirmation path reported it;
 *   * `already_resolved_before_this_delivery` is used when the session was
 *     confirmed at or before this delivery arrived, i.e. this delivery changed
 *     nothing;
 *   * when the session was confirmed AFTER this delivery arrived, a later
 *     reconciling delivery is looked for; finding none is reported honestly as
 *     `resolved_by_other_recovery` (the status route or the sweep), never as
 *     something this table did.
 */
export function deriveWebhookSessionResolution(input: {
  deliveryStatus: string;
  deliveryReceivedAt: Date | string | null;
  /** `payment_sessions.confirmed_at` for the correlated session, if any. */
  sessionConfirmedAt: Date | string | null;
  /** `received_at` of every delivery in this session whose status is `reconciled`. */
  reconciledDeliveryReceivedAt: Array<Date | string | null>;
}): WebhookSessionResolution {
  if (input.deliveryStatus === 'reconciled') return 'resolved_by_this_delivery';

  const confirmedAt = toMs(input.sessionConfirmedAt);
  if (confirmedAt === null) return 'unresolved';

  const receivedAt = toMs(input.deliveryReceivedAt);
  // No usable arrival time on this row: we cannot say that the resolution came
  // after it, so we report the only fact we do have — it was already resolved.
  if (receivedAt === null || confirmedAt <= receivedAt) {
    return 'already_resolved_before_this_delivery';
  }

  const laterReconciled = input.reconciledDeliveryReceivedAt
    .map((value) => toMs(value))
    .some((value) => value !== null && receivedAt !== null && value >= receivedAt);

  return laterReconciled ? 'resolved_by_later_delivery' : 'resolved_by_other_recovery';
}

/** Epoch millis for a timestamp-ish value; null when it is not a usable time. */
function toMs(value: any): number | null {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  const ms = d.getTime();
  return isNaN(ms) ? null : ms;
}

/** ISO-8601 normaliser that preserves null/undefined instead of inventing a value. */
function toIsoOrNull(value: any): string | null {
  if (value === null || value === undefined || value === '') return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * Builds the dispute context for ONE claim from a narrow dispute projection.
 * The claimant role is derived from the claim id (claimant_1 = original,
 * claimant_2 = contesting — the ordering Phase 5B/6C established and pinned),
 * never from array position.
 *
 * CURRENT vs HISTORICAL is kept strictly separate:
 *  - `is_open` / `resolved_*` describe the dispute NOW.
 *  - `*_at_dispute` describe the Phase 6C snapshot AT DISPUTE CREATION.
 *
 * R1 (`snapshot_incomplete`): an UNRESOLVED dispute whose snapshot columns are
 * both null for this claimant predates the snapshot feature, so the claimant's
 * payment state at dispute creation is UNKNOWN. This is derived from real
 * columns, not invented, and must never be presented as "did not pay".
 */
function buildAdminDisputeContext(dispute: any, claimId: string): AdminClaimDisputeContext {
  const isOriginal = String(dispute.claimant_1_claim_id) === claimId;
  const role: 'original' | 'contesting' = isOriginal ? 'original' : 'contesting';
  const statusAtDispute = (isOriginal ? dispute.claimant_1_status_at_dispute : dispute.claimant_2_status_at_dispute) ?? null;
  const paidAtDispute = toIsoOrNull(isOriginal ? dispute.claimant_1_paid_at_dispute : dispute.claimant_2_paid_at_dispute);
  const isOpen = dispute.resolved_at === null || dispute.resolved_at === undefined;
  return {
    id: String(dispute.id),
    is_open: isOpen,
    resolved_at: toIsoOrNull(dispute.resolved_at),
    resolved_claim_id: dispute.resolved_claim_id ?? null,
    resolved_by: dispute.resolved_by ?? null,
    claimant_role: role,
    claimant_1_claim_id: String(dispute.claimant_1_claim_id ?? ''),
    claimant_2_claim_id: String(dispute.claimant_2_claim_id ?? ''),
    claimant_1_status_at_dispute: dispute.claimant_1_status_at_dispute ?? null,
    claimant_2_status_at_dispute: dispute.claimant_2_status_at_dispute ?? null,
    claimant_1_paid_at_dispute: toIsoOrNull(dispute.claimant_1_paid_at_dispute),
    claimant_2_paid_at_dispute: toIsoOrNull(dispute.claimant_2_paid_at_dispute),
    snapshot_incomplete: isOpen && statusAtDispute === null && paidAtDispute === null,
  };
}

/** Dispute context attached to a claim row (current + Phase 6C snapshot). */
export interface AdminClaimDisputeContext {
  id: string;
  is_open: boolean;
  resolved_at: string | null;
  resolved_claim_id: string | null;
  resolved_by: string | null;
  /** This claim's role in the dispute — never inferred from array position. */
  claimant_role: 'original' | 'contesting';
  claimant_1_claim_id: string;
  claimant_2_claim_id: string;
  /** Phase 6C snapshot: status AT DISPUTE CREATION (null for pre-snapshot rows). */
  claimant_1_status_at_dispute: string | null;
  claimant_2_status_at_dispute: string | null;
  claimant_1_paid_at_dispute: string | null;
  claimant_2_paid_at_dispute: string | null;
  /**
   * R1: true only when this dispute is UNRESOLVED and BOTH snapshot columns for
   * this claimant are null — i.e. the row was created before the Phase 6C
   * snapshot existed. Payment state at dispute creation is then UNKNOWN, and
   * must never be read as "unpaid". Not invented: derived from actual columns.
   */
  snapshot_incomplete: boolean;
}

/**
 * One row of the admin claims list. Every field is selected explicitly and
 * enriched via batched lookups (no N+1), never by spreading a claim row.
 */
export interface AdminClaimListRow {
  id: string;
  item_id: string | null;
  status: string;
  /** AUTHORITATIVE payment truth (ISO timestamp | null). */
  paid_at: string | null;
  verification_tier: number;
  created_at: string;
  updated_at: string;
  agent_confirmed_at: string | null;
  settle_at: string | null;
  /** Raw claimant phone — the DTO masks it; never returned as-is to a client. */
  owner_phone: string;
  item: {
    id: string;
    category_id: string | null;
    status: string;
    is_sensitive_document: boolean;
    flaggedForReview: boolean;
    description: string | null;
    location_description: string | null;
    assigned_agent_id: string | null;
  } | null;
  category: { id: string; name_en: string; name_sw: string } | null;
  agent: { id: string; business_name: string; contact_phone: string } | null;
  dispute: AdminClaimDisputeContext | null;
}

/** Detail adds operational fields the list deliberately omits. */
export interface AdminClaimDetailRow extends AdminClaimListRow {
  /** Presence flags only — never the underlying values. */
  identifying_detail_present: boolean;
  id_proof_present: boolean;
  handover_photo_present: boolean;
  /** Other claims on the same item (dispute context for an admin). */
  sibling_claims: Array<{
    id: string;
    status: string;
    paid_at: string | null;
    owner_phone: string;
    created_at: string;
  }>;
}

export interface LedgerEntry {
  id: string;
  claim_id: string | null;
  item_id: string | null;
  type: "payment_received" | "finder_payout" | "agent_payout" | "platform_fee" | "goodwill_payout" | "refund";
  amount: number;
  phone_or_till: string;
  status: "pending" | "completed" | "failed";
  provider_batch_id?: string | null;
  provider_transaction_id?: string | null;
  /** M-Pesa/provider receipt reference, distinct from IntaSend transaction id. */
  provider_reference?: string | null;
  /** IntaSend file identifier; distinct from the send-money tracking_id. */
  provider_file_id?: string | null;
  /** Immutable agent recipient identity captured when the payout is booked. */
  agent_recipient_id?: string | null;
  failure_reason?: string | null;
  /**
   * E3A — what the PROVIDER did with this row's payout attempt, recorded
   * independently of `status` above. NULL means no submission history is
   * recorded (every pre-existing row) and is treated as unresolved, never as
   * "never submitted". See src/config/payoutOutcomes.ts.
   */
  payout_outcome?: PayoutOutcome | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  admin_user: string;
  action: string;
  details: string;
  created_at: string;
}

export interface LedgerEntrySummary {
  id: string;
  claim_id: string | null;
  type: LedgerEntry["type"];
  amount: LedgerEntry["amount"];
  status: LedgerEntry["status"];
  created_at: LedgerEntry["created_at"];
}

export interface AuditLogSummary {
  id: string;
  action: AuditLog["action"];
  admin_user: AuditLog["admin_user"];
  created_at: AuditLog["created_at"];
  details: string;
}

export interface AdminUser {
  id: string;
  username: string;
  password_hash: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
  totp_secret: string | null;
  totp_enabled: boolean;
  // Staged (unconfirmed) enrollment secret — see schema.ts. NULL unless a setup
  // is in flight. Never used to verify a login code; only /confirm reads it, and
  // only to compute the code the admin is proving they can generate.
  totp_pending_secret: string | null;
  totp_pending_created_at: string | null;
  token_version: number;
}

// --- PARSERS FOR TYPE-SAFETY ---

function parseAdminUser(row: any): AdminUser {
  return {
    id: row.id,
    username: row.username,
    password_hash: row.password_hash,
    full_name: row.full_name,
    is_active: !!row.is_active,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    last_login_at: row.last_login_at ? new Date(row.last_login_at).toISOString() : null,
    totp_secret: row.totp_secret ?? null,
    totp_enabled: !!row.totp_enabled,
    totp_pending_secret: row.totp_pending_secret ?? null,
    totp_pending_created_at: row.totp_pending_created_at
      ? new Date(row.totp_pending_created_at).toISOString()
      : null,
    token_version: row.token_version ?? 1,
  };
}

function parseCategory(row: any): Category {
  return {
    id: row.id,
    name_en: row.name_en,
    // C1-C — `name_sw` is retained bilingual data (see the C1 audit); the product
    // is English-only and the column is not enforced against an empty string, so
    // the read path must never hand back a null for a field typed as `string`.
    // Same defensive shape as public_clue_style / sort_order / is_active below,
    // and the identical `?? ''` the public DTO (services/categoryPublicView.ts)
    // and the claims hydration already apply.
    name_sw: row.name_sw ?? '',
    total_fee: parseFloat(row.total_fee),
    finder_share: parseFloat(row.finder_share),
    agent_share: parseFloat(row.agent_share),
    platform_share: parseFloat(row.platform_share),
    is_sensitive_document: row.is_sensitive_document ?? true,
    is_admin_modified: !!row.is_admin_modified,
    base_fee: row.base_fee !== undefined && row.base_fee !== null ? parseFloat(row.base_fee) : 0,
    complexity_fee: row.complexity_fee !== undefined && row.complexity_fee !== null ? parseFloat(row.complexity_fee) : 0,
    delay_fee: row.delay_fee !== undefined && row.delay_fee !== null ? parseFloat(row.delay_fee) : 0,
    ceiling_percent: row.ceiling_percent !== undefined && row.ceiling_percent !== null ? parseFloat(row.ceiling_percent) : 10,
    replacement_value_reference: row.replacement_value_reference !== undefined && row.replacement_value_reference !== null ? parseFloat(row.replacement_value_reference) : 0,
    pricing_policy_version: Number(row.pricing_policy_version ?? 0),
    finder_pct: row.finder_pct !== undefined && row.finder_pct !== null ? parseFloat(row.finder_pct) : 33,
    agent_pct: row.agent_pct !== undefined && row.agent_pct !== null ? parseFloat(row.agent_pct) : 25,
    platform_pct: row.platform_pct !== undefined && row.platform_pct !== null ? parseFloat(row.platform_pct) : 42,
    finder_reward_cap: row.finder_reward_cap !== undefined && row.finder_reward_cap !== null ? parseFloat(row.finder_reward_cap) : null,
    elevated_review: !!row.elevated_review,
    public_clue_style: row.public_clue_style || "generic",
    // CAT-03 — the canonical display position. Legacy/absent values fall back to
    // 0, which is exactly the column default the migration gives existing rows.
    sort_order: row.sort_order !== undefined && row.sort_order !== null ? Number(row.sort_order) : 0,
    // CAT-04 — `!== false` rather than `!!`: a row from a database that predates
    // the column (or a mock fixture that omits it) must read as ACTIVE, which is
    // also the column default. Only an explicit false deactivates a category.
    is_active: row.is_active !== false,
  };
}

/**
 * CAT-03 (Phase 16.1 Batch 1) — the canonical category ordering comparator.
 *
 * Exactly the ordering `getCategories()` expresses in SQL
 * (`sort_order` ASC, then `id` ASC), applied in memory so the in-memory mock
 * query engine — which does not implement ORDER BY — cannot hand back a
 * different order than Postgres. Total and deterministic: two rows always
 * compare the same way, and `id` (the primary key) is unique, so the result is
 * a strict total order with no dependence on insertion sequence.
 *
 * The `id` tie-break is a plain UTF-16 code-unit comparison rather than
 * `localeCompare`: ordering must not change with the host's locale or ICU data,
 * and it must agree with `Array.prototype.sort()`'s default. In practice this is
 * moot for real data — every canonical id is lowercase kebab-case and admin
 * creation enforces the same shape — but a deterministic comparator should not
 * depend on the machine it runs on.
 */
function compareCategoryOrder(a: Category, b: Category): number {
  const byOrder = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
  if (byOrder !== 0) return byOrder;
  if (a.id === b.id) return 0;
  return a.id < b.id ? -1 : 1;
}

function parseAgent(row: any): Agent {
  return {
    id: row.id,
    business_name: row.business_name,
    contact_phone: row.contact_phone,
    location_address: row.location_address,
    county: row.county ?? null,
    administrative_unit_id: row.administrative_unit_id ?? null,
    // GEO-D+ provenance (two independent axes). Read through the vocabulary
    // guards so a value that is not a recognized/authoritative source degrades
    // to null rather than being surfaced as-is. Legacy rows read back NULL.
    location_source: isAuthoritativeLocationSource(row.location_source) ? row.location_source : null,
    coordinate_source: isCoordinateSource(row.coordinate_source) ? row.coordinate_source : null,
    location_accuracy: row.location_accuracy !== null && row.location_accuracy !== undefined ? parseFloat(row.location_accuracy) : null,
    // PHASE 9D: explicit null checks (not truthiness) so a stored coordinate of
    // exactly 0 is not reported as absent — audit finding C3, fixed on the read
    // path here as well as for items.
    latitude: row.latitude !== null && row.latitude !== undefined ? parseFloat(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? parseFloat(row.longitude) : null,
    mpesa_till_or_paybill: row.mpesa_till_or_paybill,
    payout_method_type: row.payout_method_type || "Till Number",
    status: row.status as any,
    refundable_deposit: parseFloat(row.refundable_deposit),
    national_id_hash: row.national_id_hash,
    rating: row.rating ? parseFloat(row.rating) : 5.0,
    rating_count: row.rating_count || 0,
    needs_manual_geocoding: row.needs_manual_geocoding ?? false,
    // N4 — read both activation axes. A raw Date is normalised to an ISO string
    // here, exactly like every other timestamp on this interface, so a caller
    // never has to know which shape the driver returned.
    email_verified_at: row.email_verified_at ? new Date(row.email_verified_at).toISOString() : null,
    contact_email: row.contact_email || null,
    shop_photo_url: row.shop_photo_url || null,
    id_document_photo_url: row.id_document_photo_url || null,
    warning_count: row.warning_count ? parseInt(row.warning_count, 10) : 0,
    last_warning_reason: row.last_warning_reason || null,
    last_warning_at: row.last_warning_at ? new Date(row.last_warning_at).toISOString() : null,
    terms_accepted_at: row.terms_accepted_at ? new Date(row.terms_accepted_at).toISOString() : null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function parseFoundItem(row: any): FoundItem {
  return {
    id: row.id,
    // `|| null` rather than `|| ""`: an absent category is a MEANINGFUL value
    // ("unclassified") and must not be flattened into an empty-string category
    // id that no row could ever match.
    category_id: row.category_id || null,
    suggested_category_id: row.suggested_category_id ?? null,
    finder_selected_category_id: row.finder_selected_category_id ?? null,
    category_suggestion_confidence: row.category_suggestion_confidence ?? null,
    item_name: row.item_name ?? null,
    found_date: row.found_date ? String(row.found_date).slice(0, 10) : null,
    sensitive_preview_photo_url: row.sensitive_preview_photo_url ?? null,
    reported_document_type: row.reported_document_type ?? null,
    item_attributes: normalizeFoundItemAttributes(row.item_attributes) as Record<string, string>,
    photo_url: row.photo_url || "",
    ocr_extracted_number: row.ocr_extracted_number,
    ocr_extracted_name: row.ocr_extracted_name,
    document_number_hash: row.document_number_hash,
    document_name_fuzzy: row.document_name_fuzzy,
    location_description: row.location_description || "",
    // PHASE 9D: an explicit null/undefined check rather than a truthiness
    // check, so a stored coordinate of exactly 0 reads back as 0 instead of
    // being silently reported as "no coordinate" (audit finding C3).
    latitude: row.latitude !== null && row.latitude !== undefined ? parseFloat(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? parseFloat(row.longitude) : null,
    found_county: row.found_county ?? null,
    administrative_unit_id: row.administrative_unit_id ?? null,
    location_source: isAuthoritativeLocationSource(row.location_source) ? row.location_source : null,
    finder_phone: row.finder_phone || "",
    assigned_agent_id: row.assigned_agent_id ?? null,
    status: row.status as any,
    flaggedForReview: row.flaggedForReview ?? false,
    isDescriptionOnly: row.isDescriptionOnly ?? false,
    description: row.description || null,
    is_sensitive_document: row.is_sensitive_document ?? true,
    rejection_reason: row.rejection_reason || null,
    agent_assignment_method: row.agent_assignment_method || null,
    agent_assignment_distance_km: row.agent_assignment_distance_km ? parseFloat(row.agent_assignment_distance_km) : null,
    needs_manual_agent_reassignment: row.needs_manual_agent_reassignment ?? false,
    finder_email: row.finder_email || null,
    finder_tracking_token_hash: row.finder_tracking_token_hash ?? null,
    finder_tracking_expires_at: row.finder_tracking_expires_at ? new Date(row.finder_tracking_expires_at).toISOString() : null,
    finder_tracking_revoked_at: row.finder_tracking_revoked_at ? new Date(row.finder_tracking_revoked_at).toISOString() : null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    locked_total_fee: row.locked_total_fee ? parseFloat(row.locked_total_fee) : null,
    locked_finder_share: row.locked_finder_share ? parseFloat(row.locked_finder_share) : null,
    locked_agent_share: row.locked_agent_share ? parseFloat(row.locked_agent_share) : null,
    locked_platform_share: row.locked_platform_share ? parseFloat(row.locked_platform_share) : null,
    declared_value: row.declared_value ? parseFloat(row.declared_value) : null,
    fee_ceiling_applied: row.fee_ceiling_applied ?? false,
    verified_category_id: row.verified_category_id ?? null,
    verified_name: row.verified_name ?? null,
    verified_document_number: row.verified_document_number ?? null,
    verified_document_number_clues: row.verified_document_number_clues && typeof row.verified_document_number_clues === "object" && !Array.isArray(row.verified_document_number_clues) ? row.verified_document_number_clues : {},
    verified_description: row.verified_description ?? null,
    verified_found_area: row.verified_found_area ?? null,
    verification_status: row.verification_status ?? "pending",
    physically_verified_at: row.physically_verified_at ? new Date(row.physically_verified_at).toISOString() : null,
    withdrawn_at: row.withdrawn_at ? new Date(row.withdrawn_at).toISOString() : null,
    withdrawal_reason: row.withdrawal_reason ?? null,
    archived_at: row.archived_at ? new Date(row.archived_at).toISOString() : null,
    archive_reason: row.archive_reason ?? null,
  };
}

function parseItemVerificationChange(row: any): ItemVerificationChange {
  return {
    id: row.id,
    item_id: row.item_id,
    agent_id: row.agent_id,
    field_name: row.field_name,
    original_value: row.original_value ?? null,
    verified_value: row.verified_value ?? null,
    reason: row.reason,
    reason_detail: row.reason_detail ?? null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

/**
 * BATCH 3 (3B-2) — one stored assignment event.
 *
 * Read-only normalisation: nothing here reinterprets what was written. A NULL
 * previous holder (first assignment) stays NULL, a NULL reason (automatic
 * assignment) stays NULL, and a NULL distance (no usable coordinates) stays
 * NULL — an absent fact is never upgraded into a default.
 */
function parseItemAgentAssignment(row: any): ItemAgentAssignment {
  return {
    id: row.id,
    item_id: row.item_id,
    previous_agent_id: row.previous_agent_id ?? null,
    new_agent_id: row.new_agent_id ?? null,
    event_type: row.event_type,
    assignment_method: row.assignment_method,
    trigger_source: row.trigger_source,
    actor_id: row.actor_id ?? null,
    actor_role: row.actor_role,
    reason: row.reason ?? null,
    distance_km: row.distance_km === null || row.distance_km === undefined ? null : String(row.distance_km),
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

/**
 * STAGE 3B-6B — is `candidate` strictly LATER than `current`?
 *
 * The tie-break on `id` is not decoration: two events can share a timestamp, and
 * "the newest event" must be a total order or two reads of the same data could
 * disagree about an item's assignment age. Ids sort the same way on PostgreSQL
 * (varchar collation for these generated values) as they do here, and comparing
 * the normalised ISO strings means a driver that returns a Date and one that
 * returns a string still compare identically.
 */
function isLaterAssignmentEvent(candidate: ItemAgentAssignment, current: ItemAgentAssignment): boolean {
  if (candidate.created_at !== current.created_at) {
    return candidate.created_at > current.created_at;
  }
  return candidate.id > current.id;
}

/**
 * Normalise a nullable approval-snapshot column read through either driver.
 *
 * An absent value (or the literal 'undefined'/'null' string the in-memory double
 * produces for a column that was never written) becomes NULL — the legacy
 * approval case. Any OTHER value is preserved verbatim, so a genuinely corrupt
 * snapshot is REFUSED by config/settlementAuthorizationSnapshot.ts rather than
 * being silently downgraded to a legacy approval.
 */
function normaliseSnapshotValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (text === '' || text === 'undefined' || text === 'null') return null;
  return text;
}

function parseClaim(row: any): Claim {
  return {
    id: row.id,
    item_id: row.item_id || "",
    owner_phone: row.owner_phone || "",
    security_answers: row.security_answers as any,
    verification_tier: row.verification_tier as any,
    status: row.status as any,
    owner_id_proof_url: row.owner_id_proof_url,
    paid_at: row.paid_at ? new Date(row.paid_at).toISOString() : null,
    payment_reference: row.payment_reference,
    owner_identifying_details: row.owner_identifying_details || null,
    owner_email: row.owner_email || null,
    agent_confirmed_at: row.agent_confirmed_at ? new Date(row.agent_confirmed_at).toISOString() : null,
    handover_photo_url: row.handover_photo_url || null,
    settle_at: row.settle_at ? new Date(row.settle_at).toISOString() : null,
    settlement_approved_at: row.settlement_approved_at ? new Date(row.settlement_approved_at).toISOString() : null,
    settlement_approved_by: row.settlement_approved_by ?? null,
    // NUMERIC arrives as a string from PostgreSQL and as a number/string from
    // the in-memory double; both are normalised to the string NUMERIC form so a
    // caller never has to guess which it received. The double represents a column
    // that was never written as the literal 'undefined'/'null' string, which is
    // normalised back to NULL here; any OTHER unreadable value is preserved so the
    // payout gate can refuse it rather than silently treating it as legacy.
    settlement_authorized_total: normaliseSnapshotValue(row.settlement_authorized_total),
    settlement_authorized_ledger_ids: normaliseSnapshotValue(row.settlement_authorized_ledger_ids),
    agent_rated_at: row.agent_rated_at ? new Date(row.agent_rated_at).toISOString() : null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function parseDispute(row: any): Dispute {
  return {
    id: row.id,
    item_id: row.item_id || "",
    claimant_1_claim_id: row.claimant_1_claim_id || "",
    claimant_2_claim_id: row.claimant_2_claim_id || "",
    claimant_1_id_proof_url: row.claimant_1_id_proof_url || "",
    claimant_2_id_proof_url: row.claimant_2_id_proof_url || "",
    resolved_by: row.resolved_by,
    resolved_claim_id: row.resolved_claim_id,
    resolved_at: row.resolved_at ? new Date(row.resolved_at).toISOString() : null,
    admin_notes: row.admin_notes,
    claimant_1_status_at_dispute: row.claimant_1_status_at_dispute ?? null,
    claimant_2_status_at_dispute: row.claimant_2_status_at_dispute ?? null,
    claimant_1_paid_at_dispute: row.claimant_1_paid_at_dispute ? new Date(row.claimant_1_paid_at_dispute).toISOString() : null,
    claimant_2_paid_at_dispute: row.claimant_2_paid_at_dispute ? new Date(row.claimant_2_paid_at_dispute).toISOString() : null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function parseDisputeEvidence(row: any): DisputeEvidence {
  return {
    id: row.id,
    dispute_id: row.dispute_id || "",
    claim_id: row.claim_id || "",
    submitted_by_phone: row.submitted_by_phone,
    evidence_text: row.evidence_text,
    evidence_photo_url: row.evidence_photo_url,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function parseLedgerEntry(row: any): LedgerEntry {
  return {
    id: row.id,
    claim_id: row.claim_id,
    item_id: row.item_id,
    type: row.type as any,
    amount: parseFloat(row.amount),
    phone_or_till: row.phone_or_till || "",
    status: row.status as any,
    provider_batch_id: row.provider_batch_id || null,
    provider_transaction_id: row.provider_transaction_id || null,
    provider_reference: row.provider_reference || null,
    provider_file_id: row.provider_file_id || null,
    agent_recipient_id: row.agent_recipient_id || null,
    failure_reason: row.failure_reason || null,
    // E3A — normalized to a real vocabulary value or null. An unrecognized
    // stored value (impossible through this codebase, but not through a manual
    // SQL edit) reads as null = "unknown history" = fail closed, never as
    // "safe to submit".
    payout_outcome: isPayoutOutcome(row.payout_outcome) ? row.payout_outcome : null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

/**
 * BATCH 1B — THE FAILURE REASON A CONFIRMED PAYOUT MUST KEEP.
 *
 * confirmPayoutVerified() completes a leg from provider evidence. Doing so used
 * to null the row's `failure_reason` whenever the caller supplied none — and the
 * caller normally supplies none, because "the transfer completed" needs no
 * excuse. That silently destroyed evidence the row already carried, most
 * importantly the diagnostic src/server.ts records on a row whose submission
 * outcome was INCONCLUSIVE ('accepted' / 'unknown'), which are precisely the
 * rows this method exists to resolve.
 *
 * The rule:
 *   * a NEW non-blank string REPLACES the stored reason — the only case in which
 *     this application holds positive, later evidence to record;
 *   * null / undefined / blank / non-string is "no new evidence" and RETAINS the
 *     existing value, however old;
 *   * a row that never had one still ends up with null (never '').
 *
 * The caller's original string is returned untouched when it is used:
 * `failure_reason` is human-readable audit text, and trimming it here would
 * silently rewrite evidence. Only the emptiness TEST trims.
 */
function failureReasonAfterCompletion(
  supplied: string | null | undefined,
  existing: string | null | undefined,
): string | null {
  if (typeof supplied === 'string' && supplied.trim() !== '') return supplied;
  return existing ?? null;
}

function parseAuditLog(row: any): AuditLog {
  return {
    id: row.id,
    admin_user: row.admin_user || "",
    action: row.action || "",
    details: row.details || "",
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

async function signFoundItem(item: FoundItem): Promise<FoundItem> {
  if (!item) return item;
  const [signedPhotoUrl, signedSensitivePreviewUrl] = await Promise.all([
    item.photo_url ? getSignedPhotoUrl(item.photo_url) : Promise.resolve(item.photo_url),
    item.sensitive_preview_photo_url ? getSignedPhotoUrl(item.sensitive_preview_photo_url) : Promise.resolve(item.sensitive_preview_photo_url ?? null),
  ]);
  return { ...item, photo_url: signedPhotoUrl, sensitive_preview_photo_url: signedSensitivePreviewUrl };
}

async function signClaim(claim: Claim): Promise<Claim> {
  if (claim && claim.owner_id_proof_url) {
    const signedUrl = await getSignedPhotoUrl(claim.owner_id_proof_url);
    return { ...claim, owner_id_proof_url: signedUrl };
  }
  return claim;
}

async function signDispute(dispute: Dispute): Promise<Dispute> {
  if (!dispute) return dispute;
  let updated = { ...dispute };
  if (dispute.claimant_1_id_proof_url) {
    updated.claimant_1_id_proof_url = await getSignedPhotoUrl(dispute.claimant_1_id_proof_url);
  }
  if (dispute.claimant_2_id_proof_url) {
    updated.claimant_2_id_proof_url = await getSignedPhotoUrl(dispute.claimant_2_id_proof_url);
  }
  return updated;
}

// ---------------------------------------------------------------------------
// LOST-ITEM REPORT (Phase 9A)
// ---------------------------------------------------------------------------
// The persisted shape of a lost report. See the `lost_reports` comment in
// schema.ts for the field-by-field rationale. NOTE: `document_number_hash` is
// the PROTECTED identifier — it must never be handed to a client DTO; use
// services/lostReportView.ts, which omits it.
export interface LostReport {
  id: string;
  customer_id: string;
  /**
   * PHASE 16.1 (BATCH 1) — NULLABLE, and the type says so.
   *
   * `null` means UNCLASSIFIED: the reporter did not choose a category, or an
   * administrator deliberately returned the report to unclassified. It is a
   * MISSING classification, not an invalid one — a category that IS supplied is
   * still validated against the live active taxonomy before it reaches storage.
   * Category-dependent matching is deferred until this becomes non-null (see
   * services/lostReportMatching.ts).
   */
  category_id: string | null;
  /**
   * PHASE 16.1 (BATCH 1) — the name the reporter typed.
   *
   * Optional in the TYPE only so every pre-Batch-1 report (and every test
   * fixture written before the field existed) stays valid; the create route
   * requires it for a NEW report.
   */
  item_name?: string | null;
  /** PHASE 16.1 (BATCH 1) — optional lost-report photo; null when none was given. */
  photo_url?: string | null;
  status: string;
  county: string;
  administrative_unit_id?: string | null;
  // GEO-D+ — how the required county/sub-county was established (see
  // services/locationProvenance.ts). Null for legacy/unknown rows.
  location_source?: LocationSource | null;
  location_area: string;
  location_landmark: string | null;
  lost_at_from: string;
  lost_at_to: string | null;
  brand: string | null;
  model: string | null;
  colour: string | null;
  material: string | null;
  description: string | null;
  distinctive_marks: string | null;
  document_type: string | null;
  document_number_hash: string | null;
  created_at: string;
  updated_at: string;
  withdrawn_at?: string | Date | null;
  withdrawn_by?: string | null;
  withdrawal_reason?: string | null;
  archived_at?: string | null;
}

// Normalizes a raw row (real Postgres returns Date objects for timestamptz;
// the in-memory mock returns whatever it was given) into ISO strings, mirroring
// parseFoundItem. Column order/whitespace is never trusted — every field is
// read by name.
function parseLostReport(row: any): LostReport {
  const iso = (value: any): string | null => {
    if (!value) return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d.toISOString();
  };
  return {
    id: row.id,
    customer_id: row.customer_id,
    // Preserved verbatim: NULL stays NULL because "unclassified" is a real,
    // reportable state — not an absent value to be coerced into ''.
    category_id: row.category_id ?? null,
    item_name: row.item_name ?? null,
    photo_url: row.photo_url ?? null,
    status: row.status,
    county: row.county,
    administrative_unit_id: row.administrative_unit_id ?? null,
    location_source: isAuthoritativeLocationSource(row.location_source) ? row.location_source : null,
    location_area: row.location_area,
    location_landmark: row.location_landmark ?? null,
    lost_at_from: iso(row.lost_at_from) || "",
    lost_at_to: iso(row.lost_at_to),
    brand: row.brand ?? null,
    model: row.model ?? null,
    colour: row.colour ?? null,
    material: row.material ?? null,
    description: row.description ?? null,
    distinctive_marks: row.distinctive_marks ?? null,
    document_type: row.document_type ?? null,
    document_number_hash: row.document_number_hash ?? null,
    created_at: iso(row.created_at) || new Date().toISOString(),
    updated_at: iso(row.updated_at) || new Date().toISOString(),
    archived_at: iso(row.archived_at),
  };
}

/**
 * The ids of the CANONICAL seeded categories (Phase 16.1 Batch 2 — CAT-08).
 *
 * WHY THIS EXISTS: the DELETE policy has to distinguish "this is one of the 46
 * baseline categories the platform ships with" (which must never be physically
 * deleted — it is deactivated instead) from "this is an administrator-created
 * category" (which may be deleted when nothing references it).
 *
 * It is derived from — not a copy of — the ONE canonical seed: the seed array is
 * declared inside syncDefaultCategories() (the single definition of the baseline
 * category set), and that method publishes the ids here as its first action on
 * every boot. There is deliberately no second 46-id array anywhere in the
 * repository, and no config file to drift out of step with the seed.
 *
 * FAIL-SAFE: while this is still `null` — i.e. before a sync has run — every id
 * is treated as canonical, so a category can never be physically deleted merely
 * because the application does not yet know which ids the seed defines. In a
 * running deployment syncDefaultCategories() completes during startup, before
 * the server begins accepting requests, so the real set is always in place.
 */
let canonicalCategoryIds: ReadonlySet<string> | null = null;

/**
 * Is this a Postgres UNIQUE violation (SQLSTATE 23505)?
 *
 * WHY THIS HELPER EXISTS — a real defect N6 found while building the rate limit.
 *
 * Drizzle does not surface a driver error unchanged: it re-throws it wrapped in a
 * `DrizzleQueryError`, so the SQLSTATE lives on `error.cause.code` and
 * `error.code` is undefined. A handler written as `error.code === '23505'`
 * therefore NEVER matches — in tests and in production alike — and the
 * duplicate-handling path it guards becomes dead code.
 *
 * The failure mode is not a crash, which is why it survived N5: the surrounding
 * catch simply rethrows, the caller treats the write as failed, and (on the
 * notification path) NO message is sent. That is fail-closed and therefore safe,
 * but a routine concurrent-duplicate race would drop legitimate notifications
 * instead of deduplicating them.
 *
 * The `cause.code` form is the convention already used elsewhere in this
 * codebase (routes/claims.ts, routes/lostReports.ts); this centralises it and
 * adds a message fallback for drivers that surface the constraint name but no
 * code.
 */
function isUniqueViolation(error: any): boolean {
  if (!error) return false;
  if (error.code === '23505') return true;
  if (error.cause && error.cause.code === '23505') return true;
  // Some driver/ORM combinations preserve only the message, which names the
  // constraint. Checked last so a structured code always wins.
  const message = String(error.message || (error.cause && error.cause.message) || '');
  return /duplicate key value violates unique constraint/i.test(message);
}

// -----------------------------------------------------------------------------
// D-1B — CUSTOMER OTP ATTEMPT CAS.
//
// `incrementCustomerOtpAttempts` counts a WRONG one-time code with a
// compare-and-swap loop rather than a read-modify-write. The loop needs a bound
// so a pathologically contended challenge cannot spin: this is how many times a
// caller re-reads and retries before failing CLOSED (reporting the ceiling)
// instead of writing an uncounted attempt. It is generous relative to the real
// concurrency of a single six-digit challenge, and it is a retry bound only —
// it changes no policy value and no customer-facing behaviour.
// -----------------------------------------------------------------------------
const CUSTOMER_OTP_ATTEMPT_CAS_ROUNDS = 8;

// -----------------------------------------------------------------------------
// D-1F — CUSTOMER IDENTITY-CHANGE ATTEMPT CAS.
//
// The SAME bounded compare-and-swap retry as the customer-OTP counter above,
// applied to the identity-change counter, for the same reason: an absolute
// read-modify-write lets two concurrent wrong codes read the same total and both
// write the same successor, so N simultaneous guesses can spend fewer than N of
// the five-guess allowance. That counter IS the defence against walking a
// six-digit space inside the 30-minute TTL, so a ceiling that a parallel burst can
// outrun is not a ceiling.
//
// The bound is deliberately the same value as the OTP counter's: the contention
// profile of one six-digit challenge is identical. It is a SEPARATE constant so
// the two counters' worst-case latency can be tuned independently, and like its
// sibling it is a retry bound only — it changes no policy value, and no
// customer-facing behaviour.
// -----------------------------------------------------------------------------
const CUSTOMER_IDENTITY_CHANGE_ATTEMPT_CAS_ROUNDS = 8;

/**
 * BATCH 3 — raised inside approveSettlement()'s transaction when the claim's
 * payout rows cannot be described unambiguously. Throwing is deliberate: it
 * aborts the transaction, so the approval CAS performed moments earlier is
 * rolled back and NO approval is recorded. The catch maps it to the
 * `payout_ledger_unreadable` refusal.
 */
class SettlementAuthorizationSnapshotUnreadable extends Error {
  constructor(readonly reason: string) {
    super(`settlement authorization snapshot unreadable: ${reason}`);
    this.name = 'SettlementAuthorizationSnapshotUnreadable';
  }
}

// Thrown by provisionSecondAdmin() so the HTTP layer can map the failure to
// an intentional client status (400/403/409) instead of a generic 500.
export class ProvisionAdminError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Application-wide advisory-lock key for one-time administrator provisioning.
// Arbitrary but fixed: it must not collide with any other pg_advisory_* key
// used by this database. It serialises concurrent provisioning attempts so two
// callers cannot both observe "exactly one administrator exists" and both
// insert (which would create a third administrator and break the one-time
// guarantee). The lock is transaction-scoped (pg_advisory_xact_*): released
// automatically on commit or rollback, so a failed attempt can never leave a
// stale lock behind.
const PROVISION_ADMIN_ADVISORY_LOCK_KEY = 7654321;

class DatabaseEngine {
  constructor() {}

  // --- QUERY & WRITE FUNCTIONS ---
  
  // PHASE 16.1 BATCH 2 (CAT-02) — DURABLE ADMIN EDITS.
  //
  // This startup sync is now INSERT-ONLY for existing rows. An earlier version
  // reconciled every non-admin-modified row back to the seed on each boot, which
  // meant an administrator's rename or re-price of a seeded category was
  // silently reverted the next time the server restarted unless they had also
  // ticked the flat-fee override. The canonical seed is still the source of:
  //   * the initial category set,
  //   * recovery of a genuinely MISSING canonical category, and
  //   * the baseline defaults used for that insert.
  // but once a row exists its persisted values belong to the administrator and
  // are never overwritten by the seed again.
  //
  // `is_admin_modified` is deliberately NOT removed and NOT repurposed: it still
  // means exactly what it always meant for the fee engine (true → use the flat
  // total_fee/finder_share/... override instead of computing from base/
  // complexity/delay). Only its use as a boot-reconciliation switch is gone.
  //
  // The sort_order restore below is not a value reconciliation: order is not
  // administrator-editable (there is no reorder UI), so a canonical category's
  // display position is still maintained from the seed.
  //
  // CAT-03 (Phase 16.1 Batch 1): the array order below is ALSO the canonical
  // display order — each entry's `sort_order` is its 1-based position here, and
  // getCategories() orders by it. Reordering this list is therefore a
  // user-visible change, and adding an entry at the end is the correct place for
  // a new baseline category.
  public async syncDefaultCategories(): Promise<void> {
    const list = [
      {
        id: "national-id",
        name_en: "National ID Card",
        name_sw: "Kitambulisho cha Kitaifa",
        total_fee: 400,
        finder_share: 160,
        agent_share: 128,
        platform_share: 112,
        is_sensitive_document: true,
      },
      {
        id: "passport",
        name_en: "Travelling Passport",
        name_sw: "Pasipoti ya Kusafiria",
        total_fee: 2500,
        finder_share: 1000,
        agent_share: 800,
        platform_share: 700,
        is_sensitive_document: true,
      },
      {
        id: "student-id",
        name_en: "Student ID",
        name_sw: "Kitambulisho cha Mwanafunzi",
        total_fee: 250,
        finder_share: 100,
        agent_share: 80,
        platform_share: 70,
        is_sensitive_document: true,
        // Student IDs are disproportionately likely to belong to a minor —
        // route every one through admin review before it's publicly
        // searchable, on top of the standard sensitive-document masking.
        elevated_review: true,
      },
      {
        id: "cash-money",
        name_en: "Cash / Money Found",
        name_sw: "Pesa Taslimu Iliyopatikana",
        total_fee: 300,
        finder_share: 120,
        agent_share: 96,
        platform_share: 84,
        // Sensitive so the photo is never shown publicly, and requires
        // admin review before listing — a publicly-known amount is itself
        // an obvious fraud target ("KSh 47,000 found"), so the actual sum
        // is only ever recorded privately (via the finder's optional
        // declared-value field) and verified by the agent, never published.
        is_sensitive_document: true,
        elevated_review: true,
      },
      {
        id: "driving-licence",
        name_en: "Kenya Driving Licence (Smart DL)",
        name_sw: "Leseni ya Udereva (Smart DL)",
        total_fee: 1000,
        finder_share: 400,
        agent_share: 320,
        platform_share: 280,
        is_sensitive_document: true,
      },
      {
        id: "atm-credit-card",
        name_en: "ATM / Credit Card",
        name_sw: "Kadi ya ATM / Credit",
        total_fee: 400,
        finder_share: 160,
        agent_share: 128,
        platform_share: 112,
        is_sensitive_document: true,
      },
      {
        id: "kra-nhif-nssf",
        name_en: "KRA PIN / NHIF (SHA) / NSSF Card",
        name_sw: "Kadi ya KRA PIN / NHIF (SHA) / NSSF",
        total_fee: 200,
        finder_share: 80,
        agent_share: 64,
        platform_share: 56,
        is_sensitive_document: true,
      },
      {
        id: "vehicle-logbook",
        name_en: "Vehicle Logbook",
        name_sw: "Kitabu cha Gari (Logbook)",
        total_fee: 1800,
        finder_share: 720,
        agent_share: 576,
        platform_share: 504,
        is_sensitive_document: true,
      },
      {
        id: "number-plate",
        name_en: "Number Plate (Single/Pair)",
        name_sw: "Bamba la Nambari ya Gari",
        total_fee: 700,
        finder_share: 280,
        agent_share: 224,
        platform_share: 196,
        is_sensitive_document: true,
      },
      {
        id: "birth-certificate",
        name_en: "Birth Certificate",
        name_sw: "Cheti cha Kuzaliwa",
        total_fee: 300,
        finder_share: 120,
        agent_share: 96,
        platform_share: 84,
        is_sensitive_document: true,
      },
      {
        id: "academic-certificate",
        name_en: "Job Portfolio / Academic Certificate",
        name_sw: "Cheti cha Kazi / Vyeti vya Masomo",
        total_fee: 800,
        finder_share: 320,
        agent_share: 256,
        platform_share: 224,
        is_sensitive_document: true,
      },
      {
        id: "title-deed",
        name_en: "Title Deed / Land Document",
        name_sw: "Hati ya Kumiliki Ardhi",
        total_fee: 2500,
        finder_share: 1000,
        agent_share: 800,
        platform_share: 700,
        is_sensitive_document: true,
      },
      {
        id: "wallet-with-contents",
        name_en: "Wallet with Contents (cards/IDs inside)",
        name_sw: "Pochi yenye Vitu Ndani (kadi/vitambulisho)",
        total_fee: 700,
        finder_share: 280,
        agent_share: 224,
        platform_share: 196,
        is_sensitive_document: true,
      },
      {
        id: "bag-with-documents",
        name_en: "Bag/Backpack (with documents inside)",
        name_sw: "Mfuko/Begi (lenye hati ndani)",
        total_fee: 600,
        finder_share: 240,
        agent_share: 192,
        platform_share: 168,
        is_sensitive_document: true,
      },
      {
        id: "id-lanyard-badge",
        name_en: "ID Lanyard & Corporate Badge",
        name_sw: "Kamba ya Kitambulisho na Beji ya Kazi",
        total_fee: 150,
        finder_share: 60,
        agent_share: 48,
        platform_share: 42,
        is_sensitive_document: true,
      },
      {
        id: "work-permit-visa",
        name_en: "Work Permit / Alien ID / Visa Document",
        name_sw: "Kibali cha Kazi / Kitambulisho cha Mgeni / Visa",
        total_fee: 2000,
        finder_share: 800,
        agent_share: 640,
        platform_share: 560,
        is_sensitive_document: true,
      },
      {
        id: "insurance-document",
        name_en: "Insurance Document / Cover Note",
        name_sw: "Hati ya Bima",
        total_fee: 500,
        finder_share: 200,
        agent_share: 160,
        platform_share: 140,
        is_sensitive_document: true,
      },
      {
        id: "other-document",
        name_en: "Other (describe it) — Sensitive Document",
        name_sw: "Nyingine (ieleze) — Hati Nyeti",
        total_fee: 300,
        finder_share: 120,
        agent_share: 96,
        platform_share: 84,
        is_sensitive_document: true,
      },
      {
        id: "smartphone",
        name_en: "Smart Phone",
        name_sw: "Simu Janja (Smartphone)",
        total_fee: 2000,
        finder_share: 800,
        agent_share: 640,
        platform_share: 560,
        is_sensitive_document: false,
      },
      {
        id: "feature-phone",
        name_en: "Mulika Mwizi Phone",
        name_sw: "Simu ya Mulika Mwizi",
        total_fee: 500,
        finder_share: 200,
        agent_share: 160,
        platform_share: 140,
        is_sensitive_document: false,
      },
      {
        id: "tablet",
        name_en: "Tablet",
        name_sw: "Kishikwambi (Tablet)",
        total_fee: 2500,
        finder_share: 1000,
        agent_share: 800,
        platform_share: 700,
        is_sensitive_document: false,
      },
      {
        id: "laptop",
        name_en: "Laptop",
        name_sw: "Kompyuta Mpakato (Laptop)",
        total_fee: 4000,
        finder_share: 1600,
        agent_share: 1280,
        platform_share: 1120,
        is_sensitive_document: false,
      },
      {
        id: "smartwatch",
        name_en: "Watch / Smartwatch",
        name_sw: "Saa ya Mkono / Smartwatch",
        total_fee: 1000,
        finder_share: 400,
        agent_share: 320,
        platform_share: 280,
        is_sensitive_document: false,
      },
      {
        id: "wireless-earphones",
        name_en: "Wireless Earphones / AirPods",
        name_sw: "Vipokea Sauti visivyo na Waya",
        total_fee: 600,
        finder_share: 240,
        agent_share: 192,
        platform_share: 168,
        is_sensitive_document: false,
      },
      {
        id: "headphones",
        name_en: "Headphones",
        name_sw: "Vipokea Sauti (Headphones)",
        total_fee: 500,
        finder_share: 200,
        agent_share: 160,
        platform_share: 140,
        is_sensitive_document: false,
      },
      {
        id: "usb-cable",
        name_en: "USB Cable",
        name_sw: "Kamba ya USB",
        total_fee: 200,
        finder_share: 80,
        agent_share: 64,
        platform_share: 56,
        is_sensitive_document: false,
      },
      {
        id: "phone-charger",
        name_en: "Smartphone Charger",
        name_sw: "Chaja ya Simu",
        total_fee: 300,
        finder_share: 120,
        agent_share: 96,
        platform_share: 84,
        is_sensitive_document: false,
      },
      {
        id: "powerbank",
        name_en: "Powerbank",
        name_sw: "Powerbank",
        total_fee: 500,
        finder_share: 200,
        agent_share: 160,
        platform_share: 140,
        is_sensitive_document: false,
      },
      {
        id: "flash-drive-hdd",
        name_en: "USB Flash Drive / External Hard Drive",
        name_sw: "Flash Drive / Hard Drive ya Nje",
        total_fee: 600,
        finder_share: 240,
        agent_share: 192,
        platform_share: 168,
        is_sensitive_document: false,
      },
      {
        id: "camera",
        name_en: "Camera (standalone)",
        name_sw: "Kamera",
        total_fee: 1500,
        finder_share: 600,
        agent_share: 480,
        platform_share: 420,
        is_sensitive_document: false,
      },
      {
        id: "gaming-console",
        name_en: "Gaming Console / Controller",
        name_sw: "Kifaa cha Michezo (Gaming Console)",
        total_fee: 1500,
        finder_share: 600,
        agent_share: 480,
        platform_share: 420,
        is_sensitive_document: false,
      },
      {
        id: "memory-card",
        name_en: "Memory Card / SD Card",
        name_sw: "Kadi ya Kumbukumbu (Memory/SD Card)",
        total_fee: 250,
        finder_share: 100,
        agent_share: 80,
        platform_share: 70,
        is_sensitive_document: false,
      },
      {
        id: "empty-wallet",
        name_en: "Empty Wallet",
        name_sw: "Pochi Tupu",
        total_fee: 300,
        finder_share: 120,
        agent_share: 96,
        platform_share: 84,
        is_sensitive_document: false,
      },
      {
        id: "bunch-of-keys",
        name_en: "Bunch of Keys",
        name_sw: "Mfungu wa Funguo",
        total_fee: 500,
        finder_share: 200,
        agent_share: 160,
        platform_share: 140,
        is_sensitive_document: false,
      },
      {
        id: "single-key",
        name_en: "Single Key",
        name_sw: "Ufunguo Mmoja",
        total_fee: 200,
        finder_share: 80,
        agent_share: 64,
        platform_share: 56,
        is_sensitive_document: false,
      },
      {
        id: "padlock",
        name_en: "Padlock",
        name_sw: "Kufuli",
        total_fee: 200,
        finder_share: 80,
        agent_share: 64,
        platform_share: 56,
        is_sensitive_document: false,
      },
      {
        id: "optical-sunglasses",
        name_en: "Optical Glasses & Sunglasses",
        name_sw: "Miwani ya Macho na Jua",
        total_fee: 800,
        finder_share: 320,
        agent_share: 256,
        platform_share: 224,
        is_sensitive_document: false,
      },
      {
        id: "umbrella",
        name_en: "Umbrella",
        name_sw: "Mwavuli",
        total_fee: 200,
        finder_share: 80,
        agent_share: 64,
        platform_share: 56,
        is_sensitive_document: false,
      },
      {
        id: "jewelry",
        name_en: "Jewelry (rings, necklaces, bracelets)",
        name_sw: "Vito (pete, mikufu, bangili)",
        total_fee: 1500,
        finder_share: 600,
        agent_share: 480,
        platform_share: 420,
        is_sensitive_document: false,
      },
      {
        id: "bicycle",
        name_en: "Bicycle / Scooter",
        name_sw: "Baiskeli / Skuta",
        total_fee: 2500,
        finder_share: 1000,
        agent_share: 800,
        platform_share: 700,
        is_sensitive_document: false,
      },
      {
        id: "bag-no-docs",
        name_en: "Bag (without documents)",
        name_sw: "Mfuko/Mkoba (bila hati)",
        total_fee: 200,
        finder_share: 80,
        agent_share: 64,
        platform_share: 56,
        is_sensitive_document: false,
      },
      {
        id: "bible",
        name_en: "Bible",
        name_sw: "Biblia",
        total_fee: 300,
        finder_share: 120,
        agent_share: 96,
        platform_share: 84,
        is_sensitive_document: false,
      },
      {
        id: "school-book",
        name_en: "School Test Book / Exercise Book",
        name_sw: "Kitabu cha Mazoezi/Shule",
        total_fee: 150,
        finder_share: 60,
        agent_share: 48,
        platform_share: 42,
        is_sensitive_document: false,
      },
      {
        id: "novel",
        name_en: "Novel",
        name_sw: "Riwaya",
        total_fee: 250,
        finder_share: 100,
        agent_share: 80,
        platform_share: 70,
        is_sensitive_document: false,
      },
      {
        id: "notebook-diary",
        name_en: "Notebook / Diary / Planner",
        name_sw: "Daftari / Shajara / Planner",
        total_fee: 350,
        finder_share: 140,
        agent_share: 112,
        platform_share: 98,
        is_sensitive_document: false,
      },
      {
        id: "other-item",
        name_en: "Other (describe it) — Non-Document Item",
        name_sw: "Nyingine (ieleze) — Kitu Kisicho Hati",
        total_fee: 500,
        finder_share: 165,
        agent_share: 125,
        platform_share: 210,
        is_sensitive_document: false,
      },
      // Additional everyday categories. Fees are affordable starting points;
      // the Admin can revise the category amount before new reports are priced.
      { id: "office-access-card", name_en: "Office / Building Access Card", name_sw: "", total_fee: 150, finder_share: 49.5, agent_share: 37.5, platform_share: 63, is_sensitive_document: true },
      { id: "sim-card", name_en: "SIM Card / SIM Pack", name_sw: "", total_fee: 100, finder_share: 33, agent_share: 25, platform_share: 42, is_sensitive_document: true },
      { id: "vehicle-key-fob", name_en: "Vehicle Keys / Remote Key Fob", name_sw: "", total_fee: 300, finder_share: 99, agent_share: 75, platform_share: 126, is_sensitive_document: false },
      { id: "helmet", name_en: "Motorcycle / Bicycle Helmet", name_sw: "", total_fee: 200, finder_share: 66, agent_share: 50, platform_share: 84, is_sensitive_document: false },
      { id: "router-mifi", name_en: "Router / MiFi / Modem", name_sw: "", total_fee: 300, finder_share: 99, agent_share: 75, platform_share: 126, is_sensitive_document: false },
      { id: "computer-accessory", name_en: "Computer Accessories / Adapter", name_sw: "", total_fee: 150, finder_share: 49.5, agent_share: 37.5, platform_share: 63, is_sensitive_document: false },
      { id: "desktop-computer", name_en: "Desktop Computer / Monitor", name_sw: "", total_fee: 500, finder_share: 165, agent_share: 125, platform_share: 210, is_sensitive_document: false },
      { id: "printer-scanner", name_en: "Printer / Scanner", name_sw: "", total_fee: 400, finder_share: 132, agent_share: 100, platform_share: 168, is_sensitive_document: false },
      { id: "clothing-uniform", name_en: "Clothing / Jacket / Uniform", name_sw: "", total_fee: 150, finder_share: 49.5, agent_share: 37.5, platform_share: 63, is_sensitive_document: false },
      { id: "shoes-footwear", name_en: "Shoes / Footwear", name_sw: "", total_fee: 150, finder_share: 49.5, agent_share: 37.5, platform_share: 63, is_sensitive_document: false },
      { id: "sports-equipment", name_en: "Sports / Recreational Equipment", name_sw: "", total_fee: 250, finder_share: 82.5, agent_share: 62.5, platform_share: 105, is_sensitive_document: false },
      { id: "musical-instrument", name_en: "Musical Instrument", name_sw: "", total_fee: 350, finder_share: 115.5, agent_share: 87.5, platform_share: 147, is_sensitive_document: false },
      { id: "tools-toolkit", name_en: "Tools / Tool Kit", name_sw: "", total_fee: 250, finder_share: 82.5, agent_share: 62.5, platform_share: 105, is_sensitive_document: false },
      { id: "water-bottle-flask", name_en: "Water Bottle / Flask / Lunchbox", name_sw: "", total_fee: 100, finder_share: 33, agent_share: 25, platform_share: 42, is_sensitive_document: false },
      { id: "suitcase-luggage", name_en: "Suitcase / Travel Luggage", name_sw: "", total_fee: 300, finder_share: 99, agent_share: 75, platform_share: 126, is_sensitive_document: false },
    ];

    // Derives Recovery Fee Engine inputs (base/complexity/delay) from each
    // category's existing total_fee, so rawFee === total_fee exactly — the
    // fee a finder/owner sees is unchanged unless a declared value triggers
    // the ceiling. Split: complexity gets a larger share of total_fee for
    // sensitive documents (they require more careful agent verification —
    // matching a name/ID number against a physical document — than a
    // generic electronics item does); processing absorbs the rounding remainder
    // so base + complexity + delay always sums back to total_fee exactly.
    // finder/agent/platform percentages use the documented 33/25/42 split, and
    // finder_share/agent_share/platform_share are recomputed from total_fee
    // under that split so the DB's total_fee = finder+agent+platform
    // constraint keeps holding for the flat admin-override fallback too.
    function deriveFeeEngineFields(totalFee: number, isSensitive: boolean) {
      const components = deriveCategoryFeeComponents(totalFee, isSensitive);
      const split = calculateCategoryPayoutSplit(totalFee);
      const base_fee = components.base_fee;
      const complexity_fee = components.complexity_fee;
      const delay_fee = components.delay_fee;
      const finder_pct = CATEGORY_PAYOUT_PERCENTAGES.finder;
      const agent_pct = CATEGORY_PAYOUT_PERCENTAGES.agent;
      const platform_pct = CATEGORY_PAYOUT_PERCENTAGES.platform;
      const finder_share = split.finderShare;
      const agent_share = split.agentShare;
      const platform_share = split.platformShare;

      return {
        base_fee, complexity_fee, delay_fee,
        ceiling_percent: 10, // conservative Admin-configured replacement-value ceiling
        finder_pct, agent_pct, platform_pct,
        finder_reward_cap: null as number | null, // no cap by default — set one per high-value category in the admin panel
        finder_share, agent_share, platform_share,
      };
    }

    // Derives a sensible default public-recognition masking style per
    // category — see the schema.ts comment on public_clue_style. Admins
    // can override this per category afterward; this only sets an
    // opinionated starting point so sensitive categories don't launch
    // with an inappropriate generic mask.
    function derivePublicClueStyle(categoryId: string): string {
      if (categoryId === 'national-id') return 'national_id';
      if (categoryId === 'passport') return 'passport';
      if (categoryId === 'driving-licence') return 'driving_licence';
      if (categoryId === 'atm-credit-card') return 'card';
      if (categoryId === 'cash-money') return 'none'; // no document number applies to cash at all
      return 'generic';
    }

    // PHASE 16.1 BATCH 2 (CAT-08) — publish the canonical id set from the seed
    // array ABOVE, so identity questions are answered from this ONE list rather
    // than a second copy. Done before the loop so the set is complete even if an
    // individual category later fails to sync.
    canonicalCategoryIds = new Set(list.map((cat) => cat.id));

    const errors: any[] = [];
    // CAT-03 — the canonical display order IS this array's order. Each entry's
    // `sort_order` is its 1-based array position, so the seed stays the single
    // definition of the sequence (no second, hand-typed order list to drift).
    for (const [seedIndex, cat] of list.entries()) {
      const sortOrder = seedIndex + 1;
      try {
        // CAT-02 — INSERT-ONLY. An existing row is never overwritten with seed names,
        // customer fee, sensitivity, clue policy or lifecycle state. A separate,
        // explicit payout-policy migration below normalizes only the future-item
        // fee components, payout shares and legacy pricing-mode flags.
        const existing = await drizzleDb.select().from(categoriesTable).where(eq(categoriesTable.id, cat.id)).limit(1);
        if (existing.length > 0) {
          // CAT-03: the one field that IS still maintained from the seed is the
          // canonical DISPLAY position — order is not administrator-editable
          // (there is no reorder UI), and a row that predates the column (or was
          // written before this sync) needs a valid position. Written only when
          // it actually differs, so a steady-state boot issues no update at all.
          if (Number(existing[0].sort_order ?? 0) !== sortOrder) {
            await drizzleDb.update(categoriesTable)
              .set({ sort_order: sortOrder })
              .where(eq(categoriesTable.id, cat.id));
          }
          continue;
        }

        const engineFields = deriveFeeEngineFields(cat.total_fee, cat.is_sensitive_document);
        const publicClueStyle = derivePublicClueStyle(cat.id);

        // A genuinely missing canonical category is created from the seed's baseline
        // defaults. Existing administrator-entered customer fees remain intact.
        await drizzleDb.insert(categoriesTable)
          .values({
            id: cat.id,
            name_en: cat.name_en,
            name_sw: cat.name_sw,
            total_fee: String(cat.total_fee),
            finder_share: String(engineFields.finder_share),
            agent_share: String(engineFields.agent_share),
            platform_share: String(engineFields.platform_share),
            is_sensitive_document: cat.is_sensitive_document,
            is_admin_modified: false,
            base_fee: String(engineFields.base_fee),
            complexity_fee: String(engineFields.complexity_fee),
            delay_fee: String(engineFields.delay_fee),
            ceiling_percent: String(engineFields.ceiling_percent),
            finder_pct: String(engineFields.finder_pct),
            agent_pct: String(engineFields.agent_pct),
            platform_pct: String(engineFields.platform_pct),
            finder_reward_cap: engineFields.finder_reward_cap !== null ? String(engineFields.finder_reward_cap) : null,
            elevated_review: !!(cat as any).elevated_review,
            public_clue_style: publicClueStyle,
            sort_order: sortOrder,
            // CAT-04 — a recovered baseline category comes back active, i.e. in
            // exactly the state a fresh install would have it.
            is_active: true,
          });
      } catch (err) {
        console.error(`Failed to sync category ${cat.id}:`, err);
        errors.push(err);
      }
    }
    if (errors.length > 0) {
      throw new Error(`Failed to sync default categories. Total errors: ${errors.length}. See logs above for details.`);
    }
    // CAT-PRICING-01 — one-time-compatible, idempotent payout-policy migration.
    // Preserve each category's configured customer fee, but normalize future
    // item pricing to the documented 33/25/42 allocation and the single engine.
    // Already-reported items/claims keep their locked amounts; this touches only
    // category configuration used for future reports.
    const configuredCategories = await drizzleDb.select().from(categoriesTable);
    for (const row of configuredCategories) {
      const totalFee = Number(row.total_fee);
      const split = calculateCategoryPayoutSplit(totalFee);
      const components = deriveCategoryFeeComponents(totalFee, !!row.is_sensitive_document);
      const needsPolicyUpdate =
        Number(row.finder_share) !== split.finderShare ||
        Number(row.agent_share) !== split.agentShare ||
        Number(row.platform_share) !== split.platformShare ||
        Number(row.finder_pct) !== CATEGORY_PAYOUT_PERCENTAGES.finder ||
        Number(row.agent_pct) !== CATEGORY_PAYOUT_PERCENTAGES.agent ||
        Number(row.platform_pct) !== CATEGORY_PAYOUT_PERCENTAGES.platform ||
        Number(row.base_fee) !== components.base_fee ||
        Number(row.complexity_fee) !== components.complexity_fee ||
        Number(row.delay_fee) !== components.delay_fee ||
        Number(row.pricing_policy_version ?? 0) < 2 ||
        (Number(row.total_fee) <= 0 && row.is_active !== false) ||
        row.is_admin_modified !== false || row.finder_reward_cap !== null;
      if (needsPolicyUpdate) {
        const ceilingPercent = Number(row.pricing_policy_version ?? 0) < 2
          ? 10
          : (Number(row.ceiling_percent) >= 0 && Number(row.ceiling_percent) <= 100 ? Number(row.ceiling_percent) : 10);
        await drizzleDb.update(categoriesTable).set({
          finder_share: String(split.finderShare),
          agent_share: String(split.agentShare),
          platform_share: String(split.platformShare),
          finder_pct: String(CATEGORY_PAYOUT_PERCENTAGES.finder),
          agent_pct: String(CATEGORY_PAYOUT_PERCENTAGES.agent),
          platform_pct: String(CATEGORY_PAYOUT_PERCENTAGES.platform),
          base_fee: String(components.base_fee),
          complexity_fee: String(components.complexity_fee),
          delay_fee: String(components.delay_fee),
          ceiling_percent: String(ceilingPercent),
          pricing_policy_version: 2,
          is_admin_modified: false,
          finder_reward_cap: null,
          is_active: Number(row.total_fee) > 0 ? row.is_active : false,
        }).where(eq(categoriesTable.id, row.id));
      }
    }
    console.log('[DATABASE ENGINE] Categories and documented payout policy synchronized successfully.');
  }

  /**
   * THE category read path — every consumer in the app goes through this
   * (Finder select, Owner lost-report selector, Agent verification select,
   * admin list, public enumeration, `getCategoriesWithUsage`, fee lookups).
   *
   * CAT-03 (Phase 16.1 Batch 1): ordered by the canonical display position.
   * `sort_order` ASC is the business order (seeded from the baseline array,
   * "highest + 1" for an admin-created category) and `id` ASC is the
   * tie-breaker, so the result is fully deterministic even when two rows share
   * a position.
   *
   * WHY THE SORT IS ALSO APPLIED IN JAVASCRIPT: the in-memory mock query engine
   * used when DATABASE_URL is absent (src/db/index.ts) strips ORDER BY from the
   * SQL it evaluates and returns rows in insertion order — a documented
   * limitation of that test double, not of Postgres. Sorting here as well keeps
   * production and the test double provably identical, and keeps this the ONE
   * place the order is defined. It adds no second ordering vocabulary: the
   * comparator reads exactly the same two columns the SQL does.
   */
  public async getCategories(): Promise<Category[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(categoriesTable)
        .orderBy(asc(categoriesTable.sort_order), asc(categoriesTable.id));
      return rows.map(parseCategory).sort(compareCategoryOrder);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query categories.", { cause: error });
    }
  }

  public async getCategory(id: string): Promise<Category | undefined> {
    try {
      const rows = await drizzleDb.select().from(categoriesTable).where(eq(categoriesTable.id, id));
      return rows.length > 0 ? parseCategory(rows[0]) : undefined;
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query category.", { cause: error });
    }
  }

  /**
   * The ACTIVE categories — the ones that may be SELECTED for new work
   * (Phase 16.1 Batch 2 — CAT-04).
   *
   * This is deliberately a SEPARATE read from getCategories() rather than a
   * change to it, because the two answer different questions:
   *
   *   getCategories()        -> "every category that exists"  (admin console,
   *                             historical resolution, search validation,
   *                             fee lookups, legacy records)
   *   getActiveCategories()  -> "every category a user may CHOOSE right now"
   *                             (the public category list and every new-report /
   *                             new-verification boundary)
   *
   * Keeping them separate is what lets a deactivated category stay fully valid
   * for the records that already reference it while disappearing from every
   * "pick a category" surface. Ordering is inherited from getCategories(), so
   * CAT-03's determinism holds here too.
   */
  public async getActiveCategories(): Promise<Category[]> {
    const categories = await this.getCategories();
    return categories.filter((category) => category.is_active !== false);
  }

  /** Store a Finder's proposed category without adding it to the live taxonomy. */
  public async createCategoryProposal(input: {
    name: string;
    description?: string | null;
    sourceItemId?: string | null;
    sourceRole?: 'finder' | 'agent';
  }): Promise<{ proposal: any; duplicate: boolean }> {
    const proposedName = String(input.name ?? '').trim().replace(/\s+/g, ' ');
    const normalizedName = proposedName.toLocaleLowerCase('en');
    if (!proposedName || proposedName.length > 100) {
      throw new Error('Category proposal name must be between 1 and 100 characters.');
    }
    const existing = await drizzleDb.select().from(categoryProposalsTable)
      .where(and(
        eq(categoryProposalsTable.normalized_name, normalizedName),
        inArray(categoryProposalsTable.status, ['pending', 'approved']),
      )).limit(1);
    if (existing[0]) return { proposal: existing[0], duplicate: true };

    const rows = await drizzleDb.insert(categoryProposalsTable).values({
      id: `CATPROP-${randomBytes(10).toString('hex').toUpperCase()}`,
      proposed_name: proposedName,
      normalized_name: normalizedName,
      description: input.description?.trim().slice(0, 500) || null,
      source_item_id: input.sourceItemId ?? null,
      source_role: input.sourceRole === 'agent' ? 'agent' : 'finder',
      status: 'pending',
    }).onConflictDoNothing().returning();
    if (rows[0]) return { proposal: rows[0], duplicate: false };

    // A concurrent equivalent proposal won the unique partial index.
    const raced = await drizzleDb.select().from(categoryProposalsTable)
      .where(and(
        eq(categoryProposalsTable.normalized_name, normalizedName),
        inArray(categoryProposalsTable.status, ['pending', 'approved']),
      )).limit(1);
    if (raced[0]) return { proposal: raced[0], duplicate: true };
    throw new Error('Unable to save category proposal.');
  }

  public async getCategoryProposals(status: 'pending' | 'approved' | 'rejected' | 'all' = 'pending'): Promise<any[]> {
    const query = drizzleDb.select().from(categoryProposalsTable);
    const rows = status === 'all'
      ? await query.orderBy(desc(categoryProposalsTable.submitted_at))
      : await query.where(eq(categoryProposalsTable.status, status)).orderBy(desc(categoryProposalsTable.submitted_at));
    return rows;
  }

  /** One-way decision: only a pending proposal may be approved or rejected. */
  public async decideCategoryProposal(
    id: string,
    decision: 'approved' | 'rejected',
    reviewedBy: string,
    reviewNote?: string | null,
  ): Promise<any | null> {
    const rows = await drizzleDb.update(categoryProposalsTable).set({
      status: decision,
      reviewed_at: new Date(),
      reviewed_by: reviewedBy.slice(0, 50),
      review_note: reviewNote?.trim().slice(0, 500) || null,
    }).where(and(
      eq(categoryProposalsTable.id, id),
      eq(categoryProposalsTable.status, 'pending'),
    )).returning();
    return rows[0] ?? null;
  }

  /**
   * Is this id one of the CANONICAL seeded categories? (Phase 16.1 Batch 2 —
   * CAT-06/CAT-08.)
   *
   * Read from the seed-derived set published by syncDefaultCategories() — the
   * same array every other part of the seed logic uses. No second id list
   * exists.
   *
   * FAIL-SAFE: before a sync has published the set, this reports `true` for
   * every id, i.e. "treat it as canonical". The only consequence is that a
   * physical delete is refused rather than performed, which is the safe
   * direction: a category can never be destroyed because the application did
   * not yet know the seed. In a running deployment the sync completes during
   * startup, so custom categories are correctly identified as deletable.
   */
  public isCanonicalCategoryId(id: string): boolean {
    if (!canonicalCategoryIds) return true;
    return canonicalCategoryIds.has(id);
  }

  /**
   * Sets a category's lifecycle state (Phase 16.1 Batch 2 — CAT-04/CAT-06).
   *
   * This is the ONLY supported way to retire a canonical seeded category: the
   * row (and therefore every historical reference to it) survives, while the
   * category stops being offered for new work. Writes exactly one column, so it
   * can never disturb an administrator's names, fees or other settings — the
   * deliberate opposite of a destructive delete.
   *
   * Returns the updated category, or undefined when the id does not exist.
   */
  public async setCategoryActive(id: string, isActive: boolean): Promise<Category | undefined> {
    try {
      const rows = await drizzleDb
        .update(categoriesTable)
        .set({ is_active: isActive })
        .where(eq(categoriesTable.id, id))
        .returning();
      return rows.length > 0 ? parseCategory(rows[0]) : undefined;
    } catch (error) {
      console.error("Database write failed:", error);
      throw new Error("Failed to update category lifecycle state.", { cause: error });
    }
  }

  public async getAgents(): Promise<Agent[]> {
    try {
      const rows = await drizzleDb.select().from(agentsTable);
      return rows.map(parseAgent);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query agents.", { cause: error });
    }
  }

  public async getAgent(id: string): Promise<Agent | undefined> {
    try {
      const rows = await drizzleDb.select().from(agentsTable).where(eq(agentsTable.id, id));
      return rows.length > 0 ? parseAgent(rows[0]) : undefined;
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query agent.", { cause: error });
    }
  }

  // Manually set/correct an agent's GPS coordinates. Needed because agent
  // signup only ever geocodes a free-text address via a third-party service
  // (Nominatim) — if that fails or returns the wrong location, there was
  // previously no way for an admin to fix it, permanently excluding that
  // agent from GPS-nearest-agent matching.
  public async updateAgentLocation(agentId: string, latitude: number, longitude: number): Promise<Agent | undefined> {
    try {
      const rows = await drizzleDb
        .update(agentsTable)
        // GEO-D+ — this is the ADMIN coordinate-correction path (its only
        // production caller is POST /api/admin/agents/:id/location). The stored
        // pair is therefore recorded with coordinate_source = 'admin_corrected'.
        // location_source (the SERVICE geography) is deliberately NOT touched:
        // correcting a hub coordinate says nothing about service geography.
        .set({ latitude: String(latitude), longitude: String(longitude), needs_manual_geocoding: false, coordinate_source: "admin_corrected" })
        .where(eq(agentsTable.id, agentId))
        .returning();
      return rows.length > 0 ? parseAgent(rows[0]) : undefined;
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to update agent location.", { cause: error });
    }
  }

  // ---------------------------------------------------------------------------
  // STAGE 3B-6A — ADMIN AGENT GEOGRAPHIC CORRECTION (SERVICE GEOGRAPHY).
  //
  // WHY A SECOND CORRECTION PATH
  // ----------------------------
  // updateAgentLocation() above moves the hub's OPERATIONAL COORDINATE. It
  // deliberately does not touch the SERVICE geography, because the two axes are
  // independent (services/locationProvenance.ts): a hub can sit at a correct
  // latitude/longitude while the county it serves was recorded wrongly, or not
  // at all. Before this method there was no way to fix the second axis — an
  // Agent whose county was missing or wrong could never be matched by
  // scopeCandidateAgents(), no matter how often an administrator corrected its
  // coordinates, and the console had no action that would change it.
  //
  // WHAT IS GUARANTEED
  //   * VALIDATION HAPPENS HERE TOO. The route validates through the same
  //     validateAgentGeographyCorrection() helper; the writer re-runs it, so a
  //     direct caller cannot store a non-canonical county or a sub-county that
  //     belongs to a different county. Callers get a thrown Error, never a
  //     silently-NULLed field.
  //   * THE AUDIT ROW COMMITS WITH THE WRITE, or not at all (logAuditInTx on the
  //     mutation's own handle, written BEFORE the update for the same reason
  //     adminUnassignAgent() records it first — see H-1 there).
  //   * `location_source` IS DELIBERATELY NOT WRITTEN. It is tempting to stamp
  //     'admin_corrected' here, and wrong: GEO-D+ restricts the PERSISTABLE
  //     provenance to `user_selected` (AUTHORITATIVE_LOCATION_SOURCES in
  //     services/locationProvenance.ts), so a corrected value would read back
  //     through parseAgent() as NULL — silently ERASING a hub's existing
  //     user_selected provenance while the console reported success. The
  //     correction itself is recorded, with who/from/to, in the audit trail
  //     below, which is where every other admin decision of this kind lives.
  //     `coordinate_source` is likewise untouched: this call says nothing about
  //     where the hub physically is.
  //   * An unknown agent id returns undefined rather than reporting a correction
  //     that never happened (the same rule approveAgent/suspendAgent apply).
  // ---------------------------------------------------------------------------
  public async updateAgentServiceGeography(
    agentId: string,
    geography: { county?: unknown; administrativeUnitId?: unknown },
    adminUser: string,
  ): Promise<Agent | undefined> {
    const validated = validateAgentGeographyCorrection({
      county: geography?.county,
      administrativeUnitId: geography?.administrativeUnitId,
    });
    if (!validated.ok || !validated.correction) {
      throw new Error(validated.error || "A canonical county and sub-county are required.");
    }
    const correction = validated.correction;

    const existing = await this.getAgent(agentId);
    if (!existing) return undefined;

    try {
      return await drizzleDb.transaction(async (tx) => {
        await this.logAuditInTx(
          tx,
          adminUser,
          "ADMIN_AGENT_GEOGRAPHY_CORRECTION",
          `Agent ${agentId}: service geography corrected from ${existing.county ?? "(none)"}/${existing.administrative_unit_id ?? "(none)"} to ${correction.county}/${correction.administrativeUnitId} by ${adminUser}.`,
        );

        const rows = await tx
          .update(agentsTable)
          .set({
            county: correction.county,
            administrative_unit_id: correction.administrativeUnitId,
          })
          .where(eq(agentsTable.id, agentId))
          .returning();

        return rows.length > 0 ? parseAgent(rows[0]) : undefined;
      });
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to correct agent geography.", { cause: error });
    }
  }

  // Existing approved agents may complete missing onboarding evidence without
  // re-registering or changing their approval state. Only empty evidence slots
  // can be filled; replacements require a separately reviewed Admin workflow.
  // The update and its audit record commit atomically, and no image key enters
  // the audit details.
  public async updateAgentDocuments(
    agentId: string,
    documents: { shopPhotoUrl?: string; idDocumentPhotoUrl?: string },
    actor: string,
  ): Promise<Agent | undefined> {
    const setValues: Record<string, unknown> = {};
    const missingConditions: any[] = [eq(agentsTable.id, agentId), eq(agentsTable.status, 'active')];
    if (documents.shopPhotoUrl) {
      setValues.shop_photo_url = documents.shopPhotoUrl;
      missingConditions.push(or(isNull(agentsTable.shop_photo_url), eq(agentsTable.shop_photo_url, ''))!);
    }
    if (documents.idDocumentPhotoUrl) {
      setValues.id_document_photo_url = documents.idDocumentPhotoUrl;
      missingConditions.push(or(isNull(agentsTable.id_document_photo_url), eq(agentsTable.id_document_photo_url, ''))!);
    }
    if (Object.keys(setValues).length === 0) throw new Error("At least one missing agent document is required.");
    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.update(agentsTable)
          .set(setValues as any)
          .where(and(...missingConditions))
          .returning();
        if (rows.length === 0) throw new Error("The requested document slot is already filled or the agent no longer exists.");
        const added = [documents.shopPhotoUrl ? "business-front photograph" : null, documents.idDocumentPhotoUrl ? "National ID photograph" : null].filter(Boolean).join(" and ");
        await this.logAuditInTx(tx, actor, "AGENT_SELF_SERVICE_DOCUMENT_UPLOAD", `Agent ${agentId} supplied missing ${added}. Approval status was not changed.`);
        return parseAgent(rows[0]);
      });
    } catch (error) {
      console.error("Agent document update failed:", error);
      throw new Error("Failed to save agent documents.", { cause: error });
    }
  }

  // ---------------------------------------------------------------------------
  // STAGE 3B-6B — EVERY ITEM CURRENTLY POINTING AT ONE AGENT.
  //
  // Used to answer "what did this suspension strand?". It returns rows in EVERY
  // status on purpose: the classification (what can be released, what a hub has
  // physically received, what has moved on) belongs to
  // services/agentStrandedItems.ts, driven by the same custody policy the
  // unassignment primitive enforces — not to the query.
  // ---------------------------------------------------------------------------
  public async getItemsAssignedToAgent(agentId: string): Promise<FoundItem[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(itemsTable)
        .where(eq(itemsTable.assigned_agent_id, agentId));
      return rows.map(parseFoundItem);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query items assigned to agent.", { cause: error });
    }
  }

  // ---------------------------------------------------------------------------
  // STAGE 3B-6B — EVERY ITEM THAT IS STILL WAITING ON SOME HUB.
  //
  // THE CONSOLE-WIDE READ. getItemsAssignedToAgent() above answers "what does
  // THIS hub hold?" once an administrator already suspects a particular hub. The
  // administrator's stranded-item queue needs the opposite question answered
  // first — "which items anywhere are still outstanding work for a hub that
  // cannot act?" — because a suspended hub is exactly the hub nobody thinks to
  // open.
  //
  // WHAT THE QUERY DECIDES, AND WHAT IT DELIBERATELY DOES NOT
  //   * It decides WHICH ROWS ARE CANDIDATES: a non-NULL holder, in one of the
  //     two statuses this repository already treats as "still with a hub"
  //     (config/itemAgentAssignmentPolicy.ts). Both clauses are index-friendly
  //     (`idx_items_agent` on assigned_agent_id, status is a low-cardinality
  //     enum) and neither invents a column.
  //   * It does NOT decide whether the HOLDER can act. That question belongs to
  //     isAgentActionable() — the single eligibility authority — which also
  //     consults the independent email-verification axis. Expressing that as SQL
  //     here would create a second, silently divergent copy of the rule, so the
  //     rows come back and the pure classifier applies the shared predicate.
  //   * It does NOT join the agents table. The in-memory test double does not
  //     implement JOINs, and a join here would mean the queue could not be
  //     exercised at all under test; the caller resolves the handful of holders
  //     it actually needs by id.
  //
  // ORDERING IS NOT PROMISED: the caller sorts (see
  // services/strandedItemsQueue.ts) because the in-memory double ignores ORDER BY
  // and a queue whose order differs between environments is not reviewable.
  // ---------------------------------------------------------------------------
  public async getItemsAwaitingAgentAction(): Promise<FoundItem[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(itemsTable)
        .where(
          and(
            isNotNull(itemsTable.assigned_agent_id),
            inArray(itemsTable.status, [...ITEM_STATUSES_AWAITING_AGENT_ACTION]),
          ),
        );
      return rows.map(parseFoundItem);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query items awaiting agent action.", { cause: error });
    }
  }

  // ---------------------------------------------------------------------------
  // STAGE 3B-6B — THE LATEST COMMITTED ASSIGNMENT EVENT FOR EACH OF THESE ITEMS.
  //
  // WHY THIS EXISTS AT ALL: "how long has this item been sitting with a hub that
  // cannot act?" is the number that decides whether an operator drops everything
  // for it. `items` carries no assignment timestamp — `items.created_at` is when
  // the FINDER reported it, which is a different fact — so the honest source is
  // the append-only history Stage 3B-2 introduced: the newest `assigned` /
  // `reassigned` event naming the current holder.
  //
  // ABSENT MEANS ABSENT. Pre-3B-2 assignments have no events (that stage
  // deliberately did not backfill), so those items return no entry and the
  // classifier reports the age as unknown rather than substituting
  // `created_at` — an invented age would be worse than an admitted gap.
  //
  // ORDERING: newest-first is asked of the database, but the winner is ALSO
  // chosen in code by comparing timestamps (then ids, for a total order),
  // because the in-memory test double ignores ORDER BY. The result is therefore
  // identical under both drivers instead of only under PostgreSQL.
  // ---------------------------------------------------------------------------
  public async getLatestAssignmentEventsForItems(
    itemIds: string[],
  ): Promise<Map<string, ItemAgentAssignment>> {
    const latest = new Map<string, ItemAgentAssignment>();
    const ids = Array.isArray(itemIds)
      ? Array.from(new Set(itemIds.filter((id): id is string => typeof id === 'string' && id !== '')))
      : [];
    // A queue with nothing in it must not become `IN ()`, which is a syntax
    // error on PostgreSQL. No ids means no events, stated rather than queried.
    if (ids.length === 0) return latest;

    try {
      const rows = await drizzleDb
        .select()
        .from(itemAgentAssignmentsTable)
        .where(inArray(itemAgentAssignmentsTable.item_id, ids))
        .orderBy(desc(itemAgentAssignmentsTable.created_at), desc(itemAgentAssignmentsTable.id));

      for (const row of rows.map(parseItemAgentAssignment)) {
        const current = latest.get(row.item_id);
        if (!current || isLaterAssignmentEvent(row, current)) {
          latest.set(row.item_id, row);
        }
      }
      return latest;
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query the latest agent assignment events.", { cause: error });
    }
  }

  /**
   * Admin-controlled public-listing withdrawal for a found report.
   *
   * This is NOT a physical-custody release and NOT a hard delete. The row,
   * custody assignment, claims/payment evidence and audit history survive.
   * Items with any linked claim, an unresolved dispute, a completed handover,
   * suspected-theft flag or legal hold are refused for a separate case process.
   */
  public async adminWithdrawFoundItem(
    id: string,
    reason: string,
    adminUser: string,
  ): Promise<'withdrawn' | 'not_found' | 'already_withdrawn' | 'protected_status' | 'has_claim_history' | 'has_unresolved_dispute'> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(itemsTable).where(eq(itemsTable.id, id)).for('update');
        const item = rows[0];
        if (!item) return 'not_found';
        if (item.withdrawn_at) return 'already_withdrawn';
        if (['claimed', 'suspected_stolen', 'legal_hold'].includes(String(item.status))) return 'protected_status';

        const linkedClaims = await tx.select({ id: claimsTable.id }).from(claimsTable).where(eq(claimsTable.item_id, id));
        if (linkedClaims.length > 0) return 'has_claim_history';

        const linkedDisputes = await tx.select().from(disputesTable).where(eq(disputesTable.item_id, id));
        if (linkedDisputes.some((dispute: any) => !dispute.resolved_at)) return 'has_unresolved_dispute';

        const updated = await tx.update(itemsTable).set({
          withdrawn_at: new Date(),
          withdrawn_by: adminUser,
          withdrawal_reason: reason.trim(),
        }).where(and(eq(itemsTable.id, id), isNull(itemsTable.withdrawn_at))).returning({ id: itemsTable.id });
        if (updated.length === 0) return 'already_withdrawn';

        await this.logAuditInTx(
          tx,
          adminUser,
          'ADMIN_WITHDRAW_FOUND_LISTING',
          `Found item ${id} removed from public listings. Reason: ${reason.trim()}. Physical custody and financial history were preserved.`,
        );
        return 'withdrawn';
      });
    } catch (error) {
      console.error('Failed to withdraw found-item listing:', error);
      throw new Error('Failed to withdraw found-item listing.', { cause: error });
    }
  }

  public async adminArchiveFoundItem(
    id: string, reason: string, adminUser: string,
  ): Promise<'archived' | 'not_found' | 'already_archived' | 'protected_status' | 'has_claim_history' | 'has_dispute_history' | 'has_custody_history'> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(itemsTable).where(eq(itemsTable.id, id)).for('update');
        const item = rows[0];
        if (!item) return 'not_found';
        if (item.archived_at) return 'already_archived';
        // Only pre-custody operational records can be archived. Agent-assigned,
        // verified, claimed, held and other active custody states are protected.
        if (item.assigned_agent_id || !['awaiting_dropoff', 'rejected'].includes(String(item.status))) {
          return 'protected_status';
        }
        const linkedClaims = await tx.select({ id: claimsTable.id }).from(claimsTable).where(eq(claimsTable.item_id, id));
        if (linkedClaims.length > 0) return 'has_claim_history';
        const linkedDisputes = await tx.select({ id: disputesTable.id }).from(disputesTable).where(eq(disputesTable.item_id, id));
        if (linkedDisputes.length > 0) return 'has_dispute_history';
        // Reuse the canonical append-only history reader. Do not add a
        // third direct table-read site: assignment history has exactly two
        // declared application readers plus the writer's chronology lookup.
        const custodyEvents = await this.getItemAssignmentHistory(id);
        if (custodyEvents.length > 0) return 'has_custody_history';

        const updated = await tx.update(itemsTable).set({
          archived_at: new Date(), archived_by: adminUser, archive_reason: reason.trim(),
        }).where(and(eq(itemsTable.id, id), isNull(itemsTable.archived_at)))
          .returning({ id: itemsTable.id });
        if (updated.length === 0) return 'already_archived';
        await this.logAuditInTx(tx, adminUser, 'ADMIN_ARCHIVE_FOUND_ITEM',
          `Found item ${id} archived from operational views. Reason: ${reason.trim()}. Record, photo references and history retained.`);
        return 'archived';
      });
    } catch (error) {
      console.error('Failed to archive found item:', error);
      throw new Error('Failed to archive found item.', { cause: error });
    }
  }

  public async adminRestoreFoundItem(
    id: string, reason: string, adminUser: string,
  ): Promise<'restored' | 'not_found' | 'not_archived' | 'protected_status' | 'has_claim_history' | 'has_dispute_history' | 'has_custody_history'> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(itemsTable).where(eq(itemsTable.id, id)).for('update');
        const item = rows[0];
        if (!item) return 'not_found';
        if (!item.archived_at) return 'not_archived';
        if (item.assigned_agent_id || !['awaiting_dropoff', 'rejected'].includes(String(item.status))) return 'protected_status';
        const linkedClaims = await tx.select({ id: claimsTable.id }).from(claimsTable).where(eq(claimsTable.item_id, id));
        if (linkedClaims.length > 0) return 'has_claim_history';
        const linkedDisputes = await tx.select({ id: disputesTable.id }).from(disputesTable).where(eq(disputesTable.item_id, id));
        if (linkedDisputes.length > 0) return 'has_dispute_history';
        // Reuse the canonical append-only history reader. Do not add a
        // third direct table-read site: assignment history has exactly two
        // declared application readers plus the writer's chronology lookup.
        const custodyEvents = await this.getItemAssignmentHistory(id);
        if (custodyEvents.length > 0) return 'has_custody_history';
        const updated = await tx.update(itemsTable).set({
          archived_at: null, archived_by: null, archive_reason: null,
        }).where(and(eq(itemsTable.id, id), isNotNull(itemsTable.archived_at)))
          .returning({ id: itemsTable.id });
        if (updated.length === 0) return 'not_archived';
        await this.logAuditInTx(tx, adminUser, 'ADMIN_RESTORE_FOUND_ITEM',
          `Found item ${id} restored to operational views. Reason: ${reason.trim()}.`);
        return 'restored';
      });
    } catch (error) {
      console.error('Failed to restore found item:', error);
      throw new Error('Failed to restore found item.', { cause: error });
    }
  }

  public async getItems(): Promise<FoundItem[]> {
    try {
      const rows = await drizzleDb.select().from(itemsTable);
      const items = rows.map(parseFoundItem);
      return Promise.all(items.map(signFoundItem));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query items.", { cause: error });
    }
  }

  // PERFORMANCE: getItems() above does an unconditional, unfiltered
  // `SELECT * FROM items` — every status, every historical row, no LIMIT.
  // The public search route (GET /api/items/search, the highest-traffic,
  // anonymously-hit endpoint in this app) used to call getItems() and then
  // filter down to the tiny fraction of rows that are actually claimable
  // ('at_agent') in application code, meaning every search request loaded
  // the ENTIRE items table — including every long-since claimed, expired,
  // rejected, or still-awaiting-dropoff item ever created — into memory
  // and ran the (cryptographic) signFoundItem() step on every single one
  // of them, only to discard almost all of it. This pushes the same
  // filter into the WHERE clause instead, so the query only ever returns
  // and signs the rows that can actually be candidates.
  public async getItemsByStatus(status: FoundItem["status"]): Promise<FoundItem[]> {
    try {
      const rows = await drizzleDb.select().from(itemsTable).where(and(eq(itemsTable.status, status), isNull(itemsTable.withdrawn_at), isNull(itemsTable.archived_at)));
      const items = rows.map(parseFoundItem);
      return Promise.all(items.map(signFoundItem));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query items by status.", { cause: error });
    }
  }

  // PERFORMANCE: the agent dashboard's "items assigned to me" view used to
  // call getItems() (the full unfiltered table) and filter by
  // assigned_agent_id in application code — despite idx_items_agent
  // already existing on exactly this column and sitting unused for this
  // query. Pushes the filter into the WHERE clause so it actually uses
  // that index instead of scanning every item in the system for every
  // agent's dashboard load.
  public async getItemsByAgent(agentId: string): Promise<FoundItem[]> {
    try {
      const rows = await drizzleDb.select().from(itemsTable).where(eq(itemsTable.assigned_agent_id, agentId));
      const items = rows.map(parseFoundItem);
      return Promise.all(items.map(signFoundItem));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query items by agent.", { cause: error });
    }
  }

  public async getItem(id: string): Promise<FoundItem | undefined> {
    try {
      const rows = await drizzleDb.select().from(itemsTable).where(eq(itemsTable.id, id));
      if (rows.length === 0) return undefined;
      const item = parseFoundItem(rows[0]);
      return signFoundItem(item);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query item.", { cause: error });
    }
  }

  public async getClaims(): Promise<Claim[]> {
    try {
      const rows = await drizzleDb.select().from(claimsTable);
      const claims = rows.map(parseClaim);
      return Promise.all(claims.map(signClaim));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query claims.", { cause: error });
    }
  }

  public async getClaim(id: string): Promise<Claim | undefined> {
    try {
      const rows = await drizzleDb.select().from(claimsTable).where(eq(claimsTable.id, id));
      if (rows.length === 0) return undefined;
      const claim = parseClaim(rows[0]);
      return signClaim(claim);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query claim.", { cause: error });
    }
  }

  public async getDisputes(): Promise<Dispute[]> {
    try {
      const rows = await drizzleDb.select().from(disputesTable);
      const disputes = rows.map(parseDispute);
      return Promise.all(disputes.map(signDispute));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query disputes.", { cause: error });
    }
  }

  public async getDispute(id: string): Promise<Dispute | undefined> {
    try {
      const rows = await drizzleDb.select().from(disputesTable).where(eq(disputesTable.id, id));
      if (rows.length === 0) return undefined;
      return await signDispute(parseDispute(rows[0]));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query dispute.", { cause: error });
    }
  }

  // Used by the central claimability rule (canCreateClaim in server.ts) to
  // check for an unresolved ownership dispute before allowing any new claim
  // — deliberately a targeted query rather than filtering getDisputes(),
  // since this runs on every claim-submission attempt.
  public async getDisputesByItem(itemId: string): Promise<Dispute[]> {
    try {
      const rows = await drizzleDb.select().from(disputesTable).where(eq(disputesTable.item_id, itemId));
      const disputes = rows.map(parseDispute);
      return Promise.all(disputes.map(signDispute));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query disputes for item.", { cause: error });
    }
  }

  // PERFORMANCE: batched sibling of getDisputesByItem, for callers (like the
  // public search route's canCreateClaim() check over every result item)
  // that would otherwise fire one getDisputesByItem query per item in a
  // Promise.all — an N+1 query pattern that scales with result-set size on
  // every single search request. One query for the whole candidate set,
  // grouped by item_id, instead of N round trips. Returns an empty map for
  // an empty itemIds array without querying at all.
  public async getDisputesByItemIds(itemIds: string[]): Promise<Map<string, Dispute[]>> {
    const byItem = new Map<string, Dispute[]>();
    if (itemIds.length === 0) return byItem;
    try {
      const rows = await drizzleDb.select().from(disputesTable).where(inArray(disputesTable.item_id, itemIds));
      const disputes = await Promise.all(rows.map(parseDispute).map(signDispute));
      for (const dispute of disputes) {
        const existing = byItem.get(dispute.item_id);
        if (existing) {
          existing.push(dispute);
        } else {
          byItem.set(dispute.item_id, [dispute]);
        }
      }
      return byItem;
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to batch-query disputes for items.", { cause: error });
    }
  }

  public async getLedger(): Promise<LedgerEntry[]> {
    try {
      const rows = await drizzleDb.select().from(ledgerTable);
      return rows.map(parseLedgerEntry);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query ledger.", { cause: error });
    }
  }

  // Used by executeClaimSettlement to find which finder/agent payout rows
  // for this claim are still outstanding.
  //
  // E3A: the retry-safety decision is NO LONGER made from `status` alone. A row
  // is only ever sent to the provider when it is 'pending' AND its
  // payout_outcome says 'not_submitted' (see isPayoutSubmittable in
  // src/config/payoutOutcomes.ts) — a 'pending' row that was accepted by the
  // provider, or whose outcome is unknown, must never be re-sent. This method
  // stays a plain read of every row for the claim; the rule lives in one place
  // and is applied by the caller.
  public async getLedgerEntriesForClaim(claimId: string): Promise<LedgerEntry[]> {
    try {
      const rows = await drizzleDb.select().from(ledgerTable).where(eq(ledgerTable.claim_id, claimId));
      return rows.map(parseLedgerEntry);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query ledger entries for claim.", { cause: error });
    }
  }

  /**
   * Returns a bounded (newest-first), deterministic recent window of ledger
   * entries for the admin dashboard bulk payload.
   *
   * The dashboard is fetched on every console page-load, so we must never ship
   * the full historical ledger in the bulk response. A bounded window of the
   * most recent entries is enough for at-a-glance operational awareness, and
   * the settlement/refund paths continue to use getLedgerEntriesForClaim() for
   * claim-specific full history.
   *
   * The Settlement Reconciliation Tests (SETTLEMENT_WINDOW_* / finalSettlement)
   * rely on deterministic ordering: when two entries share the same created_at,
   * we order by id DESC so the "newest" entry is deterministic and repeatable.
   */
  public async getRecentLedgerEntries(limit: number = 100): Promise<LedgerEntry[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(ledgerTable)
        .orderBy(desc(ledgerTable.created_at), desc(ledgerTable.id))
        .limit(limit);
      return rows.map(parseLedgerEntry);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query recent ledger entries.", { cause: error });
    }
  }

  // Records the outcome of one payout attempt against a specific ledger row.
  //
  // TWO INDEPENDENT THINGS ARE WRITTEN, ON PURPOSE:
  //
  //   1. `status` — unchanged legacy meaning, read by the admin dashboard, the
  //      agent-earnings figures, finalizeSettlement()'s "still outstanding?"
  //      guard and existing tests:
  //        'success' -> 'completed'         (authoritative completion accepted)
  //        'failed'  -> 'failed'            (provider rejected before execution)
  //        'pending' / 'unknown' -> 'pending'
  //   2. `payout_outcome` (E3A) — what actually happened at the provider
  //      boundary, so the settlement executor can tell a never-submitted row
  //      apart from one that may already have moved money:
  //        'success' -> 'completed'
  //        'pending' -> 'accepted'   (batch accepted, transfer NOT confirmed)
  //        'unknown' -> 'unknown'    (timeout / transport / provider 5xx)
  //        'failed'  -> 'rejected'   (4xx provider refusal)
  //      Only 'completed' is treated as paid; the other three are unresolved
  //      and are never resubmitted automatically.
  //
  // PROVIDER IDENTITY IS PRESERVED, NOT OVERWRITTEN (E3A). A later uncertain or
  // failed result carries no batch/transaction id, and nulling the column would
  // destroy the only handle an operator has for reconciling the earlier
  // submission with the provider. A non-null identifier already on the row is
  // therefore retained whenever the new result does not supply one. The row is
  // read first because a COALESCE write is opaque to the in-memory test double,
  // which would make the guarantee untestable.
  public async recordPayoutAttempt(
    ledgerEntryId: string,
    result: { status: 'success' | 'pending' | 'failed' | 'unknown'; providerBatchId: string | null; providerTransactionId: string | null; providerFileId?: string | null; failureReason?: string | null }
  ): Promise<void> {
    try {
      const newStatus: "pending" | "completed" | "failed" =
        result.status === 'success' ? 'completed' : result.status === 'failed' ? 'failed' : 'pending';
      const newOutcome: PayoutOutcome =
        result.status === 'success' ? 'completed'
          : result.status === 'failed' ? 'rejected'
            : result.status === 'pending' ? 'accepted'
              : 'unknown';

      const existingRows = await drizzleDb.select().from(ledgerTable).where(eq(ledgerTable.id, ledgerEntryId));
      const existing = existingRows[0];

      await drizzleDb
        .update(ledgerTable)
        .set({
          status: newStatus,
          payout_outcome: newOutcome,
          provider_batch_id: result.providerBatchId ?? existing?.provider_batch_id ?? null,
          provider_transaction_id: result.providerTransactionId ?? existing?.provider_transaction_id ?? null,
          provider_file_id: result.providerFileId ?? existing?.provider_file_id ?? null,
          failure_reason: result.failureReason ?? null,
        })
        .where(eq(ledgerTable.id, ledgerEntryId));
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to record payout attempt.", { cause: error });
    }
  }

  /**
   * E3A — THE DURABLE PRE-SUBMISSION MARKER, and the crash-safety mechanism for
   * payout submission.
   *
   * Called BEFORE the provider request is issued. It is a compare-and-swap
   * moving the row from 'not_submitted' to 'submitting', guarded on BOTH
   * (`status = 'pending'`) and (`payout_outcome = 'not_submitted'`), so it can
   * only ever claim a row that positively records "never submitted" AND has not
   * already been claimed. Only the caller that wins the CAS may send that row to
   * the provider, so two workers (the settlement sweep and an administrator's
   * manual release, or two instances of either) can never independently submit
   * the same payout attempt. A row in any other state — including NULL, i.e. no
   * recorded submission history — is not claimable at all.
   *
   * WHAT THIS FIXES: the obvious ordering — call the provider, then record the
   * result — leaves a window in which the process can die after the provider
   * ACCEPTED the request but before anything was persisted. The row still read
   * as "never submitted", so the next sweep re-sent a transfer that may already
   * have been executed. Marking first closes that window: a row marked
   * 'submitting' with no result recorded stays UNRESOLVED and is never
   * resubmitted automatically.
   *
   * WHAT THIS DOES NOT DO: it does not make money movement exactly-once. If the
   * process dies between the marker and the provider call the transfer simply
   * never happens (a stuck row an operator must reconcile), and if it dies
   * after the provider accepted, the transfer happened and there is no local
   * completion record. Without provider-side idempotency keys or a verified
   * status API, exactly-once cannot be guaranteed from this side alone; the
   * guarantee here is the weaker, honest one: NO AUTOMATIC DUPLICATE
   * SUBMISSION.
   *
   * Returns whether THIS caller claimed the row.
   */
  public async markPayoutSubmissionStarted(ledgerEntryId: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(ledgerTable)
        .set({ payout_outcome: 'submitting' })
        .where(and(
          eq(ledgerTable.id, ledgerEntryId),
          eq(ledgerTable.status, 'pending'),
          eq(ledgerTable.payout_outcome, 'not_submitted'),
        ))
        .returning({ id: ledgerTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to mark payout submission started.", { cause: error });
    }
  }

  /**
   * BATCH 1 — THE PAYOUT LEGS A PROVIDER BATCH ID IS KNOWN TO OWN.
   *
   * READ-ONLY. Given a provider batch tracking id (the value stored in
   * `provider_batch_id`), returns the finder/agent ledger rows that recorded it,
   * so a provider status report can be bound back to THIS application's rows.
   *
   * Scoped to `finder_payout` / `agent_payout` on purpose: a batch tracking id
   * belongs to a disbursement, and no other row type may ever be completed by a
   * payout provider lookup. An unknown or blank id returns [] rather than the
   * whole table — a caller that has no batch id has no legs, and must not be
   * handed every payout row to match against.
   */
  public async getPayoutLegsByProviderBatchId(providerBatchId: string): Promise<LedgerEntry[]> {
    try {
      const trimmed = String(providerBatchId || "").trim();
      if (!trimmed) return [];
      const rows = await drizzleDb
        .select()
        .from(ledgerTable)
        .where(and(
          eq(ledgerTable.provider_batch_id, trimmed),
          inArray(ledgerTable.type, ["finder_payout", "agent_payout"]),
        ));
      return rows.map(parseLedgerEntry);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query payout legs for provider batch id.", { cause: error });
    }
  }

  /**
   * BATCH 1 — CAS-GUARDED PAYOUT CONFIRMATION FROM PROVIDER EVIDENCE.
   *
   * THE ONE WRITE in this batch, and the only way an unconfirmed payout row may
   * ever become 'completed' from the provider side.
   *
   * WHY A COMPARE-AND-SWAP AND NOT A READ-THEN-WRITE
   *
   * recordPayoutAttempt() writes `completed` unconditionally on a provider
   * 'success' result, so a replayed, duplicated or late-arriving event could move
   * a row that is not in a state to be completed — critically, a row booked as
   * 'not_submitted' (no submission was ever made) or a legacy row whose
   * payout_outcome is NULL. Either would be a completion we cannot justify. The
   * guard below is therefore part of the WRITE:
   *
   *     WHERE id = $1 AND status = 'pending'
   *       AND payout_outcome IN ('submitting','accepted','unknown')
   *
   * Every branch that is not that positive statement fails closed:
   *   * already 'completed'        — idempotency: the first winner takes it, a
   *                                  duplicate/out-of-order delivery matches
   *                                  zero rows and changes nothing.
   *   * 'not_submitted'            — no submission exists to confirm.
   *   * 'rejected'                 — the provider refused it; a "completed"
   *                                  status would contradict our own record.
   *   * payout_outcome NULL        — a legacy row with no submission history.
   *                                  We cannot prove it was ever submitted, so
   *                                  it can never be completed here; it stays
   *                                  unresolved and visible for an operator.
   *   * status already 'failed'    — not bookable, so not completable.
   *
   * The predicate is generated from CONFIRMABLE_PAYOUT_OUTCOMES (the same list
   * isPayoutConfirmable() reads), so the SQL guard and the readable rule cannot
   * drift apart.
   *
   * PROVIDER IDENTITY IS PRESERVED, NOT OVERWRITTEN — same rule as
   * recordPayoutAttempt: a caller that supplies no id keeps whatever the row
   * already had. The row is read first because a COALESCE write is opaque to the
   * in-memory test double, which would make the guarantee untestable.
   *
   * FAILURE EVIDENCE IS PRESERVED TOO (BATCH 1B). This method used to write
   * `failure_reason: confirmation.failureReason ?? null`, which meant the normal
   * completion call — one that supplies no reason, or an explicit null — ERASED
   * any failure evidence already on the row. That is a real, reachable loss of
   * evidence, not a hypothetical: the production submission path
   * (src/server.ts) records a diagnostic on a row that is INCONCLUSIVE and
   * therefore still confirmable —
   *
   *   'pending' -> payout_outcome 'accepted'  + "...the individual transfer is
   *                not confirmed complete."
   *   'unknown' -> payout_outcome 'unknown'   + "...the transfer may already
   *                have been executed."
   *
   * — and a later provider verification of exactly such a row is the whole point
   * of this method. A completion is not evidence that the earlier ambiguity never
   * happened, so the stored reason is now retained unless the caller supplies a
   * genuine replacement (a non-blank string), which is the only case in which
   * this application has positive, later evidence to record. See
   * failureReasonAfterCompletion().
   *
   * This method does NOT: change statuses other than pending -> completed, move
   * a row to failed/rejected, touch any other row, release a claim, finalise a
   * settlement, or make a row eligible for resubmission. It completes ONE leg.
   *
   * Returns whether THIS caller won the CAS.
   */
  public async confirmPayoutVerified(
    ledgerEntryId: string,
    confirmation: {
      providerBatchId?: string | null;
      providerTransactionId?: string | null;
      providerReference?: string | null;
      providerFileId?: string | null;
      failureReason?: string | null;
      auditActor?: string | null;
      auditAction?: string | null;
      auditDetails?: string | null;
    } = {},
  ): Promise<boolean> {
    try {
      // Completion and its immutable audit record are one transaction. If the
      // audit insert fails, the ledger CAS rolls back rather than leaving a
      // completed payout with no corresponding audit evidence.
      return await drizzleDb.transaction(async (tx: any) => {
        const existingRows = await tx.select().from(ledgerTable).where(eq(ledgerTable.id, ledgerEntryId));
        const existing = existingRows[0];
        if (!existing) return false;

        const rows = await tx
          .update(ledgerTable)
          .set({
            status: "completed",
            payout_outcome: "completed",
            provider_batch_id: confirmation.providerBatchId ?? existing.provider_batch_id ?? null,
            provider_transaction_id: confirmation.providerTransactionId ?? existing.provider_transaction_id ?? null,
            provider_reference: confirmation.providerReference ?? existing.provider_reference ?? null,
            provider_file_id: confirmation.providerFileId ?? existing.provider_file_id ?? null,
            // Preserve prior failure diagnostics unless positive replacement evidence is supplied.
            failure_reason: failureReasonAfterCompletion(confirmation.failureReason, existing.failure_reason),
          })
          .where(and(
            eq(ledgerTable.id, ledgerEntryId),
            eq(ledgerTable.status, "pending"),
            inArray(ledgerTable.payout_outcome, [...CONFIRMABLE_PAYOUT_OUTCOMES]),
          ))
          .returning({ id: ledgerTable.id });

        if (!rows[0]) return false;
        await tx.insert(auditLogTable).values({
          id: "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          admin_user: confirmation.auditActor || "SYSTEM",
          action: confirmation.auditAction || "PAYOUT_VERIFIED_COMPLETED",
          details: confirmation.auditDetails ||
            `Payout ledger leg ${ledgerEntryId} was confirmed completed from provider evidence. ` +
            `Tracking ID ${confirmation.providerBatchId || existing.provider_batch_id || "(not recorded)"}; ` +
            `File ID ${confirmation.providerFileId || existing.provider_file_id || "(not recorded)"}; ` +
            `IntaSend transaction ${confirmation.providerTransactionId || existing.provider_transaction_id || "(not recorded)"}; ` +
            `M-Pesa receipt ${confirmation.providerReference || existing.provider_reference || "(not recorded)"}.`,
        });
        return true;
      });
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to confirm payout from provider evidence.", { cause: error });
    }
  }

  /**
   * E3A — the unresolved-payout work queue for provider reconciliation.
   *
   * Returns every finder/agent payout row that is NOT confirmed completed and
   * is NOT eligible for another automatic submission, i.e.:
   *   * rows whose submission outcome is recorded but not final
   *     ('submitting' | 'accepted' | 'unknown' — the transfer may already have
   *     happened), and
   *   * rows with NO recorded submission history at all (payout_outcome NULL —
   *     every row written before this column existed, plus anything a manual
   *     SQL edit produced).
   *
   * This is a READ-ONLY query. It deliberately excludes 'not_submitted' rows
   * (those are simply awaiting their first, legitimate settlement attempt), and
   * it never mutates anything: reconciling a payout needs authoritative
   * evidence from the provider, which this batch does not attempt to fabricate.
   * Rows in 'rejected' are included too — a provider refusal is not money that
   * moved, but it is unresolved work an operator still has to close out.
   */
  public async getUnresolvedPayouts(): Promise<LedgerEntry[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(ledgerTable)
        .where(and(
          inArray(ledgerTable.type, ["finder_payout", "agent_payout"]),
          ne(ledgerTable.status, "completed"),
        ));
      // The rule itself is applied in-application rather than as a second SQL
      // predicate, so it lives in exactly one place
      // (src/config/payoutOutcomes.ts) and cannot drift from what the
      // settlement executor uses to decide eligibility.
      return rows
        .map(parseLedgerEntry)
        .filter((entry) => isUnresolvedPayoutRow(entry));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query unresolved payouts.", { cause: error });
    }
  }

  // =========================================================================
  // PHASE 1 (payout readiness) — PAYOUT REPAIR EVIDENCE AND REQUESTS
  // =========================================================================
  // LAYERING
  //   * the RULE lives in src/config/payoutRepairPolicy.ts (pure);
  //   * this layer only READS evidence, and applies the rule inside the one
  //     transaction that also writes the audit row and the ledger repair;
  //   * src/services/payoutRepair.ts does authorization, input validation and
  //     error-code mapping.
  //
  // WHAT THESE METHODS CANNOT DO
  //   * They never call a provider, never submit a payout and never touch any
  //     ledger row other than the exact, fingerprinted target of a request.
  //   * They cannot mark an arbitrary row eligible: the only transition is the
  //     single operation encoded by the CHECK constraints in schema.ts, and the
  //     destination state is recomputed from the row itself at confirmation.

  /** Map a raw ledger row to the snapshot the policy reads. No field is invented. */
  private toPayoutRepairSnapshot(row: any): PayoutRepairLedgerSnapshot {
    return {
      id: row.id,
      claim_id: row.claim_id ?? null,
      item_id: row.item_id ?? null,
      type: row.type,
      amount: row.amount ?? null,
      phone_or_till: row.phone_or_till ?? null,
      status: row.status ?? null,
      payout_outcome: row.payout_outcome ?? null,
      provider_batch_id: row.provider_batch_id ?? null,
      provider_transaction_id: row.provider_transaction_id ?? null,
      failure_reason: row.failure_reason ?? null,
      created_at: row.created_at ?? null,
    };
  }

  /**
   * Read every piece of evidence the repair policy is allowed to consider, in
   * one place, so the proposal path and the confirmation path (which calls this
   * with its transaction handle) see EXACTLY the same inputs.
   *
   * READ-ONLY. `handle` is either the pooled Drizzle instance or a transaction.
   */
  private async readPayoutRepairEvidence(handle: any, ledgerEntryId: string): Promise<PayoutRepairEvidence> {
    const ledgerRows = await handle.select().from(ledgerTable).where(eq(ledgerTable.id, ledgerEntryId));
    const row = ledgerRows[0];
    if (!row) {
      return { ledgerEntry: null, claim: null, claimLedger: [], auditEntries: [] };
    }

    let claim: { id: string; status: string | null } | null = null;
    let claimLedgerRows: any[] = [row];
    if (row.claim_id) {
      // The claim's STATUS is part of the decision (only `pending_settlement`
      // is repairable), and a missing claim is itself a blocking condition —
      // never treated as "probably fine".
      const claimRows = await handle.select().from(claimsTable).where(eq(claimsTable.id, row.claim_id));
      claim = claimRows[0] ? { id: claimRows[0].id, status: claimRows[0].status ?? null } : null;
      claimLedgerRows = await handle.select().from(ledgerTable).where(eq(ledgerTable.claim_id, row.claim_id));
    }

    // AUDIT EVIDENCE (F6). `details` is free text, so the SQL LIKE is only a
    // coarse pre-filter; the policy re-checks every id with a word-boundary
    // match and applies an INVERTED allowlist (any unrecognised action that
    // names the row blocks).
    //
    // Three sets are fetched:
    //   * rows naming this ledger row — no action filter, so a future or
    //     manually written action cannot be silently ignored;
    //   * rows naming any provider batch this row or a sibling leg carries;
    //   * EVERY batch-scoped provider-verification event, because such a record
    //     may name only the batch. The policy decides relevance; a claim with no
    //     batch id cannot exclude any of them and therefore fails closed.
    const batchIds = Array.from(
      new Set(
        claimLedgerRows
          .map((r: any) => (r?.provider_batch_id ? String(r.provider_batch_id) : null))
          .filter((value): value is string => Boolean(value)),
      ),
    );
    const auditFilters = [
      like(auditLogTable.details, `%${ledgerEntryId}%`),
      ...batchIds.map((batchId) => like(auditLogTable.details, `%${batchId}%`)),
      inArray(auditLogTable.action, [...PAYOUT_REPAIR_BATCH_SCOPED_AUDIT_ACTIONS]),
    ];
    const auditRows = await handle
      .select()
      .from(auditLogTable)
      .where(auditFilters.length === 1 ? auditFilters[0] : or(...auditFilters));

    return {
      ledgerEntry: this.toPayoutRepairSnapshot(row),
      claim,
      claimLedger: claimLedgerRows.map((r) => this.toPayoutRepairSnapshot(r)),
      auditEntries: auditRows.map((a: any) => ({ id: a.id, action: a.action, details: a.details ?? null })),
    };
  }

  /**
   * Evidence for one payout leg — PUBLIC and read-only.
   *
   * The dry-run script does NOT use this method (it must talk to the database
   * with SELECT-only SQL of its own, so its read-only property is provable from
   * its source); this exists for the service and for tests.
   */
  public async getPayoutRepairEvidence(ledgerEntryId: string): Promise<PayoutRepairEvidence> {
    try {
      return await this.readPayoutRepairEvidence(drizzleDb, ledgerEntryId);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to read payout repair evidence.", { cause: error });
    }
  }

  /** Read one repair request by id. Read-only. */
  public async getPayoutRepairRequestById(requestId: string): Promise<any | null> {
    try {
      const rows = await drizzleDb
        .select()
        .from(payoutRepairRequestsTable)
        .where(eq(payoutRepairRequestsTable.id, requestId));
      return rows[0] ?? null;
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to read the payout repair request.", { cause: error });
    }
  }

  /** The current OPEN request for a ledger row, if any. Read-only. */
  public async getOpenPayoutRepairRequestForLedger(ledgerEntryId: string): Promise<any | null> {
    try {
      const rows = await drizzleDb
        .select()
        .from(payoutRepairRequestsTable)
        .where(
          and(
            eq(payoutRepairRequestsTable.ledger_entry_id, ledgerEntryId),
            eq(payoutRepairRequestsTable.status, "proposed"),
          ),
        );
      return rows[0] ?? null;
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to read the open payout repair request.", { cause: error });
    }
  }

  /**
   * Persist a PROPOSAL and its audit row in one transaction.
   *
   * Nothing about the ledger is touched here. The caller (the service) has
   * already evaluated eligibility and computed both fingerprints; this method
   * does not re-decide anything, it only records what was reviewed.
   *
   * DUPLICATE HANDLING IS TWO-LAYERED:
   *   * the pre-check gives a deterministic, readable refusal in every
   *     environment (including the in-memory test double, which does not model
   *     partial indexes);
   *   * the real guarantee is `uq_payout_repair_open_per_ledger`, and a 23505
   *     from it is mapped to the same code — so two simultaneous proposals
   *     cannot both win.
   */
  public async createPayoutRepairRequest(record: {
    /** Generated by the service, so the request fingerprint can cover it before insert. */
    requestId: string;
    ledgerEntryId: string;
    claimId: string | null;
    entryType: string;
    fromStatus: string;
    fromPayoutOutcome: string | null;
    toStatus: string;
    toPayoutOutcome: string;
    reason: string;
    evidenceJson: string;
    rowFingerprint: string;
    requestFingerprint: string;
    proposedBy: string;
    now: Date;
    expiresAt: Date;
    auditCorrelationId: string;
  }): Promise<{ ok: boolean; code: string; request?: any }> {
    try {
      // The id comes from the caller, because the request fingerprint covers it
      // and is computed before the insert. Generating a different id here would
      // silently break the integrity check at confirmation.
      if (!record.requestId) return { ok: false, code: "INVALID_REQUEST_ID" };
      const requestId = record.requestId;

      // FAST PATH — a genuinely open request refuses without a write. An
      // EXPIRED-but-still-'proposed' row is deliberately not treated as open:
      // F3, an expired proposal must never block a replacement forever.
      const existing = await this.getOpenPayoutRepairRequestForLedger(record.ledgerEntryId);
      if (existing && !isPayoutRepairRequestExpired(existing, record.now)) {
        return { ok: false, code: "DUPLICATE_OPEN_REQUEST", request: existing };
      }

      const row = await drizzleDb.transaction(async (tx: any) => {
        // EXPIRE STALE PROPOSALS FIRST (F3). The CAS names the exact prior state
        // and the elapsed window, so it is idempotent and single-winner: a
        // concurrent confirmation that already moved the row to `confirmed` is
        // never overwritten, and only rows this statement actually changed are
        // audited. The partial unique index remains untouched.
        const expiredRows = await tx
          .update(payoutRepairRequestsTable)
          .set({
            status: "expired",
            outcome_detail:
              "The 24-hour proposal window elapsed; superseded when a replacement was proposed.",
            updated_at: record.now,
          })
          .where(
            and(
              eq(payoutRepairRequestsTable.ledger_entry_id, record.ledgerEntryId),
              eq(payoutRepairRequestsTable.status, "proposed"),
              lte(payoutRepairRequestsTable.expires_at, record.now),
            ),
          )
          .returning();
        for (const stale of expiredRows ?? []) {
          await this.logAuditInTx(
            tx,
            "SYSTEM",
            PAYOUT_REPAIR_AUDIT_ACTIONS.EXPIRED,
            `Payout repair ${stale.id} (correlation ${stale.audit_correlation_id}) EXPIRED without repair: ` +
              `the 24-hour window ended before confirmation (superseded by proposal ${requestId}). ` +
              `Ledger row ${stale.ledger_entry_id} was not modified.`,
          );
        }

        const inserted = await tx
          .insert(payoutRepairRequestsTable)
          .values({
            id: requestId,
            ledger_entry_id: record.ledgerEntryId,
            claim_id: record.claimId ?? null,
            entry_type: record.entryType,
            repair_operation: "release_rejected_leg",
            from_status: record.fromStatus,
            from_payout_outcome: record.fromPayoutOutcome ?? null,
            to_status: record.toStatus,
            to_payout_outcome: record.toPayoutOutcome,
            reason: record.reason,
            evidence_json: record.evidenceJson,
            row_fingerprint: record.rowFingerprint,
            request_fingerprint: record.requestFingerprint,
            status: "proposed",
            proposed_by: record.proposedBy,
            proposed_at: record.now,
            expires_at: record.expiresAt,
            audit_correlation_id: record.auditCorrelationId,
            created_at: record.now,
            updated_at: record.now,
          })
          .returning();

        await this.logAuditInTx(
          tx,
          record.proposedBy,
          PAYOUT_REPAIR_AUDIT_ACTIONS.PROPOSED,
          `Payout repair ${requestId} (correlation ${record.auditCorrelationId}) PROPOSED by ${record.proposedBy} ` +
            `for ledger row ${record.ledgerEntryId} (${record.entryType}). Reviewed state: ` +
            `status '${record.fromStatus}', payout outcome '${record.fromPayoutOutcome ?? "NULL"}'; ` +
            `proposed state: status '${record.toStatus}', payout outcome '${record.toPayoutOutcome}'. ` +
            `Row fingerprint ${record.rowFingerprint.slice(0, 16)}. ` +
            `Expires ${record.expiresAt.toISOString()}. No payout was submitted; a DIFFERENT administrator must confirm.`,
        );

        return inserted[0];
      });
      return { ok: true, code: "PROPOSED", request: row };
    } catch (error: any) {
      if (error?.code === "23505") return { ok: false, code: "DUPLICATE_OPEN_REQUEST" };
      console.error("Database write failed:", error);
      return { ok: false, code: "WRITE_FAILED" };
    }
  }

  /**
   * CONFIRM a proposal — the ONLY code path in this application that may return
   * a stranded payout leg to the canonical never-submitted state.
   *
   * ORDER OF OPERATIONS (each step fails closed, and nothing is assumed):
   *   1. re-read the request inside the transaction;
   *   2. refuse a non-open request (duplicate/replay), and report an already
   *      expired request as EXPIRED without writing a second audit row;
   *   3. expire an elapsed proposal BEFORE the self-confirmation check, so the
   *      proposer can clean it up — and check the CAS result before auditing;
   *   4. refuse self-confirmation of a still-live proposal;
   *   5. verify the request is byte-for-byte what was reviewed (fingerprint);
   *   6. re-read ALL evidence and re-run the eligibility rule;
   *   7. verify the target row is unchanged since the proposal;
   *   8. claim the request with a CAS, so concurrent confirmations cannot both
   *      proceed;
   *   9. write the confirmation audit row BEFORE the money row is touched;
   *  10. apply the ONE ledger CAS, guarded on the exact reviewed state.
   *
   * CONCURRENCY. `SELECT ... FOR UPDATE` is not used: it appears nowhere in this
   * repository and is not supported by the in-memory database double the tests
   * run against. The guarantee is the same one every other payout write in this
   * codebase uses — a single conditional UPDATE whose WHERE clause names the
   * exact prior state, with `.returning()` deciding the winner. In PostgreSQL
   * that statement takes the row lock itself, so two confirmations serialise and
   * the loser matches zero rows.
   *
   * ATOMICITY. Everything above happens in one `drizzleDb.transaction`, so in
   * PostgreSQL the audit row, the request transition and the ledger repair
   * commit together or not at all. If the audit insert throws, the repair is
   * rolled back — an unaudited repair is impossible. (The in-memory test double
   * executes BEGIN/COMMIT as no-ops and cannot model rollback; tests therefore
   * assert the ORDER — audit attempted before the ledger write — and that a
   * thrown audit write aborts before any state change.)
   */
  public async confirmPayoutRepairRequest(params: {
    requestId: string;
    confirmer: string;
    now?: Date;
  }): Promise<{
    ok: boolean;
    code: string;
    request?: any;
    eligibility?: PayoutRepairEligibility;
    detail?: string;
  }> {
    const now = params.now ?? new Date();
    try {
      return await drizzleDb.transaction(async (tx: any) => {
        const requestRows = await tx
          .select()
          .from(payoutRepairRequestsTable)
          .where(eq(payoutRepairRequestsTable.id, params.requestId));
        const request = requestRows[0];
        if (!request) return { ok: false, code: "NOT_FOUND" };
        if (request.status === "confirmed") return { ok: false, code: "ALREADY_CONFIRMED", request };
        if (request.status === "expired") return { ok: false, code: "EXPIRED", request };
        if (request.status !== "proposed") return { ok: false, code: "REQUEST_NOT_OPEN", request };

        // F3 — EXPIRY IS EVALUATED BEFORE SELF-CONFIRMATION.
        // The proposer is allowed to drive their own request to `expired` (and
        // therefore to clean it up) when the window has elapsed; they are still
        // never allowed to CONFIRM it. Checking self-confirmation first trapped
        // expired proposals behind a second administrator.
        if (isPayoutRepairRequestExpired(request, now)) {
          const expiredRows = await tx
            .update(payoutRepairRequestsTable)
            .set({
              status: "expired",
              outcome_detail: "The 24-hour proposal window elapsed before confirmation.",
              updated_at: now,
            })
            .where(
              and(
                eq(payoutRepairRequestsTable.id, params.requestId),
                eq(payoutRepairRequestsTable.status, "proposed"),
                lte(payoutRepairRequestsTable.expires_at, now),
              ),
            )
            .returning();
          // THE CAS RESULT IS CHECKED BEFORE ANY EXPIRY AUDIT IS WRITTEN. Under
          // READ COMMITTED a concurrent confirmation can win this race; the
          // loser matches zero rows, must not claim an expiry that did not
          // happen, and must never overwrite the successful confirmation.
          if (!expiredRows[0]) {
            const latestRows = await tx
              .select()
              .from(payoutRepairRequestsTable)
              .where(eq(payoutRepairRequestsTable.id, params.requestId));
            const latest = latestRows[0] ?? request;
            if (latest.status === "confirmed") {
              return { ok: false, code: "ALREADY_CONFIRMED", request: latest };
            }
            if (latest.status === "expired") {
              return { ok: false, code: "EXPIRED", request: latest };
            }
            return { ok: false, code: "REQUEST_NOT_OPEN", request: latest };
          }
          await this.logAuditInTx(
            tx,
            "SYSTEM",
            PAYOUT_REPAIR_AUDIT_ACTIONS.EXPIRED,
            `Payout repair ${request.id} (correlation ${request.audit_correlation_id}) EXPIRED without repair: ` +
              `the 24-hour window ended before confirmation. Ledger row ${request.ledger_entry_id} was not modified.`,
          );
          return { ok: false, code: "EXPIRED", request };
        }

        // DUAL CONTROL (D4): the proposer may never confirm their own request.
        // Enforced here, in the service and by a CHECK constraint in the table.
        if (String(request.proposed_by) === String(params.confirmer)) {
          return { ok: false, code: "SELF_CONFIRMATION_FORBIDDEN", request };
        }

        // The request must be exactly what was reviewed. A rewritten proposal
        // (an operation, source state, fingerprint or expiry changed in the
        // database) can never be confirmed.
        const expectedRequestFingerprint = payoutRepairRequestFingerprint(request);
        if (
          !request.request_fingerprint ||
          String(request.request_fingerprint) !== expectedRequestFingerprint
        ) {
          await this.logAuditInTx(
            tx,
            params.confirmer,
            PAYOUT_REPAIR_AUDIT_ACTIONS.REFUSED,
            `Payout repair ${request.id} REFUSED at confirmation: the stored request does not match its own ` +
              `reviewed fingerprint. Ledger row ${request.ledger_entry_id} was not modified.`,
          );
          return { ok: false, code: "REQUEST_TAMPERED", request };
        }
        if (String(request.repair_operation) !== "release_rejected_leg") {
          return { ok: false, code: "UNSUPPORTED_OPERATION", request };
        }

        // ---- 5. RE-READ AND RE-EVALUATE (D3) --------------------------------
        // Nothing about the proposal is trusted at this point: the evidence is
        // read again inside this transaction and the rule is applied again.
        const evidence = await this.readPayoutRepairEvidence(tx, String(request.ledger_entry_id));
        const eligibility = evaluatePayoutRepairEligibility(evidence);

        if (!eligibility.eligible) {
          await this.logAuditInTx(
            tx,
            params.confirmer,
            PAYOUT_REPAIR_AUDIT_ACTIONS.REFUSED,
            `Payout repair ${request.id} REFUSED at confirmation: the row is no longer eligible ` +
              `(${eligibility.blockingCodes.join(", ")}). Ledger row ${request.ledger_entry_id} was not modified.`,
          );
          return { ok: false, code: "INELIGIBLE", eligibility, request };
        }

        // ---- 6. THE ROW MUST BE EXACTLY WHAT WAS REVIEWED -------------------
        const currentRowFingerprint = payoutRowFingerprint(evidence.ledgerEntry);
        const sameOutcome =
          (eligibility.fromOutcome ?? null) === (request.from_payout_outcome ?? null);
        if (
          String(currentRowFingerprint) !== String(request.row_fingerprint) ||
          String(eligibility.fromStatus ?? "") !== String(request.from_status ?? "") ||
          !sameOutcome
        ) {
          await this.logAuditInTx(
            tx,
            params.confirmer,
            PAYOUT_REPAIR_AUDIT_ACTIONS.REFUSED,
            `Payout repair ${request.id} REFUSED at confirmation: the ledger row changed after the proposal ` +
              `(stale state). Ledger row ${request.ledger_entry_id} was not modified.`,
          );
          return { ok: false, code: "STALE_TARGET_STATE", eligibility, request };
        }

        // ---- 7. CLAIM THE REQUEST (CAS) -------------------------------------
        // The proposal becomes `confirmed` exactly once. A concurrent or replayed
        // confirmation matches zero rows and can never reach the ledger write.
        const confirmedRows = await tx
          .update(payoutRepairRequestsTable)
          .set({
            status: "confirmed",
            confirmed_by: params.confirmer,
            confirmed_at: now,
            outcome: "applied",
            outcome_detail:
              `Eligibility re-evaluated at confirmation (${eligibility.blockingCodes.length} blocking conditions). ` +
              `Reviewed row fingerprint ${String(request.row_fingerprint).slice(0, 16)} re-verified before the write.`,
            updated_at: now,
          })
          .where(
            and(
              eq(payoutRepairRequestsTable.id, params.requestId),
              eq(payoutRepairRequestsTable.status, "proposed"),
              isNull(payoutRepairRequestsTable.confirmed_by),
            ),
          )
          .returning();
        if (!confirmedRows[0]) return { ok: false, code: "ALREADY_CONFIRMED", request };

        // ---- 8. AUDIT BEFORE THE MONEY ROW IS TOUCHED -----------------------
        // Placed before the ledger write on purpose: if this insert fails, the
        // surrounding transaction rolls back and the repair never happens, so a
        // repaired row can never exist without its audit record. The details name
        // the row, the transition, both administrators and the correlation id —
        // and only a MASKED destination.
        // F4 — the ONLY local corroboration of the refusal (`failure_reason`) is
        // preserved here before the ledger write appends to it. The copy is
        // redacted (phone-like runs masked, length bounded) so the audit trail
        // cannot become a destination leak.
        const previousFailureReason = evidence.ledgerEntry?.failure_reason ?? null;
        const previousFailureForAudit = redactPayoutFailureReasonForAudit(previousFailureReason);
        await this.logAuditInTx(
          tx,
          params.confirmer,
          PAYOUT_REPAIR_AUDIT_ACTIONS.CONFIRMED,
          `Payout repair ${request.id} (correlation ${request.audit_correlation_id}) CONFIRMED by ${params.confirmer}; ` +
            `proposed by ${request.proposed_by}. Ledger row ${request.ledger_entry_id} (${request.entry_type}) ` +
            `released from 'failed'/'rejected' to 'pending'/'not_submitted'. Destination ` +
            `${maskLedgerDestination(evidence.ledgerEntry?.phone_or_till) ?? "unknown"}. ` +
            `Pre-repair evidence preserved: status '${String(evidence.ledgerEntry?.status ?? "NULL")}', ` +
            `outcome '${String(evidence.ledgerEntry?.payout_outcome ?? "NULL")}', ` +
            `provider batch '${String(evidence.ledgerEntry?.provider_batch_id ?? "NULL")}', ` +
            `failure reason "${previousFailureForAudit ?? "(none)"}". ` +
            `No payout was submitted, retried or executed by this repair; the row is merely eligible again for the ` +
            `ordinary, separately authorized submission path.`,
        );

        // ---- 9. THE ONE LEDGER TRANSITION -----------------------------------
        // Guarded on the exact reviewed state, so a row that changed between the
        // read above and this write (another worker, a provider webhook, a manual
        // edit) is NOT repaired. Failure throws: in PostgreSQL that rolls back
        // the request claim and the audit row with it.
        // F4 — the original text is APPENDED, never replaced, so the ledger row
        // itself continues to carry the refusal evidence that made it eligible.
        const repairNote =
          `Released to unsubmitted by audited payout repair ${request.id}. ` +
          `A provider refusal was recorded for the earlier attempt; no transfer was executed then. ` +
          `This repair submitted no payout.`;
        const preservedFailureReason =
          previousFailureReason && String(previousFailureReason).trim() !== ""
            ? `${String(previousFailureReason).trim()} | ${repairNote}`
            : repairNote;
        const ledgerRows = await tx
          .update(ledgerTable)
          .set({
            status: "pending",
            payout_outcome: "not_submitted",
            // The failure reason keeps the original refusal and appends the
            // causal record of the repair itself. Provider identity columns are
            // deliberately NOT cleared: destroying them would erase evidence,
            // and they are the only handle an operator has for reconciling the
            // earlier attempt.
            failure_reason: preservedFailureReason,
          })
          .where(
            and(
              eq(ledgerTable.id, request.ledger_entry_id),
              eq(ledgerTable.status, "failed"),
              eq(ledgerTable.payout_outcome, "rejected"),
              isNull(ledgerTable.provider_transaction_id),
            ),
          )
          .returning({ id: ledgerTable.id });

        if (!ledgerRows[0]) {
          throw new Error(
            "Ledger row changed between the confirmation read and the repair write; aborting the repair.",
          );
        }

        return { ok: true, code: "CONFIRMED", request: confirmedRows[0], eligibility };
      });
    } catch (error) {
      console.error("Database write failed:", error);
      return {
        ok: false,
        code: "WRITE_FAILED",
        detail: "The repair transaction failed. Nothing is reported as applied; re-read the request before retrying.",
      };
    }
  }

  // Agent earnings for the Agent Hub, split into the two states that actually
  // exist in the ledger — PENDING SETTLEMENT and COMPLETED (PAID) — because a
  // single completed-only total is misleading.
  //
  // THE DEFECT THIS CLOSES: a claim whose handover has been confirmed sits in
  // 'pending_settlement' for the whole dispute window, with its agent_payout
  // ledger row booked as 'pending' and NOTHING disbursed yet. The Hub showed
  // AGENT EARNINGS — authoritative payout ledger rows reconciled with claim state.
  //   totalEarned                 provider-confirmed completed agent payouts
  //   pendingSettlementEarnings   pending rows for pending_settlement/releasing claims
  //   disputedSettlementEarnings  pending rows frozen by a disputed claim
  //   reviewRequiredEarnings      pending rows whose claim state is missing or inconsistent
  // Failed rows are not counted as paid or pending. Accepted/unknown provider
  // outcomes remain pending but are never treated as completed or automatically
  // resubmitted. Claim status is used only to label the pending money safely; the
  // ledger remains the source of every amount.
  public async getAgentEarnings(agentId: string): Promise<{
    /** Completed (genuinely provider-confirmed and paid) agent earnings. */
    totalEarned: number;
    completedPayoutsCount: number;
    /** Pending rows on claims still in settlement or payout processing. */
    pendingSettlementEarnings: number;
    pendingSettlementsCount: number;
    /** Pending rows frozen because the claim is under dispute. */
    disputedSettlementEarnings: number;
    disputedSettlementsCount: number;
    /** Pending rows whose claim state is inconsistent or unavailable. */
    reviewRequiredEarnings: number;
    reviewRequiredCount: number;
  }> {
    const noEarnings = {
      totalEarned: 0,
      completedPayoutsCount: 0,
      pendingSettlementEarnings: 0,
      pendingSettlementsCount: 0,
      disputedSettlementEarnings: 0,
      disputedSettlementsCount: 0,
      reviewRequiredEarnings: 0,
      reviewRequiredCount: 0,
    };
    try {
      const [ledgerEntries, claims] = await Promise.all([this.getLedger(), this.getClaims()]);
      const claimById = new Map<string, Claim>(claims.map((claim) => [claim.id, claim] as const));
      const allAgentPayoutRows = ledgerEntries.filter(
        (row) => row.type === 'agent_payout' && row.item_id,
      );

      // New payout rows carry the immutable recipient captured at booking.
      // Older rows have NULL and are attributed only when append-only assignment
      // history proves who held the item at the payout row's recorded time.
      // Current item assignment is deliberately NOT a fallback: an item may
      // have been reassigned after the payout was earned.
      const legacyItemIds = [...new Set(allAgentPayoutRows
        .filter((row) => !row.agent_recipient_id && row.item_id)
        .map((row) => row.item_id as string))];
      const histories = new Map<string, ItemAgentAssignment[]>();
      await Promise.all(legacyItemIds.map(async (itemId) => {
        histories.set(itemId, await this.getItemAssignmentHistory(itemId));
      }));
      const historicalRecipient = (row: LedgerEntry): string | null => {
        if (row.agent_recipient_id) return row.agent_recipient_id;
        if (!row.item_id) return null;
        const payoutAt = Date.parse(row.created_at);
        if (!Number.isFinite(payoutAt)) return null;
        const history = histories.get(row.item_id) ?? [];
        let holder: string | null = null;
        for (const event of history) {
          const assignedAt = Date.parse(event.created_at);
          if (!Number.isFinite(assignedAt) || assignedAt > payoutAt) break;
          holder = event.new_agent_id;
        }
        return holder;
      };
      const agentPayoutRows = allAgentPayoutRows.filter(
        (row) => historicalRecipient(row) === agentId,
      );
      const sumOf = (rows: LedgerEntry[]) =>
        rows.reduce((sum, row) => sum + (typeof row.amount === 'string' ? parseFloat(row.amount) : row.amount), 0);

      const completedPayouts = agentPayoutRows.filter((row) => row.status === 'completed');
      const pendingRows = agentPayoutRows.filter((row) => row.status === 'pending');
      const pendingSettlements = pendingRows.filter((row) => {
        const status = row.claim_id ? claimById.get(row.claim_id)?.status : null;
        return (status === 'pending_settlement' || status === 'releasing')
          && row.payout_outcome === 'not_submitted';
      });
      const disputedSettlements = pendingRows.filter((row) => {
        const status = row.claim_id ? claimById.get(row.claim_id)?.status : null;
        return status === 'disputed';
      });
      const reviewRequired = pendingRows.filter((row) => {
        const status = row.claim_id ? claimById.get(row.claim_id)?.status : null;
        if (status === 'disputed') return false;
        if (status === 'pending_settlement' || status === 'releasing') {
          // An ambiguous/accepted provider outcome is still pending in the
          // ledger, but it is NOT an untouched payout awaiting the scheduler.
          // Keep it visible in the review-required bucket until reconciliation.
          return row.payout_outcome !== 'not_submitted';
        }
        return true;
      });

      return {
        totalEarned: sumOf(completedPayouts),
        completedPayoutsCount: completedPayouts.length,
        pendingSettlementEarnings: sumOf(pendingSettlements),
        pendingSettlementsCount: pendingSettlements.length,
        disputedSettlementEarnings: sumOf(disputedSettlements),
        disputedSettlementsCount: disputedSettlements.length,
        reviewRequiredEarnings: sumOf(reviewRequired),
        reviewRequiredCount: reviewRequired.length,
      };
    } catch (error) {
      console.error("Failed to compute agent earnings:", error);
      throw new Error("Failed to compute agent earnings.", { cause: error });
    }
  }

  public async getAuditLogs(): Promise<AuditLog[]> {
    try {
      const rows = await drizzleDb.select().from(auditLogTable);
      return rows.map(parseAuditLog);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query audit logs.", { cause: error });
    }
  }

  /**
   * Returns a bounded (newest-first) window of recent audit log entries for the
   * admin dashboard bulk payload.
   *
   * The dashboard is fetched on every console page-load, so we must never ship the
   * full historical audit trail in the bulk response. A bounded window of the most
   * recent entries is enough for at-a-glance operational awareness, and the audit
   * attribution tests rely on deterministic ordering: when two entries share the same
   * created_at, we order by id DESC so the "newest" entry is deterministic and
   * repeatable.
   */
  public async getRecentAuditLogs(limit: number = 100): Promise<AuditLog[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(auditLogTable)
        .orderBy(desc(auditLogTable.created_at), desc(auditLogTable.id))
        .limit(limit);
      return rows.map(parseAuditLog);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query recent audit logs.", { cause: error });
    }
  }

  /**
   * PROGRAMME 1 / WS4 — a BOUNDED window of the audit trail, optionally scoped to
   * ONE action, for the admin console's audit surface
   * (GET /api/admin/audit-logs).
   *
   * WHY THIS IS NOT getRecentAuditLogs() WITH A WHERE CLAUSE
   * The dashboard's window is a fixed operational read with no caller input. This
   * one accepts a caller-chosen size and filter, so the bound is validated by the
   * ROUTE (config/auditLogWindow.ts rejects anything outside 1..AUDIT_LOG_WINDOW_MAX
   * instead of clamping it) and applied here as a hard `limit`. There is no code
   * path that reads an unbounded audit trail.
   *
   * Same ordering rule as getRecentAuditLogs(): newest first by created_at, with
   * id DESC as the tiebreaker, so two entries sharing a timestamp still come back
   * in a deterministic, repeatable order.
   */
  public async getAuditLogsWindow(limit: number = 100, action: string | null = null): Promise<AuditLog[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(auditLogTable)
        .where(action ? eq(auditLogTable.action, action) : undefined)
        .orderBy(desc(auditLogTable.created_at), desc(auditLogTable.id))
        .limit(limit);
      return rows.map(parseAuditLog);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query the audit log window.", { cause: error });
    }
  }

  // ===========================================================================
  // BATCH 3 (STAGE 3B-2) — THE APPEND-ONLY ASSIGNMENT HISTORY AND ITS ONE
  // WRITER.
  //
  // WHY A TRANSACTION-SCOPED HELPER, NOT "A SECOND STATEMENT AFTER THE UPDATE".
  // An assignment and the record of that assignment are ONE fact. Writing the
  // history as a best-effort follow-up on the pooled connection — the shape
  // audit logging has always had — would allow exactly the two failures this
  // stage exists to remove: a committed assignment with no traceable event (the
  // follow-up throws or the process dies), or an event describing an assignment
  // that was then rolled back. Every caller therefore passes its transaction
  // handle, so the mutation and the event commit or roll back together.
  //
  // WHY IT VALIDATES THE VOCABULARY ITSELF. The table's CHECK constraints are
  // the database's copy of these rules, but the in-memory test double does not
  // enforce CHECK constraints at all, so an out-of-vocabulary value would pass
  // every test and fail only in production. These guards make the two engines
  // agree, and they run BEFORE the insert so a bad event can never be the
  // reason a transaction aborts half-way.
  //
  // WHAT IT REFUSES TO WRITE (each one is a bug in the caller, not a data
  // condition): a non-mutation (previous === new), a system event naming a human
  // actor, an admin event with no actor, or a missing/blank agent.
  // ===========================================================================
  private async insertItemAssignmentEventInTx(
    tx: { insert: Function; select: Function },
    event: {
      itemId: string;
      previousAgentId: string | null;
      /**
       * The holder AFTER the mutation, or `null` for an unassignment (Stage
       * 3B-3). `null` is not "unknown": it is the recorded fact that nobody
       * holds the item, and it is only legal together with `unassigned`.
       */
      newAgentId: string | null;
      assignmentMethod: string;
      triggerSource: string;
      actorId: string | null;
      actorRole: string;
      reason: string | null;
      distanceKm: number | string | null | undefined;
    },
  ): Promise<string> {
    if (!event.itemId) {
      throw new Error('An assignment event requires an item id.');
    }
    // `assigned` / `reassigned` / `unassigned` is DERIVED, never supplied:
    // whether a predecessor existed — and whether anyone holds the item now — is
    // a property of the mutation, and a caller that could state it could also
    // state it wrongly.
    const eventType: ItemAssignmentEventType =
      event.newAgentId === null ? 'unassigned' : event.previousAgentId ? 'reassigned' : 'assigned';

    if (eventType === 'unassigned' && !event.previousAgentId) {
      throw new Error(
        `Refusing to record an unassignment for item ${event.itemId}: no previous holder was named, so nothing was removed.`,
      );
    }
    if (eventType !== 'unassigned' && !event.newAgentId) {
      throw new Error(
        `Refusing to record an assignment event for item ${event.itemId}: the incoming agent id is required.`,
      );
    }
    if (event.previousAgentId && event.previousAgentId === event.newAgentId) {
      throw new Error(
        `Refusing to record an assignment event for item ${event.itemId}: the holder did not change.`,
      );
    }
    if (!isItemAssignmentEventType(eventType)) {
      throw new Error(`Unrecognised assignment event type: ${String(eventType)}`);
    }
    if (!isItemAssignmentMethod(event.assignmentMethod)) {
      throw new Error(`Unrecognised assignment method: ${String(event.assignmentMethod)}`);
    }
    if (!isItemAssignmentTriggerSource(event.triggerSource)) {
      throw new Error(`Unrecognised assignment trigger/source: ${String(event.triggerSource)}`);
    }
    if (!isItemAssignmentActorRole(event.actorRole)) {
      throw new Error(`Unrecognised assignment actor role: ${String(event.actorRole)}`);
    }
    if (event.actorRole === 'system' && event.actorId !== null) {
      throw new Error('A system-triggered assignment must not name a human actor.');
    }
    if (event.actorRole === 'admin' && (!event.actorId || !event.actorId.trim())) {
      throw new Error('A manual assignment must name the administrator who made it.');
    }
    // STAGE 3B-3 — A MANUAL CHANGE MUST SAY WHY.
    // The table's `reason` column is the only free text a human contributed, and
    // an administrator-driven row without one is exactly the untraceable record
    // this programme exists to remove. Automatic paths have no human reason and
    // are deliberately still allowed to write none.
    if (event.actorRole === 'admin' && (!event.reason || !event.reason.trim())) {
      throw new Error('A manual assignment change must record the administrator\'s reason.');
    }

    // Assignment history is ordered by created_at. JavaScript Date has
    // millisecond precision, so two mutations of the same item can otherwise
    // receive an identical timestamp; the random event id is a stable tie-break,
    // but it cannot tell which mutation happened last.
    //
    // Every caller writes the item mutation in this same transaction before
    // recording its event. That write serializes competing changes to the item
    // row. Read its transaction-visible history and make this timestamp strictly
    // later than every prior event for the item. This works with PostgreSQL and
    // the in-memory test double, which deliberately does not implement ORDER BY.
    // The existing id tie-break remains useful for legacy rows with collisions.
    const priorEvents = await tx
      .select({ created_at: itemAgentAssignmentsTable.created_at })
      .from(itemAgentAssignmentsTable)
      .where(eq(itemAgentAssignmentsTable.item_id, event.itemId));
    const latestPriorTimestamp = priorEvents.reduce((latest: number, row: { created_at?: Date | string | null }) => {
      const timestamp = row.created_at instanceof Date
        ? row.created_at.getTime()
        : Date.parse(String(row.created_at ?? ''));
      return Number.isFinite(timestamp) ? Math.max(latest, timestamp) : latest;
    }, Number.NEGATIVE_INFINITY);
    const now = Date.now();
    const createdAt = new Date(
      Number.isFinite(latestPriorTimestamp)
        ? Math.max(now, latestPriorTimestamp + 1)
        : now,
    );

    const id = 'ASG-' + Math.random().toString(36).substr(2, 9).toUpperCase();
    await tx.insert(itemAgentAssignmentsTable).values({
      id,
      item_id: event.itemId,
      previous_agent_id: event.previousAgentId,
      new_agent_id: event.newAgentId,
      event_type: eventType,
      assignment_method: event.assignmentMethod,
      trigger_source: event.triggerSource,
      actor_id: event.actorId,
      actor_role: event.actorRole,
      reason: event.reason,
      distance_km:
        event.distanceKm === null || event.distanceKm === undefined ? null : event.distanceKm.toString(),
      // Written explicitly rather than left to CURRENT_TIMESTAMP: the in-memory
      // double applies no column defaults, so an omitted value would be absent
      // in tests and the chronological ordering assertions would prove nothing.
      created_at: createdAt,
    });

    // The id is returned so a caller can hand the COMMITTED event to the
    // notification layer as its identity (Stage 3B-3): an event-derived
    // idempotency key is what lets a second assignment of the same item be
    // announced at all, while a retry of the same event stays suppressed.
    return id;
  }

  /**
   * BATCH 3 (STAGE 3B-2) — ONE item's assignment history, oldest first.
   *
   * The ONLY reader of `item_agent_assignments`. It is intentionally internal to
   * the data layer in this stage: no route, DTO or public projection calls it, so
   * no claimant, finder or public view gains a field. Stage 3B-3 (custody) and
   * any later reconciliation work read the same method rather than querying the
   * table directly, so the chronological contract has one definition.
   *
   * ORDER: `created_at` ascending, with `id` ascending as the tiebreaker — the
   * mirror image of getRecentAuditLogs()'s newest-first rule, for the same
   * reason: two events can share a timestamp, and an ordering that is not
   * total is not reproducible.
   *
   * KNOWN HARNESS LIMITATION: the in-memory test double ignores ORDER BY (it
   * filters WHERE and returns insertion order), so under test "chronological"
   * is demonstrated by insertion order plus the stored timestamps rather than by
   * executing this ORDER BY. On PostgreSQL this statement is the ordering.
   */
  public async getItemAssignmentHistory(itemId: string): Promise<ItemAgentAssignment[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(itemAgentAssignmentsTable)
        .where(eq(itemAgentAssignmentsTable.item_id, itemId))
        .orderBy(asc(itemAgentAssignmentsTable.created_at), asc(itemAgentAssignmentsTable.id));
      return rows.map(parseItemAgentAssignment);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to read the item's agent assignment history.", { cause: error });
    }
  }

    /**
   * FJ-02B — private Finder tracking lookup. The bearer credential is supplied
   * only as a SHA-256 digest; expired and revoked links are indistinguishable
   * from unknown links. This method returns an internal row for server-side
   * projection only — never serialize FoundItem directly to the public route.
   */
  public async getFoundItemTrackingByTokenHash(tokenHash: string, now: Date = new Date()): Promise<FoundItem | null> {
    try {
      const rows = await drizzleDb
        .select()
        .from(itemsTable)
        .where(and(
          eq(itemsTable.finder_tracking_token_hash, tokenHash),
          gt(itemsTable.finder_tracking_expires_at, now),
          isNull(itemsTable.finder_tracking_revoked_at),
        ))
        .limit(1);
      return rows.length > 0 ? parseFoundItem(rows[0]) : null;
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to resolve private Finder tracking link.", { cause: error });
    }
  }

  /** FJ-02B — revoke a bearer link without revealing whether it existed. */
  public async revokeFoundItemTrackingByTokenHash(tokenHash: string, revokedAt: Date = new Date()): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(itemsTable)
        .set({ finder_tracking_revoked_at: revokedAt })
        .where(and(
          eq(itemsTable.finder_tracking_token_hash, tokenHash),
          isNull(itemsTable.finder_tracking_revoked_at),
        ))
        .returning({ id: itemsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to revoke private Finder tracking link.", { cause: error });
    }
  }

  /**
   * FJ-02B — minimal claim progress evidence for a private Finder timeline.
   * Deliberately excludes claimant identity, contact, verification answers,
   * payment references, evidence URLs and internal notes.
   */
  public async getFinderTrackingClaims(itemId: string): Promise<Array<{
    status: string;
    created_at: string | null;
    agent_confirmed_at: string | null;
  }>> {
    try {
      const rows = await drizzleDb
        .select({
          status: claimsTable.status,
          created_at: claimsTable.created_at,
          agent_confirmed_at: claimsTable.agent_confirmed_at,
        })
        .from(claimsTable)
        .where(eq(claimsTable.item_id, itemId))
        .orderBy(asc(claimsTable.created_at), asc(claimsTable.id));
      return rows.map((row) => ({
        status: row.status,
        created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
        agent_confirmed_at: row.agent_confirmed_at ? new Date(row.agent_confirmed_at).toISOString() : null,
      }));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to read safe Finder tracking claim milestones.", { cause: error });
    }
  }

// Save new found item
  //
  // BATCH 3 (STAGE 3B-2) — THE FIRST ASSIGNMENT IS RECORDED HERE TOO.
  //
  // An item the finder's report matched is assigned BY THIS INSERT: the row is
  // born with `assigned_agent_id` set, so there is no later UPDATE for an event
  // to hang on. Leaving this out would make the most common assignment in the
  // system — a confident match at report time — the one assignment with no
  // history. The insert and its event therefore share ONE transaction.
  //
  // What is persisted is unchanged: same columns, same values, same audit line
  // (still written afterwards, exactly as before).
  //
  // The event is written only when the inserted row also carries a RECOGNISED
  // assignment method, because an event must state HOW the item was assigned and
  // this stage does not invent a method for a row that never recorded one. Every
  // production caller supplies one (routes/finderReport.ts passes
  // matchingResult.method); a test fixture that sets `assigned_agent_id` with no
  // method is a pre-existing inconsistency that stays exactly as it was —
  // unrecorded rather than mis-recorded.
  public async createItem(item: Omit<FoundItem, "created_at">): Promise<FoundItem> {
    try {
      const rows = await drizzleDb.transaction(async (tx) => {
        const inserted = await tx
          .insert(itemsTable)
          .values({
            id: item.id,
            // PHASE 16.1 (BATCH 1): explicitly null when unclassified. An empty
            // string would violate the category FK and would also make an
            // unclassified item indistinguishable from a broken one.
            category_id: item.category_id || null,
            suggested_category_id: item.suggested_category_id || null,
            finder_selected_category_id: item.finder_selected_category_id || null,
            category_suggestion_confidence: item.category_suggestion_confidence !== undefined && item.category_suggestion_confidence !== null
              ? String(item.category_suggestion_confidence)
              : null,
            item_name: item.item_name ?? null,
            found_date: item.found_date ?? null,
            sensitive_preview_photo_url: item.sensitive_preview_photo_url ?? null,
            reported_document_type: item.reported_document_type ?? null,
            item_attributes: normalizeFoundItemAttributes(item.item_attributes) as Record<string, string>,
            photo_url: item.photo_url,
            ocr_extracted_number: item.ocr_extracted_number,
            ocr_extracted_name: item.ocr_extracted_name,
            document_number_hash: item.document_number_hash,
            document_name_fuzzy: item.document_name_fuzzy,
            verified_document_number_clues: item.verified_document_number_clues ?? {},
            location_description: item.location_description,
            // PHASE 9D: explicit null checks so a VALID coordinate of exactly 0
            // is persisted as 0 rather than silently becoming NULL (audit
            // finding C3). Callers are expected to have validated the pair with
            // services/coordinates.ts; this only removes the falsy-zero bug.
            latitude: item.latitude !== undefined && item.latitude !== null ? String(item.latitude) : null,
            longitude: item.longitude !== undefined && item.longitude !== null ? String(item.longitude) : null,
            // PHASE 9D: the finder's explicitly chosen canonical county (see the
            // column comment in schema.ts). Stored verbatim because it has
            // already been canonicalized by resolveCountyName() at the API
            // boundary; null for legacy/unknown.
            found_county: item.found_county || null,
            administrative_unit_id: item.administrative_unit_id || null,
            // GEO-D+ — only an AUTHORITATIVE geography source is ever persisted.
            // The finder report route passes 'user_selected'; anything else (or a
            // legacy/absent value) stores NULL. No coordinate axis on items.
            location_source: isAuthoritativeLocationSource(item.location_source) ? item.location_source : null,
            finder_phone: item.finder_phone,
            assigned_agent_id: item.assigned_agent_id,
            status: item.status,
            flaggedForReview: item.flaggedForReview || false,
            isDescriptionOnly: item.isDescriptionOnly || false,
            description: item.description,
            is_sensitive_document: item.is_sensitive_document,
            rejection_reason: item.rejection_reason || null,
            locked_total_fee: item.locked_total_fee !== undefined && item.locked_total_fee !== null ? String(item.locked_total_fee) : null,
            locked_finder_share: item.locked_finder_share !== undefined && item.locked_finder_share !== null ? String(item.locked_finder_share) : null,
            locked_agent_share: item.locked_agent_share !== undefined && item.locked_agent_share !== null ? String(item.locked_agent_share) : null,
            locked_platform_share: item.locked_platform_share !== undefined && item.locked_platform_share !== null ? String(item.locked_platform_share) : null,
            agent_assignment_method: item.agent_assignment_method,
            agent_assignment_distance_km: item.agent_assignment_distance_km !== undefined && item.agent_assignment_distance_km !== null ? String(item.agent_assignment_distance_km) : null,
            needs_manual_agent_reassignment: item.needs_manual_agent_reassignment || false,
            finder_email: item.finder_email || null,
            finder_tracking_token_hash: item.finder_tracking_token_hash || null,
            finder_tracking_expires_at: item.finder_tracking_expires_at ? new Date(item.finder_tracking_expires_at) : null,
            finder_tracking_revoked_at: item.finder_tracking_revoked_at ? new Date(item.finder_tracking_revoked_at) : null,
            declared_value: item.declared_value !== undefined && item.declared_value !== null ? String(item.declared_value) : null,
            fee_ceiling_applied: item.fee_ceiling_applied || false,
          })
          .returning();

        const assignedAgentId = item.assigned_agent_id;
        const assignmentMethod = item.agent_assignment_method;
        if (assignedAgentId && isItemAssignmentMethod(assignmentMethod)) {
          await this.insertItemAssignmentEventInTx(tx, {
            itemId: item.id,
            // A report-time match has no predecessor: the row did not exist.
            previousAgentId: null,
            newAgentId: assignedAgentId,
            assignmentMethod,
            triggerSource: 'finder_report',
            actorId: null,
            actorRole: 'system',
            // No human reason exists, so none is recorded.
            reason: null,
            distanceKm: item.agent_assignment_distance_km,
          });
        }

        return inserted;
      });

      await this.logAudit(
        "SYSTEM",
        "CREATE_ITEM",
        `Finder reported found ${item.category_id} (Code: ${item.id}) assigned to agent ${item.assigned_agent_id}`
      );

      return parseFoundItem(rows[0]);
    } catch (error) {
      console.error("Database write failed:", error);
      throw new Error("Failed to save found item.", { cause: error });
    }
  }

  // Update item status.
  //
  // ATOMIC-AUDIT (Phase 6G): the status mutation and its audit row commit in
  // ONE transaction, mirroring the central transition contract. Before this
  // change the two writes were independent — a failure between them either
  // lost the audit record for a mutation that committed, or (never) recorded
  // an audit row for a mutation that rolled back.
  public async updateItemStatus(id: string, status: FoundItem["status"]): Promise<void> {
    try {
      await drizzleDb.transaction(async (tx) => {
        await tx.update(itemsTable).set({ status }).where(eq(itemsTable.id, id));
        await this.logAuditInTx(tx, "SYSTEM", "UPDATE_ITEM_STATUS", `Item ${id} status changed to ${status}`);
      });
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to update item status.", { cause: error });
    }
  }

  // Update item status with rejection reason.
  //
  // `actor` is the identity recorded in the audit trail. It is an explicit
  // parameter rather than a hard-coded string because two genuinely different
  // callers exist: an authenticated agent rejecting a drop-off at their hub,
  // and an authenticated administrator rejecting an item from the console.
  // Attributing both to "SYSTEM" made a manual admin rejection
  // indistinguishable from an internal process action. The default preserves
  // the previous behaviour for any future system-level caller that does not
  // supply an identity.
  public async rejectItem(id: string, reason: string, actor: string = "SYSTEM"): Promise<void> {
    try {
      // ATOMIC-AUDIT (Phase 6G): rejection and its audit row commit together.
      await drizzleDb.transaction(async (tx) => {
        await tx
          .update(itemsTable)
          .set({ status: "rejected", rejection_reason: reason })
          .where(eq(itemsTable.id, id));
        await this.logAuditInTx(tx, actor, "REJECT_ITEM", `Item ${id} was rejected. Reason: ${reason}`);
      });
    } catch (error) {
      console.error("Database reject failed:", error);
      throw new Error("Failed to reject item.", { cause: error });
    }
  }

  // Moves an item into (or back out of) the stolen-property review states.
  // The platform never adjudicates the underlying accusation — this only
  // ever changes the item's visibility/claimability, never publishes a
  // named accusation, and every transition is logged with who did it and
  // why for later audit.
  public async setItemReviewStatus(id: string, status: "suspected_stolen" | "legal_hold" | "at_agent", reason: string, adminUser: string): Promise<void> {
    try {
      // ATOMIC-AUDIT (Phase 6G): the review-state change and its audit row
      // commit in ONE transaction — same rationale as updateItemStatus above.
      await drizzleDb.transaction(async (tx) => {
        await tx.update(itemsTable).set({ status }).where(eq(itemsTable.id, id));
        await this.logAuditInTx(tx, adminUser, "ITEM_REVIEW_STATUS_" + status.toUpperCase(), `Item ${id}: ${reason}`);
      });
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to update item review status.", { cause: error });
    }
  }

  // Check if a phone number has been manually cleared by admin
  public async isPhoneCleared(phoneNumber: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .select()
        .from(phoneReputationsTable)
        .where(eq(phoneReputationsTable.phone_number, phoneNumber));
      return rows.length > 0 ? rows[0].is_cleared : false;
    } catch (error) {
      console.error("Failed to check if phone is cleared:", error);
      return false;
    }
  }

  // Manually clear/reset a phone number's reputation block.
  //
  // `actor` is the identity recorded in the audit trail. It was previously the
  // hard-coded literal "ADMIN", which meant the audit entry could never answer
  // "which administrator cleared this fraud/reputation flag?". The default
  // keeps an explicit, honest system identity for any non-admin internal
  // caller rather than silently attributing its work to an administrator.
  public async clearPhoneReputation(phoneNumber: string, actor: string = "SYSTEM"): Promise<void> {
    try {
      const rows = await drizzleDb
        .select()
        .from(phoneReputationsTable)
        .where(eq(phoneReputationsTable.phone_number, phoneNumber));
      
      if (rows.length > 0) {
        await drizzleDb
          .update(phoneReputationsTable)
          .set({ is_cleared: true, updated_at: new Date() })
          .where(eq(phoneReputationsTable.phone_number, phoneNumber));
      } else {
        await drizzleDb
          .insert(phoneReputationsTable)
          .values({
            phone_number: phoneNumber,
            is_cleared: true,
          });
      }
      await this.logAudit(actor, "CLEAR_PHONE_REPUTATION", `Reputation flag manually cleared for phone ${phoneNumber}`);
    } catch (error) {
      console.error("Failed to clear phone reputation:", error);
      throw new Error("Failed to clear phone reputation.", { cause: error });
    }
  }

  // PERFORMANCE: getPhoneReputation() used to call the unfiltered
  // this.getItems() (every item, every status, every historical row —
  // see the comment on getItemsByStatus above) purely to filter down to
  // one finder's own items in application code. This is called on every
  // single item report submission (POST /api/items/report), so it ran a
  // full-table scan-and-sign on the highest-write-frequency endpoint in
  // the app. Scoped to a single indexed WHERE clause instead.
  public async getItemsByFinderPhone(phoneNumber: string): Promise<FoundItem[]> {
    try {
      const rows = await drizzleDb.select().from(itemsTable).where(eq(itemsTable.finder_phone, phoneNumber));
      const items = rows.map(parseFoundItem);
      return Promise.all(items.map(signFoundItem));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query items by finder phone.", { cause: error });
    }
  }

  // Get lightweight reputation metrics per phone number
  public async getPhoneReputation(phoneNumber: string): Promise<{ total_reports: number; rejected_reports: number; autoFlag: boolean }> {
    try {
      const phoneItems = await this.getItemsByFinderPhone(phoneNumber);
      const total_reports = phoneItems.length;
      const rejected_reports = phoneItems.filter(i => i.status === "rejected").length;

      const isCleared = await this.isPhoneCleared(phoneNumber);

      let autoFlag = false;
      if (total_reports >= 3) {
        const ratio = rejected_reports / total_reports;
        if (ratio > 0.3) {
          autoFlag = !isCleared;
        }
      }

      return { total_reports, rejected_reports, autoFlag };
    } catch (error) {
      console.error("Failed to get phone reputation:", error);
      return { total_reports: 0, rejected_reports: 0, autoFlag: false };
    }
  }

  // Admin manually updates reviewed item details
  //
  // ===========================================================================
  // BATCH 3 (STAGE 3B-2) — A MANUAL ASSIGNMENT IS NOW (a) TRACEABLE and
  // (b) ATOMIC WITH ITS HISTORY ROW.
  //
  // (a) ATTRIBUTION IS MANDATORY. If the caller asks for an agent to be set, it
  // must say who did it, through which trigger/source, with which method and
  // with what reason — `assignmentEvent`. A manual assignment with no named
  // actor is exactly the record this stage exists to prevent, so the call is
  // REFUSED rather than written with an invented actor or an invented reason.
  // Passing `assigned_agent_id: null` (the pre-3B-3 way to clear a holder) is
  // now REFUSED: unassignment is a real operation with its own method
  // (`adminUnassignAgent`) that records the previous holder, the administrator
  // and the reason. A second, silent way to remove a holder would be a hole in
  // the history this stage exists to keep complete.
  //
  // (b) WHY A TRANSACTION *AND* A CAS-RETRY, NOT A READ-THEN-WRITE. The event
  // must name the holder that was ACTUALLY replaced. This method used to be a
  // single blind UPDATE, and the route captured the previous holder with a
  // separate pre-write read — a classic lost-update window: two administrators
  // saving at the same moment can both read "A" while only one of them really
  // replaced "A". Repeating that read here would make the recorded
  // `previous_agent_id` a guess.
  //
  // The repository has two established answers to this, and one of them is not
  // available: `SELECT ... FOR UPDATE` is explicitly avoided in this codebase
  // because the in-memory test double returns zero rows for it (see the
  // claim_payment_strikes transaction), so a locked read would be untestable.
  // What is used instead is the same pattern that transaction already relies on:
  // read the holder inside the transaction, then make the UPDATE CONDITIONAL on
  // it (`WHERE id = ? AND assigned_agent_id IS [NOT] ?`) and retry if it applied
  // to zero rows. Whichever write wins is therefore the one whose observed
  // previous holder is true, and the event is inserted in the SAME transaction
  // as that write.
  //
  // CUSTODY AND ELIGIBILITY (STAGE 3B-3). This method now enforces the custody
  // policy itself, in the same transaction as the write (see
  // describeManualAssignmentRefusal): an item that has already been received by a
  // hub, or already claimed, cannot be re-pointed from here, and the attempt is
  // REFUSED with an ItemAssignmentRefusedError rather than written. Target
  // eligibility is still the route's job via isAgentActionable() — this method
  // knows nothing about agents' operational status.
  // The audit line is still written after the transaction, unchanged.
  // ===========================================================================
  public async adminUpdateItem(
    id: string,
    updates: AdminItemUpdateFields,
    /**
     * Attribution for the assignment this call performs. Required whenever
     * `updates.assigned_agent_id` names an agent; ignored (and unused) when the
     * call makes no assignment.
     */
    assignmentEvent?: ItemAssignmentEventContext,
  ): Promise<ItemAssignmentOutcome | null> {
    const incomingAgentId =
      typeof updates.assigned_agent_id === 'string' && updates.assigned_agent_id.trim()
        ? updates.assigned_agent_id
        : null;

    // -----------------------------------------------------------------------
    // STAGE 3B-3 — REMOVING THE HOLDER IS NOT A FIELD EDIT.
    // -----------------------------------------------------------------------
    // Before this stage, `assigned_agent_id: null` cleared the holder with no
    // event, no reason and no actor: the one assignment mutation that could not
    // be traced. Unassignment now exists as a first-class operation
    // (`adminUnassignAgent`), which records the previous agent, the
    // administrator, the reason and the trigger in the same transaction, so this
    // method REFUSES to be a second, silent way to do the same thing. A caller
    // that reaches here with an empty agent id is a caller that has not been
    // updated, and failing loudly is the only way its history stays truthful.
    if (updates.assigned_agent_id !== undefined && !incomingAgentId) {
      throw new ItemAssignmentRefusedError(
        'unassignment_requires_endpoint',
        `adminUpdateItem(${id}): removing an assigned agent is an unassignment. Use adminUnassignAgent(), which records the previous holder, the administrator and the reason.`,
      );
    }

    if (incomingAgentId) {
      if (!assignmentEvent) {
        throw new Error(
          `adminUpdateItem(${id}): assigning an agent requires an ItemAssignmentEventContext. ` +
            'An assignment with no actor, trigger and reason cannot be recorded.',
        );
      }
      // Fail BEFORE the transaction opens, not half-way through it: a manual
      // assignment with no reason is refused by the event writer anyway, but doing
      // it here means no write is ever attempted for a request that cannot be
      // recorded (and, unlike a mid-transaction throw, this refusal is fully
      // observable in the in-memory harness, which applies no rollback).
      if (
        assignmentEvent.actorRole === 'admin' &&
        (typeof assignmentEvent.reason !== 'string' || !assignmentEvent.reason.trim())
      ) {
        throw new ItemAssignmentRefusedError(
          'reason_required',
          `adminUpdateItem(${id}): a manual assignment must record the administrator's reason.`,
        );
      }
      if (
        updates.agent_assignment_method !== undefined &&
        updates.agent_assignment_method !== assignmentEvent.method
      ) {
        throw new Error(
          `adminUpdateItem(${id}): agent_assignment_method (${updates.agent_assignment_method}) and ` +
            `the assignment event's method (${assignmentEvent.method}) disagree.`,
        );
      }
      return this.adminAssignAgentAtomically(id, updates, incomingAgentId, assignmentEvent);
    }

    try {
      // STAGE 3B-3 — `.returning()` IS THE EXISTENCE CHECK.
      // A blind UPDATE that matches zero rows still wrote an ADMIN_UPDATE_ITEM
      // audit line claiming an item had been reviewed, so a request for an item
      // that does not exist produced a phantom audit entry and a success reply.
      // The route now checks existence first; this makes the write itself refuse
      // to describe a row it did not touch, which also covers the (impossible
      // today, but not by construction) case of a concurrent hard delete.
      const written = await drizzleDb
        .update(itemsTable)
        .set({
          category_id: updates.category_id,
          ocr_extracted_number: updates.ocr_extracted_number,
          ocr_extracted_name: updates.ocr_extracted_name,
          document_number_hash: updates.document_number_hash,
          document_name_fuzzy: updates.document_name_fuzzy,
          description: updates.description,
          isDescriptionOnly: updates.isDescriptionOnly,
          flaggedForReview: updates.flaggedForReview,
          ...(updates.assigned_agent_id !== undefined && { assigned_agent_id: updates.assigned_agent_id }),
          ...(updates.agent_assignment_method !== undefined && { agent_assignment_method: updates.agent_assignment_method }),
          ...(updates.agent_assignment_distance_km !== undefined && {
            agent_assignment_distance_km: updates.agent_assignment_distance_km !== undefined && updates.agent_assignment_distance_km !== null
              ? updates.agent_assignment_distance_km.toString()
              : null
          }),
          ...(updates.needs_manual_agent_reassignment !== undefined && { needs_manual_agent_reassignment: updates.needs_manual_agent_reassignment }),
        })
        .where(eq(itemsTable.id, id))
        .returning({ id: itemsTable.id });

      if (written.length === 0) {
        throw new ItemAssignmentRefusedError(
          'item_not_found',
          `Item ${id} does not exist; no update and no audit entry were written.`,
        );
      }

      await this.logAudit("ADMIN", "ADMIN_UPDATE_ITEM", `Item ${id} was manually updated by admin.`);

      return null;
    } catch (error) {
      // A refusal is an ANSWER, not an infrastructure failure: re-throw it
      // unwrapped so the caller can map it to 404/409 and so its message
      // survives.
      if (error instanceof ItemAssignmentRefusedError) throw error;
      console.error("Database update failed:", error);
      throw new Error("Failed to update item by admin.", { cause: error });
    }
  }

  /**
   * BATCH 3 (STAGE 3B-2) — the ASSIGNMENT half of adminUpdateItem().
   *
   * ONE TRANSACTION: (1) read the current holder, (2) write the item only if the
   * holder is still the one that was read, (3) insert the history event naming
   * that holder as `previous_agent_id`. All three commit together, so an event
   * can never describe an assignment that was rolled back, and an assignment can
   * never commit without its event.
   *
   * WHY THE RETRY IS NOT A "RACE-PRONE READ-THEN-WRITE". The read is only ever
   * used together with a CONDITIONAL update on the same value; if any other
   * writer changed the holder in between, the condition matches zero rows and
   * nothing is written or recorded — the loop simply re-reads. The event is
   * therefore always written against a holder that this transaction provably
   * replaced. (This is the claim_payment_strikes CAS pattern, not a
   * check-then-act.)
   *
   * WHAT IT DELIBERATELY DOES NOT DO: change custody rules, validate the target
   * agent's eligibility (Stage 3B-1 already does that in the route), notify
   * anyone, or clear the manual-queue flag beyond what the caller asked for.
   */
  private async adminAssignAgentAtomically(
    id: string,
    updates: AdminItemUpdateFields,
    incomingAgentId: string,
    event: ItemAssignmentEventContext,
  ): Promise<ItemAssignmentOutcome | null> {
    // Bounded because every extra attempt costs a re-read: five concurrent
    // administrators is already far beyond this surface's real contention, and
    // giving up LOUDLY is correct — silently writing an event against a stale
    // previous holder would be worse than failing.
    const MAX_CAS_ATTEMPTS = 5;

    try {
      const outcome = await drizzleDb.transaction(
        async (tx): Promise<ItemAssignmentOutcome | null> => {
          for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt += 1) {
            const current = await tx
              .select()
              .from(itemsTable)
              .where(eq(itemsTable.id, id));

            if (current.length === 0) {
              // No previous holder exists to record, and no assignment happened.
              // The old blind UPDATE silently matched zero rows and still wrote an
              // audit line claiming an admin update; an assignment we cannot
              // describe must fail instead.
              throw new ItemAssignmentRefusedError(
                'item_not_found',
                `Item ${id} does not exist; no agent assignment was recorded.`,
              );
            }

            // -----------------------------------------------------------------
            // STAGE 3B-3 — CUSTODY PROTECTION, CHECKED INSIDE THE TRANSACTION.
            // -----------------------------------------------------------------
            // The route performs the same check to answer a precise 409. Doing it
            // HERE as well is what closes the gap between that check and this
            // write: an item that becomes `at_agent` or `claimed` in between (an
            // agent checks it in while the administrator is looking at the form)
            // must not be re-pointed by the stale decision. The refusal aborts the
            // transaction, so the item, its history and the audit trail are all
            // left exactly as they were.
            const custodyRefusal = describeManualAssignmentRefusal(current[0].status);
            if (custodyRefusal) {
              throw new ItemAssignmentRefusedError('custody_blocked', custodyRefusal);
            }

            const previousAgentId: string | null = current[0].assigned_agent_id ?? null;

            // -----------------------------------------------------------------
            // H-1 — THE AUDIT ROW IS PART OF THIS TRANSACTION, AND IS WRITTEN
            // BEFORE ANY MUTATION IS ISSUED.
            // -----------------------------------------------------------------
            // WHY INSIDE THE TRANSACTION. Before H-1 this line was a separate
            // statement issued AFTER commit: if it failed, the assignment stayed
            // committed but unaudited and unnotified, the administrator was
            // answered with a 500, and the retry they were implicitly invited to
            // make was then refused as `holder_changed`. Written on `tx`, the
            // audit row and the assignment it describes commit or vanish
            // together, and no retry sees a half-recorded mutation.
            //
            // WHY BEFORE THE WRITE. The in-memory harness this suite runs on
            // strips BEGIN/COMMIT/ROLLBACK (see the header of
            // db/__tests__/batch3CustodyAndUnassignment.test.ts), so a rollback
            // cannot be observed from a test. Issuing the audit first makes the
            // guarantee strictly stronger and testable: if the audit write
            // fails, nothing has been written yet, so the holder and the history
            // are untouched — in the harness and in PostgreSQL alike.
            //
            // WHY ONLY ON THE FIRST ATTEMPT. The prose is identical for every
            // attempt and describes an ADMIN_UPDATE_ITEM, so a CAS retry must
            // not add a second row: one call records exactly one line, and if
            // the call ultimately refuses, the transaction rolls that line back.
            if (attempt === 0) {
              await this.logAuditInTx(
                tx,
                "ADMIN",
                "ADMIN_UPDATE_ITEM",
                `Item ${id} was manually updated by admin.`,
              );
            }

            const written = await tx
            .update(itemsTable)
            .set({
              category_id: updates.category_id,
              ocr_extracted_number: updates.ocr_extracted_number,
              ocr_extracted_name: updates.ocr_extracted_name,
              document_number_hash: updates.document_number_hash,
              document_name_fuzzy: updates.document_name_fuzzy,
              description: updates.description,
              isDescriptionOnly: updates.isDescriptionOnly,
              flaggedForReview: updates.flaggedForReview,
              assigned_agent_id: incomingAgentId,
              ...(updates.agent_assignment_method !== undefined && {
                agent_assignment_method: updates.agent_assignment_method,
              }),
              ...(updates.agent_assignment_distance_km !== undefined && {
                agent_assignment_distance_km:
                  updates.agent_assignment_distance_km !== null
                    ? updates.agent_assignment_distance_km.toString()
                    : null,
              }),
              ...(updates.needs_manual_agent_reassignment !== undefined && {
                needs_manual_agent_reassignment: updates.needs_manual_agent_reassignment,
              }),
            })
            // THE CAS: only the write that really replaces `previousAgentId`
            // succeeds, so the event below cannot name a holder it did not
            // actually replace.
            .where(
              and(
                eq(itemsTable.id, id),
                previousAgentId === null
                  ? isNull(itemsTable.assigned_agent_id)
                  : eq(itemsTable.assigned_agent_id, previousAgentId),
              ),
            )
            .returning({ id: itemsTable.id });

            if (written.length === 0) continue; // lost the race; re-read and retry

            // A re-save that keeps the SAME holder is not an assignment mutation,
            // so it writes no event (the row, the audit line and the notification
            // still happen exactly as before) and reports no outcome, which is
            // what stops the route announcing a transfer that never happened.
            if (previousAgentId === incomingAgentId) return null;

            const eventId = await this.insertItemAssignmentEventInTx(tx, {
              itemId: id,
              previousAgentId,
              newAgentId: incomingAgentId,
              assignmentMethod: event.method,
              triggerSource: event.triggerSource,
              actorId: event.actorId,
              actorRole: event.actorRole,
              // Stored verbatim. Never defaulted: an automatic assignment has no
              // reason, and an administrator's reason is what the route required
              // (and what the writer now refuses to do without).
              reason: event.reason === undefined ? null : event.reason,
              // A manual assignment carries no measured distance. Passing the
              // column value through would let a stale distance from an earlier
              // automatic match masquerade as evidence for this decision.
              distanceKm: null,
            });

            return {
              // Derived by the writer from the same facts; restated here only to
              // type the outcome. `previousAgentId === null` is a first
              // assignment, anything else is a transfer.
              eventType: previousAgentId === null ? 'assigned' : 'reassigned',
              eventId,
              previousAgentId,
              newAgentId: incomingAgentId,
            };
          }

          throw new Error(
            `Could not record a stable previous holder for item ${id} after ${MAX_CAS_ATTEMPTS} attempts.`,
          );
        },
      );

      return outcome;
    } catch (error) {
      // A refusal (missing item, custody block) is an answer, not an
      // infrastructure failure: keep its code and message intact so the caller
      // can answer 404/409 rather than a generic 500.
      if (error instanceof ItemAssignmentRefusedError) throw error;
      console.error("Database update failed:", error);
      throw new Error("Failed to update item by admin.", { cause: error });
    }
  }

  // ===========================================================================
  // STAGE 3B-3 — REMOVING AN ITEM'S ASSIGNED AGENT: THE ONE ATOMIC UNASSIGNMENT.
  //
  // WHY A DEDICATED METHOD. Before this stage the only way to remove a holder was
  // `adminUpdateItem(id, { assigned_agent_id: null })`, which wrote the column and
  // nothing else: no previous holder, no administrator, no reason and no event.
  // That is the one assignment mutation the history could not describe, and a
  // history with a hole in it cannot answer "who had this item, and who took it
  // away". This method is the opposite: the item write and its `unassigned` event
  // commit in ONE transaction, so neither can exist without the other.
  //
  // WHY THERE IS NO CAS RETRY LOOP HERE (the assignment path has one). An
  // assignment retries because its intent is "whoever holds this, replace them
  // with X", and the event names the holder that was actually replaced. An
  // unassignment's intent is narrower — "remove THIS holder" — so if the holder
  // changed while the administrator was deciding, the correct answer is a
  // refusal, not a retry: retrying would delete the NEWER assignment, which is
  // precisely the lost-update an audit trail must not suffer. The conditional
  // UPDATE therefore either removes the holder that was read or applies to zero
  // rows, and zero rows is a conflict.
  //
  // CUSTODY. Only an item that has not yet been physically received may be
  // unassigned (see describeManualUnassignmentRefusal): removing the recorded
  // custodian of an item a hub is physically holding would destroy the only
  // record of where the item is. The item's STATUS is never touched, so its
  // lifecycle and custody state survive the operation unchanged.
  // ===========================================================================
  public async adminUnassignAgent(
    itemId: string,
    context: ItemAssignmentEventContext,
    /**
     * The holder the ADMINISTRATOR was looking at when they asked for the
     * removal. THREE DISTINCT FORMS (H-2), and they are not interchangeable:
     *
     *   `undefined` — the caller has no expectation (it has not read the item);
     *                 only the in-transaction `no_current_holder` check applies.
     *   `null`      — the caller LOOKED AND SAW NOBODY. If a holder exists by
     *                 the time this transaction runs, a NEWER assignment landed
     *                 in between and removing it would be a lost update, so the
     *                 removal is refused with `holder_changed`.
     *   an agent id — the caller saw that holder. Any DIFFERENT holder means the
     *                 decision is stale and is refused with `holder_changed`; if
     *                 the item now has no holder at all, the answer is the more
     *                 specific `no_current_holder` (also 409), because there is
     *                 nothing left to remove.
     *
     * The route always supplies an observation, never `undefined`, which is what
     * stops an unassignment from erasing a newer assignment made while the
     * decision was being saved.
     */
    expectedPreviousAgentId?: string | null,
  ): Promise<ItemAssignmentOutcome> {
    // Refused before the transaction opens: a manual change with no reason must
    // not reach the write path at all.
    if (typeof context.reason !== 'string' || !context.reason.trim()) {
      throw new ItemAssignmentRefusedError(
        'reason_required',
        `adminUnassignAgent(${itemId}): a manual unassignment must record the administrator's reason.`,
      );
    }

    try {
      const outcome = await drizzleDb.transaction(
        async (tx): Promise<ItemAssignmentOutcome> => {
          const current = await tx
            .select()
            .from(itemsTable)
            .where(eq(itemsTable.id, itemId));

          if (current.length === 0) {
            throw new ItemAssignmentRefusedError(
              'item_not_found',
              `Item ${itemId} does not exist; no unassignment was recorded.`,
            );
          }

          const custodyRefusal = describeManualUnassignmentRefusal(current[0].status);
          if (custodyRefusal) {
            throw new ItemAssignmentRefusedError('custody_blocked', custodyRefusal);
          }

          const previousAgentId: string | null = current[0].assigned_agent_id ?? null;

          // -------------------------------------------------------------------
          // H-2 — AN EXPLICITLY OBSERVED `null` IS A CONSTRAINT, NOT "UNKNOWN".
          // -------------------------------------------------------------------
          // The route always supplies the holder it read, or `null` when it read
          // none (`existingItem.assigned_agent_id ?? null`). Before H-2 that
          // `null` was treated as "the caller has no opinion", so a removal
          // decided against a holder-less item silently removed whatever holder
          // had appeared in the meantime — precisely the lost update this method
          // exists to refuse. The three forms are now distinct:
          //   undefined — no expectation (a caller that has not looked);
          //   null      — the caller looked and saw NOBODY, so a holder now
          //               existing means the decision is stale;
          //   an agent  — any other holder means the decision is stale.
          // A refusal is an ANSWER: it maps to 409 holder_changed, and nothing
          // is written, recorded or notified.
          if (expectedPreviousAgentId === null && previousAgentId !== null) {
            throw new ItemAssignmentRefusedError(
              'holder_changed',
              `Item ${itemId}: an agent was assigned to this item while the removal was being saved. Nothing was removed; reload the item and try again.`,
            );
          }

          if (!previousAgentId) {
            throw new ItemAssignmentRefusedError(
              'no_current_holder',
              `Item ${itemId} has no assigned agent, so there is nothing to remove.`,
            );
          }

          // THE STALE-DECISION GUARD. If the caller told us which holder it saw,
          // a different one now means a NEWER assignment exists, and removing it
          // would be the lost update this whole mechanism exists to prevent.
          if (
            expectedPreviousAgentId !== undefined &&
            expectedPreviousAgentId !== null &&
            expectedPreviousAgentId !== previousAgentId
          ) {
            throw new ItemAssignmentRefusedError(
              'holder_changed',
              `Item ${itemId}: the assigned agent changed while this request was being saved. Nothing was removed; reload the item and try again.`,
            );
          }

          // -------------------------------------------------------------------
          // H-1 — THE AUDIT ROW COMMITS WITH THE REMOVAL, OR NOT AT ALL.
          // -------------------------------------------------------------------
          // Written on `tx`, immediately before the conditional write, so a
          // failed audit insert aborts the removal instead of leaving a
          // committed removal with no record of who made it, why, and whose
          // custody ended — the one outcome an audit trail must never produce.
          // Ordering it before the write is also what makes that guarantee
          // observable in the in-memory harness, which cannot model
          // BEGIN/ROLLBACK: nothing has been written yet, so a failure leaves
          // the holder, its history and the audit trail exactly as they were.
          await this.logAuditInTx(
            tx,
            "ADMIN",
            "MANUAL_AGENT_UNASSIGNMENT",
            `Item ${itemId}: agent ${previousAgentId} was unassigned by ${context.actorId}. Reason: ${context.reason ?? ''}`,
          );

          const written = await tx
            .update(itemsTable)
            // `agent_assignment_method` returns to 'manual_required' and the
            // distance evidence is cleared: the item is unassigned and back in
            // the manual queue, and a stale method/distance pair would otherwise
            // read as evidence of a current assignment that no longer exists.
            // STATUS IS DELIBERATELY NOT TOUCHED.
            .set({
              assigned_agent_id: null,
              agent_assignment_method: 'manual_required',
              agent_assignment_distance_km: null,
              needs_manual_agent_reassignment: true,
            })
            .where(
              and(
                eq(itemsTable.id, itemId),
                eq(itemsTable.assigned_agent_id, previousAgentId),
              ),
            )
            .returning({ id: itemsTable.id });

          if (written.length === 0) {
            // The holder changed between the read and this write. Nothing was
            // removed and nothing is recorded; the administrator must reload.
            throw new ItemAssignmentRefusedError(
              'holder_changed',
              `Item ${itemId}: the assigned agent changed while this request was being saved. Nothing was removed; reload the item and try again.`,
            );
          }

          const eventId = await this.insertItemAssignmentEventInTx(tx, {
            itemId,
            previousAgentId,
            // The recorded fact that nobody holds the item. NOT an invented
            // placeholder agent id, and NOT an artificial "assigned to null"
            // event: the vocabulary has a value for this and the CHECK constraint
            // requires exactly this pairing.
            newAgentId: null,
            assignmentMethod: context.method,
            triggerSource: context.triggerSource,
            actorId: context.actorId,
            actorRole: context.actorRole,
            reason: context.reason ?? null,
            distanceKm: null,
          });

          return {
            eventType: 'unassigned',
            eventId,
            previousAgentId,
            newAgentId: null,
          };
        },
      );

      return outcome;
    } catch (error) {
      if (error instanceof ItemAssignmentRefusedError) throw error;
      console.error("Database adminUnassignAgent failed:", error);
      throw new Error("Failed to unassign the item's agent.", { cause: error });
    }
  }

  // ===========================================================================
  // BATCH B — AGENT ASSIGNMENT: THE ONE ATOMIC PRIMITIVE.
  //
  // WHY THIS EXISTS. Three callers can now decide that an item should go to an
  // agent: the Finder's report (routes/finderReport.ts), an admin's manual review
  // (POST /api/admin/items/:id/review) and the new "a previously non-operational
  // agent has just become operational" matcher. Two of them can run at the same
  // instant — two agents can be approved seconds apart — so a decision taken in
  // application code alone is a lost-update race: both would read
  // `assigned_agent_id IS NULL`, both would write, and the second write would
  // silently take the item from the first agent.
  //
  // The fix is the repository's existing concurrency pattern (see
  // attemptClaimEscrowHold / attemptSettlementRelease): express the decision as
  // ONE guarded UPDATE whose WHERE clause re-states every precondition, and let
  // the DATABASE decide the winner. `.returning()` is what makes the outcome
  // observable — zero rows means "another attempt got there first", which the
  // caller must treat as a normal, safe loss rather than an error.
  //
  // The guard is deliberately NARROWER than `assigned_agent_id IS NULL`, because
  // that column alone does not mean "waiting for an agent":
  //   * `needs_manual_agent_reassignment = true` — the item is genuinely sitting
  //     in the manual queue. An item the report flow matched automatically has
  //     this false and must never be re-pointed at a different agent.
  //   * `status = 'awaiting_dropoff'` — the item has not already moved on.
  //     at_agent / claimed / expired / rejected / suspected_stolen / legal_hold
  //     are all excluded, so a rejected, withdrawn, released, recovered or
  //     hold-frozen item can never be quietly re-assigned.
  //
  // Returns true ONLY if THIS call performed the assignment.
  //
  // BATCH 3 (STAGE 3B-2) — THE WINNING CAS NOW WRITES ITS HISTORY EVENT IN THE
  // SAME TRANSACTION.
  //
  // The three properties this must keep, in order of importance:
  //   1. A LOSING attempt records NOTHING. The event is written only inside the
  //      `rows.length > 0` branch, so a failed CAS, a zero-row update, an item
  //      that left the queue or a concurrent loser produces no event at all.
  //   2. The event and the assignment COMMIT TOGETHER. Both statements run on the
  //      same transaction handle, so neither can exist without the other.
  //   3. Nothing about the decision changes. The WHERE clause, the values written
  //      and the returned boolean are exactly what they were; Stage 3B-1's
  //      isAgentActionable() eligibility (enforced by the matcher that calls
  //      this) is untouched, and this primitive still knows nothing about it.
  //
  // `triggerSource` is defaulted rather than derived because this primitive has
  // exactly ONE production trigger today — the "a previously non-operational
  // agent has just become operational" matcher — and that trigger already passes
  // the same string to the notification service. A second trigger must pass its
  // own value explicitly; the default is not a guess about the caller.
  //
  // The audit line stays OUTSIDE the transaction, unchanged in content and
  // order, so existing audit-log behaviour is preserved exactly.
  // ===========================================================================
  public async attemptAutoAgentAssignment(
    itemId: string,
    agentId: string,
    method: string,
    distanceKm: number | null,
    triggerSource: ItemAssignmentTriggerSource = 'agent_now_operational',
  ): Promise<boolean> {
    try {
      const won = await drizzleDb.transaction(async (tx) => {
        const rows = await tx
          .update(itemsTable)
          .set({
            assigned_agent_id: agentId,
            agent_assignment_method: method,
            agent_assignment_distance_km: distanceKm === null || distanceKm === undefined
              ? null
              : distanceKm.toString(),
            needs_manual_agent_reassignment: false,
          })
          .where(
            and(
              eq(itemsTable.id, itemId),
              isNull(itemsTable.assigned_agent_id),
              eq(itemsTable.needs_manual_agent_reassignment, true),
              eq(itemsTable.status, "awaiting_dropoff"),
            ),
          )
          .returning({ id: itemsTable.id });

        // A LOSS IS NOT AN ERROR AND IT IS NOT AN EVENT. Zero rows means another
        // writer got there first, or the item is no longer waiting; either way
        // this call assigned nothing, so it records nothing.
        if (rows.length === 0) return false;

        await this.insertItemAssignmentEventInTx(tx, {
          itemId,
          // The CAS predicate above requires `assigned_agent_id IS NULL`, so
          // there is provably no predecessor to name.
          previousAgentId: null,
          newAgentId: agentId,
          assignmentMethod: method,
          triggerSource,
          actorId: null,
          actorRole: 'system',
          // Automatic assignment has no human reason to record, and inventing
          // one would be worse than an empty field.
          reason: null,
          distanceKm,
        });

        return true;
      });

      if (!won) return false;

      // Accountability: who was assigned, to what, how, how far, and by which
      // trigger. `agent_assignment_method` already distinguishes this from an
      // admin `manual_override`, so the audit line names the trigger explicitly.
      await this.logAudit(
        "SYSTEM",
        "AUTO_AGENT_ASSIGNMENT",
        `Item ${itemId} automatically assigned to agent ${agentId} (method ${method}` +
          `${distanceKm === null || distanceKm === undefined ? "" : `, ${distanceKm}km`}).`,
      );
      return true;
    } catch (error) {
      console.error("Database attemptAutoAgentAssignment failed:", error);
      throw new Error("Failed to auto-assign an agent to the item.", { cause: error });
    }
  }

  // The manual-assignment queue, read from the SAME authoritative state the
  // assignment primitive guards on. If the two ever disagreed, the matcher would
  // spend its time on items the CAS then refuses — or worse, skip items the CAS
  // would have accepted.
  public async getItemsAwaitingManualAgentAssignment(): Promise<FoundItem[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(itemsTable)
        .where(
          and(
            eq(itemsTable.status, "awaiting_dropoff"),
            eq(itemsTable.needs_manual_agent_reassignment, true),
            isNull(itemsTable.assigned_agent_id),
          ),
        );
      const items = rows.map(parseFoundItem);
      return Promise.all(items.map(signFoundItem));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query items awaiting manual agent assignment.", { cause: error });
    }
  }

  // A claim on this item that is still live — i.e. not in a terminal status
  // (payment_window_expired / released / rejected / refunded). Used to decide
  // whether there is really a claimant to notify about an agent assignment:
  // a terminal claim means there is nobody left waiting, and notifying anyway
  // would be telling someone about a journey that has already ended.
  public async getActiveClaimsForItem(itemId: string): Promise<Claim[]> {
    try {
      const rows = await drizzleDb.select().from(claimsTable).where(eq(claimsTable.item_id, itemId));
      const claims = rows.map(parseClaim);
      const signed = await Promise.all(claims.map(signClaim));
      return signed.filter((claim) => !TERMINAL_CLAIM_STATUSES.has(claim.status));
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query active claims for item.", { cause: error });
    }
  }

  // Create new claim
  // `paid_at` is deliberately NOT taken from the caller: a claim can never be
  // CREATED already-paid. Payment truth can only be established by
  // attemptClaimEscrowHold()'s guarded CAS, which is the single authoritative
  // confirmation point (SC-4/SC-6). This makes "paid_at is only written by
  // the CAS" a mechanical, auditable invariant rather than a convention.
  public async createClaim(claim: Omit<Claim, "created_at" | "updated_at">): Promise<Claim> {
    try {
      const rows = await drizzleDb
        .insert(claimsTable)
        .values({
          id: claim.id,
          item_id: claim.item_id,
          owner_phone: claim.owner_phone,
          security_answers: claim.security_answers,
          verification_tier: claim.verification_tier,
          status: claim.status,
          owner_id_proof_url: claim.owner_id_proof_url,
          paid_at: null,
          payment_reference: claim.payment_reference,
          owner_identifying_details: claim.owner_identifying_details,
          owner_email: claim.owner_email || null,
          agent_confirmed_at: claim.agent_confirmed_at ? new Date(claim.agent_confirmed_at) : null,
        })
        .returning();

      await this.logAudit(
        "SYSTEM",
        "CREATE_CLAIM",
        `Claim submitted for item ${claim.item_id} (Claim: ${claim.id}) by owner phone ${claim.owner_phone}`
      );

      return parseClaim(rows[0]);
    } catch (error) {
      console.error("Database write failed:", error);
      throw new Error("Failed to create claim.", { cause: error });
    }
  }

  // Update claim status.
  //
  // LOW-LEVEL PRIMITIVE — NOT the sanctioned lifecycle entry point.
  // -----------------------------------------------------------------------
  // This writes ANY status unconditionally (no expected-state guard, no
  // allowed-edge check, no terminal protection). It predates the central
  // transition contract and is retained only for (a) test fixtures that need
  // to place a claim in an arbitrary state and (b) the two callers that were
  // deliberately left on it because their semantics do not fit a single
  // expected source state. Production lifecycle moves MUST go through
  // transitionClaimStatus() below.
  //
  // The callers migrated to transitionClaimStatus are: /verify-otp,
  // /confirm-viewing and the non-sensitive "first to pay wins" auto-reject.
  //
  // `paymentRef` writes claims.payment_reference. That field is a PROVIDER
  // REFERENCE, never proof of payment (SC-4/SC-6) — do not pass anything here
  // that a payment-truth reader could mistake for confirmation.
  public async updateClaimStatus(id: string, status: Claim["status"], paymentRef?: string, agentConfirmedAt?: Date | null): Promise<void> {
    try {
      const updateData: any = {
        status,
        updated_at: new Date(),
      };
      if (paymentRef !== undefined) {
        updateData.payment_reference = paymentRef || null;
      }
      if (agentConfirmedAt !== undefined) {
        updateData.agent_confirmed_at = agentConfirmedAt;
      }

      await drizzleDb
        .update(claimsTable)
        .set(updateData)
        .where(eq(claimsTable.id, id));

      await this.logAudit(
        "SYSTEM",
        "UPDATE_CLAIM_STATUS",
        `Claim ${id} status changed to ${status}${paymentRef ? " with M-Pesa Ref " + paymentRef : ""}`
      );
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to update claim status.", { cause: error });
    }
  }

  // =========================================================================
  // CENTRAL CLAIM TRANSITION CONTRACT (SC-2 / SC-7 / SC-8)
  // =========================================================================
  // The ONE sanctioned way to move a claim between lifecycle states.
  //
  // Guarantees, in order:
  //   1. ALLOWED EDGE   — the (from -> to) pair must exist in
  //                       CLAIM_ALLOWED_TRANSITIONS (config/claimStatuses.ts).
  //                       Anything else, including EVERY backward move out of a
  //                       terminal status, is refused with INVALID_TRANSITION.
  //   2. EXPECTED STATE — the caller must declare which source state(s) it
  //                       believes the claim is in. Enforced by the CAS below,
  //                       not by a read-then-write.
  //   3. ATOMIC CAS     — UPDATE ... WHERE id = ? AND status IN (expected).
  //                       Zero rows updated means somebody else moved the claim
  //                       first: STATE_CONFLICT, never a silent success.
  //   4. TERMINAL GUARD — terminal statuses have no outgoing edges at all.
  //   5. ATOMIC AUDIT   — the status change and its audit row commit in ONE
  //                       transaction, so an audit record can never claim a
  //                       mutation that rolled back, nor be lost after one
  //                       that committed.
  //   6. ATTRIBUTION    — the actor is a required parameter; "SYSTEM" is only
  //                       ever passed by genuinely system-driven callers.
  //
  // Returns a typed result instead of throwing, so HTTP callers can map
  // STATE_CONFLICT to 409 and INVALID_TRANSITION to 422 without swallowing
  // genuine database failures into a 4xx.
  public async transitionClaimStatus(params: {
    claimId: string;
    expected: Claim["status"] | Claim["status"][];
    to: Claim["status"];
    actor: string;
    action: string;
    details: string;
    /**
     * Additional columns to write in the SAME guarded statement, e.g.
     * `{ agent_confirmed_at: new Date() }`. Deliberately restricted to
     * non-lifecycle bookkeeping: `status`, `paid_at` and `payment_reference`
     * must never be passed here (paid_at has exactly one writer — the escrow
     * CAS — and payment_reference is a provider reference, not truth).
     */
    extraSet?: Record<string, unknown>;
  }): Promise<
    | { ok: true; from: string; to: string; alreadyInState: boolean; code?: undefined }
    | { ok: false; code: 'NOT_FOUND' | 'INVALID_TRANSITION' | 'STATE_CONFLICT'; from?: string }
  > {
    const { claimId, to, actor, action, details, extraSet } = params;
    const expected = Array.isArray(params.expected) ? params.expected : [params.expected];

    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(claimsTable).where(eq(claimsTable.id, claimId));
        if (rows.length === 0) return { ok: false as const, code: 'NOT_FOUND' as const };
        const from = String(rows[0].status);

        // A transition must declare a plausible source state.
        if (!expected.includes(from as Claim["status"])) {
          return { ok: false as const, code: 'STATE_CONFLICT' as const, from };
        }
        if (from === to) {
          // Explicit, idempotent no-op: the caller wanted the state the claim is
          // already in. No write, no second audit row.
          return { ok: true as const, from, to, alreadyInState: true };
        }
        if (TERMINAL_CLAIM_STATUSES.has(from) || !isAllowedClaimTransition(from, to)) {
          return { ok: false as const, code: 'INVALID_TRANSITION' as const, from };
        }

        const updated = await tx
          .update(claimsTable)
          .set({ ...(extraSet || {}), status: to, updated_at: new Date() } as any)
          .where(and(eq(claimsTable.id, claimId), inArray(claimsTable.status, expected as any)))
          .returning({ id: claimsTable.id });

        if (updated.length === 0) {
          return { ok: false as const, code: 'STATE_CONFLICT' as const, from };
        }

        await tx.insert(auditLogTable).values({
          id: "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          admin_user: actor,
          action,
          details,
        });

        return { ok: true as const, from, to, alreadyInState: false };
      });
    } catch (error) {
      console.error("Failed to transition claim status:", error);
      throw new Error("Failed to transition claim status.", { cause: error });
    }
  }

  // Assert-only guard for the existing CAS/transactional writers that own
  // their own atomic statement (attemptClaimEscrowHold, attemptSettlementRelease,
  // revertSettlementRelease, finalizeSettlement, enterPendingSettlement,
  // finalizeClaimRefund, revertClaimRefundLock, expirePendingPaymentClaim).
  // Those already provide guarantees (1)-(3) above individually; this adds the
  // allowed-edge check so an illegal edge cannot be executed even by a direct
  // caller. It deliberately does NOT replace their CAS.
  public assertClaimTransitionAllowed(from: string, to: string): void {
    if (from === to) return;
    if (TERMINAL_CLAIM_STATUSES.has(from) || !isAllowedClaimTransition(from, to)) {
      throw new Error(
        `Illegal claim transition ${from} -> ${to}: not present in CLAIM_ALLOWED_TRANSITIONS (config/claimStatuses.ts).`,
      );
    }
  }

  // Atomic, race-safe expiry of a payment window (closes audit finding C1).
  // The expiry sweep and the inline claim-expiry check must never overwrite a
  // claim that a webhook has since confirmed paid. Sequence:
  //   T1 sweep reads claim in 'pending_payment' (snapshot)
  //   T2 webhook CAS wins pending_payment -> escrow_held (real money received)
  //   T3 sweep writes 'payment_window_expired' unconditionally  <-- clobbers it
  // An unconditional status write therefore turns a genuinely-paid claim into
  // 'payment_window_expired' — the owner gets a payment strike and is pushed to
  // pay again (a potential double charge), and the escrow_held terminal truth
  // is lost. Guarded by WHERE status='pending_payment' (compare-and-swap,
  // mirroring attemptClaimEscrowHold): returns true ONLY if THIS call performed
  // the transition. If the claim is already past 'pending_payment' (the webhook
  // won the race, or it was already expired), no change is made and false is
  // returned, so the caller can never record a strike or clobber a payment.
  public async expirePendingPaymentClaim(claimId: string): Promise<boolean> {
    this.assertClaimTransitionAllowed('pending_payment', 'payment_window_expired');
    try {
      const rows = await drizzleDb
        .update(claimsTable)
        .set({ status: "payment_window_expired", updated_at: new Date() })
        .where(and(eq(claimsTable.id, claimId), eq(claimsTable.status, "pending_payment")))
        .returning({ id: claimsTable.id });
      if (rows.length > 0) {
        await this.logAudit(
          "SYSTEM",
          "UPDATE_CLAIM_STATUS",
          `Claim ${claimId} status changed to payment_window_expired`
        );
      }
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to expire pending payment claim:", error);
      return false;
    }
  }

  // POST /api/claims/:id/rate is unauthenticated (owners aren't logged in)
  // and only takes a claim ID from a guessable, low-entropy space — see the
  // route comment. Without a dedup mechanism, the same claim ID could be
  // POSTed to repeatedly to skew an agent's rating average arbitrarily.
  // Atomic conditional UPDATE (WHERE agent_rated_at IS NULL), same pattern
  // as attemptClaimEscrowHold/attemptSettlementRelease elsewhere in this
  // file, so two concurrent rating attempts for the same claim can't both
  // win the race between an application-level read-check and the write.
  // Returns true only for the caller that actually claimed the rating slot.
  public async markClaimRatedIfNotAlready(claimId: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(claimsTable)
        .set({ agent_rated_at: new Date() })
        .where(and(eq(claimsTable.id, claimId), isNull(claimsTable.agent_rated_at)))
        .returning({ id: claimsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to mark claim as rated.", { cause: error });
    }
  }

  // Create Agent Application
  public async createAgent(agent: Omit<Agent, "created_at" | "rating" | "rating_count">): Promise<Agent> {
    try {
      const rows = await drizzleDb
        .insert(agentsTable)
        .values({
          id: agent.id,
          business_name: agent.business_name,
          contact_phone: agent.contact_phone,
          location_address: agent.location_address,
          county: agent.county ?? null,
          administrative_unit_id: agent.administrative_unit_id ?? null,
          location_accuracy: agent.location_accuracy === null || agent.location_accuracy === undefined ? null : String(agent.location_accuracy),
          // GEO-D+ — two independent provenance axes (see
          // services/locationProvenance.ts). location_source = how the service
          // geography was established; coordinate_source = how the operational
          // hub coordinate pair was established. Guards reject anything that is
          // not a recognized/authoritative value, storing NULL instead.
          location_source: isAuthoritativeLocationSource(agent.location_source) ? agent.location_source : null,
          coordinate_source: isCoordinateSource(agent.coordinate_source) ? agent.coordinate_source : null,
          // PHASE 9D (F1) — explicit null/undefined checks rather than
          // truthiness, matching createItem and both parseAgent/parseFoundItem
          // read paths. `agent.latitude ? ... : null` discarded a legitimate
          // coordinate of exactly 0, which silently produced an agent row with
          // no coordinates while `needs_manual_geocoding` still said the
          // geocode had succeeded. Validation is NOT performed here — callers
          // pass an already-validated pair (services/coordinates.ts); this only
          // stops a valid 0 from being thrown away.
          latitude: agent.latitude !== undefined && agent.latitude !== null ? String(agent.latitude) : null,
          longitude: agent.longitude !== undefined && agent.longitude !== null ? String(agent.longitude) : null,
          mpesa_till_or_paybill: agent.mpesa_till_or_paybill,
          // B1 — the write-path default for a NEW agent row is the one method the
          // launch payout policy pays (see config/payoutDestinations.ts). It used
          // to default to 'Till Number', a method the executor refuses.
          //
          // `parseAgent`'s READ-time fallback (above) is deliberately NOT changed
          // to match: it describes how an EXISTING row with no recorded method
          // reads back, and altering it would silently convert the treatment of
          // records this batch must leave exactly as they are.
          payout_method_type: agent.payout_method_type || PERSONAL_MPESA_PAYOUT_METHOD,
          status: agent.status,
          refundable_deposit: String(agent.refundable_deposit),
          national_id_hash: agent.national_id_hash,
          rating: "5.00",
          rating_count: 0,
          needs_manual_geocoding: agent.needs_manual_geocoding ?? false,
          // N4 — EMAIL NORMALIZATION HAPPENS HERE, IN THE SINGLE WRITER, not in
          // the caller. This mirrors createCustomerPendingActivation() exactly:
          // every stored value is therefore already trimmed and lower-cased, so
          // a comparison against the normalized input is precisely equivalent to
          // comparing against what is stored, and two addresses differing only in
          // case collide on uq_agents_email as they must.
          //
          // Blank becomes NULL. That distinction is load-bearing, not cosmetic:
          // NULL is what the grandfather rule in isAgentActionable() reads as
          // "pre-N4 agent", and an empty string would silently fail that test
          // and lock a legacy agent out.
          contact_email: agent.contact_email ? String(agent.contact_email).trim().toLowerCase() || null : null,
          // N4 — a newly created agent is ALWAYS unverified. There is no caller
          // that may pre-set this: only the activation endpoint writes it, and
          // only after a token has been atomically consumed.
          email_verified_at: null,
          shop_photo_url: agent.shop_photo_url || null,
          id_document_photo_url: agent.id_document_photo_url || null,
          warning_count: agent.warning_count ?? 0,
          last_warning_reason: agent.last_warning_reason || null,
          last_warning_at: agent.last_warning_at ? new Date(agent.last_warning_at) : null,
          terms_accepted_at: agent.terms_accepted_at ? new Date(agent.terms_accepted_at) : null,
        })
        .returning();

      await this.logAudit(
        "SYSTEM",
        "CREATE_AGENT_APPLICATION",
        `Agent application submitted for ${agent.business_name} (Phone: ${agent.contact_phone})`
      );

      return parseAgent(rows[0]);
    } catch (error) {
      console.error("Database write failed:", error);
      throw new Error("Failed to register agent.", { cause: error });
    }
  }

  // Issue Warning to Agent
  public async warnAgent(agentId: string, reason: string, adminUser: string): Promise<Agent> {
    try {
      const agent = await this.getAgent(agentId);
      if (!agent) {
        throw new Error("Agent not found.");
      }

      const newWarningCount = (agent.warning_count || 0) + 1;
      const now = new Date();

      const rows = await drizzleDb
        .update(agentsTable)
        .set({
          warning_count: newWarningCount,
          last_warning_reason: reason,
          last_warning_at: now,
        })
        .where(eq(agentsTable.id, agentId))
        .returning();

      await this.logAudit(
        adminUser,
        "WARN_AGENT",
        `Agent ${agentId} (${agent.business_name}) issued warning #${newWarningCount}. Reason: ${reason}`
      );

      return parseAgent(rows[0]);
    } catch (error) {
      console.error("Database warnAgent failed:", error);
      throw new Error("Failed to issue warning to agent.", { cause: error });
    }
  }

  // Approve Agent (also used to re-activate a suspended Agent).
  // Verifies the target actually exists so the admin route can never report
  // "approved" for an id that matches no row (a false-success). Idempotent for
  // an existing Agent — approving an already-active Agent or re-activating a
  // suspended one is a valid no-op transition — but a non-existent id throws.
  public async approveAgent(agentId: string, adminUser: string): Promise<void> {
    const existing = await this.getAgent(agentId).catch(() => null);
    if (!existing) {
      throw new Error("Agent not found.");
    }
    try {
      await drizzleDb.update(agentsTable).set({ status: "active" }).where(eq(agentsTable.id, agentId));
      await this.logAudit(
        adminUser,
        "APPROVE_AGENT",
        `Agent ${agentId} approved to serve as physical drop-off point.`
      );
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to approve agent.", { cause: error });
    }
  }

  // Suspend Agent.
  // Verifies the target actually exists so the route can never report
  // "suspended" for an id that matches no row. Idempotent for an existing
  // Agent (suspending an already-suspended one is a valid no-op transition).
  public async suspendAgent(agentId: string, adminUser: string): Promise<void> {
    const existing = await this.getAgent(agentId).catch(() => null);
    if (!existing) {
      throw new Error("Agent not found.");
    }
    try {
      await drizzleDb.update(agentsTable).set({ status: "suspended" }).where(eq(agentsTable.id, agentId));
      await this.logAudit(
        adminUser,
        "SUSPEND_AGENT",
        `Agent ${agentId} suspended due to quality or verification issues.`
      );
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to suspend agent.", { cause: error });
    }
  }

  // Submit Dispute
  public async createDispute(dispute: Omit<Dispute, "created_at">): Promise<Dispute> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        // SC-3 SNAPSHOT — capture each participant's state BEFORE the status
        // overwrite below destroys it. Without this, resolveDispute() has to
        // reconstruct "had this claimant actually paid?" from a row whose
        // status has already been forced to 'disputed', which is exactly how
        // the payment_reference overload became a money-safety bug.
        const participants = await tx
          .select()
          .from(claimsTable)
          .where(inArray(claimsTable.id, [dispute.claimant_1_claim_id, dispute.claimant_2_claim_id]));
        const byId = new Map(participants.map((c: any) => [c.id, c]));
        const snap = (id: string) => byId.get(id) as any;

        const rows = await tx
          .insert(disputesTable)
          .values({
            id: dispute.id,
            item_id: dispute.item_id,
            claimant_1_claim_id: dispute.claimant_1_claim_id,
            claimant_2_claim_id: dispute.claimant_2_claim_id,
            claimant_1_id_proof_url: dispute.claimant_1_id_proof_url,
            claimant_2_id_proof_url: dispute.claimant_2_id_proof_url,
            claimant_1_status_at_dispute: snap(dispute.claimant_1_claim_id)?.status ?? null,
            claimant_2_status_at_dispute: snap(dispute.claimant_2_claim_id)?.status ?? null,
            claimant_1_paid_at_dispute: snap(dispute.claimant_1_claim_id)?.paid_at ?? null,
            claimant_2_paid_at_dispute: snap(dispute.claimant_2_claim_id)?.paid_at ?? null,
          })
          .returning();

        // NOTE: this deliberately does NOT touch items.status. A dispute is
        // about OWNERSHIP, not physical custody, and items.status already
        // correctly represents custody (at_agent / claimed / etc.) on its
        // own — canCreateClaim() in server.ts freezes new claims and public
        // visibility for a disputed item by checking getDisputesByItem()
        // directly, not by inspecting item.status. This used to also set
        // status to 'at_agent' unconditionally, which — had this function
        // ever been called on an item that had already been physically
        // handed over (status='claimed') — would have falsely reverted the
        // record to "physically at the agent hub" and corrupted custody
        // history. Every current call site only reaches createDispute()
        // after canCreateClaim() has already confirmed the item is
        // 'at_agent', so removing this was a pure correctness fix, not a
        // behavior change for any code path that exists today.
        // Edge-validated status capture. `from -> disputed` is permitted from
        // any NON-TERMINAL state (the '*' wildcard source) and is a no-op when a
        // participant is already 'disputed' (server.ts creates the contesting
        // claim directly in that status). A terminal participant — e.g. a
        // released or refunded claim — is REFUSED rather than silently
        // corrupted into a live dispute.
        for (const claimId of [dispute.claimant_1_claim_id, dispute.claimant_2_claim_id]) {
          const prior = String(snap(claimId)?.status ?? 'pending_verification');
          this.assertClaimTransitionAllowed(prior, 'disputed');
        }

        // BATCH 4 — A DURABLE SETTLEMENT APPROVAL DOES NOT SURVIVE A DISPUTE.
        //
        // An approval authorises a SPECIFIC payout at a SPECIFIC handover: it
        // records who signed off, when, the total they saw and the exact payout
        // rows they saw it against. A participant that is in
        // 'pending_settlement' has therefore already been approved, and moving
        // it to 'disputed' ends that occupancy.
        //
        // Carrying the approval forward is unsafe in two independent ways:
        //   1. attemptSettlementRelease() only checks that an approval EXISTS,
        //      so a claim that later re-entered 'pending_settlement' could be
        //      released without a fresh human sign-off (the snapshot
        //      comparison is the only thing that would then refuse, and for a
        //      pre-snapshot approval it would not);
        //   2. the approval CAS in approveSettlement() requires
        //      `settlement_approved_at IS NULL`, so a stale approval can never
        //      be CORRECTED — the claim would be stuck holding an approval
        //      nobody re-issued.
        //
        // Clearing the four columns here, in the SAME transaction as the status
        // write, is the invalidation point: after this commit the claim has no
        // authorisation and any future release needs a new one. Nothing is
        // hidden — the approval itself remains in audit_log as
        // CLAIM_SETTLEMENT_APPROVED, with its reason and its author.
        //
        // Only 'pending_settlement' is invalidated. A 'releasing' claim is
        // deliberately left alone: its approval covers the same, unchanged
        // ledger rows (revertSettlementRelease() touches no ledger row and
        // reuses them), so it is not stale — and clearing it would add a
        // needless re-approval step to the legitimate failed-release retry.
        for (const claimId of [dispute.claimant_1_claim_id, dispute.claimant_2_claim_id]) {
          const priorStatus = String(snap(claimId)?.status ?? '');
          await tx
            .update(claimsTable)
            .set(
              priorStatus === 'pending_settlement'
                ? {
                    status: "disputed",
                    settlement_approved_at: null,
                    settlement_approved_by: null,
                    settlement_authorized_total: null,
                    settlement_authorized_ledger_ids: null,
                    updated_at: new Date(),
                  }
                : { status: "disputed" },
            )
            .where(eq(claimsTable.id, claimId));
        }

        const auditId = "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase();
        await tx.insert(auditLogTable).values({
          id: auditId,
          admin_user: "SYSTEM",
          action: "CREATE_DISPUTE",
          details: `Dispute flagged on item ${dispute.item_id} between Claim ${dispute.claimant_1_claim_id} and Claim ${dispute.claimant_2_claim_id}`,
        });

        return parseDispute(rows[0]);
      });
    } catch (error) {
      console.error("Dispute creation transaction failed:", error);
      throw new Error("Failed to file dispute.", { cause: error });
    }
  }

  // Lets either claimant in an active dispute submit supporting evidence
  // (free text and/or a photo) for the admin to review alongside the
  // dispute during resolution. Multiple submissions per claim are allowed
  // (e.g. adding a follow-up photo) — all of them are shown to the admin,
  // nothing is overwritten.
  public async createDisputeEvidence(evidence: Omit<DisputeEvidence, "created_at">): Promise<DisputeEvidence> {
    try {
      const rows = await drizzleDb
        .insert(disputeEvidenceTable)
        .values({
          id: evidence.id,
          dispute_id: evidence.dispute_id,
          claim_id: evidence.claim_id,
          submitted_by_phone: evidence.submitted_by_phone,
          evidence_text: evidence.evidence_text,
          evidence_photo_url: evidence.evidence_photo_url,
        })
        .returning();
      return parseDisputeEvidence(rows[0]);
    } catch (error) {
      console.error("Failed to create dispute evidence:", error);
      throw new Error("Failed to submit dispute evidence.", { cause: error });
    }
  }

  public async getDisputeEvidenceForDispute(disputeId: string): Promise<DisputeEvidence[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(disputeEvidenceTable)
        .where(eq(disputeEvidenceTable.dispute_id, disputeId));
      return rows.map(parseDisputeEvidence);
    } catch (error) {
      console.error("Failed to get dispute evidence:", error);
      return [];
    }
  }

  // Resolve Dispute
  // Resolves a dispute in favor of one claimant. If the losing claimant had
  // already paid into escrow before the dispute was raised, their money is
  // real and sitting with the platform — they are locked into 'refunding'
  // here so server.ts can trigger an actual M-Pesa refund via IntaSend and
  // finalize/revert the lock based on whether that real transfer succeeds.
  // A losing claimant who never actually paid is simply reopened for
  // re-verification instead — no refund is fabricated for money that was
  // never collected. See the payment_reference-based check inside for why
  // this can't rely on claim `status` (createDispute above overwrites both
  // claims' status to 'disputed' unconditionally, so status alone can't
  // tell us who had actually paid).
  public async resolveDispute(
    disputeId: string,
    winningClaimId: string,
    adminUser: string,
    adminNotes: string
  ): Promise<{ refundNeededForClaimId: string | null; refundAmount: string | null; refundPhone: string | null }> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const disputeRows = await tx.select().from(disputesTable).where(eq(disputesTable.id, disputeId));
        if (disputeRows.length === 0) throw new Error("Dispute not found.");
        const dispute = disputeRows[0];

        // Idempotency guard: a dispute can only be resolved once. Without
        // this, re-submitting an already-resolved dispute (a double-click,
        // a retry, two admin tabs open) would re-run the refund branch
        // below on a claim that was already refunded — payment_reference
        // is never cleared by a refund, so the "was this actually paid"
        // check would still say yes, and a second real M-Pesa refund could
        // be triggered for money that was already returned once.
        if (dispute.resolved_by || dispute.resolved_at) {
          throw new Error("This dispute has already been resolved.");
        }

        // Validate winningClaimId genuinely belongs to this dispute. Without
        // this, passing an arbitrary/unrelated claim ID would still update
        // that claim's status, then the losingClaimId computation below
        // (which just checks "is this claimant_1?") would default to
        // treating the dispute's actual claimant_1 as the loser — silently
        // refunding/rejecting the wrong person's legitimate claim.
        if (winningClaimId !== dispute.claimant_1_claim_id && winningClaimId !== dispute.claimant_2_claim_id) {
          throw new Error("winningClaimId does not belong to this dispute.");
        }

        // Atomic CAS on resolved_at IS NULL — the earlier read-then-check
        // above is a genuine race with two admins resolving the same
        // dispute concurrently (both could read resolved_at=null before
        // either commits). This UPDATE...WHERE is the real guarantee: only
        // one concurrent resolution can ever match this condition.
        const resolvedRows = await tx
          .update(disputesTable)
          .set({
            resolved_by: adminUser,
            resolved_claim_id: winningClaimId,
            resolved_at: new Date(),
            admin_notes: adminNotes,
          })
          .where(and(eq(disputesTable.id, disputeId), isNull(disputesTable.resolved_at)))
          .returning();
        if (resolvedRows.length === 0) {
          // D-B2: a KNOWN concurrency conflict, not a server failure. Typed so
          // the route can answer 409 Conflict rather than 500.
          throw new ClaimStateConflictError("This dispute was just resolved by another admin — refresh and try again.");
        }

        // BUGFIX: this used to unconditionally set the winning claim to
        // 'escrow_held' — which is only true if that claim actually has
        // money in escrow. Disputes are now auto-created at claim
        // SUBMISSION time (see the multi-claimant check in server.ts
        // /api/claims/submit), before either claimant has necessarily paid
        // anything, so the common case here is an admin picking a winner
        // between two claims that are both still unpaid. Blindly marking
        // the winner 'escrow_held' would have skipped OTP verification and
        // payment entirely, and later code (settlement, handover) treats
        // 'escrow_held' as a hard guarantee that a real M-Pesa payment is
        // already sitting in escrow — a guarantee that would be false here.
        // Use the same payment_reference signal already used correctly for
        // the losing claim below: only promote to escrow_held if the
        // winner genuinely already paid; otherwise send it back through
        // normal verification like any other claim.
        // PAYMENT TRUTH (SC-4/SC-6): the winner's state is decided from
        // `paid_at` — the authoritative confirmation marker written only by
        // attemptClaimEscrowHold()'s guarded CAS. `payment_reference` is a
        // PROVIDER REFERENCE and is written on payment INITIATION by the legacy
        // /pay route, so testing it here used to be able to treat an unpaid
        // claim as paid.
        //
        // The SC-3 snapshot is consulted as a secondary, historical source for
        // disputes filed before paid_at existed — the live column is preferred,
        // because attemptClaimEscrowHold() only ever sets it (it is never
        // cleared by a later transition, including the 'disputed' overwrite).
        const winningClaimRows = await tx.select().from(claimsTable).where(eq(claimsTable.id, winningClaimId));
        const winningClaim = winningClaimRows[0];
        const winnerPaidSnapshot = dispute.claimant_1_claim_id === winningClaimId
          ? dispute.claimant_1_paid_at_dispute
          : dispute.claimant_2_paid_at_dispute;
        const winnerAlreadyPaid = !!(winningClaim && (winningClaim.paid_at || winnerPaidSnapshot));
        this.assertClaimTransitionAllowed(String(winningClaim?.status ?? 'disputed'), winnerAlreadyPaid ? 'escrow_held' : 'pending_verification');
        await tx
          .update(claimsTable)
          .set({ status: winnerAlreadyPaid ? "escrow_held" : "pending_verification", updated_at: new Date() })
          .where(eq(claimsTable.id, winningClaimId));

        const losingClaimId =
          dispute.claimant_1_claim_id === winningClaimId
            ? dispute.claimant_2_claim_id
            : dispute.claimant_1_claim_id;

        let refundNeededForClaimId: string | null = null;
        let refundAmount: string | null = null;
        let refundPhone: string | null = null;

        if (losingClaimId) {
          const losingClaimRows = await tx.select().from(claimsTable).where(eq(claimsTable.id, losingClaimId));
          const losingClaim = losingClaimRows[0];

          // BUGFIX (found while building the dispute-evidence feature):
          // createDispute() above unconditionally overwrites BOTH claims'
          // status to 'disputed' the moment a dispute is filed — including
          // a pre-existing claim that had already reached 'escrow_held'
          // (a second claimant can file against an item whose first claim
          // is anywhere in its lifecycle, paid or not). That means by the
          // time a dispute reaches resolution, the losing claim's `status`
          // column has ALWAYS already been overwritten to 'disputed', so
          // `status === 'escrow_held'` here can never be true.
          //
          // SC-4/SC-6 FIX: the prior signal here was `payment_reference`,
          // which is WRONG — /pay wrote the provider's checkout-request id into
          // that column the moment an STK push was INITIATED, and the
          // first-to-pay auto-reject wrote a rejection MESSAGE into it. Either
          // would have made an unpaid loser look paid and created a real
          // refund obligation for money that was never received.
          //
          // `paid_at` is the authoritative marker (written only by
          // attemptClaimEscrowHold()'s guarded CAS); the SC-3 snapshot is the
          // historical fallback for pre-existing disputes.
          const loserPaidSnapshot = dispute.claimant_1_claim_id === losingClaimId
            ? dispute.claimant_1_paid_at_dispute
            : dispute.claimant_2_paid_at_dispute;
          const actuallyPaid = !!(losingClaim && (losingClaim.paid_at || loserPaidSnapshot));
          this.assertClaimTransitionAllowed(
            String(losingClaim?.status ?? 'disputed'),
            actuallyPaid ? 'refunding' : 'rejected',
          );

          if (losingClaim && actuallyPaid) {
            // Lock the claim into 'refunding' inside this same transaction —
            // no other request can act on it (pay, release, re-dispute)
            // while the real M-Pesa refund is in flight.
            await tx.update(claimsTable).set({ status: "refunding", updated_at: new Date() }).where(eq(claimsTable.id, losingClaimId));

            const item = losingClaim.item_id ? (await tx.select().from(itemsTable).where(eq(itemsTable.id, losingClaim.item_id)))[0] : null;
            const category = item?.category_id ? (await tx.select().from(categoriesTable).where(eq(categoriesTable.id, item.category_id)))[0] : null;
            let fee = category ? parseFloat(String(category.total_fee)) : 0;
            if (item && item.locked_total_fee !== undefined && item.locked_total_fee !== null) {
              const locked = typeof item.locked_total_fee === 'string' ? parseFloat(item.locked_total_fee) : item.locked_total_fee;
              if (!isNaN(locked) && locked > 0) fee = locked;
            }

            refundNeededForClaimId = losingClaimId;
            refundAmount = String(fee);
            refundPhone = losingClaim.owner_phone;
          } else {
            // The loser's claim is DENIED once the dispute is resolved — it
            // must not go back to 'pending_verification' (a claimable, active
            // state), or the resolved dispute would leave two active claims
            // on the same item and violate uq_claims_one_active_per_item.
            await tx.update(claimsTable).set({ status: "rejected", updated_at: new Date() }).where(eq(claimsTable.id, losingClaimId));
          }
        }

        const auditId = "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase();
        await tx.insert(auditLogTable).values({
          id: auditId,
          admin_user: adminUser,
          action: "RESOLVE_DISPUTE",
          details: `Dispute ${disputeId} resolved. Claim ${winningClaimId} won. ${refundNeededForClaimId ? `Losing claim ${refundNeededForClaimId} had already paid — refund queued.` : ''} Notes: ${adminNotes}`,
        });

        return { refundNeededForClaimId, refundAmount, refundPhone };
      });
    } catch (error) {
      // D-B2: preserve KNOWN state/concurrency conflicts through the wrapper so
      // the HTTP layer can answer 409. Everything else is genuinely unexpected
      // and keeps the original wrapping (which also keeps the internal cause
      // out of any client-visible message).
      if (error instanceof ClaimStateConflictError || error instanceof ClaimInvalidTransitionError) {
        throw error;
      }
      console.error("Dispute resolution transaction failed:", error);
      throw new Error("Failed to resolve dispute.", { cause: error });
    }
  }

  // Finalizes a refund after the real M-Pesa transfer has actually
  // succeeded via IntaSend. Only ever called post-transfer — never marks a
  // ledger entry 'completed' for money that hasn't actually moved.
  public async finalizeClaimRefund(claimId: string, amount: string, phone: string, adminUser = "SYSTEM"): Promise<boolean> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        // Idempotency guard: only a claim currently locked in 'refunding'
        // (set by resolveDispute) can be finalized. resolveDispute's own
        // atomic CAS (WHERE resolved_at IS NULL) already means this method
        // can only be reached once via that call path today — but this
        // guard exists independently so a FUTURE caller (e.g. an admin
        // manual "retry stuck refund" action, matching the pattern already
        // built for social-publication manual retry) can't accidentally
        // insert a second 'refund' ledger row and a second audit entry for
        // one real M-Pesa transfer, the same class of gap already fixed for
        // payouts (attemptClaimEscrowHold / attemptSettlementRelease) and
        // rating (markClaimRatedIfNotAlready) elsewhere in this file — a
        // real, non-money-moving side effect (the ledger/audit record) is
        // still a genuine double-write worth preventing even though the
        // underlying bank transfer itself isn't re-triggered here.
        // Atomic compare-and-swap: only a claim currently 'refunding' can be
        // finalized, and the transition itself is the guard. A guarded
        // UPDATE ... WHERE status='refunding' (NOT a SELECT-then-blind-UPDATE)
        // closes the race where two concurrent finalizes — or a concurrent
        // revert — could both pass an earlier read of 'refunding' and then both
        // write, producing a duplicate ledger/audit entry or contradictory
        // terminal states. Whichever writer's conditional UPDATE wins owns the
        // claim; the loser matches zero rows and returns false (never writes a
        // second ledger/audit row). All of this is inside one transaction, so
        // the claim state, the item status, the refund ledger row and the audit
        // entry commit together or not at all.
        this.assertClaimTransitionAllowed('refunding', 'refunded');
        const updatedRows = await tx
          .update(claimsTable)
          .set({ status: "refunded", updated_at: new Date() })
          .where(and(eq(claimsTable.id, claimId), eq(claimsTable.status, "refunding")))
          .returning();
        if (updatedRows.length === 0) return false;
        const claim = updatedRows[0];

        // -----------------------------------------------------------------
        // SC-5 — REFUND / ITEM INVARIANT
        // -----------------------------------------------------------------
        // The previous behaviour unconditionally forced the item back to
        // 'at_agent'. That is wrong whenever another claim still genuinely
        // controls the item: a refunded loser's money going back must not make
        // the item claimable again while the WINNING claim is sitting in
        // pending_verification or escrow_held (the normal dispute outcome), nor
        // while a further dispute is open, nor while the item is frozen
        // (suspected_stolen / legal_hold).
        //
        // Invariant: the item may return to 'at_agent' after a refund ONLY when
        //   (a) no OTHER claim on the item is in a non-terminal state, AND
        //   (b) the item is not on hold and has not already been physically
        //       handed over ('claimed').
        // Condition (b) makes this a no-op in the common case anyway (a dispute
        // does not change item custody), which is exactly the point: the item
        // status is left alone unless there is positive evidence it is safe to
        // make the item claimable again.
        if (claim?.item_id) {
          const siblingClaims = await tx
            .select()
            .from(claimsTable)
            .where(eq(claimsTable.item_id, claim.item_id));
          const otherLiveClaim = siblingClaims.some(
            (c: any) => c.id !== claimId && !TERMINAL_CLAIM_STATUSES.has(String(c.status)),
          );
          const itemRows = await tx.select().from(itemsTable).where(eq(itemsTable.id, claim.item_id));
          const currentItemStatus = String(itemRows[0]?.status ?? '');
          const itemIsFrozenOrHandedOver = ['suspected_stolen', 'legal_hold', 'claimed'].includes(currentItemStatus);
          if (!otherLiveClaim && !itemIsFrozenOrHandedOver) {
            await tx.update(itemsTable).set({ status: "at_agent" }).where(eq(itemsTable.id, claim.item_id));
          }
        }
        const refundId = "TXN-" + Math.random().toString(36).substr(2, 9).toUpperCase();
        await tx.insert(ledgerTable).values({
          id: refundId,
          claim_id: claimId,
          item_id: claim?.item_id || null,
          type: "refund",
          amount,
          phone_or_till: phone,
          status: "completed",
        });
        const auditId = "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase();
        await tx.insert(auditLogTable).values({
          id: auditId,
          admin_user: adminUser,
          action: "REFUND_FINALIZED",
          details: `Claim ${claimId}: refund of ${amount} KES to ${phone} reconciled as EXECUTED by ${adminUser} after provider confirmation. Claim finalized as refunded.`,
        });
        return true;
      });
    } catch (error) {
      console.error("Failed to finalize claim refund:", error);
      throw new Error("Failed to finalize claim refund.", { cause: error });
    }
  }

  // Reverts a claim out of the 'refunding' lock if the real M-Pesa transfer
  // failed, so it doesn't get stranded — flags it for manual admin
  // reconciliation via the ledger/audit log rather than silently retrying.
  //
  // The claim is moved to 'rejected', NOT 'escrow_held': the dispute has
  // already been resolved against this claimant, so their claim is DENIED.
  // Putting it back in 'escrow_held' (a live, "payment confirmed, proceeding
  // to handover" state) would (a) violate uq_claims_one_active_per_item by
  // leaving two active claims on the item while the winner is also active,
  // and (b) make the denied loser look like a still-competing claimant to the
  // claim-submit duplicate detection. The fact that the loser's money is
  // still held in escrow and needs a manual refund is recorded here in the
  // audit log (REFUND_REVERTED) and remains recoverable via the
  // claim's still-set payment_reference — it is a financial reconciliation
  // concern, not a claim-status concern.
  public async revertClaimRefundLock(claimId: string, reason: string, adminUser = "SYSTEM"): Promise<boolean> {
    this.assertClaimTransitionAllowed('refunding', 'rejected');
    try {
      const rows = await drizzleDb
        .update(claimsTable)
        .set({ status: "rejected", updated_at: new Date() })
        .where(and(eq(claimsTable.id, claimId), eq(claimsTable.status, "refunding")))
        .returning({ id: claimsTable.id });
      if (rows.length > 0) {
        await this.logAudit(
          adminUser,
          "REFUND_REVERTED",
          `Claim ${claimId}: refund reconciled as NOT EXECUTED by ${adminUser} after provider confirmation (${reason}). Losing claim rejected; the claimant's escrow balance still requires a manual refund.`
        );
      }
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to revert claim refund lock:", error);
      throw new Error("Failed to revert claim refund lock.", { cause: error });
    }
  }

  // Refund reconciliation registry (admin operational view). Lists every claim
  // currently locked in 'refunding' — i.e. a losing dispute claimant whose real
  // M-Pesa refund was attempted but ended in an UNKNOWN provider outcome. Such
  // claims are safe (Return4me never auto-retries them) but they are otherwise
  // an operational orphan: nothing surfaces them for the manual provider check
  // the A1 discipline requires. This query is the discoverability half of the
  // reconciliation workflow; the admin finalize/revert endpoints act on exactly
  // these claims. Each item carries the refund amount re-derived the same way
  // resolveDispute derives it (the item's locked fee, else its category fee).
  public async getRefundReconciliationClaims(): Promise<
    Array<{ claimId: string; itemId: string | null; ownerPhone: string; refundAmount: string; waitingSince: string }>
  > {
    try {
      const claims = await drizzleDb.select().from(claimsTable);
      const refunding = claims.filter((c) => c.status === "refunding");
      if (refunding.length === 0) return [];

      const items = await drizzleDb.select().from(itemsTable);
      const itemById = new Map(items.map((i) => [i.id, i]));
      const categories = await drizzleDb.select().from(categoriesTable);
      const categoryById = new Map(categories.map((c) => [c.id, c]));

      return refunding.map((c) => {
        const item = c.item_id ? itemById.get(c.item_id) : null;
        let amount = 0;
        if (item && item.locked_total_fee !== null && item.locked_total_fee !== undefined) {
          const locked = parseFloat(String(item.locked_total_fee));
          if (!isNaN(locked)) amount = locked;
        }
        if (amount === 0 && item?.category_id) {
          const cat = categoryById.get(item.category_id);
          if (cat) amount = parseFloat(String(cat.total_fee)) || 0;
        }
        return {
          claimId: c.id,
          itemId: c.item_id ?? null,
          ownerPhone: c.owner_phone,
          refundAmount: String(amount),
          waitingSince: c.updated_at ? new Date(c.updated_at).toISOString() : new Date(c.created_at ?? 0).toISOString(),
        };
      });
    } catch (error) {
      console.error("Failed to list refund reconciliation claims:", error);
      throw new Error("Failed to list refund reconciliation claims.", { cause: error });
    }
  }

  // Rating an agent
  public async rateAgent(agentId: string, userRating: number): Promise<void> {
    try {
      await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(agentsTable).where(eq(agentsTable.id, agentId));
        if (rows.length === 0) return;
        const agent = rows[0];

        const rating = agent.rating ? parseFloat(agent.rating) : 5.0;
        const count = agent.rating_count || 0;
        const newRating = parseFloat(((rating * count + userRating) / (count + 1)).toFixed(2));

        await tx
          .update(agentsTable)
          .set({
            rating: String(newRating),
            rating_count: count + 1,
          })
          .where(eq(agentsTable.id, agentId));
      });
    } catch (error) {
      console.error("Agent rating transaction failed:", error);
      throw new Error("Failed to update agent rating.", { cause: error });
    }
  }

  // Create financial ledger entry
  public async logTransaction(entry: Omit<LedgerEntry, "id" | "created_at">): Promise<LedgerEntry> {
    try {
      const newId = "TXN-" + Math.random().toString(36).substr(2, 9).toUpperCase();
      const rows = await drizzleDb
        .insert(ledgerTable)
        .values({
          id: newId,
          claim_id: entry.claim_id,
          item_id: entry.item_id,
          type: entry.type,
          amount: String(entry.amount),
          phone_or_till: entry.phone_or_till,
          status: entry.status,
          // D-2A — the caller's own provider reference for THIS row, when it has
          // one. A collection-attempt receipt row carries the provider invoice id
          // of the attempt it belongs to, which is the binding key the
          // authoritative confirmation (attemptClaimEscrowHold) resolves that
          // exact row by. Callers that pass nothing write NULL, exactly as
          // before — a row with no reference simply cannot be resolved by an
          // invoice, so it stays unresolved rather than being completed by
          // assumption.
          provider_transaction_id: entry.provider_transaction_id ?? null,
          provider_reference: entry.provider_reference ?? null,
          provider_file_id: entry.provider_file_id ?? null,
          agent_recipient_id: entry.agent_recipient_id ?? null,
          // E3A — the caller states the payout submission history when it has
          // one. Anything that does NOT pass a value is written as NULL, which
          // the settlement executor reads as "unknown history" and never
          // resubmits. That default is deliberate: a row booked by a path that
          // does not know whether a provider submission was made must fail
          // closed rather than be assumed payable.
          payout_outcome: entry.payout_outcome ?? null,
        })
        .returning();

      return parseLedgerEntry(rows[0]);
    } catch (error) {
      console.error("Database write failed:", error);
      throw new Error("Failed to write ledger transaction.", { cause: error });
    }
  }

  // Create audit log
  public async logAudit(adminUser: string, action: string, details: string): Promise<void> {
    try {
      const newId = "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase();
      await drizzleDb.insert(auditLogTable).values({
        id: newId,
        admin_user: adminUser,
        action,
        details,
      });
    } catch (error) {
      console.error("Database write failed:", error);
      throw new Error("Failed to write audit log.", { cause: error });
    }
  }

  // Transaction-scoped audit write (6G/legacy-hardening): the SAME audit row
  // logAudit() would write, but into a caller-supplied transaction handle so a
  // state mutation and its audit record commit (or roll back) TOGETHER.
  //
  // Before this existed, several legacy writers did:
  //     await drizzleDb.update(...);   // mutation commits on its own
  //     await this.logAudit(...);      // separate statement — can be lost after
  //                                    // a committed mutation or, worse, record
  //                                    // a mutation that then failed
  // The central transition contract (transitionClaimStatus) already wrote its
  // audit inside tx; this helper lets the legacy writers meet the same
  // ATOMIC-AUDIT guarantee without changing their external signatures.
  // Throws propagate so the surrounding transaction rolls back.
  private async logAuditInTx(
    tx: { insert: Function },
    adminUser: string,
    action: string,
    details: string
  ): Promise<void> {
    const newId = "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase();
    await tx.insert(auditLogTable).values({
      id: newId,
      admin_user: adminUser,
      action,
      details,
    });
  }

  // --- AGENT VERIFICATION / CORRECTION WORKFLOW ---

  /**
   * Records an Agent's verification/correction pass over a Finder's
   * original item submission. This is the ONLY way verified_* fields on
   * an item are ever written the API surface here (a fixed set of
   * physically-observable fields) structurally prevents an Agent from
   * touching anything financial or identity-related (Finder phone,
   * payout percentages, owner identity, dispute/legal-hold decisions):
   * those fields simply do not exist as parameters this function accepts.
   *
   * verifiedFields must include a value for every correctable field
   * (even ones the Agent is not changing) verified_* columns become the
   * single source of truth once verification completes, so every one of
   * them must end up populated, not just the ones that actually differ
   * from the Finder's original. A field-level audit row is only created
   * for fields that genuinely changed value.
   *
   * Sensitive items (is_sensitive_document) require physicallyVerified to
   * be true before ANY correction to name or document_number is
   * accepted an Agent must never "correct" identity information from
   * memory or a Finder's say-so without having physically looked at the
   * item. This is enforced here, not just suggested in the UI.
   */
  public async recordItemVerification(
    itemId: string,
    agentId: string,
    verifiedFields: {
      category_id: string;
      name: string | null;
      document_number: string | null;
      description: string | null;
      found_area: string;
    },
    reason: string,
    reasonDetail: string | null,
    physicallyVerified: boolean,
    pricingSnapshot?: {
      totalFee: number;
      finderShare: number;
      agentShare: number;
      platformShare: number;
      isSensitiveDocument: boolean;
      requiresAdminReview?: boolean;
    },
  ): Promise<{ success: boolean; message: string }> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const itemRows = await tx.select().from(itemsTable).where(eq(itemsTable.id, itemId)).for('update');
        if (itemRows.length === 0) return { success: false, message: "Item not found." };
        const item = itemRows[0];

        if (pricingSnapshot && !physicallyVerified) {
          return { success: false, message: 'Physical inspection is required before the verified category and recovery price can be locked.' };
        }

        const lockedPriceValues = [
          item.locked_total_fee,
          item.locked_finder_share,
          item.locked_agent_share,
          item.locked_platform_share,
        ];
        const hasExistingPriceLock = lockedPriceValues.some(value => value !== null && value !== undefined);
        if (hasExistingPriceLock) {
          const previouslyPricedCategoryId = item.verified_category_id || item.category_id;
          const allLockedValuesPresent = lockedPriceValues.every(value => value !== null && value !== undefined && String(value).trim() !== '');
          const lockedAmounts = lockedPriceValues.map(value => Number(value));
          const lockedTotal = lockedAmounts[0];
          const lockedSharesValid = allLockedValuesPresent && lockedAmounts.slice(1).every(value => Number.isFinite(value) && value >= 0);
          const lockedSharesMatchTotal = lockedSharesValid &&
            Math.abs(lockedAmounts.slice(1).reduce((sum, value) => sum + value, 0) - lockedTotal) <= 0.01;
          if (
            !previouslyPricedCategoryId ||
            previouslyPricedCategoryId !== verifiedFields.category_id ||
            !Number.isFinite(lockedTotal) ||
            lockedTotal <= 0 ||
            !lockedSharesMatchTotal
          ) {
            return { success: false, message: 'This item has an incomplete, invalid or differently classified recovery price lock. Ask Admin to review it before verification.' };
          }
        }

        if (pricingSnapshot) {
          const feeParts = [pricingSnapshot.finderShare, pricingSnapshot.agentShare, pricingSnapshot.platformShare];
          const validParts = feeParts.every(part => Number.isFinite(part) && part >= 0);
          const sharesMatchTotal = validParts &&
            Math.abs(feeParts.reduce((sum, part) => sum + part, 0) - pricingSnapshot.totalFee) <= 0.01;
          if (!Number.isFinite(pricingSnapshot.totalFee) || pricingSnapshot.totalFee <= 0 || !sharesMatchTotal) {
            return { success: false, message: 'This category has no valid configured recovery price and fee split. Ask Admin to review its pricing.' };
          }
        }

        const isSensitiveDocument = pricingSnapshot?.isSensitiveDocument ?? item.is_sensitive_document !== false;
        const originalDocumentNumberHash = item.document_number_hash
          ?? (item.ocr_extracted_number ? hashDocument(item.ocr_extracted_number) : null);
        const nextDocumentNumberHash = !isSensitiveDocument
          ? null
          : (verifiedFields.document_number?.trim()
            ? hashDocument(verifiedFields.document_number)
            : originalDocumentNumberHash);
        // Change history stores HMACs for identity fields, never the supplied
        // name or document number. The Agent-verified name remains operational
        // data; Finder OCR identity is cleared from the item row below.
        const originalNameHash = item.ocr_extracted_name || item.verified_name
          ? hashDocument(String(item.ocr_extracted_name || item.verified_name))
          : null;
        const verifiedNameHash = isSensitiveDocument && verifiedFields.name?.trim()
          ? hashDocument(verifiedFields.name)
          : null;
        const originalValues: Record<string, string | null> = {
          category_id: item.category_id,
          name: originalNameHash,
          document_number: originalDocumentNumberHash,
          description: item.description,
          found_area: item.location_description,
        };

        const newValues: Record<string, string | null> = {
          category_id: verifiedFields.category_id,
          name: verifiedNameHash,
          document_number: nextDocumentNumberHash,
          description: verifiedFields.description,
          found_area: verifiedFields.found_area,
        };

        const changedFields = Object.keys(newValues).filter(
          f => (originalValues[f] ?? null) !== (newValues[f] ?? null)
        );

        if ((pricingSnapshot?.isSensitiveDocument ?? item.is_sensitive_document) && !physicallyVerified) {
          const touchesIdentity = changedFields.includes('name') || changedFields.includes('document_number');
          if (touchesIdentity) {
            return {
              success: false,
              message: "Corrections to a sensitive document's name/number require the Agent's physical verification before they can be accepted.",
            };
          }
        }

        if (changedFields.length > 0 && (!reason || !reason.trim())) {
          return { success: false, message: 'A reason is required for any correction.' };
        }

        for (const field of changedFields) {
          await tx.insert(itemVerificationChangesTable).values({
            id: "IVC-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
            item_id: itemId,
            agent_id: agentId,
            field_name: field,
            original_value: originalValues[field],
            verified_value: newValues[field],
            reason,
            reason_detail: reasonDetail,
          });
        }

        await tx.update(itemsTable).set({
          // PHASE 16.1 BATCH 2 (CAT-14) — THE VERIFIED CATEGORY NO LONGER
          // OVERWRITES THE REPORTED ONE.
          //
          // This write used to set BOTH columns to the agent's value, erasing the
          // finder's original classification and making `category_id` and
          // `verified_category_id` permanently identical. The two columns answer
          // different questions and must stay distinct:
          //
          //   category_id          = the original reported category (NULL in the photo-first Finder flow)
          //   verified_category_id = what the agent VERIFIED it to be
          //
          // Only the verified column is written here. The correction is still
          // fully traceable: the item_verification_changes audit rows above
          // record the original and verified values for `category_id`, and
          // `verification_status` still becomes 'corrected'.
          //
          // NO HISTORICAL MIGRATION: rows written before this change keep
          // whatever they already hold. The new rule applies to future
          // verifications only.
          verified_category_id: newValues.category_id,
          verified_name: isSensitiveDocument ? (verifiedFields.name?.trim() || null) : null,
          // New verified identifiers are represented only by the shared HMAC.
          // Legacy plaintext is cleared on the next successful verification.
          verified_document_number: null,
          verified_document_number_clues: isSensitiveDocument && verifiedFields.document_number?.trim()
            ? Object.fromEntries(PUBLIC_CLUE_STYLES.map(style => [
                style,
                maskPublicDocumentNumber(verifiedFields.document_number, style),
              ]))
            : (isSensitiveDocument ? (item.verified_document_number_clues ?? {}) : {}),
          document_number_hash: nextDocumentNumberHash,
          ocr_extracted_number: null,
          ocr_extracted_name: null,
          document_name_fuzzy: isSensitiveDocument
            ? (verifiedFields.name?.trim() ? maskPublicName(verifiedFields.name) : item.document_name_fuzzy ?? null)
            : null,
          verified_description: newValues.description,
          verified_found_area: newValues.found_area,
          verification_status: changedFields.length > 0 ? 'corrected' : 'confirmed_as_reported',
          physically_verified_at: physicallyVerified ? new Date() : item.physically_verified_at,
          ...(pricingSnapshot ? {
            is_sensitive_document: pricingSnapshot.isSensitiveDocument,
            isDescriptionOnly: !pricingSnapshot.isSensitiveDocument,
            locked_total_fee: item.locked_total_fee ?? String(pricingSnapshot.totalFee),
            locked_finder_share: item.locked_finder_share ?? String(pricingSnapshot.finderShare),
            locked_agent_share: item.locked_agent_share ?? String(pricingSnapshot.agentShare),
            locked_platform_share: item.locked_platform_share ?? String(pricingSnapshot.platformShare),
            fee_ceiling_applied: item.locked_total_fee == null ? false : item.fee_ceiling_applied,
            flaggedForReview: Boolean(item.flaggedForReview || pricingSnapshot.requiresAdminReview),
          } : {}),
        }).where(eq(itemsTable.id, itemId));

        await tx.insert(auditLogTable).values({
          id: "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          admin_user: agentId,
          action: "ITEM_VERIFICATION_RECORDED",
          details: `Item ${itemId}: ${changedFields.length > 0 ? `corrected fields [${changedFields.join(', ')}]` : 'confirmed as reported'} by agent ${agentId}. Physically verified: ${physicallyVerified}. Reason: ${reason || '(none no changes)'}`,
        });

        return { success: true, message: changedFields.length > 0 ? 'Corrections saved.' : 'Confirmed as reported.' };
      });
    } catch (error) {
      // CAT-01 (Phase 16.1 Batch 1) — NEVER echo the database's own error text to
      // the caller. The route returns `result.message` straight to the agent, so
      // the raw Postgres message (constraint name, table, column, the offending
      // key) used to be disclosed verbatim for what is a client-input problem.
      // The full detail is still logged here for operators; the caller gets a
      // fixed, honest, actionable message.
      console.error("Database write failed:", error);
      return {
        success: false,
        message: 'Could not save the item verification. Please try again.',
      };
    }
  }

  public async getItemVerificationChanges(itemId: string): Promise<ItemVerificationChange[]> {
    try {
      const rows = await drizzleDb.select().from(itemVerificationChangesTable).where(eq(itemVerificationChangesTable.item_id, itemId));
      return rows.map(parseItemVerificationChange);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query item verification changes.", { cause: error });
    }
  }

  // --- PLATFORM SETTINGS (generic admin-toggleable key/value store) ---

  public async getSetting(key: string): Promise<string | null> {
    try {
      const rows = await drizzleDb.select().from(platformSettingsTable).where(eq(platformSettingsTable.key, key)).limit(1);
      return rows.length > 0 ? rows[0].value : null;
    } catch (error) {
      console.error("Database read failed:", error);
      // Fail safe: if we can't even read the setting, callers that gate a
      // risky action (like the social-publishing pause) should treat this
      // the same as "paused" rather than assuming "not paused" and
      // proceeding — see isSocialPublishingPaused() in server.ts.
      throw new Error("Failed to read platform setting.", { cause: error });
    }
  }

  public async setSetting(key: string, value: string, adminUser: string): Promise<void> {
    try {
      await drizzleDb
        .insert(platformSettingsTable)
        .values({ key, value, updated_by: adminUser, updated_at: new Date() })
        .onConflictDoUpdate({
          target: platformSettingsTable.key,
          set: { value, updated_by: adminUser, updated_at: new Date() },
        });
      await this.logAudit(adminUser, "SETTING_CHANGED", `Setting '${key}' set to '${value}'`);
    } catch (error) {
      console.error("Database write failed:", error);
      throw new Error("Failed to write platform setting.", { cause: error });
    }
  }

  // --- SOCIAL PUBLICATION IDEMPOTENCY ---
  // See the schema.ts comment on social_publications for the full
  // reasoning. The pattern: claim the slot BEFORE calling the provider
  // API, record the real result AFTER. If the claim fails (a row already
  // exists for this item+platform+type), the caller must not attempt the
  // post at all — someone already has, or is already attempting to.

  /**
   * Attempts to atomically claim the right to publish (item, platform,
   * publicationType). Returns true if this call won the claim (safe to
   * proceed and call the actual provider API) — false if a row already
   * exists (already published, already failed, or a concurrent request
   * already claimed it), meaning the caller must skip posting entirely.
   */
  public async claimSocialPublicationSlot(itemId: string, platform: string, publicationType: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .insert(socialPublicationsTable)
        .values({
          id: "SPUB-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          item_id: itemId,
          platform,
          publication_type: publicationType,
          status: "awaiting_admin_approval",
          attempt_count: 1,
        })
        .onConflictDoNothing({ target: [socialPublicationsTable.item_id, socialPublicationsTable.platform, socialPublicationsTable.publication_type] })
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to claim social publication slot:", error);
      // Fail safe: if we can't even determine whether a slot is claimed,
      // don't post — a missed post is recoverable (an admin can trigger a
      // fresh attempt later), a duplicate post is not.
      return false;
    }
  }

  public async saveSocialPublicationPreview(
    id: string,
    preview: { text: string; hash: string; sensitive: boolean; imageMode: string; photoHash?: string | null },
  ): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(socialPublicationsTable)
        .set({
          preview_text: preview.text,
          preview_hash: preview.hash,
          preview_sensitive: preview.sensitive,
          preview_image_mode: preview.imageMode,
          preview_photo_hash: preview.photoHash ?? null,
          graphic_photo_url: sql`CASE WHEN ${socialPublicationsTable.preview_hash} = ${preview.hash} THEN ${socialPublicationsTable.graphic_photo_url} ELSE NULL END`,
          previewed_at: new Date(),
        })
        .where(and(
          eq(socialPublicationsTable.id, id),
          or(
            and(
              eq(socialPublicationsTable.status, 'awaiting_admin_approval'),
              isNull(socialPublicationsTable.approved_at),
              isNull(socialPublicationsTable.rejected_at),
            ),
            and(
              inArray(socialPublicationsTable.status, ['retryable_failure', 'permanent_failure', 'unknown']),
              isNotNull(socialPublicationsTable.approved_at),
            ),
          ),
        ))
        .returning({ id: socialPublicationsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error('Failed to persist Admin social publication preview:', error);
      return false;
    }
  }

  /**
   * Atomically approves one queued platform publication. The compare-and-swap
   * makes duplicate or concurrent Admin requests incapable of sending twice.
   */
  public async approveSocialPublicationForSend(id: string, actor: string, reason: string, expectedPreviewHash: string, graphicPhotoUrl: string): Promise<{ item_id: string; platform: string; publication_type: string; preview_text: string; preview_sensitive: boolean; preview_image_mode: string; preview_photo_hash: string | null; graphic_photo_url: string } | null> {
    try {
      const rows = await drizzleDb
        .update(socialPublicationsTable)
        .set({
          status: 'retrying',
          approved_by: actor,
          approved_at: new Date(),
          approval_reason: reason,
          graphic_photo_url: graphicPhotoUrl,
          next_attempt_at: new Date(),
          last_error: null,
        })
        .where(and(
          eq(socialPublicationsTable.id, id),
          eq(socialPublicationsTable.platform, 'facebook'),
          eq(socialPublicationsTable.status, 'awaiting_admin_approval'),
          isNull(socialPublicationsTable.approved_at),
          isNull(socialPublicationsTable.rejected_at),
          eq(socialPublicationsTable.preview_hash, expectedPreviewHash),
          isNotNull(socialPublicationsTable.preview_text),
          isNotNull(socialPublicationsTable.previewed_at),
          isNotNull(socialPublicationsTable.preview_sensitive),
          isNotNull(socialPublicationsTable.preview_image_mode),
        ))
        .returning();
      if (!rows.length) return null;
      return {
        item_id: rows[0].item_id,
        platform: rows[0].platform,
        publication_type: rows[0].publication_type,
        preview_text: rows[0].preview_text || '',
        preview_sensitive: Boolean(rows[0].preview_sensitive),
        preview_image_mode: rows[0].preview_image_mode || 'none',
        preview_photo_hash: rows[0].preview_photo_hash ?? null,
        graphic_photo_url: rows[0].graphic_photo_url || '',
      };
    } catch (error) {
      console.error('Failed to approve social publication:', error);
      return null;
    }
  }

  /**
   * Rejects only a publication that is still awaiting approval. Rejected
   * records are terminal and cannot be retried through the provider retry route.
   */
  public async rejectSocialPublication(id: string, actor: string, reason: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(socialPublicationsTable)
        .set({
          status: 'rejected_by_admin',
          rejected_by: actor,
          rejected_at: new Date(),
          rejection_reason: reason,
          next_attempt_at: null,
        })
        .where(and(
          eq(socialPublicationsTable.id, id),
          eq(socialPublicationsTable.status, 'awaiting_admin_approval'),
          isNull(socialPublicationsTable.approved_at),
          isNull(socialPublicationsTable.rejected_at),
        ))
        .returning({ id: socialPublicationsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error('Failed to reject social publication:', error);
      return false;
    }
  }

  /**
   * Records the actual outcome of a publication attempt against the slot
   * claimed above. Called exactly once per claimSocialPublicationSlot()
   * that returned true.
   */
  // P0: social-publication retry/reconciliation. Previously only ever
  // wrote 'published' or 'failed' — no distinction between a definite,
  // safe-to-retry rejection and a genuine "we don't know what happened"
  // network failure, and no attempt tracking at all despite attempt_count/
  // next_attempt_at already existing as columns. See the PublicationOutcome
  // comment in services/social.ts for the full reasoning behind the four
  // states. Retry scheduling (next_attempt_at, with exponential backoff)
  // is set ONLY for 'retryable_failure' — 'unknown' and 'permanent_failure'
  // are deliberately never auto-scheduled; see socialRetrySweep in
  // server.ts and the admin manual-retry route for why.
  public async recordSocialPublicationResult(
    itemId: string,
    platform: string,
    publicationType: string,
    result: { status: 'published' | 'retryable_failure' | 'permanent_failure' | 'unknown'; providerPostId?: string | null; lastError?: string | null }
  ): Promise<void> {
    try {
      const existingRows = await drizzleDb
        .select()
        .from(socialPublicationsTable)
        .where(and(
          eq(socialPublicationsTable.item_id, itemId),
          eq(socialPublicationsTable.platform, platform),
          eq(socialPublicationsTable.publication_type, publicationType)
        ));
      const currentAttempt = existingRows.length > 0 ? (existingRows[0].attempt_count ?? 1) : 1;

      let nextAttemptAt: Date | null = null;
      if (result.status === 'retryable_failure') {
        // Exponential backoff, capped at 24h: 5min, 20min, 80min, ... —
        // gives transient provider issues (rate limits, a 5xx blip) room
        // to clear without hammering the provider or the DB.
        const backoffMinutes = Math.min(24 * 60, 5 * Math.pow(4, Math.max(0, currentAttempt - 1)));
        nextAttemptAt = new Date(Date.now() + backoffMinutes * 60 * 1000);
      }

      await drizzleDb
        .update(socialPublicationsTable)
        .set({
          status: result.status,
          provider_post_id: result.providerPostId ?? existingRows[0]?.provider_post_id ?? null,
          last_error: result.lastError ?? null,
          attempt_count: currentAttempt + 1,
          next_attempt_at: nextAttemptAt,
          completed_at: result.status === 'published' ? new Date() : null,
        })
        .where(and(
          eq(socialPublicationsTable.item_id, itemId),
          eq(socialPublicationsTable.platform, platform),
          eq(socialPublicationsTable.publication_type, publicationType)
        ));
    } catch (error) {
      console.error("Failed to record social publication result:", error);
    }
  }

  // Finds publications eligible for the automatic retry sweep — see
  // socialRetrySweep in server.ts. Deliberately excludes 'unknown': an
  // unknown outcome might already have succeeded on the provider's side,
  // and automatically retrying risks a duplicate post. Only
  // 'retryable_failure' rows past their scheduled next_attempt_at qualify.
  // Looks up a social_publications row's id by (item, platform, type) — the
  // same unique key claimSocialPublicationSlot enforces, but that method
  // only returns whether the claim succeeded, not the row's id. Used by an
  // admin UI (or a test) that has an item/platform/type in hand and needs
  // the row id to pass to resetSocialPublicationForManualRetry / the
  // manual-retry route.
  public async getSocialPublicationId(itemId: string, platform: string, publicationType: string): Promise<string | null> {
    try {
      const rows = await drizzleDb
        .select()
        .from(socialPublicationsTable)
        .where(and(
          eq(socialPublicationsTable.item_id, itemId),
          eq(socialPublicationsTable.platform, platform),
          eq(socialPublicationsTable.publication_type, publicationType)
        ));
      return rows.length > 0 ? rows[0].id : null;
    } catch (error) {
      console.error("Failed to look up social publication id:", error);
      return null;
    }
  }

  public async getSocialPublicationForPreview(id: string): Promise<{ id: string; item_id: string; platform: string; publication_type: string; status: string; provider_post_id: string | null; preview_text: string | null; preview_hash: string | null; graphic_photo_url: string | null } | null> {
    try {
      const rows = await drizzleDb
        .select({
          id: socialPublicationsTable.id,
          item_id: socialPublicationsTable.item_id,
          platform: socialPublicationsTable.platform,
          publication_type: socialPublicationsTable.publication_type,
          status: socialPublicationsTable.status,
          provider_post_id: socialPublicationsTable.provider_post_id,
          preview_text: socialPublicationsTable.preview_text,
          preview_hash: socialPublicationsTable.preview_hash,
          graphic_photo_url: socialPublicationsTable.graphic_photo_url,
        })
        .from(socialPublicationsTable)
        .where(eq(socialPublicationsTable.id, id))
        .limit(1);
      return rows[0] ?? null;
    } catch (error) {
      console.error('Failed to read social publication preview metadata:', error);
      return null;
    }
  }

  public async getLiveSocialPublicationsForItem(itemId: string, publicationType = 'found_notice'): Promise<Array<{ id: string; platform: string; provider_post_id: string; status: string }>> {
    try {
      return await drizzleDb
        .select({
          id: socialPublicationsTable.id,
          platform: socialPublicationsTable.platform,
          provider_post_id: socialPublicationsTable.provider_post_id,
          status: socialPublicationsTable.status,
        })
        .from(socialPublicationsTable)
        .where(and(
          eq(socialPublicationsTable.item_id, itemId),
          eq(socialPublicationsTable.publication_type, publicationType),
          inArray(socialPublicationsTable.status, ['published', 'edited', 'edit_unknown']),
          isNotNull(socialPublicationsTable.provider_post_id),
        ));
    } catch (error) {
      console.error('Failed to read live social publications for item takedown:', error);
      return [];
    }
  }

  public async recordSocialPublicationEdit(id: string, text: string, hash: string, status: 'edited' | 'edit_unknown'): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(socialPublicationsTable)
        .set({
          status,
          preview_text: text,
          preview_hash: hash,
          last_error: status === 'edit_unknown' ? 'Provider edit outcome could not be confirmed; reconcile the live post.' : null,
          completed_at: new Date(),
          next_attempt_at: null,
        })
        .where(and(eq(socialPublicationsTable.id, id), inArray(socialPublicationsTable.status, ['published', 'edited', 'edit_unknown'])))
        .returning({ id: socialPublicationsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error('Failed to record social publication edit:', error);
      return false;
    }
  }

  public async recordSocialPublicationTakedown(id: string, status: 'taken_down' | 'takedown_unknown'): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(socialPublicationsTable)
        .set({
          status,
          last_error: status === 'takedown_unknown' ? 'Provider takedown outcome could not be confirmed; reconcile the live post.' : null,
          completed_at: new Date(),
          next_attempt_at: null,
        })
        .where(and(eq(socialPublicationsTable.id, id), inArray(socialPublicationsTable.status, ['published', 'edited'])))
        .returning({ id: socialPublicationsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error('Failed to record social publication takedown:', error);
      return false;
    }
  }


  /**
   * Records an Admin's manual reconciliation of an uncertain provider action.
   * This is an internal state transition only: it NEVER calls a social provider.
   * The row is locked and the update is compare-and-swap guarded by its uncertain
   * status, so a stale Admin view cannot overwrite a newer moderation decision.
   */
  public async reconcileSocialPublication(
    id: string,
    outcome: 'edit_applied' | 'edit_not_applied' | 'takedown_removed' | 'takedown_still_live',
    liveText: string | null,
    liveTextHash: string | null,
    verificationBasis: string,
    adminUser: string,
  ): Promise<'reconciled' | 'not_found' | 'wrong_state'> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(socialPublicationsTable)
          .where(eq(socialPublicationsTable.id, id)).for('update');
        const publication = rows[0];
        if (!publication) return 'not_found';

        const isEditUnknown = publication.status === 'edit_unknown';
        const isTakedownUnknown = publication.status === 'takedown_unknown';
        if (!isEditUnknown && !isTakedownUnknown) return 'wrong_state';
        if (isEditUnknown && !['edit_applied', 'edit_not_applied'].includes(outcome)) return 'wrong_state';
        if (isTakedownUnknown && !['takedown_removed', 'takedown_still_live'].includes(outcome)) return 'wrong_state';
        if ((outcome === 'edit_applied' || outcome === 'edit_not_applied') &&
          (!liveText || !liveText.trim() || !liveTextHash)) return 'wrong_state';

        const nextStatus = outcome === 'edit_applied'
          ? 'edited'
          : outcome === 'edit_not_applied' || outcome === 'takedown_still_live'
            ? 'published'
            : 'taken_down';
        const patch: any = {
          status: nextStatus,
          last_error: null,
          completed_at: new Date(),
          next_attempt_at: null,
        };
        if (liveText !== null && liveTextHash !== null) {
          patch.preview_text = liveText;
          patch.preview_hash = liveTextHash;
        }
        const updated = await tx.update(socialPublicationsTable).set(patch)
          .where(and(eq(socialPublicationsTable.id, id), eq(socialPublicationsTable.status, publication.status)))
          .returning({ id: socialPublicationsTable.id });
        if (updated.length === 0) return 'wrong_state';

        await this.logAuditInTx(
          tx,
          adminUser,
          'SOCIAL_PUBLICATION_RECONCILED',
          `Admin reconciled ${publication.platform} publication ${id}: ${outcome}. External verification basis: ${verificationBasis.trim()}.`,
        );
        return 'reconciled';
      });
    } catch (error) {
      console.error('Failed to reconcile social publication:', error);
      throw new Error('Failed to reconcile social publication.', { cause: error });
    }
  }

  /**
   * Read-only, bounded operational view for the Admin social-publication monitor.
   * Provider error text and provider post IDs are deliberately omitted: error
   * bodies can echo credential-bearing request URLs and provider IDs are not
   * needed to decide whether an operator should reconcile a row.
   */
  public async getRecentSocialPublications(opts: {
    limit?: number;
    offset?: number;
    search?: string | null;
    platform?: string | null;
    status?: string | null;
  } = {}): Promise<{ publications: Array<{
    id: string;
    item_id: string;
    platform: string;
    publication_type: string;
    status: string;
    attempt_count: number;
    next_attempt_at: string | null;
    created_at: string | null;
    completed_at: string | null;
    has_error: boolean;
    approved: boolean;
    preview_text: string | null;
  }>; hasMore: boolean }> {
    try {
      const boundedLimit = Math.max(1, Math.min(100, Math.trunc(Number(opts.limit) || 50)));
      const offset = Math.max(0, Math.trunc(Number(opts.offset) || 0));
      const conditions: any[] = [];
      if (opts.platform) conditions.push(eq(socialPublicationsTable.platform, opts.platform));
      if (opts.status) conditions.push(eq(socialPublicationsTable.status, opts.status));
      const search = typeof opts.search === 'string' ? opts.search.trim() : '';
      if (search) conditions.push(ilike(socialPublicationsTable.item_id, '%' + search + '%'));
      const where = conditions.length === 0 ? undefined : conditions.length === 1 ? conditions[0] : and(...conditions);
      const rows = await drizzleDb
        .select()
        .from(socialPublicationsTable)
        .where(where)
        .orderBy(desc(socialPublicationsTable.created_at), desc(socialPublicationsTable.id))
        .limit(offset + boundedLimit + 1);
      const page = rows.slice(offset, offset + boundedLimit);
      const hasMore = rows.length > offset + boundedLimit;
      const iso = (value: any): string | null => {
        if (!value) return null;
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date.toISOString();
      };
      return {
        publications: page.map((row) => ({
          id: row.id,
          item_id: row.item_id,
          platform: row.platform,
          publication_type: row.publication_type,
          status: row.status,
          attempt_count: row.attempt_count ?? 1,
          next_attempt_at: iso(row.next_attempt_at),
          created_at: iso(row.created_at),
          completed_at: iso(row.completed_at),
          has_error: Boolean(row.last_error),
          approved: Boolean(row.approved_at),
          preview_text: row.preview_text ?? null,
        })),
        hasMore,
      };
    } catch (error) {
      console.error('Failed to list recent social publications:', error);
      throw new Error('Failed to list recent social publications.');
    }
  }

  public async getSocialPublicationsDueForRetry(): Promise<Array<{ id: string; item_id: string; platform: string; publication_type: string; attempt_count: number; graphic_photo_url: string | null }>> {
    try {
      const rows = await drizzleDb
        .select()
        .from(socialPublicationsTable)
        .where(and(
          eq(socialPublicationsTable.status, 'retryable_failure'),
          eq(socialPublicationsTable.platform, 'facebook'),
          isNotNull(socialPublicationsTable.approved_at),
          isNotNull(socialPublicationsTable.preview_text),
          isNotNull(socialPublicationsTable.preview_sensitive),
          isNotNull(socialPublicationsTable.preview_image_mode),
          isNotNull(socialPublicationsTable.graphic_photo_url),
          lte(socialPublicationsTable.next_attempt_at, new Date())
        ));
      return rows.map(r => ({
        id: r.id,
        item_id: r.item_id,
        platform: r.platform,
        publication_type: r.publication_type,
        attempt_count: r.attempt_count ?? 1,
        graphic_photo_url: r.graphic_photo_url ?? null,
      }));
    } catch (error) {
      console.error("Failed to query social publications due for retry:", error);
      return [];
    }
  }

  /**
   * Atomically claims a due automatic retry. Only one application instance can
   * transition a due retryable_failure row to retrying; competing sweeps see no
   * returned row and must not call the provider.
   */
  public async claimSocialPublicationForRetry(id: string): Promise<{ item_id: string; platform: string; publication_type: string; attempt_count: number; preview_text: string; preview_sensitive: boolean; preview_image_mode: string; preview_photo_hash: string | null; graphic_photo_url: string } | null> {
    try {
      const rows = await drizzleDb
        .update(socialPublicationsTable)
        .set({ status: 'retrying', next_attempt_at: new Date() })
        .where(and(
          eq(socialPublicationsTable.id, id),
          eq(socialPublicationsTable.status, 'retryable_failure'),
          isNotNull(socialPublicationsTable.approved_at),
          isNotNull(socialPublicationsTable.preview_text),
          isNotNull(socialPublicationsTable.preview_sensitive),
          isNotNull(socialPublicationsTable.preview_image_mode),
          isNotNull(socialPublicationsTable.graphic_photo_url),
          lte(socialPublicationsTable.next_attempt_at, new Date())
        ))
        .returning();
      if (rows.length === 0) return null;
      return {
        item_id: rows[0].item_id,
        platform: rows[0].platform,
        publication_type: rows[0].publication_type,
        attempt_count: rows[0].attempt_count ?? 1,
        preview_text: rows[0].preview_text || '',
        preview_sensitive: Boolean(rows[0].preview_sensitive),
        preview_image_mode: rows[0].preview_image_mode || 'none',
        preview_photo_hash: rows[0].preview_photo_hash ?? null,
        graphic_photo_url: rows[0].graphic_photo_url || '',
      };
    } catch (error) {
      console.error('Failed to claim social publication for automatic retry:', error);
      return null;
    }
  }

  /**
   * A worker that disappears after claiming a retry cannot safely be retried:
   * the provider may have accepted the request before the process died. After
   * the lease expires, move the row to unknown for human reconciliation rather
   * than issuing a potentially duplicate post.
   */
  public async markStaleSocialPublicationAttemptsUnknown(staleBefore: Date): Promise<number> {
    try {
      const rows = await drizzleDb
        .update(socialPublicationsTable)
        .set({
          status: 'unknown',
          next_attempt_at: null,
          last_error: 'Retry worker lease expired; provider outcome requires manual reconciliation.',
        })
        .where(and(
          eq(socialPublicationsTable.status, 'retrying'),
          lte(socialPublicationsTable.next_attempt_at, staleBefore),
        ))
        .returning({ id: socialPublicationsTable.id });
      return rows.length;
    } catch (error) {
      console.error('Failed to reconcile stale social retry leases:', error);
      return 0;
    }
  }

  /**
   * Admin manual retry is a compare-and-swap, not a read-then-write. The row
   * moves to retrying before any provider request, so two administrators cannot
   * trigger duplicate concurrent sends. Unsupported types/platforms are
   * rejected by the WHERE allow-lists without mutating the row.
   */
  public async resetSocialPublicationForManualRetry(
    id: string,
    expectedPreviewHash: string,
    allowedPublicationTypes: string[] = ['found_notice'],
    allowedPlatforms: string[] = ['facebook'],
  ): Promise<{ item_id: string; platform: string; publication_type: string; preview_text: string; preview_sensitive: boolean; preview_image_mode: string; preview_photo_hash: string | null; graphic_photo_url: string } | null> {
    try {
      if (!allowedPublicationTypes.length || !allowedPlatforms.length || !/^[a-f0-9]{64}$/.test(expectedPreviewHash)) return null;
      const rows = await drizzleDb
        .update(socialPublicationsTable)
        .set({ status: 'retrying', next_attempt_at: new Date() })
        .where(and(
          eq(socialPublicationsTable.id, id),
          inArray(socialPublicationsTable.status, ['retryable_failure', 'unknown', 'permanent_failure']),
          isNotNull(socialPublicationsTable.approved_at),
          eq(socialPublicationsTable.preview_hash, expectedPreviewHash),
          isNotNull(socialPublicationsTable.preview_text),
          isNotNull(socialPublicationsTable.preview_sensitive),
          isNotNull(socialPublicationsTable.preview_image_mode),
          isNotNull(socialPublicationsTable.graphic_photo_url),
          inArray(socialPublicationsTable.publication_type, allowedPublicationTypes),
          inArray(socialPublicationsTable.platform, allowedPlatforms),
        ))
        .returning();
      if (rows.length === 0) return null;
      return {
        item_id: rows[0].item_id,
        platform: rows[0].platform,
        publication_type: rows[0].publication_type,
        preview_text: rows[0].preview_text || '',
        preview_sensitive: Boolean(rows[0].preview_sensitive),
        preview_image_mode: rows[0].preview_image_mode || 'none',
        preview_photo_hash: rows[0].preview_photo_hash ?? null,
        graphic_photo_url: rows[0].graphic_photo_url || '',
      };
    } catch (error) {
      console.error('Failed to claim social publication for manual retry:', error);
      return null;
    }
  }

  // --- CORE BUSINESS ESCROW LOGIC ---

  /**
   * Release Escrow: Triggered when both Owner collects the item from the Agent.
   * The finder/agent/platform split is NOT hardcoded here or anywhere in
   * this function — it comes entirely from the category's own
   * finder_share/agent_share/platform_share columns (or the claim's
   * locked_* snapshot of them, taken at claim-creation time so a later
   * category-pricing change never retroactively alters an in-flight
   * claim's split). There is no seeded/default category data in this
   * codebase — categories are created via the admin category management
   * routes, which enforce (via chk_fee_shares_sum) only that the three
   * shares sum to total_fee, not any particular percentage split. The
   * current documented standard is Finder 25% / Agent 35% / Platform 40%,
   * but that's a business convention admins are expected to follow when
   * creating categories, not something this function assumes or enforces.
   */
  // Atomically transitions a claim from 'escrow_held' to a transient
  // 'releasing' state, and only proceeds if THIS call is the one that
  // performed the transition. Using a WHERE-guarded UPDATE (rather than a
  // separate SELECT-then-UPDATE) closes a real race window: without this,
  // several concurrent /api/agents/confirm-handover requests for the same
  // claim could all read status='escrow_held' before any of them wrote back,
  // and all would then attempt to trigger a real M-Pesa payout — a double
  // (or N-times) disbursement of real money for a single handover.
  // Atomically transitions a claim from 'pending_payment' to 'escrow_held'.
  // Payment providers (IntaSend included) are free to redeliver the same
  // webhook event more than once — on their retry timeout, on a slow 2xx,
  // or just a duplicate send. Without this compare-and-swap, two overlapping
  // deliveries for the same claim can both read 'pending_payment' before
  // either write lands, and both run the full confirmation flow: a second
  // pickup code is generated (overwriting the first, so the owner's earlier
  // SMS code silently stops working) and duplicate emails/SMS go out. This
  // mirrors the attemptSettlementRelease() CAS pattern used for payout release.
  public async attemptClaimEscrowHold(
    claimId: string,
    paymentRef: string,
    options: { recoverExpiredClaim?: boolean } = {},
  ): Promise<boolean> {
    // Defence in depth (SC-2/§18): refuse to execute an edge that is not in the
    // canonical transition table. pending_payment -> escrow_held is the ONLY
    // legal entry into escrow_held, and this CAS is its only producer.
    if (!isAllowedClaimTransition('pending_payment', 'escrow_held')) {
      throw new Error('Illegal transition pending_payment -> escrow_held rejected by the claim transition table.');
    }
    // GATED EXCEPTION — the ONE edge out of a TERMINAL claim status.
    //
    // `options.recoverExpiredClaim` (default false) additionally admits
    // 'payment_window_expired' as a source state, so a verified, amount-reconciled
    // late payment can still be credited after the 60-second sweep has already
    // moved the claim. It must be set ONLY by the canonical payment-confirmation
    // path (server.ts processClaimPaymentConfirmed) and ONLY after
    // canRecoverExpiredClaimPayment() — config/claimStatuses.ts — has returned
    // true on freshly-read, provider-verified facts. This method does NOT
    // re-derive those facts: it is the last line, not the gate. The edge
    // 'payment_window_expired -> escrow_held' is deliberately ABSENT from
    // CLAIM_ALLOWED_TRANSITIONS, so transitionClaimStatus() and every other
    // generic caller still cannot reach it.
    //
    const recoverExpiredClaim = options.recoverExpiredClaim === true;
    const claimSourcePredicate = recoverExpiredClaim
      ? sql`${claimsTable.status} IN ('pending_payment', 'payment_window_expired')`
      : eq(claimsTable.status, 'pending_payment');

    // =====================================================================
    // THE CLAIM CAS AND THE PAYMENT-SESSION CAS ARE ONE TRANSACTION.
    // =====================================================================
    // Reaching 'escrow_held' is the SAME financial fact as the invoice-bound
    // payment session's single confirmation, so the two writes must commit or
    // roll back TOGETHER. Performed as two independent statements they were not
    // coherent: a failure/crash between them left a PAID claim
    // (status='escrow_held', paid_at set) whose session was never 'confirmed'
    // — a paid-without-confirmed-session state (the reverse of the older bug
    // where a 'confirmed' session was stranded against an unheld claim).
    //
    // The ordering is deliberate and unchanged: the CLAIM CAS runs FIRST, and
    // only a claim that actually moved proceeds to the session CAS. Both run in
    // ONE `drizzleDb.transaction`, and a session CAS that cannot be won THROWS,
    // so the claim CAS above rolls back with it — the two writes are now either
    // both committed or both discarded. The session is also validated BEFORE the
    // claim moves, so a session that is not confirmable refuses the hold outright
    // (no partial write to undo).
    try {
      return await drizzleDb.transaction(async (tx) => {
        // Serialize payment confirmation against Admin legal-hold writes by
        // locking the item row in this transaction. A hold committed before this
        // point prevents escrow confirmation; if payment wins the lock first, the
        // subsequent hold still blocks handover and payout authorization.
        const claimItemRows = await tx
          .select({ item_id: claimsTable.item_id })
          .from(claimsTable)
          .where(eq(claimsTable.id, claimId))
          .for('update');
        const guardedItemId = claimItemRows[0]?.item_id;
        if (!guardedItemId) return false;
        const guardedItemRows = await tx
          .select({ status: itemsTable.status })
          .from(itemsTable)
          .where(eq(itemsTable.id, guardedItemId))
          .for('update');
        const guardedItemStatus = guardedItemRows[0]?.status;
        if (!guardedItemStatus || guardedItemStatus === 'legal_hold' || guardedItemStatus === 'suspected_stolen') {
          console.warn(`[ESCROW ATOMIC] Refusing escrow hold for claim ${claimId}: item is unavailable or under legal review.`);
          return false;
        }

        // (1) Resolve the invoice-bound session FOR THIS CLAIM, if any. The
        //     provider invoice is the binding key (paymentRef === invoiceId). A
        //     'confirmed' session is an already-consumed confirmation (idempotent
        //     replay); a 'pending'/'expired' session is confirmable now; any other
        //     state cannot be confirmed and must refuse the hold.
        let sessionIdToConfirm: string | null = null;
        if (paymentRef) {
          const sessionRows = await tx
            .select()
            .from(paymentSessionsTable)
            .where(eq(paymentSessionsTable.provider_invoice_id, paymentRef));
          const boundSession = sessionRows.find((s: any) => s.claim_id === claimId);
          if (sessionRows.length > 0 && !boundSession) {
            // The invoice is real but belongs to a DIFFERENT claim. Refuse so a
            // cross-claim invoice can never cause THIS claim to be held — defence
            // in depth over the canonical path's own cross-claim guard.
            console.error(`[ESCROW ATOMIC] Refusing escrow hold for claim ${claimId}: invoice ${paymentRef} is bound to another claim.`);
            return false;
          }
          if (boundSession) {
            const sessionStatus = String(boundSession.status);
            if (sessionStatus === 'confirmed') {
              sessionIdToConfirm = null;
            } else if (sessionStatus === 'pending' || sessionStatus === 'expired') {
              sessionIdToConfirm = boundSession.id;
            } else {
              // 'created'/'payment_initiated'/'failed'/'cancelled': holding the
              // claim now would strand payment truth against an unconfirmable
              // session. Refuse BEFORE writing anything.
              console.error(`[ESCROW ATOMIC] Refusing escrow hold for claim ${claimId}: bound session ${boundSession.id} is in non-confirmable state '${sessionStatus}'.`);
              return false;
            }
          }
        }

        // (2) CLAIM CAS — the authoritative payment confirmation (SC-4/SC-6) and
        //     the 'escrow_held' status in ONE statement. It only matches a claim
        //     still in 'pending_payment' (or, for the gated late-payment recovery,
        //     the swept 'payment_window_expired'), so a duplicate webhook, a wrong
        //     claim/invoice, a failed or abandoned STK attempt can never reach it.
        //     `payment_reference` is the provider reference only — never proof of
        //     payment.
        const rows = await tx
          .update(claimsTable)
          .set({
            status: 'escrow_held',
            paid_at: new Date(),
            payment_reference: paymentRef || null,
            updated_at: new Date(),
          })
          .where(and(eq(claimsTable.id, claimId), claimSourcePredicate))
          .returning();
        if (rows.length === 0) return false;

        // (3) SESSION CAS — the session's single confirmation, in the SAME
        //     transaction. If it cannot be won (a concurrent writer moved the
        //     session between the read above and here), THROW: that rolls back the
        //     claim CAS too, so we NEVER commit a paid claim whose session
        //     confirmation did not persist.
        if (sessionIdToConfirm) {
          const confirmedRows = await tx
            .update(paymentSessionsTable)
            .set({ status: 'confirmed', confirmed_at: new Date() })
            .where(and(
              eq(paymentSessionsTable.id, sessionIdToConfirm),
              sql`${paymentSessionsTable.status} IN ('pending', 'expired')`,
            ))
            .returning();
          if (confirmedRows.length === 0) {
            throw new Error(`Payment session ${sessionIdToConfirm} could not be confirmed atomically for claim ${claimId}. Rolling back the escrow hold.`);
          }
        }

        // (4) RECEIPT LEDGER ROW — resolved for THIS attempt, and ONLY here.
        //
        // D-2A. A `payment_received` row is booked 'pending' by the collection
        // attempt that caused it (services/payments.ts) the moment the provider
        // ACCEPTS the STK request — i.e. the prompt was sent and nothing had been
        // collected. The row carries that attempt's provider reference
        // (`provider_transaction_id` = the provider invoice id, the same key the
        // session above was resolved by). This statement, in the SAME transaction
        // as the claim CAS and the session CAS, is the ONLY writer that promotes
        // such a row to 'completed' — and it can only ever match the row whose
        // reference equals the invoice that has just been authoritatively
        // confirmed for THIS claim, plus a `status = 'pending'` predicate that
        // makes a repeat a no-op.
        //
        // Consequences, deliberately:
        //   * An ABANDONED, expired or superseded attempt keeps its own pending
        //     row forever: it is not collected revenue and must not be reported as
        //     such, but a customer who simply never approved the prompt is also
        //     not proof of failure (the provider could have collected it), so the
        //     row is left UNRESOLVED rather than written to 'failed'.
        //   * A claim reaching settlement can no longer promote anything here —
        //     finalizeSettlement's sweep is scoped to the settlement row types.
        //   * A confirmed collection with no attempt row to resolve (a row booked
        //     before this correlation existed, or a caller that booked none) adds
        //     nothing: the missing receipt row is visible as an absence, which
        //     understates rather than overstates, and is reconcilable — the
        //     opposite failure is not. Nothing is ever fabricated here.
        if (paymentRef) {
          await tx
            .update(ledgerTable)
            .set({ status: 'completed' })
            .where(and(
              eq(ledgerTable.claim_id, claimId),
              eq(ledgerTable.type, 'payment_received'),
              eq(ledgerTable.provider_transaction_id, paymentRef),
              eq(ledgerTable.status, 'pending'),
            ));
        }
        return true;
      });
    } catch (error) {
      console.error("Failed to atomically hold claim in escrow:", error);
      return false;
    }
  }

  // Resolves the actual finder/agent/platform amounts to pay for a claim's
  // item, preferring the fee-engine amounts locked in at report time (so a
  // category edited after the item was reported never changes what's owed)
  // and falling back to the category's current flat shares only for items
  // reported before this locking existed.
  private resolvePayoutSplit(item: { locked_finder_share: string | number | null; locked_agent_share: string | number | null; locked_platform_share: string | number | null }, category: { finder_share: string | number; agent_share: string | number; platform_share: string | number }) {
    let finderShare = parseFloat(String(category.finder_share));
    let agentShare = parseFloat(String(category.agent_share));
    let platformShare = parseFloat(String(category.platform_share));

    if (
      item.locked_finder_share !== undefined && item.locked_finder_share !== null &&
      item.locked_agent_share !== undefined && item.locked_agent_share !== null &&
      item.locked_platform_share !== undefined && item.locked_platform_share !== null
    ) {
      const lockedFinder = typeof item.locked_finder_share === 'string' ? parseFloat(item.locked_finder_share) : item.locked_finder_share;
      const lockedAgent = typeof item.locked_agent_share === 'string' ? parseFloat(item.locked_agent_share) : item.locked_agent_share;
      const lockedPlatform = typeof item.locked_platform_share === 'string' ? parseFloat(item.locked_platform_share) : item.locked_platform_share;

      if (!isNaN(lockedFinder) && !isNaN(lockedAgent) && !isNaN(lockedPlatform) && lockedFinder >= 0 && lockedAgent >= 0 && lockedPlatform >= 0) {
        finderShare = lockedFinder;
        agentShare = lockedAgent;
        platformShare = lockedPlatform;
      }
    }
    return { finderShare, agentShare, platformShare };
  }

  /**
   * STAGE 1 of settlement: called right after the agent verifies the pickup
   * code and handover photo. The item has physically left custody at this
   * point, so its status becomes 'claimed' immediately — that's a real-world
   * fact and shouldn't wait on anything financial. The money itself does
   * NOT move yet: three ledger rows are booked with status 'pending' (the
   * split the claim will eventually pay out), and settle_at is set to
   * now + disputeWindowMs. Nothing disburses via M-Pesa until the settlement
   * sweep (or an admin override) calls attemptSettlementRelease once that
   * window has passed and no dispute has frozen the claim in the meantime.
   */
  public async enterPendingSettlement(
    claimId: string,
    disputeWindowMs: number
  ): Promise<{
    success: boolean;
    message: string;
    settleAt?: Date;
    /**
     * Machine-readable refusal reason, present on every non-success return.
     * Additive only: `message` remains the human-facing text the HTTP layer
     * forwards, so no existing caller or assertion changes shape.
     */
    code?:
      | 'claim_not_found'
      | 'claim_not_escrow_held'
      | 'item_not_found'
      | 'item_not_in_custody'
      | 'claim_already_handed_over'
      | 'category_not_found'
      | 'agent_not_found'
      | 'settlement_race_lost'
      | 'error';
  }> {
    this.assertClaimTransitionAllowed('escrow_held', 'pending_settlement');
    try {
      return await drizzleDb.transaction(async (tx) => {
        const claimRows = await tx.select().from(claimsTable).where(eq(claimsTable.id, claimId));
        if (claimRows.length === 0) return { success: false, code: "claim_not_found" as const, message: "Claim not found." };
        const claim = claimRows[0];
        if (claim.status !== "escrow_held") {
          return {
            success: false,
            code: "claim_not_escrow_held" as const,
            message: `Cannot enter settlement. Claim is in status: ${claim.status}`,
          };
        }

        const itemRows = await tx.select().from(itemsTable).where(eq(itemsTable.id, claim.item_id || ""));
        if (itemRows.length === 0) return { success: false, code: "item_not_found" as const, message: "Item not found." };
        const item = itemRows[0];

        // =================================================================
        // HUB CUSTODY AT THE MOMENT OF HANDOVER (read fail-fast)
        // =================================================================
        // A handover is only meaningful while the item is PHYSICALLY in this
        // hub's custody, and `items.status` is the one column that records
        // that fact. Without this requirement a claim that was already handed
        // over, and then re-promoted to 'escrow_held' by resolveDispute()
        // (which decides on paid_at / the SC-3 snapshot only), could be handed
        // over a SECOND time — booking a second set of finder/agent payout
        // rows against one physical handover.
        //
        // This read is a fail-fast with an operator-readable message, NOT the
        // guard: the authoritative check is the conditional UPDATE further
        // down, which cannot be bypassed by two concurrent callers (see the
        // SEC-2B-01 comment). A legitimate first handover always finds
        // 'at_agent': drop-off sets it, payment confirmation re-asserts it, and
        // only this function moves it to 'claimed'.
        if (item.status !== "at_agent") {
          return {
            success: false,
            code: "item_not_in_custody" as const,
            message: `Cannot confirm handover. The item is not in the hub's custody. Current item status: ${item.status}.`,
          };
        }

        // Historical rows may have a reported category and an Agent-corrected
        // category but no immutable fee snapshot. Preserve their established
        // financial fallback on category_id. New reports intentionally keep
        // category_id NULL until Agent verification, so they resolve through
        // verified_category_id after the Agent has locked the approved price.
        const settlementCategoryId = item.category_id || item.verified_category_id;
        const categoryRows = await tx.select().from(categoriesTable).where(eq(categoriesTable.id, settlementCategoryId || ""));
        if (categoryRows.length === 0) return { success: false, code: "category_not_found" as const, message: "Category not found." };
        const category = categoryRows[0];

        const agentRows = await tx.select().from(agentsTable).where(eq(agentsTable.id, item.assigned_agent_id || ""));
        if (agentRows.length === 0) return { success: false, code: "agent_not_found" as const, message: "Agent not found." };
        const agent = agentRows[0];

        const settleAt = new Date(Date.now() + disputeWindowMs);

        // =================================================================
        // ONE HANDOVER PER CLAIM — the settlement legs are booked ONCE, EVER
        // =================================================================
        // The claim-status CAS below guards ONE occupancy of 'escrow_held'. It
        // cannot see that this claim already completed a handover earlier: a
        // claim may legitimately leave and re-enter 'escrow_held' (a resolved
        // dispute, an admin hold/clear-hold pair), and the CAS then happily
        // authorizes a second occupancy. That is what let one physical
        // handover book six ledger rows instead of three.
        //
        // These three types are written exactly once, in this transaction, for
        // any claim that is ever handed over. Their presence therefore means
        // "this claim has already booked its settlement" and a second booking
        // is refused here — before the CAS and before any ledger insert.
        //
        // A READ is sufficient for this particular guard: the rows it looks for
        // can only exist in a PREVIOUS, committed occupancy, because every
        // path that creates them runs after winning the claim CAS below (so no
        // concurrent caller of this function can be mid-booking while another
        // is reading). The CAS remains the concurrency guard.
        //
        // Deliberately NOT a database uniqueness constraint: adding one needs a
        // data audit of existing rows and a migration, which is out of scope
        // for this remediation (see the audit's Fix D).
        const existingSettlementLegs = await tx
          .select()
          .from(ledgerTable)
          .where(and(
            eq(ledgerTable.claim_id, claimId),
            inArray(ledgerTable.type, ["finder_payout", "agent_payout", "platform_fee"]),
          ));
        if (existingSettlementLegs.length > 0) {
          return {
            success: false,
            code: "claim_already_handed_over" as const,
            message:
              "This claim has already been through a handover. Its settlement has been booked and cannot be booked a second time.",
          };
        }

        // -----------------------------------------------------------------
        // SEC-2B-01 — THE WRITE-TIME COMPARE-AND-SWAP (the real guard)
        // -----------------------------------------------------------------
        // The `claim.status !== "escrow_held"` check above is a READ, not a
        // guard: under PostgreSQL's default READ COMMITTED isolation two
        // concurrent POST /api/agents/confirm-handover requests can BOTH read
        // 'escrow_held' before either writes. The previous statement
        //   .where(eq(claimsTable.id, claimId))
        // had no status predicate, so the second transaction's UPDATE still
        // matched after the first committed (id is unchanged) and both callers
        // went on to book the three payout ledger rows and an audit entry —
        // leaving duplicate finder_payout/agent_payout/platform_fee rows whose
        // permanently-'pending' duplicates then made finalizeSettlement()
        // refuse forever, stranding the claim in 'releasing' with the payout
        // already disbursed.
        //
        // The conditional UPDATE is the atomic guard: only a row still in
        // 'escrow_held' can be claimed, and .returning() tells THIS caller
        // whether it was the one that won. Zero rows means another writer
        // moved the claim first, so this caller must return without booking
        // ANYTHING. This mirrors the established CAS shape used by
        // attemptClaimEscrowHold / attemptSettlementRelease /
        // finalizeClaimRefund / expirePendingPaymentClaim elsewhere in this
        // file. No new ledger constraint is added as a substitute.
        const wonSettlementSlot = await tx
          .update(claimsTable)
          .set({ status: "pending_settlement", settle_at: settleAt, updated_at: new Date() })
          .where(and(eq(claimsTable.id, claimId), eq(claimsTable.status, "escrow_held")))
          .returning({ id: claimsTable.id });

        if (wonSettlementSlot.length === 0) {
          // Lost the compare-and-swap: no ledger row and no audit entry is
          // written by this caller. Deliberately worded differently from the
          // read-based guard above so the two failure paths stay
          // distinguishable in tests and in logs.
          return {
            success: false,
            code: "settlement_race_lost" as const,
            message: "Cannot enter settlement. Claim is no longer in status: escrow_held.",
          };
        }

        // -----------------------------------------------------------------
        // CUSTODY COMPARE-AND-SWAP — the authoritative handover guard
        // -----------------------------------------------------------------
        // The read at the top of this function is fail-fast only. This
        // conditional UPDATE is the guard: the item only becomes 'claimed' if
        // it is STILL 'at_agent' at write time, and only the caller that
        // actually moved the row (non-empty .returning()) may book anything.
        //
        // It sits AFTER the claim CAS on purpose — the established lock order
        // in this file is claims → items (finalizeClaimRefund does the same),
        // and reversing it here would introduce a deadlock window between a
        // handover and a refund finalisation on the same claim.
        //
        // Because that order means the claim has already been moved when this
        // runs, a zero-row result must UNDO it: nothing may be booked for an
        // item the hub does not physically hold. The undo is written explicitly
        // rather than left to a thrown rollback because (a) it restores the
        // exact prior row state — 'escrow_held' with its previous settle_at and
        // updated_at — and (b) the in-memory test double does not implement
        // BEGIN/ROLLBACK, so a rollback-only design would leave the claim
        // moved in tests while behaving correctly in PostgreSQL.
        const claimedCustody = await tx
          .update(itemsTable)
          .set({ status: "claimed" })
          .where(and(eq(itemsTable.id, item.id), eq(itemsTable.status, "at_agent")))
          .returning({ id: itemsTable.id });

        if (claimedCustody.length === 0) {
          await tx
            .update(claimsTable)
            .set({ status: "escrow_held", settle_at: claim.settle_at, updated_at: claim.updated_at })
            .where(eq(claimsTable.id, claimId));
          return {
            success: false,
            code: "item_not_in_custody" as const,
            message:
              "Cannot confirm handover. The item is no longer in the hub's custody, so the handover was not completed.",
          };
        }

        const { finderShare, agentShare, platformShare } = this.resolvePayoutSplit(item, category);

        await tx.insert(ledgerTable).values({
          id: "TXN-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          claim_id: claimId,
          item_id: item.id,
          type: "finder_payout",
          amount: String(finderShare),
          phone_or_till: item.finder_phone,
          status: "pending",
          // E3A — this row has been booked and NOTHING has been sent to a
          // provider yet. Recording that fact explicitly (rather than leaving
          // the column NULL) is what lets the settlement executor distinguish a
          // brand-new payable row from a historical row whose submission
          // history is unknown. See src/config/payoutOutcomes.ts.
          payout_outcome: "not_submitted",
        });
        await tx.insert(ledgerTable).values({
          id: "TXN-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          claim_id: claimId,
          item_id: item.id,
          type: "agent_payout",
          agent_recipient_id: agent.id,
          amount: String(agentShare),
          phone_or_till: agent.mpesa_till_or_paybill,
          status: "pending",
          payout_outcome: "not_submitted",
        });
        await tx.insert(ledgerTable).values({
          id: "TXN-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          claim_id: claimId,
          item_id: item.id,
          type: "platform_fee",
          amount: String(platformShare),
          phone_or_till: "Return4me Platform Paybill",
          status: "pending",
        });

        await tx.insert(auditLogTable).values({
          id: "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          admin_user: "SYSTEM",
          action: "ENTER_PENDING_SETTLEMENT",
          details: `Claim ${claimId}: handover confirmed, item marked claimed, payout booked as pending. Settles at ${settleAt.toISOString()} unless disputed or admin-frozen before then.`,
        });

        return { success: true, message: "Handover confirmed. Payout is booked and will settle after the dispute window.", settleAt };
      });
    } catch (error) {
      console.error("Enter pending settlement failed:", error);
      return {
        success: false,
        code: "error" as const,
        message: `Failed to enter pending settlement: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Returns claims whose dispute window has elapsed and are still sitting in
   * 'pending_settlement' (i.e. nobody disputed or froze them in the
   * meantime) — the settlement sweep's work queue.
   */
  public async getClaimsDueForSettlement(): Promise<Claim[]> {
    try {
      const rows = await drizzleDb.select().from(claimsTable).where(eq(claimsTable.status, "pending_settlement"));
      const now = Date.now();
      const due = rows.filter(r => r.settle_at && new Date(r.settle_at).getTime() <= now);
      return due.map(parseClaim);
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query claims due for settlement.", { cause: error });
    }
  }

  /**
   * STAGE 2 of settlement, part A: atomically claims the exclusive right to
   * actually disburse a claim's payout.
   *
   * D-2B-B-E — THE STATUS, THE DURABLE APPROVAL AND THE DEADLINE ARE DECIDED BY
   * ONE CONDITIONAL UPDATE, AND ADMINISTRATOR APPROVAL IS UNCONDITIONAL.
   *
   * There is deliberately no `force` parameter any more. The previous
   * `force: boolean` let a caller (the legacy POST .../release-settlement route)
   * skip the settle_at deadline — and would also have released a claim whose
   * settle_at had never been set at all — so "no money moves outside the review
   * window" was bypassable from the HTTP surface. Removing the parameter
   * removes that bypass by construction; removing it rather than defaulting it
   * means a stale two-argument call is a COMPILE error instead of a silent
   * behaviour change.
   *
   * The WHERE clause is the single source of truth, evaluated by the database at
   * write time (not read-then-write by a caller):
   *   * the claim exists and is still 'pending_settlement' — so a disputed,
   *     frozen, already-released or never-handed-over claim can never be moved;
   *   * `settlement_approved_at IS NOT NULL` — a durable, human, queryable
   *     approval is on file. It is never inferred from a timer, a UI action or a
   *     caller's judgement;
   *   * `settle_at` IS set AND has elapsed — the review window has genuinely
   *     closed as of THIS write, so a claim that enters the window's edge
   *     between a caller's read and this update still cannot be released.
   * Because it is a single statement, two concurrent initiations cannot both
   * win, and an unapproved claim can never be released by any caller.
   *
   * Returns true ONLY if this call performed the transition.
   */
  public async attemptSettlementRelease(claimId: string): Promise<boolean> {
    this.assertClaimTransitionAllowed('pending_settlement', 'releasing');
    try {
      return await drizzleDb.transaction(async (tx) => {
        // Serialize the release lock against Admin legal/police-hold writes.
        // A claim may be approved and reach its review deadline while an item
        // is subsequently flagged. The release transition must therefore
        // re-read and lock the associated item at write time, not rely on the
        // earlier handover/payment checks.
        const claimRows = await tx
          .select({ item_id: claimsTable.item_id })
          .from(claimsTable)
          .where(eq(claimsTable.id, claimId))
          .for('update');
        const itemId = claimRows[0]?.item_id;
        if (!itemId) return false;

        const itemRows = await tx
          .select({ status: itemsTable.status })
          .from(itemsTable)
          .where(eq(itemsTable.id, itemId))
          .for('update');
        const itemStatus = itemRows[0]?.status;
        if (!itemStatus || itemStatus === 'legal_hold' || itemStatus === 'suspected_stolen') {
          console.warn(`[SETTLEMENT RELEASE] Refusing release lock for claim ${claimId}: item is unavailable or under legal review.`);
          return false;
        }

        const rows = await tx
          .update(claimsTable)
          .set({ status: "releasing", updated_at: new Date() })
          .where(and(
            eq(claimsTable.id, claimId),
            eq(claimsTable.status, "pending_settlement"),
            // isNotNull, not `ne(col, null)`: any comparison against NULL is
            // UNKNOWN in SQL and would match nothing (see approveSettlement).
            isNotNull(claimsTable.settlement_approved_at),
            isNotNull(claimsTable.settle_at),
            lte(claimsTable.settle_at, new Date())
          ))
          .returning({ id: claimsTable.id });
        return rows.length > 0;
      });
    } catch (error) {
      console.error("Failed to atomically claim settlement release lock:", error);
      return false;
    }
  }

  /** D-2B-B — record a durable, queryable, CAS-guarded administrator approval
   *  for a claim that is in the review window (pending_settlement with
   *  settle_at <= now). Approval never changes claim status and never touches
   *  the provider: it is purely the human sign-off that the payout may be
   *  *initiated* on a separate, explicitly-authorized action.
   *
   *  D-2B-B-E — THE WRITE IS THE DECISION. Every precondition lives in ONE
   *  conditional UPDATE's WHERE clause, so it is enforced by the database at
   *  write time rather than read-then-written by this method:
   *    * the claim exists;
   *    * it is still 'pending_settlement' (not disputed, released or frozen);
   *    * `settlement_approved_at IS NULL` — no approval on file yet. This is
   *      `isNull()`, which compiles to `IS NULL`. The previous
   *      `eq(claimsTable.settlement_approved_at, null)` compiled to `= NULL`,
   *      which is UNKNOWN in SQL and therefore matches NOTHING in Postgres:
   *      a second concurrent approver could not be stopped by the database at
   *      all, and the method then reported success unconditionally;
   *    * `settle_at` IS set AND has elapsed — the review window is checked as of
   *      the write, so a claim that leaves the window between the caller's read
   *      and this update cannot be approved.
   *
   *  `.returning()` is required: ok:true is returned ONLY when a row was
   *  genuinely updated, and the CLAIM_SETTLEMENT_APPROVED audit record (which
   *  carries the required reason) is written in the SAME transaction — so no
   *  false success response and no success audit row can ever exist for an
   *  approval that was not persisted. Two concurrent approvals therefore
   *  produce exactly one ok:true; the loser reports alreadyApproved.
   *
   *  The approval is written into the two nullable columns; reading them
   *  (e.g. getClaimsEligibleForSettlementReview) returns them exactly, so an
   *  admin can see who approved and when, without treating NULL as obsolete.
   */
  public async approveSettlement(
    claimId: string,
    adminUser: string,
    reason: string
  ): Promise<{
    ok: boolean;
    alreadyApproved: boolean;
    code:
      | 'approved'
      | 'already_approved'
      | 'claim_not_found'
      | 'not_pending_settlement'
      | 'no_review_window'
      | 'outside_review_window'
      | 'reason_required'
      | 'payout_ledger_unreadable'
      | 'error';
    claim: Claim | null;
  }> {
    // The reason is part of the durable record, not decoration: an approval with
    // no reason is not recorded at all rather than silently dropping it. The
    // route validates this too (400), so this is the defence-in-depth half.
    const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
    if (!trimmedReason) {
      return { ok: false, alreadyApproved: false, code: 'reason_required', claim: null };
    }
    const adminIdentifier = adminUser && adminUser !== 'admin' ? adminUser : 'admin';
    const automaticApproval = adminIdentifier === 'SYSTEM_AUTO_REVIEW_WINDOW';
    try {
      return await drizzleDb.transaction(async (tx) => {
        const approvedAt = new Date();
        const rows = await tx
          .update(claimsTable)
          .set({
            settlement_approved_at: approvedAt,
            settlement_approved_by: adminIdentifier,
          })
          .where(and(
            eq(claimsTable.id, claimId),
            eq(claimsTable.status, "pending_settlement"),
            isNull(claimsTable.settlement_approved_at),
            automaticApproval
              ? lte(claimsTable.settle_at, approvedAt)
              : isNotNull(claimsTable.settle_at)
          ))
          .returning();

        if (rows.length > 0) {
          // BATCH 3 — WHAT was approved is captured in the SAME transaction as
          // the approval itself: the payout total and the exact ledger rows the
          // approval covers. A later initiation compares against this snapshot,
          // so an amount or a row that changed after approval can never be paid
          // as if it had been approved.
          //
          // FAIL-CLOSED: if the payout rows cannot be read unambiguously (none,
          // duplicated ids, unreadable amounts), the snapshot cannot describe
          // what the approval authorized. The transaction is ABORTED (the throw
          // below rolls the approval CAS back), so no approval is recorded at all
          // — an approval that cannot say what it authorized is worse than none.
          const payoutRows = await tx
            .select()
            .from(ledgerTable)
            .where(and(
              eq(ledgerTable.claim_id, claimId),
              inArray(ledgerTable.type, ["finder_payout", "agent_payout"]),
            ));
          const authorization = buildSettlementAuthorizationSnapshot(
            payoutRows.map((row) => ({
              ledgerEntryId: row.id,
              recipientType: row.type === "agent_payout" ? ("agent" as const) : ("finder" as const),
              amount: row.amount,
            })),
          );
          if (!authorization.readable) {
            throw new SettlementAuthorizationSnapshotUnreadable(authorization.reason ?? 'unknown');
          }

          await tx
            .update(claimsTable)
            .set({
              // Canonical minor-unit total, written back as NUMERIC(10,2).
              settlement_authorized_total: ((authorization.totalMinorUnits ?? 0) / 100).toFixed(2),
              settlement_authorized_ledger_ids: authorization.serializedLedgerIds,
            })
            .where(eq(claimsTable.id, claimId));

          const refreshed = await tx.select().from(claimsTable).where(eq(claimsTable.id, claimId));

          await this.logAuditInTx(
            tx,
            adminIdentifier,
            automaticApproval ? "CLAIM_SETTLEMENT_AUTO_APPROVED" : "CLAIM_SETTLEMENT_APPROVED",
            automaticApproval
              ? `System automatically approved settlement for claim ${claimId} after the configured handover review window elapsed. Reason: ${trimmedReason} Approved payout total KES ${((authorization.totalMinorUnits ?? 0) / 100).toFixed(2)} across rows [${authorization.ledgerIds.join(', ')}].`
              : `Admin ${adminIdentifier} approved settlement for claim ${claimId}. Reason: ${trimmedReason} Approved payout total KES ${((authorization.totalMinorUnits ?? 0) / 100).toFixed(2)} across rows [${authorization.ledgerIds.join(', ')}].`
          );
          return {
            ok: true,
            alreadyApproved: false,
            code: 'approved' as const,
            claim: parseClaim(refreshed[0] ?? rows[0]),
          };
        }

        // Zero rows were affected: NO approval was written, so report why using
        // a read only. There is no write on this path, so nothing can be
        // half-recorded and no success audit row can exist for it.
        const claimRows = await tx.select().from(claimsTable).where(eq(claimsTable.id, claimId));
        if (claimRows.length === 0) {
          return { ok: false, alreadyApproved: false, code: 'claim_not_found' as const, claim: null };
        }
        const claim = claimRows[0];
        const alreadyApproved = claim.settlement_approved_at != null;
        const code = claim.status !== "pending_settlement"
          ? ('not_pending_settlement' as const)
          : alreadyApproved
            ? ('already_approved' as const)
            : (!claim.settle_at
              ? ('no_review_window' as const)
              : new Date(claim.settle_at).getTime() > Date.now()
                ? ('outside_review_window' as const)
                : ('error' as const));
        return { ok: false, alreadyApproved, code, claim: parseClaim(claim) };
      });
    } catch (error) {
      if (error instanceof SettlementAuthorizationSnapshotUnreadable) {
        // The approval CAS was rolled back with this throw, so nothing was
        // recorded — no timestamp, no approver, no audit row.
        console.error("Settlement approval refused: payout snapshot unreadable:", error.reason);
        return { ok: false, alreadyApproved: false, code: 'payout_ledger_unreadable', claim: null };
      }
      console.error("Failed to record settlement approval:", error);
      return { ok: false, alreadyApproved: false, code: 'error', claim: null };
    }
  }

  /**
   * D-2B-B — the review window that the manual initiation action is scoped to.
   * Returns every claim that is still pending human approval and still inside
   * its settle_at review window (pending_settlement, settle_at set and already
   * elapsed, no approval on file). Approval is per-claim and does NOT change
   * claim status; it is a separate, queryable fact stored in
   * `settlement_approved_at`/`settlement_approved_by`.
   *
   * D-2B-B-E — the NULL test is `isNull()`. It used to be
   * `eq(claimsTable.settlement_approved_at, null)`, which compiles to `= NULL`:
   * UNKNOWN in SQL, so this queue returned NO rows in PostgreSQL at all (a
   * silently empty review queue) — and, because the in-memory test double
   * coerced both sides with String(), the same predicate matched NULL rows there
   * and looked correct. isNull() is the only correct predicate for both.
   *
   * There is no `recoverSettlementState` and no timer-driven recovery here: the
   * settlement sweep (releaseDueSettlements in src/server.ts) submits no payout
   * and writes no claim state at all — it reports the review-queue counts and
   * flags claims stuck in 'releasing' for manual reconciliation. Nothing about
   * a payout is ever decided by a clock; only attemptSettlementRelease(), which
   * requires a durable approval, moves a claim out of this queue.
   */
  public async getClaimsEligibleForSettlementReview(): Promise<Claim[]> {
    try {
      const rows = await drizzleDb.select().from(claimsTable).where(
        and(
          isNull(claimsTable.settlement_approved_at),
          eq(claimsTable.status, "pending_settlement"),
          isNotNull(claimsTable.settle_at)
        )
      );
      return rows.map(parseClaim);
    } catch (error) {
      console.error("Failed to query settlement review queue:", error);
      return [];
    }
  }

  // Rolls a claim back from 'releasing' to 'pending_settlement' if the real
  // M-Pesa disbursement attempt failed, so a later, explicitly-approved
  // administrator initiation can safely try again with the same booked
  // pending ledger rows. (The settlement sweep no longer pays anything, so
  // there is no timer-driven retry: retry is an operator decision.)
  public async revertSettlementRelease(claimId: string): Promise<void> {
    this.assertClaimTransitionAllowed('releasing', 'pending_settlement');
    try {
      await drizzleDb
        .update(claimsTable)
        .set({ status: "pending_settlement", updated_at: new Date() })
        .where(and(eq(claimsTable.id, claimId), eq(claimsTable.status, "releasing")));
    } catch (error) {
      console.error("Failed to revert settlement release lock:", error);
    }
  }

  /**
   * STAGE 2 of settlement, part B: called only after the real M-Pesa payout
   * has actually succeeded. Flips the claim to 'released' and marks its
   * three pending ledger rows 'completed' — it does not insert new ledger
   * rows, since those were already booked back in enterPendingSettlement.
   */
  public async finalizeSettlement(claimId: string): Promise<{ success: boolean; message: string }> {
    this.assertClaimTransitionAllowed('releasing', 'released');
    try {
      return await drizzleDb.transaction(async (tx) => {
        const claimRows = await tx.select().from(claimsTable).where(eq(claimsTable.id, claimId));
        if (claimRows.length === 0) return { success: false, message: "Claim not found." };
        const claim = claimRows[0];
        if (claim.status !== "releasing") {
          return { success: false, message: `Cannot finalize settlement. Claim is in status: ${claim.status}` };
        }

        // Defensive guard, not just caller discipline: refuse to finalize
        // if any finder_payout/agent_payout row for this claim isn't
        // already genuinely 'completed' — i.e. confirmed by an actual
        // provider result via recordPayoutAttempt, not assumed. Without
        // this check, the bulk "mark everything pending as completed"
        // update below would silently launder a still-outstanding or
        // failed payout into looking settled.
        const claimLedgerRows = await tx.select().from(ledgerTable).where(eq(ledgerTable.claim_id, claimId));
        const outstandingPayout = claimLedgerRows.find(
          r => (r.type === 'finder_payout' || r.type === 'agent_payout') && r.status !== 'completed'
        );
        if (outstandingPayout) {
          return { success: false, message: `Cannot finalize settlement — ${outstandingPayout.type} is still '${outstandingPayout.status}', not confirmed completed.` };
        }

        // SEC-2B-03 — the transition out of 'releasing' is a WRITE-TIME
        // compare-and-swap, not just the read above. Two concurrent
        // finalisations (the settlement sweep overlapping an admin
        // release-settlement, for example) previously both passed the
        // `claim.status !== "releasing"` read and both wrote `released` and
        // both inserted a FINALIZE_SETTLEMENT audit row. The conditional
        // UPDATE makes the second writer match zero rows, so it returns
        // without a duplicate audit entry and without a second ledger sweep.
        const releasedRows = await tx
          .update(claimsTable)
          .set({ status: "released", updated_at: new Date() })
          .where(and(eq(claimsTable.id, claimId), eq(claimsTable.status, "releasing")))
          .returning({ id: claimsTable.id });

        if (releasedRows.length === 0) {
          return {
            success: false,
            message: "Cannot finalize settlement. Claim is no longer in status: releasing.",
          };
        }

        // Only the platform_fee row (which never goes through an external
        // payout provider — it's the platform's own retained share) should
        // still be 'pending' at this point; finder_payout/agent_payout
        // rows were already individually confirmed 'completed' above.
        //
        // D-2A — THE SWEEP IS SCOPED TO THE SETTLEMENT'S OWN ROW TYPES.
        //
        // This used to be `status='pending' -> 'completed'` for EVERY row of the
        // claim, which is not a statement about money: it promoted any pending row
        // merely because the claim had reached settlement. The rows it wrongly
        // laundered were the `payment_received` receipt rows booked by collection
        // ATTEMPTS — so an abandoned or expired M-Pesa prompt, or the losing
        // attempt of a retry, was recorded as collected revenue the moment its
        // claim settled, inflating receipt-ledger totals with money that was never
        // taken. A receipt row is completed only by attemptClaimEscrowHold, from
        // the authoritative confirmation of its OWN provider reference; this sweep
        // must therefore be structurally incapable of touching that type. An
        // explicit allow-list (rather than excluding `payment_received`) is used so
        // a row type added later cannot silently inherit completion here either —
        // and so a receipt row left pending stays visible and unresolved, which is
        // the honest record for an attempt whose outcome was never confirmed.
        await tx
          .update(ledgerTable)
          .set({ status: "completed" })
          .where(and(
            eq(ledgerTable.claim_id, claimId),
            eq(ledgerTable.status, "pending"),
            inArray(ledgerTable.type, ["finder_payout", "agent_payout", "platform_fee"]),
          ));

        await tx.insert(auditLogTable).values({
          id: "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          admin_user: "SYSTEM",
          action: "FINALIZE_SETTLEMENT",
          details: `Claim ${claimId}: dispute window closed, M-Pesa payout succeeded, ledger entries marked completed.`,
        });

        return { success: true, message: "Settlement finalized and payouts executed successfully via M-Pesa!" };
      });
    } catch (error) {
      console.error("Finalize settlement failed:", error);
      return {
        success: false,
        message: `Finalize settlement transaction failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * NOTE: the old refundEscrow() here has been replaced by the
   * attemptClaimRefundLock/finalizeClaimRefund/revertClaimRefundLock flow
   * used from resolveDispute() below. The previous version marked a ledger
   * entry 'completed' with the message "Refund successfully processed to
   * the owner M-Pesa account!" purely by flipping DB rows — it never
   * actually called IntaSend, so it would have silently faked a real money
   * transfer the moment anything called it. It also had no caller anywhere
   * in the codebase, so this was dead code rather than an active bug, but
   * it's exactly the kind of trap that bites the first time someone wires
   * a "refund this claim" button up to it. See PaymentService in
   * services/payments.ts for the real IntaSend disbursement call.
   */

  // PHASE 16.1 (GEO-16-07): the old getDistinctRegions() lived here. It built a
  // flat "region" vocabulary from `items.location_description` (union a hard-coded
  // 30-entry fallback of estates, towns and roads) and served it to
  // GET /api/regions, which was the source of the Owner search's misleading
  // "All Regions" selector. Both the endpoint and this method were retired
  // together: the public county filter on GET /api/items/search?county= is built
  // from the canonical 47-county dataset (config/kenyaCounties.ts) instead, and
  // free-text location search still goes through `q`/`area`. Deleting the method
  // as well as the route is deliberate — a surviving implementation is exactly
  // how a retired vocabulary comes back.

  /**
   * Admin category enumeration (Phase 16.1 Batch 2 — CAT-04/CAT-06).
   *
   * Returns EVERY category, active or not: the administration console must be
   * able to see, edit and reactivate a deactivated one. `is_canonical` is
   * DERIVED here (never stored) from the seed-derived identity set, and tells the
   * console which lifecycle action is legal: a canonical category can only be
   * deactivated, a custom one may also be deleted.
   */
  public async getCategoriesWithUsage(): Promise<(Category & { item_count: number; is_canonical: boolean })[]> {
    try {
      const cats = await this.getCategories();
      const allItems = await drizzleDb.select().from(itemsTable);
      return cats.map(cat => {
        const count = allItems.filter(item => item.category_id === cat.id).length;
        return {
          ...cat,
          item_count: count,
          is_canonical: this.isCanonicalCategoryId(cat.id),
        };
      });
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query categories with usage.", { cause: error });
    }
  }

  /**
   * CAT-05 (Phase 16.1 Batch 1) — EVERY database reference to a category.
   *
   * `categories` is referenced by three foreign keys, not one:
   *   - `items.category_id`            (the finder's/current classification)
   *   - `items.verified_category_id`   (the agent's verified classification)
   *   - `lost_reports.category_id`     (NOT NULL — a lost report always names one)
   *
   * The delete route previously counted `items.category_id` ONLY, so a category
   * referenced solely by a lost report passed the guard and then blew up on
   * `lost_reports_category_id_fkey` inside the DELETE — a raw 500 for an action
   * the API had already told the admin was safe. This helper is the single
   * source the guard consults, so adding a future referencing column means
   * updating exactly one place.
   *
   * Read-only; performs no writes and no cascades.
   */
  public async getCategoryReferenceCounts(id: string): Promise<{
    items: number;
    verifiedItems: number;
    lostReports: number;
    total: number;
  }> {
    try {
      const [byCategory, byVerifiedCategory, byLostReport] = await Promise.all([
        drizzleDb.select().from(itemsTable).where(eq(itemsTable.category_id, id)),
        drizzleDb.select().from(itemsTable).where(eq(itemsTable.verified_category_id, id)),
        drizzleDb.select().from(lostReportsTable).where(eq(lostReportsTable.category_id, id)),
      ]);
      const items = byCategory.length;
      const verifiedItems = byVerifiedCategory.length;
      const lostReports = byLostReport.length;
      // An item can legitimately match more than one of these columns at once, so
      // `total` is a SUM of the checks (a conservative upper bound on distinct
      // rows). It is only ever used as `total > 0`, i.e. "is this category
      // referenced at all" — never as a precise distinct-row count.
      return { items, verifiedItems, lostReports, total: items + verifiedItems + lostReports };
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to query category references.", { cause: error });
    }
  }

  public async createCategory(cat: {
    id: string;
    name_en: string;
    name_sw: string;
    total_fee: number;
    finder_share: number;
    agent_share: number;
    platform_share: number;
    is_sensitive_document: boolean;
    /**
     * PHASE 16.1 BATCH 1A — optional. When true, the flat
     * total_fee/finder_share/agent_share/platform_share on this category are used
     * verbatim as an admin override instead of being computed by the Recovery Fee
     * Engine (see the column comment in schema.ts). Omitted means the column
     * default (`false`) applies, which is what every caller that does not mention
     * the field already relies on. The PUT path has always accepted it; this makes
     * creation match.
     */
    is_admin_modified?: boolean;
    base_fee?: number;
    complexity_fee?: number;
    delay_fee?: number;
    ceiling_percent?: number;
    replacement_value_reference?: number;
    pricing_policy_version?: number;
    finder_pct?: number;
    agent_pct?: number;
    platform_pct?: number;
    finder_reward_cap?: number | null;
    elevated_review?: boolean;
    public_clue_style?: string;
    /**
     * CAT-03 (Phase 16.1 Batch 1) — canonical display position. Optional and
     * deliberately NOT admin-settable: when omitted (every real caller) the
     * category is appended after the current highest position, so a new
     * category is never given an undefined or non-deterministic order. It
     * exists as a parameter only so a supervised backfill/fixture can place a
     * row explicitly.
     */
    sort_order?: number;
    /**
     * CAT-04 (Phase 16.1 Batch 2) — lifecycle state for a newly created
     * category. Optional; omitted means ACTIVE, which is the column default and
     * the behaviour every existing caller already relies on.
     */
    is_active?: boolean;
  }): Promise<Category> {
    try {
      // CAT-03 — "highest + 1". Computed from the same ordered read every other
      // consumer uses, so a newly created category lands at the end of the
      // canonical order regardless of what the database's physical row order is.
      let sortOrder = cat.sort_order;
      if (sortOrder === undefined) {
        const existing = await this.getCategories();
        const highest = existing.reduce((max, c) => Math.max(max, Number(c.sort_order) || 0), 0);
        sortOrder = highest + 1;
      }
      const rows = await drizzleDb.insert(categoriesTable).values({
        id: cat.id,
        name_en: cat.name_en,
        name_sw: cat.name_sw,
        total_fee: String(cat.total_fee),
        finder_share: String(cat.finder_share),
        agent_share: String(cat.agent_share),
        platform_share: String(cat.platform_share),
        is_sensitive_document: cat.is_sensitive_document,
        // PHASE 16.1 BATCH 1A — a real boolean is honoured; anything else is
        // "not supplied", so the column's own `false` default applies exactly as
        // it did before this parameter existed.
        is_admin_modified: cat.is_admin_modified ?? false,
        base_fee: String(cat.base_fee ?? cat.total_fee),
        complexity_fee: String(cat.complexity_fee ?? 0),
        delay_fee: String(cat.delay_fee ?? 0),
        ceiling_percent: String(cat.ceiling_percent ?? 10),
        replacement_value_reference: String(cat.replacement_value_reference ?? 0),
        pricing_policy_version: Number(cat.pricing_policy_version ?? 2),
        finder_pct: String(CATEGORY_PAYOUT_PERCENTAGES.finder),
        agent_pct: String(CATEGORY_PAYOUT_PERCENTAGES.agent),
        platform_pct: String(CATEGORY_PAYOUT_PERCENTAGES.platform),
        finder_reward_cap: cat.finder_reward_cap !== undefined && cat.finder_reward_cap !== null ? String(cat.finder_reward_cap) : null,
        elevated_review: cat.elevated_review ?? false,
        public_clue_style: cat.public_clue_style ?? 'generic',
        sort_order: sortOrder,
        // CAT-04 — omitted means active, matching the column default.
        is_active: cat.is_active ?? true,
      }).returning();
      return parseCategory(rows[0]);
    } catch (error) {
      console.error("Database write failed:", error);
      throw new Error("Failed to create category.", { cause: error });
    }
  }

  public async updateCategory(
    id: string,
    cat: {
      name_en: string;
      name_sw: string;
      total_fee: number;
      finder_share: number;
      agent_share: number;
      platform_share: number;
      is_sensitive_document: boolean;
      is_admin_modified?: boolean;
      base_fee?: number;
      complexity_fee?: number;
      delay_fee?: number;
      ceiling_percent?: number;
      replacement_value_reference?: number;
      pricing_policy_version?: number;
      finder_pct?: number;
      agent_pct?: number;
      platform_pct?: number;
      finder_reward_cap?: number | null;
      elevated_review?: boolean;
      public_clue_style?: string;
      /**
       * CAT-04 (Phase 16.1 Batch 2) — optional lifecycle change. Omitted means
       * "leave the current state alone", so an ordinary edit can never
       * accidentally reactivate or deactivate a category.
       */
      is_active?: boolean;
    }
  ): Promise<Category> {
    try {
      const setData: Record<string, any> = {
        name_en: cat.name_en,
        name_sw: cat.name_sw,
        total_fee: String(cat.total_fee),
        finder_share: String(cat.finder_share),
        agent_share: String(cat.agent_share),
        platform_share: String(cat.platform_share),
        is_sensitive_document: cat.is_sensitive_document,
        is_admin_modified: cat.is_admin_modified,
      };
      if (cat.base_fee !== undefined) setData.base_fee = String(cat.base_fee);
      if (cat.complexity_fee !== undefined) setData.complexity_fee = String(cat.complexity_fee);
      if (cat.delay_fee !== undefined) setData.delay_fee = String(cat.delay_fee);
      if (cat.ceiling_percent !== undefined) setData.ceiling_percent = String(cat.ceiling_percent);
      if (cat.replacement_value_reference !== undefined) setData.replacement_value_reference = String(cat.replacement_value_reference);
      if (cat.pricing_policy_version !== undefined) setData.pricing_policy_version = Number(cat.pricing_policy_version);
      if (cat.finder_pct !== undefined) setData.finder_pct = String(cat.finder_pct);
      if (cat.agent_pct !== undefined) setData.agent_pct = String(cat.agent_pct);
      if (cat.platform_pct !== undefined) setData.platform_pct = String(cat.platform_pct);
      if (cat.finder_reward_cap !== undefined) setData.finder_reward_cap = cat.finder_reward_cap !== null ? String(cat.finder_reward_cap) : null;
      if (cat.elevated_review !== undefined) setData.elevated_review = cat.elevated_review;
      if (cat.public_clue_style !== undefined) setData.public_clue_style = cat.public_clue_style;
      if (cat.is_active !== undefined) setData.is_active = cat.is_active;

      const rows = await drizzleDb.update(categoriesTable).set(setData).where(eq(categoriesTable.id, id)).returning();
      return parseCategory(rows[0]);
    } catch (error) {
      console.error("Database update failed:", error);
      throw new Error("Failed to update category.", { cause: error });
    }
  }

  public async deleteCategory(id: string): Promise<void> {
    try {
      await drizzleDb.delete(categoriesTable).where(eq(categoriesTable.id, id));
    } catch (error) {
      console.error("Database delete failed:", error);
      throw new Error("Failed to delete category.", { cause: error });
    }
  }

  // A1 — Record a payment strike for a phone number.
  //
  // POST-MIGRATION BEHAVIOUR (Batch 0A): writes a genuine
  // claim_payment_strike_records row with its own created_at and an expires_at
  // exactly 5 days later. That individual record is what the >=3 gate counts.
  //
  // THE LEGACY AGGREGATE IS STILL UPDATED, DELIBERATELY. It is preserved as
  // the historical/legacy record and existing admin reporting reads it, so it
  // keeps reflecting "this phone has had N strike events". Double counting is
  // prevented in getActivePaymentStrikeCount(), not by stopping this write — see
  // the legacy-component note there. The aggregate is never decremented,
  // rewritten or expired; it only ever grows, exactly as before.
  //
  // `sourceClaimId` is provenance only and is NOT de-duplication: strike
  // identity remains "one row per expiry event", and callers already gate this
  // on the winning CAS (expirePendingPaymentClaim returns true for exactly one
  // caller), so a retry cannot manufacture a second strike for one claim.
  public async recordPaymentStrike(phone: string, sourceClaimId?: string | null): Promise<void> {
    const canonicalPhone = toE164Kenyan(phone);
    const createdAt = new Date();
    try {
await drizzleDb.transaction(async (tx) => {
        // SERIALISE ON THE OBSERVED VALUE, not with a row lock. Two claims on one
        // phone can expire at the same instant, so two callers reach this
        // function concurrently for the SAME phone. The previous shape -
        // individual insert, then SELECT, then UPDATE-or-INSERT - let them
        // interleave: both could read strike_count = 3 and both write 4, losing a
        // real event from the reporting counter; and far worse, both could
        // capture the write-once legacy baseline from different pre-increment
        // values, freezing a strike count that NEVER EXISTED and permanently
        // mis-stating the customer's history.
        //
        // The update below is a compare-and-swap: it only applies while
        // strike_count still equals the value this caller read. If another
        // writer committed first, the predicate matches nothing, the update
        // returns no rows, and we re-read and retry. That makes the read and the
        // write a single indivisible step, so the baseline is captured exactly
        // once and the increment never loses an event.
        //
        // Two alternatives were tried and REJECTED because this project's
        // in-memory test sandbox silently mis-executes both, which would have
        // left this logic unverified by any test that actually runs in CI:
        //   * INSERT ... ON CONFLICT DO UPDATE - the DO UPDATE branch no-ops, so
        //     the conflicting row comes back unchanged and nothing advances.
        //   * SELECT ... FOR UPDATE - returns zero rows inside a transaction, so
        //     every caller would wrongly conclude the row does not exist.
        // Both are correct on real PostgreSQL, but a behaviour that cannot be
        // exercised by the test suite is not something to build on here.
        const MAX_CAS_ATTEMPTS = 5;
        for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt++) {
          const rows = await tx
            .select()
            .from(claimPaymentStrikesTable)
            .where(eq(claimPaymentStrikesTable.phone_number, canonicalPhone));

          const row = rows[0];

          // First ever strike for this phone: create the row inside the same
          // transaction so the individual record can never exist without its
          // aggregate counterpart.
          if (!row) {
            const inserted = await tx
              .insert(claimPaymentStrikesTable)
              .values({
                phone_number: canonicalPhone,
                strike_count: 1,
                last_strike_at: createdAt,
                is_cleared_by_admin: false,
                // A phone with no pre-migration history gets a genuine ZERO
                // baseline rather than a NULL. That is what stops its only
                // strike being counted twice (see getActivePaymentStrikeCount's
                // deliberate non-fallback at 0).
                legacy_strike_count: 0,
                legacy_last_strike_at: null,
              })
              .returning({ phone_number: claimPaymentStrikesTable.phone_number });

            // A concurrent writer created the row first. Retry on the next
            // iteration against the row it committed.
            if (inserted.length === 0) continue;

            await tx.insert(claimPaymentStrikeRecordsTable).values({
              id: `PSR-${crypto.randomBytes(10).toString('hex').toUpperCase()}`,
              phone_number: canonicalPhone,
              created_at: createdAt,
              expires_at: paymentStrikeExpiresAt(createdAt),
              is_cleared_by_admin: false,
              source_claim_id: sourceClaimId ?? null,
            });
            return;
          }

          const updated = await tx
            .update(claimPaymentStrikesTable)
            .set({
              // Freeze the PRE-increment legacy state, exactly once.
              legacy_strike_count: row.legacy_strike_count ?? row.strike_count,
              legacy_last_strike_at:
                row.legacy_strike_count != null ? row.legacy_last_strike_at : row.last_strike_at,
              strike_count: row.strike_count + 1,
              last_strike_at: createdAt,
              // Preserved original semantics for the legacy path and
              // getPaymentStrikeCount(): a cleared phone is not re-restricted by
              // a later strike.
              is_cleared_by_admin: false,
              // NOTE: legacy_cleared_at is deliberately NOT written here. It is
              // the durable record that an admin cleared the LEGACY component,
              // and no later strike may clear it - otherwise the customer's next
              // strike would silently reactivate a frozen legacy baseline.
            })
            .where(
              and(
                eq(claimPaymentStrikesTable.phone_number, canonicalPhone),
                eq(claimPaymentStrikesTable.strike_count, row.strike_count),
              ),
            )
            .returning({ phone_number: claimPaymentStrikesTable.phone_number });

          if (updated.length === 0) continue; // lost the race; re-read and retry

          await tx.insert(claimPaymentStrikeRecordsTable).values({
            id: `PSR-${crypto.randomBytes(10).toString('hex').toUpperCase()}`,
            phone_number: canonicalPhone,
            created_at: createdAt,
            expires_at: paymentStrikeExpiresAt(createdAt),
            is_cleared_by_admin: false,
            source_claim_id: sourceClaimId ?? null,
          });
          return;
        }

        throw new Error('Payment strike contention: gave up after repeated conflicts.');
      });
    } catch (error) {
      console.error('Failed to record payment strike:', error);
      throw new Error('Failed to record payment strike.');
    }
  }

  // A1 — THE AUTHORITATIVE ACTIVE-STRIKE COUNT used by the >=3 restriction gate.
  //
  // Two independent components:
  //
  //   A. LEGACY AGGREGATE COMPONENT (one component, not N).
  //      Pre-migration strikes only ever existed as an aggregate row
  //      (strike_count + last_strike_at). Their individual timestamps were never
  //      stored and are NOT reconstructible, so this is deliberately ONE
  //      component representing the historical restriction state rather than N
  //      separately timestamped strikes — manufacturing N rows, or reading N
  //      independent expirations out of one timestamp, would both fabricate
  //      audit data. It contributes its FULL strike_count, but ONLY while
  //      last_strike_at is still inside the 5-day transition window.
  //
  //   B. INDIVIDUAL RECORDS (post-migration strikes): one row per strike,
  //      counted while unexpired and uncleared.
  //
  // DOUBLE-COUNTING, and why it cannot happen:
  //   recordPaymentStrike() still increments the aggregate, so a brand-new phone
  //   has BOTH an aggregate row and an individual row for the same strike. The
  //   legacy component is therefore only allowed to contribute when it is
  //   LEGACY — i.e. when NO individual record exists for that phone at all. The
  //   moment this migration writes its first individual record for a phone, the
  //   aggregate stops contributing and the individual records become the sole
  //   authority. Clean hand-off: the aggregate's contribution decays to zero at
  //   the first post-migration strike instead of stacking on top of the new
  //   records, which is what a naive "sum both" would do. The aggregate itself
  //   keeps growing for reporting; it simply stops being double-counted.
  //   The legacy component is read from the FROZEN snapshot columns, never from
  //   the live `strike_count`. The snapshot is written exactly once - on a
  //   phone's FIRST post-migration strike, capturing the PRE-increment value -
  //   so it holds only genuinely pre-migration strikes. The new strike that
  //   triggered the capture is written to strike_count AND to an individual
  //   record, but is NOT in the snapshot, so it is counted once (via the
  //   individual record). Every later strike behaves the same way.
  //
  //   Summing the live `strike_count` instead would double-count, because it has
  //   been incremented by every post-migration strike. Ignoring the aggregate
  //   whenever an individual record exists (an earlier attempt) instead DELETED
  //   the legacy component on the first new strike. The frozen baseline is what
  //   makes both impossible.
  //
  // NULL baseline = the row was never touched post-migration, so it is pure
  // legacy and strike_count / last_strike_at are themselves still authoritative.
  public async getActivePaymentStrikeCount(phone: string, now: Date = new Date()): Promise<number> {
    const canonicalPhone = toE164Kenyan(phone);
    try {
      const individual = await drizzleDb
        .select()
        .from(claimPaymentStrikeRecordsTable)
        .where(eq(claimPaymentStrikeRecordsTable.phone_number, canonicalPhone));

      // Component B: post-migration strikes, each individually windowed.
      const activeIndividuals = individual.filter(
        (r) =>
          !r.is_cleared_by_admin &&
          r.expires_at != null &&
          new Date(r.expires_at).getTime() > now.getTime(),
      ).length;

      // Component A: the frozen legacy component. Admin clearing suppresses it
      // using the EXISTING is_cleared_by_admin semantics, unchanged.
      const rows = await drizzleDb
        .select()
        .from(claimPaymentStrikesTable)
        .where(eq(claimPaymentStrikesTable.phone_number, canonicalPhone));

      if (rows.length === 0) return activeIndividuals;
      const aggregate = rows[0];

      // A1: a DURABLE legacy clear suppresses the legacy component forever.
      // is_cleared_by_admin alone is insufficient, because recordPaymentStrike()
      // resets it on the next strike; legacy_cleared_at is never reset, so an
      // administrator's clear of the legacy component cannot be undone by the
      // customer striking again.
      if (aggregate.legacy_cleared_at != null) return activeIndividuals;
      if (aggregate.is_cleared_by_admin) return activeIndividuals;

      // A row whose baseline has NEVER been frozen is pure legacy: it predates
      // the migration entirely, so strike_count/last_strike_at ARE the legacy
      // snapshot. Once recordPaymentStrike() has frozen a baseline, that snapshot
      // is authoritative and the live columns are ignored here - which is what
      // stops a post-migration strike from also being counted through the
      // aggregate it just incremented.
      //
      // Note the fallback is deliberately NOT applied when a baseline exists but
      // is 0: a brand-new phone has baseline 0 and a live strike_count of 1, and
      // reading the live column there would count its only strike twice.
      const legacyCount =
        aggregate.legacy_strike_count != null ? aggregate.legacy_strike_count : aggregate.strike_count;
      const legacyAnchor =
        aggregate.legacy_strike_count != null
          ? aggregate.legacy_last_strike_at
          : aggregate.last_strike_at;
      if (legacyCount <= 0) return activeIndividuals;
      if (!isWithinActiveWindow(legacyAnchor, now)) return activeIndividuals;

      return legacyCount + activeIndividuals;
    } catch (error) {
      console.error('Failed to get active payment strike count:', error);
      return 0; // Fail OPEN rather than lock a customer out on a read error.
    }
  }

  // Raw aggregate strike count. Retained for historical/admin reporting; the
  // restriction gate MUST use getActivePaymentStrikeCount() instead.
  public async getPaymentStrikeCount(phone: string): Promise<number> {
    try {
      const rows = await drizzleDb
        .select()
        .from(claimPaymentStrikesTable)
        .where(eq(claimPaymentStrikesTable.phone_number, toE164Kenyan(phone)));

      if (rows.length === 0 || rows[0].is_cleared_by_admin) {
        return 0;
      }
      return rows[0].strike_count;
    } catch (error) {
      console.error('Failed to get payment strike count:', error);
      return 0; // Safe fallback
    }
  }

  // A1 — Administrator clearing.
  //
  // Individual strikes: sets the per-strike clear fields and RETAINS the row,
  // so the strike remains a complete audit record. Never deleted or decremented.
  //
  // Legacy aggregate: pre-existing semantics preserved EXACTLY (strike_count
  // zeroed, is_cleared_by_admin set), because getPaymentStrikeCount() and the
  // admin console both depend on that shape. The one deliberate change is that
  // the aggregate is now written under the CANONICAL phone, so clearing "0712…"
  // clears the same row the gate reads.
  //
  // `clearedByAdmin` is recorded per individual strike when known, so a clear
  // is attributable rather than anonymous.
  public async clearPaymentStrikes(phone: string, clearedByAdmin?: string | null): Promise<void> {
    const canonicalPhone = toE164Kenyan(phone);
    try {
      await drizzleDb
        .update(claimPaymentStrikeRecordsTable)
        .set({
          is_cleared_by_admin: true,
          cleared_at: new Date(),
          cleared_by_admin: clearedByAdmin ?? null,
        })
        .where(eq(claimPaymentStrikeRecordsTable.phone_number, canonicalPhone));

      await drizzleDb
        .update(claimPaymentStrikesTable)
        .set({
          strike_count: 0,
          is_cleared_by_admin: true,
          // A1: record the legacy clear DURABLY. Without this, the next
          // recordPaymentStrike() resets is_cleared_by_admin to false and the
          // frozen legacy baseline becomes active again — silently undoing an
          // administrator's decision. This marker is never reset.
          legacy_cleared_at: new Date(),
        })
        .where(eq(claimPaymentStrikesTable.phone_number, canonicalPhone));
    } catch (error) {
      console.error('Failed to clear payment strikes:', error);
      throw new Error('Failed to clear payment strikes.');
    }
  }

  // Admin view. Now returns the AUTHORITATIVE active count alongside the raw
  // aggregate, so the console shows what the gate actually enforces rather than
  // a historical number that no longer reflects the restriction.
  public async getAllPaymentStrikes(): Promise<any[]> {
    try {
      const rows = await drizzleDb.select().from(claimPaymentStrikesTable);
      const enriched = await Promise.all(
        rows.map(async (r) => ({
          ...r,
          active_strike_count: await this.getActivePaymentStrikeCount(r.phone_number),
        })),
      );
      return enriched.filter((r) => r.strike_count > 0 || r.active_strike_count > 0);
    } catch (error) {
      console.error('Failed to get all payment strikes:', error);
      return [];
    }
  }

  // --- OTP PERSISTENCE (replaces old in-memory Map so OTPs survive restarts
  // and the app can run more than one server process) ---

  public async setOtp(phone: string, codeHash: string, expiresAt: Date): Promise<void> {
    try {
      const existing = await drizzleDb
        .select()
        .from(otpCodesTable)
        .where(eq(otpCodesTable.phone_number, phone));

      if (existing.length > 0) {
        await drizzleDb
          .update(otpCodesTable)
          .set({ code_hash: codeHash, expires_at: expiresAt, attempts: 0, created_at: new Date() })
          .where(eq(otpCodesTable.phone_number, phone));
      } else {
        await drizzleDb
          .insert(otpCodesTable)
          .values({ phone_number: phone, code_hash: codeHash, expires_at: expiresAt, attempts: 0 });
      }
    } catch (error) {
      console.error("Failed to set OTP:", error);
      throw new Error("Failed to persist OTP.");
    }
  }

  public async getOtp(phone: string): Promise<{ code_hash: string; expires_at: Date; attempts: number } | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(otpCodesTable)
        .where(eq(otpCodesTable.phone_number, phone));
      if (rows.length === 0) return undefined;
      return {
        code_hash: rows[0].code_hash,
        expires_at: new Date(rows[0].expires_at as any),
        attempts: rows[0].attempts,
      };
    } catch (error) {
      console.error("Failed to get OTP:", error);
      return undefined;
    }
  }

  public async incrementOtpAttempts(phone: string): Promise<number> {
    try {
      const rows = await drizzleDb
        .select()
        .from(otpCodesTable)
        .where(eq(otpCodesTable.phone_number, phone));
      if (rows.length === 0) return 0;
      const nextAttempts = rows[0].attempts + 1;
      await drizzleDb
        .update(otpCodesTable)
        .set({ attempts: nextAttempts })
        .where(eq(otpCodesTable.phone_number, phone));
      return nextAttempts;
    } catch (error) {
      console.error("Failed to increment OTP attempts:", error);
      return 0;
    }
  }

  public async deleteOtp(phone: string): Promise<void> {
    try {
      await drizzleDb.delete(otpCodesTable).where(eq(otpCodesTable.phone_number, phone));
    } catch (error) {
      console.error("Failed to delete OTP:", error);
    }
  }

  // --- CLAIM OTPS (Tier 2 per-claim verification, persisted) ---

  public async setClaimOtp(claimId: string, codeHash: string, expiresAt: Date): Promise<void> {
    try {
      const existing = await drizzleDb
        .select()
        .from(claimOtpsTable)
        .where(eq(claimOtpsTable.claim_id, claimId));

      if (existing.length > 0) {
        await drizzleDb
          .update(claimOtpsTable)
          .set({ code_hash: codeHash, expires_at: expiresAt, attempts: 0, created_at: new Date() })
          .where(eq(claimOtpsTable.claim_id, claimId));
      } else {
        await drizzleDb
          .insert(claimOtpsTable)
          .values({ claim_id: claimId, code_hash: codeHash, expires_at: expiresAt, attempts: 0 });
      }
    } catch (error) {
      console.error("Failed to set claim OTP:", error);
      throw new Error("Failed to persist claim OTP.");
    }
  }

  public async getClaimOtp(claimId: string): Promise<{ code_hash: string; expires_at: Date; attempts: number } | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(claimOtpsTable)
        .where(eq(claimOtpsTable.claim_id, claimId));
      if (rows.length === 0) return undefined;
      return {
        code_hash: rows[0].code_hash,
        expires_at: new Date(rows[0].expires_at as any),
        attempts: rows[0].attempts,
      };
    } catch (error) {
      console.error("Failed to get claim OTP:", error);
      return undefined;
    }
  }

  public async incrementClaimOtpAttempts(claimId: string): Promise<number> {
    try {
      const rows = await drizzleDb
        .select()
        .from(claimOtpsTable)
        .where(eq(claimOtpsTable.claim_id, claimId));
      if (rows.length === 0) return 0;
      const nextAttempts = rows[0].attempts + 1;
      await drizzleDb
        .update(claimOtpsTable)
        .set({ attempts: nextAttempts })
        .where(eq(claimOtpsTable.claim_id, claimId));
      return nextAttempts;
    } catch (error) {
      console.error("Failed to increment claim OTP attempts:", error);
      return 0;
    }
  }

  public async deleteClaimOtp(claimId: string): Promise<void> {
    try {
      await drizzleDb.delete(claimOtpsTable).where(eq(claimOtpsTable.claim_id, claimId));
    } catch (error) {
      console.error("Failed to delete claim OTP:", error);
    }
  }

  // --- CLAIM PAYMENT AUTHORIZATION (short-lived token gating /pay) ---
  // See the matching comment on claim_payment_auth in schema.ts. Minted by
  // POST /api/agents/claims/:id/confirm-viewing the moment an agent
  // physically confirms the owner in person; required by POST
  // /api/claims/:id/pay before a real M-Pesa STK push can be triggered.

  public async setClaimPaymentAuthToken(claimId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    try {
      const existing = await drizzleDb
        .select()
        .from(claimPaymentAuthTable)
        .where(eq(claimPaymentAuthTable.claim_id, claimId));

      if (existing.length > 0) {
        await drizzleDb
          .update(claimPaymentAuthTable)
          .set({ token_hash: tokenHash, expires_at: expiresAt, created_at: new Date() })
          .where(eq(claimPaymentAuthTable.claim_id, claimId));
      } else {
        await drizzleDb
          .insert(claimPaymentAuthTable)
          .values({ claim_id: claimId, token_hash: tokenHash, expires_at: expiresAt });
      }
    } catch (error) {
      console.error("Failed to set claim payment authorization token:", error);
      throw new Error("Failed to persist claim payment authorization token.");
    }
  }

  public async getClaimPaymentAuthToken(claimId: string): Promise<{ token_hash: string; expires_at: Date } | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(claimPaymentAuthTable)
        .where(eq(claimPaymentAuthTable.claim_id, claimId));
      if (rows.length === 0) return undefined;
      return {
        token_hash: rows[0].token_hash,
        expires_at: new Date(rows[0].expires_at as any),
      };
    } catch (error) {
      console.error("Failed to get claim payment authorization token:", error);
      return undefined;
    }
  }

  // --- PAYMENT SESSIONS (server-controlled, single-claim payment attempts) ---
  // See the payment_sessions table in schema.ts and the routes in server.ts.
  // These primitives mirror the CAS patterns used elsewhere in this file
  // (attemptClaimEscrowHold, expirePendingPaymentClaim, ...) so a payment can
  // never be double-initiated, double-confirmed, or attached to a second claim.

  public async createPaymentSession(input: {
    id: string;
    claimId: string;
    amount: number;
    currency?: string;
    payerPhone: string | null;
    method?: string;
    expiresAt: Date;
  }): Promise<boolean> {
    try {
      await drizzleDb.insert(paymentSessionsTable).values({
        id: input.id,
        claim_id: input.claimId,
        amount: String(input.amount),
        currency: input.currency || 'KES',
        payer_phone: input.payerPhone,
        method: input.method || 'mpesa_stk',
        status: 'created',
        expires_at: input.expiresAt,
      });
      return true;
    } catch (error) {
      console.error("Failed to create payment session:", error);
      return false;
    }
  }

  private mapPaymentSession(row: any): any {
    return {
      id: row.id,
      claim_id: row.claim_id,
      amount: row.amount != null ? parseFloat(String(row.amount)) : null,
      currency: row.currency,
      payer_phone: row.payer_phone,
      method: row.method,
      status: row.status,
      provider_invoice_id: row.provider_invoice_id,
      provider_reference: row.provider_reference,
      failure_reason: row.failure_reason,
      created_at: row.created_at ? new Date(row.created_at as any) : null,
      expires_at: row.expires_at ? new Date(row.expires_at as any) : null,
      confirmed_at: row.confirmed_at ? new Date(row.confirmed_at as any) : null,
    };
  }

  public async getPaymentSessionById(id: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(paymentSessionsTable)
        .where(eq(paymentSessionsTable.id, id));
      if (rows.length === 0) return undefined;
      return this.mapPaymentSession(rows[0]);
    } catch (error) {
      console.error("Failed to get payment session:", error);
      return undefined;
    }
  }

  public async getPaymentSessionByProviderInvoice(invoiceId: string): Promise<any | undefined> {
    try {
      if (!invoiceId) return undefined;
      const rows = await drizzleDb
        .select()
        .from(paymentSessionsTable)
        .where(eq(paymentSessionsTable.provider_invoice_id, invoiceId));
      if (rows.length === 0) return undefined;
      return this.mapPaymentSession(rows[0]);
    } catch (error) {
      console.error("Failed to get payment session by provider invoice:", error);
      return undefined;
    }
  }

  public async listPaymentSessionsForClaim(claimId: string): Promise<any[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(paymentSessionsTable)
        .where(eq(paymentSessionsTable.claim_id, claimId));
      return rows.map((r: any) => this.mapPaymentSession(r));
    } catch (error) {
      console.error("Failed to list payment sessions for claim:", error);
      return [];
    }
  }

  // Concurrency-safe reservation of an STK initiation. A session may only move
  // from 'created' -> 'payment_initiated' once; the winner of this CAS is the
  // only caller that may issue the provider STK push. A concurrent or repeated
  // request loses the CAS and must NOT call the provider again.
  public async reservePaymentSession(id: string, claimId?: string): Promise<boolean> {
    try {
      // Determine the claim ID to use for coordination:
      // - If claimId is provided, use it directly
      // - Otherwise, fall back to the session's own claim_id from the database
      //   This ensures claim-level coordination works even when claimId is not passed explicitly
      let checkClaimId = claimId;
      if (!checkClaimId) {
        // row is an array from drizzle select(); grab the first result's claim_id
        const row = await drizzleDb
          .select({ claimId: paymentSessionsTable.claim_id })
          .from(paymentSessionsTable)
          .where(eq(paymentSessionsTable.id, id))
          .limit(1);
        checkClaimId = row[0]?.claimId;
      }

      // Fail closed: if we cannot determine a claim ID, block the reservation
      // so that claim-level coordination is never silently skipped.
      if (!checkClaimId) {
        return false;
      }

      // Claim-level coordination: check if there's already a DIFFERENT session for this claim
      // in a non-created, non-expired state BEFORE attempting reservation. This works alongside
      // the database partial unique index uq_payment_sessions_one_active_claim, which only
      // enforces the invariant for 'payment_initiated' and 'pending' statuses (expired sessions
      // are terminal and don't block new reservations). We exclude the session being reserved
      // (by id) to allow the CAS logic to work for concurrent reservations on the same session.
      if (checkClaimId) {
        const existingSession = await drizzleDb
          .select({
            id: paymentSessionsTable.id,
            status: paymentSessionsTable.status,
          })
          .from(paymentSessionsTable)
          .where(
            and(
              eq(paymentSessionsTable.claim_id, checkClaimId),
              sql`${paymentSessionsTable.status} IN ('payment_initiated', 'pending', 'processing')`,
              ne(paymentSessionsTable.id, id),
            ),
          )
          .limit(1);
        // If there's a different existing session in a non-created, non-expired state, block this reservation
        // (this is the in-memory sandbox equivalent of the PostgreSQL partial unique index)
        if (existingSession.length > 0) {
          return false;
        }
      }

      const rows = await drizzleDb
        .update(paymentSessionsTable)
        .set({ status: 'payment_initiated' })
        .where(
          and(
            eq(paymentSessionsTable.id, id),
            claimId ? eq(paymentSessionsTable.claim_id, claimId) : undefined,
            eq(paymentSessionsTable.status, 'created'),
          ),
        )
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to reserve payment session:", error);
      return false;
    }
  }

  // After the provider call, records the provider invoice/reference and moves the
  // reserved session to 'pending' (awaiting provider confirmation). Only the
  // reservation winner can be in the 'payment_initiated' state at this point.
  public async finalizePaymentSessionInitiated(
    id: string,
    providerInvoiceId: string | null,
    providerReference: string
  ): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(paymentSessionsTable)
        .set({
          status: 'pending',
          provider_invoice_id: providerInvoiceId,
          provider_reference: providerReference,
        })
        .where(and(eq(paymentSessionsTable.id, id), eq(paymentSessionsTable.status, 'payment_initiated')))
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to finalize payment session initiation:", error);
      return false;
    }
  }

  // Records a provider/initiation failure on a session that has not yet been
  // confirmed (and is not already terminal). Never called on a confirmed session.
  public async markPaymentSessionFailed(id: string, reason: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(paymentSessionsTable)
        .set({ status: 'failed', failure_reason: reason })
        .where(and(eq(paymentSessionsTable.id, id), sql`${paymentSessionsTable.status} IN ('created', 'payment_initiated', 'pending')`))
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to mark payment session as failed:", error);
      return false;
    }
  }

  // Compare-and-swap: pending (or locally-expired) -> confirmed, once. A
  // duplicate/retried provider webhook for an already-confirmed session is a
  // no-op (returns false), one layer of the end-to-end webhook idempotency (the
  // claim-level attemptClaimEscrowHold is the other).
  //
  // WHY 'expired' IS INCLUDED: the session window is a short STK-attempt window,
  // NOT the claim's 24-hour payment window. If the provider authoritatively
  // reports COMPLETE (a late M-Pesa approval, or a webhook that arrived after the
  // session was locally expired), the money HAS moved and the confirmation must
  // not be silently dropped just because this process had already given up on
  // the attempt. A session that never produced a provider invoice can never be
  // confirmed here, because attemptClaimEscrowHold / the caller only reach this
  // with a real invoice id.
  public async attemptPaymentSessionConfirm(id: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(paymentSessionsTable)
        .set({ status: 'confirmed', confirmed_at: new Date() })
        .where(and(eq(paymentSessionsTable.id, id), sql`${paymentSessionsTable.status} IN ('pending', 'expired')`))
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to confirm payment session:", error);
      return false;
    }
  }

  // Marks the given non-terminal payment session as expired (returns true only
  // if THIS call performed the transition). Used by the authoritative
  // server-side expiry path so a session is never left dangling past its window
  // and an expired session can never be reused to initiate or confirm payment.
  public async expirePaymentSession(id: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(paymentSessionsTable)
        .set({ status: 'expired' })
        .where(and(eq(paymentSessionsTable.id, id), sql`${paymentSessionsTable.status} IN ('created', 'pending')`))
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to expire payment session:", error);
      return false;
    }
  }

  // --- CLAIM PICKUP CODES (real secret handover verification codes) ---

  public async createPickupCode(claimId: string, codeHash: string): Promise<void> {
    try {
      const existing = await drizzleDb
        .select()
        .from(claimPickupCodesTable)
        .where(eq(claimPickupCodesTable.claim_id, claimId));

      if (existing.length > 0) {
        await drizzleDb
          .update(claimPickupCodesTable)
          .set({ code_hash: codeHash, verified_at: null, created_at: new Date() })
          .where(eq(claimPickupCodesTable.claim_id, claimId));
      } else {
        await drizzleDb
          .insert(claimPickupCodesTable)
          .values({ claim_id: claimId, code_hash: codeHash });
      }
    } catch (error) {
      console.error("Failed to create pickup code:", error);
      throw new Error("Failed to create pickup code.");
    }
  }

  public async getPickupCode(claimId: string): Promise<{ code_hash: string; verified_at: Date | null } | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(claimPickupCodesTable)
        .where(eq(claimPickupCodesTable.claim_id, claimId));
      if (rows.length === 0) return undefined;
      return {
        code_hash: rows[0].code_hash,
        verified_at: rows[0].verified_at ? new Date(rows[0].verified_at as any) : null,
      };
    } catch (error) {
      console.error("Failed to get pickup code:", error);
      return undefined;
    }
  }

  public async markPickupCodeVerified(claimId: string): Promise<void> {
    try {
      await drizzleDb
        .update(claimPickupCodesTable)
        .set({ verified_at: new Date() })
        .where(eq(claimPickupCodesTable.claim_id, claimId));
    } catch (error) {
      console.error("Failed to mark pickup code verified:", error);
    }
  }

  public async setHandoverPhoto(claimId: string, photoUrl: string): Promise<void> {
    try {
      await drizzleDb
        .update(claimsTable)
        .set({ handover_photo_url: photoUrl })
        .where(eq(claimsTable.id, claimId));
    } catch (error) {
      console.error("Failed to set handover photo:", error);
      throw new Error("Failed to save handover evidence photo.");
    }
  }

  // P1: data retention — see docs/DATA_RETENTION_POLICY.md. Finds
  // completed claims whose handover evidence photo has outlived its
  // documented retention window (default 2 years past release), so it can
  // be purged by handoverEvidenceRetentionSweep in server.ts. Restricted
  // to status='released' specifically: a claim under dispute, still
  // pending settlement, or otherwise not in its final resolved state is
  // never eligible, regardless of how old updated_at looks — 'released'
  // is a terminal status this codebase doesn't further mutate except via
  // the ratings flag (which doesn't touch updated_at), so updated_at is a
  // reliable proxy for "when this claim was released".
  public async getClaimsWithExpiredHandoverPhotos(retentionDays: number): Promise<string[]> {
    try {
      const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
      const rows = await drizzleDb
        .select({
          id: claimsTable.id,
          item_id: claimsTable.item_id,
          handover_photo_url: claimsTable.handover_photo_url,
        })
        .from(claimsTable)
        .where(and(
          eq(claimsTable.status, 'released'),
          isNotNull(claimsTable.handover_photo_url),
          lte(claimsTable.updated_at, cutoff),
        ));
      // Resolve the linked item rows separately rather than relying on a joined
      // projection: the in-memory test adapter and PostgreSQL must apply the
      // same hold rule. Empty candidate sets avoid an invalid IN () query.
      const itemIds = [...new Set(rows.map(row => row.item_id).filter((id): id is string => Boolean(id)))];
      const linkedItems = itemIds.length
        ? await drizzleDb
            .select({ id: itemsTable.id, status: itemsTable.status })
            .from(itemsTable)
            .where(inArray(itemsTable.id, itemIds))
        : [];
      const itemStatuses = new Map(linkedItems.map(item => [item.id, item.status]));
      // Evidence remains preserved while the associated item is under a
      // suspected-stolen or legal hold, even if the claim is otherwise terminal.
      // A purged marker is also excluded to prevent repeated audit entries.
      return rows
        .filter(row => row.handover_photo_url !== 'DELETED-PER-RETENTION-POLICY')
        .filter(row => {
          const status = row.item_id ? itemStatuses.get(row.item_id) : null;
          return status !== 'legal_hold' && status !== 'suspected_stolen';
        })
        .map(row => row.id);
    } catch (error) {
      console.error("Failed to query claims with expired handover photos:", error);
      return [];
    }
  }

  // Purges (does not merely null out silently) an expired handover photo —
  // replaces the URL with an explicit marker, matching the pattern
  // purgeUserData already uses for finder photo_url, so it's visible in
  // any admin view that this field is intentionally empty due to
  // retention policy rather than a data-integrity bug.
  public async purgeHandoverPhoto(claimId: string): Promise<void> {
    try {
      await drizzleDb.transaction(async (tx) => {
        const claimRows = await tx
          .select({ item_id: claimsTable.item_id })
          .from(claimsTable)
          .where(eq(claimsTable.id, claimId))
          .for('update');
        const itemId = claimRows[0]?.item_id;
        if (!itemId) return;
        const itemRows = await tx
          .select({ status: itemsTable.status })
          .from(itemsTable)
          .where(eq(itemsTable.id, itemId))
          .for('update');
        const status = itemRows[0]?.status;
        // Re-check under row locks: a legal hold may have been placed after
        // the daily eligibility query but before this purge executes.
        if (!status || status === 'legal_hold' || status === 'suspected_stolen') return;
        await tx
          .update(claimsTable)
          .set({ handover_photo_url: 'DELETED-PER-RETENTION-POLICY' })
          .where(eq(claimsTable.id, claimId));
      });
    } catch (error) {
      console.error("Failed to purge handover photo:", error);
      throw new Error("Failed to purge expired handover evidence photo.");
    }
  }

  // Get admin user by username
  public async getAdminByUsername(username: string): Promise<AdminUser | null> {
    try {
      const rows = await drizzleDb
        .select()
        .from(adminUsersTable)
        .where(eq(adminUsersTable.username, username));
      if (rows.length === 0) {
        return null;
      }
      return parseAdminUser(rows[0]);
    } catch (error) {
      console.error("Failed to get admin by username:", error);
      return null;
    }
  }

  // Session-revocation: bumps token_version, immediately invalidating every
  // previously-issued JWT for this admin account regardless of remaining
  // expiry — see the comment on admin_users.token_version in schema.ts.
  // Call this on any security-sensitive change to the account (2FA
  // disabled, password changed, account suspended, etc.). Read-then-write
  // rather than a raw SQL increment expression, matching the pattern used
  // elsewhere in this file (e.g. rateAgent) — this codebase's in-memory
  // test-mock query engine doesn't reliably support every drizzle sql`...`
  // arithmetic expression, so plain values keep this portable and testable.
  public async bumpAdminTokenVersion(username: string): Promise<void> {
    try {
      const rows = await drizzleDb
        .select()
        .from(adminUsersTable)
        .where(eq(adminUsersTable.username, username));
      if (rows.length === 0) return;
      const currentVersion = rows[0].token_version ?? 1;
      await drizzleDb
        .update(adminUsersTable)
        .set({ token_version: currentVersion + 1 })
        .where(eq(adminUsersTable.username, username));
    } catch (error) {
      console.error("Failed to bump admin token version:", error);
      throw new Error("Failed to revoke existing admin sessions.", { cause: error });
    }
  }

  // Create an admin user
  public async createAdminUser(id: string, username: string, passwordHash: string, fullName: string): Promise<AdminUser> {
    try {
      const rows = await drizzleDb
        .insert(adminUsersTable)
        .values({
          id,
          username,
          password_hash: passwordHash,
          full_name: fullName,
          is_active: true,
        })
        .returning();
      return parseAdminUser(rows[0]);
    } catch (error) {
      console.error("Failed to create admin user:", error);
      throw new Error("Failed to create admin user.");
    }
  }

  // ONE-TIME provisioning of the SECOND administrator, called only from
  // POST /api/admin/provision-admin behind authenticateJWT and
  // requireCurrentAdminSession (caller is an authenticated admin with a
  // CURRENT session — password + 2FA already passed at login).
  //
  // NOT a general admin-registration flow: it succeeds ONLY when exactly one
  // administrator exists (the bootstrap administrator from ADMIN_INITIAL_*)
  // AND the caller is that administrator. After a second administrator exists
  // the gate closes with 409 provisioning_closed forever.
  //
  // The count check, duplicate check, insert and audit record run in ONE
  // drizzle transaction (logAuditInTx): the new account and its audit row
  // commit or roll back together; an advisory lock serialises concurrent
  // attempts.
  //
  // CREDENTIAL-SAFE: the audit row names the actor and the new account's
  // username/full name only — no password, TOTP secret, recovery code or
  // session token is ever logged or returned. Password is bcrypt (12 rounds,
  // as in seedAdminUser()), hashed outside the transaction.
  //
  // SESSION POLICY: no session is minted for the new account and NO existing
  // session is revoked — provisioning a colleague changes no existing
  // administrator account, so nobody's token_version is bumped.
  public async provisionSecondAdmin(params: {
    actorUsername: string;
    username: string;
    password: string;
    fullName: string;
  }): Promise<{
    id: string;
    username: string;
    full_name: string;
    created_at: string;
    is_active: boolean;
    totp_enabled: boolean;
    token_version: number;
  }> {
    const { actorUsername, username, password, fullName } = params;
    if (!username || typeof username !== 'string' || !username.trim()) throw new ProvisionAdminError(400, 'username_required', 'A username is required.');
    if (username.length > 50) throw new ProvisionAdminError(400, 'username_too_long', 'The username must be at most 50 characters.');
    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) throw new ProvisionAdminError(400, 'full_name_required', 'A full name is required.');
    if (fullName.length > 100) throw new ProvisionAdminError(400, 'full_name_too_long', 'The full name must be at most 100 characters.');
    if (!password || typeof password !== 'string' || password.length === 0) throw new ProvisionAdminError(400, 'password_required', 'A password is required.');
    if (password.length > 200) throw new ProvisionAdminError(400, 'password_too_long', 'The password must be at most 200 characters.');
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    let inserted: { id: string; username: string; full_name: string; created_at: string; is_active: boolean; totp_enabled: boolean; token_version: number } | undefined;
    try {
      inserted = await drizzleDb.transaction(async (tx: any) => {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(${PROVISION_ADMIN_ADVISORY_LOCK_KEY})`);
        const admins = await tx.select().from(adminUsersTable);
        if (admins.length === 0) throw new ProvisionAdminError(409, 'no_bootstrap_admin', 'No bootstrap administrator exists to authorize provisioning a second account.');
        if (admins.length !== 1) throw new ProvisionAdminError(409, 'provisioning_closed', 'Provisioning is closed: a second administrator already exists.');
        if (!admins[0] || String(admins[0].username) !== String(actorUsername)) throw new ProvisionAdminError(403, 'not_the_bootstrap_administrator', 'Only the bootstrap administrator can provision the second account.');
        const existing = await tx.select().from(adminUsersTable).where(eq(adminUsersTable.username, username));
        if (existing.length > 0) throw new ProvisionAdminError(409, 'admin_username_exists', 'An administrator with that username already exists.');
        const id = 'ADM-' + Math.random().toString(36).substring(2, 11).toUpperCase();
        const now = new Date().toISOString();
        const rows = await tx.insert(adminUsersTable).values({ id, username, password_hash: passwordHash, full_name: fullName, is_active: true }).returning();
        if (!rows[0]) throw new ProvisionAdminError(500, 'insert_failed', 'Failed to create the administrator account.');
        await this.logAuditInTx(tx, actorUsername, 'PROVISION_ADMIN', 'Provisioned second administrator username=' + username + ' full_name=' + fullName + ' by bootstrap administrator ' + actorUsername + '. No credentials were recorded.');
        return {
          id: rows[0].id, username: rows[0].username, full_name: rows[0].full_name,
          created_at: rows[0].created_at ? new Date(rows[0].created_at).toISOString() : now,
          is_active: true, totp_enabled: false, token_version: rows[0].token_version ?? 1,
        };
      });
    } catch (error) {
      if (error instanceof ProvisionAdminError) throw error;
      const cause = (error as any)?.cause;
      const message = error instanceof Error ? error.message : String(error);
      if ((error as any)?.code === '23505' || cause?.code === '23505' || /duplicate key|unique constraint|username/i.test(message)) throw new ProvisionAdminError(409, 'admin_username_exists', 'An administrator with that username already exists.');
      console.error("Failed to provision second administrator:", error);
      throw new Error("Failed to provision second administrator.", { cause: error });
    }
    return inserted!;
  }

  // Update admin user's last login timestamp
  public async updateAdminLastLogin(id: string): Promise<void> {
    try {
      await drizzleDb
        .update(adminUsersTable)
        .set({ last_login_at: new Date() })
        .where(eq(adminUsersTable.id, id));
    } catch (error) {
      console.error("Failed to update admin last login:", error);
    }
  }

  // Stages a freshly-generated TOTP secret for an admin who has started (or
  // re-started) 2FA enrollment. Writes ONLY the pending column — it never touches
  // the ACTIVE totp_secret or totp_enabled. That separation is the fix for the
  // silent-downgrade finding: an authenticated admin session calling /setup can
  // no longer disable or replace live 2FA just by starting enrollment; the active
  // secret is only ever replaced once a NEW secret is actually confirmed
  // (promotePendingAdminTotpSecret). The value passed in is ALREADY encrypted
  // (encryptTOTPSecret) before it reaches this layer.
  public async setAdminPendingTotpSecret(adminId: string, encryptedPendingSecret: string): Promise<void> {
    try {
      await drizzleDb
        .update(adminUsersTable)
        .set({ totp_pending_secret: encryptedPendingSecret, totp_pending_created_at: new Date() })
        .where(eq(adminUsersTable.id, adminId));
    } catch (error) {
      console.error("Failed to stage admin TOTP pending secret:", error);
      throw new Error("Failed to stage admin TOTP pending secret.");
    }
  }

  // Discards any staged, unconfirmed enrollment secret. Never touches the active
  // secret, so abandoning a setup can never affect working 2FA.
  public async clearAdminPendingTotpSecret(adminId: string): Promise<void> {
    try {
      await drizzleDb
        .update(adminUsersTable)
        .set({ totp_pending_secret: null, totp_pending_created_at: null })
        .where(eq(adminUsersTable.id, adminId));
    } catch (error) {
      console.error("Failed to clear admin TOTP pending secret:", error);
      throw new Error("Failed to clear admin TOTP pending secret.");
    }
  }

  // Confirms a staged enrollment: the CALLER has already verified a real TOTP
  // code against the pending secret. Promotes the pending value to the active
  // secret, sets totp_enabled, and clears the pending slot — in ONE statement.
  //
  // The WHERE clause is a compare-and-swap on the pending value the caller
  // validated: if a concurrent /setup (or a disable) changed or cleared the
  // pending secret between the caller's read and this write, zero rows match and
  // this returns false so the caller refuses the confirmation rather than
  // promoting a secret it never verified.
  public async promotePendingAdminTotpSecret(adminId: string, expectedEncryptedPendingSecret: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(adminUsersTable)
        .set({
          totp_secret: expectedEncryptedPendingSecret,
          totp_enabled: true,
          totp_pending_secret: null,
          totp_pending_created_at: null,
        })
        .where(and(
          eq(adminUsersTable.id, adminId),
          eq(adminUsersTable.totp_pending_secret, expectedEncryptedPendingSecret),
        ))
        .returning({ id: adminUsersTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to promote admin TOTP pending secret:", error);
      throw new Error("Failed to promote admin TOTP pending secret.");
    }
  }

  // Lets an admin turn 2FA back off (e.g. lost device) — requires the
  // caller (server.ts route) to have already re-verified the admin's
  // password before calling this, same as any other sensitive account
  // change.
  public async disableAdminTotp(adminId: string): Promise<void> {
    try {
      // Clears the active secret AND any staged enrollment, and sets
      // totp_enabled false. Recovery codes are removed separately by the caller
      // (deleteAdminRecoveryCodes); the FK ON DELETE CASCADE also covers a
      // deleted admin account.
      await drizzleDb
        .update(adminUsersTable)
        .set({
          totp_enabled: false,
          totp_secret: null,
          totp_pending_secret: null,
          totp_pending_created_at: null,
        })
        .where(eq(adminUsersTable.id, adminId));
    } catch (error) {
      console.error("Failed to disable admin TOTP:", error);
      throw new Error("Failed to disable admin TOTP.");
    }
  }

  // --- ADMIN 2FA RECOVERY CODES -------------------------------------------
  // Replaces an admin's entire recovery-code set with freshly hashed codes.
  // Called only after a successful 2FA enrollment confirmation. Delete-then-
  // insert is deliberate: a new enrollment must invalidate every code issued for
  // the previous secret. Hashes are produced by services/totpRecoveryCodes.ts;
  // this layer never sees a plaintext code.
  public async replaceAdminRecoveryCodes(adminId: string, codeHashes: string[]): Promise<void> {
    try {
      await drizzleDb
        .delete(adminRecoveryCodesTable)
        .where(eq(adminRecoveryCodesTable.admin_id, adminId));
      for (const codeHash of codeHashes) {
        await drizzleDb.insert(adminRecoveryCodesTable).values({
          id: "ARC-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          admin_id: adminId,
          code_hash: codeHash,
          used_at: null,
          created_at: new Date(),
        });
      }
    } catch (error) {
      console.error("Failed to replace admin recovery codes:", error);
      throw new Error("Failed to replace admin recovery codes.");
    }
  }

  // Returns only the still-unused recovery codes for an admin (id + hash). Used
  // by the login path to compare a presented code against candidate hashes.
  public async getUnusedAdminRecoveryCodes(adminId: string): Promise<Array<{ id: string; code_hash: string }>> {
    try {
      const rows = await drizzleDb
        .select({ id: adminRecoveryCodesTable.id, code_hash: adminRecoveryCodesTable.code_hash })
        .from(adminRecoveryCodesTable)
        .where(and(eq(adminRecoveryCodesTable.admin_id, adminId), isNull(adminRecoveryCodesTable.used_at)));
      return rows as Array<{ id: string; code_hash: string }>;
    } catch (error) {
      console.error("Failed to load admin recovery codes:", error);
      return [];
    }
  }

  // Atomically consumes (marks used) a recovery code. The WHERE clause requires
  // used_at to still be NULL, so this is a compare-and-swap: under two concurrent
  // redemptions of the same code, exactly one UPDATE matches a row and returns
  // true; the other sees zero rows and returns false. That is what makes a code
  // single-use even without a transaction around the whole login flow.
  public async consumeAdminRecoveryCode(id: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(adminRecoveryCodesTable)
        .set({ used_at: new Date() })
        .where(and(eq(adminRecoveryCodesTable.id, id), isNull(adminRecoveryCodesTable.used_at)))
        .returning({ id: adminRecoveryCodesTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to consume admin recovery code:", error);
      return false;
    }
  }

  // Removes every recovery code for an admin. Called when 2FA is disabled so a
  // stale code can never outlive the enrollment it was issued for.
  public async deleteAdminRecoveryCodes(adminId: string): Promise<void> {
    try {
      await drizzleDb
        .delete(adminRecoveryCodesTable)
        .where(eq(adminRecoveryCodesTable.admin_id, adminId));
    } catch (error) {
      console.error("Failed to delete admin recovery codes:", error);
      throw new Error("Failed to delete admin recovery codes.");
    }
  }

  // Check if any admin users exist in the database
  public async isAdminTableEmpty(): Promise<boolean> {
    try {
      const rows = await drizzleDb.select().from(adminUsersTable).limit(1);
      return rows.length === 0;
    } catch (error) {
      console.error("Failed to check if admin_users is empty:", error);
      return false; // Safe fallback to avoid seed collisions on connection issues
    }
  }

  // Kenya Data Protection Act 2019 Section 40 erasure process
  public async purgeUserData(phone: string): Promise<void> {
    try {
      // 1. Scrub claims reported by this phone (anonymize owner PII)
      await drizzleDb
        .update(claimsTable)
        .set({
          owner_phone: "[REDACTED-DPA-2019]",
          owner_email: null,
          owner_id_proof_url: null,
          owner_identifying_details: "Erasure completed per Section 40 of Kenya DPA 2019."
        })
        .where(eq(claimsTable.owner_phone, phone));

      // 2. Scrub customer account for this phone
      await drizzleDb
        .update(customersTable)
        .set({
          full_name: "[REDACTED-DPA-2019]",
          status: "suspended"
        })
        .where(eq(customersTable.phone, phone));

      // 2b. Remove this account's explicit claim links.
      //
      // The LINKS are account-identity data, so they are erased with the
      // account — otherwise an erased/suspended account would keep a residual
      // pointer into claims. The CLAIMS themselves are deliberately NOT
      // deleted: step 1 above only redacts the owner PII on them, and the
      // claim's lifecycle + financial record is independently retained per
      // docs/DATA_RETENTION_POLICY.md (payment records 7 years, audit log 7
      // years never anonymised). Removing the relationship is what the erasure
      // requires; destroying the claim would be a retention violation.
      const erasedCustomerForLinks = await this.getCustomerByPhone(phone);
      if (erasedCustomerForLinks) {
        await drizzleDb
          .delete(customerClaimLinksTable)
          .where(eq(customerClaimLinksTable.customer_id, erasedCustomerForLinks.id));
      }

      // 3. Scrub finder personal details on items reported by this phone
      await drizzleDb
        .update(itemsTable)
        .set({
          finder_phone: "[REDACTED-DPA-2019]",
          finder_email: null,
          photo_url: "DELETED-PER-USER-ERASURE-REQUEST"
        })
        .where(eq(itemsTable.finder_phone, phone));

      // 3. Clear reputation entries for this phone
      await drizzleDb
        .delete(phoneReputationsTable)
        .where(eq(phoneReputationsTable.phone_number, phone));

      // 4. Clear strike entries for this phone
      await drizzleDb
        .delete(claimPaymentStrikesTable)
        .where(eq(claimPaymentStrikesTable.phone_number, phone));

      console.log(`[DPA ERASURE] Personal data associated with phone ${maskPhoneForLog(phone)} successfully purged.`);
    } catch (error) {
      console.error("[DPA ERASURE ERROR] Failed to purge user data:", error);
      throw new Error("Failed to execute data erasure request on database.");
    }
  }

  // --- CUSTOMER ACCOUNT FOUNDATION ---
  // Customer identity is deliberately separate from claim ownership evidence.
  // These methods back /api/customer/* only; they never read or mutate claims,
  // payments, escrow, refunds or strikes.

  public async getCustomerByPhone(phone: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb.select().from(customersTable).where(eq(customersTable.phone, phone));
      return rows[0];
    } catch (error) {
      console.error("Failed to get customer by phone:", error);
      return undefined;
    }
  }

  public async getCustomerById(id: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb.select().from(customersTable).where(eq(customersTable.id, id));
      return rows[0];
    } catch (error) {
      console.error("Failed to get customer by id:", error);
      return undefined;
    }
  }

  // Idempotent on the normalized phone: if an account already exists it is
  // returned instead of creating a second one. The pre-check is backed by the
  // DB-level uq_customers_phone unique index, so a concurrent insert loses the
  // race and re-reads the winner rather than duplicating an account.
  public async createCustomer(id: string, fullName: string, phone: string): Promise<any> {
    try {
      const existing = await this.getCustomerByPhone(phone);
      if (existing) return existing;
      const rows = await drizzleDb
        .insert(customersTable)
        .values({ id, full_name: fullName, phone, status: 'active' })
        .returning();
      return rows[0];
    } catch (error) {
      const raced = await this.getCustomerByPhone(phone);
      if (raced) return raced;
      console.error("Failed to create customer:", error);
      throw new Error("Failed to create customer account.");
    }
  }

  public async updateCustomerStatus(id: string, status: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(customersTable)
        .set({ status, updated_at: new Date() })
        .where(eq(customersTable.id, id))
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to update customer status:", error);
      return false;
    }
  }

  // -----------------------------------------------------------------------
  // N3 — CUSTOMER EMAIL ACTIVATION GATE.
  //
  // Grandfathering is deliberate and is the reason these helpers are additive
  // rather than replacements: every customer that existed before N3 has
  // email = NULL, email_verified_at = NULL and status = 'active'. Nothing here
  // reads, rewrites, backfills or deactivates such a row. Existing accounts
  // keep authenticating exactly as before.
  // -----------------------------------------------------------------------

  /**
   * Case-insensitive email lookup.
   *
   * The comparison itself is an exact match on the NORMALIZED value rather
   * than a `lower(email) = lower($1)` SQL expression. That is not a shortcut:
   * the only writer of this column, createCustomerPendingActivation, already
   * stores a trimmed, lower-cased address, so every stored value is normalized
   * and an equality comparison on the normalized input is exactly equivalent.
   * Keeping the normalization in one place is what makes that true, and it also
   * keeps this query a plain indexed equality against uq_customers_email.
   *
   * N2's uniqueness index is PARTIAL (WHERE email IS NOT NULL), so an unlimited
   * number of grandfathered NULL-email accounts remain valid and only non-null
   * emails can collide.
   */
  public async getCustomerByEmail(email: string): Promise<any | undefined> {
    try {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized) return undefined;
      const rows = await drizzleDb
        .select()
        .from(customersTable)
        .where(eq(customersTable.email, normalized))
        .limit(1);
      return rows[0];
    } catch (error) {
      console.error("Failed to read customer by email:", error);
      return undefined;
    }
  }

  /**
   * Creates a customer in the INACTIVE state with an unverified email.
   *
   * Unlike the original createCustomer (which defaults status to 'active' and
   * is still used by the grandfathered login path), this is the only place a
   * NEW account is created, and it can never produce an active account: the
   * activation endpoint is the single writer of `status = 'active'`.
   *
   * The partial unique index on email raises a 23505 when the address is
   * already taken; that is surfaced to the caller rather than swallowed.
   */
  public async createCustomerPendingActivation(
    id: string,
    fullName: string,
    phone: string,
    email: string
  ): Promise<any> {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rows = await drizzleDb
      .insert(customersTable)
      .values({
        id,
        full_name: fullName,
        phone,
        status: 'pending_activation',
        email: normalizedEmail,
        email_verified_at: null,
      })
      .returning();
    return rows[0];
  }

  /**
   * Issues an activation token. Only `tokenHash` is ever persisted — the
   * plaintext exists solely long enough to build the emailed link and is not
   * returned here, so it cannot reach an audit row or a log by accident.
   */
  public async createAccountActivationToken(
    id: string,
    accountType: string,
    accountId: string,
    purpose: string,
    tokenHash: string,
    expiresAt: Date
  ): Promise<any> {
    try {
      const rows = await drizzleDb
        .insert(accountActivationTokensTable)
        .values({
          id,
          account_type: accountType,
          account_id: accountId,
          purpose,
          token_hash: tokenHash,
          expires_at: expiresAt,
          consumed_at: null,
        })
        .returning();
      return rows[0];
    } catch (error) {
      console.error("Failed to create account activation token:", error);
      throw new Error("Failed to create account activation token.");
    }
  }

  public async getAccountActivationTokenByHash(tokenHash: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(accountActivationTokensTable)
        .where(eq(accountActivationTokensTable.token_hash, tokenHash))
        .limit(1);
      return rows[0];
    } catch (error) {
      console.error("Failed to read account activation token:", error);
      return undefined;
    }
  }

  /**
   * ATOMIC single-use consumption.
   *
   * The guard lives in the WHERE clause, not in a prior SELECT: the row is
   * updated only while it is still UNCONSUMED and still UNEXPIRED. Two
   * concurrent redemptions of the same token therefore produce exactly one
   * true — the loser updates zero rows. A read-then-write implementation
   * would let both requests pass the check and both activate.
   *
   * Returns true only for the caller that actually consumed it.
   */
  public async consumeAccountActivationToken(id: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(accountActivationTokensTable)
        .set({ consumed_at: new Date() })
        .where(
          and(
            eq(accountActivationTokensTable.id, id),
            isNull(accountActivationTokensTable.consumed_at),
            sql`${accountActivationTokensTable.expires_at} > now()`
          )
        )
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to consume account activation token:", error);
      return false;
    }
  }

  /**
   * Marks the email verified AND activates the account in ONE statement, and
   * only from the pre-activation state. Both halves are in the same WHERE
   * clause so a second activation attempt — or any call against an account
   * that was never pending — updates nothing.
   */
  public async activateCustomerAccount(id: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(customersTable)
        .set({
          email_verified_at: new Date(),
          status: 'active',
          updated_at: new Date(),
        })
        .where(
          and(
            eq(customersTable.id, id),
            eq(customersTable.status, 'pending_activation'),
            isNull(customersTable.email_verified_at)
          )
        )
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to activate customer account:", error);
      return false;
    }
  }


  // --- SMS RATE LIMITING (N6) ---

  /**
   * Durable, true-rolling-window admission control. Returns whether ONE more
   * request may proceed for this bucket, and if not, when the next slot frees.
   *
   * THE ALGORITHM, and why it is one statement per slot:
   *
   *   For slot 1, then 2, then 3:
   *     UPDATE ... SET slot_n_at = now
   *      WHERE bucket_key = $1 AND (slot_n_at IS NULL OR slot_n_at < $windowStart)
   *      RETURNING bucket_key
   *
   * A returned row means this caller OWNS that slot. An empty result means
   * someone else owns it, so the caller falls through to the next slot and
   * tries again. After three empty results every slot holds a hit that is still
   * inside the window, which is exactly the definition of "quota exhausted".
   *
   * WHY NOT CHECK-THEN-INSERT: `SELECT count() ... if (count < 3) INSERT` lets N
   * concurrent callers all read 2 and all insert, so the quota is exceeded by
   * exactly the concurrency it was meant to bound. Here the UPDATE's WHERE
   * clause is the gate and the database serialises it, so the outcome is
   * identical across multiple application instances.
   *
   * WHY THREE TIMESTAMPS: it makes the window ROLLING. A counter reset when
   * `window_start + window` elapses is a tumbling window — 3 at 10:00:01 and 3
   * more at 10:10:01 is 6 messages in two seconds. Here each hit ages out
   * independently, so "at most 3 in any 10 minutes" is literally true.
   */
  public async consumeSmsRateLimitSlot(
    bucketKey: string,
    limit: number,
    windowMs: number
  ): Promise<{ allowed: boolean; retryAfterSeconds: number; used: number }> {
    const now = new Date();
    const windowStart = new Date(now.getTime() - windowMs);
    const slots = ['slot_1_at', 'slot_2_at', 'slot_3_at'].slice(0, Math.max(1, limit));

    // Ensure the row exists. A 23505 here simply means a concurrent request won
    // the race to create it, which is a perfectly good outcome.
    try {
      await drizzleDb.insert(smsRateLimitBucketsTable).values({ bucket_key: bucketKey });
    } catch (error: any) {
      if (!isUniqueViolation(error)) {
        // A create failure must not silently disable the limit. Fail CLOSED: an
        // unlimitable request is worse than a refused one.
        console.error('[SMS RATE LIMIT] Failed to ensure bucket row:', error);
        return { allowed: false, retryAfterSeconds: Math.ceil(windowMs / 1000), used: limit };
      }
      // 23505: the row already exists, which is the normal case for every
      // request after the first. Not an error.
    }

    // TWO GUARDS PER SLOT, not one compound `slot IS NULL OR slot < window`.
    // Each is a plain AND, so neither the statement nor its result depends on
    // AND/OR precedence being interpreted identically everywhere — a subtlety
    // that a test double and production Postgres need not agree on, and which
    // would make the admission decision unreadable. Both are single guarded
    // statements, so the concurrency property is unchanged: the database still
    // decides which caller wins the slot.
    // A guarded UPDATE per slot, with TWO guards each.
    //
    // The slot is addressed by its COLUMN NAME string, which is what every other
    // writer in this file does (`set({ status: ..., verified_at: ... })`).
    // Passing the Drizzle column object under a computed key does NOT work:
    // JavaScript coerces it with String(), and a column stringifies to
    // "[object Object]", so the assignment is silently dropped, the row never
    // records the hit, and the limit never binds.
    //
    // Each guard is a plain AND rather than one compound `IS NULL OR < window`,
    // so admission does not depend on AND/OR precedence being read identically
    // everywhere. Concurrency is still resolved by the DATABASE: two callers
    // racing for one slot produce exactly one RETURNING row.
    const claim = async (slot: string, isFree: (c: any) => any): Promise<boolean> => {
      const column = (smsRateLimitBucketsTable as any)[slot];
      const rows = await drizzleDb
        .update(smsRateLimitBucketsTable)
        .set({ [slot]: now, updated_at: now } as any)
        .where(and(eq(smsRateLimitBucketsTable.bucket_key, bucketKey), isFree(column)))
        .returning({ key: smsRateLimitBucketsTable.bucket_key });
      return rows.length > 0;
    };

    const isUnset = (c: any) => isNull(c);
    const hasAgedOut = (c: any) => lt(c, windowStart);

    for (const slot of slots) {
      try {
        // 1. Never-used slot.
        if (await claim(slot, isUnset)) return { allowed: true, retryAfterSeconds: 0, used: 0 };
        // 2. Slot whose previous hit has aged out of the window — the part that
        //    makes this a ROLLING window rather than a fixed clock bucket.
        if (await claim(slot, hasAgedOut)) return { allowed: true, retryAfterSeconds: 0, used: 0 };
      } catch (error) {
        console.error('[SMS RATE LIMIT] Slot admission failed:', error);
        return { allowed: false, retryAfterSeconds: Math.ceil(windowMs / 1000), used: limit };
      }
    }

    // Quota exhausted. Report when the OLDEST in-window hit frees its slot, which
    // is the first moment another request could legitimately be admitted.
    const current = await this.getSmsRateLimitBucket(bucketKey);
    const hits = (current ? [current.slot_1_at, current.slot_2_at, current.slot_3_at] : [])
      .filter((value): value is Date => value instanceof Date && value.getTime() > windowStart.getTime())
      .map((value) => value.getTime())
      .sort((a, b) => a - b);
    const oldest = hits.length > 0 ? hits[0] : now.getTime() + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now.getTime()) / 1000));
    return { allowed: false, retryAfterSeconds, used: hits.length };
  }

  /** Test/inspection helper: the raw bucket row. Never contains a raw identity. */
  public async getSmsRateLimitBucket(bucketKey: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(smsRateLimitBucketsTable)
        .where(eq(smsRateLimitBucketsTable.bucket_key, bucketKey))
        .limit(1);
      return rows[0];
    } catch (error) {
      console.error('[SMS RATE LIMIT] Failed to read bucket:', error);
      return undefined;
    }
  }

  // --- AGENT EMAIL ACTIVATION (N4) ---

  /**
   * N4 — marks an AGENT's email verified, and NOTHING ELSE.
   *
   * THE DELIBERATE OMISSION IS THE POINT. Unlike activateCustomerAccount(),
   * this does NOT write `status`. Business approval is a separate axis owned
   * exclusively by approveAgent()/suspendAgent(), and conflating the two would
   * let anyone who can receive an email promote themselves to an approved
   * Return4me agent — a materially stronger claim than proving they own a
   * mailbox, and one an admin must still make deliberately.
   *
   *   pending   + verified  -> still pending, still blocked
   *   active    + verified  -> actionable
   *   suspended + verified  -> still blocked
   *
   * The write is a compare-and-swap guarded on the column still being NULL, so
   * a second redemption of the same account — or any call against an agent that
   * was never unverified — updates nothing and returns false. Same shape as
   * every other guarded writer in this file.
   */
  public async verifyAgentEmail(agentId: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(agentsTable)
        .set({ email_verified_at: new Date() })
        .where(and(eq(agentsTable.id, agentId), isNull(agentsTable.email_verified_at)))
        .returning({ id: agentsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to verify agent email:", error);
      return false;
    }
  }

  /**
   * N4 — the agent equivalent of getCustomerByEmail, used only to give a
   * duplicate registration a clean 409 before the insert races the unique
   * index. Equality is on the already-normalized stored value, which is exact
   * for the same reason the customers lookup is.
   */
  public async getAgentByEmail(email: string): Promise<Agent | undefined> {
    try {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized) return undefined;
      const rows = await drizzleDb
        .select()
        .from(agentsTable)
        .where(eq(agentsTable.contact_email, normalized))
        .limit(1);
      return rows.length > 0 ? parseAgent(rows[0]) : undefined;
    } catch (error) {
      console.error("Failed to get agent by email:", error);
      return undefined;
    }
  }

  // --- NOTIFICATION EVENTS (N5) ---
  //
  // The N2 table existed with no production writer. These are the first, and
  // they are deliberately narrow: one insert-or-return-existing (idempotency),
  // one accept, one failure. No retry scheduler, no fallback creation — N9 owns
  // fallback, and nothing here loops.
  //
  // NOTHING IN THIS SECTION EVER ACCEPTS A MESSAGE BODY. The only fields written
  // are the event's identity, its opaque recipient reference and its lifecycle
  // status. A notification_events row is a permanent operational record, and an
  // activation email body contains a live activation link — so there is no
  // parameter through which a caller could persist one even by mistake.

  /**
   * Create the durable record for a logical notification, or return the existing
   * one if this idempotency key has been seen before.
   *
   * The pre-check plus the 23505 handler is the whole design, and BOTH halves are
   * required: the pre-check makes the common duplicate fast and quiet, and the
   * 23505 handler is what makes it correct when two requests race, which an
   * application-level check alone cannot do. `inserted` is reported so a caller
   * can tell "I created this event" from "this event already existed" — which is
   * the distinction N6's SMS idempotency will be built on.
   */
  public async createNotificationEvent(params: {
    eventType: string;
    channel: 'sms' | 'email';
    provider?: string | null;
    idempotencyKey: string;
    recipientReference: string;
    // N9. Both are policy, not content: an opaque domain id used to re-resolve
    // the recipient and body at retry time, and whether the event is retryable
    // at all. Neither is a recipient, a secret, or rendered content.
    businessReference?: string | null;
    retryClass?: 'reconstructable' | 'not_retryable' | null;
  }): Promise<{ event: any; inserted: boolean }> {
    try {
      const existing = await this.getNotificationEventByIdempotencyKey(params.idempotencyKey);
      if (existing) return { event: existing, inserted: false };
    } catch (e) {
      // A read failure must not become a silent duplicate send. Fall through and
      // let the insert decide.
    }

    try {
      const rows = await drizzleDb
        .insert(notificationEventsTable)
        .values({
          id: 'NTF-' + Math.random().toString(36).substr(2, 12).toUpperCase(),
          event_type: params.eventType,
          channel: params.channel,
          provider: params.provider ?? null,
          idempotency_key: params.idempotencyKey,
          recipient_reference: params.recipientReference,
          status: 'pending',
          attempt_count: 0,
          // N9. Nullable on purpose: a historical row with NULL business_reference
          // is simply not retryable, which is what keeps pre-N9 rows safe.
          business_reference: params.businessReference ?? null,
          retry_class: params.retryClass ?? null,
          retry_attempt_count: 0,
          next_attempt_at: null,
        })
        .returning();
      return { event: rows[0], inserted: true };
    } catch (error: any) {
      // 23505: a concurrent dispatch of this same logical event won the race.
      // Return THEIR row — deduplication is the point, and sending again would
      // defeat the entire architecture.
      if (isUniqueViolation(error)) {
        const existing = await this.getNotificationEventByIdempotencyKey(params.idempotencyKey);
        if (existing) return { event: existing, inserted: false };
      }
      throw error;
    }
  }

  public async getNotificationEventByIdempotencyKey(idempotencyKey: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(notificationEventsTable)
        .where(eq(notificationEventsTable.idempotency_key, idempotencyKey))
        .limit(1);
      return rows[0];
    } catch (error) {
      console.error("Failed to read notification event:", error);
      return undefined;
    }
  }

  /**
   * Record provider ACCEPTANCE.
   *
   * `sent_at` is the moment the provider accepted the message, never the moment
   * the recipient received it — those are different facts and the column is
   * named for the one that can actually be proven. attempt_count is incremented
   * here rather than at creation so it counts real delivery attempts.
   */
  public async markNotificationEventAccepted(
    id: string,
    providerMessageId?: string | null
  ): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(notificationEventsTable)
        .set({
          status: 'sent',
          provider_message_id: providerMessageId ?? null,
          sent_at: new Date(),
          updated_at: new Date(),
          last_error: null,
        })
        .where(eq(notificationEventsTable.id, id))
        .returning({ id: notificationEventsTable.id });
      if (rows.length === 0) return false;
      await drizzleDb
        .update(notificationEventsTable)
        // Read-modify-write in JS, the idiom used elsewhere in this file
        // (incrementOtpAttempts, incrementClaimOtpAttempts). Both `sql`-template
        // arithmetic and a bare drizzle column silently produced NULL here,
        // which would have left attempt_count permanently unknown.
        .set({ attempt_count: await this.currentCount(notificationEventsTable.attempt_count, id) + 1 })
        .where(eq(notificationEventsTable.id, id));
      return true;
    } catch (error) {
      console.error("Failed to mark notification event accepted:", error);
      return false;
    }
  }

  /**
   * Record a delivery failure. `error` must already be sanitized and bounded by
   * the caller (see sanitizeProviderError) — this method deliberately does not
   * try to be safe about content, because a column cannot un-leak a secret.
   */
  public async markNotificationEventFailed(id: string, error: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(notificationEventsTable)
        .set({
          status: 'failed',
          last_error: error.slice(0, 200),
          updated_at: new Date(),
        })
        .where(eq(notificationEventsTable.id, id))
        .returning({ id: notificationEventsTable.id });
      return rows.length > 0;
    } catch (err) {
      console.error("Failed to mark notification event failed:", err);
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // N9 — NOTIFICATION FAILURE RECOVERY.
  //
  // Concurrency model: every mutation below is a SINGLE compare-and-swap UPDATE
  // whose WHERE clause names the exact state being transitioned out of. This is
  // the same idiom this codebase already uses in attemptClaimEscrowHold,
  // attemptSettlementRelease and claimSocialPublicationSlot — deliberately NOT
  // SELECT ... FOR UPDATE, which appears nowhere in this repository.
  //
  // Multi-instance safety comes from the database, not from any in-process lock:
  // two instances may SELECT the same due row, but only one can win the
  // transition, and only the winner is told it owns the retry.
  // ---------------------------------------------------------------------------

  public async getNotificationEventById(id: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(notificationEventsTable)
        .where(eq(notificationEventsTable.id, id))
        .limit(1);
      return rows[0];
    } catch (error) {
      console.error("Failed to read notification event by id:", error);
      return undefined;
    }
  }

  /**
   * N9 — reads one integer counter for a notification, treating NULL as 0.
   *
   * Exists so counter increments are done as an absolute value in JS rather
   * than as SQL arithmetic. Both `col + 1` passed as a bare drizzle column AND
   * the `sql` template form silently produced NULL against the sandbox database
   * this suite runs on, which would leave every counter permanently unknown.
   * Read-modify-write is the idiom already used by incrementOtpAttempts and
   * incrementClaimOtpAttempts in this file, so this introduces nothing new.
   */
  private async currentCount(column: any, id: string): Promise<number> {
    try {
      const rows = await drizzleDb
        .select({ value: column })
        .from(notificationEventsTable)
        .where(eq(notificationEventsTable.id, id))
        .limit(1);
      const raw = rows[0]?.value;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Mark a durable notification as DISPATCHING, before the provider is called.
   *
   * This is the write that makes 'sending' mean something. Without it a row is
   * indistinguishable whether it is about to be sent, is being sent, or was sent
   * and the process died before recording it — and the third case is exactly the
   * one that must never be blindly resent.
   */
  public async markNotificationEventSending(id: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(notificationEventsTable)
        .set({ status: 'sending', updated_at: new Date() })
        .where(and(
          eq(notificationEventsTable.id, id),
          eq(notificationEventsTable.status, 'pending'),
        ))
        .returning({ id: notificationEventsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to mark notification event sending:", error);
      return false;
    }
  }

  /**
   * Record a definite, classifiable failure and, when it is retryable, schedule
   * the next attempt.
   *
   * `nextAttemptAt` is supplied by the caller (which owns the backoff policy)
   * and is NULL for a terminal outcome, which is what permanently removes a row
   * from the sweep's selection set.
   */
  public async markNotificationEventFailedWithClass(
    id: string,
    error: string,
    status: 'retryable_failure' | 'permanent_failure' | 'unknown',
    nextAttemptAt: Date | null,
  ): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(notificationEventsTable)
        .set({
          status,
          last_error: error.slice(0, 200),
          next_attempt_at: nextAttemptAt,
          updated_at: new Date(),
        })
        .where(eq(notificationEventsTable.id, id))
        .returning({ id: notificationEventsTable.id });
      return rows.length > 0;
    } catch (err) {
      console.error("Failed to classify notification event failure:", err);
      return false;
    }
  }

  /**
   * N9 — the retry sweep's discovery + claim, as ONE statement.
   *
   * Claims every due retry and returns ONLY the rows this caller won. The WHERE
   * clause is the concurrency control: status='retryable_failure' AND
   * next_attempt_at <= now(). Two instances running this concurrently both see
   * the same due rows, but only one can perform each transition, so only one
   * ever receives an id and only one ever dispatches.
   *
   * next_attempt_at IS NULL for every historical row, and IS NULL for terminal
   * outcomes, so `lte` can never match either — legacy and terminal rows are
   * structurally unreachable by the sweep rather than excluded by a filter
   * someone could forget.
   */
  public async claimDueNotificationRetries(limit: number): Promise<string[]> {
    try {
      const dueRows = await drizzleDb
        .select({ id: notificationEventsTable.id })
        .from(notificationEventsTable)
        .where(and(
          eq(notificationEventsTable.status, 'retryable_failure'),
          lte(notificationEventsTable.next_attempt_at, new Date()),
        ))
        .limit(limit);

      if (dueRows.length === 0) return [];

      // THE claim. Selecting the due rows and then transitioning them are two
      // statements because the SELECT alone cannot claim anything — this UPDATE
      // is the compare-and-swap that decides ownership, and only the instance
      // whose statement actually changed a row receives its id.
      const claimed = await drizzleDb
        .update(notificationEventsTable)
        .set({ status: 'sending', updated_at: new Date() })
        .where(and(
          eq(notificationEventsTable.status, 'retryable_failure'),
          lte(notificationEventsTable.next_attempt_at, new Date()),
          inArray(notificationEventsTable.id, dueRows.map((r) => r.id)),
        ))
        .returning({ id: notificationEventsTable.id });
      return claimed.map((r) => r.id);
    } catch (error) {
      console.error("Failed to claim due notification retries:", error);
      return [];
    }
  }

  /**
   * N9 — claim ONE specific notification for retry, by id (operator action).
   *
   * The identical compare-and-swap as the sweep, so an operator pressing retry
   * while the sweep is mid-run still yields exactly one dispatch.
   */
  public async claimNotificationRetry(id: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(notificationEventsTable)
        .set({ status: 'sending', updated_at: new Date() })
        .where(and(
          eq(notificationEventsTable.id, id),
          eq(notificationEventsTable.status, 'retryable_failure'),
          lte(notificationEventsTable.next_attempt_at, new Date()),
        ))
        .returning({ id: notificationEventsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to claim notification retry:", error);
      return false;
    }
  }

  /**
   * Record the outcome of a RETRY attempt.
   *
   * Deliberately separate from markNotificationEventFailed: a retry increments
   * retry_attempt_count (attempts at retrying), not attempt_count (successful
   * provider acceptances). Conflating them would rewrite the meaning of a column
   * N5/N6/N7/N8 already depend on.
   *
   * Guarded on status='sending' so only the worker that WON the claim may write
   * the outcome — a losing worker's late write is rejected rather than corrupting
   * a row another instance now owns.
   */
  public async recordNotificationRetryOutcome(params: {
    id: string;
    accepted: boolean;
    providerMessageId?: string | null;
    error?: string | null;
    nextAttemptAt: Date | null;
  }): Promise<boolean> {
    try {
      if (params.accepted) {
        const rows = await drizzleDb
          .update(notificationEventsTable)
          .set({
            status: 'sent',
            provider_message_id: params.providerMessageId ?? null,
            sent_at: new Date(),
            updated_at: new Date(),
            last_error: null,
            next_attempt_at: null,
            retry_attempt_count: await this.currentCount(notificationEventsTable.retry_attempt_count, params.id) + 1,
          })
          .where(and(
            eq(notificationEventsTable.id, params.id),
            eq(notificationEventsTable.status, 'sending'),
          ))
          .returning({ id: notificationEventsTable.id });
        if (rows.length > 0) {
          await drizzleDb
            .update(notificationEventsTable)
            // SQL arithmetic must be expressed with `sql`, not by handing drizzle a
            // bare column object. The bare form silently wrote NULL, which would
            // have left attempt_count permanently unknown.
            .set({ attempt_count: sql`${notificationEventsTable.attempt_count} + 1` })
            .where(eq(notificationEventsTable.id, params.id));
          return true;
        }
        return false;
      }

      const rows = await drizzleDb
        .update(notificationEventsTable)
        .set({
          // No next attempt means the budget is exhausted: terminal, and
          // structurally invisible to the sweep because next_attempt_at is NULL.
          status: params.nextAttemptAt ? 'retryable_failure' : 'permanent_failure',
          last_error: (params.error ?? 'retry_failed').slice(0, 200),
          next_attempt_at: params.nextAttemptAt,
          updated_at: new Date(),
          retry_attempt_count: await this.currentCount(notificationEventsTable.retry_attempt_count, params.id) + 1,
        })
        .where(and(
          eq(notificationEventsTable.id, params.id),
          eq(notificationEventsTable.status, 'sending'),
        ))
        .returning({ id: notificationEventsTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to record notification retry outcome:", error);
      return false;
    }
  }

  /**
   * Operator list of notification failures. SAFE COLUMNS ONLY — this feeds an
   * admin view, so it selects explicitly rather than `select *`. There is no
   * body/subject/secret column to leak, and the MASKED recipient is included
   * precisely because it is the only recipient-derived value that exists.
   */
  public async listNotificationEventsByStatus(params: {
    statuses: string[];
    eventType?: string | null;
    channel?: string | null;
    limit: number;
  }): Promise<any[]> {
    try {
      const conditions = [inArray(notificationEventsTable.status, params.statuses)];
      if (params.eventType) conditions.push(eq(notificationEventsTable.event_type, params.eventType));
      if (params.channel) conditions.push(eq(notificationEventsTable.channel, params.channel));
      const rows = await drizzleDb
        .select({
          id: notificationEventsTable.id,
          event_type: notificationEventsTable.event_type,
          channel: notificationEventsTable.channel,
          provider: notificationEventsTable.provider,
          status: notificationEventsTable.status,
          recipient_reference: notificationEventsTable.recipient_reference,
          last_error: notificationEventsTable.last_error,
          attempt_count: notificationEventsTable.attempt_count,
          retry_attempt_count: notificationEventsTable.retry_attempt_count,
          business_reference: notificationEventsTable.business_reference,
          retry_class: notificationEventsTable.retry_class,
          created_at: notificationEventsTable.created_at,
          updated_at: notificationEventsTable.updated_at,
          sent_at: notificationEventsTable.sent_at,
          next_attempt_at: notificationEventsTable.next_attempt_at,
        })
        .from(notificationEventsTable)
        .where(and(...conditions))
        .orderBy(desc(notificationEventsTable.created_at))
        .limit(params.limit);
      return rows;
    } catch (error) {
      console.error("Failed to list notification events:", error);
      return [];
    }
  }

  // --- CUSTOMER OTP CHALLENGES ---
  // Only a hash is ever passed in or stored. Issuing a new challenge burns any
  // prior unconsumed challenge for the same phone+purpose.

  public async createCustomerOtp(id: string, phone: string, purpose: string, codeHash: string, expiresAt: Date, customerId: string | null = null): Promise<void> {
    try {
      await drizzleDb
        .update(customerOtpsTable)
        .set({ used_at: new Date() })
        .where(and(eq(customerOtpsTable.phone, phone), eq(customerOtpsTable.purpose, purpose), isNull(customerOtpsTable.used_at)));
      await drizzleDb
        .insert(customerOtpsTable)
        .values({ id, customer_id: customerId, phone, purpose, code_hash: codeHash, expires_at: expiresAt, attempt_count: 0 });
    } catch (error) {
      console.error("Failed to create customer OTP challenge:", error);
      throw new Error("Failed to create verification challenge.");
    }
  }

  public async getActiveCustomerOtp(phone: string, purpose: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(customerOtpsTable)
        .where(and(eq(customerOtpsTable.phone, phone), eq(customerOtpsTable.purpose, purpose), isNull(customerOtpsTable.used_at)));
      return rows[0];
    } catch (error) {
      console.error("Failed to get customer OTP:", error);
      return undefined;
    }
  }

  // Bounds brute force: each failed verification increments the counter, and
  // the challenge is burned once the ceiling is reached.
  //
  // D-1B — THE COUNT IS A COMPARE-AND-SWAP LOOP, NOT A READ-MODIFY-WRITE.
  //
  // This used to read the row, add one in JavaScript and write the ABSOLUTE
  // result back. Two guesses arriving together could both read
  // `attempt_count = 1` and both write `2`, so N concurrent wrong guesses could
  // spend fewer than N of the allowance: the ceiling could be walked past
  // without it ever firing, which is precisely the defence this counter exists
  // to provide now that the erasure route relies on it too.
  //
  // The write only lands when the row still holds the exact value that was read
  // AND the challenge is still unconsumed — the same conditional-update +
  // RETURNING idiom `consumeCustomerOtp` already uses for one-time use. A caller
  // that loses the race re-reads and retries, so a guess that DOES land is
  // charged exactly once, and `attempt_count` can never pass `maxAttempts` (the
  // write that reaches it sets `used_at`, after which no further CAS can match).
  //
  // This is deliberately NOT a promise that every refused guess was counted: a
  // guess that loses all `CUSTOMER_OTP_ATTEMPT_CAS_ROUNDS` rounds — only
  // reachable under sustained contention — returns without having incremented
  // anything. See the sentinel note below for why that still fails closed.
  //
  // SQL arithmetic (`attempt_count + 1`) is deliberately NOT used: this file
  // documents that this database silently produced NULL for both the
  // bare-column and `sql`-template forms of that expression, which is why every
  // other counter here is written back as an absolute value.
  //
  // THE RETURN VALUE IS A CONSERVATIVE SENTINEL, NOT A PROOF OF CHARGE. A missing
  // row, an already-used challenge, an exhausted retry budget and a thrown error
  // all return `maxAttempts` — the SAME value a successful increment that REACHES
  // the ceiling returns. The value therefore cannot distinguish "burned" from
  // "counted up to the ceiling", and neither caller reads it: `server.ts` and the
  // erasure route refuse the guess on every outcome, which is what makes an
  // uncounted guess harmless rather than what charges it.
  public async incrementCustomerOtpAttempts(id: string, maxAttempts: number): Promise<number> {
    try {
      for (let round = 0; round < CUSTOMER_OTP_ATTEMPT_CAS_ROUNDS; round++) {
        const rows = await drizzleDb.select().from(customerOtpsTable).where(eq(customerOtpsTable.id, id));
        const row = rows[0];
        // No row, or already consumed: there is nothing left to count.
        if (!row || row.used_at) return maxAttempts;

        // The value the swap is compared against. A row written before
        // `attempt_count` existed has no usable value; it is treated as zero
        // rather than as an unknown, which is the same defensive posture the
        // previous `|| 0` took. The distinction matters for the predicate
        // below: a missing counter can only be matched by IS NULL.
        const raw = row.attempt_count;
        const hasCount = raw !== null && raw !== undefined && Number.isFinite(Number(raw));
        const current = hasCount ? Number(raw) : 0;
        const next = current + 1;

        const updated = await drizzleDb
          .update(customerOtpsTable)
          .set({ attempt_count: next, used_at: next >= maxAttempts ? new Date() : null })
          .where(
            and(
              eq(customerOtpsTable.id, id),
              // CAS: only the caller that still sees the exact value it read may
              // write. An unconditional write here is what let concurrent
              // guesses overwrite one another's increment.
              hasCount
                ? eq(customerOtpsTable.attempt_count, current)
                : isNull(customerOtpsTable.attempt_count),
              isNull(customerOtpsTable.used_at),
            ),
          )
          .returning();
        if (updated.length > 0) return next;
        // Lost the race (or the challenge was burned meanwhile): re-read and
        // retry. The round that WINS charges this guess exactly once; if every
        // round is lost the guess is refused without being charged (see the
        // sentinel note below).
      }
      return maxAttempts;
    } catch (error) {
      console.error("Failed to increment customer OTP attempts:", error);
      return maxAttempts;
    }
  }

  // One-time consume — CAS on used_at IS NULL so only one concurrent verify
  // can ever win (replay protection).
  public async consumeCustomerOtp(id: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(customerOtpsTable)
        .set({ used_at: new Date() })
        .where(and(eq(customerOtpsTable.id, id), isNull(customerOtpsTable.used_at)))
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to consume customer OTP:", error);
      return false;
    }
  }

  // --- CUSTOMER SESSIONS ---
  // The raw token is never persisted; only its hash reaches this method.
  //
  // BATCH 2 (H9-a): `userAgent` is OPTIONAL and defaults to null, so every
  // existing caller keeps working unchanged. It is stored verbatim because it is
  // the only honest record of which device a session belongs to; it is never
  // returned to a customer — routes/customerAccount.ts derives a short device
  // label from it instead. Authentication semantics are unchanged: the token
  // hash, expiry and activity clock behave exactly as before.
  public async createCustomerSession(
    id: string,
    customerId: string,
    tokenHash: string,
    expiresAt: Date,
    userAgent?: string | null,
  ): Promise<any> {
    try {
      const rows = await drizzleDb
        .insert(customerSessionsTable)
        .values({
          id,
          customer_id: customerId,
          token_hash: tokenHash,
          expires_at: expiresAt,
          last_seen_at: new Date(),
          // Bounded to the column width so an over-long header is truncated
          // rather than rejected, which would fail the login itself.
          user_agent:
            typeof userAgent === 'string' && userAgent.length > 0
              ? userAgent.slice(0, 512)
              : null,
        })
        .returning();
      return rows[0];
    } catch (error) {
      console.error("Failed to create customer session:", error);
      throw new Error("Failed to create customer session.");
    }
  }

  public async getCustomerSessionByTokenHash(tokenHash: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb.select().from(customerSessionsTable).where(eq(customerSessionsTable.token_hash, tokenHash));
      return rows[0];
    } catch (error) {
      console.error("Failed to get customer session:", error);
      return undefined;
    }
  }

  public async touchCustomerSession(id: string): Promise<void> {
    try {
      await drizzleDb.update(customerSessionsTable).set({ last_seen_at: new Date() }).where(eq(customerSessionsTable.id, id));
    } catch (error) {
      console.error("Failed to touch customer session:", error);
    }
  }

  // Server-side revocation: logout must make the stored session unusable, not
  // merely clear the browser cookie.
  public async revokeCustomerSession(id: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(customerSessionsTable)
        .set({ revoked_at: new Date() })
        .where(and(eq(customerSessionsTable.id, id), isNull(customerSessionsTable.revoked_at)))
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to revoke customer session:", error);
      return false;
    }
  }

  // ==========================================================================
  // BATCH 2 — CUSTOMER SESSIONS (H9-a, H9-b)
  // ==========================================================================

  /**
   * Every session belonging to ONE customer, newest first.
   *
   * Scoped by customer_id in the query itself, not by filtering in the caller:
   * there is no way to ask this method for "somebody's sessions", so a wrong or
   * guessed customer id yields an empty list rather than another customer's
   * devices. `token_hash` is selected only because the caller projects it away —
   * see routes/customerAccount.ts, which never puts it in a response.
   */
  public async listCustomerSessions(customerId: string): Promise<any[]> {
    try {
      return await drizzleDb
        .select()
        .from(customerSessionsTable)
        .where(eq(customerSessionsTable.customer_id, customerId));
    } catch (error) {
      console.error("Failed to list customer sessions:", error);
      return [];
    }
  }

  /**
   * Revoke every session of this customer EXCEPT one (H9-b).
   *
   * Both the customer_id and the "not this one" condition live in the WHERE
   * clause, so there is no ordering in which another customer's session could be
   * touched, and the caller's own session survives by construction rather than by
   * being revoked-then-restored.
   *
   * `revoked_at IS NULL` keeps it safely repeatable: a second call matches
   * nothing and reports 0 rather than restamping already-revoked rows.
   *
   * Returns the number of sessions actually revoked.
   */
  public async revokeAllOtherCustomerSessions(
    customerId: string,
    exceptSessionId: string,
    now: Date = new Date(),
  ): Promise<number> {
    try {
      const rows = await drizzleDb
        .update(customerSessionsTable)
        .set({ revoked_at: now })
        .where(
          and(
            eq(customerSessionsTable.customer_id, customerId),
            isNull(customerSessionsTable.revoked_at),
            ne(customerSessionsTable.id, exceptSessionId),
          ),
        )
        .returning({ id: customerSessionsTable.id });
      return rows.length;
    } catch (error) {
      console.error("Failed to revoke other customer sessions:", error);
      return 0;
    }
  }

  // ==========================================================================
  // BATCH 2 — CUSTOMER DATA EXPORT (G1)
  // ==========================================================================

  /**
   * Everything about ONE customer that is theirs to take away (G1).
   *
   * Assembled from the customer's OWN rows only. Claims come through the explicit
   * customer_claim_links relationship — never a phone match — which is the same
   * scoping rule the dashboard and Batch 1 use, so "my claims" cannot silently
   * widen to "every claim this number appears on".
   *
   * NOTE ON WHAT IS ABSENT, which is the point of this method: the projection is
   * an ALLOW-LIST built here from named fields. It cannot leak a token hash, an
   * OTP code hash, a provider payload or a delivery error, because no such field
   * is ever selected — a column added to one of these tables later cannot appear
   * in an export that never asks for it.
   */
  public async exportCustomerData(customerId: string): Promise<any> {
    const customer = await this.getCustomerById(customerId);
    if (!customer) return null;

    const links = await drizzleDb
      .select({ claimId: customerClaimLinksTable.claim_id })
      .from(customerClaimLinksTable)
      .where(eq(customerClaimLinksTable.customer_id, customerId));
    const claimIds = links.map((l: any) => l.claimId);

    const claimRows = claimIds.length
      ? await drizzleDb.select().from(claimsTable).where(inArray(claimsTable.id, claimIds))
      : [];

    const lostReportRows = await drizzleDb
      .select()
      .from(lostReportsTable)
      .where(eq(lostReportsTable.customer_id, customerId));

    // Items the customer REPORTED as found, selected field by field so nothing
    // belonging to a third party (the owner's identity, the assigned agent) can
    // ride along.
    const foundItems = await drizzleDb
      .select({
        id: itemsTable.id,
        category_id: itemsTable.category_id,
        status: itemsTable.status,
        // The customer's own description of what they reported. No OCR output,
        // no owner identity and no agent assignment is selected.
        location_description: itemsTable.location_description,
        created_at: itemsTable.created_at,
      })
      .from(itemsTable)
      .where(eq(itemsTable.finder_phone, customer.phone));

    // Session metadata WITHOUT anything that authenticates: no token hash, and no
    // raw User-Agent — only the derived device label the customer already sees.
    const sessionRows = await drizzleDb
      .select({
        id: customerSessionsTable.id,
        user_agent: customerSessionsTable.user_agent,
        created_at: customerSessionsTable.created_at,
        last_seen_at: customerSessionsTable.last_seen_at,
        expires_at: customerSessionsTable.expires_at,
        revoked_at: customerSessionsTable.revoked_at,
      })
      .from(customerSessionsTable)
      .where(eq(customerSessionsTable.customer_id, customerId));

    return {
      exportedAt: new Date().toISOString(),
      account: {
        id: customer.id,
        full_name: customer.full_name,
        phone: customer.phone,
        email: customer.email,
        email_verified_at: customer.email_verified_at,
        status: customer.status,
        created_at: customer.created_at,
        updated_at: customer.updated_at,
      },
      claims: claimRows.map((c: any) => ({
        id: c.id,
        item_id: c.item_id,
        status: c.status,
        created_at: c.created_at,
        // Payment FACTS the customer is entitled to see about their own claim.
        paid_at: c.paid_at,
        payment_reference: c.payment_reference,
      })),
      lostReports: lostReportRows.map((r: any) => ({
        id: r.id,
        category_id: r.category_id,
        status: r.status,
        county: r.county,
        location_area: r.location_area,
        lost_at_from: r.lost_at_from,
        created_at: r.created_at,
      })),
      foundReports: foundItems.map((i: any) => ({
        id: i.id,
        category_id: i.category_id,
        status: i.status,
        location_description: i.location_description,
        created_at: i.created_at,
      })),
      sessions: sessionRows.map((s: any) => ({
        id: s.id,
        device: deriveDeviceLabel(s.user_agent).label,
        created_at: s.created_at,
        last_seen_at: s.last_seen_at,
        expires_at: s.expires_at,
        revoked_at: s.revoked_at,
      })),
    };
  }

  // ==========================================================================
  // BATCH 2 — CUSTOMER PROFILE (G3)
  // ==========================================================================

  /**
   * Record a CLAIMED but unverified email or phone (G3).
   *
   * The authoritative `customers` row is deliberately NOT touched here: the old
   * identifier keeps working until the new one is proven, which is the whole
   * point of the identity-change table.
   *
   * Only the CODE HASH is stored. Re-issuing supersedes any earlier unconsumed
   * change for the same kind, so a customer who starts a second change cannot
   * later redeem the first one.
   */
  public async createCustomerIdentityChange(params: {
    id: string;
    customerId: string;
    kind: 'email' | 'phone';
    targetValue: string;
    codeHash: string;
    expiresAt: Date;
  }): Promise<any> {
    try {
      // Retire anything previously claimed for this kind but never verified, so
      // exactly one live change exists per identifier.
      await drizzleDb
        .update(customerIdentityChangesTable)
        .set({ consumed_at: new Date() })
        .where(
          and(
            eq(customerIdentityChangesTable.customer_id, params.customerId),
            eq(customerIdentityChangesTable.kind, params.kind),
            isNull(customerIdentityChangesTable.consumed_at),
          ),
        );
      const rows = await drizzleDb
        .insert(customerIdentityChangesTable)
        .values({
          id: params.id,
          customer_id: params.customerId,
          kind: params.kind,
          target_value: params.targetValue,
          code_hash: params.codeHash,
          expires_at: params.expiresAt,
          consumed_at: null,
          created_at: new Date(),
        })
        .returning();
      return rows[0];
    } catch (error) {
      console.error("Failed to record customer identity change:", error);
      throw new Error("Failed to record identity change.");
    }
  }

  /** The customer's live (unconsumed, unexpired) change for one identifier. */
  public async getLiveCustomerIdentityChange(
    customerId: string,
    kind: 'email' | 'phone',
    now: Date = new Date(),
  ): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(customerIdentityChangesTable)
        .where(
          and(
            eq(customerIdentityChangesTable.customer_id, customerId),
            eq(customerIdentityChangesTable.kind, kind),
            isNull(customerIdentityChangesTable.consumed_at),
          ),
        );
      return rows.find((r: any) => new Date(r.expires_at).getTime() > now.getTime());
    } catch (error) {
      console.error("Failed to read customer identity change:", error);
      return undefined;
    }
  }

  /**
   * Redeem an identity change by burning the code, as a compare-and-swap on
   * (id, customer_id, consumed_at IS NULL) so two concurrent redemptions cannot
   * both succeed.
   *
   * The customer_id is part of the predicate: a change id belonging to somebody
   * else matches nothing, which is the same cross-customer rule the rest of this
   * batch uses.
   */
  public async consumeCustomerIdentityChange(params: {
    id: string;
    customerId: string;
  }): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(customerIdentityChangesTable)
        .set({ consumed_at: new Date() })
        .where(
          and(
            eq(customerIdentityChangesTable.id, params.id),
            eq(customerIdentityChangesTable.customer_id, params.customerId),
            isNull(customerIdentityChangesTable.consumed_at),
          ),
        )
        .returning();
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to consume customer identity change:", error);
      return false;
    }
  }

  /**
   * Count a WRONG verification code for a pending identity change and return the
   * new attempt total.
   *
   * D-1F — THE COUNT IS A BOUNDED COMPARE-AND-SWAP, NOT A READ-MODIFY-WRITE.
   *
   * This used to read the row, add one in JavaScript and write the ABSOLUTE
   * result back unconditionally. Two wrong codes arriving together could both read
   * `attempt_count = 1` and both write `2`, so N concurrent guesses could spend
   * fewer than N of the allowance — and this counter is the whole defence against
   * walking a six-digit space inside the 30-minute TTL, so a ceiling a parallel
   * burst can outrun is not a ceiling.
   *
   * The write now lands only when the row still holds the exact value that was
   * read AND the change is still unconsumed: the same conditional-update +
   * RETURNING idiom `consumeCustomerIdentityChange` and
   * `incrementCustomerOtpAttempts` already use. A caller that loses the race
   * re-reads and retries, so a guess that DOES land is charged exactly once.
   *
   * THE CEILING IS BURNED IN THE SAME WRITE THAT REACHES IT: `consumed_at` is set
   * when the new total meets `maxAttempts`, after which the `consumed_at IS NULL`
   * half of the predicate can never match again. `attempt_count` therefore cannot
   * pass the ceiling, and the change cannot be redeemed even with the correct
   * code. The route still calls `consumeCustomerIdentityChange` when the returned
   * total reaches the ceiling; that CAS is idempotent, so it is a no-op here and
   * remains the backstop for the fail-closed sentinel described below.
   *
   * SQL ARITHMETIC (`attempt_count + 1`) is deliberately NOT used: this database
   * silently produced NULL for both the bare-column and `sql`-template forms of
   * that expression, which is why every counter in this file is written back as an
   * ABSOLUTE value.
   *
   * NULL / UNREADABLE COUNTER. `attempt_count` is NOT NULL DEFAULT 0 in every
   * definition of the table, so this branch is unreachable through this
   * application; it is handled anyway because this counter's failure mode is the
   * bad direction and the test doubles do not enforce NOT NULL. A value that is
   * missing (or is not a finite number) is treated as zero and matched with
   * IS NULL, so the first wrong guess against such a row CHARGES instead of
   * reporting the ceiling and leaving the code guessable for its whole life. A
   * value that is present but unreadable matches NEITHER predicate, so the swap
   * cannot land and the stored value is left exactly as it was found.
   *
   * THE RETURN VALUE IS A CONSERVATIVE SENTINEL, NOT A PROOF OF CHARGE. A change
   * that does not resolve for this customer, an already-consumed change, an
   * exhausted retry budget and a thrown error all return `maxAttempts` — the SAME
   * value a successful increment that REACHES the ceiling returns. Nothing can
   * distinguish those cases from the value alone, and deliberately so: every one
   * of them must fail CLOSED, and the route's ceiling test then burns the change
   * (a no-op when it is already burned, and when it does not resolve at all). The
   * sentinel used to be 0 for a non-resolving id — the one value the route did NOT
   * treat as a lockout.
   *
   * The customer_id is part of BOTH the read and the write, so a change id
   * belonging to another account matches nothing and returns the sentinel — the
   * same cross-customer rule the rest of this batch uses.
   */
  public async incrementCustomerIdentityChangeAttempts(params: {
    id: string;
    customerId: string;
    /**
     * The ceiling this counter enforces. Passed in rather than imported so the
     * policy number lives in exactly one place
     * (IDENTITY_CHANGE_MAX_VERIFICATION_ATTEMPTS) and the data layer keeps none of
     * its own — the same contract `incrementCustomerOtpAttempts` has.
     */
    maxAttempts: number;
  }): Promise<number> {
    try {
      for (let round = 0; round < CUSTOMER_IDENTITY_CHANGE_ATTEMPT_CAS_ROUNDS; round++) {
        const rows = await drizzleDb
          .select()
          .from(customerIdentityChangesTable)
          .where(
            and(
              eq(customerIdentityChangesTable.id, params.id),
              eq(customerIdentityChangesTable.customer_id, params.customerId),
            ),
          )
          .limit(1);
        const row = rows[0];
        // No row, or already consumed: there is nothing left to count. Reported at
        // the ceiling so the caller refuses the guess (see the sentinel note).
        if (!row || row.consumed_at) return params.maxAttempts;

        // The value the swap is compared against. See the NULL note above: a
        // missing or unreadable value is treated as zero, and can only ever be
        // matched by IS NULL below.
        const raw = row.attempt_count;
        const hasCount = raw !== null && raw !== undefined && Number.isFinite(Number(raw));
        const current = hasCount ? Number(raw) : 0;
        const next = current + 1;

        const updated = await drizzleDb
          .update(customerIdentityChangesTable)
          .set({
            attempt_count: next,
            // Burned ATOMICALLY with the charge that reaches the ceiling, so no
            // later CAS can match and the stored total can never pass it.
            consumed_at: next >= params.maxAttempts ? new Date() : null,
          })
          .where(
            and(
              eq(customerIdentityChangesTable.id, params.id),
              eq(customerIdentityChangesTable.customer_id, params.customerId),
              // CAS: only the caller that still sees the exact value it read may
              // write. An unconditional write here is what let concurrent guesses
              // overwrite one another's increment.
              hasCount
                ? eq(customerIdentityChangesTable.attempt_count, current)
                : isNull(customerIdentityChangesTable.attempt_count),
              // The same guard the redemption path uses: a change burned meanwhile
              // is no longer chargeable, and must not be resurrected by a write.
              isNull(customerIdentityChangesTable.consumed_at),
            ),
          )
          .returning();
        if (updated.length > 0) return next;
        // Lost the race (or the change was burned meanwhile): re-read and retry.
        // The round that WINS charges this guess exactly once. The stored total is
        // only ever written by a winning CAS, so a loss can never lower it.
      }
      return params.maxAttempts;
    } catch (error) {
      console.error("Failed to increment customer identity change attempts:", error);
      return params.maxAttempts;
    }
  }


  /**
   * Apply a verified identifier to the customer row.
   *
   * Callers must have redeemed the change first: this method is only reachable
   * after a one-time code sent to the claimed value has been proved, and the code
   * is single-use.
   *
   * DISPOSITION OF `email_verified_at` (E1-H2)
   *   The email patch sets the address AND its verified stamp in the SAME
   *   statement. Redeeming an email identity change IS proof of control of the
   *   new mailbox — the code is issued only to that address, resolved
   *   server-side, stored hash-only, expiring, single-use, and redeemable only by
   *   the authenticated session that owns the change — so the address is not
   *   "unproven" when it lands. Clearing the stamp instead (the pre-E1-H2
   *   behaviour) left the account readable by the login activation gate as
   *   "not activated" with no flow that could ever set it, because no code is
   *   sent to the old mailbox again: an irreversible lock-out for a successful
   *   change.
   *
   *   The phone patch deliberately does NOT touch `email_verified_at`: the new
   *   number was never a proof of the mailbox, so it must not disturb the
   *   existing email verification state.
   */
  public async applyVerifiedCustomerIdentifier(
    customerId: string,
    kind: 'email' | 'phone',
    value: string,
  ): Promise<boolean> {
    try {
      const patch =
        kind === 'email'
          ? { email: value, email_verified_at: new Date(), updated_at: new Date() }
          : { phone: value, updated_at: new Date() };
      const rows = await drizzleDb
        .update(customersTable)
        .set(patch)
        .where(eq(customersTable.id, customerId))
        .returning({ id: customersTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to apply verified customer identifier:", error);
      return false;
    }
  }

  /** Name is not an identity credential, so it updates immediately. */
  public async updateCustomerName(customerId: string, fullName: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(customersTable)
        .set({ full_name: fullName, updated_at: new Date() })
        .where(eq(customersTable.id, customerId))
        .returning({ id: customersTable.id });
      return rows.length > 0;
    } catch (error) {
      console.error("Failed to update customer name:", error);
      return false;
    }
  }

  /** True when this email/phone is already claimed by a DIFFERENT account. */
  public async isCustomerIdentifierTaken(
    kind: 'email' | 'phone',
    value: string,
    exceptCustomerId?: string,
  ): Promise<boolean> {
    try {
      const existing =
        kind === 'email' ? await this.getCustomerByEmail(value) : await this.getCustomerByPhone(value);
      if (!existing) return false;
      return existing.id !== exceptCustomerId;
    } catch (error) {
      // Fail CLOSED: if we cannot prove the identifier is free, refuse it. The
      // cost is an honest "try again"; the alternative is silently handing one
      // customer's identifier to another.
      console.error("Failed to check customer identifier availability:", error);
      return true;
    }
  }

  /**
   * One identity change, scoped to its owner.
   *
   * Both the id and the customer_id are in the WHERE clause, so a change id
   * belonging to another account simply does not resolve. That is what makes the
   * redeem endpoint safe without a separate ownership check the caller could
   * forget.
   */
  public async getIdentityChangeById(
    id: string,
    customerId: string,
  ): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(customerIdentityChangesTable)
        .where(
          and(
            eq(customerIdentityChangesTable.id, id),
            eq(customerIdentityChangesTable.customer_id, customerId),
          ),
        )
        .limit(1);
      return rows[0];
    } catch (error) {
      console.error("Failed to read customer identity change:", error);
      return undefined;
    }
  }

  /**
   * The customer's live one-time challenge for a purpose.
   *
   * Used by the Batch 2 erasure route to require re-authentication with the
   * account's CURRENT phone, reusing the existing login challenge rather than
   * inventing a second verification mechanism. Returns the most recent
   * unconsumed, unexpired challenge, or undefined.
   */
  public async getCustomerOtpForPurpose(
    phone: string,
    purpose: string,
  ): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(customerOtpsTable)
        .where(and(eq(customerOtpsTable.phone, phone), eq(customerOtpsTable.purpose, purpose)))
        .orderBy(desc(customerOtpsTable.created_at));
      const now = Date.now();
      return rows.find(
        (r: any) => !r.used_at && new Date(r.expires_at).getTime() > now,
      );
    } catch (error) {
      console.error("Failed to read customer OTP challenge:", error);
      return undefined;
    }
  }

  /**
   * BATCH 2 (G2) — remove this customer's notification rows.
   *
   * Batch 1 added customer_notifications AFTER purgeUserData was written, so the
   * existing erasure path does not know about them and would otherwise leave a
   * full history of one customer's messages behind on an erased account.
   *
   * Called ONLY from the erasure route. Batch 1's own expiry, history, read-state
   * and preference semantics are untouched — this removes rows, it does not
   * reinterpret them.
   *
   * Preferences and their audit trail go with it: both are keyed to the same
   * person and have no meaning once the account is erased.
   */
  public async purgeCustomerNotifications(customerId: string): Promise<void> {
    try {
      await drizzleDb
        .delete(customerNotificationsTable)
        .where(eq(customerNotificationsTable.customer_id, customerId));
      await drizzleDb
        .delete(customerNotificationPrefAuditTable)
        .where(eq(customerNotificationPrefAuditTable.customer_id, customerId));
      await drizzleDb
        .delete(customerNotificationPrefsTable)
        .where(eq(customerNotificationPrefsTable.customer_id, customerId));
    } catch (error) {
      console.error("Failed to purge customer notifications:", error);
      // Non-fatal: the erasure continues to the PII redaction, which is the
      // legally significant part. Logging rather than throwing keeps a failure
      // here from blocking a request the customer is entitled to make.
    }
  }

  // --- CUSTOMER ↔ CLAIM LINKS ---
  // Explicit, per-claim links between an account and a claim. Nothing here is
  // ever called automatically: every write is the direct result of an
  // authenticated customer proving control of one specific claim (fresh claim
  // OTP + the claim's own stored security answers). There is deliberately no
  // "link everything whose owner_phone matches" method, and none should be
  // added — see the comment on the customer_claim_links table in schema.ts.

  public async getCustomerClaimLinkForClaim(claimId: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(customerClaimLinksTable)
        .where(eq(customerClaimLinksTable.claim_id, claimId));
      return rows[0];
    } catch (error) {
      console.error("Failed to read customer claim link:", error);
      return undefined;
    }
  }

  // Creates the link. Guarded twice, deliberately:
  //
  //  1. An explicit read-then-write check gives the common "already linked"
  //     case a clear answer instead of a caught constraint violation, and it
  //     keeps the invariant observable in the in-memory mock DB used by tests
  //     (which does not enforce SQL constraints).
  //  2. The two UNIQUE indexes on customer_claim_links remain the
  //     AUTHORITATIVE guard: a concurrent second insert for the same claim
  //     loses the constraint whichever customer sent it, so "a claim belongs
  //     to at most one customer" holds even under a race. The pre-check above
  //     cannot replace it — it is deliberately belt-and-braces, not the
  //     defence.
  public async linkClaimToCustomer(
    id: string,
    customerId: string,
    claimId: string,
    linkedVia: string
  ): Promise<'linked' | 'already_linked_self' | 'already_linked_other'> {
    try {
      const existing = await this.getCustomerClaimLinkForClaim(claimId);
      if (existing) {
        return existing.customer_id === customerId ? 'already_linked_self' : 'already_linked_other';
      }
      await drizzleDb
        .insert(customerClaimLinksTable)
        .values({ id, customer_id: customerId, claim_id: claimId, linked_via: linkedVia });
      return 'linked';
    } catch (error) {
      // Genuine race: another request inserted the same claim between the check
      // above and this insert, and Postgres rejected it (unique violation).
      const existing = await this.getCustomerClaimLinkForClaim(claimId);
      if (existing && existing.customer_id === customerId) return 'already_linked_self';
      console.error("Failed to link claim to customer:", error);
      return 'already_linked_other';
    }
  }

  // Removes ONLY the authenticated customer's own link: the ownership check is
  // part of the WHERE, so a cross-customer delete is impossible by
  // construction. Returns true only when this customer's link existed.
  public async unlinkClaimFromCustomer(customerId: string, claimId: string): Promise<boolean> {
    try {
      const existing = await this.getCustomerClaimLinkForClaim(claimId);
      if (!existing || existing.customer_id !== customerId) return false;
      await drizzleDb
        .delete(customerClaimLinksTable)
        .where(and(
          eq(customerClaimLinksTable.customer_id, customerId),
          eq(customerClaimLinksTable.claim_id, claimId)
        ));
      return true;
    } catch (error) {
      console.error("Failed to unlink claim from customer:", error);
      return false;
    }
  }

  // Scoped, batched read backing the customer dashboard.
  //
  // Deliberately NOT built on getClaims() (which returns EVERY claim in the
  // system with every column), and deliberately NOT filtered by
  // `owner_phone = customer.phone`: the only rows returned are the ones this
  // customer explicitly linked. Four bounded queries — links → claims → items
  // → agents — with no per-row follow-up lookups (no N+1).
  //
  // Returns a NARROW internal shape containing only fields the customer-safe
  // DTO is allowed to expose. Raw claim/item/agent rows never leave this
  // method, so security_answers / owner_* / finder_* / agent financial and
  // vetting fields cannot reach the customer layer by accident.
  // =======================================================================
  // PHASE 6D — CLAIMS ADMINISTRATION READ LAYER
  // =======================================================================
  // READ-ONLY. Every method in this block performs SELECTs only: no
  // UPDATE/INSERT/DELETE, no transitionClaimStatus call, no OTP consumption,
  // no payment/dispute/refund side effect. A read must never be able to change
  // lifecycle state.
  //
  // Properties held deliberately:
  //  * explicit column projections (never `SELECT *`, never `{ ...claim }`)
  //  * batched `inArray` enrichment + Maps — no per-row query (N+1)
  //  * bounded page size, deterministic ordering
  //  * `getClaims()` (the unbounded full-table read) is NOT used anywhere here
  //  * payment truth comes from `paid_at` ONLY
  //
  // NOTE ON THE DISPUTE HELPER BELOW: getDisputesByItemIds() is deliberately
  // NOT reused. It runs signDispute(), which calls getSignedPhotoUrl() on each
  // claimant's ID-proof key — a storage I/O call per dispute AND a materialised
  // Tier-4 signed URL. A read model must do neither, so this block uses its own
  // narrow dispute projection of non-sensitive columns only.

  /**
   * Bounded projection of item_ids that currently have an OPEN dispute, and
   * those that have at least one RESOLVED dispute. Used only to push the
   * `disputeState` filter into SQL.
   *
   * BOUNDED BY DISPUTE COUNT, not claim count — the disputes table holds at
   * most one unresolved row per item (uq_disputes_one_unresolved_per_item).
   * Column projection only; no join, no claim rows, no signed URLs.
   */
  public async getDisputedItemIdSets(): Promise<{ open: string[]; resolved: string[] }> {
    try {
      const rows = await drizzleDb
        .select({ item_id: disputesTable.item_id, resolved_at: disputesTable.resolved_at })
        .from(disputesTable);
      const open = new Set<string>();
      const resolved = new Set<string>();
      for (const r of rows as any[]) {
        if (!r.item_id) continue;
        if (r.resolved_at === null || r.resolved_at === undefined) open.add(String(r.item_id));
        else resolved.add(String(r.item_id));
      }
      return { open: Array.from(open), resolved: Array.from(resolved) };
    } catch (error) {
      // Established convention: log + rethrow. Never swallow a database failure
      // into an empty result — "the query failed" and "nothing is disputed"
      // must remain distinguishable.
      console.error("Database query failed:", error);
      throw new Error("Failed to query dispute item ids.", { cause: error });
    }
  }

  /** Narrow, non-sensitive dispute projection for a batch of item ids. */
  private async getAdminDisputeContextsByItemIds(itemIds: string[]): Promise<Map<string, any[]>> {
    const byItem = new Map<string, any[]>();
    if (itemIds.length === 0) return byItem;
    const rows = await drizzleDb
      .select({
        id: disputesTable.id,
        item_id: disputesTable.item_id,
        claimant_1_claim_id: disputesTable.claimant_1_claim_id,
        claimant_2_claim_id: disputesTable.claimant_2_claim_id,
        resolved_claim_id: disputesTable.resolved_claim_id,
        resolved_by: disputesTable.resolved_by,
        resolved_at: disputesTable.resolved_at,
        claimant_1_status_at_dispute: disputesTable.claimant_1_status_at_dispute,
        claimant_2_status_at_dispute: disputesTable.claimant_2_status_at_dispute,
        claimant_1_paid_at_dispute: disputesTable.claimant_1_paid_at_dispute,
        claimant_2_paid_at_dispute: disputesTable.claimant_2_paid_at_dispute,
      })
      .from(disputesTable)
      .where(inArray(disputesTable.item_id, itemIds));
    for (const r of rows as any[]) {
      const key = String(r.item_id);
      const list = byItem.get(key);
      if (list) list.push(r);
      else byItem.set(key, [r]);
    }
    return byItem;
  }

  /**
   * Server-side filtered, deterministic, bounded page of claims for Claims
   * Administration. Returns domain rows; the DTO that reaches a client lives in
   * services/adminSafeViews.ts. Never loads the whole claims table.
   */
  public async listAdminClaims(
    params: AdminClaimListParams = {},
  ): Promise<{ rows: AdminClaimListRow[]; hasMore: boolean }> {
    const filters = params.filters ?? {};
    const limit = Math.min(
      Math.max(1, Math.floor(params.limit ?? ADMIN_CLAIMS_DEFAULT_LIMIT)),
      ADMIN_CLAIMS_MAX_LIMIT,
    );
    const offset = Math.max(0, Math.floor(params.offset ?? 0));

    try {
      const where: any[] = [];
      if (filters.statuses && filters.statuses.length > 0) {
        where.push(inArray(claimsTable.status, filters.statuses as any));
      }
      // Payment truth — `paid_at` ONLY (never payment_reference).
      if (filters.hasPaid === true) where.push(isNotNull(claimsTable.paid_at));
      if (filters.hasPaid === false) where.push(isNull(claimsTable.paid_at));
      if (filters.itemId) where.push(eq(claimsTable.item_id, filters.itemId));
      if (filters.claimId) where.push(eq(claimsTable.id, filters.claimId));
      if (filters.claimantPhone) where.push(eq(claimsTable.owner_phone, filters.claimantPhone));
      if (filters.createdFrom) where.push(gte(claimsTable.created_at, filters.createdFrom));
      if (filters.createdTo) where.push(lte(claimsTable.created_at, filters.createdTo));

      if (filters.disputeState) {
        const { open, resolved } = await this.getDisputedItemIdSets();
        if (filters.disputeState === 'open') {
          if (open.length === 0) return { rows: [], hasMore: false };
          where.push(inArray(claimsTable.item_id, open));
        } else if (filters.disputeState === 'resolved') {
          if (resolved.length === 0) return { rows: [], hasMore: false };
          where.push(inArray(claimsTable.item_id, resolved));
        } else {
          const anyDispute = Array.from(new Set([...open, ...resolved]));
          if (anyDispute.length === 0) return { rows: [], hasMore: false };
          where.push(notInArray(claimsTable.item_id, anyDispute));
        }
      }

      const claimRows = await drizzleDb
        .select({
          id: claimsTable.id,
          item_id: claimsTable.item_id,
          status: claimsTable.status,
          paid_at: claimsTable.paid_at,
          verification_tier: claimsTable.verification_tier,
          created_at: claimsTable.created_at,
          updated_at: claimsTable.updated_at,
          agent_confirmed_at: claimsTable.agent_confirmed_at,
          settle_at: claimsTable.settle_at,
          owner_phone: claimsTable.owner_phone,
        })
        .from(claimsTable)
        .where(where.length > 0 ? and(...where) : undefined)
        .orderBy(desc(claimsTable.created_at), desc(claimsTable.id))
        // Read one window's worth, not the table.
        .limit(offset + limit + 1);

      // DEFENSIVE NORMALISATION. The statement above carries ORDER BY + LIMIT,
      // which is what production PostgreSQL uses. The in-memory test sandbox
      // does not implement ORDER BY or LIMIT, so without this the identical code
      // would return the whole filtered set under test and any pagination
      // assertion would pass while proving nothing about bounding. Re-applying
      // the SAME deterministic ordering and window makes both environments
      // behave identically; on PostgreSQL it is a no-op over an already-ordered,
      // already-truncated set. Offset is applied HERE and not in SQL precisely so
      // that it cannot be double-applied.
      const ordered = (claimRows as any[])
        .map((r) => ({
          ...r,
          id: String(r.id),
          created_at: toIsoOrNull(r.created_at) ?? '',
        }))
        .sort((a, b) =>
          a.created_at === b.created_at
            ? (a.id < b.id ? 1 : a.id > b.id ? -1 : 0)
            : (a.created_at < b.created_at ? 1 : -1),
        );

      const hasMore = ordered.length > offset + limit;
      const page = ordered.slice(offset, offset + limit);
      const rows = await this.hydrateAdminClaimRows(page);
      return { rows, hasMore };
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to list admin claims.", { cause: error });
    }
  }

  /** Batched enrichment for claim rows. Constant number of queries per page. */
  private async hydrateAdminClaimRows(claimRows: any[]): Promise<AdminClaimListRow[]> {
    if (claimRows.length === 0) return [];

    const itemIds = Array.from(new Set(claimRows.map((r) => r.item_id).filter(Boolean))) as string[];
    const items = itemIds.length
      ? await drizzleDb
          .select({
            id: itemsTable.id,
            category_id: itemsTable.category_id,
            status: itemsTable.status,
            is_sensitive_document: itemsTable.is_sensitive_document,
            flaggedForReview: itemsTable.flaggedForReview,
            description: itemsTable.description,
            location_description: itemsTable.location_description,
            assigned_agent_id: itemsTable.assigned_agent_id,
          })
          .from(itemsTable)
          .where(inArray(itemsTable.id, itemIds))
      : [];
    const itemById = new Map<string, any>((items as any[]).map((i) => [String(i.id), i]));

    const categoryIds = Array.from(new Set((items as any[]).map((i) => i.category_id).filter(Boolean)));
    const categories = categoryIds.length
      ? await drizzleDb
          .select({
            id: categoriesTable.id,
            name_en: categoriesTable.name_en,
            name_sw: categoriesTable.name_sw,
          })
          .from(categoriesTable)
          .where(inArray(categoriesTable.id, categoryIds as string[]))
      : [];
    const categoryById = new Map<string, any>((categories as any[]).map((c) => [String(c.id), c]));

    const agentIds = Array.from(new Set((items as any[]).map((i) => i.assigned_agent_id).filter(Boolean)));
    const agents = agentIds.length
      ? await drizzleDb
          .select({
            id: agentsTable.id,
            business_name: agentsTable.business_name,
            contact_phone: agentsTable.contact_phone,
          })
          .from(agentsTable)
          .where(inArray(agentsTable.id, agentIds as string[]))
      : [];
    const agentById = new Map<string, any>((agents as any[]).map((a) => [String(a.id), a]));

    const disputesByItem = await this.getAdminDisputeContextsByItemIds(itemIds);

    return claimRows.map((r) => {
      const item = r.item_id ? itemById.get(String(r.item_id)) ?? null : null;
      const disputeRows = r.item_id ? disputesByItem.get(String(r.item_id)) ?? [] : [];
      // Prefer the OPEN dispute; otherwise the most recent resolved one.
      const disputeRow =
        disputeRows.find((d: any) => d.resolved_at === null || d.resolved_at === undefined) ??
        disputeRows[0] ??
        null;
      const category = item && item.category_id ? categoryById.get(String(item.category_id)) ?? null : null;
      const agent = item && item.assigned_agent_id ? agentById.get(String(item.assigned_agent_id)) ?? null : null;

      return {
        id: String(r.id),
        item_id: r.item_id ?? null,
        status: String(r.status),
        // AUTHORITATIVE payment truth.
        paid_at: toIsoOrNull(r.paid_at),
        verification_tier: Number(r.verification_tier ?? 1),
        created_at: toIsoOrNull(r.created_at) ?? '',
        updated_at: toIsoOrNull(r.updated_at) ?? '',
        agent_confirmed_at: toIsoOrNull(r.agent_confirmed_at),
        settle_at: toIsoOrNull(r.settle_at),
        owner_phone: String(r.owner_phone ?? ''),
        item: item
          ? {
              id: String(item.id),
              category_id: item.category_id ?? null,
              status: String(item.status),
              is_sensitive_document: item.is_sensitive_document !== false,
              flaggedForReview: item.flaggedForReview === true,
              description: item.description ?? null,
              location_description: item.location_description ?? null,
              assigned_agent_id: item.assigned_agent_id ?? null,
            }
          : null,
        category: category
          ? {
              id: String(category.id),
              name_en: String(category.name_en ?? ''),
              name_sw: String(category.name_sw ?? ''),
            }
          : null,
        agent: agent
          ? {
              id: String(agent.id),
              business_name: String(agent.business_name ?? ''),
              contact_phone: String(agent.contact_phone ?? ''),
            }
          : null,
        dispute: disputeRow ? buildAdminDisputeContext(disputeRow, String(r.id)) : null,
      };
    });
  }

  /**
   * Single-claim read model for Claims Administration. READ-ONLY: selects only,
   * no lifecycle/payment/dispute mutation, no signed URLs, no secrets.
   *
   * Presence flags (`identifying_detail_present`, `id_proof_present`,
   * `handover_photo_present`) are computed by comparing the underlying column to
   * NULL — the VALUES themselves never enter the row, so they cannot leak into
   * any response that re-uses this shape.
   */
  public async getAdminClaimDetail(claimId: string): Promise<AdminClaimDetailRow | null> {
    try {
      const rows = await drizzleDb
        .select({
          id: claimsTable.id,
          item_id: claimsTable.item_id,
          status: claimsTable.status,
          paid_at: claimsTable.paid_at,
          verification_tier: claimsTable.verification_tier,
          created_at: claimsTable.created_at,
          updated_at: claimsTable.updated_at,
          agent_confirmed_at: claimsTable.agent_confirmed_at,
          settle_at: claimsTable.settle_at,
          owner_phone: claimsTable.owner_phone,
          // Presence-only: used to derive booleans, never returned as values.
          owner_identifying_details: claimsTable.owner_identifying_details,
          owner_id_proof_url: claimsTable.owner_id_proof_url,
          handover_photo_url: claimsTable.handover_photo_url,
        })
        .from(claimsTable)
        .where(eq(claimsTable.id, claimId))
        .limit(1);

      if (rows.length === 0) return null;
      const r = rows[0] as any;

      const hydrated = await this.hydrateAdminClaimRows([
        { ...r, created_at: toIsoOrNull(r.created_at) ?? '' },
      ]);
      const base = hydrated[0];
      if (!base) return null;

      // Other claims on the same item — the informational context an admin needs
      // to understand a dispute. Projection only; no signed URLs, no secrets.
      const itemId = base.item_id;
      const siblingRowsRaw = itemId
        ? await drizzleDb
            .select({
              id: claimsTable.id,
              status: claimsTable.status,
              paid_at: claimsTable.paid_at,
              owner_phone: claimsTable.owner_phone,
              created_at: claimsTable.created_at,
            })
            .from(claimsTable)
            .where(eq(claimsTable.item_id, itemId))
        : [];

      const sibling_claims = (siblingRowsRaw as any[])
        .filter((s) => String(s.id) !== base.id)
        .map((s) => ({
          id: String(s.id),
          status: String(s.status),
          paid_at: toIsoOrNull(s.paid_at),
          owner_phone: String(s.owner_phone ?? ''),
          created_at: toIsoOrNull(s.created_at) ?? '',
        }))
        .sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0));

      return {
        ...base,
        identifying_detail_present: r.owner_identifying_details !== null && r.owner_identifying_details !== undefined && String(r.owner_identifying_details).trim() !== '',
        id_proof_present: r.owner_id_proof_url !== null && r.owner_id_proof_url !== undefined && String(r.owner_id_proof_url) !== '',
        handover_photo_present: r.handover_photo_url !== null && r.handover_photo_url !== undefined && String(r.handover_photo_url) !== '',
        sibling_claims,
      };
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Failed to load admin claim detail.", { cause: error });
    }
  }

  public async getClaimsForCustomer(customerId: string): Promise<Array<{
    id: string;
    status: string;
    created_at: any;
    updated_at: any;
    agent_confirmed_at: any;
    settle_at: any;
    item: {
      id: string;
      category_id: string | null;
       category_name: string | null;
       recovery_fee: number | null;
       document_name_fuzzy: string | null;
      is_sensitive_document: boolean;
      isDescriptionOnly: boolean;
      photo_url: string | null;
      location_description: string | null;
      description: string | null;
      created_at: any;
    } | null;
    agent: {
      id: string;
      business_name: string;
      contact_phone: string;
      location_address: string;
      latitude: any;
      longitude: any;
      rating: any;
      rating_count: any;
    } | null;
  }>> {
    try {
      const links = await drizzleDb
        .select()
        .from(customerClaimLinksTable)
        .where(eq(customerClaimLinksTable.customer_id, customerId));
      if (links.length === 0) return [];

      const claimIds = links.map((l: any) => l.claim_id).filter(Boolean);
      if (claimIds.length === 0) return [];

      const claims = await drizzleDb
        .select()
        .from(claimsTable)
        .where(inArray(claimsTable.id, claimIds));

      const itemIds = Array.from(new Set(claims.map((c: any) => c.item_id).filter(Boolean)));
      const items = itemIds.length
        ? await drizzleDb.select().from(itemsTable).where(inArray(itemsTable.id, itemIds))
        : [];
      const itemById = new Map<string, any>(items.map((i: any) => [i.id, i]));
      const categoryIds = Array.from(new Set(items.map((item: any) => item.verified_category_id || item.category_id).filter(Boolean)));
      const categoryRows = categoryIds.length
        ? await drizzleDb.select().from(categoriesTable).where(inArray(categoriesTable.id, categoryIds))
        : [];
      const categoryById = new Map<string, any>(categoryRows.map((category: any) => [category.id, category]));
      const agentIds = Array.from(new Set(items.map((i: any) => i.assigned_agent_id).filter(Boolean)));
      const agents = agentIds.length
        ? await drizzleDb.select().from(agentsTable).where(inArray(agentsTable.id, agentIds))
        : [];
      const agentById = new Map<string, any>(agents.map((a: any) => [a.id, a]));

      const results = claims.map((claim: any) => {
        const item = claim.item_id ? itemById.get(claim.item_id) : null;
        const agent = item && item.assigned_agent_id ? agentById.get(item.assigned_agent_id) : null;
        return {
          id: claim.id,
          status: claim.status,
          created_at: claim.created_at,
          updated_at: claim.updated_at,
          agent_confirmed_at: claim.agent_confirmed_at,
          settle_at: claim.settle_at,
          item: item ? {
            id: item.id,
            category_id: item.verified_category_id || item.category_id,
            category_name: categoryById.get(item.verified_category_id || item.category_id)?.name_en || null,
            recovery_fee: item.locked_total_fee !== null && item.locked_total_fee !== undefined
              ? Number(item.locked_total_fee)
              : null,
            document_name_fuzzy: item.document_name_fuzzy,
            is_sensitive_document: item.is_sensitive_document,
            isDescriptionOnly: item.isDescriptionOnly,
            photo_url: item.photo_url,
            location_description: item.location_description,
            description: item.description,
            created_at: item.created_at,
          } : null,
          agent: agent ? {
            id: agent.id,
            business_name: agent.business_name,
            contact_phone: agent.contact_phone,
            location_address: agent.location_address,
            latitude: agent.latitude,
            longitude: agent.longitude,
            rating: agent.rating,
            rating_count: agent.rating_count,
          } : null,
        };
      });

      results.sort((a, b) =>
        new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );
      return results;
    } catch (error) {
      console.error("Failed to list claims for customer:", error);
      throw new Error("Failed to list claims for customer.");
    }
  }

  // ---------------------------------------------------------------------------
  // LOST-ITEM REPORTS (Phase 9A)
  // ---------------------------------------------------------------------------
  // Three primitives only. Deliberately NO listing by category/status for a
  // future matcher yet — that is Phase 9B's job, and adding a half-built query
  // here would invite a caller to treat this phase's data model as a matcher.
  //
  // `customer_id` is ALWAYS supplied by the caller from the authenticated
  // session (routes/lostReports.ts) and is never read from request input.

  /**
   * Persists a lost report. `created_at`/`updated_at` are written explicitly
   * (not left to the DB default) so the returned record carries real
   * timestamps identically against Postgres and the in-memory mock.
   *
   * The caller passes an already-hashed `document_number_hash` — this layer
   * never sees a plaintext identifier.
   */
  public async createLostReport(report: Omit<LostReport, "created_at" | "updated_at">): Promise<LostReport> {
    try {
      const now = new Date();
      const rows = await drizzleDb
        .insert(lostReportsTable)
        .values({
          id: report.id,
          customer_id: report.customer_id,
          // PHASE 16.1 (BATCH 1) — NULL is a first-class value here: it means
          // "unclassified". The column has no NOT NULL constraint, and the
          // route has already refused any category that is unknown or inactive.
          category_id: report.category_id || null,
          item_name: report.item_name ?? null,
          photo_url: report.photo_url ?? null,
          status: report.status,
          county: report.county,
          administrative_unit_id: report.administrative_unit_id ?? null,
          // GEO-D+ — only an AUTHORITATIVE geography source is persisted.
          location_source: isAuthoritativeLocationSource(report.location_source) ? report.location_source : null,
          location_area: report.location_area,
          location_landmark: report.location_landmark ?? null,
          lost_at_from: new Date(report.lost_at_from),
          lost_at_to: report.lost_at_to ? new Date(report.lost_at_to) : null,
          brand: report.brand ?? null,
          model: report.model ?? null,
          colour: report.colour ?? null,
          material: report.material ?? null,
          description: report.description ?? null,
          distinctive_marks: report.distinctive_marks ?? null,
          document_type: report.document_type ?? null,
          document_number_hash: report.document_number_hash ?? null,
          created_at: now,
          updated_at: now,
        })
        .returning();

      // Audit entry deliberately records only the public reference and the
      // category — never the reporter's contact data, free text description,
      // or the protected identifier hash. An unclassified report says so
      // explicitly rather than printing a bare "null".
      await this.logAudit(
        "CUSTOMER",
        "CREATE_LOST_REPORT",
        `Lost report ${report.id} created for category ${report.category_id || 'unclassified'}.`
      );

      return parseLostReport(rows[0]);
    } catch (error) {
      console.error("Database write failed:", error);
      throw new Error("Failed to save lost report.", { cause: error });
    }
  }

  /**
   * Every lost report owned by ONE authenticated customer. This is the only
   * list path in the phase, and it is scoped by the account id — there is no
   * "all lost reports" query anywhere.
   */
  public async getLostReportsByCustomer(customerId: string): Promise<LostReport[]> {
    try {
      const rows = await drizzleDb
        .select()
        .from(lostReportsTable)
        .where(eq(lostReportsTable.customer_id, customerId));
      return rows.map(parseLostReport);
    } catch (error) {
      console.error("Failed to list lost reports for customer:", error);
      throw new Error("Failed to list lost reports for customer.");
    }
  }

  /**
   * A single lost report, ONLY if it belongs to this customer. The ownership
   * predicate is part of the QUERY (not a post-fetch comparison a future
   * caller could forget), so a cross-customer read is impossible by
   * construction. Returns undefined for both "no such reference" and "belongs
   * to someone else" — callers surface the same 404 either way.
   */
  public async getLostReportByIdForCustomer(id: string, customerId: string): Promise<LostReport | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(lostReportsTable)
        .where(and(eq(lostReportsTable.id, id), eq(lostReportsTable.customer_id, customerId)));
      return rows[0] ? parseLostReport(rows[0]) : undefined;
    } catch (error) {
      console.error("Failed to read lost report for customer:", error);
      throw new Error("Failed to read lost report for customer.");
    }
  }

  /**
   * PHASE 16.1 (BATCH 1) — ONE lost report by public reference, NOT scoped to a
   * customer.
   *
   * WHY THIS EXISTS (and why it is deliberately separate from
   * getLostReportByIdForCustomer above): an administrator classifying a report is
   * acting on the platform's data, not on their own account, so there is no
   * customer to scope by. It is not a widening of the customer path — the
   * customer route still calls the owner-scoped method, and a cross-customer
   * reference there still yields the same 404.
   *
   * Trusted internal consumers are the Admin classification handler (behind
   * authenticateJWT + requireCurrentAdminSession + an explicit admin role check)
   * and the notification retry resolver. The latter extracts only the report
   * owner's current verified email and minimal receipt fields; it never returns
   * this row to a customer or public route. Customer-facing reads still call the
   * owner-scoped method and retain the same cross-customer 404 behaviour.
   */
  public async getLostReportById(id: string): Promise<LostReport | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(lostReportsTable)
        .where(eq(lostReportsTable.id, id));
      return rows[0] ? parseLostReport(rows[0]) : undefined;
    } catch (error) {
      console.error("Failed to read lost report by id:", error);
      throw new Error("Failed to read lost report by id.");
    }
  }

  /**
   * PHASE 16.1 (BATCH 1) — set (or CLEAR) a lost report's category, atomically
   * with its audit row.
   *
   * `categoryId === null` is a first-class request: it returns the report to
   * UNCLASSIFIED. A non-null value must already have been validated by the
   * caller against the live ACTIVE category list — this layer performs no
   * taxonomy lookup of its own, exactly like createLostReport, so there is one
   * place (routes/adminLostReports.ts) that decides what a valid category is.
   *
   * WHY A TRANSACTION: a category change that committed without its audit row
   * would be an unattributable rewrite of a customer's report, which is the one
   * thing this table's audit trail exists to prevent. If either statement fails,
   * neither lands.
   *
   * Returns the report as it now stands, so the caller can report the previous
   * and current category without a second read (and without a race between the
   * two).
   */
  public async classifyLostReport(
    id: string,
    categoryId: string | null,
    adminUser: string,
  ): Promise<LostReport | undefined> {
    try {
      const rows = await drizzleDb.transaction(async (tx) => {
        const updatedRows = await tx
          .update(lostReportsTable)
          .set({ category_id: categoryId || null, updated_at: new Date() })
          .where(eq(lostReportsTable.id, id))
          .returning();

        // The audit row commits with the change, or not at all (logAuditInTx):
        // a classification that landed without its record, or a record that
        // survived a rolled-back classification, would both be unattributable.
        await this.logAuditInTx(
          tx,
          adminUser,
          "CLASSIFY_LOST_REPORT",
          `Lost report ${id}: category set to ${categoryId || 'unclassified'}.`
        );

        return updatedRows;
      });

      return rows[0] ? parseLostReport(rows[0]) : undefined;
    } catch (error) {
      console.error("Failed to classify lost report:", error);
      throw new Error("Failed to classify lost report.", { cause: error });
    }
  }

  /**
   * Admin withdrawal of an unmatched lost report. The report is retained for
   * the owner and audit history; status=cancelled removes it from active
   * matching. Reports already in match review or resolved states are protected
   * for a separately reviewed case action.
   */
  public async adminWithdrawLostReport(
    id: string,
    reason: string,
    adminUser: string,
  ): Promise<'withdrawn' | 'not_found' | 'already_withdrawn' | 'protected_status'> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(lostReportsTable).where(eq(lostReportsTable.id, id)).for('update');
        const report = rows[0];
        if (!report) return 'not_found';
        if (report.withdrawn_at || report.status === 'cancelled') return 'already_withdrawn';
        if (report.status !== 'active') return 'protected_status';

        const updated = await tx.update(lostReportsTable).set({
          status: 'cancelled',
          withdrawn_at: new Date(),
          withdrawn_by: adminUser,
          withdrawal_reason: reason.trim(),
          updated_at: new Date(),
        }).where(and(eq(lostReportsTable.id, id), eq(lostReportsTable.status, 'active'), isNull(lostReportsTable.withdrawn_at))).returning({ id: lostReportsTable.id });
        if (updated.length === 0) return 'protected_status';

        await this.logAuditInTx(
          tx,
          adminUser,
          'ADMIN_WITHDRAW_LOST_REPORT',
          `Lost report ${id} cancelled and withdrawn from active matching. Reason: ${reason.trim()}.`,
        );
        return 'withdrawn';
      });
    } catch (error) {
      console.error('Failed to withdraw lost report:', error);
      throw new Error('Failed to withdraw lost report.', { cause: error });
    }
  }

  /**
   * Admin correction of the reporter-visible lost-item label and coarse
   * location. Only active, unmatched reports can be edited here; private
   * document hashes, customer identity, category governance and case status
   * are intentionally outside this mutation.
   */
  public async adminEditLostReport(
    id: string,
    updates: { item_name?: string; location_area?: string; location_landmark?: string | null },
    reason: string,
    adminUser: string,
  ): Promise<'updated' | 'not_found' | 'protected_status'> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(lostReportsTable).where(eq(lostReportsTable.id, id)).for('update');
        const report = rows[0];
        if (!report) return 'not_found';
        if (report.status !== 'active' || report.withdrawn_at) return 'protected_status';

        const changedFields = Object.keys(updates).filter((field) => Object.prototype.hasOwnProperty.call(updates, field));
        if (changedFields.length === 0) throw new Error('At least one editable field is required.');
        const written = await tx.update(lostReportsTable).set({
          ...updates,
          updated_at: new Date(),
        }).where(and(eq(lostReportsTable.id, id), eq(lostReportsTable.status, 'active'), isNull(lostReportsTable.withdrawn_at))).returning({ id: lostReportsTable.id });
        if (written.length === 0) return 'protected_status';

        await this.logAuditInTx(
          tx,
          adminUser,
          'ADMIN_EDIT_LOST_REPORT',
          `Lost report ${id} corrected fields [${changedFields.join(', ')}]. Reason: ${reason.trim()}.`,
        );
        return 'updated';
      });
    } catch (error) {
      console.error('Failed to edit lost report:', error);
      throw new Error('Failed to edit lost report.', { cause: error });
    }
  }

  public async adminArchiveLostReport(
    id: string, reason: string, adminUser: string,
  ): Promise<'archived' | 'not_found' | 'already_archived' | 'protected_status'> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(lostReportsTable).where(eq(lostReportsTable.id, id)).for('update');
        const report = rows[0];
        if (!report) return 'not_found';
        if (report.archived_at) return 'already_archived';
        // Active and not withdrawn is the only archive-eligible Lost Report state.
        // The route independently checks current candidate matches before calling.
        if (report.status !== 'active' || report.withdrawn_at) return 'protected_status';
        const updated = await tx.update(lostReportsTable).set({
          archived_at: new Date(), archived_by: adminUser, archive_reason: reason.trim(), updated_at: new Date(),
        }).where(and(eq(lostReportsTable.id, id), eq(lostReportsTable.status, 'active'),
          isNull(lostReportsTable.withdrawn_at), isNull(lostReportsTable.archived_at)))
          .returning({ id: lostReportsTable.id });
        if (updated.length === 0) return 'protected_status';
        await this.logAuditInTx(tx, adminUser, 'ADMIN_ARCHIVE_LOST_REPORT',
          `Lost report ${id} archived from Admin operational views. Reason: ${reason.trim()}. Customer ownership and report history retained.`);
        return 'archived';
      });
    } catch (error) {
      console.error('Failed to archive lost report:', error);
      throw new Error('Failed to archive lost report.', { cause: error });
    }
  }

  public async adminRestoreLostReport(
    id: string, reason: string, adminUser: string,
  ): Promise<'restored' | 'not_found' | 'not_archived' | 'protected_status'> {
    try {
      return await drizzleDb.transaction(async (tx) => {
        const rows = await tx.select().from(lostReportsTable).where(eq(lostReportsTable.id, id)).for('update');
        const report = rows[0];
        if (!report) return 'not_found';
        if (!report.archived_at) return 'not_archived';
        if (report.status !== 'active' || report.withdrawn_at) return 'protected_status';
        const updated = await tx.update(lostReportsTable).set({
          archived_at: null, archived_by: null, archive_reason: null, updated_at: new Date(),
        }).where(and(eq(lostReportsTable.id, id), eq(lostReportsTable.status, 'active'),
          isNull(lostReportsTable.withdrawn_at), isNotNull(lostReportsTable.archived_at)))
          .returning({ id: lostReportsTable.id });
        if (updated.length === 0) return 'not_archived';
        await this.logAuditInTx(tx, adminUser, 'ADMIN_RESTORE_LOST_REPORT',
          `Lost report ${id} restored to Admin operational views. Reason: ${reason.trim()}.`);
        return 'restored';
      });
    } catch (error) {
      console.error('Failed to restore lost report:', error);
      throw new Error('Failed to restore lost report.', { cause: error });
    }
  }

  /**
   * PHASE 11A — a BOUNDED page of lost reports for the admin console.
   *
   * WHY THIS EXISTS
   * The Phase 11 forensic audit found that lost reports had no administrative
   * surface at all: an administrator could not see, count or triage them. This
   * is the read that fixes that. It is READ-ONLY — no update, delete or
   * lifecycle transition is added anywhere.
   *
   * BOUNDING: mirrors listAdminClaims' proven shape — newest first, deterministic
   * tie-break on id, and a `limit + offset + 1` fetch so `hasMore` is derived
   * from the data rather than from a second COUNT query (which could disagree
   * with the page it describes).
   *
   * PRIVACY: this returns raw rows, exactly like listAdminClaims. The whitelist
   * is applied by the caller through toAdminSafeLostReportView, which omits
   * `document_number_hash` and `customer_id`. Do not hand this result to a
   * client directly.
   *
   * PHASE 16.1 (GEO-16-04) — optional `county` filter. The value must already be
   * a CANONICAL county name (the route validates it with resolveCountyName()
   * before calling this method; this layer never canonicalises). It becomes a
   * plain equality on `lost_reports.county`, which is what keeps the existing
   * `idx_lost_reports_county` index usable — the filter is part of the SAME
   * bounded, newest-first query, so pagination stays correct: `hasMore` is
   * derived from the filtered result set, never from an unfiltered one.
   *
   * PHASE 16.1 (BATCH 1) — optional `unclassifiedOnly` filter. It is
   * `category_id IS NULL` and it composes with `county` through `and(...)`, so
   * "unclassified reports in Mombasa" is one query and its page, its `hasMore`
   * and its possible-match counts all describe the same filtered set. The
   * predicate is identical to the one the UI label promises: a report with an
   * EMPTY-STRING category would not be "unclassified" here, but the create and
   * classify paths both normalise an empty selection to NULL, so that state does
   * not exist in practice.
   */
  public async listAdminLostReports(opts: {
    limit: number;
    offset: number;
    county?: string | null;
    unclassifiedOnly?: boolean;
    search?: string | null;
    status?: 'all' | 'active' | 'withdrawn';
    archive?: 'active' | 'archived' | 'all';
  }): Promise<{ rows: LostReport[]; hasMore: boolean }> {
    try {
      const limit = opts.limit;
      const offset = opts.offset;
      // An absent/null county means "all counties" — it must not be turned into
      // `county = NULL`, which would match nothing (or only the legacy rows).
      const county = typeof opts.county === 'string' && opts.county ? opts.county : null;

      const conditions: any[] = [];
      if (county) conditions.push(eq(lostReportsTable.county, county));
      if (opts.unclassifiedOnly) conditions.push(isNull(lostReportsTable.category_id));
      const search = typeof opts.search === 'string' ? opts.search.trim() : '';
      if (search) {
        const pattern = '%' + search + '%';
        conditions.push(or(
          ilike(lostReportsTable.id, pattern),
          ilike(lostReportsTable.item_name, pattern),
        ));
      }
      if (opts.status === 'active') {
        conditions.push(and(eq(lostReportsTable.status, 'active'), isNull(lostReportsTable.withdrawn_at)));
      } else if (opts.status === 'withdrawn') {
        conditions.push(isNotNull(lostReportsTable.withdrawn_at));
      }
      if (opts.archive === 'archived') {
        conditions.push(isNotNull(lostReportsTable.archived_at));
      } else if (opts.archive !== 'all') {
        conditions.push(isNull(lostReportsTable.archived_at));
      }
      // `undefined` (no filter) is what the query builder treats as "no WHERE
      // clause", so the unfiltered request stays byte-for-byte the pre-existing
      // one rather than gaining an always-true predicate.
      const where = conditions.length === 0 ? undefined : conditions.length === 1 ? conditions[0] : and(...conditions);

      const rows = await drizzleDb
        .select()
        .from(lostReportsTable)
        .where(where)
        .orderBy(desc(lostReportsTable.created_at), desc(lostReportsTable.id))
        .limit(offset + limit + 1);

      const page = rows.slice(offset, offset + limit).map(parseLostReport);
      const hasMore = rows.length > offset + limit;
      return { rows: page, hasMore };
    } catch (error) {
      console.error("Failed to list lost reports for admin:", error);
      throw new Error("Failed to list lost reports for admin.");
    }
  }

  // ==========================================================================
  // GATE C / STAGE C2 — WEBHOOK DELIVERY RECORDS
  //
  // ONE DELIVERY ATTEMPT, ONE ROW, ONE REQUEST.
  //
  //   recordWebhookDelivery()          INSERT on arrival, status 'received'
  //   markWebhookDeliveryProcessing()  'received' -> 'processing'
  //   finishWebhookDelivery()          open -> exactly ONE terminal status
  //
  // WHY THE TRANSITIONS ARE COMPARE-AND-SWAP. Every update names the state it
  // expects to find (`status = 'received'`, or `status IN (open statuses)`), so a
  // settled row can never be rewritten and two concurrent requests for the same
  // id cannot both move it. The method returns whether a row actually moved; a
  // caller that gets `false` must NOT conclude the delivery was processed.
  //
  // WHY NOTHING HERE THROWS A FALSE SUCCESS. A failed read or write raises, and
  // the caller (services/webhookDeliveryLog.ts) turns that into "we could not
  // record this delivery" — it never turns it into a recorded success. Nothing in
  // this section makes a financial decision; the only writer of `reconciled` is a
  // settlement built from a C1 outcome that itself reported a reconciliation.
  // ==========================================================================

  /**
   * Records the ARRIVAL of a delivery. Called before the handler decides
   * anything, so a delivery the application later refuses still leaves a trace —
   * which is the entire point of this stage.
   */
  public async recordWebhookDelivery(input: WebhookDeliveryRecordInput): Promise<void> {
    try {
      await drizzleDb.insert(webhookDeliveriesTable).values({
        id: input.id,
        provider: 'intasend',
        event_topic: input.eventTopic ?? null,
        event_category: input.eventCategory,
        authenticated: input.authenticated ?? null,
        // An arrival is never a terminal state and never carries a result.
        status: 'received',
        outcome_code: null,
        retryable: null,
        http_status: null,
        claim_id: input.claimId ?? null,
        payment_session_id: input.paymentSessionId ?? null,
        provider_invoice_id: input.providerInvoiceId ?? null,
        provider_reference: input.providerReference ?? null,
        payload_fingerprint: input.payloadFingerprint ?? null,
        diagnostic: input.diagnostic ?? null,
        received_at: input.receivedAt ?? new Date(),
        processed_at: null,
      });
    } catch (error) {
      console.error('Failed to record webhook delivery:', error);
      throw new Error('Failed to record webhook delivery.', { cause: error });
    }
  }

  /**
   * Marks an arrival as actively processing. Open-only CAS: returns false when
   * the row is missing or already settled, and never resurrects a terminal row.
   */
  public async markWebhookDeliveryProcessing(deliveryId: string): Promise<boolean> {
    try {
      const rows = await drizzleDb
        .update(webhookDeliveriesTable)
        .set({ status: 'processing' })
        .where(
          and(
            eq(webhookDeliveriesTable.id, deliveryId),
            eq(webhookDeliveriesTable.status, 'received'),
          ),
        )
        .returning({ id: webhookDeliveriesTable.id });
      return (rows as any[]).length > 0;
    } catch (error) {
      console.error('Failed to mark webhook delivery as processing:', error);
      throw new Error('Failed to mark webhook delivery as processing.', { cause: error });
    }
  }

  /**
   * Settles a delivery with the status the provider ACTUALLY received.
   *
   * VALIDATION BEFORE THE WRITE, because the in-memory test double does not
   * enforce the CHECK constraints the DDL declares: an open or invented status
   * would be persisted in tests and rejected only in production.
   */
  public async finishWebhookDelivery(
    deliveryId: string,
    settlement: WebhookDeliverySettlement,
  ): Promise<boolean> {
    if (!isWebhookDeliveryStatus(settlement.status)) {
      throw new Error(`Refusing to settle a webhook delivery with an unknown status.`);
    }
    if (isOpenWebhookDeliveryStatus(settlement.status)) {
      throw new Error('Refusing to settle a webhook delivery into a non-terminal status.');
    }
    if (!Number.isInteger(settlement.httpStatus) || settlement.httpStatus < 100 || settlement.httpStatus > 599) {
      throw new Error('Refusing to settle a webhook delivery without a real HTTP status.');
    }

    try {
      const patch: Record<string, any> = {
        status: settlement.status,
        outcome_code: settlement.outcomeCode ?? null,
        retryable: settlement.retryable ?? null,
        http_status: settlement.httpStatus,
        processed_at: settlement.processedAt ?? new Date(),
        diagnostic: settlement.diagnostic ?? null,
      };
      // Correlation learned during processing is filled in only when present; a
      // null here must not erase an id recorded at arrival.
      if (settlement.claimId) patch.claim_id = settlement.claimId;
      if (settlement.paymentSessionId) patch.payment_session_id = settlement.paymentSessionId;
      // `undefined` = no verdict was reached, so the column keeps whatever the
      // arrival wrote (NULL) instead of asserting a check that never ran.
      if (settlement.authenticated !== undefined) patch.authenticated = settlement.authenticated;

      const rows = await drizzleDb
        .update(webhookDeliveriesTable)
        .set(patch)
        .where(
          and(
            eq(webhookDeliveriesTable.id, deliveryId),
            inArray(webhookDeliveriesTable.status, [...WEBHOOK_DELIVERY_OPEN_STATUSES]),
          ),
        )
        .returning({ id: webhookDeliveriesTable.id });
      return (rows as any[]).length > 0;
    } catch (error) {
      console.error('Failed to settle webhook delivery:', error);
      throw new Error('Failed to settle webhook delivery.', { cause: error });
    }
  }

  // ==========================================================================
  // GATE C / STAGE C2 — READ PATH (administrator console, READ-ONLY)
  // ==========================================================================

  /**
   * Bounded, read-only listing of recorded deliveries.
   *
   * WHAT IT CANNOT DO: it selects only. It never acknowledges, replays or
   * re-settles anything, and it never returns the payload — only a fingerprint,
   * which is a digest of the fields that identify the event.
   *
   * WHY THE PAGE IS RE-SORTED AND RE-CUT IN JS. The test double matches rows but
   * applies no ORDER BY/LIMIT, so trusting it would make an unbounded page look
   * correct in tests and unbounded in production. Sorting and slicing here means
   * the same bounds hold on both engines, mirroring listAdminClaims().
   *
   * WHY SESSION RESOLUTION IS DERIVED. See deriveWebhookSessionResolution(): it is
   * history-wide, so it cannot live as a column on this row.
   */
  public async listAdminWebhookDeliveries(
    params: AdminWebhookDeliveryListParams = {},
  ): Promise<{ rows: AdminWebhookDeliveryRow[]; hasMore: boolean }> {
    const limit = Math.min(
      Math.max(1, Math.floor(params.limit ?? WEBHOOK_DELIVERY_PAGE_DEFAULT)),
      WEBHOOK_DELIVERY_PAGE_MAX,
    );
    const offset = Math.max(0, Math.floor(params.offset ?? 0));

    try {
      const where: any[] = [];
      if (params.statuses && params.statuses.length > 0) {
        // CLOSED vocabulary: an unrecognised status filter must not silently widen
        // the page to "everything" — that is how a caller ends up believing it
        // filtered for refusals when it filtered for nothing.
        const statuses = params.statuses.filter((status) => isWebhookDeliveryStatus(status));
        if (statuses.length === 0) return { rows: [], hasMore: false };
        where.push(inArray(webhookDeliveriesTable.status, statuses as any));
      }
      if (params.eventCategory) {
        where.push(eq(webhookDeliveriesTable.event_category, params.eventCategory));
      }
      if (params.claimId) where.push(eq(webhookDeliveriesTable.claim_id, params.claimId));
      if (params.paymentSessionId) {
        where.push(eq(webhookDeliveriesTable.payment_session_id, params.paymentSessionId));
      }
      if (params.providerInvoiceId) {
        where.push(eq(webhookDeliveriesTable.provider_invoice_id, params.providerInvoiceId));
      }
      if (params.receivedFrom) {
        where.push(gte(webhookDeliveriesTable.received_at, params.receivedFrom));
      }
      if (params.receivedTo) {
        where.push(lte(webhookDeliveriesTable.received_at, params.receivedTo));
      }

      const rawRows: any[] = await drizzleDb
        .select({
          id: webhookDeliveriesTable.id,
          provider: webhookDeliveriesTable.provider,
          event_topic: webhookDeliveriesTable.event_topic,
          event_category: webhookDeliveriesTable.event_category,
          authenticated: webhookDeliveriesTable.authenticated,
          status: webhookDeliveriesTable.status,
          outcome_code: webhookDeliveriesTable.outcome_code,
          retryable: webhookDeliveriesTable.retryable,
          http_status: webhookDeliveriesTable.http_status,
          claim_id: webhookDeliveriesTable.claim_id,
          payment_session_id: webhookDeliveriesTable.payment_session_id,
          provider_invoice_id: webhookDeliveriesTable.provider_invoice_id,
          provider_reference: webhookDeliveriesTable.provider_reference,
          payload_fingerprint: webhookDeliveriesTable.payload_fingerprint,
          diagnostic: webhookDeliveriesTable.diagnostic,
          received_at: webhookDeliveriesTable.received_at,
          processed_at: webhookDeliveriesTable.processed_at,
        })
        .from(webhookDeliveriesTable)
        .where(where.length > 0 ? and(...where) : undefined)
        .orderBy(desc(webhookDeliveriesTable.received_at), desc(webhookDeliveriesTable.id))
        .limit(limit + 1);

      const sorted = [...rawRows].sort((a, b) => {
        const at = toMs(a.received_at) ?? 0;
        const bt = toMs(b.received_at) ?? 0;
        if (bt !== at) return bt - at;
        return String(b.id ?? '').localeCompare(String(a.id ?? ''));
      });
      const page = sorted.slice(offset, offset + limit);
      const hasMore = sorted.length > offset + limit;
      const resolution = await this.webhookSessionResolutions(page);

      return {
        rows: page.map((r) => {
          const status = String(r.status ?? '');
          const sessionId = r.payment_session_id ? String(r.payment_session_id) : '';
          // No recorded session id, or an id with no local session row, is
          // `no_payment_session` — never a resolution. A session that exists but
          // is not confirmed is `unresolved`.
          const sessionResolution: WebhookSessionResolution = sessionId
            ? resolution.get(sessionId) ?? 'no_payment_session'
            : 'no_payment_session';
          return {
            id: String(r.id),
            provider: String(r.provider ?? ''),
            event_topic: r.event_topic ?? null,
            event_category: String(r.event_category ?? ''),
            authenticated: r.authenticated === null || r.authenticated === undefined
              ? null
              : r.authenticated === true,
            status,
            outcome_code: r.outcome_code ?? null,
            retryable: r.retryable === null || r.retryable === undefined
              ? null
              : r.retryable === true,
            http_status: r.http_status === null || r.http_status === undefined
              ? null
              : Number(r.http_status),
            claim_id: r.claim_id ?? null,
            payment_session_id: r.payment_session_id ?? null,
            provider_invoice_id: r.provider_invoice_id ?? null,
            provider_reference: r.provider_reference ?? null,
            payload_fingerprint: r.payload_fingerprint ?? null,
            diagnostic: r.diagnostic ?? null,
            received_at: toIsoOrNull(r.received_at) ?? '',
            processed_at: toIsoOrNull(r.processed_at),
            // An OPEN status is INCOMPLETE, never success.
            is_open: isOpenWebhookDeliveryStatus(status),
            session_resolution: sessionResolution,
          };
        }),
        hasMore,
      };
    } catch (error) {
      console.error('Failed to list webhook deliveries:', error);
      throw new Error('Failed to list webhook deliveries.', { cause: error });
    }
  }

  /**
   * Session resolution keyed by payment_session_id for one page of deliveries.
   * Two extra BOUNDED reads (session confirmations, reconciling deliveries). A
   * failure degrades to `unresolved` — a diagnostic aid must not become a new
   * outage, and silence must never be reported as a resolution.
   */
  private async webhookSessionResolutions(
    page: any[],
  ): Promise<Map<string, WebhookSessionResolution>> {
    const result = new Map<string, WebhookSessionResolution>();
    const sessionIds = Array.from(
      new Set(
        page
          .map((r) => (r.payment_session_id ? String(r.payment_session_id) : ''))
          .filter((id) => id.length > 0),
      ),
    );
    if (sessionIds.length === 0) return result;

    let confirmedById = new Map<string, string | null>();
    let reconciledBySession = new Map<string, Array<string | null>>();
    try {
      const sessionRows: any[] = await drizzleDb
        .select({
          id: paymentSessionsTable.id,
          confirmed_at: paymentSessionsTable.confirmed_at,
        })
        .from(paymentSessionsTable)
        .where(inArray(paymentSessionsTable.id, sessionIds));
      confirmedById = new Map(
        sessionRows.map((s) => [String(s.id), toIsoOrNull(s.confirmed_at)]),
      );

      const reconciledRows: any[] = await drizzleDb
        .select({
          payment_session_id: webhookDeliveriesTable.payment_session_id,
          received_at: webhookDeliveriesTable.received_at,
        })
        .from(webhookDeliveriesTable)
        .where(
          and(
            eq(webhookDeliveriesTable.status, 'reconciled'),
            inArray(webhookDeliveriesTable.payment_session_id, sessionIds),
          ),
        );
      for (const r of reconciledRows) {
        const key = String(r.payment_session_id ?? '');
        if (!key) continue;
        const list = reconciledBySession.get(key) ?? [];
        list.push(toIsoOrNull(r.received_at));
        reconciledBySession.set(key, list);
      }
    } catch (error) {
      console.error('Failed to derive webhook session resolution:', error);
      return result;
    }

    for (const row of page) {
      const sessionId = row.payment_session_id ? String(row.payment_session_id) : '';
      // An id with no local session row is not a resolution — it is an
      // association this application cannot stand behind, so it stays absent
      // from the map and the caller reports `no_payment_session`.
      if (!sessionId || !confirmedById.has(sessionId)) continue;
      result.set(
        sessionId,
        deriveWebhookSessionResolution({
          deliveryStatus: String(row.status ?? ''),
          deliveryReceivedAt: toIsoOrNull(row.received_at),
          sessionConfirmedAt: confirmedById.get(sessionId) ?? null,
          reconciledDeliveryReceivedAt: reconciledBySession.get(sessionId) ?? [],
        }),
      );
    }
    return result;
  }

  // ==========================================================================
  // AGENT DASHBOARD BATCH 2 — PAYOUT DESTINATION CHANGES

  //
  // A proposed destination lives ONLY in `agent_payout_destination_changes`
  // until BOTH real phone verification and admin approval exist. Nothing in this
  // section writes `agents` except activateAgentPayoutDestinationChange(), whose
  // first statement is the policy guard.
  //
  // `live_key` is the agent id while a change is live and NULL once terminal.
  // The unique index on it is the single-live-request guarantee; terminal rows
  // therefore accumulate as history without blocking a later request.
  // ==========================================================================

  /** The one LIVE request for this agent, newest first. */
  public async getLiveAgentPayoutDestinationChange(agentId: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(agentPayoutDestinationChangesTable)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.agent_id, agentId),
            inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
          ),
        );
      // Sorted here as well as in SQL: the in-memory test double does not apply
      // ORDER BY, and "the newest live row" must not depend on harness details.
      const sorted = [...rows].sort(
        (a: any, b: any) =>
          new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime(),
      );
      return sorted[0];
    } catch (error) {
      console.error("Failed to read live agent payout destination change:", error);
      return undefined;
    }
  }

  /**
   * MEDIUM-2 — THE NEWEST request for this agent, INCLUDING TERMINAL ONES.
   *
   * getLiveAgentPayoutDestinationChange() above deliberately returns only live
   * rows, so the moment a request was rejected, expired or activated it
   * disappeared from the agent's dashboard: the agent could not see the
   * outcome, and an administrator's rejection reason was unreachable. This
   * read is the agent-scoped "what happened to my last request" query.
   *
   * SCOPING: `agent_id = agentId` is part of the WHERE clause, exactly like
   * getAgentPayoutDestinationChangeById(), so another agent's history cannot
   * resolve. The caller projects through toAgentPayoutChangeView(), which
   * exposes the MASKED proposed destination only.
   */
  public async getLatestAgentPayoutDestinationChange(agentId: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(agentPayoutDestinationChangesTable)
        .where(eq(agentPayoutDestinationChangesTable.agent_id, agentId))
        .orderBy(
          desc(agentPayoutDestinationChangesTable.created_at),
          desc(agentPayoutDestinationChangesTable.id),
        )
        .limit(1);
      // Sorted here as well as in SQL for the same reason as the live read: the
      // in-memory test double does not apply ORDER BY, and "the newest row" must
      // not depend on harness details. The id tie-break keeps the choice stable
      // when two rows share a millisecond.
      const sorted = [...rows].sort((a: any, b: any) => {
        const byCreated =
          new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
        if (byCreated !== 0) return byCreated;
        return String(b.id ?? '').localeCompare(String(a.id ?? ''));
      });
      return sorted[0];
    } catch (error) {
      console.error("Failed to read the latest agent payout destination change:", error);
      return undefined;
    }
  }

  /**
   * Retire every live request whose TTL has elapsed.
   *
   * Clearing `live_key` is part of the transition: an expired row must release
   * the agent's single live slot, otherwise the unique index would refuse the
   * next request forever.
   */
  public async expireStaleAgentPayoutDestinationChanges(
    agentId: string,
    now: Date = new Date(),
  ): Promise<number> {
    try {
      const rows = await drizzleDb
        .update(agentPayoutDestinationChangesTable)
        .set({ status: "expired", live_key: null, updated_at: now } as any)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.agent_id, agentId),
            inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
            lte(agentPayoutDestinationChangesTable.expires_at, now),
          ),
        )
        .returning({
          id: agentPayoutDestinationChangesTable.id,
          proposed_destination: agentPayoutDestinationChangesTable.proposed_destination,
        });
      // EXPIRY IS A STATUS TRANSITION, so it is audited like every other one.
      // Masked destination only; a failed audit write must not undo the expiry.
      for (const row of rows as any[]) {
        try {
          await this.logAudit(
            "SYSTEM",
            "AGENT_PAYOUT_DESTINATION_CHANGE_EXPIRED",
            `Payout destination change ${row.id} expired before it was verified and approved ` +
              `(proposed Personal M-Pesa ${maskPayoutDestinationForLog(row.proposed_destination)}). ` +
              `The active destination was not changed.`,
          );
        } catch (auditError) {
          console.error("Failed to audit an expired payout destination change:", auditError);
        }
      }
      return rows.length;
    } catch (error) {
      console.error("Failed to expire stale agent payout destination changes:", error);
      return 0;
    }
  }

  /**
   * Insert a proposed change.
   *
   * Returns the created row, or NULL when the database refused it because this
   * agent already has a live request. That conflict is the concurrency
   * guarantee, not an application-level check: `ON CONFLICT (live_key) DO
   * NOTHING` means two simultaneous submissions cannot both become live.
   */
  public async createAgentPayoutDestinationChange(params: {
    id: string;
    agentId: string;
    proposedDestination: string;
    proposedPayoutMethod: string;
    destinationFormatEligible: boolean;
    expiresAt: Date;
  }): Promise<any | null> {
    try {
      const now = new Date();
      const rows = await drizzleDb
        .insert(agentPayoutDestinationChangesTable)
        .values({
          id: params.id,
          agent_id: params.agentId,
          live_key: params.agentId,
          proposed_destination: params.proposedDestination,
          proposed_payout_method: params.proposedPayoutMethod,
          destination_format_eligible: params.destinationFormatEligible,
          status: "pending_verification",
          phone_verified_at: null,
          phone_verification_provider_ref: null,
          attested_at: null,
          attested_by: null,
          attestation_method: null,
          attestation_note: null,
          admin_approved_at: null,
          admin_approved_by: null,
          admin_rejected_at: null,
          admin_rejected_by: null,
          rejection_reason: null,
          activated_at: null,
          expires_at: params.expiresAt,
          created_at: now,
          updated_at: now,
        } as any)
        .onConflictDoNothing({ target: agentPayoutDestinationChangesTable.live_key })
        .returning();
      return rows[0] ?? null;
    } catch (error) {
      console.error("Failed to create agent payout destination change:", error);
      throw new Error("Failed to record the payout destination change.");
    }
  }

  /**
   * One change, scoped to its owner. Both predicates are in the WHERE clause,
   * so a change id belonging to another agent simply does not resolve.
   */
  public async getAgentPayoutDestinationChangeById(
    id: string,
    agentId: string,
  ): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(agentPayoutDestinationChangesTable)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.id, id),
            eq(agentPayoutDestinationChangesTable.agent_id, agentId),
          ),
        )
        .limit(1);
      return rows[0];
    } catch (error) {
      console.error("Failed to read agent payout destination change:", error);
      return undefined;
    }
  }

  /**
   * ADMIN read of one change. Deliberately NOT agent-scoped: an administrator
   * reviews requests across agents. The caller projects through
   * toAgentPayoutChangeView(), which masks the proposed destination.
   */
  public async getAgentPayoutDestinationChangeByIdForAdmin(id: string): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(agentPayoutDestinationChangesTable)
        .where(eq(agentPayoutDestinationChangesTable.id, id))
        .limit(1);
      return rows[0];
    } catch (error) {
      console.error("Failed to read agent payout destination change for admin:", error);
      return undefined;
    }
  }

  /**
   * A bounded admin page of change requests. Raw rows: the route must project
   * through toAgentPayoutChangeView() before responding so the proposed
   * destination is masked.
   *
   * MEDIUM-3 — FILTERING, ORDERING AND THE PAGE WINDOW ALL HAPPEN IN SQL.
   *
   * The first implementation selected every row, sorted the whole table in
   * JavaScript and then sliced it, so the database transferred the complete
   * history on every admin page view. This mirrors the proven shape used by
   * listAdminClaims()/listAdminLostReports() instead:
   *
   *   * the status filter is a WHERE clause (the same `IN (...)` the status
   *     vocabulary already uses);
   *   * ordering is `created_at DESC, id DESC` — deterministic, so two rows
   *     created in the same millisecond cannot swap between pages;
   *   * the read is bounded to `offset + limit + 1` rows (never the whole
   *     table) and `hasMore` is derived from that one extra row rather than a
   *     second COUNT query that could disagree with the page it describes.
   */
  public async listAdminAgentPayoutDestinationChanges(opts: {
    statuses?: readonly string[] | null;
    limit: number;
    offset: number;
  }): Promise<{ rows: any[]; hasMore: boolean }> {
    try {
      const statuses = Array.isArray(opts.statuses) && opts.statuses.length > 0 ? opts.statuses : null;
      const rows = await drizzleDb
        .select()
        .from(agentPayoutDestinationChangesTable)
        .where(statuses ? inArray(agentPayoutDestinationChangesTable.status, [...statuses]) : undefined)
        .orderBy(
          desc(agentPayoutDestinationChangesTable.created_at),
          desc(agentPayoutDestinationChangesTable.id),
        )
        .limit(opts.offset + opts.limit + 1);
      const page = rows.slice(opts.offset, opts.offset + opts.limit);
      return { rows: page, hasMore: rows.length > opts.offset + opts.limit };
    } catch (error) {
      console.error("Failed to list agent payout destination changes for admin:", error);
      throw new Error("Failed to list payout destination changes.");
    }
  }

  /**
   * Record an administrator's decision on a change.
   *
   * APPROVAL IS NOT ACTIVATION. This method only writes the approval fact; the
   * caller must then ask activateAgentPayoutDestinationChange(), which still
   * requires REAL phone verification. An approval on an unverified change
   * therefore leaves `agents` untouched — by construction, not by convention.
   */
  public async recordAgentPayoutDestinationAdminDecision(params: {
    id: string;
    decision: "approve" | "reject";
    actor: string;
    reason?: string | null;
    now?: Date;
  }): Promise<{ ok: boolean; code: string; row?: any }> {
    const now = params.now ?? new Date();
    const existing = await this.getAgentPayoutDestinationChangeByIdForAdmin(params.id);
    if (!existing) return { ok: false, code: "NOT_FOUND" };

    if (
      existing.activated_at ||
      existing.admin_rejected_at ||
      existing.status === "activated" ||
      existing.status === "rejected"
    ) {
      return { ok: false, code: "TERMINAL", row: existing };
    }

    const expiresAt = existing.expires_at ? new Date(existing.expires_at).getTime() : NaN;
    if (Number.isFinite(expiresAt) && expiresAt <= now.getTime()) {
      await drizzleDb
        .update(agentPayoutDestinationChangesTable)
        .set({ status: "expired", live_key: null, updated_at: now } as any)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.id, params.id),
            inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
          ),
        );
      return { ok: false, code: "EXPIRED" };
    }

    try {
      if (params.decision === "approve") {
        if (existing.admin_approved_at) return { ok: true, code: "ALREADY_APPROVED", row: existing };

        // PHASE 2 — TWO INDEPENDENT ADMINISTRATORS, IN ORDER.
        //
        // 1. There must be a COMPLETE phone-call attestation. An approval on its
        //    own proves nothing about who controls the number.
        // 2. The approver must NOT be the administrator who attested the call.
        //    The database has the same rule in
        //    agent_payout_changes_dual_control_check, so this is defence in
        //    depth rather than the only guard.
        const attestation = evaluateAgentPayoutAttestation(existing);
        if (!attestation.complete && !existing.phone_verified_at) {
          return { ok: false, code: "ATTESTATION_REQUIRED", row: existing };
        }
        if (
          attestation.complete &&
          normalizeAgentPayoutActor(existing.attested_by) === normalizeAgentPayoutActor(params.actor)
        ) {
          return { ok: false, code: "ATTESTER_APPROVER_CONFLICT", row: existing };
        }

        const rows = await drizzleDb
          .update(agentPayoutDestinationChangesTable)
          .set({ admin_approved_at: now, admin_approved_by: params.actor, updated_at: now } as any)
          .where(
            and(
              eq(agentPayoutDestinationChangesTable.id, params.id),
              inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
              isNull(agentPayoutDestinationChangesTable.admin_approved_at),
              or(
                isNotNull(agentPayoutDestinationChangesTable.attested_at),
                isNotNull(agentPayoutDestinationChangesTable.phone_verified_at),
              ),
            ),
          )
          .returning();
        if (!rows[0]) return { ok: false, code: "STATE_CONFLICT" };
        return { ok: true, code: "APPROVED", row: rows[0] };
      }

      const reason = params.reason ? String(params.reason) : null;
      const rows = await drizzleDb
        .update(agentPayoutDestinationChangesTable)
        .set({
          status: "rejected",
          live_key: null,
          admin_rejected_at: now,
          admin_rejected_by: params.actor,
          rejection_reason: reason,
          updated_at: now,
        } as any)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.id, params.id),
            inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
            isNull(agentPayoutDestinationChangesTable.admin_rejected_at),
          ),
        )
        .returning();
      if (!rows[0]) return { ok: false, code: "STATE_CONFLICT" };
      return { ok: true, code: "REJECTED", row: rows[0] };
    } catch (error) {
      console.error("Failed to record agent payout destination admin decision:", error);
      return { ok: false, code: "WRITE_FAILED" };
    }
  }

  /**
   * PHASE 2 — RECORD AN ADMINISTRATOR'S PHONE-CALL ATTESTATION.
   *
   * This is NOT phone verification and MUST NOT write `phone_verified_at`.
   * It records that an administrator called the proposed number and confirmed
   * control of it, together with a required, bounded note describing the call.
   * A second, DIFFERENT administrator must approve before activation.
   *
   * Every failure is a refusal with a stable code; a partial attestation is
   * never written (the table's CHECK constraint also enforces completeness).
   */
  public async recordAgentPayoutDestinationAttestation(params: {
    id: string;
    actor: string;
    note: string;
    method?: string;
    now?: Date;
  }): Promise<{ ok: boolean; code: string; row?: any }> {
    const actorRaw = typeof params.actor === "string" ? params.actor.trim() : "";
    const actor = normalizeAgentPayoutActor(actorRaw);
    const note = typeof params.note === "string" ? params.note.trim() : "";
    const method = params.method ?? AGENT_PAYOUT_ATTESTATION_METHOD;

    if (!actor) return { ok: false, code: "INVALID_ACTOR" };
    if (method !== AGENT_PAYOUT_ATTESTATION_METHOD) {
      return { ok: false, code: "ATTESTATION_METHOD_UNSUPPORTED" };
    }
    if (!note) return { ok: false, code: "ATTESTATION_NOTE_REQUIRED" };
    if (note.length > AGENT_PAYOUT_ATTESTATION_NOTE_MAX_LENGTH) {
      return { ok: false, code: "ATTESTATION_NOTE_TOO_LONG" };
    }

    const now = params.now ?? new Date();
    const existing = await this.getAgentPayoutDestinationChangeByIdForAdmin(params.id);
    if (!existing) return { ok: false, code: "NOT_FOUND" };
    if (
      existing.activated_at ||
      existing.admin_rejected_at ||
      existing.status === "activated" ||
      existing.status === "rejected"
    ) {
      return { ok: false, code: "TERMINAL", row: existing };
    }
    if (existing.attested_at) return { ok: true, code: "ALREADY_ATTESTED", row: existing };
    if (
      existing.admin_approved_by &&
      normalizeAgentPayoutActor(existing.admin_approved_by) === actor
    ) {
      // The same person cannot both approve and attest. Refusing here keeps the
      // stored row consistent with the dual-control CHECK constraint.
      return { ok: false, code: "ATTESTER_APPROVER_CONFLICT", row: existing };
    }

    const expiresAt = existing.expires_at ? new Date(existing.expires_at).getTime() : NaN;
    if (Number.isFinite(expiresAt) && expiresAt <= now.getTime()) {
      await drizzleDb
        .update(agentPayoutDestinationChangesTable)
        .set({ status: "expired", live_key: null, updated_at: now } as any)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.id, params.id),
            inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
          ),
        );
      return { ok: false, code: "EXPIRED" };
    }

    try {
      const rows = await drizzleDb
        .update(agentPayoutDestinationChangesTable)
        .set({
          attested_at: now,
          attested_by: actorRaw,
          attestation_method: method,
          attestation_note: note,
          // The attestation is the agent-side proof this build can obtain, so the
          // persisted status moves out of `pending_verification` while remaining
          // LIVE (it still occupies the agent's single request slot).
          status: "pending_admin_approval",
          updated_at: now,
        } as any)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.id, params.id),
            inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
            isNull(agentPayoutDestinationChangesTable.attested_at),
          ),
        )
        .returning();
      if (!rows[0]) return { ok: false, code: "STATE_CONFLICT" };

      try {
        await this.logAudit(
          actorRaw,
          "AGENT_PAYOUT_DESTINATION_ATTESTED",
          `Administrator ${actorRaw} recorded a phone-call attestation for payout destination change ${rows[0].id} ` +
            `(proposed Personal M-Pesa ${maskPayoutDestinationForLog(rows[0].proposed_destination)}; ` +
            `note length ${note.length}). A DIFFERENT administrator must approve before activation. ` +
            `No phone verification was performed and no verification code was sent.`,
        );
      } catch (auditError) {
        console.error("Failed to audit a payout destination attestation:", auditError);
      }
      return { ok: true, code: "ATTESTED", row: rows[0] };
    } catch (error) {
      console.error("Failed to record agent payout destination attestation:", error);
      return { ok: false, code: "WRITE_FAILED" };
    }
  }

  /**
   * PROVIDER ATTESTATION BOUNDARY — NOT REACHABLE FROM ANY HTTP ROUTE.
   *
   * This is the ONLY writer of `phone_verified_at`. It exists so a future, REAL
   * delivery-channel adapter (SMS or WhatsApp) has one narrowly-scoped place to
   * record that a code was delivered to the proposed number and returned
   * successfully. Until `AGENT_PAYOUT_PHONE_VERIFICATION_ADAPTER_IMPLEMENTED`
   * becomes true and a route is deliberately wired to it, nothing calls this.
   *
   * The `providerRef` is REQUIRED and non-empty: an attestation with no
   * provider-side reference is not evidence and is refused. The code itself is
   * never passed here and never stored — no challenge table exists.
   */
  public async recordAgentPayoutDestinationPhoneVerification(params: {
    id: string;
    providerRef: string;
    verifiedAt?: Date;
  }): Promise<{ ok: boolean; code: string; row?: any }> {
    if (!params.providerRef || !String(params.providerRef).trim()) {
      return { ok: false, code: "INVALID_ATTESTATION" };
    }

    const existing = await this.getAgentPayoutDestinationChangeByIdForAdmin(params.id);
    if (!existing) return { ok: false, code: "NOT_FOUND" };
    if (existing.activated_at || existing.admin_rejected_at || existing.status === "rejected") {
      return { ok: false, code: "TERMINAL", row: existing };
    }
    if (existing.phone_verified_at) return { ok: true, code: "ALREADY_VERIFIED", row: existing };

    const now = params.verifiedAt ?? new Date();
    const expiresAt = existing.expires_at ? new Date(existing.expires_at).getTime() : NaN;
    if (Number.isFinite(expiresAt) && expiresAt <= now.getTime()) {
      await drizzleDb
        .update(agentPayoutDestinationChangesTable)
        .set({ status: "expired", live_key: null, updated_at: now } as any)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.id, params.id),
            inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
          ),
        );
      return { ok: false, code: "EXPIRED" };
    }

    try {
      // MEDIUM-1 — THE PERSISTED STATUS FOLLOWS THE FACTS, IN EITHER ORDER.
      //
      // The persisted vocabulary is closed (five values, mirrored by a CHECK)
      // and does NOT contain "ready to activate" — that name belongs to the
      // derived state machine. Once control of the number has been proven the
      // row must therefore leave `pending_verification`:
      //
      //   * verify-then-approve: pending_verification -> pending_admin_approval
      //     (unchanged behaviour; the admin is still to decide).
      //   * approve-then-verify: previously the OLD status was kept, so a row
      //     with `phone_verified_at`, `admin_approved_at` AND `status =
      //     'pending_verification'` could exist. The projection then reported
      //     `ready_to_activate` while the persisted column still claimed the
      //     number was unverified.
      //
      // Both orders now converge on `pending_admin_approval`. It remains a LIVE
      // status, so the single-live-request slot, the terminal-state guards and
      // the activation compare-and-swap are untouched; when approval is also
      // present resolveAgentPayoutChangeState() promotes the row to
      // `ready_to_activate` from the two fact columns, not from this column.
      const nextStatus = "pending_admin_approval";
      const rows = await drizzleDb
        .update(agentPayoutDestinationChangesTable)
        .set({
          phone_verified_at: now,
          phone_verification_provider_ref: String(params.providerRef),
          status: nextStatus,
          updated_at: now,
        } as any)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.id, params.id),
            inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
            isNull(agentPayoutDestinationChangesTable.phone_verified_at),
          ),
        )
        .returning();
      if (!rows[0]) return { ok: false, code: "STATE_CONFLICT" };
      try {
        await this.logAudit(
          "SYSTEM",
          "AGENT_PAYOUT_DESTINATION_PHONE_VERIFIED",
          `Payout destination change ${rows[0].id} recorded a real phone-ownership attestation ` +
            `(proposed Personal M-Pesa ${maskPayoutDestinationForLog(rows[0].proposed_destination)}; ` +
            `provider reference ${String(params.providerRef)}). Approval is still required before activation.`,
        );
      } catch (auditError) {
        console.error("Failed to audit a payout destination phone verification:", auditError);
      }
      return { ok: true, code: "VERIFIED", row: rows[0] };
    } catch (error) {
      console.error("Failed to record agent payout destination phone verification:", error);
      return { ok: false, code: "WRITE_FAILED" };
    }
  }

  /**
   * THE ONLY WRITER OF `agents.mpesa_till_or_paybill` in this feature.
   *
   * Runs in ONE transaction and asks evaluateAgentPayoutActivation() FIRST. A
   * change activates only when it is format-eligible, has a COMPLETE
   * administrator phone-call attestation, and was approved by a DIFFERENT
   * administrator. Real phone verification (`phone_verified_at`) is an
   * additional, stronger fact when an adapter exists; it is not required and is
   * never fabricated by an attestation.
   * The guarded UPDATE is also a compare-and-swap on those same facts, so two
   * concurrent attempts cannot both apply the destination.
   */
  public async activateAgentPayoutDestinationChange(params: {
    id: string;
    actor?: string;
    now?: Date;
  }): Promise<{ activated: boolean; code: string; row?: any }> {
    const now = params.now ?? new Date();

    try {
      return await drizzleDb.transaction(async (tx: any) => {
        const rows = await tx
          .select()
          .from(agentPayoutDestinationChangesTable)
          .where(eq(agentPayoutDestinationChangesTable.id, params.id))
          .limit(1);
        const change = rows[0];
        if (!change) return { activated: false, code: "NOT_FOUND" };
        if (change.activated_at) return { activated: true, code: "ALREADY_ACTIVATED", row: change };

        const decision = evaluateAgentPayoutActivation(change, now);
        if (!decision.allowed) {
          if (decision.reason === "expired") {
            await tx
              .update(agentPayoutDestinationChangesTable)
              .set({ status: "expired", live_key: null, updated_at: now } as any)
              .where(
                and(
                  eq(agentPayoutDestinationChangesTable.id, params.id),
                  inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
                ),
              );
          }
          const code =
            decision.reason === "attestation_required"
              ? "NOT_ATTESTED"
              : decision.reason === "admin_approval_required"
                ? "NOT_APPROVED"
                : decision.reason === "attester_approver_conflict"
                  ? "ATTESTER_APPROVER_CONFLICT"
                  : decision.reason === "expired"
                    ? "EXPIRED"
                    : decision.reason === "rejected"
                      ? "REJECTED"
                      : "NOT_ELIGIBLE";
          return { activated: false, code, row: change };
        }

        const claimed = await tx
          .update(agentPayoutDestinationChangesTable)
          .set({ status: "activated", live_key: null, activated_at: now, updated_at: now } as any)
          .where(
            and(
              eq(agentPayoutDestinationChangesTable.id, params.id),
              inArray(agentPayoutDestinationChangesTable.status, [...LIVE_AGENT_PAYOUT_CHANGE_STATUSES]),
              isNotNull(agentPayoutDestinationChangesTable.admin_approved_at),
              or(
                isNotNull(agentPayoutDestinationChangesTable.attested_at),
                isNotNull(agentPayoutDestinationChangesTable.phone_verified_at),
              ),
            ),
          )
          .returning();
        if (!claimed[0]) return { activated: false, code: "STATE_CONFLICT" };

        const applied = await tx
          .update(agentsTable)
          .set({
            mpesa_till_or_paybill: change.proposed_destination,
            payout_method_type: change.proposed_payout_method,
          } as any)
          .where(eq(agentsTable.id, change.agent_id))
          .returning({ id: agentsTable.id });
        if (!applied[0]) {
          // Roll back the status change: a change can never be "activated"
          // without an agent row that received the destination.
          throw new Error("Agent row not found while activating payout destination change.");
        }

        await tx.insert(auditLogTable).values({
          id: "AUD-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          admin_user: params.actor ?? "SYSTEM",
          action: "AGENT_PAYOUT_DESTINATION_ACTIVATED",
          // MASKED destination only — never the number in the clear.
          details:
            `Agent ${change.agent_id}: payout destination change ${change.id} activated after ` +
            (change.attested_at
              ? `an administrator phone-call attestation (by ${String(change.attested_by)})`
              : 'a real delivery-channel phone verification') +
            ` and a separate administrator approval (by ${String(change.admin_approved_by)}) ` +
            `(destination ${maskPayoutDestinationForLog(change.proposed_destination)}, method ${change.proposed_payout_method}). ` +
            `No verification code was fabricated and no unattested claim is recorded.`,
        });

        return { activated: true, code: "ACTIVATED", row: claimed[0] };
      });
    } catch (error) {
      console.error("Failed to activate agent payout destination change:", error);
      return { activated: false, code: "WRITE_FAILED" };
    }
  }

  /**
   * Evidence for the CURRENT destination, used only to display an honest
   * verification label. Returns the most recent ACTIVATED change whose proposed
   * destination is the canonical value now stored on the agent, or undefined.
   *
   * A NULL result means "no record of phone verification", never "verified".
   */
  public async getActivatedAgentPayoutDestinationChangeFor(
    agentId: string,
    canonicalDestination: string,
  ): Promise<any | undefined> {
    try {
      const rows = await drizzleDb
        .select()
        .from(agentPayoutDestinationChangesTable)
        .where(
          and(
            eq(agentPayoutDestinationChangesTable.agent_id, agentId),
            eq(agentPayoutDestinationChangesTable.status, "activated"),
          ),
        );
      const matching = rows.filter(
        (row: any) => String(row.proposed_destination) === canonicalDestination,
      );
      matching.sort(
        (a: any, b: any) =>
          new Date(b.activated_at ?? b.updated_at ?? 0).getTime() -
          new Date(a.activated_at ?? a.updated_at ?? 0).getTime(),
      );
      return matching[0];
    } catch (error) {
      console.error("Failed to read activated payout destination evidence:", error);
      return undefined;
    }
  }
}

export const db = new DatabaseEngine();
